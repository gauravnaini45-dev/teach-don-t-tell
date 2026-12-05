import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import type { UiStrings } from '../i18n/translations';

interface HowItWorksViewProps {
  ui: UiStrings;
  onReturnToTutor: () => void;
}

export function HowItWorksView({ ui, onReturnToTutor }: HowItWorksViewProps) {
  const flowStages = [
    { step: '01', title: ui.flowTurn1Title, body: ui.flowTurn1Body },
    { step: '02', title: ui.flowTurn2Title, body: ui.flowTurn2Body },
    { step: '03', title: ui.flowTurn3Title, body: ui.flowTurn3Body },
  ];

  const understandingLevels = [
    { level: 'Demonstrated Understanding', criteria: ui.flowDemonstratedCrit },
    { level: 'Developing', criteria: ui.flowDevelopingCrit },
    { level: 'Getting Started', criteria: ui.flowGettingStartedCrit },
  ];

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
            {ui.flowKicker}
          </p>
          <h1 className="mt-1.5 text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900 dark:text-white text-balance">
            {ui.flowTitle}
          </h1>
        </div>
        <button
          type="button"
          onClick={onReturnToTutor}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-sky-600 dark:bg-sky-500 text-white dark:text-slate-950 text-sm font-medium hover:bg-sky-700 dark:hover:bg-sky-400 transition-colors whitespace-nowrap shrink-0"
        >
          {ui.returnToTutor}
          <ArrowRight className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {flowStages.map((stage) => (
          <section
            key={stage.step}
            className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-2.5"
          >
            <span className="font-mono text-xs font-semibold text-sky-700 dark:text-sky-400">
              {stage.step}
            </span>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              {stage.title}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {stage.body}
            </p>
          </section>
        ))}
      </div>

      <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-7">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          {ui.flowLevelsTitle}
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {ui.flowLevelsSub}
        </p>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-start border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-xs font-medium">
                <th className="py-2.5 pe-4">{ui.flowLevelCol}</th>
                <th className="py-2.5 ps-4">{ui.flowAwardedCol}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {understandingLevels.map((row) => (
                <tr key={row.level}>
                  <td className="py-3.5 pe-4 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                    {row.level}
                  </td>
                  <td className="py-3.5 ps-4 text-slate-600 dark:text-slate-300">
                    {row.criteria}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-7 space-y-3">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          {ui.flowSafeguardsTitle}
        </h2>
        <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          {ui.flowSafeguards.map((item, idx) => (
            <li key={idx}>— {item}</li>
          ))}
        </ul>
      </section>
    </motion.div>
  );
}
