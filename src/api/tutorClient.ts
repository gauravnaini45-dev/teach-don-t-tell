import {
  SupportedLanguage,
  TutorRunState,
} from '../shared/conceptCard';
import type { UiStrings } from '../i18n/translations';

async function parseJsonOrThrow<T>(response: Response): Promise<T> {
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      payload && typeof payload.error === 'string'
        ? payload.error
        : `Request failed with status ${response.status}`;
    throw new Error(message);
  }
  return payload as T;
}

export async function createTutorRun(
  language: SupportedLanguage
): Promise<TutorRunState> {
  const res = await fetch('/api/runs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ language }),
  });
  return parseJsonOrThrow<TutorRunState>(res);
}

export async function submitLearnerTurn(
  runId: string,
  message: string,
  language: SupportedLanguage,
  stateToken?: string
): Promise<TutorRunState> {
  const res = await fetch(`/api/runs/${encodeURIComponent(runId)}/turn`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, language, stateToken }),
  });
  return parseJsonOrThrow<TutorRunState>(res);
}

export async function requestShowSolution(
  runId: string,
  language: SupportedLanguage,
  stateToken?: string
): Promise<TutorRunState> {
  const res = await fetch(`/api/runs/${encodeURIComponent(runId)}/solution`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ language, stateToken }),
  });
  return parseJsonOrThrow<TutorRunState>(res);
}

export async function updateRunLanguage(
  runId: string,
  language: SupportedLanguage,
  stateToken?: string
): Promise<TutorRunState> {
  const res = await fetch(`/api/runs/${encodeURIComponent(runId)}/language`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ language, stateToken }),
  });
  return parseJsonOrThrow<TutorRunState>(res);
}

export async function fetchTranslatedUi(
  language: SupportedLanguage
): Promise<{ language: string; strings: UiStrings; source: string }> {
  const res = await fetch('/api/translate-ui', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ language }),
  });
  return parseJsonOrThrow<{ language: string; strings: UiStrings; source: string }>(res);
}
