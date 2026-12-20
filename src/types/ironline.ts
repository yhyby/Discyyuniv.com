export type Division = 'Initiate' | 'Contender' | 'Vanguard' | 'Apex';
export type ProtocolCategory = 'training' | 'nutrition' | 'recovery' | 'focus';
export type WorkoutDiscipline = 'strength' | 'endurance' | 'conditioning' | 'mobility';
export type ChallengeCategory = 'strength' | 'endurance' | 'discipline' | 'recovery';
export type ChallengeTargetType = 'minutes' | 'sessions' | 'protocols';
export type ChallengeEntryStatus = 'active' | 'completed' | 'claimed';

export const SCHEMA_LIMITS = {
  idPattern: /^[a-zA-Z0-9_-]+$/,
  weekKeyPattern: /^[0-9]{4}-W[0-9]{2}$/,
  dateKeyPattern: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
  displayNameMax: 60,
  protocolTitleMax: 80,
  workoutTitleMax: 100,
  workoutNotesMax: 300,
  challengeTitleMax: 80,
  challengeDescMax: 280,
  maxCompletedPerDay: 25,
} as const;

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  dailyTargetMinutes: number;
  birthDate?: string;
  heightCm?: number;
  weightKg?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LeaderboardEntry {
  userId: string;
  displayName: string;
  division: Division;
  weekKey: string;
  weeklyPoints: number;
  totalPoints: number;
  streakDays: number;
  weeklyMinutes: number;
  weeklySessions: number;
  isPublic: boolean;
  isPacer?: boolean;
  updatedAt?: unknown;
}

export interface DisciplineProtocol {
  id: string;
  userId: string;
  title: string;
  category: ProtocolCategory;
  xpValue: number;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DailyLog {
  id: string;
  userId: string;
  dateKey: string;
  completedIds: string[];
  earnedXp: number;
  perfectDay: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WorkoutLog {
  id: string;
  userId: string;
  title: string;
  discipline: WorkoutDiscipline;
  durationMinutes: number;
  rpe: number;
  xpEarned: number;
  notes: string;
  weekKey: string;
  createdAt?: unknown;
}

export interface ChallengeItem {
  id: string;
  creatorId: string;
  title: string;
  description: string;
  category: ChallengeCategory;
  targetType: ChallengeTargetType;
  targetValue: number;
  rewardXp: number;
  weekKey: string;
  isPublic: boolean;
  imageUrl?: string;
  isFeatured?: boolean;
  createdAt?: unknown;
}

export interface ChallengeEntry {
  id: string;
  userId: string;
  challengeId: string;
  weekKey: string;
  progressValue: number;
  status: ChallengeEntryStatus;
  joinedAt?: unknown;
  updatedAt?: unknown;
}
