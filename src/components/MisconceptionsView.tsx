import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Lock,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  deleteSingleMisconception,
  loadStudentDashboardData,
  toggleMisconceptionResolved,
  type MisconceptionRecord,
} from '../services/learningStore';

interface Props {
  onPracticeTopic: (topic: string) => void;
}

export function MisconceptionsView({ onPracticeTopic }: Props) {
  const { user, setAuthModalOpen, pushToast } = useAuth();
  const [items, setItems] = useState<MisconceptionRecord[]>([]);
  const [loading, setLoading] = useState(false);

  const loadList = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const data = await loadStudentDashboardData(user.uid);
      setItems(data.misconceptions);
    } catch (err) {
      pushToast({
        kind: 'warning',
        title: 'Could not load misconceptions',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setLoading(false);
    }
  }, [user, pushToast]);

  useEffect(() => {
    if (user) void loadList();
    else setItems([]);
  }, [user, loadList]);

  const handleToggle = async (item: MisconceptionRecord) => {
    try {
      await toggleMisconceptionResolved(item.misconceptionId, !item.resolved);
      setItems((prev) =>
        prev.map((m) =>
          m.misconceptionId === item.misconceptionId
            ? { ...m, resolved: !m.resolved }
            : m
        )
      );
      pushToast({
        kind: 'success',
        title: !item.resolved ? 'Marked misconception resolved' : 'Reopened misconception',
      });
    } catch (err) {
      pushToast({
        kind: 'warning',
        title: 'Could not update misconception',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteSingleMisconception(id);
      setItems((prev) => prev.filter((m) => m.misconceptionId !== id));
      pushToast({ kind: 'info', title: 'Misconception entry removed' });
    } catch (err) {
      pushToast({
        kind: 'warning',
        title: 'Could not delete misconception',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    }
  };

  if (!user) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-indigo-500/25 glass-panel p-10 text-center max-w-xl mx-auto space-y-4">
        <Lock className="w-8 h-8 mx-auto text-violet-500" />
        <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          Sign in to track recurring misconceptions
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          As you practice in Socratic Tutor, Teach-Back, and Adaptive Quizzes, SocraticLab remembers specific misunderstandings so you can overcome them permanently.
        </p>
        <button
          type="button"
          onClick={() => setAuthModalOpen(true)}
          className="px-5 py-2.5 rounded-xl bg-violet-600 text-white text-xs font-semibold"
        >
          Sign In
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-violet-600 dark:text-violet-300">
            Misconception Detection & Conceptual Repair
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Tracked Misconceptions
          </h1>
        </div>
        <button
          type="button"
          onClick={() => void loadList()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-indigo-500/25 text-xs font-semibold text-slate-700 dark:text-slate-200"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-indigo-500/20 glass-panel p-10 text-center space-y-2">
          <CheckCircle2 className="w-9 h-9 mx-auto text-emerald-500" />
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            No misconceptions logged yet
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Whenever the AI Tutor, Teach-Back Evaluator, or Adaptive Quiz detects flawed reasoning, it explains why and tracks it right here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((item) => (
            <div
              key={item.misconceptionId}
              className={`rounded-2xl border glass-panel p-5 space-y-3 ${
                item.resolved
                  ? 'border-emerald-500/30 opacity-80'
                  : 'border-amber-500/35'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-0.5">
                  <span className="text-[11px] font-mono text-violet-600 dark:text-violet-300">
                    {item.topic} · Detected {item.occurrences}×
                  </span>
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    {item.resolved ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                    )}
                    {item.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => void handleDelete(item.misconceptionId)}
                  aria-label="Delete misconception"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {item.explanation}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-indigo-500/15">
                <button
                  type="button"
                  onClick={() => void handleToggle(item)}
                  className="text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-violet-600 dark:hover:text-violet-300"
                >
                  {item.resolved ? 'Mark Active Again' : 'Mark Resolved'}
                </button>
                <button
                  type="button"
                  onClick={() => onPracticeTopic(item.topic)}
                  className="text-xs font-semibold text-violet-600 dark:text-violet-300 hover:underline"
                >
                  Practice in Socratic Tutor →
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
