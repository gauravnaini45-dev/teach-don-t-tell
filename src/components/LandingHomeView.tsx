import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  Code2,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';

interface LandingHomeViewProps {
  onLaunchTutor: () => void;
  onOpenConceptCard: () => void;
  onOpenCodeLab: () => void;
}

// Distinct demonstration array (never spoils the practice problem [3,8,12,17,23,31,38,42,56] target 31)
const DEMO_ARRAY = [2, 5, 9, 14, 18, 21, 27];
const DEMO_TARGET = 21;

const DEMO_FRAMES = [
  {
    step: 1,
    low: 0,
    high: 6,
    mid: 3,
    midVal: 14,
    note: 'Compare Array[3] = 14 with 21. Since 21 > 14, discard indices 0–3 and set low = 4.',
    prompt: 'Tutor cue: "Your first mid is 3 (value 14). Which half can you safely eliminate?"',
    found: false,
  },
  {
    step: 2,
    low: 4,
    high: 6,
    mid: 5,
    midVal: 21,
    note: 'Recompute mid = floor((4 + 6) / 2) = 5. Array[5] = 21 matches the target.',
    prompt: 'Tutor cue: "Well reasoned — 21 is located at index 5 in 2 middle checks."',
    found: true,
  },
];

const METRICS_STRIP = [
  {
    value: '3 Turns',
    label: 'Maximum attempts per run',
    detail: 'Structured window to reason, refine, and converge.',
  },
  {
    value: '2 Hints',
    label: 'Progressive, targeted guidance',
    detail: 'Tailored to the specific misconception without giving away the answer.',
  },
  {
    value: '1 Clarification',
    label: 'Neutral follow-up option',
    detail: 'Requests missing trace steps without lowering understanding level.',
  },
  {
    value: '3 Levels',
    label: 'Evidence-based assessment',
    detail: 'Demonstrated Understanding, Developing, or Getting Started.',
  },
];

const FLOW_STEPS = [
  {
    number: '01',
    title: 'Trace the problem yourself',
    description:
      'Start by explaining how Binary Search finds the target in the visible sorted array—initial bounds, mid indices, boundary updates, final index, and inspection count.',
  },
  {
    number: '02',
    title: 'Receive Socratic hints on gaps',
    description:
      'If your trace is partial or assumes linear scanning, the tutor pinpoints the exact gap and guides your next calculation instead of spoiling the result.',
  },
  {
    number: '03',
    title: 'Review animated trace & next step',
    description:
      'Once you solve the trace—or reach Turn 3 / Show Solution—an animated visual walkthrough, an evidence-based understanding label, and one concrete next step appear.',
  },
];

const UNDERSTANDING_TABLE = [
  {
    label: 'Demonstrated Understanding',
    when: 'Complete, accurate Binary Search trace submitted before receiving any hint.',
    note: 'A neutral clarification in Turn 1 does not lower this level.',
  },
  {
    label: 'Developing',
    when: 'Complete trace reached after receiving one or two progressive hints.',
    note: 'Highlights the exact misconception resolved during the run.',
  },
  {
    label: 'Getting Started',
    when: 'Worked solution revealed via Show Solution or after an incomplete Turn 3.',
    note: 'Pairs the worked trace table with a targeted practice step.',
  },
];

export function LandingHomeView({
  onLaunchTutor,
  onOpenConceptCard,
  onOpenCodeLab,
}: LandingHomeViewProps) {
  const [frameIndex, setFrameIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [compareMode, setCompareMode] = useState<'socratic' | 'chatbot'>('socratic');

  useEffect(() => {
    if (!autoPlay) return;
    const timer = window.setInterval(() => {
      setFrameIndex((prev) => (prev + 1) % DEMO_FRAMES.length);
    }, 2800);
    return () => window.clearInterval(timer);
  }, [autoPlay]);

  const frame = DEMO_FRAMES[frameIndex];

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-16 sm:space-y-24 pb-8"
    >
      {/* 1. Editorial Hero Split */}
      <section className="pt-4 sm:pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Left: Proposition */}
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-medium text-sky-700">
              AI Learning Companion · Binary Search Concept Card
            </p>
            <h1 className="mt-3 text-[clamp(2.25rem,4vw,3.5rem)] leading-[1.08] font-semibold tracking-tight text-slate-950 text-balance">
              Teach, don&apos;t tell. Build genuine algorithmic understanding.
            </h1>
            <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
              SocraticLab evaluates how you reason through Binary Search, spots
              boundary or linear-scan misconceptions, and guides you with
              progressive hints instead of handing over the answer.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onLaunchTutor}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
              >
                Start Practice Run
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onOpenConceptCard}
                className="inline-flex items-center gap-2 px-4 py-3 text-sm font-medium text-slate-700 hover:text-slate-950 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
              >
                <BookOpen className="w-4 h-4 text-slate-500" aria-hidden="true" />
                Read Concept Card
              </button>
            </div>

            <p className="mt-5 text-xs text-slate-500">
              No account required · Grounded strictly in the Binary Search Concept Card · Interactive visual trace included
            </p>
          </div>

          {/* Right: Live Animated Binary Search Preview Stage */}
          <div className="lg:col-span-6 flex">
            <div className="w-full bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Interactive Example · Sorted Array
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-900 font-mono tabular-nums">
                    Target = <span className="text-sky-700">{DEMO_TARGET}</span> · Step{' '}
                    {frame.step} of {DEMO_FRAMES.length}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setAutoPlay((prev) => !prev)}
                    aria-label={autoPlay ? 'Pause preview animation' : 'Play preview animation'}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
                  >
                    {autoPlay ? (
                      <>
                        <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                        Pause
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5" aria-hidden="true" />
                        Play
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAutoPlay(false);
                      setFrameIndex((prev) => (prev + 1) % DEMO_FRAMES.length);
                    }}
                    aria-label="Advance example step"
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Animated Array Tiles */}
              <div className="my-6">
                <div className="grid grid-cols-7 gap-2 pt-6 pb-6">
                  {DEMO_ARRAY.map((val, idx) => {
                    const inRange = idx >= frame.low && idx <= frame.high;
                    const isMid = idx === frame.mid;
                    const isLow = idx === frame.low;
                    const isHigh = idx === frame.high;
                    const isMatch = isMid && frame.found;

                    return (
                      <div key={idx} className="flex flex-col items-center">
                        <div className="h-5 mb-1 flex items-end justify-center">
                          {isMid && (
                            <motion.span
                              layoutId="hero-demo-mid"
                              transition={{
                                type: 'spring',
                                stiffness: 420,
                                damping: 32,
                              }}
                              className={`text-[11px] font-mono font-semibold whitespace-nowrap ${
                                isMatch ? 'text-emerald-700' : 'text-sky-700'
                              }`}
                            >
                              {isMatch ? 'mid ✓' : 'mid ↓'}
                            </motion.span>
                          )}
                        </div>

                        <motion.div
                          animate={{
                            opacity: inRange ? 1 : 0.28,
                            scale: isMatch ? 1.06 : isMid ? 1.03 : inRange ? 1 : 0.95,
                          }}
                          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                          className={`w-full aspect-square max-w-[60px] rounded-xl border flex flex-col items-center justify-center ${
                            isMatch
                              ? 'bg-emerald-50 border-emerald-500 text-emerald-950'
                              : isMid
                              ? 'bg-sky-50 border-sky-500 text-sky-950'
                              : 'bg-white border-slate-200 text-slate-900'
                          }`}
                        >
                          <span className="font-mono text-sm sm:text-base font-semibold tabular-nums">
                            {val}
                          </span>
                          <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                            [{idx}]
                          </span>
                        </motion.div>

                        <div className="h-5 mt-1 flex items-start justify-center gap-1">
                          {isLow && (
                            <motion.span
                              layoutId="hero-demo-low"
                              transition={{
                                type: 'spring',
                                stiffness: 420,
                                damping: 32,
                              }}
                              className="text-[10px] font-mono font-semibold text-amber-700"
                            >
                              low
                            </motion.span>
                          )}
                          {isHigh && (
                            <motion.span
                              layoutId="hero-demo-high"
                              transition={{
                                type: 'spring',
                                stiffness: 420,
                                damping: 32,
                              }}
                              className="text-[10px] font-mono font-semibold text-slate-700"
                            >
                              high
                            </motion.span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Synchronized Socratic Explanation Strip */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={frame.step}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  transition={{ duration: 0.18 }}
                  className={`rounded-xl border px-4 py-3.5 space-y-1.5 ${
                    frame.found
                      ? 'bg-emerald-50/70 border-emerald-200'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <p className="text-xs font-mono tabular-nums text-slate-600">
                    mid = floor(({frame.low} + {frame.high}) / 2) = {frame.mid} · Array[
                    {frame.mid}] = {frame.midVal}
                  </p>
                  <p className="text-sm font-medium text-slate-900">{frame.note}</p>
                  <p className="text-xs text-sky-800 pt-1">{frame.prompt}</p>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Structural Limits Strip (below hero split) */}
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {METRICS_STRIP.map((item) => (
            <div
              key={item.value}
              className="bg-white border border-slate-200 rounded-xl p-5"
            >
              <p className="font-display text-xl font-semibold text-slate-950 tabular-nums">
                {item.value}
              </p>
              <p className="mt-1 text-xs font-semibold text-slate-800">
                {item.label}
              </p>
              <p className="mt-1.5 text-xs text-slate-500 leading-relaxed">
                {item.detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 2. Asymmetric Bento Capabilities & Socratic vs. Chatbot Proof */}
      <section aria-labelledby="capabilities-heading" className="space-y-6">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-slate-500">
            How SocraticLab Teaches
          </p>
          <h2
            id="capabilities-heading"
            className="mt-1.5 text-2xl sm:text-3xl font-semibold tracking-tight text-slate-950 text-balance"
          >
            Built around active discovery, not instant answer dumps
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Wide Card 01: Interactive Socratic vs Standard Chatbot comparison */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 flex flex-col justify-between space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">
                  01. Socratic Misconception Diagnosis
                </h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed max-w-lg">
                  When a learner confuses Binary Search with checking items one by
                  one, SocraticLab targets that exact mistake rather than giving
                  away the answer.
                </p>
              </div>

              {/* Functional Segmented Control */}
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0">
                <button
                  type="button"
                  onClick={() => setCompareMode('socratic')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    compareMode === 'socratic'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  SocraticLab
                </button>
                <button
                  type="button"
                  onClick={() => setCompareMode('chatbot')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    compareMode === 'chatbot'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Typical Chatbot
                </button>
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-slate-100">
              <div className="rounded-xl bg-slate-900 text-slate-100 px-4 py-3 text-xs sm:text-sm">
                <span className="block text-[11px] text-slate-400 mb-1">
                  Learner attempt
                </span>
                &ldquo;Binary Search checks 3, 8, 12, 17, 23 and 31 one by one, so
                6 elements are inspected.&rdquo;
              </div>

              <AnimatePresence mode="wait">
                {compareMode === 'socratic' ? (
                  <motion.div
                    key="socratic-reply"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16 }}
                    className="rounded-xl bg-sky-50/60 border border-sky-200 px-4 py-3.5 text-xs sm:text-sm text-slate-800 space-y-1.5"
                  >
                    <span className="block text-[11px] font-medium text-sky-800">
                      SocraticLab · Hint 1 (Guides discovery)
                    </span>
                    <p className="leading-relaxed">
                      Checking elements one by one is linear search. Because the
                      array is sorted, Binary Search starts at the middle. With{' '}
                      <code className="font-mono text-slate-950">low = 0</code> and{' '}
                      <code className="font-mono text-slate-950">high = 8</code>,
                      what index does{' '}
                      <code className="font-mono text-slate-950">
                        floor((low + high) / 2)
                      </code>{' '}
                      give, and how does that element compare to 31?
                    </p>
                  </motion.div>
                ) : (
                  <motion.div
                    key="chatbot-reply"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16 }}
                    className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3.5 text-xs sm:text-sm text-slate-600 space-y-1.5"
                  >
                    <span className="block text-[11px] font-medium text-slate-500">
                      Typical Chatbot · Immediate answer reveal
                    </span>
                    <p className="leading-relaxed">
                      Actually, Binary Search checks index 4, then index 6, then
                      index 5 and finds the answer in 3 steps!
                    </p>
                    <p className="text-xs text-slate-500 pt-1">
                      Result: The learner sees the final index without ever practicing
                      how boundaries move.
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Narrow Card 02: Server-Enforced Guardrails */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <h3 className="text-lg font-semibold text-slate-900">
                02. Server-Enforced Flow &amp; Guardrails
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Turn limits, hint budgets, clarification tracking, and understanding
                labels are enforced in the Express backend—never left solely to LLM
                prompt compliance.
              </p>
              <ul className="pt-2 space-y-2 text-xs sm:text-sm text-slate-600">
                <li>— Strict 3-turn cap and progressive Hint 1 → Hint 2 flow</li>
                <li>— Prompt-injection and off-topic attempts receive calm redirects</li>
                <li>— Explicit Show Solution button ends the run cleanly</li>
                <li>— Zero personal data stored; Start New Run resets everything</li>
              </ul>
            </div>

            <div className="pt-4 border-t border-slate-100 text-xs font-mono text-slate-500">
              Backend: Express + Structured Gemini JSON
            </div>
          </div>

          {/* Narrow Card 03: Visual Learning Stage */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 flex flex-col justify-between space-y-4">
            <div className="space-y-2.5">
              <h3 className="text-lg font-semibold text-slate-900">
                03. Non-Spoiler Visual Scratchpad
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                The practice array and target stay visible throughout every turn.
                Test your own <code className="font-mono text-slate-900">low</code>{' '}
                and <code className="font-mono text-slate-900">high</code> bounds
                mid-run, then watch the full animated iteration playback once the
                run concludes.
              </p>
            </div>
            <button
              type="button"
              onClick={onLaunchTutor}
              className="self-start inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:text-sky-900 transition-colors"
            >
              Open Practice Workspace
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          {/* Wide Card 04: Sandboxed Code Lab & Multilingual */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 flex flex-col justify-between space-y-5">
            <div className="space-y-2.5">
              <h3 className="text-lg font-semibold text-slate-900">
                04. Optional Code Lab &amp; Multilingual Tutoring
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Want to go beyond tracing on paper? Write an iterative{' '}
                <code className="font-mono text-slate-900">binarySearch(arr, target)</code>{' '}
                function and test it against all 6 Concept Card edge cases inside an
                isolated browser Web Worker—or switch tutoring between English,
                Hindi, Spanish, and French.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-100">
              <span className="text-xs font-mono text-slate-500">
                6 edge-case tests · Empty array · Absent target · Boundaries
              </span>
              <button
                type="button"
                onClick={onOpenCodeLab}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
                Open Code Lab
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Three-Step Run Progression + Understanding Levels */}
      <section aria-labelledby="progression-heading" className="space-y-8">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-slate-500">
            Prescribed Tutoring Flow
          </p>
          <h2
            id="progression-heading"
            className="mt-1.5 text-2xl sm:text-3xl font-semibold tracking-tight text-slate-950 text-balance"
          >
            From initial attempt to verified understanding in three turns
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {FLOW_STEPS.map((step) => (
            <div
              key={step.number}
              className="bg-white border border-slate-200 rounded-2xl p-6 space-y-2.5"
            >
              <span className="font-mono text-xs font-semibold text-sky-700">
                {step.number}
              </span>
              <h3 className="text-base font-semibold text-slate-900">
                {step.title}
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                {step.description}
              </p>
            </div>
          ))}
        </div>

        {/* Clean Understanding Labels Reference Table */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7">
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-slate-100">
            <h3 className="text-base font-semibold text-slate-900">
              Evidence-Based Understanding Levels
            </h3>
            <span className="text-xs text-slate-500">
              No arbitrary mastery percentages
            </span>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-2.5 pr-4">Understanding Label</th>
                  <th className="py-2.5 px-4">How It Is Earned</th>
                  <th className="py-2.5 pl-4">Summary Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {UNDERSTANDING_TABLE.map((row) => (
                  <tr key={row.label}>
                    <td className="py-3.5 pr-4 font-semibold text-slate-900 whitespace-nowrap">
                      {row.label}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">{row.when}</td>
                    <td className="py-3.5 pl-4 text-slate-500 text-xs sm:text-sm">
                      {row.note}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 4. Final Conversion Band */}
      <section className="bg-slate-950 text-white rounded-2xl p-8 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="max-w-xl space-y-2">
          <p className="text-xs font-medium text-sky-400">
            Ready to test your Binary Search intuition?
          </p>
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-balance">
            Start a guided 3-turn practice run now
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Trace target 31 step by step, interact with the live boundary
            scratchpad, and get personalised feedback grounded in the Concept Card.
          </p>
        </div>

        <button
          type="button"
          onClick={onLaunchTutor}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white text-slate-950 text-sm font-semibold hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          Launch Practice Tutor
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </section>
    </motion.div>
  );
}
