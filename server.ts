import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  SUPPORTED_LANGUAGES,
  SupportedLanguage,
  TutorRunState,
} from './src/shared/conceptCard.ts';
import { GeminiTutorProvider } from './server/geminiProvider.ts';
import { TutorEngine } from './server/tutorEngine.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MAX_MESSAGE_LENGTH = 2500;
const SESSION_TTL_MS = 60 * 60 * 1000;
const MAX_SESSIONS = 500;

interface StoredRun {
  state: TutorRunState;
  updatedAt: number;
}

const sessions = new Map<string, StoredRun>();
const engine = new TutorEngine(new GeminiTutorProvider());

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

function parseLanguage(value: unknown): SupportedLanguage {
  if (
    typeof value === 'string' &&
    SUPPORTED_LANGUAGES.includes(value as SupportedLanguage)
  ) {
    return value as SupportedLanguage;
  }
  return 'English';
}

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '32kb' }));

  // Basic security headers (compatible with AI Studio iframe preview)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Create a fresh tutoring run (no personal data stored)
  app.post('/api/runs', (req, res) => {
    pruneSessions();
    const language = parseLanguage(req.body?.language);
    const run = engine.createRun(language);
    sessions.set(run.runId, { state: run, updatedAt: Date.now() });
    res.status(201).json(run);
  });

  // Get run state
  app.get('/api/runs/:runId', (req, res) => {
    const entry = sessions.get(req.params.runId);
    if (!entry) {
      res.status(404).json({ error: 'Run session not found. Please start a new run.' });
      return;
    }
    res.json(entry.state);
  });

  // Update tutoring language for an active run
  app.patch('/api/runs/:runId/language', (req, res) => {
    const entry = sessions.get(req.params.runId);
    if (!entry) {
      res.status(404).json({ error: 'Run session not found. Please start a new run.' });
      return;
    }
    const language = parseLanguage(req.body?.language);
    const updated: TutorRunState = {
      ...entry.state,
      language,
    };
    sessions.set(updated.runId, { state: updated, updatedAt: Date.now() });
    res.json(updated);
  });

  // Submit a learner turn (empty strings are permitted and consume a turn per specification)
  app.post('/api/runs/:runId/turn', async (req, res) => {
    const entry = sessions.get(req.params.runId);
    if (!entry) {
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

    let currentState = entry.state;
    if (req.body?.language) {
      currentState = {
        ...currentState,
        language: parseLanguage(req.body.language),
      };
    }

    try {
      const nextState = await engine.submitTurn(currentState, rawMessage);
      sessions.set(nextState.runId, { state: nextState, updatedAt: Date.now() });
      res.json(nextState);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to process this turn.';
      res.status(409).json({ error: message });
    }
  });

  // Explicit Show Solution action
  app.post('/api/runs/:runId/solution', async (req, res) => {
    const entry = sessions.get(req.params.runId);
    if (!entry) {
      res.status(404).json({ error: 'Run session not found. Please start a new run.' });
      return;
    }

    let currentState = entry.state;
    if (req.body?.language) {
      currentState = {
        ...currentState,
        language: parseLanguage(req.body.language),
      };
    }

    try {
      const nextState = await engine.revealSolution(currentState);
      sessions.set(nextState.runId, { state: nextState, updatedAt: Date.now() });
      res.json(nextState);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to reveal the solution.';
      res.status(409).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SocraticLab server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
