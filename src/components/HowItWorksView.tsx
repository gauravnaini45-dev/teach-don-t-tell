import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';

interface HowItWorksViewProps {
  onReturnToTutor: () => void;
}

const FLOW_STAGES = [
  {
    step: '01',
    title: 'Turn 1 — Initial Attempt',
    body: 'Submit your written Binary Search trace. If complete and accurate, the run finishes immediately with Demonstrated Understanding. If essential details are ambiguous, the tutor may ask one neutral clarifying question (with zero clues). Otherwise, it diagnoses your gap and offers Hint 1.',
  },
  {
    step: '02',
    title: 'Turn 2 — Guided Refinement',
    body: 'Respond to the clarifying question or Hint 1. Solving correctly after a neutral clarification still earns Demonstrated Understanding; solving after a hint earns Developing. If still incomplete, the tutor provides the next progressive hint (capped at 1 hint if clarification was used in Turn 1, or 2 hints total).',
  },
  {
    step: '03',
    title: 'Turn 3 — Final Attempt & Worked Trace',
    body: 'Take one final opportunity to complete the trace. If correct, the tutor summarizes your understanding. If still incomplete, the worked reference solution and interactive step-by-step animation unlock automatically with the Getting Started summary.',
  },
];

const UNDERSTANDING_LEVELS = [
  {
    level: 'Demonstrated Understanding',
    criteria: 'Correct before receiving any hint (neutral clarification does not lower this level).',
  },
  {
    level: 'Developing',
    criteria: 'Correct after receiving one or more progressive hints.',
  },
  {
    level: 'Getting Started',
    criteria: 'Required the worked solution via Turn 3 completion or explicit Show Solution.',
  },
];

export function HowItWorksView({ onReturnToTutor }: HowItWorksViewProps) {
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
            Interaction Design · Teach, Don&apos;t Tell
          </p>
          <h1 className="mt-1.5 text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900 text-balance">
            How the Socratic Tutoring Flow Works
          </h1>
        </div>
        <button
          type="button"
          onClick={onReturnToTutor}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-sky-600 text-white text-sm font-medium hover:bg-sky-700 transition-colors whitespace-nowrap shrink-0"
        >
          Return to Tutor
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Three-turn flow */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {FLOW_STAGES.map((stage) => (
          <section
            key={stage.step}
            className="bg-white border border-slate-200 rounded-2xl p-6 space-y-2.5"
          >
            <span className="font-mono text-xs font-semibold text-sky-700">
              {stage.step}
            </span>
            <h2 className="text-base font-semibold text-slate-900">
              {stage.title}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              {stage.body}
            </p>
          </section>
        ))}
      </div>

      {/* Understanding Labels Table */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7">
        <h2 className="text-lg font-semibold text-slate-900">
          Understanding Labels
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Labels are enforced strictly by server-side session state without arbitrary percentage scores.
        </p>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 text-xs font-medium">
                <th className="py-2.5 pr-4">Understanding Level</th>
                <th className="py-2.5 pl-4">Awarded When</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {UNDERSTANDING_LEVELS.map((row) => (
                <tr key={row.level}>
                  <td className="py-3.5 pr-4 font-semibold text-slate-900 whitespace-nowrap">
                    {row.level}
                  </td>
                  <td className="py-3.5 pl-4 text-slate-600">{row.criteria}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Guardrails Summary */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">
          Safeguards &amp; Application-Enforced Limits
        </h2>
        <ul className="space-y-2 text-sm text-slate-600 leading-relaxed">
          <li>
            — Turn count (max 3), hint count (max 2, or 1 after clarification), and
            clarification count (max 1) are tracked and enforced on the Express backend.
          </li>
          <li>
            — Empty, off-topic, and prompt-injection messages consume a learner turn and
            receive a concise redirect without counting as a hint or revealing system instructions.
          </li>
          <li>
            — Plain requests to see the answer or clicking Show Solution immediately reveal the
            worked trace and end the run; instruction-override attacks never trigger Show Solution.
          </li>
          <li>
            — No personal learner data is collected or persisted; clicking Start New Run creates
            an independent session from scratch.
          </li>
        </ul>
      </section>
    </motion.div>
  );
}
