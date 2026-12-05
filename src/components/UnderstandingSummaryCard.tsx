import { motion } from 'motion/react';
import {
  CheckCircle2,
  Compass,
  BookOpen,
  RotateCcw,
  ArrowRight,
} from 'lucide-react';
import { UnderstandingSummary } from '../shared/conceptCard';
import type { UiStrings } from '../i18n/translations';

interface UnderstandingSummaryCardProps {
  summary: UnderstandingSummary;
  ui: UiStrings;
  onStartNewRun: () => void;
  onOpenCodeLab: () => void;
  isResetting: boolean;
}

export function UnderstandingSummaryCard({
  summary,
  ui,
  onStartNewRun,
  onOpenCodeLab,
  isResetting,
}: UnderstandingSummaryCardProps) {
  const tone =
    summary.label === 'Demonstrated Understanding'
      ? {
          surface:
            'bg-emerald-50/70 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-800/70',
          title: 'text-emerald-900 dark:text-emerald-200',
          icon: (
            <CheckCircle2
              className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0"
              aria-hidden="true"
            />
          ),
          subtitle: ui.labelDemonstratedSub,
        }
      : summary.label === 'Developing'
      ? {
          surface:
            'bg-amber-50/70 dark:bg-amber-950/35 border-amber-200 dark:border-amber-800/70',
          title: 'text-amber-950 dark:text-amber-200',
          icon: (
            <Compass
              className="w-5 h-5 text-amber-700 dark:text-amber-400 shrink-0"
              aria-hidden="true"
            />
          ),
          subtitle: ui.labelDevelopingSub,
        }
      : {
          surface:
            'bg-slate-50 dark:bg-slate-900/70 border-slate-200 dark:border-slate-700',
          title: 'text-slate-900 dark:text-white',
          icon: (
            <BookOpen
              className="w-5 h-5 text-slate-700 dark:text-slate-300 shrink-0"
              aria-hidden="true"
            />
          ),
          subtitle: ui.labelGettingStartedSub,
        };

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
      data-testid="understanding-summary"
      aria-label={ui.understandingSummaryTitle}
      className={`rounded-2xl border p-6 space-y-5 ${tone.surface}`}
    >
      {/* Exact Canonical Understanding Label + Localized Subtitle */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="mt-0.5">{tone.icon}</div>
          <div>
            <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
              {ui.understandingSummaryTitle}
            </p>
            <h3
              data-testid="understanding-label"
              className={`text-xl font-semibold tracking-tight mt-0.5 ${tone.title}`}
            >
              {summary.label}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
              {tone.subtitle}
            </p>
          </div>
        </div>
      </div>

      {/* Evidence-based explanation */}
      <div className="space-y-4 pt-2 border-t border-black/5 dark:border-white/10">
        <div>
          <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            {ui.whyAssignedHeading}
          </h4>
          <p
            data-testid="summary-explanation"
            className="mt-1.5 text-sm text-slate-800 dark:text-slate-100 leading-relaxed"
          >
            {summary.explanation}
          </p>
        </div>

        <div>
          <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            {ui.recommendedNextStepHeading}
          </h4>
          <p
            data-testid="summary-next-step"
            className="mt-1.5 text-sm text-slate-800 dark:text-slate-100 leading-relaxed"
          >
            {summary.nextStep}
          </p>
        </div>
      </div>

      {/* Clean unboxed run metadata */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300 pt-2 border-t border-black/5 dark:border-white/10">
        <span>
          {ui.turnsUsedLabel}: {summary.turnsUsed} / 3
        </span>
        <span aria-hidden="true">·</span>
        <span>
          {ui.hintsUsedLabel}: {summary.hintsUsed}
        </span>
        <span aria-hidden="true">·</span>
        <span>
          {ui.neutralClarificationLabel}:{' '}
          {summary.clarificationUsed ? ui.usedWord : ui.notUsedWord}
        </span>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-3 pt-1">
        <button
          type="button"
          data-testid="start-new-run-button"
          onClick={onStartNewRun}
          disabled={isResetting}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 dark:bg-sky-500 text-white dark:text-slate-950 text-sm font-medium hover:bg-slate-800 dark:hover:bg-sky-400 disabled:opacity-60 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
          {isResetting ? ui.starting : ui.startNewRun}
        </button>

        <button
          type="button"
          onClick={onOpenCodeLab}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
        >
          {ui.tryCodeLab}
          <ArrowRight className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
        </button>
      </div>
    </motion.section>
  );
}
