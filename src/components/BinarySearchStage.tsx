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
import type { UiStrings } from '../i18n/translations';

interface BinarySearchStageProps {
  isCompleted: boolean;
  runKey: string;
  ui: UiStrings;
}

const ARRAY = CONCEPT_CARD.practiceProblem.array;
const TARGET = CONCEPT_CARD.practiceProblem.target;
const STEPS = CONCEPT_CARD.referenceAnswer.steps;

export function BinarySearchStage({
  isCompleted,
  runKey,
  ui,
}: BinarySearchStageProps) {
  const [scratchEnabled, setScratchEnabled] = useState(false);
  const [scratchLow, setScratchLow] = useState(0);
  const [scratchHigh, setScratchHigh] = useState(ARRAY.length - 1);

  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    setScratchEnabled(false);
    setScratchLow(0);
    setScratchHigh(ARRAY.length - 1);
    setStepIndex(0);
    setIsPlaying(false);
  }, [runKey]);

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

  const activeRangeSize =
    activeLow !== null && activeHigh !== null && activeLow <= activeHigh
      ? activeHigh - activeLow + 1
      : ARRAY.length;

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
      className="glass-panel border border-slate-200 dark:border-indigo-500/20 rounded-2xl p-5 sm:p-6 transition-colors duration-200"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-200/80 dark:border-indigo-500/15">
        <div>
          <p className="text-xs font-medium text-violet-600 dark:text-violet-300">
            {ui.practiceProblemKicker}
          </p>
          <h2 className="mt-1 text-lg sm:text-xl font-semibold tracking-tight text-slate-900 dark:text-white text-balance">
            {ui.locateTargetTitle}
          </h2>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {!isCompleted ? (
            <button
              type="button"
              onClick={() => setScratchEnabled((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 ${
                scratchEnabled
                  ? 'bg-violet-50 dark:bg-violet-500/20 border-violet-300 dark:border-violet-400/50 text-violet-800 dark:text-violet-200'
                  : 'bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-indigo-500/25 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              {scratchEnabled ? ui.hideScratchpad : ui.boundaryScratchpad}
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              {ui.workedTraceUnlocked}
            </span>
          )}
        </div>
      </div>

      {/* Animated Array Stage — always LTR so ascending indices 0..8 never reverse in RTL scripts */}
      <div className="mt-4" data-testid="practice-problem">
        <div
          dir="ltr"
          className="mb-3.5 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#090F22] border border-slate-200/80 dark:border-indigo-500/20 flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums"
        >
          <span className="text-slate-700 dark:text-slate-300">
            Array:{' '}
            <strong className="text-slate-950 dark:text-white font-semibold">
              [{ARRAY.join(', ')}]
            </strong>
          </span>
          <span className="text-slate-700 dark:text-slate-300">
            {ui.targetLabel}:{' '}
            <strong className="text-violet-700 dark:text-violet-300 font-semibold">
              {TARGET}
            </strong>
          </span>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1.5">
          <span>{ui.arrayElementsLabel}</span>
          <span dir="ltr" className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {activeLow !== null && activeHigh !== null
              ? `range: ${activeRangeSize} / ${ARRAY.length}`
              : `0 .. ${ARRAY.length - 1}`}
          </span>
        </div>

        <div dir="ltr" className="overflow-x-auto pb-1 thin-scrollbar">
          <div className="grid grid-cols-9 gap-1 sm:gap-1.5 min-w-[290px] pt-5 pb-6 px-0.5">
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
                <div key={idx} className="relative flex flex-col items-center min-w-0">
                  <div className="h-5 mb-1 flex items-end justify-center w-full">
                    {isMid && (
                      <motion.div
                        layoutId="bs-mid-pointer"
                        transition={{
                          type: 'spring',
                          stiffness: 420,
                          damping: 32,
                        }}
                        className={`text-[10px] font-mono font-semibold tracking-tight whitespace-nowrap ${
                          isFoundMatch
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-violet-700 dark:text-violet-300'
                        }`}
                      >
                        {isFoundMatch ? 'mid ✓' : 'mid ↓'}
                      </motion.div>
                    )}
                  </div>

                  <motion.button
                    type="button"
                    disabled={isCompleted || !scratchEnabled}
                    onClick={() => {
                      if (!isCompleted && scratchEnabled) {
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
                      opacity: inRange ? 1 : 0.28,
                      scale: isFoundMatch ? 1.04 : isMid ? 1.02 : inRange ? 1 : 0.96,
                    }}
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    className={`relative w-full py-2 px-0.5 min-h-[48px] sm:min-h-[54px] rounded-xl border flex flex-col items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 ${
                      isFoundMatch
                        ? 'bg-emerald-50 dark:bg-emerald-500/20 border-emerald-500 dark:border-emerald-400 text-emerald-950 dark:text-emerald-100 shadow-sm'
                        : isMid
                        ? 'bg-violet-50 dark:bg-violet-500/25 border-violet-500 dark:border-violet-400 text-violet-950 dark:text-white shadow-sm'
                        : inRange
                        ? 'bg-white dark:bg-[#090F22] border-slate-200 dark:border-indigo-500/25 text-slate-900 dark:text-slate-100'
                        : 'bg-slate-50 dark:bg-[#070B1A] border-slate-200 dark:border-indigo-500/10 text-slate-400 dark:text-slate-600'
                    } ${
                      !isCompleted && scratchEnabled
                        ? 'cursor-pointer hover:border-violet-400 dark:hover:border-violet-400'
                        : 'cursor-default'
                    }`}
                    aria-label={`Index ${idx}, value ${value}`}
                  >
                    <span className="font-mono text-xs sm:text-sm font-semibold tabular-nums leading-tight">
                      {value}
                    </span>
                    <span className="text-[10px] font-mono tabular-nums text-slate-400 dark:text-slate-500 mt-0.5 leading-tight">
                      [{idx}]
                    </span>
                  </motion.button>

                  <div className="h-5 mt-1.5 flex items-start justify-center gap-1 w-full">
                    {isLow && (
                      <motion.span
                        layoutId="bs-low-pointer"
                        transition={{
                          type: 'spring',
                          stiffness: 420,
                          damping: 32,
                        }}
                        className="text-[10px] font-mono font-semibold text-amber-700 dark:text-amber-300 whitespace-nowrap"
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
                        className="text-[10px] font-mono font-semibold text-slate-700 dark:text-indigo-200 whitespace-nowrap"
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
            className="mt-4 pt-4 border-t border-slate-200/80 dark:border-indigo-500/15 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {ui.scratchpadHelp}
              </p>
              <button
                type="button"
                onClick={() => {
                  setScratchLow(0);
                  setScratchHigh(ARRAY.length - 1);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                {ui.resetBounds}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block">
                <div className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  <span>{ui.lowBoundaryLabel}</span>
                  <span
                    dir="ltr"
                    className="font-mono tabular-nums text-amber-700 dark:text-amber-300"
                  >
                    low = {scratchLow}
                  </span>
                </div>
                <input
                  dir="ltr"
                  type="range"
                  min={0}
                  max={ARRAY.length - 1}
                  value={scratchLow}
                  onChange={(e) => handleLowChange(Number(e.target.value))}
                  className="w-full accent-violet-600 dark:accent-violet-400 cursor-pointer"
                />
              </label>

              <label className="block">
                <div className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  <span>{ui.highBoundaryLabel}</span>
                  <span
                    dir="ltr"
                    className="font-mono tabular-nums text-slate-900 dark:text-indigo-200"
                  >
                    high = {scratchHigh}
                  </span>
                </div>
                <input
                  dir="ltr"
                  type="range"
                  min={0}
                  max={ARRAY.length - 1}
                  value={scratchHigh}
                  onChange={(e) => handleHighChange(Number(e.target.value))}
                  className="w-full accent-violet-600 dark:accent-violet-400 cursor-pointer"
                />
              </label>
            </div>

            {activeMid !== null && (
              <div
                dir="ltr"
                className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono tabular-nums text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-[#090F22] border border-slate-200 dark:border-indigo-500/20 rounded-xl px-4 py-3"
              >
                <span>
                  mid = floor(({scratchLow} + {scratchHigh}) / 2) ={' '}
                  <strong className="text-violet-700 dark:text-violet-300">
                    {activeMid}
                  </strong>
                </span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                  ·
                </span>
                <span>
                  Array[{activeMid}] ={' '}
                  <strong className="text-slate-900 dark:text-white">
                    {ARRAY[activeMid]}
                  </strong>
                </span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                  ·
                </span>
                <span>
                  {ui.compareWithTarget}{' '}
                  <strong className="text-violet-700 dark:text-violet-300">
                    {TARGET}
                  </strong>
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
            className="mt-5 pt-5 border-t border-slate-200/80 dark:border-indigo-500/15 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div
                dir="ltr"
                className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 font-mono tabular-nums"
              >
                <span className="font-semibold text-slate-900 dark:text-white">
                  {ui.iterationOf} {activeStep.iteration} / {STEPS.length}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  low={activeStep.low}, high={activeStep.high}, mid={activeStep.mid}
                </span>
                <span aria-hidden="true">·</span>
                <span>Array[{activeStep.mid}]={activeStep.midValue}</span>
              </div>

              <div dir="ltr" className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setStepIndex((prev) => Math.max(0, prev - 1));
                  }}
                  disabled={stepIndex === 0}
                  aria-label="Previous iteration"
                  className="p-2 rounded-lg border border-slate-200 dark:border-indigo-500/25 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/5 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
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
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 text-white hover:from-indigo-500 hover:to-violet-500 transition-colors whitespace-nowrap"
                >
                  {isPlaying ? (
                    <>
                      <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                      {ui.pause}
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" aria-hidden="true" />
                      {stepIndex >= STEPS.length - 1
                        ? ui.replayTrace
                        : ui.animateTrace}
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
                  className="p-2 rounded-lg border border-slate-200 dark:border-indigo-500/25 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/5 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeStep.iteration}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16 }}
                className={`rounded-xl px-4 py-3 text-sm border ${
                  activeStep.outcome === 'found'
                    ? 'bg-emerald-50/70 dark:bg-emerald-500/15 border-emerald-200 dark:border-emerald-500/35 text-emerald-950 dark:text-emerald-100'
                    : 'bg-slate-50 dark:bg-[#090F22] border-slate-200 dark:border-indigo-500/20 text-slate-800 dark:text-slate-100'
                }`}
              >
                <span
                  dir="ltr"
                  className="inline-block font-mono text-xs text-slate-500 dark:text-slate-400"
                >
                  mid = floor(({activeStep.low} + {activeStep.high}) / 2) ={' '}
                  {activeStep.mid}
                </span>
                <p className="mt-1 font-medium">{activeStep.decision}</p>
              </motion.div>
            </AnimatePresence>

            <div className="overflow-x-auto">
              <table className="w-full text-start border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-indigo-500/20 text-slate-500 dark:text-slate-400 font-medium">
                    <th className="py-2 pe-2">{ui.tableIter}</th>
                    <th className="py-2 px-2">{ui.tableLow}</th>
                    <th className="py-2 px-2">{ui.tableHigh}</th>
                    <th className="py-2 px-2">{ui.tableMid}</th>
                    <th className="py-2 px-2">Array[Mid]</th>
                    <th className="py-2 ps-2">{ui.tableDecision}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-indigo-500/15 font-mono tabular-nums">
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
                            ? 'bg-violet-50/70 dark:bg-violet-500/15 text-slate-950 dark:text-white'
                            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5'
                        }`}
                      >
                        <td className="py-2 pe-2 font-semibold">{step.iteration}</td>
                        <td className="py-2 px-2">{step.low}</td>
                        <td className="py-2 px-2">{step.high}</td>
                        <td className="py-2 px-2 text-violet-700 dark:text-violet-300 font-semibold">
                          {step.mid}
                        </td>
                        <td className="py-2 px-2">{step.midValue}</td>
                        <td className="py-2 ps-2 font-sans text-xs">
                          {step.decision}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-400 pt-1">
              <span>
                {ui.targetLabel}:{' '}
                <strong className="font-mono text-slate-900 dark:text-white">31</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {ui.foundAtIndex}:{' '}
                <strong className="font-mono text-emerald-700 dark:text-emerald-400">
                  5
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {ui.middleElementsInspected}:{' '}
                <strong className="font-mono text-slate-900 dark:text-white">3</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {ui.searchSuccessful}:{' '}
                <strong className="text-slate-900 dark:text-white">
                  {ui.yesLabel}
                </strong>
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Task Checklist — Always visible during active run */}
      {!isCompleted && (
        <div className="mt-5 pt-4 border-t border-slate-200/80 dark:border-indigo-500/15">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            {ui.whatToCoverTitle}
          </h3>
          <ol className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-1.5 text-xs text-slate-600 dark:text-slate-300 list-decimal list-inside">
            {ui.practiceRequirements.map((req, index) => (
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
