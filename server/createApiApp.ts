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

  router.get('/health', (_req, res) => {
    res.json({ ok: true });
  });

  // On-demand UI translation endpoint for multilingual support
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

  // Create a fresh ephemeral tutoring run (no login, no personal data stored)
  router.post('/runs', (req, res) => {
    pruneSessions();
    const language = sanitizeLanguage(req.body?.language);
    const run = engine.createRun(language);
    sessions.set(run.runId, { state: run, updatedAt: Date.now() });
    res.status(201).json(attachSignedToken(run));
  });

  // Get run state
  router.get('/runs/:runId', (req, res) => {
    const headerToken = req.headers['x-run-token'];
    const current = resolveRun(req.params.runId, headerToken);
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

  app.use(express.json({ limit: '64kb' }));

  const apiRouter = createApiRouter();
  app.use('/api', apiRouter);

  if (options.mountRootFallback) {
    app.use('/', apiRouter);
  }

  return app;
}
