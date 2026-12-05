import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { CONCEPT_CARD } from '../shared/conceptCard';

interface ConceptCardViewProps {
  onReturnToTutor: () => void;
}

export function ConceptCardView({ onReturnToTutor }: ConceptCardViewProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="max-w-4xl mx-auto space-y-8"
    >
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Concept Card · Core Reference Material
          </p>
          <h1 className="mt-1.5 text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900 text-balance">
            {CONCEPT_CARD.title}
          </h1>
        </div>

        <button
          type="button"
          onClick={onReturnToTutor}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-sky-600 text-white text-sm font-medium hover:bg-sky-700 transition-colors whitespace-nowrap shrink-0"
        >
          Back to Practice Tutor
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Learning Objective & Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-2xl p-6">
          <h2 className="text-base font-semibold text-slate-900">
            01. Learning Objective
          </h2>
          <p className="mt-3 text-sm text-slate-600 leading-relaxed">
            {CONCEPT_CARD.learningObjective}
          </p>
        </section>

        <section className="bg-white border border-slate-200 rounded-2xl p-6">
          <h2 className="text-base font-semibold text-slate-900">
            02. What Is Binary Search?
          </h2>
          <p className="mt-3 text-sm text-slate-600 leading-relaxed">
            {CONCEPT_CARD.overview}
          </p>
        </section>
      </div>

      {/* How It Works */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <h2 className="text-lg font-semibold text-slate-900">
            03. Step-by-Step Procedure
          </h2>
          <code className="text-xs sm:text-sm font-mono text-sky-800 bg-sky-50 border border-sky-200/70 rounded-lg px-3 py-1.5">
            mid = floor((low + high) / 2)
          </code>
        </div>
        <p className="mt-2 text-sm text-slate-500">
          For an array sorted in ascending order:
        </p>

        <ol className="mt-5 space-y-3.5 text-sm text-slate-700">
          {CONCEPT_CARD.algorithmSteps.map((step, index) => (
            <li key={index} className="flex items-start gap-3.5 leading-relaxed">
              <span className="font-mono text-xs font-semibold text-sky-700 mt-0.5 tabular-nums">
                0{index + 1}.
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </section>

      {/* Important Points & Evaluation Checkpoints */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-2xl p-6">
          <h2 className="text-base font-semibold text-slate-900">
            04. Key Properties
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
            {CONCEPT_CARD.importantPoints.map((point, index) => (
              <li key={index} className="flex items-start gap-2.5 leading-relaxed">
                <span className="text-slate-400 select-none" aria-hidden="true">
                  —
                </span>
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="bg-white border border-slate-200 rounded-2xl p-6">
          <h2 className="text-base font-semibold text-slate-900">
            05. Understanding Checkpoints
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
            {CONCEPT_CARD.evaluationCheckpoints.map((cp, index) => (
              <li key={index} className="flex items-start gap-2.5 leading-relaxed">
                <span className="text-slate-400 select-none" aria-hidden="true">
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
