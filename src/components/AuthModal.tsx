import { useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, KeyRound, Lock, Mail, User as UserIcon, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { SocraticLogo } from './SocraticLogo';

type AuthMode = 'signin' | 'signup' | 'reset';

function mapAuthError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('auth/operation-not-allowed')) {
    return 'Email/Password sign-in is not yet enabled in Firebase Console. Use "Continue with Google" right above, or enable Email/Password under Firebase Console → Authentication → Sign-in method.';
  }
  if (raw.includes('auth/popup-closed-by-user')) {
    return 'Sign-in popup was closed before completing. Please try again.';
  }
  if (raw.includes('auth/invalid-credential') || raw.includes('auth/wrong-password')) {
    return 'Invalid email or password. Double-check your credentials or reset your password.';
  }
  if (raw.includes('auth/unauthorized-domain')) {
    return 'This deployment domain is not yet authorized in Firebase Console → Authentication → Settings → Authorized domains. You can still use all AI learning tools without signing in.';
  }
  if (raw.includes('auth/email-already-in-use')) {
    return 'An account with this email already exists. Switch to Sign In instead.';
  }
  if (raw.includes('auth/weak-password')) {
    return 'Please choose a password with at least 6 characters.';
  }
  return raw.replace(/^Firebase:\s*/i, '');
}

export function AuthModal() {
  const {
    authModalOpen,
    setAuthModalOpen,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    resetPassword,
  } = useAuth();

  const [mode, setMode] = useState<AuthMode>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleGoogle = async () => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      if (mode === 'signin') {
        await signInWithEmail(email, password);
      } else if (mode === 'signup') {
        await signUpWithEmail(name, email, password);
      } else {
        await resetPassword(email);
        setNotice('Password reset instructions have been sent to your email.');
      }
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AnimatePresence>
      {authModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Sign in to SocraticLab"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setAuthModalOpen(false)}
            className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.18 }}
            className="relative z-10 w-full max-w-md rounded-2xl border border-slate-200 dark:border-indigo-500/25 bg-white dark:bg-[#0E152C] p-6 sm:p-7 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setAuthModalOpen(false)}
              aria-label="Close sign-in dialog"
              className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2.5">
              <SocraticLogo size={32} />
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  {mode === 'signin'
                    ? 'Sign in to SocraticLab'
                    : mode === 'signup'
                    ? 'Create your learner account'
                    : 'Reset your password'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Save progress, misconceptions, quizzes & learning memory
                </p>
              </div>
            </div>

            <div className="mt-5">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleGoogle()}
                className="w-full flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-sm font-semibold shadow-sm transition-all disabled:opacity-60"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M21.35 11.1h-9.18v2.98h5.3c-.23 1.38-1.45 4.05-5.3 4.05-3.19 0-5.79-2.64-5.79-5.88s2.6-5.88 5.79-5.88c1.82 0 3.03.78 3.73 1.45l2.54-2.46C16.82 3.84 14.7 2.9 12.17 2.9 7.12 2.9 3.03 7 3.03 12.25s4.09 9.35 9.14 9.35c5.27 0 8.77-3.71 8.77-8.93 0-.6-.06-1.06-.14-1.57Z"
                  />
                </svg>
                Continue with Google
              </button>

              <div className="my-5 flex items-center gap-3">
                <div className="h-px flex-1 bg-slate-200 dark:bg-indigo-500/20" />
                <span className="text-[11px] font-medium text-slate-400">
                  or with email
                </span>
                <div className="h-px flex-1 bg-slate-200 dark:bg-indigo-500/20" />
              </div>

              {error && (
                <div className="mb-4 flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-200">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {notice && (
                <div className="mb-4 rounded-xl border border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-200">
                  {notice}
                </div>
              )}

              <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5">
                {mode === 'signup' && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Full Name
                    </label>
                    <div className="relative">
                      <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        maxLength={80}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Ada Lovelace"
                        className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-indigo-500/25 bg-slate-50 dark:bg-[#090F22] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-indigo-500/25 bg-slate-50 dark:bg-[#090F22] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500"
                    />
                  </div>
                </div>

                {mode !== 'reset' && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-indigo-500/25 bg-slate-50 dark:bg-[#090F22] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500"
                      />
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-2.5 rounded-xl bg-slate-900 dark:bg-white/10 hover:bg-slate-800 dark:hover:bg-white/15 border border-transparent dark:border-indigo-400/25 text-white text-sm font-semibold transition-colors disabled:opacity-60"
                >
                  {busy
                    ? 'Please wait…'
                    : mode === 'signin'
                    ? 'Sign In'
                    : mode === 'signup'
                    ? 'Create Account'
                    : 'Send Reset Link'}
                </button>
              </form>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                {mode === 'signin' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setMode('signup');
                        setError(null);
                      }}
                      className="hover:text-violet-600 dark:hover:text-violet-300 font-medium"
                    >
                      Need an account? Sign up
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMode('reset');
                        setError(null);
                      }}
                      className="inline-flex items-center gap-1 hover:text-violet-600 dark:hover:text-violet-300"
                    >
                      <KeyRound className="w-3 h-3" />
                      Forgot password?
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signin');
                      setError(null);
                      setNotice(null);
                    }}
                    className="hover:text-violet-600 dark:hover:text-violet-300 font-medium"
                  >
                    Back to Sign In
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
