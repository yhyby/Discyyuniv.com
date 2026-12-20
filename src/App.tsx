import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  Transaction,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { ArrowRight, Crosshair, Flame, History, LogOut, Swords, Timer, Trophy, Users } from 'lucide-react';
import {
  auth,
  db,
  getFriendlyFirestoreMessage,
  handleFirestoreError,
  isTransientFirestoreError,
  OperationType,
} from './firebase';
import {
  ChallengeCategory,
  ChallengeEntry,
  ChallengeItem,
  ChallengeTargetType,
  DailyLog,
  DisciplineProtocol,
  LeaderboardEntry,
  ProtocolCategory,
  SCHEMA_LIMITS,
  UserProfile,
  WorkoutDiscipline,
  WorkoutLog,
} from './types/ironline';
import {
  calculateWorkoutXp,
  DEFAULT_PROTOCOLS,
  EVENT_IMAGES,
  getDateKey,
  getDivisionForPoints,
  getFeaturedWeeklyEvents,
  getIsoWeekKey,
  getLiftoffRankProgress,
  getRatingFromXp,
  getSeasonPacers,
  getWeeklyResetCountdown,
  HERO_IMAGE,
} from './utils/season';
import { CommandPanel } from './components/CommandPanel';
import { ArenaPanel } from './components/ArenaPanel';
import { LeaderboardPanel } from './components/LeaderboardPanel';
import { HistoryPanel } from './components/HistoryPanel';
import { WorkoutModal } from './components/WorkoutModal';
import { RankBadge } from './components/RankBadge';
import { AuthGate, InstagramAuthUser } from './components/AuthGate';
import { AdminPanel } from './components/AdminPanel';
import {
  computeGoalStreak,
  DailyGoalDefinition,
  encodeGoalCheckinNote,
  encodeGoalNote,
  GOAL_STREAK_REQUIRED,
} from './utils/goals';
import {
  computeDuolingoStreak,
  encodeStreakBonusNote,
  STREAK_BONUS_XP,
} from './utils/streak';
import { getRatingGain } from './utils/season';

const ADMIN_EMAIL = 'biadayahya14@gmail.com';

type NavTab = 'command' | 'arena' | 'leaderboard' | 'history' | 'members';

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: typeof Crosshair }> = [
  { id: 'command', label: 'Command', icon: Crosshair },
  { id: 'arena', label: 'Arena', icon: Swords },
  { id: 'leaderboard', label: 'Leaderboard', icon: Trophy },
  { id: 'history', label: 'History', icon: History },
];

function computeStreakDays(logs: DailyLog[], todayKey: string): number {
  const activeDates = new Set(
    logs.filter((l) => l.completedIds.length > 0).map((l) => l.dateKey)
  );
  if (activeDates.size === 0) return 0;

  let streak = 0;
  const cursor = new Date();
  const todayDone = activeDates.has(todayKey);
  if (!todayDone) {
    cursor.setDate(cursor.getDate() - 1);
  }

  for (let i = 0; i < 365; i++) {
    const key = getDateKey(cursor);
    if (activeDates.has(key)) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('command');
  const [authReady, setAuthReady] = useState(false);
  const [igReady, setIgReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [instagramUser, setInstagramUser] = useState<InstagramAuthUser | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authError, setAuthError] = useState('');
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [pendingBirthDate, setPendingBirthDate] = useState('');
  const [pendingBodyStats, setPendingBodyStats] = useState<{
    heightCm?: number;
    weightKg?: number;
  }>({});
  const [birthdayInput, setBirthdayInput] = useState('');
  const [heightInput, setHeightInput] = useState('');
  const [weightInput, setWeightInput] = useState('');
  const [savingBirthday, setSavingBirthday] = useState(false);
  const [birthdayPromptDismissed, setBirthdayPromptDismissed] = useState(false);

  const isVerifiedFirebaseUser = Boolean(
    user && (user.emailVerified || user.phoneNumber)
  );
  const isAdmin = Boolean(
    user && user.emailVerified && user.email?.toLowerCase() === ADMIN_EMAIL
  );
  const visibleNavItems = useMemo(
    () =>
      isAdmin
        ? [...NAV_ITEMS, { id: 'members' as NavTab, label: 'Members', icon: Users }]
        : NAV_ITEMS,
    [isAdmin]
  );

  const [countdown, setCountdown] = useState(() => getWeeklyResetCountdown());
  const weekKey = useMemo(() => getIsoWeekKey(), []);
  const todayKey = useMemo(() => getDateKey(), []);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const activeDisplayName =
    profile?.displayName ||
    user?.displayName ||
    user?.phoneNumber ||
    (instagramUser ? `@${instagramUser.username}` : 'Athlete');
  const [protocols, setProtocols] = useState<DisciplineProtocol[]>([]);
  const [dailyLogs, setDailyLogs] = useState<DailyLog[]>([]);
  const [workouts, setWorkouts] = useState<WorkoutLog[]>([]);
  const [communityChallenges, setCommunityChallenges] = useState<ChallengeItem[]>([]);
  const [challengeEntries, setChallengeEntries] = useState<ChallengeEntry[]>([]);
  const [liveLeaderboard, setLiveLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [adminProfiles, setAdminProfiles] = useState<UserProfile[]>([]);
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminError, setAdminError] = useState('');
  const [adminAlerted, setAdminAlerted] = useState(false);

  const [workoutModalOpen, setWorkoutModalOpen] = useState(false);
  const [workoutPrefill, setWorkoutPrefill] = useState<{
    title?: string;
    minutes?: number;
    discipline?: WorkoutDiscipline;
    exerciseIds?: string[];
  }>({});
  const [submittingWorkout, setSubmittingWorkout] = useState(false);
  const [busyProtocolId, setBusyProtocolId] = useState<string | null>(null);
  const [busyChallengeId, setBusyChallengeId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState('');

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((curr) => (curr === msg ? '' : curr));
    }, 3500);
  }, []);

  const fetchAdminMembers = useCallback(async () => {
    if (!isAdmin) return;
    setAdminLoading(true);
    setAdminError('');
    try {
      const snap = await getDocs(query(collection(db, 'users'), limit(100)));
      setAdminProfiles(snap.docs.map((d) => d.data() as UserProfile));
    } catch (error) {
      setAdminError(
        isTransientFirestoreError(error)
          ? getFriendlyFirestoreMessage(error)
          : error instanceof Error
          ? error.message
          : 'Unable to load member records.'
      );
    } finally {
      setAdminLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (!isAdmin) {
      setAdminProfiles([]);
      setAdminError('');
      setAdminAlerted(false);
      return;
    }
    void fetchAdminMembers();
  }, [isAdmin, fetchAdminMembers]);

  const soonBirthdayCount = useMemo(() => {
    if (!isAdmin) return 0;
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return adminProfiles.filter((p) => {
      if (!p.birthDate || !/^\d{4}-\d{2}-\d{2}$/.test(p.birthDate)) return false;
      const [, m, d] = p.birthDate.split('-').map(Number);
      let next = new Date(now.getFullYear(), m - 1, d);
      if (next < today) next = new Date(now.getFullYear() + 1, m - 1, d);
      const diff = Math.round((next.getTime() - today.getTime()) / (24 * 60 * 60 * 1000));
      return diff <= 7;
    }).length;
  }, [isAdmin, adminProfiles]);

  useEffect(() => {
    if (!isAdmin || adminAlerted || adminProfiles.length === 0) return;
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const todayNames: string[] = [];
    let soonCount = 0;

    for (const p of adminProfiles) {
      if (!p.birthDate || !/^\d{4}-\d{2}-\d{2}$/.test(p.birthDate)) continue;
      const [, m, d] = p.birthDate.split('-').map(Number);
      let next = new Date(now.getFullYear(), m - 1, d);
      if (next < today) next = new Date(now.getFullYear() + 1, m - 1, d);
      const diff = Math.round((next.getTime() - today.getTime()) / (24 * 60 * 60 * 1000));
      if (diff === 0) todayNames.push(p.displayName || 'Member');
      else if (diff <= 7) soonCount += 1;
    }

    if (todayNames.length > 0) {
      showToast(`Birthday today: ${todayNames.join(', ')} — open Members tab.`);
      setAdminAlerted(true);
    } else if (soonCount > 0) {
      showToast(
        `${soonCount} upcoming member ${soonCount === 1 ? 'birthday' : 'birthdays'} this week.`
      );
      setAdminAlerted(true);
    }
  }, [isAdmin, adminAlerted, adminProfiles, showToast]);

  // Countdown tick every second
  useEffect(() => {
    const id = window.setInterval(() => {
      setCountdown(getWeeklyResetCountdown());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Firebase Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (firebaseUser && (firebaseUser.emailVerified || firebaseUser.phoneNumber)) {
        setAuthModalOpen(false);
      }
    });
    return unsubscribe;
  }, []);

  // Check existing Instagram OAuth session cookie on mount
  useEffect(() => {
    let active = true;
    async function checkIgSession() {
      try {
        const res = await fetch('/api/auth/instagram/status', {
          credentials: 'include',
        });
        if (res.ok) {
          const data = (await res.json()) as {
            connected: boolean;
            user: InstagramAuthUser | null;
          };
          if (active && data.connected && data.user) {
            setInstagramUser(data.user);
          }
        }
      } catch {
        // Ignore if backend status check is unavailable
      } finally {
        if (active) setIgReady(true);
      }
    }
    void checkIgSession();
    return () => {
      active = false;
    };
  }, []);

  // Initialize or load user profile, protocols, and leaderboard standing on verified sign-in
  useEffect(() => {
    if (!authReady || !isVerifiedFirebaseUser || !user) {
      setProfile(null);
      setProtocols([]);
      setDailyLogs([]);
      setWorkouts([]);
      setChallengeEntries([]);
      setCommunityChallenges([]);
      setLiveLeaderboard([]);
      return;
    }

    const uid = user.uid;
    let cancelled = false;

    async function ensureAthleteAccount() {
      const userRef = doc(db, 'users', uid);
      let userSnap;
      try {
        userSnap = await getDoc(userRef);
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `users/${uid}`);
      }

      if (cancelled) return;

      const cleanName = (
        user!.displayName ||
        user!.email?.split('@')[0] ||
        user!.phoneNumber ||
        'Athlete'
      )
        .trim()
        .slice(0, SCHEMA_LIMITS.displayNameMax);

      const safeAccountContact = (
        user!.email ||
        user!.phoneNumber ||
        `${uid.slice(0, 8)}@phone.discyy`
      ).slice(0, 200);

      if (!userSnap.exists()) {
        const validPendingBday =
          pendingBirthDate && /^\d{4}-\d{2}-\d{2}$/.test(pendingBirthDate)
            ? pendingBirthDate
            : '';
        const validPendingHeight =
          typeof pendingBodyStats.heightCm === 'number' &&
          pendingBodyStats.heightCm >= 50 &&
          pendingBodyStats.heightCm <= 280
            ? pendingBodyStats.heightCm
            : undefined;
        const validPendingWeight =
          typeof pendingBodyStats.weightKg === 'number' &&
          pendingBodyStats.weightKg >= 20 &&
          pendingBodyStats.weightKg <= 400
            ? pendingBodyStats.weightKg
            : undefined;
        const batch = writeBatch(db);
        batch.set(userRef, {
          uid,
          email: safeAccountContact,
          displayName: cleanName,
          dailyTargetMinutes: 45,
          ...(validPendingBday ? { birthDate: validPendingBday } : {}),
          ...(validPendingHeight !== undefined ? { heightCm: validPendingHeight } : {}),
          ...(validPendingWeight !== undefined ? { weightKg: validPendingWeight } : {}),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        batch.set(doc(db, 'leaderboard', uid), {
          userId: uid,
          displayName: cleanName,
          division: 'Initiate',
          weekKey,
          weeklyPoints: 0,
          totalPoints: 0,
          streakDays: 0,
          weeklyMinutes: 0,
          weeklySessions: 0,
          isPublic: true,
          updatedAt: serverTimestamp(),
        });

        DEFAULT_PROTOCOLS.forEach((p, index) => {
          const pid = `${uid}_default_${index + 1}`;
          batch.set(doc(db, 'protocols', pid), {
            userId: uid,
            title: p.title.slice(0, SCHEMA_LIMITS.protocolTitleMax),
            category: p.category,
            xpValue: p.xpValue,
            isActive: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        });

        try {
          await batch.commit();
          if (!cancelled) {
            const validPendingBday =
              pendingBirthDate && /^\d{4}-\d{2}-\d{2}$/.test(pendingBirthDate)
                ? pendingBirthDate
                : undefined;
            const validPendingHeight =
              typeof pendingBodyStats.heightCm === 'number' &&
              pendingBodyStats.heightCm >= 50 &&
              pendingBodyStats.heightCm <= 280
                ? pendingBodyStats.heightCm
                : undefined;
            const validPendingWeight =
              typeof pendingBodyStats.weightKg === 'number' &&
              pendingBodyStats.weightKg >= 20 &&
              pendingBodyStats.weightKg <= 400
                ? pendingBodyStats.weightKg
                : undefined;
            setProfile({
              uid,
              email: safeAccountContact,
              displayName: cleanName,
              dailyTargetMinutes: 45,
              ...(validPendingBday ? { birthDate: validPendingBday } : {}),
              ...(validPendingHeight !== undefined ? { heightCm: validPendingHeight } : {}),
              ...(validPendingWeight !== undefined ? { weightKg: validPendingWeight } : {}),
            });
            if (validPendingBday) {
              setPendingBirthDate('');
            }
            if (validPendingHeight !== undefined || validPendingWeight !== undefined) {
              setPendingBodyStats({});
            }
          }
        } catch (error) {
          if (isTransientFirestoreError(error)) {
            showToast(getFriendlyFirestoreMessage(error));
          } else {
            handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
          }
        }
      } else {
        const data = userSnap.data() as UserProfile;
        setProfile(data);

        // Ensure leaderboard entry exists and matches current weekKey
        const lbRef = doc(db, 'leaderboard', uid);
        let lbSnap;
        try {
          lbSnap = await getDoc(lbRef);
        } catch (error) {
          handleFirestoreError(error, OperationType.GET, `leaderboard/${uid}`);
        }
        if (lbSnap && !lbSnap.exists()) {
          try {
            await setDoc(lbRef, {
              userId: uid,
              displayName: data.displayName || cleanName,
              division: 'Initiate',
              weekKey,
              weeklyPoints: 0,
              totalPoints: 0,
              streakDays: 0,
              weeklyMinutes: 0,
              weeklySessions: 0,
              isPublic: true,
              updatedAt: serverTimestamp(),
            });
          } catch (error) {
            if (isTransientFirestoreError(error)) {
              showToast(getFriendlyFirestoreMessage(error));
            } else {
              handleFirestoreError(error, OperationType.CREATE, `leaderboard/${uid}`);
            }
          }
        } else if (lbSnap && lbSnap.exists()) {
          const lbData = lbSnap.data() as LeaderboardEntry;
          if (lbData.weekKey !== weekKey) {
            try {
              await updateDoc(lbRef, {
                weekKey,
                weeklyPoints: 0,
                weeklyMinutes: 0,
                weeklySessions: 0,
                division: 'Initiate',
                updatedAt: serverTimestamp(),
              });
            } catch (error) {
              if (isTransientFirestoreError(error)) {
                showToast(getFriendlyFirestoreMessage(error));
              } else {
                handleFirestoreError(error, OperationType.UPDATE, `leaderboard/${uid}`);
              }
            }
          }
        }
      }
    }

    void ensureAthleteAccount();

    return () => {
      cancelled = true;
    };
  }, [authReady, isVerifiedFirebaseUser, user, weekKey, showToast]);

  // Fetch active-week public community challenges on demand (saves a live listener & old-week reads)
  const refreshChallenges = useCallback(async () => {
    if (!authReady || !isVerifiedFirebaseUser || !user) return;
    const challengesQ = query(
      collection(db, 'challenges'),
      where('isPublic', '==', true),
      where('weekKey', '==', weekKey),
      limit(30)
    );
    try {
      const snap = await getDocs(challengesQ);
      const rows = snap.docs.map((d) => {
        const data = d.data() as Omit<ChallengeItem, 'id'>;
        return {
          id: d.id,
          ...data,
          imageUrl: EVENT_IMAGES[data.category] || EVENT_IMAGES.discipline,
        };
      });
      setCommunityChallenges(rows);
    } catch (error) {
      if (isTransientFirestoreError(error)) {
        showToast(getFriendlyFirestoreMessage(error));
      } else {
        handleFirestoreError(error, OperationType.LIST, 'challenges');
      }
    }
  }, [authReady, isVerifiedFirebaseUser, user, weekKey, showToast]);

  useEffect(() => {
    if (!authReady || !isVerifiedFirebaseUser || !user) return;
    void refreshChallenges();
  }, [authReady, isVerifiedFirebaseUser, user, refreshChallenges]);

  useEffect(() => {
    if (activeTab === 'arena' && authReady && isVerifiedFirebaseUser && user) {
      void refreshChallenges();
    }
  }, [activeTab, authReady, isVerifiedFirebaseUser, user, refreshChallenges]);

  // Live Firestore subscriptions for active personal & ranked collections
  useEffect(() => {
    if (!authReady || !isVerifiedFirebaseUser || !user) return;
    const uid = user.uid;

    const protocolsQ = query(
      collection(db, 'protocols'),
      where('userId', '==', uid),
      limit(30)
    );
    const unsubProtocols = onSnapshot(
      protocolsQ,
      (snap) => {
        const rows = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<DisciplineProtocol, 'id'>),
        }));
        setProtocols(rows);
      },
      (error) => {
        if (isTransientFirestoreError(error)) {
          showToast(getFriendlyFirestoreMessage(error));
        } else {
          handleFirestoreError(error, OperationType.LIST, 'protocols');
        }
      }
    );

    const dailyLogsQ = query(
      collection(db, 'dailyLogs'),
      where('userId', '==', uid),
      limit(30)
    );
    const unsubDailyLogs = onSnapshot(
      dailyLogsQ,
      (snap) => {
        const rows = snap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<DailyLog, 'id'>),
          }))
          .sort((a, b) => b.dateKey.localeCompare(a.dateKey));
        setDailyLogs(rows);
      },
      (error) => {
        if (isTransientFirestoreError(error)) {
          showToast(getFriendlyFirestoreMessage(error));
        } else {
          handleFirestoreError(error, OperationType.LIST, 'dailyLogs');
        }
      }
    );

    const workoutsQ = query(
      collection(db, 'workoutLogs'),
      where('userId', '==', uid),
      limit(50)
    );
    const unsubWorkouts = onSnapshot(
      workoutsQ,
      (snap) => {
        const rows = snap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<WorkoutLog, 'id'>),
          }))
          .sort((a, b) => {
            const ta = a.createdAt instanceof Timestamp ? a.createdAt.toMillis() : 0;
            const tb = b.createdAt instanceof Timestamp ? b.createdAt.toMillis() : 0;
            return tb - ta;
          });
        setWorkouts(rows);
      },
      (error) => {
        if (isTransientFirestoreError(error)) {
          showToast(getFriendlyFirestoreMessage(error));
        } else {
          handleFirestoreError(error, OperationType.LIST, 'workoutLogs');
        }
      }
    );

    const entriesQ = query(
      collection(db, 'challengeEntries'),
      where('userId', '==', uid),
      limit(30)
    );
    const unsubEntries = onSnapshot(
      entriesQ,
      (snap) => {
        const rows = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ChallengeEntry, 'id'>),
        }));
        setChallengeEntries(rows);
      },
      (error) => {
        if (isTransientFirestoreError(error)) {
          showToast(getFriendlyFirestoreMessage(error));
        } else {
          handleFirestoreError(error, OperationType.LIST, 'challengeEntries');
        }
      }
    );

    setLeaderboardLoading(true);
    const leaderboardQ = query(
      collection(db, 'leaderboard'),
      where('isPublic', '==', true),
      limit(50)
    );
    const unsubLeaderboard = onSnapshot(
      leaderboardQ,
      (snap) => {
        const rows = snap.docs.map((d) => d.data() as LeaderboardEntry);
        setLiveLeaderboard(rows);
        setLeaderboardLoading(false);
      },
      (error) => {
        setLeaderboardLoading(false);
        if (isTransientFirestoreError(error)) {
          showToast(getFriendlyFirestoreMessage(error));
        } else {
          handleFirestoreError(error, OperationType.LIST, 'leaderboard');
        }
      }
    );

    return () => {
      unsubProtocols();
      unsubDailyLogs();
      unsubWorkouts();
      unsubEntries();
      unsubLeaderboard();
    };
  }, [authReady, isVerifiedFirebaseUser, user, showToast]);

  // Derived data for current week
  const todayLog = useMemo(
    () => dailyLogs.find((l) => l.dateKey === todayKey) || null,
    [dailyLogs, todayKey]
  );
  const completedIdsToday = todayLog?.completedIds || [];
  const streakState = useMemo(
    () => computeDuolingoStreak(dailyLogs, workouts, todayKey),
    [dailyLogs, workouts, todayKey]
  );
  const streakDays = streakState.streakDays;

  const weeklyWorkouts = useMemo(
    () => workouts.filter((w) => w.weekKey === weekKey),
    [workouts, weekKey]
  );
  const weeklyMinutes = useMemo(
    () => weeklyWorkouts.reduce((sum, w) => sum + w.durationMinutes, 0),
    [weeklyWorkouts]
  );
  const weeklySessions = weeklyWorkouts.length;

  // Approximate weekly protocol completions from dailyLogs in last 7 days
  const weeklyProtocolsCount = useMemo(() => {
    const validDates = new Set<string>();
    for (let i = 0; i < 7; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      if (getIsoWeekKey(d) === weekKey) {
        validDates.add(getDateKey(d));
      }
    }
    return dailyLogs
      .filter((l) => validDates.has(l.dateKey))
      .reduce((sum, l) => sum + l.completedIds.length, 0);
  }, [dailyLogs, weekKey]);

  const selfStanding = useMemo(
    () => liveLeaderboard.find((e) => e.userId === user?.uid) || null,
    [liveLeaderboard, user?.uid]
  );

  const weeklyPoints = selfStanding?.weeklyPoints ?? 0;
  const totalPoints = selfStanding?.totalPoints ?? 0;
  const rating = useMemo(
    () => getRatingFromXp(weeklyPoints, totalPoints),
    [weeklyPoints, totalPoints]
  );
  const rankProgress = useMemo(() => getLiftoffRankProgress(rating), [rating]);

  // Merge real Firestore leaderboard entries with Season Pacers so competitive benchmarks are always visible
  const mergedLeaderboard = useMemo(() => {
    const pacers = getSeasonPacers(weekKey);
    const realIds = new Set(liveLeaderboard.map((e) => e.userId));
    const filteredPacers = pacers.filter((p) => !realIds.has(p.userId));
    return [...liveLeaderboard, ...filteredPacers].sort(
      (a, b) => b.weeklyPoints - a.weeklyPoints
    );
  }, [liveLeaderboard, weekKey]);

  const userRank = useMemo(() => {
    if (!user) return null;
    const idx = mergedLeaderboard.findIndex((e) => e.userId === user.uid);
    return idx >= 0 ? idx + 1 : null;
  }, [mergedLeaderboard, user]);

  // Featured + community challenges
  const allChallenges = useMemo(() => {
    const featured = getFeaturedWeeklyEvents(weekKey);
    return [...featured, ...communityChallenges.filter((c) => c.weekKey === weekKey)];
  }, [weekKey, communityChallenges]);

  const entriesByChallengeId = useMemo(() => {
    const map: Record<string, ChallengeEntry> = {};
    for (const entry of challengeEntries) {
      map[entry.challengeId] = entry;
    }
    return map;
  }, [challengeEntries]);

  // Guest preview protocols when signed out
  const displayProtocols: DisciplineProtocol[] = useMemo(() => {
    if (user) return protocols;
    return DEFAULT_PROTOCOLS.map((p, idx) => ({
      id: `preview_${idx}`,
      userId: 'preview',
      title: p.title,
      category: p.category,
      xpValue: p.xpValue,
      isActive: true,
    }));
  }, [user, protocols]);

  const handleSignIn = async () => {
    setAuthError('');
    setAuthModalOpen(true);
  };

  const handleSignOut = async () => {
    setAuthError('');
    if (user) {
      await signOut(auth);
    }
    if (instagramUser) {
      try {
        await fetch('/api/auth/instagram/logout', {
          method: 'POST',
          credentials: 'include',
        });
      } catch {
        // ignore network error on logout
      }
      setInstagramUser(null);
    }
    setActiveTab('command');
    setAuthModalOpen(false);
  };

  const handleEmailVerified = async () => {
    await auth.currentUser?.reload();
    if (auth.currentUser) {
      setUser(auth.currentUser);
      setProfile(null);
    }
  };

  // Atomic leaderboard updater used inside Firestore transactions so ledger & standings never drift
  const applyLeaderboardInTransaction = (
    tx: Transaction,
    lbRef: ReturnType<typeof doc>,
    current: LeaderboardEntry | null,
    uid: string,
    xpDelta: number,
    minutesDelta = 0,
    sessionsDelta = 0,
    overrideStreak?: number
  ) => {
    const baseWeekly = current && current.weekKey === weekKey ? current.weeklyPoints : 0;
    const baseTotal = current ? current.totalPoints : 0;
    const baseMins = current && current.weekKey === weekKey ? current.weeklyMinutes : 0;
    const baseSessions = current && current.weekKey === weekKey ? current.weeklySessions : 0;

    const nextWeekly = Math.max(0, Math.min(100000, baseWeekly + xpDelta));
    const nextTotal = Math.max(0, Math.min(10000000, baseTotal + xpDelta));
    const nextMins = Math.max(0, Math.min(10080, baseMins + minutesDelta));
    const nextSessions = Math.max(0, Math.min(200, baseSessions + sessionsDelta));
    const nextDivision = getDivisionForPoints(nextWeekly);
    const displayName = (
      profile?.displayName ||
      user?.displayName ||
      user?.email?.split('@')[0] ||
      'Athlete'
    ).slice(0, SCHEMA_LIMITS.displayNameMax);

    if (!current) {
      tx.set(lbRef, {
        userId: uid,
        displayName,
        division: nextDivision,
        weekKey,
        weeklyPoints: Math.min(1000, nextWeekly),
        totalPoints: Math.min(1000, nextTotal),
        streakDays: overrideStreak ?? streakDays,
        weeklyMinutes: Math.min(720, nextMins),
        weeklySessions: Math.min(10, nextSessions),
        isPublic: true,
        updatedAt: serverTimestamp(),
      });
    } else {
      tx.update(lbRef, {
        displayName,
        division: nextDivision,
        weekKey,
        weeklyPoints: nextWeekly,
        totalPoints: nextTotal,
        streakDays: overrideStreak ?? streakDays,
        weeklyMinutes: nextMins,
        weeklySessions: nextSessions,
        isPublic: true,
        updatedAt: serverTimestamp(),
      });
    }
  };

  const handleWriteError = (
    error: unknown,
    operationType: OperationType,
    path: string
  ) => {
    if (isTransientFirestoreError(error)) {
      showToast(getFriendlyFirestoreMessage(error));
      return;
    }
    handleFirestoreError(error, operationType, path);
  };

  const handleToggleProtocol = async (protocol: DisciplineProtocol) => {
    if (!user) return;
    setBusyProtocolId(protocol.id);
    const uid = user.uid;
    const logId = `${uid}_${todayKey}`;
    const logRef = doc(db, 'dailyLogs', logId);
    const lbRef = doc(db, 'leaderboard', uid);
    const activeProtocols = protocols.filter((p) => p.isActive);

    try {
      let becamePerfect = false;
      await runTransaction(db, async (tx) => {
        const [logSnap, lbSnap] = await Promise.all([tx.get(logRef), tx.get(lbRef)]);
        const existingLog = logSnap.exists() ? (logSnap.data() as Omit<DailyLog, 'id'>) : null;
        const currentCompleted = existingLog?.completedIds ?? [];
        const currentlyChecked = currentCompleted.includes(protocol.id);

        const nextCompleted = currentlyChecked
          ? currentCompleted.filter((id) => id !== protocol.id)
          : Array.from(new Set([...currentCompleted, protocol.id])).slice(
              0,
              SCHEMA_LIMITS.maxCompletedPerDay
            );

        const baseXp = activeProtocols
          .filter((p) => nextCompleted.includes(p.id))
          .reduce((sum, p) => sum + p.xpValue, 0);
        const isPerfect =
          activeProtocols.length > 0 &&
          activeProtocols.every((p) => nextCompleted.includes(p.id));
        const nextEarnedXp = Math.min(2500, baseXp + (isPerfect ? 50 : 0));
        const prevEarnedXp = existingLog?.earnedXp ?? 0;
        const xpDelta = nextEarnedXp - prevEarnedXp;
        becamePerfect = isPerfect && !existingLog?.perfectDay;

        if (!existingLog) {
          tx.set(logRef, {
            userId: uid,
            dateKey: todayKey,
            completedIds: nextCompleted,
            earnedXp: nextEarnedXp,
            perfectDay: isPerfect,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          tx.update(logRef, {
            completedIds: nextCompleted,
            earnedXp: nextEarnedXp,
            perfectDay: isPerfect,
            updatedAt: serverTimestamp(),
          });
        }

        const nextStreak = computeStreakDays(
          [
            ...dailyLogs.filter((l) => l.dateKey !== todayKey),
            {
              id: logId,
              userId: uid,
              dateKey: todayKey,
              completedIds: nextCompleted,
              earnedXp: nextEarnedXp,
              perfectDay: isPerfect,
            },
          ],
          todayKey
        );

        const currentLb = lbSnap.exists() ? (lbSnap.data() as LeaderboardEntry) : null;
        applyLeaderboardInTransaction(tx, lbRef, currentLb, uid, xpDelta, 0, 0, nextStreak);
      });

      if (becamePerfect) {
        showToast('Perfect Day locked in (+50 XP bonus).');
      }
    } catch (error) {
      handleWriteError(error, OperationType.WRITE, `dailyLogs/${logId}`);
    } finally {
      setBusyProtocolId(null);
    }
  };

  const handleAddProtocol = async (payload: {
    title: string;
    category: ProtocolCategory;
    xpValue: number;
  }) => {
    if (!user) return;
    const pid = `${user.uid}_p_${Date.now()}`;
    try {
      await setDoc(doc(db, 'protocols', pid), {
        userId: user.uid,
        title: payload.title.slice(0, SCHEMA_LIMITS.protocolTitleMax),
        category: payload.category,
        xpValue: payload.xpValue,
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast('Daily protocol rule added.');
    } catch (error) {
      handleWriteError(error, OperationType.CREATE, `protocols/${pid}`);
    }
  };

  const handleDeleteProtocol = async (protocolId: string) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'protocols', protocolId));
    } catch (error) {
      handleWriteError(error, OperationType.DELETE, `protocols/${protocolId}`);
    }
  };

  const handleLogWorkout = async (payload: {
    title: string;
    discipline: WorkoutDiscipline;
    durationMinutes: number;
    rpe: number;
    notes: string;
  }) => {
    if (!user) return;
    setSubmittingWorkout(true);
    const uid = user.uid;
    const wid = `${uid}_w_${Date.now()}`;
    const xpEarned = calculateWorkoutXp(
      payload.durationMinutes,
      payload.rpe,
      payload.discipline
    );
    const workoutRef = doc(db, 'workoutLogs', wid);
    const lbRef = doc(db, 'leaderboard', uid);

    try {
      await runTransaction(db, async (tx) => {
        const lbSnap = await tx.get(lbRef);
        const currentLb = lbSnap.exists() ? (lbSnap.data() as LeaderboardEntry) : null;

        tx.set(workoutRef, {
          userId: uid,
          title: payload.title.slice(0, SCHEMA_LIMITS.workoutTitleMax),
          discipline: payload.discipline,
          durationMinutes: payload.durationMinutes,
          rpe: payload.rpe,
          xpEarned,
          notes: payload.notes.slice(0, SCHEMA_LIMITS.workoutNotesMax),
          weekKey,
          createdAt: serverTimestamp(),
        });
        applyLeaderboardInTransaction(
          tx,
          lbRef,
          currentLb,
          uid,
          xpEarned,
          payload.durationMinutes,
          1
        );
      });

      setWorkoutModalOpen(false);
      setWorkoutPrefill({});
      showToast(`Session logged (+${xpEarned} XP added to weekly standing).`);
    } catch (error) {
      handleWriteError(error, OperationType.CREATE, `workoutLogs/${wid}`);
    } finally {
      setSubmittingWorkout(false);
    }
  };

  const handleCompleteGoal = async (goal: DailyGoalDefinition) => {
    if (!user) return;
    const goalStreak = computeGoalStreak(workouts, todayKey);
    if (goalStreak.checkedInToday) return;

    const uid = user.uid;
    const nextDayNum = (goalStreak.streakDays % GOAL_STREAK_REQUIRED) + 1;
    const isPayoutDay = nextDayNum === GOAL_STREAK_REQUIRED;
    const wid = `${uid}_goal_${todayKey.replace(/-/g, '')}`;
    const workoutRef = doc(db, 'workoutLogs', wid);
    const rpeVal =
      goal.level === 'Titan' ? 10 : goal.level === 'Elite' ? 9 : goal.level === 'Hero' ? 8 : 7;
    const clampedMinutes = Math.max(5, Math.min(360, goal.estimatedMinutes));

    try {
      if (isPayoutDay) {
        const lbRef = doc(db, 'leaderboard', uid);
        const note = encodeGoalNote(todayKey, goal);
        const ratingGain = getRatingGain(weeklyPoints, totalPoints, goal.xpReward);
        const clampedXp = Math.max(1, Math.min(1000, goal.xpReward));

        const committed = await runTransaction(db, async (tx) => {
          const [wSnap, lbSnap] = await Promise.all([tx.get(workoutRef), tx.get(lbRef)]);
          if (wSnap.exists()) return false;
          const currentLb = lbSnap.exists() ? (lbSnap.data() as LeaderboardEntry) : null;

          tx.set(workoutRef, {
            userId: uid,
            title: `7-Day Streak: ${goal.name}`.slice(0, SCHEMA_LIMITS.workoutTitleMax),
            discipline: goal.discipline,
            durationMinutes: clampedMinutes,
            rpe: rpeVal,
            xpEarned: clampedXp,
            notes: note,
            weekKey,
            createdAt: serverTimestamp(),
          });
          applyLeaderboardInTransaction(tx, lbRef, currentLb, uid, clampedXp, clampedMinutes, 1);
          return true;
        });

        if (committed) {
          showToast(
            `7-Day Streak complete! +${goal.xpReward} XP (+${ratingGain} ranked rating).`
          );
        }
      } else {
        const note = encodeGoalCheckinNote(todayKey, goal, nextDayNum);
        await setDoc(workoutRef, {
          userId: uid,
          title: `Goal Day ${nextDayNum}/${GOAL_STREAK_REQUIRED}: ${goal.name}`.slice(
            0,
            SCHEMA_LIMITS.workoutTitleMax
          ),
          discipline: goal.discipline,
          durationMinutes: clampedMinutes,
          rpe: rpeVal,
          xpEarned: 0,
          notes: note,
          weekKey,
          createdAt: serverTimestamp(),
        });
        showToast(
          `Day ${nextDayNum}/${GOAL_STREAK_REQUIRED} checked in! ${GOAL_STREAK_REQUIRED - nextDayNum} days left for +${goal.xpReward} XP.`
        );
      }
    } catch (error) {
      handleWriteError(error, OperationType.CREATE, `workoutLogs/${wid}`);
    }
  };

  const handleDeleteWorkout = async (workout: WorkoutLog) => {
    if (!user) return;
    const uid = user.uid;
    const workoutRef = doc(db, 'workoutLogs', workout.id);
    const lbRef = doc(db, 'leaderboard', uid);

    try {
      const deletedKind = await runTransaction(db, async (tx) => {
        const wSnap = await tx.get(workoutRef);
        if (!wSnap.exists()) return 'missing' as const;
        const stored = wSnap.data() as Omit<WorkoutLog, 'id'>;
        const isGoalCheckin = Boolean(stored.notes?.startsWith('[GOALCHECK:'));

        if (stored.weekKey === weekKey && !isGoalCheckin && stored.xpEarned > 0) {
          const lbSnap = await tx.get(lbRef);
          const currentLb = lbSnap.exists() ? (lbSnap.data() as LeaderboardEntry) : null;
          tx.delete(workoutRef);
          if (currentLb) {
            applyLeaderboardInTransaction(
              tx,
              lbRef,
              currentLb,
              uid,
              -stored.xpEarned,
              -stored.durationMinutes,
              -1
            );
          }
          return 'ledger' as const;
        }

        tx.delete(workoutRef);
        return isGoalCheckin ? ('checkin' as const) : ('ledger' as const);
      });

      if (deletedKind !== 'missing') {
        showToast(
          deletedKind === 'checkin' ? 'Goal check-in removed.' : 'Session removed from ledger.'
        );
      }
    } catch (error) {
      handleWriteError(error, OperationType.DELETE, `workoutLogs/${workout.id}`);
    }
  };

  const handleClaimStreakBonus = async (milestoneDay: number) => {
    if (!user) return;
    if (streakState.claimableMilestone !== milestoneDay) return;
    const uid = user.uid;
    const wid = `${uid}_streak7_${milestoneDay}`;
    const workoutRef = doc(db, 'workoutLogs', wid);
    const lbRef = doc(db, 'leaderboard', uid);
    const note = encodeStreakBonusNote(todayKey, milestoneDay);
    const ratingGain = getRatingGain(weeklyPoints, totalPoints, STREAK_BONUS_XP);

    try {
      const claimed = await runTransaction(db, async (tx) => {
        const [wSnap, lbSnap] = await Promise.all([tx.get(workoutRef), tx.get(lbRef)]);
        if (wSnap.exists()) return false;
        const currentLb = lbSnap.exists() ? (lbSnap.data() as LeaderboardEntry) : null;

        tx.set(workoutRef, {
          userId: uid,
          title: `${milestoneDay}-Day Streak Bonus`.slice(0, SCHEMA_LIMITS.workoutTitleMax),
          discipline: 'conditioning',
          durationMinutes: 5,
          rpe: 8,
          xpEarned: STREAK_BONUS_XP,
          notes: note,
          weekKey,
          createdAt: serverTimestamp(),
        });
        applyLeaderboardInTransaction(
          tx,
          lbRef,
          currentLb,
          uid,
          STREAK_BONUS_XP,
          0,
          0,
          streakState.streakDays
        );
        return true;
      });

      if (claimed) {
        showToast(
          `${milestoneDay}-day streak bonus claimed! +${STREAK_BONUS_XP} XP (+${ratingGain} rating).`
        );
      }
    } catch (error) {
      handleWriteError(error, OperationType.CREATE, `workoutLogs/${wid}`);
    }
  };

  const handleJoinChallenge = async (challenge: ChallengeItem) => {
    if (!user) return;
    setBusyChallengeId(challenge.id);
    const eid = `${user.uid}_${challenge.id}`;
    try {
      await setDoc(doc(db, 'challengeEntries', eid), {
        userId: user.uid,
        challengeId: challenge.id,
        weekKey: challenge.weekKey,
        progressValue: 0,
        status: 'active',
        joinedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast(`Joined ${challenge.title}.`);
    } catch (error) {
      handleWriteError(error, OperationType.CREATE, `challengeEntries/${eid}`);
    } finally {
      setBusyChallengeId(null);
    }
  };

  const handleClaimChallenge = async (
    challenge: ChallengeItem,
    currentProgress: number
  ) => {
    if (!user) return;
    setBusyChallengeId(challenge.id);
    const uid = user.uid;
    const eid = `${uid}_${challenge.id}`;
    const entryRef = doc(db, 'challengeEntries', eid);
    const lbRef = doc(db, 'leaderboard', uid);

    try {
      const claimed = await runTransaction(db, async (tx) => {
        const [entrySnap, lbSnap] = await Promise.all([tx.get(entryRef), tx.get(lbRef)]);
        if (!entrySnap.exists()) return false;
        const existingEntry = entrySnap.data() as Omit<ChallengeEntry, 'id'>;
        if (existingEntry.status === 'claimed') return false;
        const currentLb = lbSnap.exists() ? (lbSnap.data() as LeaderboardEntry) : null;

        tx.update(entryRef, {
          progressValue: currentProgress,
          status: 'claimed',
          updatedAt: serverTimestamp(),
        });
        applyLeaderboardInTransaction(tx, lbRef, currentLb, uid, challenge.rewardXp);
        return true;
      });

      if (claimed) {
        showToast(`Claimed +${challenge.rewardXp} XP from ${challenge.title}!`);
      }
    } catch (error) {
      handleWriteError(error, OperationType.UPDATE, `challengeEntries/${eid}`);
    } finally {
      setBusyChallengeId(null);
    }
  };

  const handleCreateChallenge = async (payload: {
    title: string;
    description: string;
    category: ChallengeCategory;
    targetType: ChallengeTargetType;
    targetValue: number;
    rewardXp: number;
  }) => {
    if (!user) return;
    const cid = `evt_${user.uid.slice(0, 8)}_${Date.now()}`;
    try {
      await setDoc(doc(db, 'challenges', cid), {
        creatorId: user.uid,
        title: payload.title.slice(0, SCHEMA_LIMITS.challengeTitleMax),
        description: payload.description.slice(0, SCHEMA_LIMITS.challengeDescMax),
        category: payload.category,
        targetType: payload.targetType,
        targetValue: payload.targetValue,
        rewardXp: payload.rewardXp,
        weekKey,
        isPublic: true,
        createdAt: serverTimestamp(),
      });
      await refreshChallenges();
      showToast(`Published "${payload.title}" to Season Arena.`);
    } catch (error) {
      handleWriteError(error, OperationType.CREATE, `challenges/${cid}`);
    }
  };

  const handleTimerComplete = useCallback(
    (minutes: number, label: string) => {
      if (!user) {
        showToast(`${label} finished. Sign in to log your ${minutes}m block.`);
        return;
      }
      setWorkoutPrefill({ title: label, minutes });
      setWorkoutModalOpen(true);
    },
    [user, showToast]
  );

  if (!authReady || !igReady) {
    return (
      <div className="min-h-screen bg-[#07080D] text-white flex flex-col items-center justify-center gap-3">
        <span className="font-display text-3xl font-bold tracking-tight">disc.yy</span>
        <span className="text-xs text-[#9AA4B8]">Checking session…</span>
      </div>
    );
  }

  const handleSaveProfileDetails = async () => {
    if (!user || !isVerifiedFirebaseUser || !profile) return;
    const todayIso = new Date().toISOString().slice(0, 10);
    const updates: Record<string, unknown> = {};
    const localPatch: Partial<UserProfile> = {};

    if (!profile.birthDate && birthdayInput) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(birthdayInput) || birthdayInput < '1900-01-01' || birthdayInput > todayIso) {
        showToast('Please select a valid date of birth.');
        return;
      }
      updates.birthDate = birthdayInput;
      localPatch.birthDate = birthdayInput;
    }

    if (profile.heightCm === undefined && heightInput.trim()) {
      const h = Number(heightInput);
      if (!Number.isFinite(h) || h < 50 || h > 280) {
        showToast('Height must be between 50 and 280 cm.');
        return;
      }
      updates.heightCm = Math.round(h);
      localPatch.heightCm = Math.round(h);
    }

    if (profile.weightKg === undefined && weightInput.trim()) {
      const w = Number(weightInput);
      if (!Number.isFinite(w) || w < 20 || w > 400) {
        showToast('Weight must be between 20 and 400 kg.');
        return;
      }
      const roundedW = Math.round(w * 10) / 10;
      updates.weightKg = roundedW;
      localPatch.weightKg = roundedW;
    }

    if (Object.keys(updates).length === 0) {
      showToast('Enter at least one detail to save.');
      return;
    }

    setSavingBirthday(true);
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        ...updates,
        updatedAt: serverTimestamp(),
      });
      setProfile((prev) => (prev ? { ...prev, ...localPatch } : prev));
      if (localPatch.birthDate) setBirthdayInput('');
      if (localPatch.heightCm !== undefined) setHeightInput('');
      if (localPatch.weightKg !== undefined) setWeightInput('');
      showToast('Profile details saved.');
    } catch (error) {
      handleWriteError(error, OperationType.UPDATE, `users/${user.uid}`);
    } finally {
      setSavingBirthday(false);
    }
  };

  // Mandatory sign-in gate: block the entire app until signed in via Google, Instagram, Phone, or verified Email/Password
  if ((!user && !instagramUser) || authModalOpen) {
    return (
      <AuthGate
        onInstagramConnected={(igProfile) => {
          setInstagramUser(igProfile);
          setAuthModalOpen(false);
          showToast(`Signed in as @${igProfile.username}.`);
        }}
        onEmailVerified={handleEmailVerified}
        onSignOut={handleSignOut}
        onPendingBirthDate={setPendingBirthDate}
        onPendingBodyStats={setPendingBodyStats}
        onBack={instagramUser && authModalOpen ? () => setAuthModalOpen(false) : undefined}
      />
    );
  }

  // Require email verification for Email/Password Firebase accounts before accessing Firestore
  if (user && !isVerifiedFirebaseUser) {
    return (
      <AuthGate
        unverifiedUser={user}
        onInstagramConnected={(igProfile) => {
          setInstagramUser(igProfile);
          setAuthModalOpen(false);
        }}
        onEmailVerified={handleEmailVerified}
        onSignOut={handleSignOut}
        onPendingBirthDate={setPendingBirthDate}
        onPendingBodyStats={setPendingBodyStats}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#07080D] text-[#F4F6FB] flex flex-col pb-20 md:pb-0">
      {/* Top Bar Contract: strictly 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 bg-[#07080D]/90 backdrop-blur-md border-b border-white/[0.08]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('command');
            }}
            className="font-display text-2xl font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            disc.yy
          </a>

          {/* Zone 2: Single-line Nav Links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
            {visibleNavItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 inline-flex items-center gap-1.5 ${
                  activeTab === item.id
                    ? 'text-white border-[#5B7CFF]'
                    : 'text-[#9AA4B8] border-transparent hover:text-white'
                }`}
              >
                <span>{item.label}</span>
                {item.id === 'members' && soonBirthdayCount > 0 && (
                  <span className="w-2 h-2 rounded-full bg-[#5B7CFF]" aria-label={`${soonBirthdayCount} upcoming birthday`} />
                )}
              </button>
            ))}
          </nav>

          {/* Zone 3: 1 Primary CTA */}
          <div className="flex items-center shrink-0">
            {user ? (
              <button
                type="button"
                onClick={() => {
                  setWorkoutPrefill({});
                  setWorkoutModalOpen(true);
                }}
                className="h-10 px-4 bg-[#5B7CFF] hover:bg-[#4969F5] text-white text-sm font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                Log Session
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleSignIn()}
                className="h-10 px-4 bg-[#5B7CFF] hover:bg-[#4969F5] text-white text-sm font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                Enter Arena
              </button>
            )}
          </div>
        </div>
      </header>

      <main id="top" className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 space-y-8">
        {!isVerifiedFirebaseUser && instagramUser && (
          <div className="bg-[#5B7CFF]/10 border border-[#5B7CFF]/30 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs sm:text-sm text-[#D6E0FF]">
              Signed in via Instagram as <span className="font-semibold text-white">@{instagramUser.username}</span>. Link Google, Phone, or Email to save workouts and ranked progress to the live leaderboard.
            </p>
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="h-9 px-3.5 bg-[#5B7CFF] hover:bg-[#4969F5] text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
            >
              Add Cloud Sync
            </button>
          </div>
        )}
        {isVerifiedFirebaseUser &&
          profile &&
          (!profile.birthDate || profile.heightCm === undefined || profile.weightKg === undefined) &&
          !birthdayPromptDismissed && (
            <div className="bg-[#10121C] border border-white/[0.1] rounded-xl px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="text-xs sm:text-sm text-[#C7D0E0]">
                Complete your athlete profile:{' '}
                <span className="text-white font-semibold">
                  {[
                    !profile.birthDate ? 'birthday' : '',
                    profile.heightCm === undefined ? 'height (cm)' : '',
                    profile.weightKg === undefined ? 'weight (kg)' : '',
                  ]
                    .filter(Boolean)
                    .join(', ')}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {!profile.birthDate && (
                  <input
                    type="date"
                    aria-label="Date of birth"
                    min="1900-01-01"
                    max={new Date().toISOString().slice(0, 10)}
                    value={birthdayInput}
                    onChange={(e) => setBirthdayInput(e.target.value)}
                    className="h-9 px-3 rounded-lg bg-[#07080D] border border-white/15 text-xs text-white [color-scheme:dark] focus:border-[#5B7CFF] focus:outline-none"
                  />
                )}
                {profile.heightCm === undefined && (
                  <input
                    type="number"
                    inputMode="decimal"
                    aria-label="Height in centimeters"
                    min={50}
                    max={280}
                    step="1"
                    value={heightInput}
                    onChange={(e) => setHeightInput(e.target.value)}
                    placeholder="Height (cm)"
                    className="w-28 h-9 px-3 rounded-lg bg-[#07080D] border border-white/15 text-xs text-white placeholder:text-[#6F7B91] font-mono tabular-nums focus:border-[#5B7CFF] focus:outline-none"
                  />
                )}
                {profile.weightKg === undefined && (
                  <input
                    type="number"
                    inputMode="decimal"
                    aria-label="Weight in kilograms"
                    min={20}
                    max={400}
                    step="0.1"
                    value={weightInput}
                    onChange={(e) => setWeightInput(e.target.value)}
                    placeholder="Weight (kg)"
                    className="w-28 h-9 px-3 rounded-lg bg-[#07080D] border border-white/15 text-xs text-white placeholder:text-[#6F7B91] font-mono tabular-nums focus:border-[#5B7CFF] focus:outline-none"
                  />
                )}
                <button
                  type="button"
                  disabled={
                    savingBirthday ||
                    (!birthdayInput && !heightInput.trim() && !weightInput.trim())
                  }
                  onClick={() => void handleSaveProfileDetails()}
                  className="h-9 px-3.5 bg-[#5B7CFF] hover:bg-[#4969F5] disabled:opacity-50 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
                >
                  {savingBirthday ? 'Saving…' : 'Save'}
                </button>
                <button
                  type="button"
                  onClick={() => setBirthdayPromptDismissed(true)}
                  className="h-9 px-2.5 text-xs text-[#9AA4B8] hover:text-white transition-colors whitespace-nowrap"
                >
                  Skip
                </button>
              </div>
            </div>
          )}
        {authError && (
          <div className="bg-rose-500/10 border border-rose-500/30 rounded-xl px-4 py-3 text-sm text-rose-300">
            {authError}
          </div>
        )}

        {/* Hero Season Banner (single-canvas with uploaded portrait right-aligned on pure black) */}
        <section className="relative rounded-2xl overflow-hidden border border-white/10 bg-black min-h-[380px] sm:min-h-[420px] flex items-center shadow-[0_32px_64px_-16px_rgba(0,0,0,0.85)]">
          {!heroImgFailed && (
            <img
              src={HERO_IMAGE}
              alt="Stay Hard — disc.yy David Goggins portrait"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="absolute inset-y-0 right-0 h-full w-auto max-w-full object-contain object-right opacity-85"
            />
          )}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_20%,rgba(91,124,255,0.16),transparent_48%)]" />
          <div className="absolute inset-0 bg-gradient-to-r from-black via-black/75 lg:via-black/40 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/25" />

          <div className="relative z-10 w-full p-6 sm:p-10 lg:p-12 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="max-w-2xl space-y-4">
              <div className="text-xs sm:text-sm text-[#C7D0E0] flex flex-wrap items-center gap-2">
                <span>Season {weekKey}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5 text-white">
                  <Timer className="w-3.5 h-3.5 text-[#7C9BFF]" />
                  <span className="font-mono tabular-nums">{countdown}</span> until weekly reset
                </span>
              </div>

              <h1 className="font-display text-4xl sm:text-6xl font-bold text-white tracking-tight leading-[1.02]">
                Forged by Daily Discipline. Ranked Every Sunday.
              </h1>

              <p className="text-sm sm:text-base text-[#C7D0E0] max-w-xl leading-relaxed">
                Complete daily quests, log ranked training blocks, and climb from Beginner to Alien on the live weekly ladder.
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                {user ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setWorkoutPrefill({});
                        setWorkoutModalOpen(true);
                      }}
                      className="h-11 px-5 bg-[#5B7CFF] hover:bg-[#4969F5] text-white text-sm font-semibold rounded-xl inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                    >
                      <Flame className="w-4 h-4" />
                      <span>Log Training Session</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('arena')}
                      className="h-11 px-4 bg-[#10121C]/85 hover:bg-[#161927] border border-white/15 text-white text-sm font-medium rounded-xl inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <span>View Ranked Events</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => void handleSignIn()}
                      className="h-11 px-5 bg-[#5B7CFF] hover:bg-[#4969F5] text-white text-sm font-semibold rounded-xl inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                    >
                      <span>Enter Weekly Season</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('leaderboard')}
                      className="h-11 px-4 bg-[#10121C]/85 hover:bg-[#161927] border border-white/15 text-white text-sm font-medium rounded-xl transition-colors whitespace-nowrap"
                    >
                      Inspect Standings
                    </button>
                  </>
                )}
              </div>
            </div>

            {(user || instagramUser) && (
              <div className="bg-[#07080D]/85 backdrop-blur-md border border-white/15 rounded-2xl p-4 flex items-center gap-4 self-start lg:self-end shrink-0 min-w-[270px]">
                <RankBadge
                  tier={rankProgress.current.name}
                  division={rankProgress.division}
                  size="lg"
                />

                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-xs font-semibold ${rankProgress.current.textClass}`}>
                      {rankProgress.currentLabel}
                    </span>
                    <span className="font-mono text-xs text-white tabular-nums">
                      {rating} / 1000
                    </span>
                  </div>
                  <span className="text-sm font-semibold text-white truncate block max-w-[160px]">
                    {activeDisplayName}
                  </span>
                  <div className="w-full h-1.5 bg-[#161927] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${rankProgress.progressPct}%`,
                        backgroundColor: rankProgress.current.color,
                      }}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  aria-label="Sign Out"
                  className="h-9 w-9 rounded-xl border border-white/10 hover:border-white/25 text-[#9AA4B8] hover:text-white inline-flex items-center justify-center transition-colors shrink-0"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Full-Width 4-Column KPI Strip */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#10121C] border border-white/[0.08] rounded-2xl p-4 sm:p-5 space-y-1">
            <span className="text-xs text-[#9AA4B8] block">Global Rank</span>
            <span className="font-mono text-2xl font-bold text-white tabular-nums block">
              {userRank ? `#${userRank}` : 'Unranked'}
            </span>
            <span className={`text-xs font-medium ${rankProgress.current.textClass}`}>
              {rankProgress.currentLabel}
            </span>
          </div>

          <div className="bg-[#10121C] border border-white/[0.08] rounded-2xl p-4 sm:p-5 space-y-1">
            <span className="text-xs text-[#9AA4B8] block">Composite Rating</span>
            <span className="font-mono text-2xl font-bold text-white tabular-nums block">
              {rating} <span className="text-sm font-normal text-[#9AA4B8]">/ 1000</span>
            </span>
            <span className="text-xs text-[#9AA4B8] font-mono tabular-nums">
              {rankProgress.nextLabel
                ? `${rankProgress.pointsNeeded} pts to ${rankProgress.nextLabel}`
                : 'Peak Alien III'}
            </span>
          </div>

          <div className="bg-[#10121C] border border-white/[0.08] rounded-2xl p-4 sm:p-5 space-y-1">
            <span className="text-xs text-[#9AA4B8] block">Discipline Streak</span>
            <span className="font-mono text-2xl font-bold text-white tabular-nums block">
              {streakDays} days
            </span>
            <span className="text-xs text-[#9AA4B8] font-mono tabular-nums">
              {completedIdsToday.length}/{displayProtocols.filter((p) => p.isActive).length} quests today
            </span>
          </div>

          <div className="bg-[#10121C] border border-white/[0.08] rounded-2xl p-4 sm:p-5 space-y-1">
            <span className="text-xs text-[#9AA4B8] block">Weekly Volume</span>
            <span className="font-mono text-2xl font-bold text-white tabular-nums block">
              {weeklyMinutes} min
            </span>
            <span className="text-xs text-[#9AA4B8] font-mono tabular-nums">
              {weeklySessions} sessions logged
            </span>
          </div>
        </section>

        {/* Active Workspace View */}
        {activeTab === 'command' && (
          <CommandPanel
            protocols={displayProtocols}
            completedIds={completedIdsToday}
            workouts={workouts}
            weekKey={weekKey}
            weeklyPoints={weeklyPoints}
            totalPoints={totalPoints}
            streakDays={streakDays}
            streakState={streakState}
            isSignedIn={Boolean(user)}
            busyProtocolId={busyProtocolId}
            onSignIn={() => void handleSignIn()}
            onToggleProtocol={handleToggleProtocol}
            onAddProtocol={handleAddProtocol}
            onDeleteProtocol={handleDeleteProtocol}
            onTimerComplete={handleTimerComplete}
            onQuickLog={(title, discipline, minutes, exerciseIds) => {
              if (!user) {
                void handleSignIn();
                return;
              }
              setWorkoutPrefill({ title, discipline, minutes, exerciseIds });
              setWorkoutModalOpen(true);
            }}
            onCompleteGoal={handleCompleteGoal}
            onClaimStreakBonus={handleClaimStreakBonus}
          />
        )}

        {activeTab === 'arena' && (
          <ArenaPanel
            challenges={allChallenges}
            entriesByChallengeId={entriesByChallengeId}
            weeklyMinutes={weeklyMinutes}
            weeklySessions={weeklySessions}
            weeklyProtocolsCount={weeklyProtocolsCount}
            isSignedIn={Boolean(user)}
            busyChallengeId={busyChallengeId}
            onSignIn={() => void handleSignIn()}
            onJoinChallenge={handleJoinChallenge}
            onClaimChallenge={handleClaimChallenge}
            onCreateChallenge={handleCreateChallenge}
          />
        )}

        {activeTab === 'leaderboard' && (
          <LeaderboardPanel
            entries={mergedLeaderboard}
            currentUserId={user?.uid}
            weekKey={weekKey}
            countdown={countdown}
            loading={leaderboardLoading}
            isSignedIn={Boolean(user)}
            onSignIn={() => void handleSignIn()}
          />
        )}

        {activeTab === 'history' && (
          <HistoryPanel
            workouts={workouts}
            dailyLogs={dailyLogs}
            isSignedIn={Boolean(user)}
            onSignIn={() => void handleSignIn()}
            onOpenLogModal={() => {
              setWorkoutPrefill({});
              setWorkoutModalOpen(true);
            }}
            onDeleteWorkout={handleDeleteWorkout}
          />
        )}

        {activeTab === 'members' && isAdmin && (
          <AdminPanel
            profiles={adminProfiles}
            loading={adminLoading}
            errorMsg={adminError}
            onRefresh={fetchAdminMembers}
            leaderboardEntries={liveLeaderboard}
            weekKey={weekKey}
          />
        )}
      </main>

      <footer className="border-t border-white/[0.08] py-6 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#9AA4B8]">
          <span>disc.yy · Ranked Fitness &amp; Discipline</span>
          <span>Weekly Cycle Resets Monday 00:00 UTC</span>
        </div>
      </footer>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Primary mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#07080D]/95 backdrop-blur-md border-t border-white/[0.08]"
      >
        <div className={`grid ${isAdmin ? 'grid-cols-5' : 'grid-cols-4'} h-16`}>
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                  active ? 'text-[#7C9BFF]' : 'text-[#9AA4B8]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-5 right-5 z-50 bg-[#161927] border border-[#5B7CFF]/50 text-white text-sm px-4 py-3 rounded-xl shadow-lg"
        >
          {toastMsg}
        </div>
      )}

      <WorkoutModal
        key={`${workoutPrefill.title || ''}_${workoutPrefill.discipline || 'strength'}_${workoutPrefill.minutes || 45}_${(workoutPrefill.exerciseIds || []).join('-')}_${workoutModalOpen}`}
        open={workoutModalOpen}
        initialTitle={workoutPrefill.title}
        initialMinutes={workoutPrefill.minutes}
        initialDiscipline={workoutPrefill.discipline}
        initialExerciseIds={workoutPrefill.exerciseIds}
        weeklyPoints={weeklyPoints}
        totalPoints={totalPoints}
        submitting={submittingWorkout}
        onClose={() => {
          setWorkoutModalOpen(false);
          setWorkoutPrefill({});
        }}
        onSubmit={handleLogWorkout}
      />
    </div>
  );
}
