import { useCallback, useEffect, useState } from 'react';
import { MotionConfig, motion, AnimatePresence } from 'motion/react';
import { ArrowRight, BookOpen, RotateCcw } from 'lucide-react';
import {
  CONCEPT_CARD,
  SupportedLanguage,
  TutorRunState,
} from './shared/conceptCard';
import {
  createTutorRun,
  requestShowSolution,
  submitLearnerTurn,
  updateRunLanguage,
} from './api/tutorClient';
import { LandingHomeView } from './components/LandingHomeView';
import { BinarySearchStage } from './components/BinarySearchStage';
import { TutorConversation } from './components/TutorConversation';
import { ConceptCardView } from './components/ConceptCardView';
import { CodeLabView } from './components/CodeLabView';
import { HowItWorksView } from './components/HowItWorksView';

type ActiveView = 'home' | 'tutor' | 'concept' | 'codelab' | 'flow';

const NAV_ITEMS: { id: ActiveView; label: string }[] = [
  { id: 'home', label: 'Overview' },
  { id: 'tutor', label: 'Practice Tutor' },
  { id: 'concept', label: 'Concept Card' },
  { id: 'codelab', label: 'Code Lab' },
  { id: 'flow', label: 'Flow Guide' },
];

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('home');
  const [run, setRun] = useState<TutorRunState | null>(null);
  const [language, setLanguage] = useState<SupportedLanguage>('English');
  const [isLoadingRun, setIsLoadingRun] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const navigateTo = useCallback((view: ActiveView) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const startFreshRun = useCallback(
    async (targetLanguage?: SupportedLanguage, switchToTutor = false) => {
      const lang = targetLanguage ?? language;
      setIsResetting(true);
      setErrorMessage(null);
      try {
        const nextRun = await createTutorRun(lang);
        setRun(nextRun);
        if (switchToTutor) {
          navigateTo('tutor');
        }
      } catch (err) {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Unable to start a new tutoring run.'
        );
      } finally {
        setIsLoadingRun(false);
        setIsResetting(false);
      }
    },
    [language, navigateTo]
  );

  useEffect(() => {
    void startFreshRun('English', false);
    // Run once on initial mount so Practice Tutor is instantly ready
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmitTurn = async (text: string) => {
    if (!run || isSubmitting) return;
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const updated = await submitLearnerTurn(run.runId, text, language);
      setRun(updated);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to evaluate your response.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleShowSolution = async () => {
    if (!run || isSubmitting) return;
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const updated = await requestShowSolution(run.runId, language);
      setRun(updated);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to reveal the solution.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLanguageChange = async (nextLang: SupportedLanguage) => {
    setLanguage(nextLang);
    if (!run) return;
    try {
      const updated = await updateRunLanguage(run.runId, nextLang);
      setRun(updated);
    } catch {
      // Language is also forwarded on each turn
    }
  };

  const handlePrimaryHeaderAction = () => {
    if (activeView === 'tutor') {
      void startFreshRun(language, true);
    } else {
      navigateTo('tutor');
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
        {/* Top Bar Contract: 3 zones separated by gap-8 */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
            {/* Zone 1: Single text element wordmark */}
            <button
              type="button"
              onClick={() => navigateTo('home')}
              className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-600"
            >
              SocraticLab
            </button>

            {/* Zone 2: 5 clean single-line text nav links */}
            <nav
              aria-label="Primary navigation"
              className="hidden md:flex items-center gap-7 text-sm font-medium"
            >
              {NAV_ITEMS.map((item) => {
                const isActive = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTo(item.id)}
                    className={`relative py-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-600 ${
                      isActive
                        ? 'text-slate-950'
                        : 'text-slate-600 hover:text-slate-950'
                    }`}
                  >
                    {item.label}
                    {isActive && (
                      <motion.span
                        layoutId="primary-nav-underline"
                        transition={{
                          type: 'spring',
                          stiffness: 480,
                          damping: 36,
                        }}
                        className="absolute inset-x-0 -bottom-[17px] h-0.5 bg-sky-600"
                      />
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Zone 3: 1 Primary Action */}
            <div className="flex items-center shrink-0">
              <button
                type="button"
                onClick={handlePrimaryHeaderAction}
                disabled={isResetting || isSubmitting}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
              >
                {activeView === 'tutor' ? (
                  <>
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    Start New Run
                  </>
                ) : (
                  <>
                    Start Practice
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Mobile compact nav bar */}
          <nav
            aria-label="Mobile navigation"
            className="md:hidden border-t border-slate-100 px-4 py-2 flex items-center gap-4 overflow-x-auto thin-scrollbar"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`text-xs font-medium py-1 whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-sky-700 underline underline-offset-4'
                      : 'text-slate-600'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        </header>

        {/* Main Content */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <AnimatePresence mode="wait">
            {activeView === 'home' && (
              <LandingHomeView
                key="view-home"
                onLaunchTutor={() => navigateTo('tutor')}
                onOpenConceptCard={() => navigateTo('concept')}
                onOpenCodeLab={() => navigateTo('codelab')}
              />
            )}

            {activeView === 'tutor' && (
              <motion.div
                key="view-tutor"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-6"
              >
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-slate-500">
                      Binary Search Concept Card · Teach, Don&apos;t Tell
                    </p>
                    <h1 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 text-balance">
                      Discover Binary Search by tracing the boundaries yourself
                    </h1>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigateTo('concept')}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-700 hover:text-sky-900 transition-colors whitespace-nowrap shrink-0"
                  >
                    <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                    Read Concept Card Notes
                  </button>
                </div>

                {isLoadingRun && !run ? (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <div className="lg:col-span-7 h-[420px] rounded-2xl bg-white border border-slate-200 animate-pulse" />
                    <div className="lg:col-span-5 h-[560px] rounded-2xl bg-white border border-slate-200 animate-pulse" />
                  </div>
                ) : run ? (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* Left Zone: Always-Visible Practice Problem & Interactive Stage */}
                    <div className="lg:col-span-7 space-y-5">
                      <BinarySearchStage
                        isCompleted={run.status === 'completed'}
                        runKey={run.runId}
                      />

                      <section
                        aria-label="Binary Search formula reminder"
                        className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="text-sm font-semibold text-slate-900">
                            Concept Card Quick Reference
                          </h3>
                          <span className="text-xs font-mono text-slate-500">
                            Time O(log n) · Space O(1)
                          </span>
                        </div>
                        <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-slate-600">
                          <div>
                            <p className="font-mono font-semibold text-slate-900">
                              mid = floor((low + high) / 2)
                            </p>
                            <p className="mt-1 leading-relaxed">
                              Inspect the middle element of the active range.
                            </p>
                          </div>
                          <div>
                            <p className="font-mono font-semibold text-slate-900">
                              Array[mid] &lt; target → low = mid + 1
                            </p>
                            <p className="mt-1 leading-relaxed">
                              Discard the left half and continue right.
                            </p>
                          </div>
                          <div>
                            <p className="font-mono font-semibold text-slate-900">
                              Array[mid] &gt; target → high = mid - 1
                            </p>
                            <p className="mt-1 leading-relaxed">
                              Discard the right half and continue left.
                            </p>
                          </div>
                        </div>
                      </section>
                    </div>

                    {/* Right Zone: Socratic Tutor Dialogue */}
                    <div className="lg:col-span-5">
                      <TutorConversation
                        run={run}
                        isSubmitting={isSubmitting}
                        isResetting={isResetting}
                        errorMessage={errorMessage}
                        onSubmitTurn={(text) => void handleSubmitTurn(text)}
                        onShowSolution={() => void handleShowSolution()}
                        onStartNewRun={() => void startFreshRun(language, false)}
                        onChangeLanguage={(lang) => void handleLanguageChange(lang)}
                        onOpenCodeLab={() => navigateTo('codelab')}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4">
                    <p className="text-sm text-slate-700">
                      {errorMessage || 'Could not initialize the tutoring session.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => void startFreshRun(language, true)}
                      className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
                    >
                      Try Again
                    </button>
                  </div>
                )}
              </motion.div>
            )}

            {activeView === 'concept' && (
              <ConceptCardView
                key="view-concept"
                onReturnToTutor={() => navigateTo('tutor')}
              />
            )}

            {activeView === 'codelab' && <CodeLabView key="view-codelab" />}

            {activeView === 'flow' && (
              <HowItWorksView
                key="view-flow"
                onReturnToTutor={() => navigateTo('tutor')}
              />
            )}
          </AnimatePresence>
        </main>

        {/* Quiet Multi-Link Website Footer */}
        <footer className="border-t border-slate-200/80 bg-white mt-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div>
              <span className="font-display text-sm font-bold text-slate-900">
                SocraticLab
              </span>
              <p className="mt-1 text-xs text-slate-500">
                AI Learning Companion · Grounded strictly in the {CONCEPT_CARD.title}{' '}
                Concept Card · No personal data stored
              </p>
            </div>

            <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-5 text-xs font-medium text-slate-600">
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className="hover:text-slate-950 transition-colors whitespace-nowrap"
                >
                  {item.label}
                </button>
              ))}
            </nav>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
