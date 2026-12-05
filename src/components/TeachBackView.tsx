import { useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  CheckCircle2,
  GraduationCap,
  HelpCircle,
  MessageSquareQuote,
  RefreshCw,
  Send,
  Sparkles,
} from 'lucide-react';
import { submitTeachBack } from '../api/platformClient';
import type {
  OpenSocraticMessage,
  TeachBackEvaluation,
} from '../../server/platformAi';
import { useAuth } from '../contexts/AuthContext';
import { recordLearningSession } from '../services/learningStore';

const TEACH_BACK_TOPICS = [
  'What a Python function does',
  'How Binary Search works on a sorted array',
  'Why Recursion needs a base case',
  'How a Hash Map achieves O(1) lookup',
  'Difference between Stack and Queue',
  'How HTTP Request & Response works',
];

interface Props {
  language: string;
}

export function TeachBackView({ language }: Props) {
  const { user, profile, setProfileState, notifyAchievements, pushToast, setAuthModalOpen } =
    useAuth();

  const [topic, setTopic] = useState(TEACH_BACK_TOPICS[0]);
  const [explanation, setExplanation] = useState('');
  const [history, setHistory] = useState<OpenSocraticMessage[]>([]);
  const [evaluation, setEvaluation] = useState<TeachBackEvaluation | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rounds, setRounds] = useState(0);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!explanation.trim() || busy) return;

    setBusy(true);
    setError(null);
    const submittedText = explanation.trim();

    try {
      const res = await submitTeachBack({
        topic,
        explanation: submittedText,
        followUpHistory: history,
        language,
        memory: {
          learningGoal: profile?.learningGoal,
          weakTopics: profile?.weakTopics,
        },
      });

      const nextHistory: OpenSocraticMessage[] = [
        ...history,
        { role: 'learner', content: submittedText },
        { role: 'tutor', content: res.followUpQuestion },
      ];
      setHistory(nextHistory);
      setEvaluation(res);
      setExplanation('');
      const nextRounds = rounds + 1;
      setRounds(nextRounds);

      if (user && profile) {
        try {
          const { updatedProfile, newlyUnlocked } = await recordLearningSession(
            user,
            profile,
            {
              mode: 'teach_back',
              topic,
              language,
              understandingLabel: res.understandingLabel,
              score: res.learningScore,
              hintsUsed: 0,
              turnsUsed: nextRounds,
              summary: res.conceptualUnderstanding,
              nextStep: res.nextStep,
              misconception: res.detectedMisconception,
            }
          );
          setProfileState(updatedProfile);
          notifyAchievements(newlyUnlocked);
          pushToast({
            kind: 'success',
            title: 'Teach-Back evaluated & recorded',
            description: `Estimated score: ${res.learningScore}/100`,
          });
        } catch (syncErr) {
          console.warn('Non-blocking Teach-Back sync error:', syncErr);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to evaluate Teach-Back.');
    } finally {
      setBusy(false);
    }
  };

  const resetTopic = (nextTopic: string) => {
    setTopic(nextTopic);
    setExplanation('');
    setHistory([]);
    setEvaluation(null);
    setRounds(0);
    setError(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-violet-600 dark:text-violet-300">
          Feynman Technique · Explain It In Your Own Words
        </p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Teach-Back Mode
        </h1>
      </div>

      {/* Topic Selector */}
      <div className="rounded-2xl border border-slate-200 dark:border-indigo-500/20 glass-panel p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="What concept would you like to teach back?"
            className="flex-1 min-w-[220px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-indigo-500/25 bg-slate-50 dark:bg-[#090F22] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
          />
          <button
            type="button"
            onClick={() => resetTopic(topic)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-indigo-500/30 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Fresh Prompt
          </button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {TEACH_BACK_TOPICS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => resetTopic(t)}
              className={`px-2.5 py-1 rounded-lg text-xs transition-colors ${
                topic === t
                  ? 'bg-violet-600 text-white font-semibold'
                  : 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/10'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Prompt & Explanation Composer */}
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-indigo-500/20 glass-panel p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-violet-600/15 dark:bg-violet-500/20 text-violet-600 dark:text-violet-300 flex items-center justify-center shrink-0">
              <MessageSquareQuote className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-violet-600 dark:text-violet-300">
                {evaluation ? 'Follow-Up Refinement' : 'AI Student Prompt'}
              </p>
              <h2 className="mt-0.5 text-base font-semibold text-slate-900 dark:text-white leading-snug">
                {evaluation
                  ? evaluation.followUpQuestion
                  : `Explain "${topic}" in your own words as if teaching a curious beginner.`}
              </h2>
            </div>
          </div>

          <textarea
            rows={8}
            value={explanation}
            onChange={(e) => setExplanation(e.target.value)}
            placeholder={
              evaluation
                ? 'Refine your explanation to address the follow-up question above...'
                : 'Start with the core purpose, walk through a quick example, and mention any edge case or rule...'
            }
            className="w-full rounded-xl border border-slate-200 dark:border-indigo-500/25 bg-white dark:bg-[#090F22] p-3.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500 leading-relaxed"
          />

          {error && (
            <div className="rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-700 dark:text-rose-200">
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            {!user ? (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="text-xs text-violet-600 dark:text-violet-300 hover:underline"
              >
                Sign in to save Teach-Back scores
              </button>
            ) : (
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                Round {rounds + 1} · Auto-saves to Dashboard
              </span>
            )}
            <button
              type="submit"
              disabled={busy || !explanation.trim()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 disabled:opacity-50 text-white text-xs font-semibold transition-all"
            >
              {busy ? (
                <>
                  <Sparkles className="w-3.5 h-3.5 animate-spin" />
                  Evaluating…
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  Evaluate My Explanation
                </>
              )}
            </button>
          </div>
        </form>

        {/* 4-Pillar Evaluation Report */}
        <div className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-indigo-500/20 glass-panel p-5 sm:p-6 space-y-5">
          {!evaluation ? (
            <div className="py-12 text-center space-y-3">
              <GraduationCap className="w-10 h-10 mx-auto text-violet-500/70" />
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Ready for your explanation
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
                Submit your explanation and SocraticLab will evaluate your conceptual understanding, missing concepts, incorrect assumptions, and clarity—then ask a targeted follow-up question.
              </p>
            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-indigo-500/20">
                <div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {evaluation.understandingLabel}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Estimated learning indicator (not an IQ measure)
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-3xl font-bold text-violet-600 dark:text-violet-300 tabular-nums">
                    {evaluation.learningScore}
                  </span>
                  <span className="text-xs text-slate-400">/100</span>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <div className="rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-500/25 p-3.5 space-y-1">
                  <div className="flex items-center gap-1.5 font-semibold text-emerald-800 dark:text-emerald-300">
                    <CheckCircle2 className="w-4 h-4" />
                    Conceptual Understanding
                  </div>
                  <p className="text-slate-700 dark:text-slate-200 leading-relaxed">
                    {evaluation.conceptualUnderstanding}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-indigo-500/20 p-3.5 space-y-1">
                  <p className="font-semibold text-slate-900 dark:text-white">
                    Explanation Clarity
                  </p>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                    {evaluation.explanationClarity}
                  </p>
                </div>

                {evaluation.missingConcepts.length > 0 && (
                  <div className="rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-500/25 p-3.5 space-y-1.5">
                    <div className="flex items-center gap-1.5 font-semibold text-amber-800 dark:text-amber-300">
                      <HelpCircle className="w-4 h-4" />
                      Missing Concepts
                    </div>
                    <ul className="list-disc pl-4 space-y-1 text-slate-700 dark:text-slate-200">
                      {evaluation.missingConcepts.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {evaluation.incorrectAssumptions.length > 0 && (
                  <div className="rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-500/25 p-3.5 space-y-1.5">
                    <div className="flex items-center gap-1.5 font-semibold text-rose-800 dark:text-rose-300">
                      <AlertCircle className="w-4 h-4" />
                      Incorrect Assumptions
                    </div>
                    <ul className="list-disc pl-4 space-y-1 text-slate-700 dark:text-slate-200">
                      {evaluation.incorrectAssumptions.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="pt-2 border-t border-slate-200 dark:border-indigo-500/20 text-slate-600 dark:text-slate-300">
                  <span className="font-semibold text-violet-600 dark:text-violet-300">
                    Recommended Next Step:{' '}
                  </span>
                  {evaluation.nextStep}
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
