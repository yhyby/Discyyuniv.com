import { WorkoutDiscipline, WorkoutLog } from '../types/ironline';
import { getDateKey } from './season';

export type GoalLevel = 'Starter' | 'Contender' | 'Hero' | 'Elite' | 'Titan' | 'Custom';

export interface DailyGoalDefinition {
  id: string;
  name: string;
  level: GoalLevel;
  description: string;
  targets: {
    pushups: number;
    situps: number;
    squats: number;
    runKm: number;
  };
  /** Awarded strictly upon completing a consecutive 7-day streak. */
  xpReward: number;
  estimatedMinutes: number;
  discipline: WorkoutDiscipline;
  accentClass: string;
}

export const GOAL_STREAK_REQUIRED = 7;

/**
 * Calculates the 7-day streak XP reward for any push-up / sit-up / squat / run goal.
 * Calibrated precisely so:
 *   100 push-ups + 100 sit-ups + 100 squats + 10 km run = 100 XP (on 7-day streak).
 */
export function calculateGoalXp(targets: {
  pushups: number;
  situps: number;
  squats: number;
  runKm: number;
}): number {
  const pushScore = Math.max(0, targets.pushups) * 0.2; // 100 => 20 XP
  const sitScore = Math.max(0, targets.situps) * 0.16; // 100 => 16 XP
  const squatScore = Math.max(0, targets.squats) * 0.22; // 100 => 22 XP
  const runScore = Math.max(0, targets.runKm) * 4.2; // 10km => 42 XP
  const total = Math.round(pushScore + sitScore + squatScore + runScore);
  // 100 + 100 + 100 + 10km = 20 + 16 + 22 + 42 = 100 XP exact!
  return Math.max(10, Math.min(350, total));
}

export function getGoalLevelFromXp(xp: number): GoalLevel {
  if (xp >= 175) return 'Titan';
  if (xp >= 130) return 'Elite';
  if (xp >= 90) return 'Hero';
  if (xp >= 45) return 'Contender';
  return 'Starter';
}

export const GOAL_PRESETS: DailyGoalDefinition[] = [
  {
    id: 'starter_daily',
    name: 'Starter Iron',
    level: 'Starter',
    description: '7-day streak to lock in your daily foundation and earn +23 XP.',
    targets: { pushups: 25, situps: 25, squats: 25, runKm: 2 },
    xpReward: calculateGoalXp({ pushups: 25, situps: 25, squats: 25, runKm: 2 }), // 23 XP
    estimatedMinutes: 20,
    discipline: 'conditioning',
    accentClass: 'text-slate-300',
  },
  {
    id: 'contender_daily',
    name: 'Contender Protocol',
    level: 'Contender',
    description: 'Complete 7 days straight of 50/50/50/5 km to earn +50 XP.',
    targets: { pushups: 50, situps: 50, squats: 50, runKm: 5 },
    xpReward: calculateGoalXp({ pushups: 50, situps: 50, squats: 50, runKm: 5 }), // 50 XP
    estimatedMinutes: 35,
    discipline: 'conditioning',
    accentClass: 'text-sky-300',
  },
  {
    id: 'hero_100',
    name: '100 / 100 / 100 / 10 km',
    level: 'Hero',
    description: '7-day streak of 100 push-ups, 100 sit-ups, 100 squats, and 10 km run for +100 XP.',
    targets: { pushups: 100, situps: 100, squats: 100, runKm: 10 },
    xpReward: calculateGoalXp({ pushups: 100, situps: 100, squats: 100, runKm: 10 }), // EXACT 100 XP
    estimatedMinutes: 65,
    discipline: 'endurance',
    accentClass: 'text-amber-300',
  },
  {
    id: 'elite_150',
    name: 'Elite Overload',
    level: 'Elite',
    description: 'High-volume 7-day streak grinder for seasoned ranked athletes.',
    targets: { pushups: 150, situps: 150, squats: 150, runKm: 15 },
    xpReward: calculateGoalXp({ pushups: 150, situps: 150, squats: 150, runKm: 15 }), // 150 XP
    estimatedMinutes: 90,
    discipline: 'endurance',
    accentClass: 'text-slate-100',
  },
  {
    id: 'titan_200',
    name: 'Titan Trial',
    level: 'Titan',
    description: 'Brutal 7-day streak challenge. Earned only by the relentless.',
    targets: { pushups: 200, situps: 200, squats: 200, runKm: 20 },
    xpReward: calculateGoalXp({ pushups: 200, situps: 200, squats: 200, runKm: 20 }), // 200 XP
    estimatedMinutes: 120,
    discipline: 'endurance',
    accentClass: 'text-rose-300',
  },
];

export const GOAL_TARGETS_META: Array<{
  key: keyof DailyGoalDefinition['targets'];
  label: string;
  unit: string;
  step: number;
}> = [
  { key: 'pushups', label: 'Push-ups', unit: 'reps', step: 10 },
  { key: 'situps', label: 'Sit-ups', unit: 'reps', step: 10 },
  { key: 'squats', label: 'Squats', unit: 'reps', step: 10 },
  { key: 'runKm', label: 'Running', unit: 'km', step: 1 },
];

export function encodeGoalCheckinNote(
  dateKey: string,
  goal: DailyGoalDefinition,
  streakDay: number
): string {
  const { pushups, situps, squats, runKm } = goal.targets;
  return `[GOALCHECK:${dateKey}:${goal.id}:${streakDay}] Day ${streakDay}/${GOAL_STREAK_REQUIRED} — ${pushups}P/${situps}S/${squats}Sq/${runKm}km (XP unlocks on Day 7)`.slice(
    0,
    300
  );
}

export function encodeGoalNote(
  dateKey: string,
  goal: DailyGoalDefinition
): string {
  const { pushups, situps, squats, runKm } = goal.targets;
  return `[GOAL:${dateKey}:${goal.id}:${goal.xpReward}] 7-Day Streak Cleared! ${goal.level} — ${pushups}P, ${situps}S, ${squats}Sq, ${runKm}km (+${goal.xpReward} XP)`.slice(
    0,
    300
  );
}

function extractGoalDateKey(notes: string): string | null {
  if (!notes) return null;
  if (notes.startsWith('[GOAL:') || notes.startsWith('[GOALCHECK:')) {
    const start = notes.indexOf(':') + 1;
    const second = notes.indexOf(':', start);
    if (second > start) {
      return notes.slice(start, second);
    }
  }
  return null;
}

/**
 * Returns consecutive goal streak days (ending today if checked in, otherwise yesterday)
 * plus whether today is already checked in and whether a Day-7 payout was already claimed today.
 */
export function computeGoalStreak(
  workouts: WorkoutLog[],
  todayKey: string
): {
  streakDays: number;
  streakProgress: number; // 0..7 position toward next payout
  checkedInToday: boolean;
  rewardClaimedToday: boolean;
  rewardXpToday: number;
} {
  const completedDates = new Set<string>();
  let rewardClaimedToday = false;
  let rewardXpToday = 0;

  for (const w of workouts) {
    const dk = extractGoalDateKey(w.notes || '');
    if (dk) {
      completedDates.add(dk);
      if (dk === todayKey && w.notes.startsWith('[GOAL:')) {
        rewardClaimedToday = true;
        rewardXpToday = w.xpEarned;
      }
    }
  }

  const checkedInToday = completedDates.has(todayKey);

  // Walk backwards from today (or yesterday if today isn't checked in yet)
  let streakDays = 0;
  const cursor = new Date();
  if (!checkedInToday) {
    cursor.setDate(cursor.getDate() - 1);
  }
  for (let i = 0; i < 365; i++) {
    const key = getDateKey(cursor);
    if (completedDates.has(key)) {
      streakDays += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }

  const streakProgress =
    streakDays === 0
      ? 0
      : rewardClaimedToday
      ? GOAL_STREAK_REQUIRED
      : ((streakDays - 1) % GOAL_STREAK_REQUIRED) + 1;

  return {
    streakDays,
    streakProgress,
    checkedInToday,
    rewardClaimedToday,
    rewardXpToday,
  };
}

export function isGoalCompletedToday(
  workouts: WorkoutLog[],
  dateKey: string
): {
  completed: boolean;
  xpEarned: number;
  title: string;
} {
  const info = computeGoalStreak(workouts, dateKey);
  return {
    completed: info.checkedInToday,
    xpEarned: info.rewardXpToday,
    title: info.rewardClaimedToday ? '7-Day Goal Reward Claimed' : 'Daily Check-In Saved',
  };
}

export function parseGoalSummary(notes: string): {
  isCheckin: boolean;
  dateKey: string;
  levelXp: number;
  label: string;
} | null {
  if (!notes) return null;
  if (notes.startsWith('[GOALCHECK:')) {
    const closeIdx = notes.indexOf(']');
    if (closeIdx < 0) return null;
    const inner = notes.slice(11, closeIdx).split(':');
    return {
      isCheckin: true,
      dateKey: inner[0] || '',
      levelXp: 0,
      label: notes.slice(closeIdx + 1).trim(),
    };
  }
  if (notes.startsWith('[GOAL:')) {
    const closeIdx = notes.indexOf(']');
    if (closeIdx < 0) return null;
    const inner = notes.slice(6, closeIdx).split(':');
    return {
      isCheckin: false,
      dateKey: inner[0] || '',
      levelXp: Number(inner[2]) || 0,
      label: notes.slice(closeIdx + 1).trim(),
    };
  }
  return null;
}
