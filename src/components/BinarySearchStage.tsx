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
  Sparkles,
  Flame,
  Trophy,
  Zap,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Crosshair,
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
const TARGET_INDEX = ARRAY.indexOf(TARGET);
const STEPS = CONCEPT_CARD.referenceAnswer.steps;

type PointerMode = 'smart' | 'low' | 'high';

interface GameFeedback {
  id: number;
  tone: 'xp' | 'hit' | 'warn' | 'info';
  text: string;
}

export function BinarySearchStage({
  isCompleted,
  runKey,
  ui,
}: BinarySearchStageProps) {
  const [scratchEnabled, setScratchEnabled] = useState(false);
  const [scratchLow, setScratchLow] = useState(0);
  const [scratchHigh, setScratchHigh] = useState(ARRAY.length - 1);
  const [pointerMode, setPointerMode] = useState<PointerMode>('smart');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  // Gamified Scratchpad HUD state (strictly learner-driven, zero auto-solve spoilers)
  const [moves, setMoves] = useState(0);
  const [xp, setXp] = useState(0);
  const [halvingStreak, setHalvingStreak] = useState(0);
  const [feedback, setFeedback] = useState<GameFeedback | null>(null);

  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    setScratchEnabled(false);
    setScratchLow(0);
    setScratchHigh(ARRAY.length - 1);
    setPointerMode('smart');
    setHoveredIdx(null);
    setMoves(0);
    setXp(0);
    setHalvingStreak(0);
    setFeedback(null);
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

  const eliminatedCount = ARRAY.length - activeRangeSize;
  const eliminationPct = Math.round((eliminatedCount / (ARRAY.length - 1)) * 100);

  const isTargetInScratchRange =
    scratchEnabled &&
    TARGET_INDEX >= scratchLow &&
    TARGET_INDEX <= scratchHigh;

  const isScratchTargetLocked =
    scratchEnabled &&
    activeMid !== null &&
    ARRAY[activeMid] === TARGET;

  const pushFeedback = (tone: GameFeedback['tone'], text: string) => {
    setFeedback({ id: Date.now() + Math.random(), tone, text });
  };

  const applyBoundsUpdate = (
    nextLow: number,
    nextHigh: number,
    isCleanHalfStep = false
  ) => {
    const clampedLow = Math.max(0, Math.min(ARRAY.length - 1, nextLow));
    const clampedHigh = Math.max(clampedLow, Math.min(ARRAY.length - 1, nextHigh));
    if (clampedLow === scratchLow && clampedHigh === scratchHigh) return;

    const prevSize = scratchHigh - scratchLow + 1;
    const nextSize = clampedHigh - clampedLow + 1;
    const nextMid = Math.floor((clampedLow + clampedHigh) / 2);
    const targetStillInside =
      TARGET_INDEX >= clampedLow && TARGET_INDEX <= clampedHigh;

    setScratchLow(clampedLow);
    setScratchHigh(clampedHigh);
    setMoves((m) => m + 1);

    if (!targetStillInside) {
      setHalvingStreak(0);
      pushFeedback(
        'warn',
        `Target ${TARGET} fell outside [${clampedLow}..${clampedHigh}]! Adjust bounds or Reset.`
      );
      return;
    }

    if (ARRAY[nextMid] === TARGET) {
      const bonus = isCleanHalfStep ? 100 : 75;
      setXp((prev) => prev + bonus);
      setHalvingStreak((s) => s + 1);
      pushFeedback(
        'hit',
        `Target Locked at mid = ${nextMid}! +${bonus} XP — explain your trace to the Socratic Tutor!`
      );
      return;
    }

    if (nextSize < prevSize) {
      const cutCount = prevSize - nextSize;
      const gain = isCleanHalfStep ? 50 : 25;
      setXp((prev) => prev + gain);
      setHalvingStreak((s) => (isCleanHalfStep ? s + 1 : Math.max(1, s)));
      pushFeedback(
        'xp',
        `${isCleanHalfStep ? 'Clean Half Cut!' : 'Search Zone Narrowed!'} Eliminated ${cutCount} tile${cutCount === 1 ? '' : 's'} (+${gain} XP)`
      );
    } else {
      pushFeedback(
        'info',
        `Expanded zone to [${clampedLow}..${clampedHigh}] (${nextSize} elements).`
      );
    }
  };

  const handleLowChange = (val: number) => {
    const nextHigh = val > scratchHigh ? val : scratchHigh;
    const isCleanHalf = activeMid !== null && val === activeMid + 1 && nextHigh === scratchHigh;
    applyBoundsUpdate(val, nextHigh, isCleanHalf);
  };

  const handleHighChange = (val: number) => {
    const nextLow = val < scratchLow ? val : scratchLow;
    const isCleanHalf = activeMid !== null && val === activeMid - 1 && nextLow === scratchLow;
    applyBoundsUpdate(nextLow, val, isCleanHalf);
  };

  const handleResetScratchpad = () => {
    setScratchLow(0);
    setScratchHigh(ARRAY.length - 1);
    setMoves(0);
    setHalvingStreak(0);
    setFeedback({
      id: Date.now(),
      tone: 'info',
      text: 'Arena reset to [0..8]. Cut the array in half to hunt down Target 31!',
    });
  };

  const handleTileClick = (idx: number) => {
    if (isCompleted) return;
    if (!scratchEnabled) {
      setScratchEnabled(true);
      pushFeedback(
        'info',
        'Boundary Arena active! Amber = LOW, Violet = MID, Cyan = HIGH.'
      );
      return;
    }
    if (pointerMode === 'low') {
      handleLowChange(idx);
    } else if (pointerMode === 'high') {
      handleHighChange(idx);
    } else {
      const distLow = Math.abs(idx - scratchLow);
      const distHigh = Math.abs(idx - scratchHigh);
      if (distLow <= distHigh) {
        handleLowChange(idx);
      } else {
        handleHighChange(idx);
      }
    }
  };

  const getHoverTargetPointer = (idx: number): 'low' | 'high' => {
    if (pointerMode === 'low') return 'low';
    if (pointerMode === 'high') return 'high';
    const distLow = Math.abs(idx - scratchLow);
    const distHigh = Math.abs(idx - scratchHigh);
    return distLow <= distHigh ? 'low' : 'high';
  };

  const rankLabel =
    isScratchTargetLocked && moves <= 3
      ? 'Binary Master'
      : xp >= 100
      ? 'Range Sniper'
      : xp >= 50
      ? 'Half Cutter'
      : 'Explorer';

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
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg border transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 ${
                scratchEnabled
                  ? 'bg-gradient-to-r from-amber-500/20 via-violet-500/25 to-cyan-500/20 border-violet-400/70 text-violet-900 dark:text-white shadow-[0_0_16px_rgba(139,92,246,0.28)]'
                  : 'bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-indigo-500/30 text-slate-700 dark:text-slate-200 hover:border-violet-400 dark:hover:border-violet-400 hover:bg-violet-50/60 dark:hover:bg-violet-500/15'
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

        {/* Gamified Color Legend & Range Meter */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 mb-2">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-medium text-slate-600 dark:text-slate-300">
              {ui.arrayElementsLabel}
            </span>
            {(scratchEnabled || isCompleted) && (
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px]">
                <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300 font-medium">
                  <span className="w-2 h-2 rounded-sm bg-amber-500 inline-block" />
                  LOW
                </span>
                <span className="inline-flex items-center gap-1 text-fuchsia-700 dark:text-fuchsia-300 font-medium">
                  <span className="w-2 h-2 rounded-sm bg-fuchsia-500 inline-block" />
                  MID
                </span>
                <span className="inline-flex items-center gap-1 text-cyan-700 dark:text-cyan-300 font-medium">
                  <span className="w-2 h-2 rounded-sm bg-cyan-500 inline-block" />
                  HIGH
                </span>
                <span className="inline-flex items-center gap-1 text-indigo-700 dark:text-indigo-300 font-medium">
                  <span className="w-2 h-2 rounded-sm bg-indigo-500 inline-block" />
                  Active
                </span>
                <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-medium">
                  <span className="w-2 h-2 rounded-sm border border-dashed border-rose-500 bg-rose-500/20 inline-block" />
                  Cut
                </span>
              </div>
            )}
          </div>
          <span
            dir="ltr"
            className="font-mono tabular-nums text-slate-500 dark:text-slate-400"
          >
            {activeLow !== null && activeHigh !== null
              ? `active: ${activeRangeSize} / ${ARRAY.length}`
              : `0 .. ${ARRAY.length - 1}`}
          </span>
        </div>

        {/* Gamified Mission HUD when Boundary Scratchpad is open */}
        <AnimatePresence>
          {!isCompleted && scratchEnabled && (
            <motion.div
              key="gamified-hud"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="mb-3 rounded-xl border border-indigo-200/80 dark:border-indigo-500/25 bg-gradient-to-r from-amber-50/70 via-violet-50/70 to-cyan-50/70 dark:from-amber-500/10 dark:via-violet-500/12 dark:to-cyan-500/10 px-3.5 py-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1 font-semibold text-amber-700 dark:text-amber-300">
                    <Zap className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="font-mono tabular-nums">{xp} XP</span>
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-fuchsia-700 dark:text-fuchsia-300">
                    <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="font-mono tabular-nums">
                      {halvingStreak}x Streak
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1 font-medium text-cyan-700 dark:text-cyan-300">
                    <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="font-mono tabular-nums">{moves} moves</span>
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 font-semibold text-violet-700 dark:text-violet-200">
                  <Trophy className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
                  {rankLabel}
                </span>
              </div>

              {/* Search-space Elimination Progress Bar */}
              <div className="mt-2 flex items-center gap-2.5">
                <div className="flex-1 h-1.5 rounded-full bg-slate-200/90 dark:bg-slate-800 overflow-hidden">
                  <motion.div
                    initial={false}
                    animate={{ width: `${Math.min(100, Math.max(4, eliminationPct))}%` }}
                    transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                    className={`h-full rounded-full ${
                      !isTargetInScratchRange
                        ? 'bg-gradient-to-r from-rose-500 to-orange-500'
                        : isScratchTargetLocked
                        ? 'bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400'
                        : 'bg-gradient-to-r from-amber-500 via-fuchsia-500 to-cyan-500'
                    }`}
                  />
                </div>
                <span
                  dir="ltr"
                  className="text-[10px] font-mono tabular-nums text-slate-600 dark:text-slate-300 shrink-0"
                >
                  {eliminatedCount} cut ({eliminationPct}%)
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Interactive Color-Coded 9-Tile Array Stage */}
        <div dir="ltr" className="overflow-x-auto pb-1 thin-scrollbar">
          <div className="grid grid-cols-9 gap-1 sm:gap-1.5 min-w-[290px] pt-6 pb-7 px-0.5">
            {ARRAY.map((value, idx) => {
              const hasBounds = activeLow !== null && activeHigh !== null;
              const inRange = !hasBounds
                ? true
                : idx >= activeLow && idx <= activeHigh;
              const isEliminatedLeft = hasBounds && idx < activeLow;
              const isEliminatedRight = hasBounds && idx > activeHigh;
              const isMid = activeMid === idx;
              const isLow = activeLow === idx;
              const isHigh = activeHigh === idx;
              const isHovered = hoveredIdx === idx;
              const hoverTarget = scratchEnabled ? getHoverTargetPointer(idx) : null;

              const isFoundMatch =
                (isCompleted &&
                  activeStep?.outcome === 'found' &&
                  isMid &&
                  value === TARGET) ||
                (!isCompleted && isScratchTargetLocked && isMid && value === TARGET);

              // Distinct color palette per role so learners immediately differentiate every boundary & zone
              let tileColorClass = '';
              if (isFoundMatch) {
                tileColorClass =
                  'bg-gradient-to-b from-emerald-100 to-emerald-50 dark:from-emerald-500/35 dark:to-teal-500/20 border-emerald-500 dark:border-emerald-400 text-emerald-950 dark:text-emerald-50 shadow-[0_0_20px_rgba(16,185,129,0.42)] ring-2 ring-emerald-400/50';
              } else if (isMid) {
                tileColorClass =
                  'bg-gradient-to-b from-fuchsia-100 via-violet-100 to-violet-50 dark:from-fuchsia-500/35 dark:via-violet-500/30 dark:to-indigo-500/25 border-fuchsia-500 dark:border-fuchsia-400 text-fuchsia-950 dark:text-white shadow-[0_0_18px_rgba(217,70,239,0.38)] ring-2 ring-fuchsia-400/45';
              } else if (isLow && isHigh) {
                tileColorClass =
                  'bg-gradient-to-br from-amber-100 via-violet-100 to-cyan-100 dark:from-amber-500/30 dark:via-violet-500/25 dark:to-cyan-500/30 border-amber-500 dark:border-amber-400 text-slate-950 dark:text-white shadow-md';
              } else if (isLow) {
                tileColorClass =
                  'bg-gradient-to-b from-amber-100 to-amber-50 dark:from-amber-500/30 dark:to-orange-500/15 border-amber-500 dark:border-amber-400 text-amber-950 dark:text-amber-100 shadow-[0_0_14px_rgba(245,158,11,0.32)] ring-1 ring-amber-400/40';
              } else if (isHigh) {
                tileColorClass =
                  'bg-gradient-to-b from-cyan-100 to-sky-50 dark:from-cyan-500/30 dark:to-sky-500/15 border-cyan-500 dark:border-cyan-400 text-cyan-950 dark:text-cyan-100 shadow-[0_0_14px_rgba(6,182,212,0.32)] ring-1 ring-cyan-400/40';
              } else if (hasBounds && inRange) {
                tileColorClass =
                  'bg-indigo-50/90 dark:bg-indigo-500/15 border-indigo-300 dark:border-indigo-400/45 text-indigo-950 dark:text-indigo-100 shadow-xs';
              } else if (isEliminatedLeft) {
                tileColorClass =
                  'bg-rose-50/70 dark:bg-rose-500/10 border-rose-300/80 dark:border-rose-500/30 border-dashed text-rose-400 dark:text-rose-300/60';
              } else if (isEliminatedRight) {
                tileColorClass =
                  'bg-orange-50/60 dark:bg-slate-800/50 border-slate-300/80 dark:border-slate-600/35 border-dashed text-slate-400 dark:text-slate-500';
              } else {
                // Idle state (scratchpad off): distinct subtle hover hues across left/mid/right
                const idleHover =
                  idx < 4
                    ? 'hover:border-amber-400 dark:hover:border-amber-400 hover:bg-amber-50/80 dark:hover:bg-amber-500/15'
                    : idx === 4
                    ? 'hover:border-fuchsia-400 dark:hover:border-fuchsia-400 hover:bg-fuchsia-50/80 dark:hover:bg-fuchsia-500/15'
                    : 'hover:border-cyan-400 dark:hover:border-cyan-400 hover:bg-cyan-50/80 dark:hover:bg-cyan-500/15';
                tileColorClass = `bg-white dark:bg-[#090F22] border-slate-200 dark:border-indigo-500/25 text-slate-900 dark:text-slate-100 ${idleHover}`;
              }

              // Distinct hover preview ring when Scratchpad is active
              const scratchHoverClass =
                !isCompleted && scratchEnabled
                  ? hoverTarget === 'low'
                    ? 'hover:border-amber-500 dark:hover:border-amber-300 hover:ring-2 hover:ring-amber-400/60'
                    : 'hover:border-cyan-500 dark:hover:border-cyan-300 hover:ring-2 hover:ring-cyan-400/60'
                  : '';

              return (
                <div
                  key={idx}
                  className="relative flex flex-col items-center min-w-0"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx((prev) => (prev === idx ? null : prev))}
                >
                  {/* Top Pointer Slot: MID or live Hover Action Tag */}
                  <div className="h-5 mb-1 flex items-end justify-center w-full">
                    {isMid ? (
                      <motion.div
                        layoutId="bs-mid-pointer"
                        transition={{
                          type: 'spring',
                          stiffness: 420,
                          damping: 30,
                        }}
                        className={`text-[10px] font-mono font-bold tracking-tight whitespace-nowrap px-1 rounded ${
                          isFoundMatch
                            ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/15'
                            : 'text-fuchsia-700 dark:text-fuchsia-300 bg-fuchsia-500/15'
                        }`}
                      >
                        {isFoundMatch ? 'mid ✓' : 'mid ↓'}
                      </motion.div>
                    ) : !isCompleted && scratchEnabled && isHovered ? (
                      <motion.span
                        initial={{ opacity: 0, y: 2 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`text-[9px] font-mono font-bold whitespace-nowrap px-1 rounded ${
                          hoverTarget === 'low'
                            ? 'text-amber-700 dark:text-amber-300 bg-amber-500/15'
                            : 'text-cyan-700 dark:text-cyan-300 bg-cyan-500/15'
                        }`}
                      >
                        {hoverTarget === 'low' ? '→low' : '→high'}
                      </motion.span>
                    ) : null}
                  </div>

                  {/* Interactive Array Tile */}
                  <motion.button
                    type="button"
                    disabled={isCompleted}
                    onClick={() => handleTileClick(idx)}
                    whileHover={!isCompleted ? { y: -3, scale: 1.06 } : undefined}
                    whileTap={!isCompleted ? { scale: 0.96 } : undefined}
                    animate={{
                      opacity: inRange ? 1 : isHovered && scratchEnabled ? 0.78 : 0.42,
                      scale: isFoundMatch ? 1.06 : isMid ? 1.04 : isLow || isHigh ? 1.02 : inRange ? 1 : 0.95,
                    }}
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    className={`relative w-full py-2 px-0.5 min-h-[50px] sm:min-h-[56px] rounded-xl border-2 flex flex-col items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 ${tileColorClass} ${scratchHoverClass} ${
                      !isCompleted ? 'cursor-pointer' : 'cursor-default'
                    }`}
                    aria-label={`Index ${idx}, value ${value}`}
                  >
                    {isFoundMatch && (
                      <Sparkles
                        className="w-3 h-3 text-emerald-500 dark:text-emerald-300 absolute top-1 right-1"
                        aria-hidden="true"
                      />
                    )}
                    <span
                      className={`font-mono text-xs sm:text-sm font-bold tabular-nums leading-tight ${
                        !inRange ? 'line-through decoration-1' : ''
                      }`}
                    >
                      {value}
                    </span>
                    <span
                      className={`text-[10px] font-mono tabular-nums mt-0.5 leading-tight ${
                        isFoundMatch
                          ? 'text-emerald-700 dark:text-emerald-200'
                          : isMid
                          ? 'text-fuchsia-700 dark:text-fuchsia-200'
                          : isLow
                          ? 'text-amber-700 dark:text-amber-200'
                          : isHigh
                          ? 'text-cyan-700 dark:text-cyan-200'
                          : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      [{idx}]
                    </span>
                  </motion.button>

                  {/* Bottom Pointer Slot: LOW (Amber) & HIGH (Cyan) */}
                  <div className="h-5 mt-1.5 flex items-start justify-center gap-0.5 w-full">
                    {isLow && (
                      <motion.span
                        layoutId="bs-low-pointer"
                        transition={{
                          type: 'spring',
                          stiffness: 420,
                          damping: 30,
                        }}
                        className="text-[10px] font-mono font-bold px-1 rounded bg-amber-500/20 text-amber-800 dark:text-amber-300 whitespace-nowrap"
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
                          damping: 30,
                        }}
                        className="text-[10px] font-mono font-bold px-1 rounded bg-cyan-500/20 text-cyan-800 dark:text-cyan-300 whitespace-nowrap"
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

      {/* Mode 1: Active Run — Gamified Non-Spoiler Boundary Scratchpad Controls */}
      <AnimatePresence mode="wait">
        {!isCompleted && scratchEnabled && (
          <motion.div
            key="scratchpad-panel"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="mt-3 pt-4 border-t border-slate-200/80 dark:border-indigo-500/15 space-y-3.5"
          >
            {/* Live Gamified Feedback Banner */}
            <AnimatePresence mode="wait">
              {feedback && (
                <motion.div
                  key={feedback.id}
                  initial={{ opacity: 0, scale: 0.98, y: -4 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  transition={{ duration: 0.16 }}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium border ${
                    feedback.tone === 'hit'
                      ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-300 dark:border-emerald-400/40 text-emerald-900 dark:text-emerald-200'
                      : feedback.tone === 'warn'
                      ? 'bg-rose-50 dark:bg-rose-500/15 border-rose-300 dark:border-rose-400/40 text-rose-900 dark:text-rose-200'
                      : feedback.tone === 'xp'
                      ? 'bg-violet-50 dark:bg-violet-500/15 border-violet-300 dark:border-violet-400/40 text-violet-900 dark:text-violet-200'
                      : 'bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-indigo-500/20 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {feedback.tone === 'hit' ? (
                    <Sparkles className="w-4 h-4 text-emerald-500 shrink-0" />
                  ) : feedback.tone === 'warn' ? (
                    <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                  ) : feedback.tone === 'xp' ? (
                    <Zap className="w-4 h-4 text-amber-500 shrink-0" />
                  ) : (
                    <Crosshair className="w-4 h-4 text-cyan-500 shrink-0" />
                  )}
                  <span>{feedback.text}</span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Pointer Selector + Quick Halving Decision Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 me-1">
                  Click sets:
                </span>
                {(
                  [
                    {
                      id: 'smart',
                      label: 'Smart',
                      activeClass:
                        'bg-violet-600 text-white border-violet-500',
                    },
                    {
                      id: 'low',
                      label: 'LOW',
                      activeClass:
                        'bg-amber-500 text-slate-950 border-amber-400',
                    },
                    {
                      id: 'high',
                      label: 'HIGH',
                      activeClass:
                        'bg-cyan-500 text-slate-950 border-cyan-400',
                    },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setPointerMode(mode.id)}
                    className={`px-2.5 py-1 text-[11px] font-mono font-semibold rounded-lg border transition-colors ${
                      pointerMode === mode.id
                        ? mode.activeClass
                        : 'bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-indigo-500/25 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleResetScratchpad}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg border border-slate-200 dark:border-indigo-500/25 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                {ui.resetBounds}
              </button>
            </div>

            {/* Tactile Halving Decision Buttons (User chooses Left or Right — zero spoiler!) */}
            {activeMid !== null && !isScratchTargetLocked && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={activeMid - 1 < scratchLow}
                  onClick={() => applyBoundsUpdate(scratchLow, activeMid - 1, true)}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-cyan-300 dark:border-cyan-500/40 bg-cyan-50/80 dark:bg-cyan-500/15 text-cyan-900 dark:text-cyan-200 hover:bg-cyan-100 dark:hover:bg-cyan-500/25 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  Search Left Half (high = {activeMid - 1})
                </button>
                <button
                  type="button"
                  disabled={activeMid + 1 > scratchHigh}
                  onClick={() => applyBoundsUpdate(activeMid + 1, scratchHigh, true)}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-amber-300 dark:border-amber-500/40 bg-amber-50/80 dark:bg-amber-500/15 text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-500/25 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                >
                  Search Right Half (low = {activeMid + 1})
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            )}

            {/* Color-Coded Sliders */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block rounded-xl p-2.5 border border-amber-200/80 dark:border-amber-500/25 bg-amber-50/40 dark:bg-amber-500/5">
                <div className="flex items-center justify-between text-xs font-medium text-amber-900 dark:text-amber-200 mb-1.5">
                  <span>{ui.lowBoundaryLabel}</span>
                  <span
                    dir="ltr"
                    className="font-mono font-bold tabular-nums text-amber-700 dark:text-amber-300"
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
                  className="w-full accent-amber-500 cursor-pointer"
                />
              </label>

              <label className="block rounded-xl p-2.5 border border-cyan-200/80 dark:border-cyan-500/25 bg-cyan-50/40 dark:bg-cyan-500/5">
                <div className="flex items-center justify-between text-xs font-medium text-cyan-900 dark:text-cyan-200 mb-1.5">
                  <span>{ui.highBoundaryLabel}</span>
                  <span
                    dir="ltr"
                    className="font-mono font-bold tabular-nums text-cyan-700 dark:text-cyan-300"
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
                  className="w-full accent-cyan-500 cursor-pointer"
                />
              </label>
            </div>

            {/* Live Midpoint Formula Readout */}
            {activeMid !== null && (
              <div
                dir="ltr"
                className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono tabular-nums text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-[#090F22] border border-fuchsia-200 dark:border-fuchsia-500/30 rounded-xl px-4 py-3"
              >
                <span>
                  mid = floor((
                  <strong className="text-amber-600 dark:text-amber-300">
                    {scratchLow}
                  </strong>{' '}
                  +{' '}
                  <strong className="text-cyan-600 dark:text-cyan-300">
                    {scratchHigh}
                  </strong>
                  ) / 2) ={' '}
                  <strong className="text-fuchsia-700 dark:text-fuchsia-300">
                    {activeMid}
                  </strong>
                </span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                  ·
                </span>
                <span>
                  Array[{activeMid}] ={' '}
                  <strong
                    className={
                      isScratchTargetLocked
                        ? 'text-emerald-600 dark:text-emerald-300'
                        : 'text-slate-900 dark:text-white'
                    }
                  >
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
                  <span className="text-amber-600 dark:text-amber-300 font-semibold">
                    low={activeStep.low}
                  </span>
                  ,{' '}
                  <span className="text-cyan-600 dark:text-cyan-300 font-semibold">
                    high={activeStep.high}
                  </span>
                  ,{' '}
                  <span className="text-fuchsia-600 dark:text-fuchsia-300 font-semibold">
                    mid={activeStep.mid}
                  </span>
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
                    <th className="py-2 px-2 text-amber-600 dark:text-amber-300">{ui.tableLow}</th>
                    <th className="py-2 px-2 text-cyan-600 dark:text-cyan-300">{ui.tableHigh}</th>
                    <th className="py-2 px-2 text-fuchsia-600 dark:text-fuchsia-300">{ui.tableMid}</th>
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
                        <td className="py-2 px-2 text-amber-700 dark:text-amber-300 font-semibold">{step.low}</td>
                        <td className="py-2 px-2 text-cyan-700 dark:text-cyan-300 font-semibold">{step.high}</td>
                        <td className="py-2 px-2 text-fuchsia-700 dark:text-fuchsia-300 font-semibold">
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
