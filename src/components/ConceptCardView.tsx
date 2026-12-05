import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { CONCEPT_CARD } from '../shared/conceptCard';
import type { UiStrings } from '../i18n/translations';

interface ConceptCardViewProps {
  ui: UiStrings;
  onReturnToTutor: () => void;
}

export function ConceptCardView({ ui, onReturnToTutor }: ConceptCardViewProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="max-w-4xl mx-auto space-y-8"
    >
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {ui.conceptCardKicker}
          </p>
          <h1 className="mt-1.5 text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900 dark:text-white text-balance">
            {CONCEPT_CARD.title}
          </h1>
        </div>

        <button
          type="button"
          onClick={onReturnToTutor}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-sky-600 dark:bg-sky-500 text-white dark:text-slate-950 text-sm font-medium hover:bg-sky-700 dark:hover:bg-sky-400 transition-colors whitespace-nowrap shrink-0"
        >
          {ui.backToTutor}
          <ArrowRight className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
        </button>
      </div>

      {/* Learning Objective & Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            {ui.conceptSec1}
          </h2>
          <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {ui.learningObjectiveText}
          </p>
        </section>

        <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            {ui.conceptSec2}
          </h2>
          <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {ui.overviewText}
          </p>
        </section>
      </div>

      {/* How It Works */}
      <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            {ui.conceptSec3}
          </h2>
          <code
            dir="ltr"
            className="text-xs sm:text-sm font-mono text-sky-800 dark:text-sky-200 bg-sky-50 dark:bg-sky-950/60 border border-sky-200/70 dark:border-sky-800 rounded-lg px-3 py-1.5"
          >
            mid = floor((low + high) / 2)
          </code>
        </div>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          {ui.conceptSec3Sub}
        </p>

        <ol className="mt-5 space-y-3.5 text-sm text-slate-700 dark:text-slate-200">
          {ui.algorithmSteps.map((step, index) => (
            <li key={index} className="flex items-start gap-3.5 leading-relaxed">
              <span className="font-mono text-xs font-semibold text-sky-700 dark:text-sky-400 mt-0.5 tabular-nums">
                0{index + 1}.
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </section>

      {/* Important Points & Evaluation Checkpoints */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            {ui.conceptSec4}
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
            {ui.importantPoints.map((point, index) => (
              <li key={index} className="flex items-start gap-2.5 leading-relaxed">
                <span className="text-slate-400 dark:text-slate-500 select-none" aria-hidden="true">
                  —
                </span>
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            {ui.conceptSec5}
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
            {ui.evaluationCheckpoints.map((cp, index) => (
              <li key={index} className="flex items-start gap-2.5 leading-relaxed">
                <span className="text-slate-400 dark:text-slate-500 select-none" aria-hidden="true">
                  —
                </span>
                <span>{cp}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </motion.div>
  );
}
