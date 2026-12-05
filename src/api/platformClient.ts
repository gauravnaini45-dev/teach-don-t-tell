import type {
  LearnerMemoryContext,
  OpenSocraticMessage,
  OpenSocraticResult,
  QuizAnswerSubmission,
  QuizDifficulty,
  QuizEvaluationReport,
  QuizQuestionPublic,
  TeachBackEvaluation,
  WhiteboardLesson,
  WhiteboardStep,
} from '../../server/platformAi';

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export async function sendOpenSocraticMessage(params: {
  topic: string;
  message: string;
  history: OpenSocraticMessage[];
  requestedHintLevel: 0 | 1 | 2 | 3;
  requestFullExplanation: boolean;
  language: string;
  memory?: LearnerMemoryContext;
}): Promise<OpenSocraticResult> {
  return postJson<OpenSocraticResult>('/api/platform/socratic', params);
}

export async function submitTeachBack(params: {
  topic: string;
  explanation: string;
  followUpHistory: OpenSocraticMessage[];
  language: string;
  memory?: LearnerMemoryContext;
}): Promise<TeachBackEvaluation> {
  return postJson<TeachBackEvaluation>('/api/platform/teach-back', params);
}

export async function createAdaptiveQuiz(params: {
  topic: string;
  difficulty: QuizDifficulty;
  questionCount?: number;
  language: string;
  memory?: LearnerMemoryContext;
}): Promise<{
  quizId: string;
  quizToken?: string;
  topic: string;
  difficulty: QuizDifficulty;
  questions: QuizQuestionPublic[];
  source: 'gemini' | 'fallback';
}> {
  return postJson('/api/platform/quiz/generate', params);
}

export async function gradeAdaptiveQuiz(params: {
  quizId: string;
  quizToken?: string;
  answers: QuizAnswerSubmission[];
}): Promise<QuizEvaluationReport> {
  return postJson<QuizEvaluationReport>('/api/platform/quiz/evaluate', params);
}

export async function createWhiteboardLesson(params: {
  topic: string;
  language: string;
  level?: string;
}): Promise<WhiteboardLesson> {
  return postJson<WhiteboardLesson>('/api/platform/whiteboard/generate', params);
}

export async function askAboutWhiteboardStep(params: {
  topic: string;
  step: WhiteboardStep;
  question: string;
  language: string;
}): Promise<{ answer: string; followUpQuestion: string; source: 'gemini' | 'fallback' }> {
  return postJson('/api/platform/whiteboard/ask-step', params);
}

export async function transcribeVoiceClip(params: {
  audioBase64: string;
  mimeType: string;
  language: string;
}): Promise<{ transcript: string; source: 'gemini' }> {
  return postJson('/api/voice/transcribe', params);
}

export async function speakTutorReply(params: {
  text: string;
  voiceName?: string;
}): Promise<{ audioBase64: string; mimeType: string; source: 'gemini' }> {
  return postJson('/api/voice/speak', params);
}
