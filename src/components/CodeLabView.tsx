import { useState } from 'react';
import { motion } from 'motion/react';
import { Play, RotateCcw, CheckCircle2, XCircle, ShieldCheck } from 'lucide-react';
import { CONCEPT_CARD, CodeTestCase } from '../shared/conceptCard';
import type { UiStrings } from '../i18n/translations';

interface CodeLabViewProps {
  ui: UiStrings;
}

interface TestResult {
  id: number;
  label: string;
  input: number[];
  target: number;
  expected: number;
  actual: string;
  passed: boolean;
  error?: string;
}

const STARTER_CODE = `function binarySearch(arr, target) {
  let low = 0;
  let high = arr.length - 1;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    if (arr[mid] === target) {
      return mid;
    } else if (arr[mid] < target) {
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }

  return -1;
}`;

function runInSandboxedWorker(
  userCode: string,
  testCases: readonly CodeTestCase[]
): Promise<{ results: TestResult[]; fatalError?: string }> {
  return new Promise((resolve) => {
    const workerSource = `
      "use strict";
      self.onmessage = function(event) {
        const { code, tests } = event.data;
        try {
          const factory = new Function(
            "fetch",
            "XMLHttpRequest",
            "WebSocket",
            "EventSource",
            "importScripts",
            "indexedDB",
            "caches",
            "navigator",
            "self",
            "globalThis",
            '"use strict";\\n' + code + '\\nif (typeof binarySearch !== "function") { throw new Error("Please define function binarySearch(arr, target)."); }\\nreturn binarySearch;'
          );
          const fn = factory(
            undefined,
            undefined,
            undefined,
            undefined,
            undefined,
            undefined,
            undefined,
            undefined,
            undefined,
            undefined
          );
          const results = tests.map((t) => {
            try {
              const copy = t.input.slice();
              const actual = fn(copy, t.target);
              const passed = actual === t.expected;
              return {
                id: t.id,
                label: t.label,
                input: t.input,
                target: t.target,
                expected: t.expected,
                actual: String(actual),
                passed,
              };
            } catch (err) {
              return {
                id: t.id,
                label: t.label,
                input: t.input,
                target: t.target,
                expected: t.expected,
                actual: "Error",
                passed: false,
                error: err && err.message ? String(err.message) : "Runtime error",
              };
            }
          });
          self.postMessage({ results });
        } catch (err) {
          self.postMessage({
            results: [],
            fatalError: err && err.message ? String(err.message) : "Syntax or compilation error",
          });
        }
      };
    `;

    const blob = new Blob([workerSource], { type: 'application/javascript' });
    const url = URL.createObjectURL(blob);
    const worker = new Worker(url);

    const cleanup = () => {
      worker.terminate();
      URL.revokeObjectURL(url);
    };

    const timeout = window.setTimeout(() => {
      cleanup();
      resolve({
        results: [],
        fatalError:
          'Execution timed out after 1.5 seconds. Check your loop condition (low <= high) and make sure low = mid + 1 or high = mid - 1 updates every iteration.',
      });
    }, 1500);

    worker.onmessage = (e) => {
      window.clearTimeout(timeout);
      cleanup();
      resolve(e.data);
    };

    worker.onerror = (e) => {
      window.clearTimeout(timeout);
      cleanup();
      resolve({
        results: [],
        fatalError: e.message || 'Execution failed inside browser sandbox.',
      });
    };

    worker.postMessage({ code: userCode, tests: testCases });
  });
}

export function CodeLabView({ ui }: CodeLabViewProps) {
  const [code, setCode] = useState(STARTER_CODE);
  const [results, setResults] = useState<TestResult[] | null>(null);
  const [fatalError, setFatalError] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  const handleRunTests = async () => {
    setIsRunning(true);
    setFatalError(null);
    const output = await runInSandboxedWorker(code, CONCEPT_CARD.codeTestCases);
    if (output.fatalError) {
      setFatalError(output.fatalError);
      setResults(null);
    } else {
      setResults(output.results);
    }
    setIsRunning(false);
  };

  const passedCount = results ? results.filter((r) => r.passed).length : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="max-w-6xl mx-auto space-y-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {ui.codeLabKicker}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
            {ui.codeLabTitle}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
            {ui.codeLabSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
          <ShieldCheck
            className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0"
            aria-hidden="true"
          />
          <span>{ui.codeLabSandboxNote}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Editor Pane (Code always stays LTR) */}
        <section className="lg:col-span-7 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
            <span
              dir="ltr"
              className="text-xs font-mono font-medium text-slate-600 dark:text-slate-300"
            >
              binarySearch.js
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setCode(STARTER_CODE);
                  setResults(null);
                  setFatalError(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                {ui.codeLabReset}
              </button>
              <button
                type="button"
                data-testid="codelab-run-button"
                onClick={handleRunTests}
                disabled={isRunning}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-sky-600 dark:bg-sky-500 text-white dark:text-slate-950 text-xs font-semibold hover:bg-sky-700 dark:hover:bg-sky-400 disabled:opacity-60 transition-colors whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                {isRunning ? ui.codeLabRunning : ui.codeLabRunTests}
              </button>
            </div>
          </div>

          <label htmlFor="code-editor" className="sr-only">
            Binary Search JavaScript implementation
          </label>
          <textarea
            id="code-editor"
            dir="ltr"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            spellCheck={false}
            rows={17}
            className="w-full p-5 font-mono text-sm leading-relaxed text-slate-900 dark:text-slate-100 bg-slate-50/40 dark:bg-slate-950/70 focus:outline-none resize-y"
          />
        </section>

        {/* Test Cases Pane */}
        <section className="lg:col-span-5 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-baseline justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              {ui.codeLabSuiteTitle}
            </h2>
            {results && (
              <span
                className={`text-xs font-mono font-semibold tabular-nums ${
                  passedCount === results.length
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-amber-700 dark:text-amber-400'
                }`}
              >
                {passedCount} / {results.length} {ui.codeLabPassedWord}
              </span>
            )}
          </div>

          {fatalError && (
            <div
              role="alert"
              className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-4 py-3 text-xs text-rose-900 dark:text-rose-200 leading-relaxed"
            >
              {fatalError}
            </div>
          )}

          <div className="space-y-3">
            {CONCEPT_CARD.codeTestCases.map((tc, index) => {
              const res = results?.find((r) => r.id === tc.id);
              return (
                <motion.div
                  key={tc.id}
                  initial={false}
                  animate={{ opacity: 1 }}
                  transition={{ delay: index * 0.03 }}
                  className={`rounded-xl border px-4 py-3 text-xs transition-colors ${
                    res
                      ? res.passed
                        ? 'bg-emerald-50/60 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-800/70'
                        : 'bg-rose-50/60 dark:bg-rose-950/35 border-rose-200 dark:border-rose-800/70'
                      : 'bg-slate-50/60 dark:bg-slate-900/70 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-medium text-slate-800 dark:text-slate-100">
                      {tc.label}
                    </span>
                    {res && (
                      <span
                        className={`inline-flex items-center gap-1 font-semibold whitespace-nowrap shrink-0 ${
                          res.passed
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-rose-700 dark:text-rose-400'
                        }`}
                      >
                        {res.passed ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            {ui.codeLabPass}
                          </>
                        ) : (
                          <>
                            <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            {ui.codeLabFail}
                          </>
                        )}
                      </span>
                    )}
                  </div>
                  <div
                    dir="ltr"
                    className="mt-1.5 font-mono tabular-nums text-[11px] text-slate-600 dark:text-slate-400 flex flex-wrap gap-x-3 gap-y-1"
                  >
                    <span>arr = [{tc.input.join(', ')}]</span>
                    <span>target = {tc.target}</span>
                    <span>expected = {tc.expected}</span>
                    {res && (
                      <span className="font-semibold text-slate-900 dark:text-white">
                        got = {res.actual}
                      </span>
                    )}
                  </div>
                  {res?.error && (
                    <p
                      dir="ltr"
                      className="mt-1 text-[11px] text-rose-700 dark:text-rose-400 font-mono"
                    >
                      {res.error}
                    </p>
                  )}
                </motion.div>
              );
            })}
          </div>
        </section>
      </div>
    </motion.div>
  );
}
