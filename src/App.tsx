import { useCallback, useEffect, useRef, useState } from 'react';
import { MotionConfig, motion, AnimatePresence } from 'motion/react';
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  Brain,
  Code2,
  Compass,
  GitBranch,
  GraduationCap,
  LayoutDashboard,
  LogIn,
  Menu,
  Mic,
  Moon,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Sun,
  Target,
  UserCircle,
  X,
} from 'lucide-react';
import {
  AUTO_LANGUAGE,
  SupportedLanguage,
  TutorRunState,
  detectBrowserLanguage,
  getLanguageDisplay,
  isRtlLanguage,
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
import { useAuth } from './contexts/AuthContext';
import { recordLearningSession } from './services/learningStore';
import { BinarySearchStage } from './components/BinarySearchStage';
import { TutorConversation } from './components/TutorConversation';
import { ConceptCardView } from './components/ConceptCardView';
import { CodeLabView } from './components/CodeLabView';
import { HowItWorksView } from './components/HowItWorksView';
import { LanguagePicker } from './components/LanguagePicker';
import { SocraticLogo } from './components/SocraticLogo';
import { AuthModal } from './components/AuthModal';
import { ToastContainer } from './components/ToastContainer';
import { OpenSocraticTutorView } from './components/OpenSocraticTutorView';
import { TeachBackView } from './components/TeachBackView';
import { AdaptiveQuizView } from './components/AdaptiveQuizView';
import { WhiteboardView } from './components/WhiteboardView';
import { VoiceLearningView } from './components/VoiceLearningView';
import { DashboardView } from './components/DashboardView';
import { MisconceptionsView } from './components/MisconceptionsView';
import { ProfilePrivacyView } from './components/ProfilePrivacyView';
import { AdminAnalyticsView } from './components/AdminAnalyticsView';

type ActiveView =
  | 'socratic'
  | 'teach_back'
  | 'quiz'
  | 'whiteboard'
  | 'voice'
  | 'dashboard'
  | 'misconceptions'
  | 'tutor'
  | 'concept'
  | 'codelab'
  | 'flow'
  | 'profile'
  | 'admin';

export default function App() {
  const {
    user,
    profile,
    isAdmin,
    setAuthModalOpen,
    setProfileState,
    notifyAchievements,
  } = useAuth();

  const [activeView, setActiveView] = useState<ActiveView>('tutor');
  const [selectedPracticeTopic, setSelectedPracticeTopic] = useState<string | undefined>(
    undefined
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Dual-theme: Dark Navy & Purple default with smooth Light Mode toggle
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('socraticlab_theme');
      if (saved === 'light') return false;
      return true;
    } catch {
      return true;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem('socraticlab_theme', darkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage errors in private frames
    }
  }, [darkMode]);

  // Preserved Binary Search Concept Card state
  const [run, setRun] = useState<TutorRunState | null>(null);
  const [language, setLanguage] = useState<SupportedLanguage>(() =>
    detectBrowserLanguage()
  );
  const [ui, setUi] = useState<UiStrings>(() => {
    const initial = detectBrowserLanguage();
    return getBuiltinUiStrings(initial) ?? ENGLISH_UI;
  });
  const [isTranslatingUi, setIsTranslatingUi] = useState(false);
  const [isLoadingRun, setIsLoadingRun] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const uiCacheRef = useRef<Map<string, UiStrings>>(new Map());
  const recordedRunIdsRef = useRef<Set<string>>(new Set());

  const langMeta = getLanguageDisplay(language);
  const isRtl = isRtlLanguage(language);

  useEffect(() => {
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
    document.documentElement.lang =
      langMeta.code !== 'custom' && langMeta.code !== 'auto'
        ? langMeta.code
        : 'en';
  }, [isRtl, langMeta.code]);

  const loadUiStrings = useCallback(async (targetLang: string) => {
    if (targetLang === 'English' || targetLang === AUTO_LANGUAGE) {
      setUi(ENGLISH_UI);
      return;
    }
    if (hasCompleteBuiltinUi(targetLang)) {
      const builtin = getBuiltinUiStrings(targetLang);
      if (builtin) {
        setUi(builtin);
        return;
      }
    }
    const cacheKey = targetLang.toLowerCase();
    const cached = uiCacheRef.current.get(cacheKey);
    if (cached) {
      setUi(cached);
      return;
    }
    const partial = getBuiltinUiStrings(targetLang);
    if (partial) setUi(partial);

    setIsTranslatingUi(true);
    try {
      const res = await fetchTranslatedUi(targetLang);
      uiCacheRef.current.set(cacheKey, res.strings);
      setUi(res.strings);
    } catch {
      // Keep current strings on failure
    } finally {
      setIsTranslatingUi(false);
    }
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
          setActiveView('tutor');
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
    [language]
  );

  useEffect(() => {
    const initialLang = detectBrowserLanguage();
    void loadUiStrings(initialLang);
    void startFreshRun(initialLang, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Automatically record completed Binary Search Concept Card runs to Firestore when signed in
  useEffect(() => {
    if (!run || run.status !== 'completed' || !run.summary || !user || !profile) {
      return;
    }
    if (recordedRunIdsRef.current.has(run.runId)) return;
    recordedRunIdsRef.current.add(run.runId);

    const scoreMap: Record<string, number> = {
      'Demonstrated Understanding': 95,
      Developing: 72,
      'Getting Started': 40,
    };
    const score = scoreMap[run.summary.label] ?? 65;

    void recordLearningSession(user, profile, {
      mode: 'concept_card',
      topic: 'Binary Search',
      language,
      understandingLabel: run.summary.label,
      score,
      hintsUsed: run.summary.hintsUsed,
      turnsUsed: run.summary.turnsUsed,
      summary: run.summary.explanation,
      nextStep: run.summary.nextStep,
    })
      .then(({ updatedProfile, newlyUnlocked }) => {
        setProfileState(updatedProfile);
        notifyAchievements(newlyUnlocked);
      })
      .catch(() => {
        // Non-blocking sync
      });
  }, [run, user, profile, language, setProfileState, notifyAchievements]);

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
        err instanceof Error ? err.message : 'Unable to evaluate your response.';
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
        err instanceof Error ? err.message : 'Unable to reveal the solution.';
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

  const handleLanguageChange = async (nextLang: SupportedLanguage) => {
    setLanguage(nextLang);
    void loadUiStrings(nextLang);
    if (!run) return;
    try {
      const updated = await updateRunLanguage(
        run.runId,
        nextLang,
        run.stateToken
      );
      setRun(updated);
    } catch {
      // Language will also pass on next turn
    }
  };

  const navigate = (view: ActiveView) => {
    setActiveView(view);
    setMobileMenuOpen(false);
  };

  const jumpToPracticeTopic = (topic: string) => {
    setSelectedPracticeTopic(topic);
    navigate('socratic');
  };

  const platformNav = [
    { id: 'socratic' as const, label: 'Socratic Tutor', icon: Brain },
    { id: 'teach_back' as const, label: 'Teach-Back Mode', icon: GraduationCap },
    { id: 'quiz' as const, label: 'Adaptive Quiz', icon: Target },
    { id: 'whiteboard' as const, label: 'AI Whiteboard', icon: GitBranch },
    { id: 'voice' as const, label: 'Voice Learning', icon: Mic },
    { id: 'dashboard' as const, label: 'Progress Dashboard', icon: LayoutDashboard },
    { id: 'misconceptions' as const, label: 'Misconceptions', icon: AlertTriangle },
  ];

  const conceptCardNav = [
    { id: 'tutor' as const, label: ui.navTutor, icon: Sparkles },
    { id: 'concept' as const, label: ui.navConcept, icon: BookOpen },
    { id: 'codelab' as const, label: ui.navCodeLab, icon: Code2 },
    { id: 'flow' as const, label: ui.navFlow, icon: Compass },
  ];

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="px-4 h-16 flex items-center justify-between border-b border-slate-200 dark:border-indigo-500/15">
        <button
          type="button"
          onClick={() => navigate('tutor')}
          className="inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white"
        >
          <SocraticLogo size={30} interactive />
          <span>SocraticLab</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-white/5"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6 thin-scrollbar">
        <div>
          <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-indigo-300/60">
            Binary Search Challenge
          </p>
          <nav className="space-y-1">
            {conceptCardNav.map((item) => {
              const Icon = item.icon;
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                    active
                      ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div>
          <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-indigo-300/60">
            AI Learning Platform
          </p>
          <nav className="space-y-1">
            {platformNav.map((item) => {
              const Icon = item.icon;
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                    active
                      ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div>
          <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-indigo-300/60">
            Account
          </p>
          <nav className="space-y-1">
            <button
              type="button"
              onClick={() => navigate('profile')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                activeView === 'profile'
                  ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Profile & Privacy</span>
            </button>

            {isAdmin && (
              <button
                type="button"
                onClick={() => navigate('admin')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                  activeView === 'admin'
                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <BarChart3 className="w-4 h-4 shrink-0" />
                <span>Admin Analytics</span>
              </button>
            )}
          </nav>
        </div>
      </div>

      {/* Bottom Learner Status Card */}
      <div className="p-3 border-t border-slate-200 dark:border-indigo-500/15">
        {user && profile ? (
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className="w-full rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-slate-200/70 dark:hover:bg-white/10 p-3 text-left transition-colors"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                {profile.displayName.slice(0, 1).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                  {profile.displayName}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  Score {profile.understandingScore}/100 · {profile.streakDays}d streak
                </p>
              </div>
            </div>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-semibold transition-all"
          >
            <LogIn className="w-3.5 h-3.5" />
            Sign In to Sync Progress
          </button>
        )}
      </div>
    </div>
  );

  return (
    <MotionConfig reducedMotion="user">
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        className="min-h-screen flex platform-backdrop text-slate-900 dark:text-slate-100 transition-colors duration-200"
      >
        {/* Desktop Persistent Sidebar */}
        <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 z-30 border-e border-slate-200 dark:border-indigo-500/20 bg-white/95 dark:bg-[#0A0F24]/95 backdrop-blur-md">
          <SidebarContent />
        </aside>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <div className="lg:hidden fixed inset-0 z-50 flex">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setMobileMenuOpen(false)}
                className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm"
              />
              <motion.aside
                initial={{ x: isRtl ? 280 : -280 }}
                animate={{ x: 0 }}
                exit={{ x: isRtl ? 280 : -280 }}
                transition={{ duration: 0.2 }}
                className="relative w-72 max-w-[85vw] bg-white dark:bg-[#0A0F24] border-e border-slate-200 dark:border-indigo-500/25 h-full z-10"
              >
                <SidebarContent />
              </motion.aside>
            </div>
          )}
        </AnimatePresence>

        {/* Right Content Column */}
        <div className="flex-1 flex flex-col lg:ps-64 min-w-0">
          {/* Compact Top Utility Header */}
          <header className="sticky top-0 z-20 h-16 border-b border-slate-200 dark:border-indigo-500/20 bg-white/85 dark:bg-[#0A0F24]/85 backdrop-blur-md">
            <div className="h-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  aria-label="Open navigation menu"
                  className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5"
                >
                  <Menu className="w-5 h-5" />
                </button>
                <span className="lg:hidden font-display text-base font-bold text-slate-900 dark:text-white inline-flex items-center gap-2">
                  <SocraticLogo size={24} />
                  SocraticLab
                </span>
                <span className="hidden lg:inline text-xs font-medium text-slate-500 dark:text-slate-400">
                  Teach, Don&apos;t Tell · Interactive AI Learning Companion
                </span>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <LanguagePicker
                  language={language}
                  isTranslating={isTranslatingUi}
                  disabled={isSubmitting}
                  ui={ui}
                  onSelectLanguage={(lang) => void handleLanguageChange(lang)}
                />

                <button
                  type="button"
                  onClick={() => setDarkMode((d) => !d)}
                  aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
                  className="p-2 rounded-lg border border-slate-200 dark:border-indigo-500/25 bg-white dark:bg-[#0F162E] text-slate-600 dark:text-amber-300 hover:border-violet-400 transition-colors"
                >
                  {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                </button>

                {activeView === 'tutor' && (
                  <button
                    type="button"
                    data-testid="header-start-new-run-button"
                    onClick={() => void startFreshRun(language, true)}
                    disabled={isResetting || isSubmitting}
                    className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-semibold hover:from-indigo-500 hover:to-violet-500 disabled:opacity-60 transition-all whitespace-nowrap"
                  >
                    <RotateCcw className={`w-3.5 h-3.5 ${isResetting ? 'animate-spin' : ''}`} />
                    {isResetting ? ui.starting : ui.startNewRun}
                  </button>
                )}

                {user ? (
                  <button
                    type="button"
                    onClick={() => navigate('profile')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-indigo-500/25 bg-white dark:bg-[#0F162E] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-violet-400"
                  >
                    <UserCircle className="w-4 h-4 text-violet-500" />
                    <span className="hidden sm:inline max-w-[100px] truncate">
                      {profile?.displayName || 'Account'}
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setAuthModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-semibold"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    Sign In
                  </button>
                )}
              </div>
            </div>
          </header>

          {/* Main Active Workspace */}
          <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
            <AnimatePresence mode="wait">
              {activeView === 'socratic' && (
                <motion.div
                  key="view-socratic"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.16 }}
                >
                  <OpenSocraticTutorView
                    language={language}
                    initialTopic={selectedPracticeTopic}
                  />
                </motion.div>
              )}

              {activeView === 'teach_back' && (
                <motion.div
                  key="view-teach-back"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.16 }}
                >
                  <TeachBackView language={language} />
                </motion.div>
              )}

              {activeView === 'quiz' && (
                <motion.div
                  key="view-quiz"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.16 }}
                >
                  <AdaptiveQuizView language={language} />
                </motion.div>
              )}

              {activeView === 'whiteboard' && (
                <motion.div
                  key="view-whiteboard"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.16 }}
                >
                  <WhiteboardView language={language} />
                </motion.div>
              )}

              {activeView === 'voice' && (
                <motion.div
                  key="view-voice"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.16 }}
                >
                  <VoiceLearningView language={language} />
                </motion.div>
              )}

              {activeView === 'dashboard' && (
                <motion.div
                  key="view-dashboard"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.16 }}
                >
                  <DashboardView
                    onPracticeTopic={jumpToPracticeTopic}
                    onNavigateQuiz={() => navigate('quiz')}
                  />
                </motion.div>
              )}

              {activeView === 'misconceptions' && (
                <motion.div
                  key="view-misconceptions"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.16 }}
                >
                  <MisconceptionsView onPracticeTopic={jumpToPracticeTopic} />
                </motion.div>
              )}

              {activeView === 'profile' && (
                <motion.div
                  key="view-profile"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.16 }}
                >
                  <ProfilePrivacyView currentLanguage={language} />
                </motion.div>
              )}

              {activeView === 'admin' && (
                <motion.div
                  key="view-admin"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.16 }}
                >
                  <AdminAnalyticsView />
                </motion.div>
              )}

              {/* Preserved Binary Search Concept Card Challenge Workspace */}
              {activeView === 'tutor' && (
                <motion.div
                  key="view-tutor"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                  className="space-y-6"
                >
                  <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                      <p className="text-xs font-medium text-violet-600 dark:text-violet-300">
                        {ui.heroKicker}
                      </p>
                      <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
                        {ui.heroTitle}
                      </h1>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('concept')}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-600 dark:text-violet-300 hover:underline"
                    >
                      <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                      {ui.readConceptNotes}
                    </button>
                  </div>

                  {isLoadingRun && !run ? (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                      <div className="lg:col-span-6 h-[420px] rounded-2xl bg-white dark:bg-[#0F162E] border border-slate-200 dark:border-indigo-500/20 animate-pulse" />
                      <div className="lg:col-span-6 h-[560px] rounded-2xl bg-white dark:bg-[#0F162E] border border-slate-200 dark:border-indigo-500/20 animate-pulse" />
                    </div>
                  ) : run ? (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                      <div className="lg:col-span-6 space-y-5">
                        <BinarySearchStage
                          isCompleted={run.status === 'completed'}
                          runKey={run.runId}
                          ui={ui}
                        />

                        <section
                          aria-label={ui.quickRefTitle}
                          className="glass-panel border border-slate-200 dark:border-indigo-500/20 rounded-2xl p-5 sm:p-6 transition-colors"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                              {ui.quickRefTitle}
                            </h3>
                            <span dir="ltr" className="text-xs font-mono text-slate-500 dark:text-indigo-300/80">
                              Time O(log n) · Space O(1)
                            </span>
                          </div>
                          <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-slate-600 dark:text-slate-300">
                            <div>
                              <p dir="ltr" className="font-mono font-semibold text-slate-900 dark:text-violet-200">
                                mid = floor((low + high) / 2)
                              </p>
                              <p className="mt-1 leading-relaxed">{ui.quickRefMidDesc}</p>
                            </div>
                            <div>
                              <p dir="ltr" className="font-mono font-semibold text-slate-900 dark:text-violet-200">
                                Array[mid] &lt; target → low = mid + 1
                              </p>
                              <p className="mt-1 leading-relaxed">{ui.quickRefRightDesc}</p>
                            </div>
                            <div>
                              <p dir="ltr" className="font-mono font-semibold text-slate-900 dark:text-violet-200">
                                Array[mid] &gt; target → high = mid - 1
                              </p>
                              <p className="mt-1 leading-relaxed">{ui.quickRefLeftDesc}</p>
                            </div>
                          </div>
                        </section>
                      </div>

                      <div className="lg:col-span-6">
                        <TutorConversation
                          run={run}
                          language={language}
                          isTranslatingUi={isTranslatingUi}
                          ui={ui}
                          isSubmitting={isSubmitting}
                          isResetting={isResetting}
                          errorMessage={errorMessage}
                          onSubmitTurn={(text) => void handleSubmitTurn(text)}
                          onShowSolution={() => void handleShowSolution()}
                          onStartNewRun={() => void startFreshRun(language, false)}
                          onChangeLanguage={(lang) => void handleLanguageChange(lang)}
                          onOpenCodeLab={() => navigate('codelab')}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="bg-white dark:bg-[#0F162E] border border-slate-200 dark:border-indigo-500/20 rounded-2xl p-8 text-center space-y-4">
                      <p className="text-sm text-slate-700 dark:text-slate-200">
                        {errorMessage || 'Could not initialize the tutoring session.'}
                      </p>
                      <button
                        type="button"
                        onClick={() => void startFreshRun(language, true)}
                        className="px-4 py-2 rounded-lg bg-violet-600 text-white text-xs font-semibold hover:bg-violet-500 transition-colors"
                      >
                        {ui.startNewRun}
                      </button>
                    </div>
                  )}
                </motion.div>
              )}

              {activeView === 'concept' && (
                <div className="text-slate-900">
                  <ConceptCardView
                    key="view-concept"
                    ui={ui}
                    onReturnToTutor={() => navigate('tutor')}
                  />
                </div>
              )}

              {activeView === 'codelab' && (
                <div className="text-slate-900">
                  <CodeLabView key="view-codelab" ui={ui} />
                </div>
              )}

              {activeView === 'flow' && (
                <div className="text-slate-900">
                  <HowItWorksView
                    key="view-flow"
                    ui={ui}
                    onReturnToTutor={() => navigate('tutor')}
                  />
                </div>
              )}
            </AnimatePresence>
          </main>

          <footer className="border-t border-slate-200/80 dark:border-indigo-500/15 bg-white/70 dark:bg-[#0A0F24]/70 mt-10">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-2">
                <SocraticLogo size={20} />
                <span>{ui.footerLeft}</span>
              </span>
              <span>{ui.footerRight}</span>
            </div>
          </footer>
        </div>

        <AuthModal />
        <ToastContainer />
      </div>
    </MotionConfig>
  );
}
