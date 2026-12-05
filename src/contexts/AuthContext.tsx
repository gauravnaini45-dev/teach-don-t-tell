import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import {
  type AchievementDef,
  type UserProfile,
  checkIsAdminUser,
  ensureUserProfile,
} from '../services/learningStore';

export interface ToastItem {
  id: string;
  kind: 'info' | 'success' | 'warning' | 'achievement';
  title: string;
  description?: string;
}

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  isAdmin: boolean;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  setProfileState: (next: UserProfile | null) => void;
  refreshProfile: () => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (
    name: string,
    email: string,
    password: string
  ) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  toasts: ToastItem[];
  pushToast: (toast: Omit<ToastItem, 'id'>) => void;
  dismissToast: (id: string) => void;
  notifyAchievements: (unlocked: AchievementDef[]) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastItem, 'id'>) => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 5200);
    },
    [dismissToast]
  );

  const notifyAchievements = useCallback(
    (unlocked: AchievementDef[]) => {
      for (const badge of unlocked) {
        pushToast({
          kind: 'achievement',
          title: `Achievement Unlocked: ${badge.title}`,
          description: badge.description,
        });
      }
    },
    [pushToast]
  );

  const hydrateUser = useCallback(async (firebaseUser: User | null) => {
    if (!firebaseUser) {
      setProfile(null);
      setIsAdmin(false);
      setAuthReady(true);
      return;
    }

    try {
      const [loadedProfile, adminStatus] = await Promise.all([
        ensureUserProfile(firebaseUser),
        checkIsAdminUser(firebaseUser),
      ]);
      setProfile(loadedProfile);
      setIsAdmin(adminStatus);
    } catch (err) {
      console.error('Failed to hydrate user profile:', err);
      setProfile(null);
      setIsAdmin(false);
    } finally {
      setAuthReady(true);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      void hydrateUser(firebaseUser);
    });
    return () => unsubscribe();
  }, [hydrateUser]);

  const refreshProfile = useCallback(async () => {
    if (!auth.currentUser) return;
    await hydrateUser(auth.currentUser);
  }, [hydrateUser]);

  const signInWithGoogle = useCallback(async () => {
    const result = await signInWithPopup(auth, googleProvider);
    setAuthModalOpen(false);
    pushToast({
      kind: 'success',
      title: `Welcome, ${result.user.displayName || 'Learner'}`,
      description: 'Your learning memory, progress, and quizzes now sync securely.',
    });
  }, [pushToast]);

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      const result = await signInWithEmailAndPassword(auth, email.trim(), password);
      setAuthModalOpen(false);
      pushToast({
        kind: 'success',
        title: `Signed in as ${result.user.displayName || result.user.email}`,
      });
    },
    [pushToast]
  );

  const signUpWithEmail = useCallback(
    async (name: string, email: string, password: string) => {
      const result = await createUserWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );
      if (name.trim()) {
        await updateProfile(result.user, { displayName: name.trim().slice(0, 80) });
      }
      await hydrateUser(result.user);
      setAuthModalOpen(false);
      pushToast({
        kind: 'success',
        title: 'Account created',
        description: 'Your SocraticLab learning profile is ready.',
      });
    },
    [hydrateUser, pushToast]
  );

  const resetPassword = useCallback(
    async (email: string) => {
      await sendPasswordResetEmail(auth, email.trim());
      pushToast({
        kind: 'info',
        title: 'Password reset link sent',
        description: `Check ${email.trim()} for instructions.`,
      });
    },
    [pushToast]
  );

  const logout = useCallback(async () => {
    await signOut(auth);
    setProfile(null);
    setIsAdmin(false);
    pushToast({
      kind: 'info',
      title: 'Signed out',
      description: 'You can still explore the Binary Search Challenge anytime.',
    });
  }, [pushToast]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      authReady,
      isAdmin,
      authModalOpen,
      setAuthModalOpen,
      setProfileState: setProfile,
      refreshProfile,
      signInWithGoogle,
      signInWithEmail,
      signUpWithEmail,
      resetPassword,
      logout,
      toasts,
      pushToast,
      dismissToast,
      notifyAchievements,
    }),
    [
      user,
      profile,
      authReady,
      isAdmin,
      authModalOpen,
      refreshProfile,
      signInWithGoogle,
      signInWithEmail,
      signUpWithEmail,
      resetPassword,
      logout,
      toasts,
      pushToast,
      dismissToast,
      notifyAchievements,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
