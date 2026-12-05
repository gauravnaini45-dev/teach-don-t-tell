import { useEffect, useRef, useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  BookOpenCheck,
  Brain,
  CheckCircle2,
  Lightbulb,
  RotateCcw,
  Send,
  Sparkles,
} from 'lucide-react';
import { sendOpenSocraticMessage } from '../api/platformClient';
import type {
  OpenSocraticMessage,
  OpenSocraticResult,
} from '../../server/platformAi';
import { useAuth } from '../contexts/AuthContext';
import { recordLearningSession } from '../services/learningStore';

const SUGGESTED_TOPICS = [
  'Python For Loops',
  'Python Functions & Scope',
  'Recursion & Base Cases',
  'Big-O Time Complexity',
  'Hash Maps & Collisions',
  'Binary Trees & Traversal',
  'SQL Joins',
  'Async/Await in JavaScript',
];

interface ChatEntry {
  id: string;
  role: 'learner' | 'tutor';
  content: string;
  guidingQuestion?: string;
  hintLevelUsed?: 0 | 1 | 2 | 3;
  misconception?: OpenSocraticResult['detectedMisconception'];
  revealedComplete?: boolean;
}

interface Props {
  language: string;
  initialTopic?: string;
}

export function OpenSocraticTutorView({ language, initialTopic }: Props) {
  const { user, profile, setProfileState, notifyAchievements, pushToast, setAuthModalOpen } =
    useAuth();

  const [topic, setTopic] = useState(initialTopic || 'Python For Loops');
  const [customTopic, setCustomTopic] = useState(initialTopic || 'Python For Loops');
  const [level, setLevel] = useState<'beginner' | 'intermediate' | 'advanced'>('beginner');
  const [entries, setEntries] = useState<ChatEntry[]>([
    {
      id: 'welcome',
      role: 'tutor',
      content:
        'Welcome to Socratic Tutor Mode! Tell me what you want to learn or try answering a question in your own words. I will guide you step by step without spoiling the answer prematurely.',
      guidingQuestion: `Before I explain ${initialTopic || 'Python For Loops'}, can you guess what problem it helps solve?`,
    },
  ]);
  const [draft, setDraft] = useState('');
  const [selectedHint, setSelectedHint] = useState<0 | 1 | 2 | 3>(0);
  const [hintsUsedCount, setHintsUsedCount] = useState(0);
  const [latestEstimate, setLatestEstimate] = useState(0);
  const [latestNextStep, setLatestNextStep] = useState('');
  const [latestMisconception, setLatestMisconception] = useState<{
    title: string;
    explanation: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [savedSession, setSavedSession] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialTopic) {
      setTopic(initialTopic);
      setCustomTopic(initialTopic);
    }
  }, [initialTopic]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [entries, busy]);

  const learnerTurns = entries.filter((e) => e.role === 'learner').length;

  const startTopic = (nextTopic: string) => {
    const clean = nextTopic.trim().slice(0, 80) || 'Python For Loops';
    setTopic(clean);
    setCustomTopic(clean);
    setSelectedHint(0);
    setHintsUsedCount(0);
    setLatestEstimate(0);
    setLatestNextStep('');
    setLatestMisconception(null);
    setSavedSession(false);
    setError(null);
    setEntries([
      {
        id: `intro_${Date.now()}`,
        role: 'tutor',
        content: `Great choice—let's explore ${clean} together using Socratic discovery.`,
        guidingQuestion: `Before I explain ${clean}, what is your first intuition about why it exists or when you'd use it?`,
      },
    ]);
  };

  const sendMessage = async (
    text: string,
    hintOverride?: 0 | 1 | 2 | 3,
    requestFull = false
  ) => {
    const trimmed = text.trim();
    if (!trimmed || busy) return;
    const hintToUse = hintOverride !== undefined ? hintOverride : selectedHint;

    setBusy(true);
    setError(null);
    setSavedSession(false);

    const history: OpenSocraticMessage[] = entries.map((e) => ({
      role: e.role,
      content: e.guidingQuestion ? `${e.content}\n${e.guidingQuestion}` : e.content,
    }));

    const userEntry: ChatEntry = {
      id: `u_${Date.now()}`,
      role: 'learner',
      content: trimmed,
    };
    setEntries((prev) => [...prev, userEntry]);
    setDraft('');

    try {
      const res = await sendOpenSocraticMessage({
        topic,
        message: trimmed,
        history,
        requestedHintLevel: hintToUse,
        requestFullExplanation: requestFull,
        language,
        memory: {
          level,
          learningGoal: profile?.learningGoal,
          weakTopics: profile?.weakTopics,
        },
      });

      if (hintToUse > 0) {
        setHintsUsedCount((c) => c + 1);
      }
      setSelectedHint(0);
      setLatestEstimate(res.understandingEstimate);
      setLatestNextStep(res.nextStep);
      if (res.detectedMisconception) {
        setLatestMisconception({
          title: res.detectedMisconception.title,
          explanation: res.detectedMisconception.explanation,
        });
      }

      const tutorEntry: ChatEntry = {
        id: `t_${Date.now()}`,
        role: 'tutor',
        content: res.reply,
        guidingQuestion: res.guidingQuestion,
        hintLevelUsed: res.hintLevelUsed,
        misconception: res.detectedMisconception,
        revealedComplete: res.revealedCompleteExplanation,
      };
      setEntries((prev) => [...prev, tutorEntry]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI Tutor.');
    } finally {
      setBusy(false);
    }
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(draft);
  };

  const handleSaveSession = async () => {
    if (!user || !profile) {
      setAuthModalOpen(true);
      return;
    }
    const score = latestEstimate || 65;
    const label =
      score >= 80
        ? 'Demonstrated Understanding'
        : score >= 55
        ? 'Developing'
        : 'Getting Started';

    try {
      const { updatedProfile, newlyUnlocked } = await recordLearningSession(
        user,
        profile,
        {
          mode: 'socratic_tutor',
          topic,
          language,
          understandingLabel: label,
          score,
          hintsUsed: hintsUsedCount,
          turnsUsed: Math.max(1, learnerTurns),
          summary: `Completed Socratic tutoring session on ${topic} (${learnerTurns} turns, ${hintsUsedCount} hints).`,
          nextStep:
            latestNextStep || `Test your mastery of ${topic} in Teach-Back or Adaptive Quiz.`,
          misconception: latestMisconception,
        }
      );
      setProfileState(updatedProfile);
      setSavedSession(true);
      pushToast({
        kind: 'success',
        title: 'Session saved to your learning memory',
        description: `${topic} progress recorded on your dashboard.`,
      });
      notifyAchievements(newlyUnlocked);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save session.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-violet-600 dark:text-violet-300">
            Guided Discovery · Progressive Hints · Misconception Detection
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Socratic AI Tutor
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(['beginner', 'intermediate', 'advanced'] as const).map((lv) => (
            <button
              key={lv}
              type="button"
              onClick={() => setLevel(lv)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors ${
                level === lv
                  ? 'bg-violet-600 text-white'
                  : 'bg-white dark:bg-[#0F162E] border border-slate-200 dark:border-indigo-500/25 text-slate-600 dark:text-slate-300 hover:border-violet-400'
              }`}
            >
              {lv}
            </button>
          ))}
        </div>
      </div>

      {/* Topic Selector Bar */}
      <div className="rounded-2xl border border-slate-200 dark:border-indigo-500/20 glass-panel p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={customTopic}
            onChange={(e) => setCustomTopic(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                startTopic(customTopic);
              }
            }}
            placeholder="Enter any topic (e.g., Python dictionaries, Bayes theorem, React hooks)..."
            className="flex-1 min-w-[220px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-indigo-500/25 bg-slate-50 dark:bg-[#090F22] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500"
          />
          <button
            type="button"
            onClick={() => startTopic(customTopic)}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-semibold transition-all"
          >
            Start Topic
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {SUGGESTED_TOPICS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => startTopic(item)}
              className={`px-2.5 py-1 rounded-lg text-xs transition-colors ${
                topic === item
                  ? 'bg-violet-600/15 dark:bg-violet-500/25 text-violet-700 dark:text-violet-200 font-semibold border border-violet-500/30'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 border border-transparent'
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Conversation Panel */}
        <div className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-indigo-500/20 glass-panel flex flex-col h-[590px] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-indigo-500/20 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Brain className="w-4 h-4 text-violet-500" />
              <span className="text-sm font-semibold text-slate-900 dark:text-white">
                {topic}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                · {learnerTurns} turns · {hintsUsedCount} hints
              </span>
            </div>
            <div className="flex items-center gap-2">
              {learnerTurns >= 1 && (
                <button
                  type="button"
                  disabled={savedSession}
                  onClick={() => void handleSaveSession()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-semibold transition-colors"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {savedSession ? 'Saved to Progress' : 'Save Session'}
                </button>
              )}
              <button
                type="button"
                onClick={() => startTopic(topic)}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5"
                title="Reset conversation"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto p-5 space-y-4 thin-scrollbar"
          >
            {entries.map((entry) => (
              <motion.div
                key={entry.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex flex-col ${
                  entry.role === 'learner' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed space-y-2 ${
                    entry.role === 'learner'
                      ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white'
                      : 'bg-slate-100 dark:bg-[#131C3A] border border-slate-200 dark:border-indigo-500/20 text-slate-800 dark:text-slate-100'
                  }`}
                >
                  {entry.hintLevelUsed ? (
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-600 dark:text-amber-300">
                      <Lightbulb className="w-3.5 h-3.5" />
                      Hint {entry.hintLevelUsed} Applied
                    </div>
                  ) : null}

                  <p className="whitespace-pre-wrap">{entry.content}</p>

                  {entry.guidingQuestion && (
                    <div className="pt-2 border-t border-slate-200/70 dark:border-indigo-400/20 text-indigo-700 dark:text-violet-300 font-medium">
                      {entry.guidingQuestion}
                    </div>
                  )}
                </div>

                {entry.misconception && (
                  <div className="mt-2 max-w-[88%] rounded-xl border border-amber-500/35 bg-amber-50 dark:bg-amber-500/10 p-3.5 text-xs space-y-1">
                    <div className="flex items-center gap-1.5 font-semibold text-amber-800 dark:text-amber-300">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Misconception Spotted: {entry.misconception.title}
                    </div>
                    <p className="text-amber-900/90 dark:text-amber-100/90 leading-relaxed">
                      {entry.misconception.explanation}
                    </p>
                  </div>
                )}
              </motion.div>
            ))}

            {busy && (
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 px-2">
                <Sparkles className="w-3.5 h-3.5 animate-spin text-violet-500" />
                Crafting your next Socratic question…
              </div>
            )}
          </div>

          {error && (
            <div className="mx-5 mb-2 rounded-lg bg-rose-50 dark:bg-rose-500/10 border border-rose-500/30 px-3 py-2 text-xs text-rose-700 dark:text-rose-200">
              {error}
            </div>
          )}

          {/* Progressive Hint Bar & Composer */}
          <form
            onSubmit={handleFormSubmit}
            className="p-4 border-t border-slate-200 dark:border-indigo-500/20 space-y-3 bg-white/60 dark:bg-[#0B1126]/80"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mr-1">
                  Hint level:
                </span>
                {(
                  [
                    { level: 0, label: 'None' },
                    { level: 1, label: 'Hint 1 · Small Clue' },
                    { level: 2, label: 'Hint 2 · Guided' },
                    { level: 3, label: 'Hint 3 · Step-by-Step' },
                  ] as const
                ).map((h) => (
                  <button
                    key={h.level}
                    type="button"
                    onClick={() => setSelectedHint(h.level)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                      selectedHint === h.level
                        ? 'bg-amber-500 text-slate-950 font-semibold'
                        : 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/10'
                    }`}
                  >
                    {h.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={busy || learnerTurns < 1}
                onClick={() =>
                  void sendMessage(
                    'I have tried working through this—please reveal the complete explanation now.',
                    0,
                    true
                  )
                }
                title={
                  learnerTurns < 1
                    ? 'Attempt the question at least once before requesting a complete explanation'
                    : 'Request full conceptual explanation'
                }
                className="inline-flex items-center gap-1 text-[11px] font-medium text-violet-600 dark:text-violet-300 hover:underline disabled:opacity-40 disabled:no-underline"
              >
                <BookOpenCheck className="w-3.5 h-3.5" />
                Request Complete Explanation
              </button>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Share your reasoning, guess, or ask a question..."
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-indigo-500/25 bg-white dark:bg-[#090F22] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
              <button
                type="submit"
                disabled={busy || !draft.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 disabled:opacity-50 text-white text-xs font-semibold transition-all"
              >
                <Send className="w-3.5 h-3.5" />
                Send
              </button>
            </div>
          </form>
        </div>

        {/* Right Companion Sidebar: Live Memory & Hint System Guide */}
        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-2xl border border-slate-200 dark:border-indigo-500/20 glass-panel p-5 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Session Insight
            </h3>
            <div className="flex items-baseline justify-between">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Estimated Session Understanding
              </span>
              <span className="text-xl font-bold text-violet-600 dark:text-violet-300 tabular-nums">
                {latestEstimate > 0 ? `${latestEstimate}/100` : '—'}
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-500"
                style={{ width: `${latestEstimate}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              Estimated learning indicator based on your reasoning—not an objective measure of intelligence.
            </p>
            {latestNextStep && (
              <div className="pt-2 border-t border-slate-200 dark:border-indigo-500/20 text-xs text-slate-700 dark:text-slate-300">
                <span className="font-semibold text-violet-600 dark:text-violet-300">
                  Suggested next step:{' '}
                </span>
                {latestNextStep}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-indigo-500/20 glass-panel p-5 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Personalized Learning Memory
            </h3>
            {profile ? (
              <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                <p>
                  <span className="text-slate-400">Goal: </span>
                  {profile.learningGoal}
                </p>
                {profile.weakTopics.length > 0 && (
                  <p>
                    <span className="text-slate-400">Focus areas: </span>
                    {profile.weakTopics.slice(0, 4).join(', ')}
                  </p>
                )}
                <p className="text-[11px] text-emerald-600 dark:text-emerald-400">
                  Active: AI adapts questions using your saved history.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5 text-xs text-slate-500 dark:text-slate-400">
                <p>
                  Sign in to persist your weak topics, recurring misconceptions, and personalized Socratic memory across sessions.
                </p>
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className="px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white font-semibold"
                >
                  Sign In to Sync Memory
                </button>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-indigo-500/20 glass-panel p-5 space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Progressive Hint Ladder
            </h3>
            <p>
              <strong className="text-slate-900 dark:text-white">Hint 1:</strong> Small conceptual clue to nudge intuition.
            </p>
            <p>
              <strong className="text-slate-900 dark:text-white">Hint 2:</strong> Clearer rule guidance with a concrete prompt.
            </p>
            <p>
              <strong className="text-slate-900 dark:text-white">Hint 3:</strong> Step-by-step conceptual breakdown with blanks for you to finish.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
