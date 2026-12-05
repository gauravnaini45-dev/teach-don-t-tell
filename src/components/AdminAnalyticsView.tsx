import { useCallback, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  AlertTriangle,
  RefreshCw,
  ShieldAlert,
  Target,
  Users,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  loadAdminAnalytics,
  type AdminAnalyticsData,
} from '../services/learningStore';

export function AdminAnalyticsView() {
  const { isAdmin, authReady } = useAuth();
  const [data, setData] = useState<AdminAnalyticsData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    setError(null);
    try {
      const res = await loadAdminAnalytics();
      setData(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load admin analytics.'
      );
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (isAdmin) void load();
  }, [isAdmin, load]);

  if (!authReady) return null;

  if (!isAdmin) {
    return (
      <div className="rounded-2xl border border-rose-500/30 glass-panel p-10 text-center max-w-xl mx-auto space-y-3">
        <ShieldAlert className="w-9 h-9 mx-auto text-rose-500" />
        <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          Administrator Access Required
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Platform analytics are strictly restricted to authorized administrators verified in Firestore security rules.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-violet-600 dark:text-violet-300">
            Admin-Only · Privacy-Conscious Aggregated Platform Telemetry
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Platform Analytics
          </h1>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-indigo-500/25 text-xs font-semibold text-slate-700 dark:text-slate-200"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 p-4 text-xs text-rose-700 dark:text-rose-200">
          {error}
        </div>
      )}

      {data && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-slate-200 dark:border-indigo-500/20 glass-panel p-5">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Total Learners</span>
                <Users className="w-4 h-4 text-indigo-500" />
              </div>
              <p className="mt-1 text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                {data.totalLearners}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {data.activeLearners7d} active in last 7 days
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-indigo-500/20 glass-panel p-5">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Total Sessions</span>
                <Activity className="w-4 h-4 text-violet-500" />
              </div>
              <p className="mt-1 text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                {data.totalSessions}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {data.totalQuizzes} adaptive quizzes completed
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-indigo-500/20 glass-panel p-5">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Avg Quiz Accuracy</span>
                <Target className="w-4 h-4 text-emerald-500" />
              </div>
              <p className="mt-1 text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                {data.averageQuizAccuracy}%
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-indigo-500/20 glass-panel p-5">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Avg Understanding</span>
                <Activity className="w-4 h-4 text-amber-500" />
              </div>
              <p className="mt-1 text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                {data.averageUnderstandingScore}/100
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-slate-200 dark:border-indigo-500/20 glass-panel p-5 space-y-4">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Most Studied Topics
              </h2>
              {data.mostStudiedTopics.length === 0 ? (
                <p className="text-xs text-slate-400">No topic events yet.</p>
              ) : (
                <div className="h-60 w-full min-w-0">
                  <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                    <BarChart data={data.mostStudiedTopics}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                      <XAxis dataKey="topic" tick={{ fontSize: 10, fill: '#94A3B8' }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94A3B8' }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0F162E',
                          border: '1px solid rgba(139,92,246,0.35)',
                          borderRadius: '12px',
                          color: '#F8FAFC',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="count" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-indigo-500/20 glass-panel p-5 space-y-4">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Engagement by Learning Mode
              </h2>
              {data.engagementByMode.length === 0 ? (
                <p className="text-xs text-slate-400">No mode events yet.</p>
              ) : (
                <div className="h-60 w-full min-w-0">
                  <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                    <BarChart data={data.engagementByMode}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                      <XAxis dataKey="mode" tick={{ fontSize: 10, fill: '#94A3B8' }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94A3B8' }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0F162E',
                          border: '1px solid rgba(99,102,241,0.35)',
                          borderRadius: '12px',
                          color: '#F8FAFC',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="count" fill="#6366F1" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-indigo-500/20 glass-panel p-5 space-y-3">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              Most Common Misconceptions Across Platform
            </h2>
            {data.commonMisconceptions.length === 0 ? (
              <p className="text-xs text-slate-400">
                No misconceptions logged yet.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {data.commonMisconceptions.map((m) => (
                  <div
                    key={m.title}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-indigo-500/20 px-3.5 py-2.5 text-xs"
                  >
                    <span className="text-slate-800 dark:text-slate-100 truncate">
                      {m.title}
                    </span>
                    <span className="font-mono font-semibold text-amber-500 tabular-nums">
                      {m.count}×
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
