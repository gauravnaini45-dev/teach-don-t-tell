import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Play,
  Pause,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  SlidersHorizontal,
} from 'lucide-react';
import { CONCEPT_CARD } from '../shared/conceptCard';

interface BinarySearchStageProps {
  isCompleted: boolean;
  runKey: string;
}

const ARRAY = CONCEPT_CARD.practiceProblem.array;
const TARGET = CONCEPT_CARD.practiceProblem.target;
const STEPS = CONCEPT_CARD.referenceAnswer.steps;

export function BinarySearchStage({
  isCompleted,
  runKey,
}: BinarySearchStageProps) {
  // Interactive scratchpad state (used during an active run — no spoilers)
  const [scratchEnabled, setScratchEnabled] = useState(false);
  const [scratchLow, setScratchLow] = useState(0);
  const [scratchHigh, setScratchHigh] = useState(ARRAY.length - 1);

  // Worked trace playback state (unlocked only after the run completes)
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  // Reset visualizer cleanly on every new run
  useEffect(() => {
    setScratchEnabled(false);
    setScratchLow(0);
    setScratchHigh(ARRAY.length - 1);
    setStepIndex(0);
    setIsPlaying(false);
  }, [runKey]);

  // Auto-advance playback when completed & playing
  useEffect(() => {
    if (!isCompleted || !isPlaying) return;
    if (stepIndex >= STEPS.length - 1) {
      setIsPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setStepIndex((prev) => Math.min(prev + 1, STEPS.length - 1));
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [isCompleted, isPlaying, stepIndex]);

  const activeStep = isCompleted ? STEPS[stepIndex] : null;
  const activeLow = isCompleted
    ? activeStep!.low
    : scratchEnabled
    ? scratchLow
    : null;
  const activeHigh = isCompleted
    ? activeStep!.high
    : scratchEnabled
    ? scratchHigh
    : null;
  const activeMid =
    activeLow !== null && activeHigh !== null && activeLow <= activeHigh
      ? Math.floor((activeLow + activeHigh) / 2)
      : null;

  const handleLowChange = (val: number) => {
    setScratchLow(val);
    if (val > scratchHigh) {
      setScratchHigh(val);
    }
  };

  const handleHighChange = (val: number) => {
    setScratchHigh(val);
    if (val < scratchLow) {
      setScratchLow(val);
    }
  };

  return (
    <section
      aria-label="Practice problem and interactive Binary Search visualizer"
      className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-100">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Practice Problem · Sorted Array ({ARRAY.length} elements) · 0-based indexing
          </p>
          <h2 className="mt-1 text-xl sm:text-2xl font-semibold tracking-tight text-slate-900 text-balance">
            Locate target <span className="font-mono text-sky-700">{TARGET}</span> using Binary Search
          </h2>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {!isCompleted ? (
            <button
              type="button"
              onClick={() => setScratchEnabled((prev) => !prev)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
                scratchEnabled
                  ? 'bg-sky-50 border-sky-200 text-sky-800'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              {scratchEnabled ? 'Hide Scratchpad' : 'Boundary Scratchpad'}
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap">
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              Worked Trace Unlocked
            </span>
          )}
        </div>
      </div>

      {/* Animated Array Stage */}
      <div className="mt-6">
        <div className="flex items-center justify-between text-xs text-slate-500 mb-3">
          <span>Array elements &amp; indices</span>
          <span className="font-mono tabular-nums text-slate-700">
            Target = <strong className="text-sky-700">{TARGET}</strong>
          </span>
        </div>

        <div className="overflow-x-auto pb-2 thin-scrollbar">
          <div className="grid grid-cols-9 gap-2 min-w-[540px] pt-7 pb-8 px-1">
            {ARRAY.map((value, idx) => {
              const inRange =
                activeLow === null || activeHigh === null
                  ? true
                  : idx >= activeLow && idx <= activeHigh;
              const isMid = activeMid === idx;
              const isLow = activeLow === idx;
              const isHigh = activeHigh === idx;
              const isFoundMatch =
                isCompleted &&
                activeStep?.outcome === 'found' &&
                isMid &&
                value === TARGET;

              return (
                <div key={idx} className="relative flex flex-col items-center">
                  {/* Top mid pointer */}
                  <div className="h-6 mb-1 flex items-end justify-center w-full">
                    {isMid && (
                      <motion.div
                        layoutId="bs-mid-pointer"
                        transition={{
                          type: 'spring',
                          stiffness: 420,
                          damping: 32,
                        }}
                        className={`text-[11px] font-mono font-semibold tracking-tight whitespace-nowrap ${
                          isFoundMatch ? 'text-emerald-700' : 'text-sky-700'
                        }`}
                      >
                        {isFoundMatch ? 'mid ✓' : 'mid ↓'}
                      </motion.div>
                    )}
                  </div>

                  {/* Array Tile */}
                  <motion.button
                    type="button"
                    disabled={isCompleted || !scratchEnabled}
                    onClick={() => {
                      if (!isCompleted && scratchEnabled) {
                        // Quick click shifts nearest boundary for tactile exploration
                        const distLow = Math.abs(idx - scratchLow);
                        const distHigh = Math.abs(idx - scratchHigh);
                        if (distLow <= distHigh) {
                          handleLowChange(idx);
                        } else {
                          handleHighChange(idx);
                        }
                      }
                    }}
                    animate={{
                      opacity: inRange ? 1 : 0.3,
                      scale: isFoundMatch ? 1.05 : isMid ? 1.03 : inRange ? 1 : 0.96,
                    }}
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    className={`relative w-full aspect-square max-w-[64px] rounded-xl border flex flex-col items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
                      isFoundMatch
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-950 shadow-sm'
                        : isMid
                        ? 'bg-sky-50 border-sky-500 text-sky-950 shadow-sm'
                        : inRange
                        ? 'bg-white border-slate-200 text-slate-900'
                        : 'bg-slate-50 border-slate-200 text-slate-400'
                    } ${
                      !isCompleted && scratchEnabled
                        ? 'cursor-pointer hover:border-sky-400'
                        : 'cursor-default'
                    }`}
                    aria-label={`Index ${idx}, value ${value}${
                      isMid ? ', current mid' : ''
                    }${isLow ? ', low boundary' : ''}${
                      isHigh ? ', high boundary' : ''
                    }`}
                  >
                    <span className="font-mono text-base sm:text-lg font-semibold tabular-nums">
                      {value}
                    </span>
                    <span className="text-[11px] font-mono tabular-nums text-slate-400 mt-0.5">
                      [{idx}]
                    </span>
                  </motion.button>

                  {/* Bottom low / high pointer labels */}
                  <div className="h-6 mt-1.5 flex items-start justify-center gap-1.5 w-full">
                    {isLow && (
                      <motion.span
                        layoutId="bs-low-pointer"
                        transition={{
                          type: 'spring',
                          stiffness: 420,
                          damping: 32,
                        }}
                        className="text-[11px] font-mono font-semibold text-amber-700 whitespace-nowrap"
                      >
                        low
                      </motion.span>
                    )}
                    {isHigh && (
                      <motion.span
                        layoutId="bs-high-pointer"
                        transition={{
                          type: 'spring',
                          stiffness: 420,
                          damping: 32,
                        }}
                        className="text-[11px] font-mono font-semibold text-slate-700 whitespace-nowrap"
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
      </div>

      {/* Mode 1: Active Run — Optional Non-Spoiler Scratchpad Controls */}
      <AnimatePresence mode="wait">
        {!isCompleted && scratchEnabled && (
          <motion.div
            key="scratchpad-panel"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="mt-4 pt-5 border-t border-slate-100 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-600">
                Test your own <code className="font-mono text-slate-900">low</code> and{' '}
                <code className="font-mono text-slate-900">high</code> bounds to inspect the middle index.
              </p>
              <button
                type="button"
                onClick={() => {
                  setScratchLow(0);
                  setScratchHigh(ARRAY.length - 1);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Reset Bounds
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block">
                <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1.5">
                  <span>low boundary index</span>
                  <span className="font-mono tabular-nums text-amber-700">
                    low = {scratchLow}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={ARRAY.length - 1}
                  value={scratchLow}
                  onChange={(e) => handleLowChange(Number(e.target.value))}
                  className="w-full accent-sky-600 cursor-pointer"
                />
              </label>

              <label className="block">
                <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1.5">
                  <span>high boundary index</span>
                  <span className="font-mono tabular-nums text-slate-900">
                    high = {scratchHigh}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={ARRAY.length - 1}
                  value={scratchHigh}
                  onChange={(e) => handleHighChange(Number(e.target.value))}
                  className="w-full accent-sky-600 cursor-pointer"
                />
              </label>
            </div>

            {activeMid !== null && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono tabular-nums text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3">
                <span>
                  mid = floor(({scratchLow} + {scratchHigh}) / 2) ={' '}
                  <strong className="text-sky-700">{activeMid}</strong>
                </span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span>
                  Array[{activeMid}] ={' '}
                  <strong className="text-slate-900">{ARRAY[activeMid]}</strong>
                </span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span>
                  Compare with Target <strong className="text-sky-700">{TARGET}</strong>
                </span>
              </div>
            )}
          </motion.div>
        )}

        {/* Mode 2: Completed Run — Animated Worked Trace Playback & Table */}
        {isCompleted && activeStep && (
          <motion.div
            key="worked-trace-panel"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="mt-5 pt-5 border-t border-slate-100 space-y-5"
          >
            {/* Playback Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-slate-600 font-mono tabular-nums">
                <span className="font-semibold text-slate-900">
                  Iteration {activeStep.iteration} of {STEPS.length}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  low={activeStep.low}, high={activeStep.high}, mid={activeStep.mid}
                </span>
                <span aria-hidden="true">·</span>
                <span>Array[{activeStep.mid}]={activeStep.midValue}</span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setStepIndex((prev) => Math.max(0, prev - 1));
                  }}
                  disabled={stepIndex === 0}
                  aria-label="Previous iteration"
                  className="p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (stepIndex >= STEPS.length - 1) {
                      setStepIndex(0);
                      setIsPlaying(true);
                    } else {
                      setIsPlaying((prev) => !prev);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition-colors whitespace-nowrap"
                >
                  {isPlaying ? (
                    <>
                      <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" aria-hidden="true" />
                      {stepIndex >= STEPS.length - 1 ? 'Replay Trace' : 'Animate Trace'}
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setStepIndex((prev) => Math.min(STEPS.length - 1, prev + 1));
                  }}
                  disabled={stepIndex >= STEPS.length - 1}
                  aria-label="Next iteration"
                  className="p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Active Step Callout */}
            <AnimatePresence mode="wait">
              <motion.div
                key={activeStep.iteration}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16 }}
                className={`rounded-xl px-4 py-3 text-sm border ${
                  activeStep.outcome === 'found'
                    ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                    : 'bg-slate-50 border-slate-200 text-slate-800'
                }`}
              >
                <span className="font-mono text-xs text-slate-500 mr-2">
                  mid = floor(({activeStep.low} + {activeStep.high}) / 2) = {activeStep.mid}
                </span>
                <p className="mt-1 font-medium">{activeStep.decision}</p>
              </motion.div>
            </AnimatePresence>

            {/* Compact Worked Reference Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-medium">
                    <th className="py-2 pr-3">Iter</th>
                    <th className="py-2 px-3">Low</th>
                    <th className="py-2 px-3">High</th>
                    <th className="py-2 px-3">Mid</th>
                    <th className="py-2 px-3">Array[Mid]</th>
                    <th className="py-2 pl-3">Decision</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                  {STEPS.map((step, i) => {
                    const selected = i === stepIndex;
                    return (
                      <tr
                        key={step.iteration}
                        onClick={() => {
                          setIsPlaying(false);
                          setStepIndex(i);
                        }}
                        className={`cursor-pointer transition-colors ${
                          selected
                            ? 'bg-sky-50/70 text-slate-950'
                            : 'text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-2.5 pr-3 font-semibold">{step.iteration}</td>
                        <td className="py-2.5 px-3">{step.low}</td>
                        <td className="py-2.5 px-3">{step.high}</td>
                        <td className="py-2.5 px-3 text-sky-700 font-semibold">
                          {step.mid}
                        </td>
                        <td className="py-2.5 px-3">{step.midValue}</td>
                        <td className="py-2.5 pl-3 font-sans text-xs sm:text-sm">
                          {step.decision}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 pt-1">
              <span>
                Target element: <strong className="font-mono text-slate-900">31</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Found at index: <strong className="font-mono text-emerald-700">5</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Middle elements inspected:{' '}
                <strong className="font-mono text-slate-900">3</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Search successful: <strong className="text-slate-900">Yes</strong>
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Task Checklist — Always visible during active run */}
      {!isCompleted && (
        <div className="mt-6 pt-5 border-t border-slate-100">
          <h3 className="text-sm font-semibold text-slate-900">
            What your explanation should cover
          </h3>
          <ol className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs sm:text-sm text-slate-600 list-decimal list-inside">
            {CONCEPT_CARD.practiceProblem.requirements.map((req, index) => (
              <li key={index} className="leading-relaxed">
                {req}
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}
