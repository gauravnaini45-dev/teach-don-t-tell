import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  OperationType,
  db,
  handleFirestoreError,
} from '../firebase';

export type LearningMode =
  | 'concept_card'
  | 'socratic_tutor'
  | 'teach_back'
  | 'voice'
  | 'whiteboard';

export type AnalyticsMode = LearningMode | 'quiz';
export type QuizDifficulty = 'beginner' | 'intermediate' | 'advanced';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  preferredLanguage: string;
  learningGoal: string;
  understandingScore: number;
  totalSessions: number;
  quizzesCompleted: number;
  quizTotalCorrect: number;
  quizTotalQuestions: number;
  teachBackCount: number;
  independentSolves: number;
  streakDays: number;
  lastActiveDate: string;
  topicsStudied: string[];
  topicsMastered: string[];
  weakTopics: string[];
  achievements: string[];
  createdAt?: Timestamp | unknown;
  updatedAt?: Timestamp | unknown;
}

export interface LearningSessionRecord {
  sessionId: string;
  userId: string;
  mode: LearningMode;
  topic: string;
  language: string;
  understandingLabel: string;
  score: number;
  hintsUsed: number;
  turnsUsed: number;
  summary: string;
  nextStep: string;
  createdAt?: Timestamp | unknown;
}

export interface QuizAttemptRecord {
  attemptId: string;
  userId: string;
  topic: string;
  difficulty: QuizDifficulty;
  score: number;
  correctCount: number;
  totalQuestions: number;
  recommendation: string;
  createdAt?: Timestamp | unknown;
}

export interface MisconceptionRecord {
  misconceptionId: string;
  userId: string;
  topic: string;
  title: string;
  explanation: string;
  occurrences: number;
  resolved: boolean;
  createdAt?: Timestamp | unknown;
  updatedAt?: Timestamp | unknown;
}

export interface AnalyticsEventRecord {
  eventId: string;
  userId: string;
  mode: AnalyticsMode;
  topic: string;
  misconceptionTitle: string;
  score: number;
  completed: boolean;
  createdAt?: Timestamp | unknown;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  requirement: string;
}

export const ACHIEVEMENT_CATALOG: AchievementDef[] = [
  {
    id: 'first_lesson',
    title: 'First Lesson Completed',
    description: 'Finished your first Socratic tutoring, concept card, or whiteboard session.',
    requirement: 'Complete 1 learning session',
  },
  {
    id: 'first_quiz',
    title: 'First Quiz Completed',
    description: 'Completed your first adaptive quiz assessment.',
    requirement: 'Finish 1 adaptive quiz',
  },
  {
    id: 'five_topics_mastered',
    title: 'Five Topics Mastered',
    description: 'Reached strong conceptual mastery across 5 distinct topics.',
    requirement: 'Master 5 topics (score ≥ 80%)',
  },
  {
    id: 'seven_day_streak',
    title: 'Seven-Day Learning Streak',
    description: 'Practiced consistently across 7 consecutive calendar days.',
    requirement: 'Maintain a 7-day streak',
  },
  {
    id: 'independent_solver',
    title: 'Independent Problem Solver',
    description: 'Solved problems without relying on progressive hints.',
    requirement: 'Complete 3 hint-free sessions',
  },
  {
    id: 'teach_back_champion',
    title: 'Teach-Back Champion',
    description: 'Explained concepts clearly in your own words across multiple sessions.',
    requirement: 'Complete 3 Teach-Back evaluations',
  },
];

export interface UnderstandingBreakdown {
  overall: number;
  conceptUnderstanding: number;
  problemSolving: number;
  explanationAbility: number;
  unfamiliarTransfer: number;
  improvementOverTime: number;
}

export interface StudentDashboardData {
  profile: UserProfile;
  sessions: LearningSessionRecord[];
  quizAttempts: QuizAttemptRecord[];
  misconceptions: MisconceptionRecord[];
  breakdown: UnderstandingBreakdown;
}

export interface AdminAnalyticsData {
  totalLearners: number;
  activeLearners7d: number;
  totalSessions: number;
  totalQuizzes: number;
  averageQuizAccuracy: number;
  averageUnderstandingScore: number;
  mostStudiedTopics: { topic: string; count: number }[];
  engagementByMode: { mode: string; count: number }[];
  commonMisconceptions: { title: string; count: number }[];
}

function makeDocId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 14)
      : Math.random().toString(36).slice(2, 14);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

function clampStr(val: string, maxLen: number, fallback = ''): string {
  const cleaned = (val || fallback).trim();
  return cleaned.slice(0, maxLen);
}

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function computeNextStreak(lastActiveDate: string, currentStreak: number): number {
  const today = todayIsoDate();
  if (!lastActiveDate) return 1;
  if (lastActiveDate === today) return Math.max(1, currentStreak);
  const lastMs = Date.parse(`${lastActiveDate}T00:00:00Z`);
  const todayMs = Date.parse(`${today}T00:00:00Z`);
  if (!Number.isFinite(lastMs) || !Number.isFinite(todayMs)) return 1;
  const diffDays = Math.round((todayMs - lastMs) / (24 * 60 * 60 * 1000));
  if (diffDays === 1) return Math.min(3650, Math.max(1, currentStreak) + 1);
  return 1;
}

function uniqueBounded(items: string[], maxLen: number): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const raw of items) {
    const trimmed = clampStr(raw, 80);
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
    if (out.length >= maxLen) break;
  }
  return out;
}

export function computeUnderstandingBreakdown(
  profile: UserProfile,
  sessions: LearningSessionRecord[],
  quizAttempts: QuizAttemptRecord[]
): UnderstandingBreakdown {
  if (
    profile.totalSessions === 0 &&
    profile.quizzesCompleted === 0 &&
    sessions.length === 0 &&
    quizAttempts.length === 0
  ) {
    return {
      overall: 0,
      conceptUnderstanding: 0,
      problemSolving: 0,
      explanationAbility: 0,
      unfamiliarTransfer: 0,
      improvementOverTime: 0,
    };
  }

  const sessionAvg =
    sessions.length > 0
      ? sessions.reduce((acc, s) => acc + s.score, 0) / sessions.length
      : profile.understandingScore || 50;

  const quizAccuracy =
    profile.quizTotalQuestions > 0
      ? (profile.quizTotalCorrect / profile.quizTotalQuestions) * 100
      : sessionAvg;

  const teachBackSessions = sessions.filter((s) => s.mode === 'teach_back');
  const explanationAbility =
    teachBackSessions.length > 0
      ? teachBackSessions.reduce((acc, s) => acc + s.score, 0) /
        teachBackSessions.length
      : Math.min(100, sessionAvg * 0.9);

  const hintFreeRatio =
    profile.totalSessions > 0
      ? Math.min(1, profile.independentSolves / Math.max(1, profile.totalSessions))
      : 0;
  const problemSolving = Math.min(
    100,
    Math.round(sessionAvg * 0.65 + hintFreeRatio * 35)
  );

  const advancedOrInterQuizzes = quizAttempts.filter(
    (q) => q.difficulty === 'intermediate' || q.difficulty === 'advanced'
  );
  const unfamiliarTransfer =
    advancedOrInterQuizzes.length > 0
      ? Math.round(
          advancedOrInterQuizzes.reduce((acc, q) => acc + q.score, 0) /
            advancedOrInterQuizzes.length
        )
      : Math.round(quizAccuracy * 0.9);

  const orderedScores = [
    ...sessions.map((s) => s.score),
    ...quizAttempts.map((q) => q.score),
  ];
  let improvementOverTime = Math.round(sessionAvg);
  if (orderedScores.length >= 2) {
    const recentHalf = orderedScores.slice(0, Math.ceil(orderedScores.length / 2));
    const olderHalf = orderedScores.slice(Math.ceil(orderedScores.length / 2));
    const recentAvg =
      recentHalf.reduce((a, b) => a + b, 0) / recentHalf.length;
    const olderAvg = olderHalf.reduce((a, b) => a + b, 0) / olderHalf.length;
    const delta = recentAvg - olderAvg;
    improvementOverTime = Math.max(
      15,
      Math.min(100, Math.round(65 + delta * 1.2))
    );
  }

  const conceptUnderstanding = Math.round(
    Math.min(100, sessionAvg * 0.55 + quizAccuracy * 0.45)
  );

  const overall = Math.max(
    0,
    Math.min(
      100,
      Math.round(
        conceptUnderstanding * 0.25 +
          problemSolving * 0.25 +
          explanationAbility * 0.2 +
          unfamiliarTransfer * 0.15 +
          improvementOverTime * 0.15
      )
    )
  );

  return {
    overall,
    conceptUnderstanding: Math.round(conceptUnderstanding),
    problemSolving: Math.round(problemSolving),
    explanationAbility: Math.round(explanationAbility),
    unfamiliarTransfer: Math.round(unfamiliarTransfer),
    improvementOverTime: Math.round(improvementOverTime),
  };
}

export function evaluateUnlockedAchievements(
  profile: UserProfile
): { nextAchievements: string[]; newlyUnlocked: AchievementDef[] } {
  const existingSet = new Set(profile.achievements);
  const candidateIds: string[] = [];

  if (profile.totalSessions >= 1) candidateIds.push('first_lesson');
  if (profile.quizzesCompleted >= 1) candidateIds.push('first_quiz');
  if (profile.topicsMastered.length >= 5) candidateIds.push('five_topics_mastered');
  if (profile.streakDays >= 7) candidateIds.push('seven_day_streak');
  if (profile.independentSolves >= 3) candidateIds.push('independent_solver');
  if (profile.teachBackCount >= 3) candidateIds.push('teach_back_champion');

  const newlyUnlocked: AchievementDef[] = [];
  for (const id of candidateIds) {
    if (!existingSet.has(id)) {
      const def = ACHIEVEMENT_CATALOG.find((a) => a.id === id);
      if (def) newlyUnlocked.push(def);
    }
  }

  const nextAchievements = uniqueBounded(
    [...profile.achievements, ...candidateIds],
    20
  );
  return { nextAchievements, newlyUnlocked };
}

export async function checkIsAdminUser(user: User | null): Promise<boolean> {
  if (!user) return false;
  if (
    user.email &&
    user.emailVerified &&
    user.email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()
  ) {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function ensureUserProfile(
  user: User,
  preferredLanguage = 'English'
): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }

    const fallbackName =
      user.displayName?.trim() ||
      user.email?.split('@')[0] ||
      'Learner';

    const freshProfile: UserProfile = {
      uid: user.uid,
      displayName: clampStr(fallbackName, 80, 'Learner'),
      email: clampStr(user.email || `${user.uid}@socraticlab.local`, 120),
      photoURL: clampStr(user.photoURL || '', 300),
      preferredLanguage: clampStr(preferredLanguage, 40, 'English'),
      learningGoal: 'Master core programming & algorithmic reasoning through active discovery.',
      understandingScore: 0,
      totalSessions: 0,
      quizzesCompleted: 0,
      quizTotalCorrect: 0,
      quizTotalQuestions: 0,
      teachBackCount: 0,
      independentSolves: 0,
      streakDays: 0,
      lastActiveDate: '',
      topicsStudied: [],
      topicsMastered: [],
      weakTopics: [],
      achievements: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(ref, freshProfile);
    return freshProfile;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function updateProfileSettings(
  uid: string,
  updates: {
    displayName: string;
    learningGoal: string;
    preferredLanguage: string;
    photoURL?: string;
  }
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const payload: Record<string, unknown> = {
      displayName: clampStr(updates.displayName, 80, 'Learner'),
      learningGoal: clampStr(updates.learningGoal, 240),
      preferredLanguage: clampStr(updates.preferredLanguage, 40, 'English'),
      updatedAt: serverTimestamp(),
    };
    if (typeof updates.photoURL === 'string') {
      payload.photoURL = clampStr(updates.photoURL, 300);
    }
    await updateDoc(doc(db, 'users', uid), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function recordLearningSession(
  user: User,
  currentProfile: UserProfile,
  input: {
    mode: LearningMode;
    topic: string;
    language: string;
    understandingLabel: string;
    score: number;
    hintsUsed: number;
    turnsUsed: number;
    summary: string;
    nextStep: string;
    misconception?: { title: string; explanation: string } | null;
  }
): Promise<{
  updatedProfile: UserProfile;
  newlyUnlocked: AchievementDef[];
}> {
  const sessionId = makeDocId('ses');
  const topic = clampStr(input.topic, 80, 'General Concept');
  const clampedScore = Math.max(0, Math.min(100, Math.round(input.score)));

  const sessionDoc: LearningSessionRecord = {
    sessionId,
    userId: user.uid,
    mode: input.mode,
    topic,
    language: clampStr(input.language, 40, 'English'),
    understandingLabel: clampStr(input.understandingLabel, 40, 'Developing'),
    score: clampedScore,
    hintsUsed: Math.max(0, Math.min(20, Math.round(input.hintsUsed))),
    turnsUsed: Math.max(0, Math.min(50, Math.round(input.turnsUsed))),
    summary: clampStr(input.summary, 1200),
    nextStep: clampStr(input.nextStep, 600),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'learningSessions', sessionId), sessionDoc);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `learningSessions/${sessionId}`);
  }

  // Record misconception if detected
  let misconceptionTitle = '';
  if (input.misconception && input.misconception.title.trim()) {
    misconceptionTitle = clampStr(input.misconception.title, 140);
    await upsertMisconception(
      user.uid,
      topic,
      misconceptionTitle,
      input.misconception.explanation
    );
  }

  // Record aggregated analytics event (non-PII)
  const eventId = makeDocId('evt');
  const analyticsEvent: AnalyticsEventRecord = {
    eventId,
    userId: user.uid,
    mode: input.mode,
    topic,
    misconceptionTitle,
    score: clampedScore,
    completed: true,
    createdAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'analyticsEvents', eventId), analyticsEvent);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `analyticsEvents/${eventId}`);
  }

  // Compute updated profile aggregates
  const nextTotalSessions = currentProfile.totalSessions + 1;
  const nextTeachBack =
    currentProfile.teachBackCount + (input.mode === 'teach_back' ? 1 : 0);
  const solvedIndependently = input.hintsUsed === 0 && clampedScore >= 75;
  const nextIndependent =
    currentProfile.independentSolves + (solvedIndependently ? 1 : 0);
  const nextStreak = computeNextStreak(
    currentProfile.lastActiveDate,
    currentProfile.streakDays
  );

  const topicsStudied = uniqueBounded([topic, ...currentProfile.topicsStudied], 30);
  let topicsMastered = [...currentProfile.topicsMastered];
  let weakTopics = [...currentProfile.weakTopics];

  if (clampedScore >= 80) {
    topicsMastered = uniqueBounded([topic, ...topicsMastered], 30);
    weakTopics = weakTopics.filter(
      (t) => t.toLowerCase() !== topic.toLowerCase()
    );
  } else if (clampedScore < 65) {
    weakTopics = uniqueBounded([topic, ...weakTopics], 30);
  }

  const prevWeight = Math.min(10, currentProfile.totalSessions);
  const nextUnderstanding = Math.round(
    (currentProfile.understandingScore * prevWeight + clampedScore) /
      (prevWeight + 1)
  );

  const candidateProfile: UserProfile = {
    ...currentProfile,
    understandingScore: Math.max(0, Math.min(100, nextUnderstanding)),
    totalSessions: nextTotalSessions,
    teachBackCount: nextTeachBack,
    independentSolves: nextIndependent,
    streakDays: nextStreak,
    lastActiveDate: todayIsoDate(),
    topicsStudied,
    topicsMastered,
    weakTopics,
  };

  const { nextAchievements, newlyUnlocked } =
    evaluateUnlockedAchievements(candidateProfile);
  candidateProfile.achievements = nextAchievements;

  try {
    await updateDoc(doc(db, 'users', user.uid), {
      understandingScore: candidateProfile.understandingScore,
      totalSessions: candidateProfile.totalSessions,
      teachBackCount: candidateProfile.teachBackCount,
      independentSolves: candidateProfile.independentSolves,
      streakDays: candidateProfile.streakDays,
      lastActiveDate: candidateProfile.lastActiveDate,
      topicsStudied: candidateProfile.topicsStudied,
      topicsMastered: candidateProfile.topicsMastered,
      weakTopics: candidateProfile.weakTopics,
      achievements: candidateProfile.achievements,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
  }

  return { updatedProfile: candidateProfile, newlyUnlocked };
}

export async function recordQuizAttempt(
  user: User,
  currentProfile: UserProfile,
  input: {
    topic: string;
    difficulty: QuizDifficulty;
    score: number;
    correctCount: number;
    totalQuestions: number;
    recommendation: string;
    misconceptions?: { title: string; explanation: string }[];
  }
): Promise<{
  updatedProfile: UserProfile;
  newlyUnlocked: AchievementDef[];
}> {
  const attemptId = makeDocId('quiz');
  const topic = clampStr(input.topic, 80, 'Algorithms');
  const totalQuestions = Math.max(1, Math.min(20, Math.round(input.totalQuestions)));
  const correctCount = Math.max(0, Math.min(totalQuestions, Math.round(input.correctCount)));
  const score = Math.max(0, Math.min(100, Math.round(input.score)));

  const attemptDoc: QuizAttemptRecord = {
    attemptId,
    userId: user.uid,
    topic,
    difficulty: input.difficulty,
    score,
    correctCount,
    totalQuestions,
    recommendation: clampStr(input.recommendation, 600),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'quizAttempts', attemptId), attemptDoc);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `quizAttempts/${attemptId}`);
  }

  let primaryMisconception = '';
  if (input.misconceptions && input.misconceptions.length > 0) {
    primaryMisconception = clampStr(input.misconceptions[0].title, 140);
    for (const m of input.misconceptions.slice(0, 3)) {
      if (m.title.trim()) {
        await upsertMisconception(user.uid, topic, m.title, m.explanation);
      }
    }
  }

  const eventId = makeDocId('evt');
  const analyticsEvent: AnalyticsEventRecord = {
    eventId,
    userId: user.uid,
    mode: 'quiz',
    topic,
    misconceptionTitle: primaryMisconception,
    score,
    completed: true,
    createdAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'analyticsEvents', eventId), analyticsEvent);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `analyticsEvents/${eventId}`);
  }

  const nextStreak = computeNextStreak(
    currentProfile.lastActiveDate,
    currentProfile.streakDays
  );
  const topicsStudied = uniqueBounded([topic, ...currentProfile.topicsStudied], 30);
  let topicsMastered = [...currentProfile.topicsMastered];
  let weakTopics = [...currentProfile.weakTopics];

  if (score >= 80) {
    topicsMastered = uniqueBounded([topic, ...topicsMastered], 30);
    weakTopics = weakTopics.filter(
      (t) => t.toLowerCase() !== topic.toLowerCase()
    );
  } else if (score < 65) {
    weakTopics = uniqueBounded([topic, ...weakTopics], 30);
  }

  const totalActions = currentProfile.totalSessions + currentProfile.quizzesCompleted;
  const prevWeight = Math.min(10, totalActions);
  const nextUnderstanding = Math.round(
    (currentProfile.understandingScore * prevWeight + score) / (prevWeight + 1)
  );

  const candidateProfile: UserProfile = {
    ...currentProfile,
    understandingScore: Math.max(0, Math.min(100, nextUnderstanding)),
    quizzesCompleted: currentProfile.quizzesCompleted + 1,
    quizTotalCorrect: currentProfile.quizTotalCorrect + correctCount,
    quizTotalQuestions: currentProfile.quizTotalQuestions + totalQuestions,
    streakDays: nextStreak,
    lastActiveDate: todayIsoDate(),
    topicsStudied,
    topicsMastered,
    weakTopics,
  };

  const { nextAchievements, newlyUnlocked } =
    evaluateUnlockedAchievements(candidateProfile);
  candidateProfile.achievements = nextAchievements;

  try {
    await updateDoc(doc(db, 'users', user.uid), {
      understandingScore: candidateProfile.understandingScore,
      quizzesCompleted: candidateProfile.quizzesCompleted,
      quizTotalCorrect: candidateProfile.quizTotalCorrect,
      quizTotalQuestions: candidateProfile.quizTotalQuestions,
      streakDays: candidateProfile.streakDays,
      lastActiveDate: candidateProfile.lastActiveDate,
      topicsStudied: candidateProfile.topicsStudied,
      topicsMastered: candidateProfile.topicsMastered,
      weakTopics: candidateProfile.weakTopics,
      achievements: candidateProfile.achievements,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
  }

  return { updatedProfile: candidateProfile, newlyUnlocked };
}

export async function upsertMisconception(
  uid: string,
  topic: string,
  title: string,
  explanation: string
): Promise<void> {
  const safeTitle = clampStr(title, 140);
  const safeTopic = clampStr(topic, 80, 'General');
  const safeExplanation = clampStr(explanation, 600);
  if (!safeTitle) return;

  // Deterministic per-user + title ID so recurring misconceptions increment cleanly
  const slug = safeTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
  const misconceptionId = `mc_${uid.slice(0, 12)}_${slug || 'item'}`;
  const path = `misconceptions/${misconceptionId}`;

  try {
    const ref = doc(db, 'misconceptions', misconceptionId);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const existing = snap.data() as MisconceptionRecord;
      await updateDoc(ref, {
        occurrences: Math.min(1000, (existing.occurrences || 1) + 1),
        explanation: safeExplanation || existing.explanation,
        resolved: false,
        updatedAt: serverTimestamp(),
      });
    } else {
      const record: MisconceptionRecord = {
        misconceptionId,
        userId: uid,
        topic: safeTopic,
        title: safeTitle,
        explanation: safeExplanation,
        occurrences: 1,
        resolved: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(ref, record);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function toggleMisconceptionResolved(
  misconceptionId: string,
  resolved: boolean
): Promise<void> {
  const path = `misconceptions/${misconceptionId}`;
  try {
    await updateDoc(doc(db, 'misconceptions', misconceptionId), {
      resolved,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function loadStudentDashboardData(
  uid: string
): Promise<StudentDashboardData> {
  try {
    const [profileSnap, sessionsSnap, quizzesSnap, misconceptionsSnap] =
      await Promise.all([
        getDoc(doc(db, 'users', uid)),
        getDocs(
          query(
            collection(db, 'learningSessions'),
            where('userId', '==', uid),
            limit(30)
          )
        ),
        getDocs(
          query(
            collection(db, 'quizAttempts'),
            where('userId', '==', uid),
            limit(30)
          )
        ),
        getDocs(
          query(
            collection(db, 'misconceptions'),
            where('userId', '==', uid),
            limit(40)
          )
        ),
      ]);

    const profile = profileSnap.exists()
      ? (profileSnap.data() as UserProfile)
      : ({
          uid,
          displayName: 'Learner',
          email: '',
          photoURL: '',
          preferredLanguage: 'English',
          learningGoal:
            'Master core programming & algorithmic reasoning through active discovery.',
          understandingScore: 0,
          totalSessions: 0,
          quizzesCompleted: 0,
          quizTotalCorrect: 0,
          quizTotalQuestions: 0,
          teachBackCount: 0,
          independentSolves: 0,
          streakDays: 0,
          lastActiveDate: '',
          topicsStudied: [],
          topicsMastered: [],
          weakTopics: [],
          achievements: [],
        } as UserProfile);

    const toMillis = (ts: unknown): number => {
      if (ts && typeof (ts as Timestamp).toMillis === 'function') {
        return (ts as Timestamp).toMillis();
      }
      return 0;
    };

    const sessions = sessionsSnap.docs
      .map((d) => d.data() as LearningSessionRecord)
      .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));

    const quizAttempts = quizzesSnap.docs
      .map((d) => d.data() as QuizAttemptRecord)
      .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));

    const misconceptions = misconceptionsSnap.docs
      .map((d) => d.data() as MisconceptionRecord)
      .sort((a, b) => {
        if (a.resolved !== b.resolved) return a.resolved ? 1 : -1;
        return b.occurrences - a.occurrences;
      });

    const breakdown = computeUnderstandingBreakdown(
      profile,
      sessions,
      quizAttempts
    );

    return { profile, sessions, quizAttempts, misconceptions, breakdown };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `users/${uid}`);
  }
}

export async function deleteUserLearningHistory(
  uid: string,
  currentProfile: UserProfile
): Promise<UserProfile> {
  const collectionsToClear = [
    'learningSessions',
    'quizAttempts',
    'misconceptions',
    'analyticsEvents',
  ];

  try {
    for (const colName of collectionsToClear) {
      const snap = await getDocs(
        query(collection(db, colName), where('userId', '==', uid), limit(100))
      );
      if (snap.empty) continue;
      const batch = writeBatch(db);
      snap.docs.forEach((docSnap) => batch.delete(docSnap.ref));
      await batch.commit();
    }

    const resetFields = {
      understandingScore: 0,
      totalSessions: 0,
      quizzesCompleted: 0,
      quizTotalCorrect: 0,
      quizTotalQuestions: 0,
      teachBackCount: 0,
      independentSolves: 0,
      streakDays: 0,
      lastActiveDate: '',
      topicsStudied: [] as string[],
      topicsMastered: [] as string[],
      weakTopics: [] as string[],
      achievements: [] as string[],
      updatedAt: serverTimestamp(),
    };

    await updateDoc(doc(db, 'users', uid), resetFields);

    return {
      ...currentProfile,
      ...resetFields,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${uid}/history`);
  }
}

export async function loadAdminAnalytics(): Promise<AdminAnalyticsData> {
  try {
    const [usersSnap, eventsSnap] = await Promise.all([
      getDocs(query(collection(db, 'users'), limit(150))),
      getDocs(
        query(
          collection(db, 'analyticsEvents'),
          orderBy('createdAt', 'desc'),
          limit(250)
        )
      ),
    ]);

    const users = usersSnap.docs.map((d) => d.data() as UserProfile);
    const events = eventsSnap.docs.map((d) => d.data() as AnalyticsEventRecord);

    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);

    const activeLearners7d = users.filter(
      (u) => u.lastActiveDate && u.lastActiveDate >= sevenDaysAgo
    ).length;

    const totalSessions = users.reduce((sum, u) => sum + (u.totalSessions || 0), 0);
    const totalQuizzes = users.reduce(
      (sum, u) => sum + (u.quizzesCompleted || 0),
      0
    );
    const totalCorrect = users.reduce(
      (sum, u) => sum + (u.quizTotalCorrect || 0),
      0
    );
    const totalQuestions = users.reduce(
      (sum, u) => sum + (u.quizTotalQuestions || 0),
      0
    );
    const averageQuizAccuracy =
      totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;

    const scoredUsers = users.filter((u) => u.understandingScore > 0);
    const averageUnderstandingScore =
      scoredUsers.length > 0
        ? Math.round(
            scoredUsers.reduce((sum, u) => sum + u.understandingScore, 0) /
              scoredUsers.length
          )
        : 0;

    const topicCounts = new Map<string, number>();
    const modeCounts = new Map<string, number>();
    const misconceptionCounts = new Map<string, number>();

    for (const ev of events) {
      topicCounts.set(ev.topic, (topicCounts.get(ev.topic) || 0) + 1);
      modeCounts.set(ev.mode, (modeCounts.get(ev.mode) || 0) + 1);
      if (ev.misconceptionTitle) {
        misconceptionCounts.set(
          ev.misconceptionTitle,
          (misconceptionCounts.get(ev.misconceptionTitle) || 0) + 1
        );
      }
    }

    const modeLabels: Record<string, string> = {
      concept_card: 'Binary Search Card',
      socratic_tutor: 'Socratic Tutor',
      teach_back: 'Teach-Back',
      quiz: 'Adaptive Quiz',
      voice: 'Voice Mode',
      whiteboard: 'AI Whiteboard',
    };

    const mostStudiedTopics = [...topicCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([topic, count]) => ({ topic, count }));

    const engagementByMode = [...modeCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([mode, count]) => ({
        mode: modeLabels[mode] || mode,
        count,
      }));

    const commonMisconceptions = [...misconceptionCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([title, count]) => ({ title, count }));

    return {
      totalLearners: users.length,
      activeLearners7d,
      totalSessions,
      totalQuizzes,
      averageQuizAccuracy,
      averageUnderstandingScore,
      mostStudiedTopics,
      engagementByMode,
      commonMisconceptions,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'analyticsEvents');
  }
}

export async function deleteSingleMisconception(
  misconceptionId: string
): Promise<void> {
  const path = `misconceptions/${misconceptionId}`;
  try {
    await deleteDoc(doc(db, 'misconceptions', misconceptionId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}
