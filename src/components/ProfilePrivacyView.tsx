import { useEffect, useState, type FormEvent } from 'react';
import { Lock, Save, ShieldCheck, Trash2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  deleteUserLearningHistory,
  updateProfileSettings,
} from '../services/learningStore';

interface Props {
  currentLanguage: string;
}

export function ProfilePrivacyView({ currentLanguage }: Props) {
  const {
    user,
    profile,
    setProfileState,
    refreshProfile,
    setAuthModalOpen,
    pushToast,
    logout,
  } = useAuth();

  const [displayName, setDisplayName] = useState('');
  const [learningGoal, setLearningGoal] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState(currentLanguage);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName);
      setLearningGoal(profile.learningGoal);
      setPreferredLanguage(profile.preferredLanguage || currentLanguage);
    }
  }, [profile, currentLanguage]);

  if (!user || !profile) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-indigo-500/25 glass-panel p-10 text-center max-w-xl mx-auto space-y-4">
        <Lock className="w-8 h-8 mx-auto text-violet-500" />
        <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          Sign in to manage your Learning Profile & Privacy
        </h1>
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

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfileSettings(user.uid, {
        displayName,
        learningGoal,
        preferredLanguage,
      });
      await refreshProfile();
      pushToast({
        kind: 'success',
        title: 'Learning profile saved',
        description: 'Your AI tutor will personalize guidance around your updated goals.',
      });
    } catch (err) {
      pushToast({
        kind: 'warning',
        title: 'Could not save preferences',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteHistory = async () => {
    setDeleting(true);
    try {
      const resetProfile = await deleteUserLearningHistory(user.uid, profile);
      setProfileState(resetProfile);
      setConfirmDelete(false);
      pushToast({
        kind: 'info',
        title: 'Learning history deleted',
        description:
          'All sessions, quiz attempts, misconceptions, and analytics events have been permanently erased.',
      });
    } catch (err) {
      pushToast({
        kind: 'warning',
        title: 'Could not delete learning history',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <p className="text-xs font-medium text-violet-600 dark:text-violet-300">
          Account · Learning Memory · Privacy Controls
        </p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Profile & Privacy
        </h1>
      </div>

      <form
        onSubmit={(e) => void handleSave(e)}
        className="rounded-2xl border border-slate-200 dark:border-indigo-500/20 glass-panel p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-indigo-500/15">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Learner Profile & Goals
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Signed in as {profile.email}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void logout()}
            className="text-xs font-semibold text-slate-500 hover:text-rose-500"
          >
            Sign Out
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Display Name
            </label>
            <input
              type="text"
              required
              maxLength={80}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-indigo-500/25 bg-slate-50 dark:bg-[#090F22] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Preferred Tutoring Language
            </label>
            <input
              type="text"
              maxLength={40}
              value={preferredLanguage}
              onChange={(e) => setPreferredLanguage(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-indigo-500/25 bg-slate-50 dark:bg-[#090F22] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
            Personal Learning Goal (used to personalize Socratic prompts)
          </label>
          <textarea
            rows={3}
            maxLength={240}
            value={learningGoal}
            onChange={(e) => setLearningGoal(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-indigo-500/25 bg-slate-50 dark:bg-[#090F22] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-semibold disabled:opacity-60"
        >
          <Save className="w-3.5 h-3.5" />
          {saving ? 'Saving…' : 'Save Preferences'}
        </button>
      </form>

      {/* Privacy & Data Ownership Controls */}
      <div className="rounded-2xl border border-slate-200 dark:border-indigo-500/20 glass-panel p-6 space-y-4">
        <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
          <ShieldCheck className="w-5 h-5" />
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Privacy & Data Ownership
          </h2>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          Your personal learning sessions, quiz history, and tracked misconceptions are private to your account and protected by strict Firestore security rules. Voice audio clips are never saved to storage.
        </p>

        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-rose-500/40 text-rose-600 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-500/10 text-xs font-semibold transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete My Learning History
          </button>
        ) : (
          <div className="rounded-xl border border-rose-500/40 bg-rose-50 dark:bg-rose-500/10 p-4 space-y-3">
            <p className="text-xs text-rose-800 dark:text-rose-200 font-medium">
              Are you sure? This permanently deletes all your learning sessions, quiz attempts, tracked misconceptions, streaks, and achievements.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleDeleteHistory()}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold disabled:opacity-60"
              >
                {deleting ? 'Erasing…' : 'Yes, Permanently Delete History'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-white/20 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
