import crypto from 'node:crypto';
import express, { Express, Router } from 'express';
import {
  AUTO_LANGUAGE,
  TutorRunState,
  sanitizeLanguage,
} from '../src/shared/conceptCard.ts';
import {
  ENGLISH_UI,
  UiStrings,
  getBuiltinUiStrings,
  hasCompleteBuiltinUi,
} from '../src/i18n/translations.ts';
import { GeminiTutorProvider } from './geminiProvider.ts';
import { TutorEngine } from './tutorEngine.ts';
import {
  askWhiteboardStep,
  evaluateAdaptiveQuiz,
  evaluateTeachBack,
  generateAdaptiveQuiz,
  generateWhiteboardLesson,
  runOpenSocraticTurn,
  synthesizeSpeechBase64,
  transcribeAudioBase64,
  type LearnerMemoryContext,
  type OpenSocraticMessage,
  type QuizAnswerSubmission,
  type QuizDifficulty,
  type WhiteboardStep,
} from './platformAi.ts';

const MAX_MESSAGE_LENGTH = 2500;
const MAX_STATE_TOKEN_LENGTH = 65536;
const SESSION_TTL_MS = 60 * 60 * 1000;
const MAX_SESSIONS = 500;
const MAX_UI_CACHE_ENTRIES = 100;
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 240;

interface StoredRun {
  state: TutorRunState;
  updatedAt: number;
}

function getSigningSecret(): string {
  const configured =
    process.env.SESSION_SECRET?.trim() ||
    process.env.GEMINI_API_KEY?.trim() ||
    process.env.VERCEL_PROJECT_ID?.trim();
  if (configured) {
    return crypto
      .createHash('sha256')
      .update(`socraticlab-run-signing:${configured}`)
      .digest('hex');
  }
  return 'socraticlab-ephemeral-signing-key-v1';
}

function stripStateToken(state: TutorRunState): TutorRunState {
  const { stateToken: _ignored, ...clean } = state;
  return clean;
}

export function signRunState(state: TutorRunState): string {
  const clean = stripStateToken(state);
  const payload = Buffer.from(JSON.stringify(clean), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', getSigningSecret())
    .update(payload)
    .digest('base64url');
  return `${payload}.${signature}`;
}

export function verifyRunState(
  token: unknown,
  expectedRunId: string
): TutorRunState | null {
  if (
    typeof token !== 'string' ||
    token.length === 0 ||
    token.length > MAX_STATE_TOKEN_LENGTH
  ) {
    return null;
  }

  const dotIndex = token.indexOf('.');
  if (dotIndex <= 0 || dotIndex !== token.lastIndexOf('.')) {
    return null;
  }

  const payload = token.slice(0, dotIndex);
  const providedSig = token.slice(dotIndex + 1);
  if (!payload || !providedSig) {
    return null;
  }

  const expectedSig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(payload)
    .digest('base64url');

  const providedBuf = Buffer.from(providedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (
    providedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    const raw = Buffer.from(payload, 'base64url').toString('utf8');
    const parsed = JSON.parse(raw) as Partial<TutorRunState>;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      parsed.runId !== expectedRunId ||
      (parsed.status !== 'active' && parsed.status !== 'completed') ||
      typeof parsed.turnCount !== 'number' ||
      typeof parsed.maxTurns !== 'number' ||
      typeof parsed.hintCount !== 'number' ||
      typeof parsed.maxHints !== 'number' ||
      typeof parsed.clarificationUsed !== 'boolean' ||
      typeof parsed.maxClarifications !== 'number' ||
      !Array.isArray(parsed.messages)
    ) {
      return null;
    }

    return stripStateToken(parsed as TutorRunState);
  } catch {
    return null;
  }
}

export function attachSignedToken(state: TutorRunState): TutorRunState {
  const clean = stripStateToken(state);
  return {
    ...clean,
    stateToken: signRunState(clean),
  };
}

function sanitizeHistory(raw: unknown): OpenSocraticMessage[] {
  if (!Array.isArray(raw)) return [];
  const out: OpenSocraticMessage[] = [];
  for (const item of raw.slice(-12)) {
    if (
      item &&
      typeof item === 'object' &&
      'role' in item &&
      'content' in item &&
      (item.role === 'learner' || item.role === 'tutor') &&
      typeof item.content === 'string'
    ) {
      out.push({
        role: item.role,
        content: item.content.slice(0, 1800),
      });
    }
  }
  return out;
}

function sanitizeMemory(raw: unknown): LearnerMemoryContext | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  return {
    learningGoal:
      typeof obj.learningGoal === 'string' ? obj.learningGoal.slice(0, 240) : undefined,
    weakTopics: Array.isArray(obj.weakTopics)
      ? obj.weakTopics.filter((x): x is string => typeof x === 'string').slice(0, 8)
      : undefined,
    activeMisconceptions: Array.isArray(obj.activeMisconceptions)
      ? obj.activeMisconceptions
          .filter((x): x is string => typeof x === 'string')
          .slice(0, 8)
      : undefined,
    level:
      obj.level === 'beginner' ||
      obj.level === 'intermediate' ||
      obj.level === 'advanced'
        ? obj.level
        : undefined,
  };
}

export interface CreateApiAppOptions {
  mountRootFallback?: boolean;
}

export function createApiRouter(): Router {
  const router = Router();
  const sessions = new Map<string, StoredRun>();
  const uiTranslationCache = new Map<string, UiStrings>();
  const rateLimitBuckets = new Map<string, number[]>();
  const geminiProvider = new GeminiTutorProvider();
  const engine = new TutorEngine(geminiProvider);

  function checkRateLimit(ip: string): boolean {
    const now = Date.now();
    const windowStart = now - RATE_LIMIT_WINDOW_MS;
    const timestamps = (rateLimitBuckets.get(ip) || []).filter(
      (ts) => ts > windowStart
    );
    if (timestamps.length >= RATE_LIMIT_MAX_REQUESTS) {
      rateLimitBuckets.set(ip, timestamps);
      return false;
    }
    timestamps.push(now);
    rateLimitBuckets.set(ip, timestamps);
    if (rateLimitBuckets.size > 1000) {
      for (const [key, list] of rateLimitBuckets.entries()) {
        if (list.length === 0 || list[list.length - 1] <= windowStart) {
          rateLimitBuckets.delete(key);
        }
      }
    }
    return true;
  }

  function pruneSessions(): void {
    const now = Date.now();
    for (const [id, entry] of sessions.entries()) {
      if (now - entry.updatedAt > SESSION_TTL_MS) {
        sessions.delete(id);
      }
    }
    if (sessions.size > MAX_SESSIONS) {
      const sorted = [...sessions.entries()].sort(
        (a, b) => a[1].updatedAt - b[1].updatedAt
      );
      const excess = sessions.size - MAX_SESSIONS;
      for (let i = 0; i < excess; i++) {
        sessions.delete(sorted[i][0]);
      }
    }
  }

  function resolveRun(runId: string, stateToken?: unknown): TutorRunState | null {
    const cached = sessions.get(runId)?.state ?? null;
    const verified = verifyRunState(stateToken, runId);

    if (cached && verified) {
      if (cached.status === 'completed' && verified.status !== 'completed') {
        return cached;
      }
      if (
        verified.status === 'completed' ||
        verified.turnCount > cached.turnCount ||
        (verified.turnCount === cached.turnCount &&
          verified.messages.length >= cached.messages.length)
      ) {
        sessions.set(runId, { state: verified, updatedAt: Date.now() });
        return verified;
      }
      return cached;
    }

    if (cached) {
      return cached;
    }

    if (verified) {
      sessions.set(runId, { state: verified, updatedAt: Date.now() });
      return verified;
    }

    return null;
  }

  router.use((req, res, next) => {
    const ip =
      (typeof req.headers['x-forwarded-for'] === 'string'
        ? req.headers['x-forwarded-for'].split(',')[0].trim()
        : req.ip) || 'unknown';
    if (!checkRateLimit(ip)) {
      res.status(429).json({
        error: 'Too many requests. Please pause a few seconds before continuing.',
      });
      return;
    }
    next();
  });

  // Dedicated larger body limit solely for audio transcription uploads
  router.post(
    '/voice/transcribe',
    express.json({ limit: '6mb' }),
    async (req, res) => {
      const audioBase64 = req.body?.audioBase64;
      const mimeType =
        typeof req.body?.mimeType === 'string' ? req.body.mimeType : 'audio/webm';
      const language = sanitizeLanguage(req.body?.language);

      if (typeof audioBase64 !== 'string' || audioBase64.length < 32) {
        res.status(400).json({ error: 'Audio recording payload is empty or invalid.' });
        return;
      }

      try {
        const result = await transcribeAudioBase64({
          audioBase64,
          mimeType,
          language,
        });
        res.json(result);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Unable to transcribe audio.';
        res.status(503).json({ error: message });
      }
    }
  );

  router.use(express.json({ limit: '64kb' }));

  router.get('/health', (_req, res) => {
    res.json({ ok: true });
  });

  // On-demand UI translation endpoint so ANY world language gets a full native UI
  router.post('/translate-ui', async (req, res) => {
    const language = sanitizeLanguage(req.body?.language);
    if (language === 'English' || language === AUTO_LANGUAGE) {
      res.json({ language, strings: ENGLISH_UI, source: 'builtin' });
      return;
    }

    if (hasCompleteBuiltinUi(language)) {
      const builtin = getBuiltinUiStrings(language);
      if (builtin) {
        res.json({ language, strings: builtin, source: 'builtin' });
        return;
      }
    }

    const cacheKey = language.toLowerCase();
    const cached = uiTranslationCache.get(cacheKey);
    if (cached) {
      res.json({ language, strings: cached, source: 'cache' });
      return;
    }

    try {
      const translated = await geminiProvider.translateUiBundle(language, ENGLISH_UI);
      if (uiTranslationCache.size >= MAX_UI_CACHE_ENTRIES) {
        const firstKey = uiTranslationCache.keys().next().value;
        if (firstKey) uiTranslationCache.delete(firstKey);
      }
      uiTranslationCache.set(cacheKey, translated);
      res.json({ language, strings: translated, source: 'ai' });
    } catch {
      const partialBuiltin = getBuiltinUiStrings(language);
      res.json({
        language,
        strings: partialBuiltin ?? ENGLISH_UI,
        source: 'fallback',
      });
    }
  });

  // Create a fresh Binary Search tutoring run (no login, no personal data stored)
  router.post('/runs', (req, res) => {
    pruneSessions();
    const language = sanitizeLanguage(req.body?.language);
    const run = engine.createRun(language);
    sessions.set(run.runId, { state: run, updatedAt: Date.now() });
    res.status(201).json(attachSignedToken(run));
  });

  // Get run state
  router.get('/runs/:runId', (req, res) => {
    const current = resolveRun(req.params.runId, req.headers['x-run-token']);
    if (!current) {
      res.status(404).json({ error: 'Run session not found. Please start a new run.' });
      return;
    }
    res.json(attachSignedToken(current));
  });

  // Update tutoring language for an active run
  router.patch('/runs/:runId/language', (req, res) => {
    const current = resolveRun(req.params.runId, req.body?.stateToken);
    if (!current) {
      res.status(404).json({ error: 'Run session not found. Please start a new run.' });
      return;
    }
    const language = sanitizeLanguage(req.body?.language);
    const updated: TutorRunState = {
      ...current,
      language,
    };
    sessions.set(updated.runId, { state: updated, updatedAt: Date.now() });
    res.json(attachSignedToken(updated));
  });

  // Submit a learner turn (empty strings are permitted and consume a turn per specification)
  router.post('/runs/:runId/turn', async (req, res) => {
    const current = resolveRun(req.params.runId, req.body?.stateToken);
    if (!current) {
      res.status(404).json({ error: 'Run session not found. Please start a new run.' });
      return;
    }

    const rawMessage = req.body?.message;
    if (typeof rawMessage !== 'string') {
      res.status(400).json({ error: 'Request body must include a string "message" field.' });
      return;
    }

    if (rawMessage.length > MAX_MESSAGE_LENGTH) {
      res.status(400).json({
        error: `Response is too long. Please keep your explanation under ${MAX_MESSAGE_LENGTH} characters.`,
      });
      return;
    }

    let currentState = current;
    if (req.body?.language) {
      currentState = {
        ...currentState,
        language: sanitizeLanguage(req.body.language),
      };
    }

    try {
      const nextState = await engine.submitTurn(currentState, rawMessage);
      sessions.set(nextState.runId, { state: nextState, updatedAt: Date.now() });
      res.json(attachSignedToken(nextState));
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to process this turn.';
      res.status(409).json({ error: message });
    }
  });

  // Explicit Show Solution action
  router.post('/runs/:runId/solution', async (req, res) => {
    const current = resolveRun(req.params.runId, req.body?.stateToken);
    if (!current) {
      res.status(404).json({ error: 'Run session not found. Please start a new run.' });
      return;
    }

    let currentState = current;
    if (req.body?.language) {
      currentState = {
        ...currentState,
        language: sanitizeLanguage(req.body.language),
      };
    }

    try {
      const nextState = await engine.revealSolution(currentState);
      sessions.set(nextState.runId, { state: nextState, updatedAt: Date.now() });
      res.json(attachSignedToken(nextState));
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to reveal the solution.';
      res.status(409).json({ error: message });
    }
  });

  // --- Platform AI Endpoints (Open Socratic Tutor, Teach-Back, Adaptive Quiz, Whiteboard, Voice TTS) ---

  router.post('/platform/socratic', async (req, res) => {
    const topic = typeof req.body?.topic === 'string' ? req.body.topic.trim() : '';
    const message =
      typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    if (!topic || !message) {
      res.status(400).json({ error: 'Both "topic" and "message" are required.' });
      return;
    }
    if (message.length > MAX_MESSAGE_LENGTH) {
      res.status(400).json({ error: 'Message exceeds maximum allowed length.' });
      return;
    }

    const rawHint = Number(req.body?.requestedHintLevel || 0);
    const requestedHintLevel: 0 | 1 | 2 | 3 =
      rawHint === 1 || rawHint === 2 || rawHint === 3 ? rawHint : 0;

    try {
      const result = await runOpenSocraticTurn({
        topic,
        message,
        history: sanitizeHistory(req.body?.history),
        requestedHintLevel,
        requestFullExplanation: Boolean(req.body?.requestFullExplanation),
        language: sanitizeLanguage(req.body?.language),
        memory: sanitizeMemory(req.body?.memory),
      });
      res.json(result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Socratic tutor request failed.';
      res.status(500).json({ error: msg });
    }
  });

  router.post('/platform/teach-back', async (req, res) => {
    const topic = typeof req.body?.topic === 'string' ? req.body.topic.trim() : '';
    const explanation =
      typeof req.body?.explanation === 'string' ? req.body.explanation.trim() : '';
    if (!topic || !explanation) {
      res.status(400).json({ error: 'Please provide both a topic and your explanation.' });
      return;
    }
    if (explanation.length > MAX_MESSAGE_LENGTH) {
      res.status(400).json({ error: 'Explanation exceeds maximum length.' });
      return;
    }

    try {
      const result = await evaluateTeachBack({
        topic,
        explanation,
        followUpHistory: sanitizeHistory(req.body?.followUpHistory),
        language: sanitizeLanguage(req.body?.language),
        memory: sanitizeMemory(req.body?.memory),
      });
      res.json(result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Teach-Back evaluation failed.';
      res.status(500).json({ error: msg });
    }
  });

  router.post('/platform/quiz/generate', async (req, res) => {
    const topic = typeof req.body?.topic === 'string' ? req.body.topic.trim() : '';
    if (!topic) {
      res.status(400).json({ error: 'Please choose a topic for the quiz.' });
      return;
    }
    const rawDiff = req.body?.difficulty;
    const difficulty: QuizDifficulty =
      rawDiff === 'intermediate' || rawDiff === 'advanced' ? rawDiff : 'beginner';
    const questionCount = Number(req.body?.questionCount || 4);

    try {
      const result = await generateAdaptiveQuiz({
        topic,
        difficulty,
        questionCount,
        language: sanitizeLanguage(req.body?.language),
        memory: sanitizeMemory(req.body?.memory),
      });
      res.json(result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Quiz generation failed.';
      res.status(500).json({ error: msg });
    }
  });

  router.post('/platform/quiz/evaluate', (req, res) => {
    const quizId = typeof req.body?.quizId === 'string' ? req.body.quizId.trim() : '';
    const quizToken =
      typeof req.body?.quizToken === 'string' ? req.body.quizToken : undefined;
    const rawAnswers = Array.isArray(req.body?.answers) ? req.body.answers : [];
    if (!quizId) {
      res.status(400).json({ error: 'quizId is required.' });
      return;
    }

    const answers: QuizAnswerSubmission[] = rawAnswers
      .filter(
        (a: unknown): a is QuizAnswerSubmission =>
          Boolean(
            a &&
              typeof a === 'object' &&
              'questionId' in a &&
              'selectedIndex' in a &&
              typeof (a as QuizAnswerSubmission).questionId === 'string' &&
              typeof (a as QuizAnswerSubmission).selectedIndex === 'number'
          )
      )
      .slice(0, 20);

    const report = evaluateAdaptiveQuiz({ quizId, quizToken, answers });
    if (!report) {
      res.status(404).json({
        error: 'Quiz session expired or already graded. Generate a fresh quiz to try again.',
      });
      return;
    }
    res.json(report);
  });

  router.post('/platform/whiteboard/generate', async (req, res) => {
    const topic = typeof req.body?.topic === 'string' ? req.body.topic.trim() : '';
    if (!topic) {
      res.status(400).json({ error: 'Please provide a topic for the AI Whiteboard.' });
      return;
    }
    const level =
      typeof req.body?.level === 'string' ? req.body.level.slice(0, 30) : 'intermediate';
    try {
      const lesson = await generateWhiteboardLesson({
        topic,
        language: sanitizeLanguage(req.body?.language),
        level,
      });
      res.json(lesson);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Whiteboard generation failed.';
      res.status(500).json({ error: msg });
    }
  });

  router.post('/platform/whiteboard/ask-step', async (req, res) => {
    const topic = typeof req.body?.topic === 'string' ? req.body.topic.trim() : '';
    const question =
      typeof req.body?.question === 'string' ? req.body.question.trim() : '';
    const step = req.body?.step as WhiteboardStep | undefined;
    if (!topic || !question || !step || typeof step.title !== 'string') {
      res.status(400).json({ error: 'Topic, step details, and question are required.' });
      return;
    }
    try {
      const reply = await askWhiteboardStep({
        topic,
        step,
        question,
        language: sanitizeLanguage(req.body?.language),
      });
      res.json(reply);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not answer step question.';
      res.status(500).json({ error: msg });
    }
  });

  router.post('/voice/speak', async (req, res) => {
    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    const voiceName =
      typeof req.body?.voiceName === 'string' ? req.body.voiceName.slice(0, 30) : 'Kore';
    if (!text) {
      res.status(400).json({ error: 'Text is required for speech synthesis.' });
      return;
    }
    try {
      const audio = await synthesizeSpeechBase64({ text, voiceName });
      res.json(audio);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Voice synthesis unavailable.';
      res.status(503).json({ error: msg });
    }
  });

  return router;
}

export function createApiApp(options: CreateApiAppOptions = {}): Express {
  const app = express();
  app.disable('x-powered-by');

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  const apiRouter = createApiRouter();
  app.use('/api', apiRouter);

  if (options.mountRootFallback) {
    app.use('/', apiRouter);
  }

  return app;
}
