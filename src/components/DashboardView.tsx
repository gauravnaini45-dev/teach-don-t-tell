import { useCallback, useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle2,
  Flame,
  Info,
  Lock,
  RefreshCw,
  Target,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  ACHIEVEMENT_CATALOG,
  loadStudentDashboardData,
  type StudentDashboardData,
} from '../services/learningStore';

interface Props {
  onPracticeTopic: (topic: string) => void;
  onNavigateQuiz: () => void;
}

export function DashboardView({ onPracticeTopic, onNavigateQuiz }: Props) {
  const { user, authReady, setAuthModalOpen } = useAuth();
  const [data, setData] = useState<StudentDashboardData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboard = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const loaded = await loadStudentDashboardData(user.uid);
      setData(loaded);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load dashboard data.'
      );
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      void fetchDashboard();
    } else {
      setData(null);
    }
  }, [user, fetchDashboard]);

  if (!authReady) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((n) => (
          <div
            key={n}
            className="h-28 rounded-2xl bg-slate-200/70 dark:bg-[#0F162E] animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (!user) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-indigo-500/25 glass-panel p-8 sm:p-12 text-center max-w-2xl mx-auto space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-violet-600/15 dark:bg-violet-500/20 text-violet-600 dark:text-violet-300 flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Sign in to unlock your Learning Progress Dashboard
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto leading-relaxed">
          Track real Firestore session stats, adaptive quiz accuracy, recurring misconceptions, your 5-dimension Estimated Understanding Score, and achievement badges.
        </p>
        <button
          type="button"
          onClick={() => setAuthModalOpen(true)}
          className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-sm font-semibold shadow-sm"
        >
          Sign In or Create Account
        </button>
      </div>
    );
  }

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-28 rounded-2xl bg-slate-200/70 dark:bg-[#0F162E] animate-pulse"
            />
          ))}
        </div>
        <div className="h-64 rounded-2xl bg-slate-200/70 dark:bg-[#0F162E] animate-pulse" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 p-6 space-y-3">
        <p className="text-sm text-rose-700 dark:text-rose-200">{error}</p>
        <button
          type="button"
          onClick={() => void fetchDashboard()}
          className="px-4 py-2 rounded-lg bg-rose-600 text-white text-xs font-semibold"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!data) return null;

  const { profile, sessions, quizAttempts, misconceptions, breakdown } = data;
  const quizAccuracy =
    profile.quizTotalQuestions > 0
      ? Math.round((profile.quizTotalCorrect / profile.quizTotalQuestions) * 100)
      : 0;
  const activeMisconceptions = misconceptions.filter((m) => !m.resolved);
  const unlockedSet = new Set(profile.achievements);

  // Build chronological trend data from real sessions & quizzes
  const chartData = [
    ...sessions.slice(0, 10).map((s, idx) => ({
      label: `S${sessions.length - idx}`,
      score: s.score,
      topic: s.topic,
      type: s.mode.replace('_', ' '),
    })),
    ...quizAttempts.slice(0, 10).map((q, idx) => ({
      label: `Q${quizAttempts.length - idx}`,
      score: q.score,
      topic: q.topic,
      type: `quiz (${q.difficulty})`,
    })),
  ].reverse();

  const dimensions = [
    { label: 'Concept Understanding', value: breakdown.conceptUnderstanding },
    { label: 'Problem-Solving Ability', value: breakdown.problemSolving },
    { label: 'Explanation Ability (Teach-Back)', value: breakdown.explanationAbility },
    { label: 'Unfamiliar Question Transfer', value: breakdown.unfamiliarTransfer },
    { label: 'Improvement Over Time', value: breakdown.improvementOverTime },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-violet-600 dark:text-violet-300">
            Live Database Analytics · Personalized Learning Memory
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Welcome back, {profile.displayName}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => void fetchDashboard()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-indigo-500/25 bg-white dark:bg-[#0F162E] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-violet-400"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh Stats
        </button>
      </div>

      {/* Primary KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-indigo-500/20 glass-panel p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Total Sessions</span>
            <BookOpen className="w-4 h-4 text-indigo-500" />
          </div>
          <p className="text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
            {profile.totalSessions}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {profile.topicsStudied.length} topics studied
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-indigo-500/20 glass-panel p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Topics Mastered</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
            {profile.topicsMastered.length}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {profile.weakTopics.length} weak topics to review
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-indigo-500/20 glass-panel p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Quiz Accuracy</span>
            <Target className="w-4 h-4 text-violet-500" />
          </div>
          <p className="text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
            {profile.quizzesCompleted > 0 ? `${quizAccuracy}%` : '—'}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            {profile.quizzesCompleted} quizzes · {profile.quizTotalCorrect}/{profile.quizTotalQuestions} correct
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-indigo-500/20 glass-panel p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Learning Streak</span>
            <Flame className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
            {profile.streakDays}{' '}
            <span className="text-sm font-normal text-slate-400">days</span>
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {profile.independentSolves} hint-free solves
          </p>
        </div>
      </div>

      {/* Understanding Score Breakdown + Progress Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 5-Dimension Understanding Score */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-indigo-500/20 glass-panel p-5 sm:p-6 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Understanding Score
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Composite estimate from your real sessions & quizzes
              </p>
            </div>
            <div className="text-right">
              <span className="text-4xl font-bold bg-gradient-to-r from-indigo-500 to-violet-500 bg-clip-text text-transparent tabular-nums">
                {breakdown.overall}
              </span>
              <span className="text-xs text-slate-400">/100</span>
            </div>
          </div>

          <div className="space-y-3">
            {dimensions.map((dim) => (
              <div key={dim.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-700 dark:text-slate-300">{dim.label}</span>
                  <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                    {dim.value}/100
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${dim.value}%` }}
                    transition={{ duration: 0.6 }}
                    className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500"
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-xl bg-slate-100/80 dark:bg-white/5 border border-slate-200 dark:border-indigo-500/20 p-3 flex items-start gap-2 text-[11px] text-slate-600 dark:text-slate-400">
            <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-violet-500" />
            <span>
              <strong>Transparency Notice:</strong> This score is an estimated learning progress indicator computed from recent practice—not an objective measure of intelligence.
            </span>
          </div>
        </div>

        {/* Learning Progress Chart */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-indigo-500/20 glass-panel p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-violet-500" />
                Learning Trajectory
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Recent session & adaptive quiz scores over time
              </p>
            </div>
          </div>

          {chartData.length === 0 ? (
            <div className="h-60 flex flex-col items-center justify-center text-center space-y-3">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No completed sessions or quizzes yet.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => onPracticeTopic('Python For Loops')}
                  className="px-4 py-2 rounded-xl bg-violet-600 text-white text-xs font-semibold"
                >
                  Start Socratic Tutor
                </button>
                <button
                  type="button"
                  onClick={onNavigateQuiz}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-indigo-500/30 text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  Take First Quiz
                </button>
              </div>
            </div>
          ) : (
            <div className="h-64 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="scoreAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94A3B8' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#94A3B8' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0F162E',
                      border: '1px solid rgba(139,92,246,0.35)',
                      borderRadius: '12px',
                      color: '#F8FAFC',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="score"
                    stroke="#8B5CF6"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#scoreAreaGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Achievements System */}
      <div className="rounded-2xl border border-slate-200 dark:border-indigo-500/20 glass-panel p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-500" />
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Achievements
            </h2>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {profile.achievements.length} / {ACHIEVEMENT_CATALOG.length} unlocked
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {ACHIEVEMENT_CATALOG.map((badge) => {
            const unlocked = unlockedSet.has(badge.id);
            return (
              <div
                key={badge.id}
                className={`rounded-xl border p-4 space-y-1.5 transition-all ${
                  unlocked
                    ? 'border-amber-400/45 bg-amber-50/70 dark:bg-amber-500/10'
                    : 'border-slate-200 dark:border-indigo-500/15 bg-slate-50/50 dark:bg-white/[0.02] opacity-65'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                    {badge.title}
                  </span>
                  {unlocked ? (
                    <CheckCircle2 className="w-4 h-4 text-amber-500 shrink-0" />
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  )}
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                  {badge.description}
                </p>
                <p className="text-[10px] font-mono text-slate-400">
                  {unlocked ? 'Unlocked' : badge.requirement}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Weak Topics + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-indigo-500/20 glass-panel p-5 space-y-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-500" />
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Focus Areas & Active Misconceptions
            </h2>
          </div>

          {profile.weakTopics.length === 0 && activeMisconceptions.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No weak topics or unresolved misconceptions right now. Keep practicing new concepts!
            </p>
          ) : (
            <div className="space-y-3">
              {profile.weakTopics.map((wt) => (
                <div
                  key={wt}
                  className="flex items-center justify-between gap-2 rounded-xl border border-amber-500/25 bg-amber-50/50 dark:bg-amber-500/10 px-3.5 py-2.5"
                >
                  <span className="text-xs font-medium text-slate-800 dark:text-slate-100">
                    {wt}
                  </span>
                  <button
                    type="button"
                    onClick={() => onPracticeTopic(wt)}
                    className="text-xs font-semibold text-violet-600 dark:text-violet-300 hover:underline"
                  >
                    Practice →
                  </button>
                </div>
              ))}
              {activeMisconceptions.slice(0, 3).map((m) => (
                <div
                  key={m.misconceptionId}
                  className="rounded-xl border border-slate-200 dark:border-indigo-500/20 p-3 text-xs space-y-1"
                >
                  <p className="font-semibold text-slate-900 dark:text-white">
                    {m.title} ({m.occurrences}×)
                  </p>
                  <p className="text-slate-500 dark:text-slate-400 line-clamp-2">
                    {m.explanation}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-indigo-500/20 glass-panel p-5 space-y-4">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Recent Learning Activity
          </h2>
          {sessions.length === 0 && quizAttempts.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Your recent Socratic tutoring runs, Teach-Back sessions, and quizzes will appear here automatically.
            </p>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-indigo-500/15">
              {sessions.slice(0, 6).map((s) => (
                <div
                  key={s.sessionId}
                  className="py-3 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 dark:text-white truncate">
                      {s.topic}
                    </p>
                    <p className="text-slate-500 dark:text-slate-400 capitalize">
                      {s.mode.replace('_', ' ')} · {s.understandingLabel}
                    </p>
                  </div>
                  <span className="font-mono font-bold text-violet-600 dark:text-violet-300 tabular-nums shrink-0">
                    {s.score}/100
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
