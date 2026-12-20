import { Timestamp } from 'firebase/firestore';
import { DailyLog, WorkoutLog } from '../types/ironline';
import { getDateKey } from './season';

export const STREAK_BONUS_XP = 100;
export const STREAK_CYCLE_DAYS = 7;

export interface StreakDayNode {
  key: string;
  label: string;
  dayNum: number;
  lit: boolean;
  isToday: boolean;
}

export interface DuolingoStreakState {
  streakDays: number;
  activeToday: boolean;
  cycleDay: number; // 0..7
  daysRemaining: number;
  nextMilestoneDay: number;
  claimableMilestone: number | null;
  claimedCount: number;
  weekStrip: StreakDayNode[];
}

function getWorkoutDateKey(w: WorkoutLog): string | null {
  if (w.notes?.startsWith('[STREAK7:')) return null; // reward claim doc itself doesn't count as an exercise day
  if (w.notes?.startsWith('[GOAL:') || w.notes?.startsWith('[GOALCHECK:')) {
    const start = w.notes.indexOf(':') + 1;
    const second = w.notes.indexOf(':', start);
    if (second > start) return w.notes.slice(start, second);
  }
  if (w.createdAt instanceof Timestamp) {
    return getDateKey(w.createdAt.toDate());
  }
  if (w.createdAt && typeof w.createdAt === 'object' && 'seconds' in w.createdAt) {
    const secs = Number((w.createdAt as { seconds: number }).seconds);
    if (Number.isFinite(secs)) return getDateKey(new Date(secs * 1000));
  }
  return null;
}

export function extractClaimedStreakMilestones(workouts: WorkoutLog[]): Set<number> {
  const claimed = new Set<number>();
  for (const w of workouts) {
    if (!w.notes?.startsWith('[STREAK7:')) continue;
    const closeIdx = w.notes.indexOf(']');
    if (closeIdx < 0) continue;
    const parts = w.notes.slice(9, closeIdx).split(':');
    const milestone = Number(parts[1]);
    if (milestone >= STREAK_CYCLE_DAYS) claimed.add(milestone);
  }
  return claimed;
}

export function encodeStreakBonusNote(dateKey: string, milestoneDay: number): string {
  return `[STREAK7:${dateKey}:${milestoneDay}] ${milestoneDay}-Day Streak Bonus (+${STREAK_BONUS_XP} XP)`.slice(
    0,
    300
  );
}

export function parseStreakBonusNote(notes: string): {
  dateKey: string;
  milestoneDay: number;
  label: string;
} | null {
  if (!notes || !notes.startsWith('[STREAK7:')) return null;
  const closeIdx = notes.indexOf(']');
  if (closeIdx < 0) return null;
  const parts = notes.slice(9, closeIdx).split(':');
  return {
    dateKey: parts[0] || '',
    milestoneDay: Number(parts[1]) || 7,
    label: notes.slice(closeIdx + 1).trim(),
  };
}

/**
 * Computes a Duolingo-style consecutive day streak across BOTH daily quest
 * completions AND logged workout/exercise sessions.
 */
export function computeDuolingoStreak(
  dailyLogs: DailyLog[],
  workouts: WorkoutLog[],
  todayKey: string
): DuolingoStreakState {
  const activeDates = new Set<string>();

  for (const log of dailyLogs) {
    if (log.completedIds.length > 0) activeDates.add(log.dateKey);
  }
  for (const w of workouts) {
    const dk = getWorkoutDateKey(w);
    if (dk) activeDates.add(dk);
  }

  const activeToday = activeDates.has(todayKey);

  // Count consecutive days ending today (or yesterday if user hasn't exercised today yet)
  let streakDays = 0;
  const cursor = new Date();
  if (!activeToday) {
    cursor.setDate(cursor.getDate() - 1);
  }
  for (let i = 0; i < 365; i++) {
    const key = getDateKey(cursor);
    if (activeDates.has(key)) {
      streakDays += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }

  // Rolling 7-day flame strip ending today
  const weekStrip: StreakDayNode[] = [];
  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date();
    d.setDate(d.getDate() - offset);
    const key = getDateKey(d);
    weekStrip.push({
      key,
      label: d.toLocaleDateString('en-US', { weekday: 'narrow' }),
      dayNum: d.getDate(),
      lit: activeDates.has(key),
      isToday: key === todayKey,
    });
  }

  const claimedMilestones = extractClaimedStreakMilestones(workouts);
  const completedCycles = Math.floor(streakDays / STREAK_CYCLE_DAYS);

  // Highest unclaimed multiple of 7 within the current streak
  let claimableMilestone: number | null = null;
  for (let c = completedCycles; c >= 1; c--) {
    const m = c * STREAK_CYCLE_DAYS;
    if (!claimedMilestones.has(m)) {
      claimableMilestone = m;
      break;
    }
  }

  const cycleDay =
    claimableMilestone !== null
      ? STREAK_CYCLE_DAYS
      : streakDays === 0
      ? 0
      : streakDays % STREAK_CYCLE_DAYS === 0
      ? STREAK_CYCLE_DAYS
      : streakDays % STREAK_CYCLE_DAYS;

  const nextMilestoneDay =
    claimableMilestone !== null
      ? claimableMilestone
      : (Math.floor(streakDays / STREAK_CYCLE_DAYS) + 1) * STREAK_CYCLE_DAYS;

  const daysRemaining =
    claimableMilestone !== null ? 0 : Math.max(0, nextMilestoneDay - streakDays);

  return {
    streakDays,
    activeToday,
    cycleDay,
    daysRemaining,
    nextMilestoneDay,
    claimableMilestone,
    claimedCount: claimedMilestones.size,
    weekStrip,
  };
}
