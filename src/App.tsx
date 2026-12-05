import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BookOpen,
  Code2,
  GitBranch,
  GraduationCap,
  Moon,
  RotateCcw,
  Sun,
} from 'lucide-react';
import {
  AUTO_LANGUAGE,
  SupportedLanguage,
  TutorRunState,
  detectBrowserLanguage,
  getLanguageDisplay,
  sanitizeLanguage,
} from './shared/conceptCard';
import {
  ENGLISH_UI,
  UiStrings,
  getBuiltinUiStrings,
  hasCompleteBuiltinUi,
} from './i18n/translations';
import {
  createTutorRun,
  fetchTranslatedUi,
  requestShowSolution,
  submitLearnerTurn,
  updateRunLanguage,
} from './api/tutorClient';
import { BinarySearchStage } from './components/BinarySearchStage';
import { TutorConversation } from './components/TutorConversation';
import { ConceptCardView } from './components/ConceptCardView';
import { CodeLabView } from './components/CodeLabView';
import { HowItWorksView } from './components/HowItWorksView';
import { LanguagePicker } from './components/LanguagePicker';
import { SocraticLogo } from './components/SocraticLogo';

type AppView = 'tutor' | 'concept' | 'codelab' | 'flow';
type ThemeMode = 'light' | 'dark';

function getInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = window.localStorage.getItem('socraticlab-theme');
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore storage restriction
  }
  return 'light';
}

function getInitialLanguage(): SupportedLanguage {
  if (typeof window !== 'undefined') {
    try {
      const saved = window.localStorage.getItem('socraticlab-language');
      if (saved) return sanitizeLanguage(saved);
    } catch {
      // Ignore storage restriction
    }
  }
  return detectBrowserLanguage();
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('tutor');
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [language, setLanguage] = useState<SupportedLanguage>(getInitialLanguage);
  const [ui, setUi] = useState<UiStrings>(
    () => getBuiltinUiStrings(getInitialLanguage()) ?? ENGLISH_UI
  );
  const [isTranslatingUi, setIsTranslatingUi] = useState(false);

  const [run, setRun] = useState<TutorRunState | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const uiCacheRef = useRef<Map<string, UiStrings>>(new Map());
  const translationRequestIdRef = useRef(0);

  const langDisplay = getLanguageDisplay(language);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      window.localStorage.setItem('socraticlab-theme', theme);
    } catch {
      // Ignore storage restriction
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.dir = langDisplay.dir;
    document.documentElement.lang = langDisplay.code;
  }, [langDisplay.dir, langDisplay.code]);

  const loadUiForLanguage = useCallback(async (targetLang: SupportedLanguage) => {
    const clean = sanitizeLanguage(targetLang);

    if (clean === 'English' || clean === AUTO_LANGUAGE) {
      setUi(ENGLISH_UI);
      setIsTranslatingUi(false);
      return;
    }

    if (hasCompleteBuiltinUi(clean)) {
      const builtin = getBuiltinUiStrings(clean);
      if (builtin) {
        setUi(builtin);
        setIsTranslatingUi(false);
        return;
      }
    }

    const cacheKey = clean.toLowerCase();
    const cached = uiCacheRef.current.get(cacheKey);
    if (cached) {
      setUi(cached);
      setIsTranslatingUi(false);
      return;
    }

    const partial = getBuiltinUiStrings(clean);
    if (partial) {
      setUi(partial);
    }

    const reqId = ++translationRequestIdRef.current;
    setIsTranslatingUi(true);
    try {
      const res = await fetchTranslatedUi(clean);
      if (translationRequestIdRef.current === reqId) {
        uiCacheRef.current.set(cacheKey, res.strings);
        setUi(res.strings);
      }
    } catch {
      if (translationRequestIdRef.current === reqId) {
        setUi(partial ?? ENGLISH_UI);
      }
    } finally {
      if (translationRequestIdRef.current === reqId) {
        setIsTranslatingUi(false);
      }
    }
  }, []);

  useEffect(() => {
    void loadUiForLanguage(language);
  }, [language, loadUiForLanguage]);

  const startFreshRun = useCallback(
    async (langOverride?: SupportedLanguage) => {
      const activeLang = langOverride ?? language;
      setIsResetting(true);
      setErrorMessage(null);
      try {
        const created = await createTutorRun(activeLang);
        setRun(created);
      } catch (err) {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Unable to start a new tutoring run.'
        );
      } finally {
        setIsResetting(false);
        setIsInitializing(false);
      }
    },
    [language]
  );

  useEffect(() => {
    void startFreshRun();
    // Initialize the first run cleanly on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmitTurn = async (text: string) => {
    if (!run || isSubmitting) return;
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const updated = await submitLearnerTurn(
        run.runId,
        text,
        language,
        run.stateToken
      );
      setRun(updated);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Could not evaluate your response. Please try again.';
      if (msg.toLowerCase().includes('not found')) {
        try {
          const fresh = await createTutorRun(language);
          const updated = await submitLearnerTurn(
            fresh.runId,
            text,
            language,
            fresh.stateToken
          );
          setRun(updated);
          return;
        } catch {
          // Fall through to show error message
        }
      }
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleShowSolution = async () => {
    if (!run || isSubmitting) return;
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const updated = await requestShowSolution(
        run.runId,
        language,
        run.stateToken
      );
      setRun(updated);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Could not reveal the worked solution.';
      if (msg.toLowerCase().includes('not found')) {
        try {
          const fresh = await createTutorRun(language);
          const updated = await requestShowSolution(
            fresh.runId,
            language,
            fresh.stateToken
          );
          setRun(updated);
          return;
        } catch {
          // Fall through to show error message
        }
      }
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChangeLanguage = async (nextLang: SupportedLanguage) => {
    const clean = sanitizeLanguage(nextLang);
    setLanguage(clean);
    try {
      window.localStorage.setItem('socraticlab-language', clean);
    } catch {
      // Ignore storage restriction
    }
    if (!run) return;
    try {
      const updated = await updateRunLanguage(
        run.runId,
        clean,
        run.stateToken
      );
      setRun(updated);
    } catch {
      // Next turn/solution call also sends language in the request payload
    }
  };

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const navItems: Array<{
    id: AppView;
    label: string;
    icon: typeof GraduationCap;
  }> = [
    { id: 'tutor', label: ui.navTutor, icon: GraduationCap },
    { id: 'concept', label: ui.navConcept, icon: BookOpen },
    { id: 'codelab', label: ui.navCodeLab, icon: Code2 },
    { id: 'flow', label: ui.navFlow, icon: GitBranch },
  ];

  return (
    <div
      dir={langDisplay.dir}
      className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-slate-100 transition-colors duration-200"
    >
      {/* Top Navigation Bar — Clean 3-Zone Contract, Zero Login Walls */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 transition-colors duration-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveView('tutor')}
            className="flex items-center gap-2.5 text-start whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 rounded-lg"
          >
            <SocraticLogo size={30} interactive />
            <span className="font-display text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
              SocraticLab
            </span>
          </button>

          {/* Zone 2: Concise Single-Line Navigation Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6"
          >
            {navItems.map((item) => {
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveView(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-600 ${
                    active
                      ? 'text-sky-700 dark:text-sky-400 border-sky-600 dark:border-sky-400 font-semibold'
                      : 'text-slate-600 dark:text-slate-300 border-transparent hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              data-testid="header-start-new-run-button"
              onClick={() => {
                setActiveView('tutor');
                void startFreshRun();
              }}
              disabled={isResetting || isSubmitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 dark:bg-sky-500 text-white dark:text-slate-950 text-xs font-semibold hover:bg-slate-800 dark:hover:bg-sky-400 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
            >
              <RotateCcw
                className={`w-3.5 h-3.5 ${isResetting ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{isResetting ? ui.starting : ui.startNewRun}</span>
            </button>
          </div>
        </div>

        {/* Mobile Tab Strip */}
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-slate-100 dark:border-slate-800 px-3 py-1.5 flex items-center gap-1 overflow-x-auto thin-scrollbar"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-sky-50 dark:bg-sky-950/60 text-sky-900 dark:text-sky-200 font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {/* Global Workspace Preferences Bar (Accessible from every view: All World Languages + Dark/Light Theme) */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          {activeView === 'tutor' ? (
            <div>
              <p className="text-xs font-medium text-sky-700 dark:text-sky-400">
                {ui.heroKicker}
              </p>
              <h1 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white text-balance">
                {ui.heroTitle}
              </h1>
            </div>
          ) : (
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {ui.heroKicker}
            </div>
          )}

          <div className="flex items-center gap-2.5 shrink-0">
            {activeView === 'tutor' && (
              <button
                type="button"
                onClick={() => setActiveView('concept')}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-sky-700 dark:hover:text-sky-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors whitespace-nowrap"
              >
                <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{ui.readConceptNotes}</span>
              </button>
            )}

            <LanguagePicker
              language={language}
              isTranslating={isTranslatingUi}
              disabled={isSubmitting}
              ui={ui}
              onSelectLanguage={(lang) => void handleChangeLanguage(lang)}
            />

            <button
              type="button"
              data-testid="theme-toggle"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-sky-400 dark:hover:border-sky-500 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                  <span className="hidden sm:inline">Light</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-slate-600" aria-hidden="true" />
                  <span className="hidden sm:inline">Dark</span>
                </>
              )}
            </button>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {activeView === 'tutor' && (
            <motion.div
              key="view-tutor"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            >
              {/* Persistent Split Workspace: Left = Practice Problem & Visual Trace, Right = Socratic Tutor */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-6 lg:sticky lg:top-22">
                  <BinarySearchStage
                    isCompleted={Boolean(run?.status === 'completed')}
                    runKey={run?.runId ?? 'init'}
                    ui={ui}
                  />
                </div>

                <div className="lg:col-span-6">
                  {isInitializing || !run ? (
                    <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-8 flex flex-col items-center justify-center min-h-[420px] gap-3 text-center">
                      {errorMessage ? (
                        <>
                          <p className="text-sm text-rose-700 dark:text-rose-400 font-medium">
                            {errorMessage}
                          </p>
                          <button
                            type="button"
                            onClick={() => void startFreshRun()}
                            className="px-4 py-2 rounded-lg bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 transition-colors"
                          >
                            {ui.startNewRun}
                          </button>
                        </>
                      ) : (
                        <>
                          <div className="w-6 h-6 border-2 border-sky-600 dark:border-sky-400 border-t-transparent rounded-full animate-spin" />
                          <p className="text-sm text-slate-500 dark:text-slate-400">
                            {ui.starting}
                          </p>
                        </>
                      )}
                    </div>
                  ) : (
                    <TutorConversation
                      run={run}
                      ui={ui}
                      isSubmitting={isSubmitting}
                      isResetting={isResetting}
                      errorMessage={errorMessage}
                      onSubmitTurn={(text) => void handleSubmitTurn(text)}
                      onShowSolution={() => void handleShowSolution()}
                      onStartNewRun={() => void startFreshRun()}
                      onOpenCodeLab={() => setActiveView('codelab')}
                    />
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {activeView === 'concept' && (
            <ConceptCardView
              key="view-concept"
              ui={ui}
              onReturnToTutor={() => setActiveView('tutor')}
            />
          )}

          {activeView === 'codelab' && (
            <CodeLabView key="view-codelab" ui={ui} />
          )}

          {activeView === 'flow' && (
            <HowItWorksView
              key="view-flow"
              ui={ui}
              onReturnToTutor={() => setActiveView('tutor')}
            />
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
