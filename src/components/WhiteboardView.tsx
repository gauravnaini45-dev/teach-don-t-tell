import { useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import {
  CheckCircle2,
  Code2,
  GitBranch,
  HelpCircle,
  Send,
  Sigma,
  Sparkles,
} from 'lucide-react';
import {
  askAboutWhiteboardStep,
  createWhiteboardLesson,
} from '../api/platformClient';
import type { WhiteboardLesson } from '../../server/platformAi';
import { useAuth } from '../contexts/AuthContext';
import { recordLearningSession } from '../services/learningStore';

const WHITEBOARD_PRESETS = [
  'Binary Search Algorithm',
  'Recursion & Call Stack',
  'Merge Sort Divide & Conquer',
  'Quadratic Formula Derivation',
  'Neural Network Forward Pass',
  'Breadth-First Search (BFS)',
];

interface Props {
  language: string;
}

export function WhiteboardView({ language }: Props) {
  const { user, profile, setProfileState, notifyAchievements, pushToast } = useAuth();

  const [topic, setTopic] = useState(WHITEBOARD_PRESETS[0]);
  const [level, setLevel] = useState<'beginner' | 'intermediate' | 'advanced'>('intermediate');
  const [lesson, setLesson] = useState<WhiteboardLesson | null>(null);
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [stepQuestion, setStepQuestion] = useState('');
  const [stepQa, setStepQa] = useState<
    Record<number, { question: string; answer: string; followUp: string }[]>
  >({});
  const [busyGenerate, setBusyGenerate] = useState(false);
  const [busyAsk, setBusyAsk] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async (targetTopic = topic) => {
    const clean = targetTopic.trim();
    if (!clean || busyGenerate) return;
    setBusyGenerate(true);
    setError(null);
    setTopic(clean);

    try {
      const generated = await createWhiteboardLesson({
        topic: clean,
        language,
        level,
      });
      setLesson(generated);
      setActiveStepIdx(0);
      setStepQa({});

      if (user && profile) {
        try {
          const { updatedProfile, newlyUnlocked } = await recordLearningSession(
            user,
            profile,
            {
              mode: 'whiteboard',
              topic: clean,
              language,
              understandingLabel: 'Developing',
              score: 75,
              hintsUsed: 0,
              turnsUsed: generated.steps.length,
              summary: `Studied ${generated.steps.length}-step interactive AI Whiteboard breakdown of ${clean}.`,
              nextStep: `Try explaining ${clean} in Teach-Back Mode to verify mastery.`,
            }
          );
          setProfileState(updatedProfile);
          notifyAchievements(newlyUnlocked);
        } catch (syncErr) {
          console.warn('Non-blocking Whiteboard sync error:', syncErr);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to build whiteboard.');
    } finally {
      setBusyGenerate(false);
    }
  };

  const handleAskStep = async (e: FormEvent) => {
    e.preventDefault();
    if (!lesson || !stepQuestion.trim() || busyAsk) return;
    const step = lesson.steps[activeStepIdx];
    if (!step) return;

    const qText = stepQuestion.trim();
    setBusyAsk(true);
    setStepQuestion('');
    try {
      const res = await askAboutWhiteboardStep({
        topic: lesson.topic,
        step,
        question: qText,
        language,
      });
      setStepQa((prev) => ({
        ...prev,
        [activeStepIdx]: [
          ...(prev[activeStepIdx] || []),
          { question: qText, answer: res.answer, followUp: res.followUpQuestion },
        ],
      }));
    } catch (err) {
      pushToast({
        kind: 'warning',
        title: 'Could not answer step question',
        description: err instanceof Error ? err.message : 'Please retry.',
      });
    } finally {
      setBusyAsk(false);
    }
  };

  const activeStep = lesson?.steps[activeStepIdx] ?? null;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-violet-600 dark:text-violet-300">
          Interactive Visual Workspace · Flowcharts · Equations · Step Q&A
        </p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Interactive AI Whiteboard
        </h1>
      </div>

      {/* Topic Controls */}
      <div className="rounded-2xl border border-slate-200 dark:border-indigo-500/20 glass-panel p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void handleGenerate(topic);
              }
            }}
            placeholder="Type any concept, equation, or algorithm to visualize..."
            className="flex-1 min-w-[220px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-indigo-500/25 bg-slate-50 dark:bg-[#090F22] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
          />
          <select
            aria-label="Difficulty level"
            value={level}
            onChange={(e) =>
              setLevel(e.target.value as 'beginner' | 'intermediate' | 'advanced')
            }
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-indigo-500/25 bg-white dark:bg-[#090F22] text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
          <button
            type="button"
            disabled={busyGenerate || !topic.trim()}
            onClick={() => void handleGenerate(topic)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 disabled:opacity-60 text-white text-xs font-semibold transition-all"
          >
            <Sparkles className={`w-3.5 h-3.5 ${busyGenerate ? 'animate-spin' : ''}`} />
            {busyGenerate ? 'Sketching…' : 'Visualize Concept'}
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {WHITEBOARD_PRESETS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => void handleGenerate(p)}
              className={`px-2.5 py-1 rounded-lg text-xs transition-colors ${
                lesson?.topic === p
                  ? 'bg-violet-600 text-white font-semibold'
                  : 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/10'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 p-3.5 text-xs text-rose-700 dark:text-rose-200">
          {error}
        </div>
      )}

      {!lesson ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-indigo-500/30 glass-panel py-16 px-6 text-center space-y-3">
          <GitBranch className="w-10 h-10 mx-auto text-violet-500/80" />
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Pick a topic above to draw a live visual whiteboard
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
            Every whiteboard includes an interactive SVG flowchart, step-by-step equations, code breakdowns, and per-step Socratic Q&A.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Interactive SVG Flowchart / Concept Diagram */}
          <div className="rounded-2xl border border-slate-200 dark:border-indigo-500/20 glass-panel p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  {lesson.topic}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {lesson.overview}
                </p>
              </div>
              <span className="text-xs font-mono text-violet-600 dark:text-violet-300">
                Click any node to inspect step
              </span>
            </div>

            <div className="overflow-x-auto pb-2 thin-scrollbar">
              <svg
                viewBox={`0 0 ${Math.max(760, lesson.steps.length * 195)} 150`}
                className="w-full min-w-[680px] h-[150px]"
                role="img"
                aria-label={`Interactive flowchart for ${lesson.topic}`}
              >
                <defs>
                  <linearGradient id="wbActiveGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#6366F1" />
                    <stop offset="100%" stopColor="#8B5CF6" />
                  </linearGradient>
                </defs>

                {lesson.steps.map((step, idx) => {
                  const x = 20 + idx * 190;
                  const y = 26;
                  const isSelected = idx === activeStepIdx;
                  return (
                    <g key={step.stepNumber}>
                      {idx < lesson.steps.length - 1 && (
                        <g>
                          <line
                            x1={x + 158}
                            y1={y + 46}
                            x2={x + 190}
                            y2={y + 46}
                            stroke={isSelected ? '#8B5CF6' : '#64748B'}
                            strokeWidth={2}
                            strokeDasharray="4 3"
                          />
                          <polygon
                            points={`${x + 188},${y + 41} ${x + 196},${y + 46} ${x + 188},${y + 51}`}
                            fill={isSelected ? '#8B5CF6' : '#64748B'}
                          />
                        </g>
                      )}
                      <g
                        onClick={() => setActiveStepIdx(idx)}
                        className="cursor-pointer"
                      >
                        <rect
                          x={x}
                          y={y}
                          width={158}
                          height={92}
                          rx={16}
                          fill={isSelected ? 'url(#wbActiveGrad)' : '#131C3A'}
                          stroke={isSelected ? '#C4B5FD' : '#312E81'}
                          strokeWidth={isSelected ? 2 : 1.2}
                        />
                        <text
                          x={x + 14}
                          y={y + 26}
                          fill={isSelected ? '#E0E7FF' : '#A5B4FC'}
                          fontSize="10"
                          fontWeight="700"
                          fontFamily="IBM Plex Mono, monospace"
                        >
                          STEP {step.stepNumber}
                        </text>
                        <text
                          x={x + 14}
                          y={y + 48}
                          fill="#FFFFFF"
                          fontSize="12"
                          fontWeight="700"
                        >
                          {step.visualNodeLabel.slice(0, 19)}
                        </text>
                        <text
                          x={x + 14}
                          y={y + 68}
                          fill={isSelected ? '#EDE9FE' : '#94A3B8'}
                          fontSize="10"
                        >
                          {step.visualNodeDetail.slice(0, 24)}
                        </text>
                      </g>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* Active Step Inspector + Per-Step Socratic Q&A */}
          {activeStep && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <motion.div
                key={activeStep.stepNumber}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-indigo-500/20 glass-panel p-5 sm:p-6 space-y-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono font-semibold text-violet-600 dark:text-violet-300">
                    STEP {activeStep.stepNumber} OF {lesson.steps.length}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={activeStepIdx === 0}
                      onClick={() => setActiveStepIdx((i) => Math.max(0, i - 1))}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-indigo-500/25 text-xs disabled:opacity-40 text-slate-700 dark:text-slate-200"
                    >
                      Prev
                    </button>
                    <button
                      type="button"
                      disabled={activeStepIdx >= lesson.steps.length - 1}
                      onClick={() =>
                        setActiveStepIdx((i) =>
                          Math.min(lesson.steps.length - 1, i + 1)
                        )
                      }
                      className="px-2.5 py-1 rounded-lg bg-violet-600 text-white text-xs font-semibold disabled:opacity-40"
                    >
                      Next Step
                    </button>
                  </div>
                </div>

                <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                  {activeStep.title}
                </h3>

                <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                  {activeStep.explanation}
                </p>

                {activeStep.equation && (
                  <div className="rounded-xl border border-indigo-500/25 bg-indigo-50/70 dark:bg-[#0A1026] p-4 space-y-1">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-indigo-600 dark:text-indigo-300">
                      <Sigma className="w-3.5 h-3.5" />
                      Formula / Invariant
                    </div>
                    <p className="font-mono text-sm text-slate-900 dark:text-indigo-100">
                      {activeStep.equation}
                    </p>
                  </div>
                )}

                {activeStep.codeExample && (
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      <Code2 className="w-3.5 h-3.5" />
                      Code Example
                    </div>
                    <pre className="rounded-xl bg-slate-950 text-slate-100 p-4 text-xs font-mono overflow-x-auto border border-indigo-500/25">
                      <code>{activeStep.codeExample}</code>
                    </pre>
                  </div>
                )}

                <div className="rounded-xl border border-emerald-500/25 bg-emerald-50/60 dark:bg-emerald-500/10 p-3.5 flex items-start gap-2 text-xs text-emerald-900 dark:text-emerald-200">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-500" />
                  <span>
                    <strong>Takeaway:</strong> {lesson.summaryTakeaway}
                  </span>
                </div>
              </motion.div>

              {/* Step-Specific Socratic Q&A */}
              <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-indigo-500/20 glass-panel p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <HelpCircle className="w-4 h-4 text-violet-500" />
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Ask About Step {activeStep.stepNumber}
                  </h3>
                </div>

                <div className="rounded-xl bg-violet-50/70 dark:bg-violet-500/10 border border-violet-500/25 p-3 text-xs text-violet-900 dark:text-violet-200">
                  <strong>Check your intuition:</strong> {activeStep.socraticCheck}
                </div>

                <div className="space-y-3 max-h-[260px] overflow-y-auto thin-scrollbar">
                  {(stepQa[activeStepIdx] || []).map((qa, idx) => (
                    <div key={idx} className="space-y-2 text-xs">
                      <div className="rounded-xl bg-indigo-600 text-white px-3 py-2 ml-6">
                        {qa.question}
                      </div>
                      <div className="rounded-xl bg-slate-100 dark:bg-[#131C3A] border border-slate-200 dark:border-indigo-500/20 p-3 space-y-1.5 mr-4">
                        <p className="text-slate-800 dark:text-slate-100 leading-relaxed">
                          {qa.answer}
                        </p>
                        <p className="text-violet-600 dark:text-violet-300 font-medium">
                          {qa.followUp}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <form onSubmit={(e) => void handleAskStep(e)} className="flex gap-2">
                  <input
                    type="text"
                    value={stepQuestion}
                    onChange={(e) => setStepQuestion(e.target.value)}
                    placeholder={`Ask why Step ${activeStep.stepNumber} works...`}
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-indigo-500/25 bg-white dark:bg-[#090F22] text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
                  />
                  <button
                    type="submit"
                    disabled={busyAsk || !stepQuestion.trim()}
                    className="px-3.5 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Ask
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
