import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  PRIMARY_OWNER_EMAIL,
  OperationType,
  handleFirestoreError,
  readVerifiedTokenClaims,
  signOutUser,
  testConnection,
} from './lib/firebase';
import {
  resolveEntitlement,
  type PreviewPlanMode,
} from './lib/entitlements';
import { authorizedFetch } from './lib/apiClient';
import {
  loadCrossDeviceLearningData,
  mergeAttemptsUnique,
  mergeResultsUnique,
  syncLearningProgressSummary,
  syncPracticeAttempt,
} from './lib/firestoreSync';
import { DEFAULT_CATEGORIES } from './data/questionBank';
import { ENRICHED_INITIAL_QUESTIONS } from './data/enrichedQuestionBank';
import { INITIAL_EXAM_PACKAGES } from './data/packages';
import { DEFAULT_2024_SKD_CONFIG } from './lib/scoring';
import {
  DEFAULT_ONBOARDING_PREFS,
  buildDailyChallengeQuestions,
  buildLearningRoadmap,
  buildMistakeNotebook,
  canClaimDailyReward,
  computeStudyInsights,
  computeTodayDateKey,
} from './lib/learningEngine';
import type {
  AppView,
  AuditLogEntry,
  DailyChallengeState,
  ExamCategory,
  ExamResultSummary,
  ExamScoringConfig,
  LeaderboardEntry,
  NotificationEntry,
  NotificationPreferences,
  OnboardingPreferences,
  OptionKey,
  PracticeAttempt,
  Question,
  QuestionReportEntry,
  UserProfileData,
} from './types';
import { LandingPage } from './components/LandingPage';
import { AuthModal } from './components/AuthModal';
import { AppShell } from './components/AppShell';
import { DashboardView } from './components/DashboardView';
import { PracticeView, type PracticePreset } from './components/PracticeView';
import { OnboardingModal } from './components/OnboardingModal';
import {
  AnalyticsView,
  BookmarksView,
  HistoryView,
  LeaderboardView,
  PricingView,
  QuestionBankView,
  SettingsView,
  TryoutsView,
} from './components/SecondaryViews';

const CatSimulationView = lazy(() =>
  import('./components/CatSimulationView').then((m) => ({ default: m.CatSimulationView }))
);
const ReviewView = lazy(() =>
  import('./components/ReviewView').then((m) => ({ default: m.ReviewView }))
);
const MaterialsView = lazy(() =>
  import('./components/MaterialsView').then((m) => ({ default: m.MaterialsView }))
);
const AiTutorView = lazy(() =>
  import('./components/AiTutorView').then((m) => ({ default: m.AiTutorView }))
);
const DailyChallengeView = lazy(() =>
  import('./components/DailyChallengeView').then((m) => ({ default: m.DailyChallengeView }))
);
const MistakeNotebookView = lazy(() =>
  import('./components/MistakeNotebookView').then((m) => ({ default: m.MistakeNotebookView }))
);
const CpnsInfoCenterView = lazy(() =>
  import('./components/CpnsInfoCenterView').then((m) => ({ default: m.CpnsInfoCenterView }))
);
const AdminDashboardView = lazy(() =>
  import('./components/AdminDashboardView').then((m) => ({ default: m.AdminDashboardView }))
);

const STORAGE_KEYS = {
  darkMode: 'lulusaja_dark_mode',
  attempts: 'lulusaja_attempts_v1',
  results: 'lulusaja_results_v1',
  bookmarks: 'lulusaja_bookmarks_v1',
  mistakes: 'lulusaja_mistakes_v1',
  completedModules: 'lulusaja_modules_v1',
  profileLocal: 'lulusaja_profile_v1',
  onboarding: 'lulusaja_onboarding_v1',
  dailyChallenge: 'lulusaja_daily_challenge_v1',
  notifPrefs: 'lulusaja_notif_prefs_v1',
};

const DEFAULT_NOTIF_PREFS: NotificationPreferences = {
  newQuestions: true,
  newTryouts: true,
  officialAnnouncements: true,
  learningReminders: true,
  dailyChallenge: true,
  achievements: true,
};

const DEFAULT_GUEST_PROFILE: UserProfileData = {
  uid: 'guest-local',
  displayName: 'Peserta Belajar',
  email: '',
  role: 'student',
  province: '',
  city: '',
  targetFormation: 'Seleksi Kompetensi Dasar (SKD) CPNS',
  dailyGoalMinutes: 45,
  dailyGoalQuestions: 15,
  leaderboardOptIn: false,
  xp: 0,
  streakDays: 0,
  totalStudyMinutes: 0,
  isGuest: true,
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() =>
    readStorage(STORAGE_KEYS.darkMode, false)
  );
  const [view, setView] = useState<AppView>(() => {
    if (window.location.pathname.startsWith('/admin')) return 'admin';
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') === '1' ? 'dashboard' : 'landing';
  });
  const [previewMode, setPreviewMode] = useState<PreviewPlanMode>('NONE');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [toast, setToast] = useState<string>('');

  const [profile, setProfile] = useState<UserProfileData>(() =>
    readStorage(STORAGE_KEYS.profileLocal, DEFAULT_GUEST_PROFILE)
  );
  const [authReady, setAuthReady] = useState(false);
  const hasRedirectedOwnerRef = useRef(false);

  const navigateView = useCallback((next: AppView) => {
    setView(next);
    const targetPath = next === 'admin' ? '/admin/dashboard' : '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', `${targetPath}${next === 'dashboard' ? '?autostart=1' : ''}`);
    }
  }, []);

  useEffect(() => {
    const onPop = () => {
      if (window.location.pathname.startsWith('/admin')) setView('admin');
      else setView('dashboard');
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    if (view !== 'admin' || profile.isGuest || !auth.currentUser) return;
    if (profile.role !== 'admin' && profile.role !== 'super_admin' && profile.role !== 'content_editor') {
      return;
    }
    let active = true;
    authorizedFetch('/api/admin/question-reports')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && Array.isArray(data?.reports)) {
          setReports(data.reports as QuestionReportEntry[]);
        }
      })
      .catch(() => {
        // Retain current state on network failure
      });
    return () => {
      active = false;
    };
  }, [view, profile.isGuest, profile.role]);

  const entitlement = useMemo(
    () =>
      resolveEntitlement(
        profile.isGuest
          ? null
          : {
              uid: profile.uid,
              email: profile.email,
              emailVerified: Boolean(profile.emailVerified),
              role: profile.role,
              accountType: profile.accountType,
              customClaimRole: profile.customClaimRole,
              customClaimEntitlement: profile.customClaimEntitlement,
              subscriptionTier: profile.subscriptionTier,
              subscriptionExpiresAt: profile.subscriptionExpiresAt,
            },
        previewMode
      ),
    [profile, previewMode]
  );

  const [questions, setQuestions] = useState<Question[]>(() =>
    readStorage('lulusaja_bank_v2', ENRICHED_INITIAL_QUESTIONS)
  );
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [scoringConfig, setScoringConfig] = useState<ExamScoringConfig>(DEFAULT_2024_SKD_CONFIG);

  const [attempts, setAttempts] = useState<PracticeAttempt[]>(() =>
    readStorage(STORAGE_KEYS.attempts, [])
  );
  const [results, setResults] = useState<ExamResultSummary[]>(() =>
    readStorage(STORAGE_KEYS.results, [])
  );
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>(() =>
    readStorage(STORAGE_KEYS.bookmarks, [])
  );
  const [mistakeIds, setMistakeIds] = useState<string[]>(() =>
    readStorage(STORAGE_KEYS.mistakes, [])
  );
  const [completedModuleIds, setCompletedModuleIds] = useState<string[]>(() =>
    readStorage(STORAGE_KEYS.completedModules, [])
  );
  const [onboarding, setOnboarding] = useState<OnboardingPreferences>(() =>
    readStorage(STORAGE_KEYS.onboarding, DEFAULT_ONBOARDING_PREFS)
  );
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [dailyChallenge, setDailyChallenge] = useState<DailyChallengeState | null>(() =>
    readStorage(STORAGE_KEYS.dailyChallenge, null)
  );
  const [notifPrefs, setNotifPrefs] = useState<NotificationPreferences>(() =>
    readStorage(STORAGE_KEYS.notifPrefs, DEFAULT_NOTIF_PREFS)
  );

  const todayDateKey = computeTodayDateKey();

  const [leaderboardEntries, setLeaderboardEntries] = useState<LeaderboardEntry[]>([]);
  const [reports, setReports] = useState<QuestionReportEntry[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [notifications, setNotifications] = useState<NotificationEntry[]>([
    {
      id: 'notif-welcome',
      title: 'Selamat datang di LulusAja',
      message: 'Tantangan Soal Harian hari ini siap dikerjakan (10 soal seimbang TWK/TIU/TKP).',
      type: 'daily_challenge',
      read: false,
      createdAt: new Date().toISOString(),
      targetView: 'daily-challenge',
    },
    {
      id: 'notif-reg-2026',
      title: 'Pembaruan Kisi-kisi SKD 2026–2027',
      message: 'KepmenPANRB No. 674 Tahun 2026 tersedia di halaman Informasi CPNS Terbaru.',
      type: 'official_announcement',
      read: false,
      createdAt: new Date().toISOString(),
      targetView: 'cpns-info',
    },
  ]);

  // Transient deep-link state
  const [selectedPackageId, setSelectedPackageId] = useState<string | null>(null);
  const [reviewResult, setReviewResult] = useState<ExamResultSummary | null>(null);
  const [practiceQuestionId, setPracticeQuestionId] = useState<string | undefined>(undefined);
  const [practicePreset, setPracticePreset] = useState<PracticePreset>('all');
  const [aiContextQuestionId, setAiContextQuestionId] = useState<string | null>(null);
  const [aiContextSelectedKey, setAiContextSelectedKey] = useState<OptionKey | undefined>(undefined);
  const syncHydratedUidRef = useRef<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 3200);
  }, []);

  // Sync Tailwind v4 .dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    localStorage.setItem(STORAGE_KEYS.darkMode, JSON.stringify(darkMode));
  }, [darkMode]);

  // Persist local learning records
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.attempts, JSON.stringify(attempts));
  }, [attempts]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.results, JSON.stringify(results));
  }, [results]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.bookmarks, JSON.stringify(bookmarkedIds));
  }, [bookmarkedIds]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.mistakes, JSON.stringify(mistakeIds));
  }, [mistakeIds]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.completedModules, JSON.stringify(completedModuleIds));
  }, [completedModuleIds]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.onboarding, JSON.stringify(onboarding));
  }, [onboarding]);
  useEffect(() => {
    if (dailyChallenge) {
      localStorage.setItem(STORAGE_KEYS.dailyChallenge, JSON.stringify(dailyChallenge));
    }
  }, [dailyChallenge]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.notifPrefs, JSON.stringify(notifPrefs));
  }, [notifPrefs]);
  useEffect(() => {
    if (profile.isGuest) {
      localStorage.setItem(STORAGE_KEYS.profileLocal, JSON.stringify(profile));
    }
  }, [profile]);

  // Fetch active server scoring config + live published question bank (auto-distribution)
  useEffect(() => {
    testConnection();
    fetch('/api/exam/config')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.config) setScoringConfig(data.config);
      })
      .catch(() => {});

    fetch('/api/questions/learning?page=1&limit=100')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (Array.isArray(data?.questions) && data.questions.length > 0) {
          setQuestions((prev) => {
            const byId = new Map<string, Question>();
            for (const q of data.questions as Question[]) byId.set(q.id, q);
            for (const q of prev) {
              if (!byId.has(q.id)) byId.set(q.id, q);
            }
            const merged = Array.from(byId.values());
            localStorage.setItem('lulusaja_bank_v2', JSON.stringify(merged));
            return merged;
          });
        }
      })
      .catch(() => {});
  }, []);

  const pushNotification = useCallback(
    (entry: Omit<NotificationEntry, 'id' | 'read' | 'createdAt'>) => {
      if (entry.type === 'new_question' && !notifPrefs.newQuestions) return;
      if (entry.type === 'tryout' && !notifPrefs.newTryouts) return;
      if (entry.type === 'official_announcement' && !notifPrefs.officialAnnouncements) return;
      if (entry.type === 'reminder' && !notifPrefs.learningReminders) return;
      if (entry.type === 'daily_challenge' && !notifPrefs.dailyChallenge) return;
      if (entry.type === 'milestone' && !notifPrefs.achievements) return;
      setNotifications((prev) => [
        {
          id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          read: false,
          createdAt: new Date().toISOString(),
          ...entry,
        },
        ...prev,
      ]);
    },
    [notifPrefs]
  );

  const mistakeEntries = useMemo(
    () => buildMistakeNotebook(questions, attempts, results, mistakeIds, bookmarkedIds),
    [questions, attempts, results, mistakeIds, bookmarkedIds]
  );

  const unresolvedMistakesCount = useMemo(
    () => mistakeEntries.filter((e) => e.mistakeCount > 0 && e.masteryStatus !== 'Dikuasai').length,
    [mistakeEntries]
  );

  const roadmap = useMemo(
    () =>
      buildLearningRoadmap(
        onboarding,
        attempts,
        results,
        unresolvedMistakesCount,
        completedModuleIds
      ),
    [onboarding, attempts, results, unresolvedMistakesCount, completedModuleIds]
  );

  const insights = useMemo(
    () => computeStudyInsights(attempts, results, mistakeEntries, profile.streakDays),
    [attempts, results, mistakeEntries, profile.streakDays]
  );

  // Keep daily challenge questions stable per calendar date
  const activeDailyState: DailyChallengeState = useMemo(() => {
    if (dailyChallenge && dailyChallenge.dateKey === todayDateKey && dailyChallenge.questionIds.length > 0) {
      return dailyChallenge;
    }
    const generated = buildDailyChallengeQuestions(questions, attempts, mistakeIds, todayDateKey, 10);
    return {
      dateKey: todayDateKey,
      questionIds: generated.map((q) => q.id),
      answers: {},
    };
  }, [dailyChallenge, todayDateKey, questions, attempts, mistakeIds]);

  const dailyChallengeQuestions = useMemo(() => {
    const map = new Map(questions.map((q) => [q.id, q]));
    return activeDailyState.questionIds
      .map((id) => map.get(id))
      .filter((q): q is Question => Boolean(q));
  }, [activeDailyState.questionIds, questions]);

  // Firebase Auth listener + Firestore data sync
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setAuthReady(true);
        return;
      }

      const claims = await readVerifiedTokenClaims(user).catch(() => ({
        role: undefined,
        entitlement: undefined,
        accountType: undefined,
        subscriptionTier: undefined,
        subscriptionExpiresAt: null,
      }));
      const lowerEmail = (user.email || '').toLowerCase();
      const isPrimaryOwner =
        (claims.role === 'SUPER_ADMIN' && claims.entitlement === 'OWNER_LIFETIME') ||
        (user.emailVerified && lowerEmail === PRIMARY_OWNER_EMAIL.toLowerCase());
      const isSuperAdminClaim = isPrimaryOwner || claims.role === 'SUPER_ADMIN';

      try {
        const userRef = doc(db, 'users', user.uid);
        const snap = await getDoc(userRef);

        if (snap.exists()) {
          const data = snap.data();
          setProfile({
            uid: user.uid,
            displayName: String(data.displayName || user.displayName || (isPrimaryOwner ? 'Pemilik LulusAja' : 'Peserta')),
            email: String(data.email || user.email || ''),
            photoURL: user.photoURL || data.photoURL || undefined,
            role: isSuperAdminClaim ? 'super_admin' : (data.role === 'super_admin' ? 'student' : (data.role || 'student')),
            province: String(data.province || ''),
            city: String(data.city || ''),
            targetFormation: String(data.targetFormation || ''),
            dailyGoalMinutes: Number(data.dailyGoalMinutes || 45),
            dailyGoalQuestions: Number(data.dailyGoalQuestions || 15),
            leaderboardOptIn: isPrimaryOwner ? false : Boolean(data.leaderboardOptIn),
            xp: Number(data.xp || 0),
            streakDays: Number(data.streakDays || 1),
            totalStudyMinutes: Number(data.totalStudyMinutes || 0),
            isGuest: false,
            accountType: isPrimaryOwner || claims.accountType === 'PLATFORM_OWNER' ? 'PLATFORM_OWNER' : 'STANDARD',
            customClaimRole: claims.role,
            customClaimEntitlement: claims.entitlement,
            subscriptionTier:
              claims.subscriptionTier === 'PRO_AI' || claims.subscriptionTier === 'PREMIUM'
                ? claims.subscriptionTier
                : 'FREE',
            subscriptionExpiresAt: claims.subscriptionExpiresAt ?? null,
            emailVerified: user.emailVerified,
          });
        } else {
          const safePhotoUrl =
            user.photoURL && user.photoURL.startsWith('https://')
              ? user.photoURL.slice(0, 500)
              : '';
          const newProfile = {
            uid: user.uid,
            displayName: (user.displayName || (isPrimaryOwner ? 'Pemilik LulusAja' : 'Peserta LulusAja')).slice(0, 80),
            email: (user.email || '').slice(0, 160),
            photoURL: safePhotoUrl,
            role: 'student',
            province: '',
            city: '',
            targetFormation: 'SKD CPNS',
            dailyGoalMinutes: 45,
            dailyGoalQuestions: 15,
            leaderboardOptIn: false,
            xp: 0,
            streakDays: 1,
            totalStudyMinutes: 0,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          if (user.emailVerified) {
            await setDoc(userRef, newProfile);
          }
          setProfile({
            uid: user.uid,
            displayName: newProfile.displayName,
            email: newProfile.email,
            photoURL: newProfile.photoURL || undefined,
            role: isSuperAdminClaim ? 'super_admin' : 'student',
            province: '',
            city: '',
            targetFormation: newProfile.targetFormation,
            dailyGoalMinutes: 45,
            dailyGoalQuestions: 15,
            leaderboardOptIn: false,
            xp: 0,
            streakDays: 1,
            totalStudyMinutes: 0,
            isGuest: false,
            accountType: isPrimaryOwner || claims.accountType === 'PLATFORM_OWNER' ? 'PLATFORM_OWNER' : 'STANDARD',
            customClaimRole: claims.role,
            customClaimEntitlement: claims.entitlement,
            subscriptionTier:
              claims.subscriptionTier === 'PRO_AI' || claims.subscriptionTier === 'PREMIUM'
                ? claims.subscriptionTier
                : 'FREE',
            subscriptionExpiresAt: claims.subscriptionExpiresAt ?? null,
            emailVerified: user.emailVerified,
          });
        }

        // Redirect verified SUPER_ADMIN / owner to /admin/dashboard automatically on login
        if (isSuperAdminClaim && !hasRedirectedOwnerRef.current) {
          hasRedirectedOwnerRef.current = true;
          navigateView('admin');
        }

        // Load cross-device learning data (attempts, results, progress, prefs) for authenticated user
        const synced = await loadCrossDeviceLearningData(user.uid);
        if (synced) {
          setAttempts((prev) => mergeAttemptsUnique(synced.attempts, prev));
          setResults((prev) => mergeResultsUnique(synced.results, prev));
          if (synced.completedModuleIds.length > 0) {
            setCompletedModuleIds((prev) =>
              Array.from(new Set([...synced.completedModuleIds, ...prev]))
            );
          }
          if (synced.bookmarkedQuestionIds.length > 0) {
            setBookmarkedIds((prev) =>
              Array.from(new Set([...synced.bookmarkedQuestionIds, ...prev]))
            );
          }
          if (synced.mistakeQuestionIds.length > 0) {
            setMistakeIds((prev) =>
              Array.from(new Set([...synced.mistakeQuestionIds, ...prev]))
            );
          }
          if (synced.onboarding) setOnboarding(synced.onboarding);
          if (synced.dailyChallenge) setDailyChallenge(synced.dailyChallenge);
          if (synced.notifPrefs) setNotifPrefs(synced.notifPrefs);
        }
        syncHydratedUidRef.current = user.uid;

        // Load public opt-in leaderboard
        const lbQ = query(
          collection(db, 'leaderboards'),
          where('isPublic', '==', true),
          limit(50)
        );
        const lbSnap = await getDocs(lbQ);
        const loadedLb: LeaderboardEntry[] = lbSnap.docs.map((d) => {
          const v = d.data();
          return {
            id: d.id,
            userId: String(v.userId),
            publicName: String(v.publicName),
            packageId: String(v.packageId),
            province: String(v.province || ''),
            city: String(v.city || ''),
            twkScore: Number(v.twkScore || 0),
            tiuScore: Number(v.tiuScore || 0),
            tkpScore: Number(v.tkpScore || 0),
            totalScore: Number(v.totalScore || 0),
            durationSeconds: Number(v.durationSeconds || 0),
            isPublic: Boolean(v.isPublic),
            createdAt: new Date().toISOString(),
          };
        });
        setLeaderboardEntries(loadedLb);
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.GET, 'users');
        } catch {
          // Keep user usable even if Firestore rules reject unverified token
        }
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsub();
  }, []);

  // Debounced cross-device progress summary sync for verified signed-in users
  useEffect(() => {
    if (profile.isGuest || !auth.currentUser?.emailVerified) return;
    if (syncHydratedUidRef.current !== profile.uid) return;
    const uid = profile.uid;
    const timer = window.setTimeout(() => {
      const totalCorrect = attempts.filter((a) => a.isCorrect).length;
      const totalIncorrect = Math.max(0, attempts.length - totalCorrect);
      void syncLearningProgressSummary(uid, {
        totalAnswered: attempts.length,
        totalCorrect,
        totalIncorrect,
        completedModuleIds,
        bookmarkedQuestionIds: bookmarkedIds,
        mistakeQuestionIds: mistakeIds,
        onboarding,
        dailyChallenge,
        notifPrefs,
      });
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [
    profile.isGuest,
    profile.uid,
    attempts,
    completedModuleIds,
    bookmarkedIds,
    mistakeIds,
    onboarding,
    dailyChallenge,
    notifPrefs,
  ]);

  function handleRecordAttempt(
    question: Question,
    selectedKey: OptionKey,
    earnedScore: number,
    isCorrect: boolean
  ) {
    const attempt: PracticeAttempt = {
      questionId: question.id,
      category: question.category,
      subcategory: question.subcategory,
      difficulty: question.difficulty,
      selectedKey,
      earnedScore,
      maxScore: 5,
      isCorrect,
      attemptedAt: new Date().toISOString(),
    };
    setAttempts((prev) => [attempt, ...prev].slice(0, 500));

    // Automatically track errors and low-scoring TKP responses in Buku Kesalahan Saya
    const isMistake = question.category === 'TKP' ? earnedScore <= 3 : !isCorrect;
    if (isMistake) {
      setMistakeIds((prev) => (prev.includes(question.id) ? prev : [question.id, ...prev]));
    } else {
      setMistakeIds((prev) => prev.filter((id) => id !== question.id));
    }

    setProfile((prev) => ({
      ...prev,
      xp: prev.xp + (isCorrect ? 15 : 5),
      streakDays: Math.max(1, prev.streakDays),
      totalStudyMinutes: prev.totalStudyMinutes + 1,
    }));

    if (!profile.isGuest && auth.currentUser?.emailVerified) {
      void syncPracticeAttempt(auth.currentUser.uid, attempt);
    }
  }

  async function handleExamCompleted(res: ExamResultSummary) {
    setResults((prev) => [res, ...prev]);
    setReviewResult(res);

    const newMistakes = res.reviewedQuestions
      .filter((q) => (!q.isCorrect || q.isLowTkp) && !q.isUnanswered)
      .map((q) => q.questionId.replace(/-r\d+$/, ''));
    if (newMistakes.length > 0) {
      setMistakeIds((prev) => Array.from(new Set([...newMistakes, ...prev])));
    }

    setProfile((prev) => ({
      ...prev,
      xp: prev.xp + 50,
      streakDays: Math.max(1, prev.streakDays),
      totalStudyMinutes: prev.totalStudyMinutes + Math.max(1, Math.round(res.timeTakenSeconds / 60)),
    }));

    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        title: `Hasil ${res.packageTitle}`,
        message: `Total skor ${res.totalScore}/${res.maxScore}. Klik Pembahasan untuk meninjau setiap soal.`,
        type: 'result',
        read: false,
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);

    // Exam results and public leaderboard entries are persisted authoritatively by the server
    // during POST /api/exam/submit. Local state retains the result for immediate review/offline view.
    if (
      profile.leaderboardOptIn &&
      !entitlement.excludeFromPublicLeaderboardByDefault &&
      !res.excludeFromPublicLeaderboard
    ) {
      setLeaderboardEntries((prev) => [
        {
          id: res.resultId,
          userId: profile.uid,
          publicName: profile.displayName.length >= 2 ? profile.displayName.slice(0, 60) : 'Peserta',
          packageId: res.packageId,
          province: profile.province.slice(0, 80),
          city: profile.city.slice(0, 80),
          twkScore: Math.round(res.categories.TWK.score),
          tiuScore: Math.round(res.categories.TIU.score),
          tkpScore: Math.round(res.categories.TKP.score),
          totalScore: Math.round(res.totalScore),
          durationSeconds: Math.round(res.timeTakenSeconds),
          isPublic: true,
          createdAt: res.completedAt,
        },
        ...prev,
      ]);
    }
  }

  async function handleSaveProfile(updated: Partial<UserProfileData>) {
    setProfile((prev) => ({ ...prev, ...updated }));
    showToast('Profil dan preferensi disimpan.');
    if (!profile.isGuest && auth.currentUser?.emailVerified) {
      try {
        await updateDoc(doc(db, 'users', auth.currentUser.uid), {
          displayName: (updated.displayName ?? profile.displayName).slice(0, 80),
          province: (updated.province ?? profile.province).slice(0, 80),
          city: (updated.city ?? profile.city).slice(0, 80),
          targetFormation: (updated.targetFormation ?? profile.targetFormation).slice(0, 120),
          dailyGoalMinutes: updated.dailyGoalMinutes ?? profile.dailyGoalMinutes,
          dailyGoalQuestions: updated.dailyGoalQuestions ?? profile.dailyGoalQuestions,
          leaderboardOptIn: updated.leaderboardOptIn ?? profile.leaderboardOptIn,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.UPDATE, `users/${auth.currentUser.uid}`);
        } catch {
          // Ignored after logging
        }
      }
    }
  }

  function handleToggleBookmark(id: string) {
    setBookmarkedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev]
    );
  }

  async function handleReportQuestion(
    questionId: string,
    reason: string
  ): Promise<{ ok: boolean; error?: string }> {
    if (profile.isGuest || !auth.currentUser) {
      return {
        ok: false,
        error: 'Silakan masuk terlebih dahulu agar laporan soal dapat disimpan dan ditindaklanjuti.',
      };
    }
    try {
      const res = await authorizedFetch('/api/question-reports', {
        method: 'POST',
        body: JSON.stringify({ questionId, reason }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.persisted) {
        return {
          ok: false,
          error: data.error || 'Laporan soal gagal disimpan di server.',
        };
      }
      if (data.report) {
        setReports((prev) => [data.report as QuestionReportEntry, ...prev]);
      }
      showToast('Laporan soal berhasil disimpan di server untuk ditinjau editor.');
      return { ok: true };
    } catch {
      return {
        ok: false,
        error: 'Koneksi bermasalah. Laporan soal belum tersimpan di server.',
      };
    }
  }

  function handleStartPackage(pkgId: string) {
    setSelectedPackageId(pkgId);
    setView('cat');
  }

  function handleDailyAnswer(question: Question, selectedKey: OptionKey) {
    const opt = question.options.find((o) => o.key === selectedKey);
    const earnedScore = question.category === 'TKP' ? (opt?.score ?? 0) : selectedKey === question.correctKey ? 5 : 0;
    const isCorrect = question.category === 'TKP' ? earnedScore >= 4 : selectedKey === question.correctKey;

    handleRecordAttempt(question, selectedKey, earnedScore, isCorrect);

    setDailyChallenge((prev) => {
      const base: DailyChallengeState =
        prev && prev.dateKey === todayDateKey ? prev : activeDailyState;
      const nextAnswers = {
        ...base.answers,
        [question.id]: {
          questionId: question.id,
          selectedKey,
          earnedScore,
          isCorrect,
          answeredAt: new Date().toISOString(),
        },
      };
      const allDone =
        base.questionIds.length > 0 &&
        base.questionIds.every((id) => Boolean(nextAnswers[id]));
      return {
        ...base,
        answers: nextAnswers,
        completedAt: allDone ? base.completedAt || new Date().toISOString() : base.completedAt,
      };
    });
  }

  function handleClaimDailyReward() {
    if (!canClaimDailyReward(activeDailyState, todayDateKey)) {
      showToast('Hadiah harian sudah diklaim untuk hari ini.');
      return;
    }
    setDailyChallenge({
      ...activeDailyState,
      rewardClaimedDate: todayDateKey,
      rewardXp: 40,
    });
    setProfile((prev) => ({
      ...prev,
      xp: prev.xp + 40,
      streakDays: Math.max(1, prev.streakDays),
    }));
    pushNotification({
      title: 'Tantangan Harian Selesai',
      message: 'Bonus +40 XP harian berhasil diklaim. Pertahankan konsistensi besok!',
      type: 'milestone',
      targetView: 'dashboard',
    });
    showToast('Bonus +40 XP harian diklaim!');
  }

  function handleResetLocalData() {
    setAttempts([]);
    setResults([]);
    setBookmarkedIds([]);
    setMistakeIds([]);
    setCompletedModuleIds([]);
    setOnboarding(DEFAULT_ONBOARDING_PREFS);
    setDailyChallenge(null);
    setReviewResult(null);
    Object.values(STORAGE_KEYS).forEach((k) => {
      if (k !== STORAGE_KEYS.darkMode) localStorage.removeItem(k);
    });
    showToast('Data latihan lokal telah dibersihkan.');
  }

  async function handleSignOut() {
    await signOutUser();
    syncHydratedUidRef.current = null;
    hasRedirectedOwnerRef.current = false;
    setPreviewMode('NONE');
    setProfile(DEFAULT_GUEST_PROFILE);
    navigateView('landing');
    showToast('Anda telah keluar dari akun.');
  }

  if (view === 'landing') {
    return (
      <>
        <LandingPage
          darkMode={darkMode}
          onToggleDark={() => setDarkMode((v) => !v)}
          onStartLearning={() => setView('dashboard')}
          onTryCat={() => handleStartPackage(INITIAL_EXAM_PACKAGES[0].id)}
          onOpenAuth={() => setAuthModalOpen(true)}
        />
        <AuthModal
          open={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          onContinueAsGuest={() => setView('dashboard')}
          onSuccessMessage={(m) => {
            showToast(m);
            setView('dashboard');
          }}
        />
      </>
    );
  }

  return (
    <>
      <AppShell
        activeView={view}
        onNavigate={(next) => navigateView(next)}
        profile={profile}
        entitlement={entitlement}
        previewMode={previewMode}
        onExitPreviewMode={() => setPreviewMode('NONE')}
        darkMode={darkMode}
        onToggleDark={() => setDarkMode((v) => !v)}
        notifications={notifications}
        onMarkAllRead={() =>
          setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
        }
        onOpenAuth={() => setAuthModalOpen(true)}
        onSignOut={handleSignOut}
        mistakeDueCount={mistakeEntries.filter((e) => e.isDueToday).length}
      >
        {!authReady ? (
          <div className="space-y-4 animate-pulse">
            <div className="h-36 rounded-2xl bg-slate-200 dark:bg-slate-800" />
            <div className="grid grid-cols-4 gap-4">
              <div className="h-24 rounded-xl bg-slate-200 dark:bg-slate-800" />
              <div className="h-24 rounded-xl bg-slate-200 dark:bg-slate-800" />
              <div className="h-24 rounded-xl bg-slate-200 dark:bg-slate-800" />
              <div className="h-24 rounded-xl bg-slate-200 dark:bg-slate-800" />
            </div>
          </div>
        ) : (
          <Suspense
            fallback={
              <div className="space-y-4 animate-pulse" aria-busy="true">
                <div className="h-28 rounded-2xl bg-slate-200 dark:bg-slate-800" />
                <div className="h-64 rounded-2xl bg-slate-200 dark:bg-slate-800" />
              </div>
            }
          >
            {view === 'dashboard' && (
              <DashboardView
                profile={profile}
                attempts={attempts}
                results={results}
                mistakeEntries={mistakeEntries}
                packages={INITIAL_EXAM_PACKAGES}
                onboarding={onboarding}
                roadmap={roadmap}
                insights={insights}
                dailyChallenge={activeDailyState}
                todayDateKey={todayDateKey}
                onNavigate={setView}
                onStartPackage={handleStartPackage}
                onOpenPredictionPractice={() => {
                  setPracticeQuestionId(undefined);
                  setPracticePreset('prediksi_2027');
                  setView('practice');
                }}
                onOpenOnboarding={() => setOnboardingOpen(true)}
                onSkipOnboarding={() =>
                  setOnboarding((prev) => ({
                    ...prev,
                    skipped: true,
                    updatedAt: new Date().toISOString(),
                  }))
                }
              />
            )}

            {view === 'daily-challenge' && (
              <DailyChallengeView
                dateKey={todayDateKey}
                questions={questions}
                challengeQuestions={dailyChallengeQuestions}
                state={activeDailyState}
                streakDays={profile.streakDays}
                onAnswer={handleDailyAnswer}
                onClaimReward={handleClaimDailyReward}
                onOpenMistakes={() => setView('mistakes')}
              />
            )}

            {view === 'mistakes' && (
              <MistakeNotebookView
                entries={mistakeEntries}
                questions={questions}
                onRetryAttempt={(q, key) => {
                  const opt = q.options.find((o) => o.key === key);
                  const pts = q.category === 'TKP' ? (opt?.score ?? 0) : key === q.correctKey ? 5 : 0;
                  const ok = q.category === 'TKP' ? pts >= 4 : key === q.correctKey;
                  handleRecordAttempt(q, key, pts, ok);
                }}
                onToggleBookmark={handleToggleBookmark}
                onStartPractice={() => setView('practice')}
              />
            )}

            {view === 'cpns-info' && <CpnsInfoCenterView />}

            {view === 'materials' && (
              <MaterialsView
                completedModuleIds={completedModuleIds}
                onToggleComplete={(id) =>
                  setCompletedModuleIds((prev) =>
                    prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
                  )
                }
                onPracticeQuestion={(qid) => {
                  setPracticeQuestionId(qid);
                  setPracticePreset('all');
                  setView('practice');
                }}
              />
            )}

            {view === 'practice' && (
              <PracticeView
                key={`${practiceQuestionId || 'default'}-${practicePreset}`}
                questions={questions}
                bookmarkedIds={bookmarkedIds}
                attempts={attempts}
                mistakeIds={mistakeIds}
                onToggleBookmark={handleToggleBookmark}
                onRecordAttempt={handleRecordAttempt}
                onAskAiTutor={(q, key) => {
                  setAiContextQuestionId(q.id);
                  setAiContextSelectedKey(key);
                  setView('ai-tutor');
                }}
                onReportQuestion={handleReportQuestion}
                initialQuestionId={practiceQuestionId}
                initialPreset={practicePreset}
              />
            )}

            {view === 'cat' && (
              <CatSimulationView
                packages={INITIAL_EXAM_PACKAGES}
                activeConfig={scoringConfig}
                selectedPackageId={selectedPackageId}
                userId={profile.uid}
                onClearSelectedPackage={() => setSelectedPackageId(null)}
                onResultCompleted={handleExamCompleted}
                onOpenReview={(res) => {
                  setReviewResult(res);
                  setView('review');
                }}
                onNavigate={setView}
              />
            )}

            {view === 'tryouts' && (
              <TryoutsView
                packages={INITIAL_EXAM_PACKAGES}
                onStartPackage={handleStartPackage}
              />
            )}

            {view === 'question-bank' && (
              <QuestionBankView
                questions={questions}
                bookmarkedIds={bookmarkedIds}
                onToggleBookmark={handleToggleBookmark}
                onOpenPractice={(id) => {
                  setPracticeQuestionId(id);
                  setView('practice');
                }}
              />
            )}

            {view === 'review' && (
              <ReviewView
                latestResult={reviewResult || results[0] || null}
                questions={questions}
                mistakeIds={mistakeIds}
                onPracticeMistake={(id) => {
                  setPracticeQuestionId(id);
                  setView('practice');
                }}
                onAskAiTutor={(id) => {
                  setAiContextQuestionId(id);
                  setAiContextSelectedKey(undefined);
                  setView('ai-tutor');
                }}
                onStartCat={() => handleStartPackage(INITIAL_EXAM_PACKAGES[0].id)}
              />
            )}

            {view === 'ai-tutor' && (
              <AiTutorView
                questions={questions}
                contextQuestionId={aiContextQuestionId}
                contextSelectedKey={aiContextSelectedKey}
              />
            )}

            {view === 'analytics' && (
              <AnalyticsView
                attempts={attempts}
                results={results}
                mistakeIds={mistakeIds}
                insights={insights}
              />
            )}

            {view === 'history' && (
              <HistoryView
                results={results}
                onOpenReview={(r) => {
                  setReviewResult(r);
                  setView('review');
                }}
                onStartCat={() => handleStartPackage(INITIAL_EXAM_PACKAGES[0].id)}
              />
            )}

            {view === 'leaderboard' && (
              <LeaderboardView entries={leaderboardEntries} profile={profile} />
            )}

            {view === 'bookmarks' && (
              <BookmarksView
                questions={questions}
                bookmarkedIds={bookmarkedIds}
                onToggleBookmark={handleToggleBookmark}
                onOpenPractice={(id) => {
                  setPracticeQuestionId(id);
                  setView('practice');
                }}
              />
            )}

            {view === 'pricing' && (
              <PricingView
                entitlement={entitlement}
                ownerEmail={profile.email}
                onOpenAdmin={() => navigateView('admin')}
              />
            )}

            {view === 'settings' && (
              <SettingsView
                profile={profile}
                entitlement={entitlement}
                darkMode={darkMode}
                notificationPrefs={notifPrefs}
                onToggleDark={() => setDarkMode((v) => !v)}
                onSaveProfile={handleSaveProfile}
                onUpdateNotificationPrefs={(prefs) => {
                  setNotifPrefs(prefs);
                  showToast('Preferensi notifikasi disimpan.');
                }}
                onOpenOnboarding={() => setOnboardingOpen(true)}
                onResetLocalData={handleResetLocalData}
              />
            )}

            {view === 'admin' && (
              <AdminDashboardView
                questions={questions}
                results={results}
                reports={reports}
                auditLogs={auditLogs}
                scoringConfig={scoringConfig}
                categories={categories}
                actorName={profile.displayName}
                entitlement={entitlement}
                ownerEmail={profile.email}
                previewMode={previewMode}
                onChangePreviewMode={(mode) => setPreviewMode(mode)}
                onOpenStudentMode={() => navigateView('dashboard')}
                onAddQuestion={(q) => {
                  setQuestions((prev) => {
                    const next = [q, ...prev];
                    localStorage.setItem('lulusaja_bank_v2', JSON.stringify(next));
                    return next;
                  });
                  setAuditLogs((prev) => [
                    {
                      id: `log-${Date.now()}`,
                      actor: profile.displayName,
                      action: 'Tambah Soal',
                      detail: `${q.category} — ${q.subcategory} (${q.id})`,
                      createdAt: new Date().toISOString(),
                    },
                    ...prev,
                  ]);
                  showToast('Soal baru ditambahkan.');
                }}
                onUpdateQuestion={(id, patch, note) => {
                  setQuestions((prev) => {
                    const next = prev.map((q) => (q.id === id ? { ...q, ...patch } : q));
                    localStorage.setItem('lulusaja_bank_v2', JSON.stringify(next));
                    return next;
                  });
                  setAuditLogs((prev) => [
                    {
                      id: `log-${Date.now()}`,
                      actor: profile.displayName,
                      action: 'Pembaruan Soal',
                      detail: note,
                      createdAt: new Date().toISOString(),
                    },
                    ...prev,
                  ]);
                  if (patch.verificationStatus === 'Published') {
                    pushNotification({
                      title: 'Soal Baru Dipublikasikan',
                      message: `Soal ${id} kini tersedia otomatis di Bank Soal dan Latihan.`,
                      type: 'new_question',
                      targetView: 'practice',
                    });
                  }
                  showToast('Perubahan soal disimpan.');
                }}
                onBatchAddQuestions={(items, note) => {
                  setQuestions((prev) => {
                    const next = [...items, ...prev];
                    localStorage.setItem('lulusaja_bank_v2', JSON.stringify(next));
                    return next;
                  });
                  setAuditLogs((prev) => [
                    {
                      id: `log-${Date.now()}`,
                      actor: profile.displayName,
                      action: 'Tambah Massal Soal',
                      detail: note,
                      createdAt: new Date().toISOString(),
                    },
                    ...prev,
                  ]);
                  showToast(`${items.length} soal ditambahkan ke antrean.`);
                }}
                onBatchPublishVerified={() => {
                  setQuestions((prev) => {
                    const next = prev.map((q) =>
                      q.verificationStatus === 'Verified' || q.status === 'Verified'
                        ? { ...q, verificationStatus: 'Published' as const, status: 'Published' as const }
                        : q
                    );
                    localStorage.setItem('lulusaja_bank_v2', JSON.stringify(next));
                    return next;
                  });
                  setAuditLogs((prev) => [
                    {
                      id: `log-${Date.now()}`,
                      actor: profile.displayName,
                      action: 'Publikasi Massal',
                      detail: 'Semua soal berstatus Verified dipublikasikan.',
                      createdAt: new Date().toISOString(),
                    },
                    ...prev,
                  ]);
                  showToast('Soal terverifikasi berhasil dipublikasikan.');
                }}
                onUpdateScoringConfig={(cfg) => {
                  setScoringConfig(cfg);
                  setAuditLogs((prev) => [
                    {
                      id: `log-${Date.now()}`,
                      actor: profile.displayName,
                      action: 'Ubah Konfigurasi Penilaian',
                      detail: `${cfg.label} (${cfg.durationMinutes} menit)`,
                      createdAt: new Date().toISOString(),
                    },
                    ...prev,
                  ]);
                }}
                onAddSubcategory={(catId: ExamCategory, name: string) => {
                  setCategories((prev) =>
                    prev.map((c) =>
                      c.id === catId && !c.subcategories.includes(name)
                        ? { ...c, subcategories: [...c.subcategories, name] }
                        : c
                    )
                  );
                  setAuditLogs((prev) => [
                    {
                      id: `log-${Date.now()}`,
                      actor: profile.displayName,
                      action: 'Tambah Subkategori',
                      detail: `${catId}: ${name}`,
                      createdAt: new Date().toISOString(),
                    },
                    ...prev,
                  ]);
                  showToast(`Subkategori "${name}" ditambahkan.`);
                }}
                onResolveReport={async (reportId, nextStatus = 'resolved') => {
                  try {
                    const res = await authorizedFetch(`/api/admin/question-reports/${encodeURIComponent(reportId)}`, {
                      method: 'PATCH',
                      body: JSON.stringify({
                        status: nextStatus,
                        notifyStudent: true,
                      }),
                    });
                    const data = await res.json().catch(() => ({}));
                    if (!res.ok || !data.report) {
                      showToast(data.error || 'Gagal memperbarui status laporan di server.');
                      return;
                    }
                    setReports((prev) =>
                      prev.map((r) => (r.id === reportId ? (data.report as QuestionReportEntry) : r))
                    );
                    showToast(`Status laporan diperbarui ke "${nextStatus}".`);
                  } catch {
                    showToast('Koneksi bermasalah saat memperbarui laporan.');
                  }
                }}
              />
            )}
          </Suspense>
        )}
      </AppShell>

      <OnboardingModal
        open={onboardingOpen}
        initialPrefs={onboarding}
        questions={questions}
        onClose={() => setOnboardingOpen(false)}
        onSkip={() => {
          setOnboarding((prev) => ({
            ...prev,
            skipped: true,
            updatedAt: new Date().toISOString(),
          }));
          showToast('Pengaturan awal dilewati. Bisa diubah kapan saja di Pengaturan.');
        }}
        onSavePreferences={(prefs) => {
          setOnboarding(prefs);
          setProfile((prev) => ({
            ...prev,
            dailyGoalMinutes: prefs.dailyDurationMinutes,
          }));
          showToast('Rencana belajar personal disimpan.');
        }}
      />

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onContinueAsGuest={() => setAuthModalOpen(false)}
        onSuccessMessage={(m) => showToast(m)}
      />

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 rounded-xl bg-navy-900 dark:bg-blue-700 text-white px-4 py-3 text-sm font-medium shadow-lg"
        >
          {toast}
        </div>
      )}
    </>
  );
}
