import { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  CheckCircle2,
  Code2,
  Layers,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import { createAdaptiveQuiz, gradeAdaptiveQuiz } from '../api/platformClient';
import type {
  QuizDifficulty,
  QuizEvaluationReport,
  QuizQuestionPublic,
} from '../../server/platformAi';
import { useAuth } from '../contexts/AuthContext';
import { recordQuizAttempt } from '../services/learningStore';

const QUIZ_TOPICS = [
  'Binary Search',
  'Python Loops & Functions',
  'Recursion & Call Stack',
  'Data Structures (Arrays & Hash Maps)',
  'Time & Space Complexity (Big-O)',
  'JavaScript Promises & Async',
];

interface Props {
  language: string;
}

export function AdaptiveQuizView({ language }: Props) {
  const { user, profile, setProfileState, notifyAchievements, pushToast, setAuthModalOpen } =
    useAuth();

  const [topic, setTopic] = useState(QUIZ_TOPICS[0]);
  const [difficulty, setDifficulty] = useState<QuizDifficulty>('beginner');
  const [quizId, setQuizId] = useState<string | null>(null);
  const [quizToken, setQuizToken] = useState<string | undefined>(undefined);
  const [questions, setQuestions] = useState<QuizQuestionPublic[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [report, setReport] = useState<QuizEvaluationReport | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const startQuiz = async (
    targetTopic = topic,
    targetDifficulty: QuizDifficulty = difficulty
  ) => {
    setBusy(true);
    setError(null);
    setReport(null);
    setAnswers({});
    setTopic(targetTopic);
    setDifficulty(targetDifficulty);

    try {
      const res = await createAdaptiveQuiz({
        topic: targetTopic,
        difficulty: targetDifficulty,
        questionCount: 4,
        language,
        memory: {
          weakTopics: profile?.weakTopics,
          learningGoal: profile?.learningGoal,
        },
      });
      setQuizId(res.quizId);
      setQuizToken(res.quizToken);
      setQuestions(res.questions);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate quiz.');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitQuiz = async () => {
    if (!quizId || busy) return;
    setBusy(true);
    setError(null);

    try {
      const payload = questions.map((q) => ({
        questionId: q.id,
        selectedIndex: answers[q.id] ?? -1,
      }));
      const graded = await gradeAdaptiveQuiz({ quizId, quizToken, answers: payload });
      setReport(graded);

      if (user && profile) {
        const { updatedProfile, newlyUnlocked } = await recordQuizAttempt(
          user,
          profile,
          {
            topic: graded.topic,
            difficulty: graded.difficulty,
            score: graded.score,
            correctCount: graded.correctCount,
            totalQuestions: graded.totalQuestions,
            recommendation: graded.recommendation,
            misconceptions: graded.detectedMisconceptions,
          }
        );
        setProfileState(updatedProfile);
        notifyAchievements(newlyUnlocked);
        pushToast({
          kind: 'success',
          title: `Quiz graded: ${graded.score}%`,
          description: `Recommended next level: ${graded.nextRecommendedDifficulty}`,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to grade quiz.');
    } finally {
      setBusy(false);
    }
  };

  const answeredCount = Object.keys(answers).length;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-violet-600 dark:text-violet-300">
          MCQ & Code Reading · Adaptive Difficulty · Server-Verified Grading
        </p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Adaptive Quiz Engine
        </h1>
      </div>

      {/* Setup Card */}
      <div className="rounded-2xl border border-slate-200 dark:border-indigo-500/20 glass-panel p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-6">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              Quiz Topic
            </label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Enter any subject or coding topic..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-indigo-500/25 bg-slate-50 dark:bg-[#090F22] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>

          <div className="md:col-span-4">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              Difficulty Tier
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {(['beginner', 'intermediate', 'advanced'] as const).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setDifficulty(tier)}
                  className={`py-2 rounded-xl text-xs font-semibold capitalize transition-colors ${
                    difficulty === tier
                      ? 'bg-violet-600 text-white'
                      : 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/10'
                  }`}
                >
                  {tier}
                </button>
              ))}
            </div>
          </div>

          <div className="md:col-span-2">
            <button
              type="button"
              disabled={busy || !topic.trim()}
              onClick={() => void startQuiz(topic, difficulty)}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 disabled:opacity-60 text-white text-xs font-semibold transition-all"
            >
              <Sparkles className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} />
              {busy ? 'Generating…' : 'Start Quiz'}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {QUIZ_TOPICS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTopic(t)}
              className={`px-2.5 py-1 rounded-lg text-xs transition-colors ${
                topic === t
                  ? 'bg-violet-600/15 dark:bg-violet-500/25 text-violet-700 dark:text-violet-200 font-semibold border border-violet-500/30'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 p-3.5 text-xs text-rose-700 dark:text-rose-200">
          {error}
        </div>
      )}

      {/* Active Questions */}
      {questions.length > 0 && !report && (
        <div className="space-y-4">
          {questions.map((q, qIdx) => (
            <motion.div
              key={q.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: qIdx * 0.04 }}
              className="rounded-2xl border border-slate-200 dark:border-indigo-500/20 glass-panel p-5 space-y-3.5"
            >
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5 font-semibold text-violet-600 dark:text-violet-300">
                  {q.type === 'coding' ? (
                    <Code2 className="w-3.5 h-3.5" />
                  ) : (
                    <Layers className="w-3.5 h-3.5" />
                  )}
                  Question {qIdx + 1} · {q.type === 'coding' ? 'Code Analysis' : 'Concept MCQ'}
                </span>
                <span className="capitalize">{q.difficulty}</span>
              </div>

              <p className="text-sm sm:text-base font-medium text-slate-900 dark:text-white leading-relaxed">
                {q.prompt}
              </p>

              {q.codeSnippet && (
                <pre className="rounded-xl bg-slate-950 text-slate-100 p-4 text-xs font-mono overflow-x-auto border border-indigo-500/25">
                  <code>{q.codeSnippet}</code>
                </pre>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {q.options.map((opt, optIdx) => {
                  const isSelected = answers[q.id] === optIdx;
                  return (
                    <button
                      key={optIdx}
                      type="button"
                      onClick={() =>
                        setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                      }
                      className={`text-left px-4 py-3 rounded-xl border text-xs sm:text-sm transition-all ${
                        isSelected
                          ? 'border-violet-500 bg-violet-600/12 dark:bg-violet-500/20 text-slate-950 dark:text-white font-semibold'
                          : 'border-slate-200 dark:border-indigo-500/20 bg-white/70 dark:bg-[#090F22]/80 text-slate-700 dark:text-slate-200 hover:border-violet-400'
                      }`}
                    >
                      <span className="font-mono text-xs text-violet-600 dark:text-violet-300 mr-2">
                        {String.fromCharCode(65 + optIdx)}.
                      </span>
                      {opt}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          ))}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {answeredCount} of {questions.length} questions answered
              {!user && (
                <>
                  {' · '}
                  <button
                    type="button"
                    onClick={() => setAuthModalOpen(true)}
                    className="text-violet-600 dark:text-violet-300 underline"
                  >
                    Sign in to track quiz history
                  </button>
                </>
              )}
            </span>
            <button
              type="button"
              disabled={busy || answeredCount < questions.length}
              onClick={() => void handleSubmitQuiz()}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 disabled:opacity-50 text-white text-sm font-semibold transition-all"
            >
              Submit & Grade Quiz
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Graded End-of-Quiz Report */}
      {report && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-5"
        >
          <div className="rounded-2xl border border-violet-500/30 bg-gradient-to-br from-indigo-600/10 via-violet-600/10 to-transparent dark:from-indigo-600/20 dark:via-violet-600/15 p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-violet-600 dark:text-violet-300 text-xs font-semibold">
                <Trophy className="w-4 h-4" />
                Quiz Report · {report.topic} ({report.difficulty})
              </div>
              <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                {report.correctCount}/{report.totalQuestions} Correct ({report.score}%)
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
                {report.recommendation}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                void startQuiz(report.topic, report.nextRecommendedDifficulty)
              }
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold transition-colors capitalize"
            >
              Continue at {report.nextRecommendedDifficulty} Level
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3">
            {report.results.map((item, idx) => (
              <div
                key={item.questionId}
                className={`rounded-2xl border p-4 sm:p-5 space-y-2 ${
                  item.isCorrect
                    ? 'border-emerald-500/30 bg-emerald-50/60 dark:bg-emerald-500/10'
                    : 'border-rose-500/30 bg-rose-50/60 dark:bg-rose-500/10'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {idx + 1}. {item.prompt}
                  </p>
                  {item.isCorrect ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                  ) : (
                    <XCircle className="w-5 h-5 text-rose-500 shrink-0" />
                  )}
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                  <strong>Explanation:</strong> {item.explanation}
                </p>
                <p className="text-xs text-violet-700 dark:text-violet-300">
                  <strong>Socratic Reflection:</strong> {item.socraticReflection}
                </p>
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}
