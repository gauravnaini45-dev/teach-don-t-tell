import { motion } from 'motion/react';
import {
  CheckCircle2,
  Compass,
  BookOpen,
  RotateCcw,
  ArrowRight,
} from 'lucide-react';
import { UnderstandingSummary } from '../shared/conceptCard';

interface UnderstandingSummaryCardProps {
  summary: UnderstandingSummary;
  onStartNewRun: () => void;
  onOpenCodeLab: () => void;
  isResetting: boolean;
}

export function UnderstandingSummaryCard({
  summary,
  onStartNewRun,
  onOpenCodeLab,
  isResetting,
}: UnderstandingSummaryCardProps) {
  const tone =
    summary.label === 'Demonstrated Understanding'
      ? {
          surface: 'bg-emerald-50/70 border-emerald-200',
          title: 'text-emerald-900',
          icon: <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" aria-hidden="true" />,
          subtitle: 'Solved independently before receiving any hint',
        }
      : summary.label === 'Developing'
      ? {
          surface: 'bg-amber-50/70 border-amber-200',
          title: 'text-amber-950',
          icon: <Compass className="w-5 h-5 text-amber-700 shrink-0" aria-hidden="true" />,
          subtitle: 'Solved after receiving progressive hint guidance',
        }
      : {
          surface: 'bg-slate-50 border-slate-200',
          title: 'text-slate-900',
          icon: <BookOpen className="w-5 h-5 text-slate-700 shrink-0" aria-hidden="true" />,
          subtitle: 'Worked solution revealed to build core intuition',
        };

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
      aria-label="Understanding Summary"
      className={`rounded-2xl border p-6 space-y-5 ${tone.surface}`}
    >
      {/* Understanding Label Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="mt-0.5">{tone.icon}</div>
          <div>
            <p className="text-xs font-medium text-slate-600">
              Understanding Summary
            </p>
            <h3 className={`text-xl font-semibold tracking-tight mt-0.5 ${tone.title}`}>
              {summary.label}
            </h3>
            <p className="text-xs text-slate-600 mt-1">{tone.subtitle}</p>
          </div>
        </div>
      </div>

      {/* Evidence-based explanation */}
      <div className="space-y-4 pt-2 border-t border-black/5">
        <div>
          <h4 className="text-xs font-semibold text-slate-700">
            Why this level was assigned
          </h4>
          <p className="mt-1.5 text-sm text-slate-800 leading-relaxed">
            {summary.explanation}
          </p>
        </div>

        <div>
          <h4 className="text-xs font-semibold text-slate-700">
            Recommended next step
          </h4>
          <p className="mt-1.5 text-sm text-slate-800 leading-relaxed">
            {summary.nextStep}
          </p>
        </div>
      </div>

      {/* Clean unboxed run metadata */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono tabular-nums text-slate-600 pt-2 border-t border-black/5">
        <span>Turns used: {summary.turnsUsed} / 3</span>
        <span aria-hidden="true">·</span>
        <span>Hints used: {summary.hintsUsed}</span>
        <span aria-hidden="true">·</span>
        <span>
          Neutral clarification: {summary.clarificationUsed ? 'Used' : 'Not used'}
        </span>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-3 pt-1">
        <button
          type="button"
          onClick={onStartNewRun}
          disabled={isResetting}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 disabled:opacity-60 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
          {isResetting ? 'Starting...' : 'Start New Run'}
        </button>

        <button
          type="button"
          onClick={onOpenCodeLab}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-white border border-slate-200 text-slate-800 text-sm font-medium hover:bg-slate-50 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
        >
          Try Optional Code Lab
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </motion.section>
  );
}
