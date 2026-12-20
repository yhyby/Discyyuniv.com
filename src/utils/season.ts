import {
  ChallengeItem,
  Division,
  LeaderboardEntry,
  ProtocolCategory,
  WorkoutDiscipline,
} from '../types/ironline';

export const HERO_IMAGE = '/assets/aistudio/1797610129049_5f014b5b.jpg';
export const EVENT_IMAGES: Record<string, string> = {
  strength: '/src/assets/images/event_strength_8k_1797608886681.jpg',
  endurance: '/src/assets/images/endurance_goggins_8k_1797609061239.jpg',
  discipline: '/src/assets/images/event_discipline_8k_1797608886030.jpg',
  recovery: '/src/assets/images/event_discipline_8k_1797608886030.jpg',
};

export function getDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getIsoWeekKey(date: Date = new Date()): string {
  const temp = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = temp.getUTCDay() || 7;
  temp.setUTCDate(temp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(temp.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((temp.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${temp.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function getWeeklyResetCountdown(now: Date = new Date()): string {
  const utcDay = now.getUTCDay(); // 0 = Sun, 1 = Mon
  const daysUntilNextMon = utcDay === 0 ? 1 : 8 - utcDay;
  const nextReset = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() + daysUntilNextMon,
    0,
    0,
    0
  );
  const diffMs = Math.max(0, nextReset - now.getTime());
  const days = Math.floor(diffMs / 86400000);
  const hours = Math.floor((diffMs % 86400000) / 3600000);
  const minutes = Math.floor((diffMs % 3600000) / 60000);
  const seconds = Math.floor((diffMs % 60000) / 1000);
  return `${days}d ${String(hours).padStart(2, '0')}h ${String(minutes).padStart(2, '0')}m ${String(seconds).padStart(2, '0')}s`;
}

export function getDivisionForPoints(weeklyPoints: number): Division {
  if (weeklyPoints >= 1200) return 'Apex';
  if (weeklyPoints >= 750) return 'Vanguard';
  if (weeklyPoints >= 350) return 'Contender';
  return 'Initiate';
}

export function getNextDivisionInfo(weeklyPoints: number): {
  current: Division;
  next: Division | null;
  pointsNeeded: number;
  threshold: number;
} {
  if (weeklyPoints >= 1200) {
    return { current: 'Apex', next: null, pointsNeeded: 0, threshold: 1200 };
  }
  if (weeklyPoints >= 750) {
    return { current: 'Vanguard', next: 'Apex', pointsNeeded: 1200 - weeklyPoints, threshold: 1200 };
  }
  if (weeklyPoints >= 350) {
    return { current: 'Contender', next: 'Vanguard', pointsNeeded: 750 - weeklyPoints, threshold: 750 };
  }
  return { current: 'Initiate', next: 'Contender', pointsNeeded: 350 - weeklyPoints, threshold: 350 };
}

export type LiftoffTier =
  | 'Beginner'
  | 'Bronze'
  | 'Silver'
  | 'Gold'
  | 'Diamond'
  | 'Mythic'
  | 'Legendary'
  | 'Pro'
  | 'Master'
  | 'Grand Master'
  | 'Elite'
  | 'Champion'
  | 'Titan'
  | 'Alien';

export interface LiftoffTierMeta {
  name: LiftoffTier;
  minRating: number;
  maxRating: number;
  color: string;
  secondary: string;
  textClass: string;
  bgClass: string;
  borderClass: string;
}

export const LIFTOFF_TIERS: LiftoffTierMeta[] = [
  { name: 'Beginner', minRating: 0, maxRating: 69, color: '#94A3B8', secondary: '#475569', textClass: 'text-slate-300', bgClass: 'bg-slate-500/10', borderClass: 'border-slate-400/30' },
  { name: 'Bronze', minRating: 70, maxRating: 139, color: '#CD7F32', secondary: '#784418', textClass: 'text-[#E39A54]', bgClass: 'bg-[#CD7F32]/10', borderClass: 'border-[#CD7F32]/30' },
  { name: 'Silver', minRating: 140, maxRating: 209, color: '#CBD5E1', secondary: '#64748B', textClass: 'text-slate-200', bgClass: 'bg-slate-400/10', borderClass: 'border-slate-300/30' },
  { name: 'Gold', minRating: 210, maxRating: 279, color: '#F5C451', secondary: '#9E6D0B', textClass: 'text-[#F7CE68]', bgClass: 'bg-[#F5C451]/10', borderClass: 'border-[#F5C451]/30' },
  { name: 'Diamond', minRating: 280, maxRating: 349, color: '#38BDF8', secondary: '#0369A1', textClass: 'text-sky-300', bgClass: 'bg-sky-400/10', borderClass: 'border-sky-300/30' },
  { name: 'Mythic', minRating: 350, maxRating: 419, color: '#E11D48', secondary: '#881337', textClass: 'text-rose-400', bgClass: 'bg-rose-500/12', borderClass: 'border-rose-400/35' },
  { name: 'Legendary', minRating: 420, maxRating: 489, color: '#FBBF24', secondary: '#D97706', textClass: 'text-amber-300', bgClass: 'bg-amber-400/12', borderClass: 'border-amber-300/40' },
  { name: 'Pro', minRating: 490, maxRating: 559, color: '#5B7CFF', secondary: '#3147B8', textClass: 'text-[#8DA5FF]', bgClass: 'bg-[#5B7CFF]/12', borderClass: 'border-[#5B7CFF]/35' },
  { name: 'Master', minRating: 560, maxRating: 629, color: '#A855F7', secondary: '#6B21A8', textClass: 'text-purple-300', bgClass: 'bg-purple-500/10', borderClass: 'border-purple-400/35' },
  { name: 'Grand Master', minRating: 630, maxRating: 699, color: '#EC4899', secondary: '#9D174D', textClass: 'text-pink-300', bgClass: 'bg-pink-500/10', borderClass: 'border-pink-400/35' },
  { name: 'Elite', minRating: 700, maxRating: 779, color: '#B8BDC7', secondary: '#27272A', textClass: 'text-zinc-100', bgClass: 'bg-zinc-200/10', borderClass: 'border-zinc-200/45' },
  { name: 'Champion', minRating: 780, maxRating: 859, color: '#FDE047', secondary: '#B45309', textClass: 'text-amber-200', bgClass: 'bg-amber-300/10', borderClass: 'border-amber-300/40' },
  { name: 'Titan', minRating: 860, maxRating: 939, color: '#F43F5E', secondary: '#9F1239', textClass: 'text-rose-300', bgClass: 'bg-rose-500/10', borderClass: 'border-rose-400/35' },
  { name: 'Alien', minRating: 940, maxRating: 1000, color: '#2DD4BF', secondary: '#059669', textClass: 'text-emerald-300', bgClass: 'bg-emerald-400/12', borderClass: 'border-emerald-300/45' },
];

export type RankDivision = 1 | 2 | 3;

export interface LiftoffRankInfo {
  tier: LiftoffTierMeta;
  division: RankDivision;
  roman: 'I' | 'II' | 'III';
  label: string;
  minRating: number;
  maxRating: number;
}

const ROMAN_DIVISIONS: Record<RankDivision, 'I' | 'II' | 'III'> = {
  1: 'I',
  2: 'II',
  3: 'III',
};

export function getRatingFromXp(weeklyPoints: number, totalPoints = 0): number {
  const effectiveXp =
    Math.max(0, weeklyPoints) * 0.9 + Math.min(35000, Math.max(0, totalPoints) * 0.35);
  if (effectiveXp <= 0) return 0;
  // Hard progressive ranked curve: 100/100/100/10km (70 XP) gives ~28 pts (still Beginner II);
  // reaching Bronze takes ~350+ XP, Silver ~1.5k+, Gold ~5k+, Mythic ~12k+, Alien ~95k+.
  const rating = 1000 * Math.pow(Math.min(1, effectiveXp / 28000), 0.62);
  return Math.max(0, Math.min(1000, Math.round(rating)));
}

export function getRatingGain(
  weeklyPoints: number,
  totalPoints: number,
  xpDelta: number
): number {
  if (xpDelta <= 0) return 0;
  const before = getRatingFromXp(weeklyPoints, totalPoints);
  const after = getRatingFromXp(weeklyPoints + xpDelta, totalPoints + xpDelta);
  return Math.max(0, after - before);
}

export function getLiftoffRank(rating: number): LiftoffTierMeta {
  const clamped = Math.max(0, Math.min(1000, Math.round(rating)));
  for (let i = LIFTOFF_TIERS.length - 1; i >= 0; i--) {
    if (clamped >= LIFTOFF_TIERS[i].minRating) {
      return LIFTOFF_TIERS[i];
    }
  }
  return LIFTOFF_TIERS[0];
}

export function getRankDetails(rating: number): LiftoffRankInfo {
  const clamped = Math.max(0, Math.min(1000, Math.round(rating)));
  const tier = getLiftoffRank(clamped);
  const span = tier.maxRating - tier.minRating + 1;
  const step = span / 3;
  const offset = clamped - tier.minRating;

  let division: RankDivision = 1;
  if (offset >= step * 2) {
    division = 3;
  } else if (offset >= step) {
    division = 2;
  }

  const divMin =
    division === 1
      ? tier.minRating
      : division === 2
      ? tier.minRating + Math.ceil(step)
      : tier.minRating + Math.ceil(step * 2);
  const divMax =
    division === 1
      ? tier.minRating + Math.ceil(step) - 1
      : division === 2
      ? tier.minRating + Math.ceil(step * 2) - 1
      : tier.maxRating;

  const roman = ROMAN_DIVISIONS[division];
  return {
    tier,
    division,
    roman,
    label: `${tier.name} ${roman}`,
    minRating: divMin,
    maxRating: Math.max(divMin, divMax),
  };
}

export function getLiftoffRankProgress(rating: number): {
  current: LiftoffTierMeta;
  currentInfo: LiftoffRankInfo;
  division: RankDivision;
  roman: 'I' | 'II' | 'III';
  currentLabel: string;
  next: LiftoffTierMeta | null;
  nextLabel: string | null;
  progressPct: number;
  pointsNeeded: number;
} {
  const clamped = Math.max(0, Math.min(1000, Math.round(rating)));
  const currentInfo = getRankDetails(clamped);
  const tierIdx = LIFTOFF_TIERS.findIndex((t) => t.name === currentInfo.tier.name);
  const nextTierObj = tierIdx < LIFTOFF_TIERS.length - 1 ? LIFTOFF_TIERS[tierIdx + 1] : null;

  const isMaxRank = currentInfo.division === 3 && !nextTierObj;
  if (isMaxRank) {
    return {
      current: currentInfo.tier,
      currentInfo,
      division: currentInfo.division,
      roman: currentInfo.roman,
      currentLabel: currentInfo.label,
      next: null,
      nextLabel: null,
      progressPct: 100,
      pointsNeeded: 0,
    };
  }

  const nextMin = currentInfo.maxRating + 1;
  const nextInfo = getRankDetails(nextMin);
  const span = Math.max(1, nextMin - currentInfo.minRating);
  const progressPct = Math.max(
    0,
    Math.min(100, Math.round(((clamped - currentInfo.minRating) / span) * 100))
  );

  return {
    current: currentInfo.tier,
    currentInfo,
    division: currentInfo.division,
    roman: currentInfo.roman,
    currentLabel: currentInfo.label,
    next: nextInfo.tier,
    nextLabel: nextInfo.label,
    progressPct,
    pointsNeeded: Math.max(0, nextMin - clamped),
  };
}

export function calculateWorkoutXp(
  durationMinutes: number,
  rpe: number,
  discipline: WorkoutDiscipline
): number {
  const disciplineMultiplier =
    discipline === 'conditioning' ? 1.15 : discipline === 'strength' ? 1.1 : discipline === 'endurance' ? 1.05 : 0.85;
  const rpeMultiplier = 0.65 + rpe * 0.075;
  // Tuned so a tough 45m strength session @ RPE 8 yields ~54 XP (aligned with 70 XP = 100/100/100/10km)
  const raw = Math.round(durationMinutes * 0.88 * disciplineMultiplier * rpeMultiplier);
  return Math.max(8, Math.min(250, raw));
}

export const DEFAULT_PROTOCOLS: Array<{
  title: string;
  category: ProtocolCategory;
  xpValue: number;
}> = [
  { title: '05:45 Wake & 500ml Electrolytes', category: 'focus', xpValue: 25 },
  { title: '45m Strength or Zone 2 Session', category: 'training', xpValue: 40 },
  { title: 'Zero Added Sugar & Whole Protein', category: 'nutrition', xpValue: 30 },
  { title: '10m Mobility & Cold Rinse', category: 'recovery', xpValue: 25 },
  { title: '20 Pages Focused Reading', category: 'focus', xpValue: 20 },
  { title: 'Lights Out 7.5h Sleep Window', category: 'recovery', xpValue: 30 },
];

export function getFeaturedWeeklyEvents(weekKey: string): ChallengeItem[] {
  return [
    {
      id: `season_iron_500_${weekKey}`,
      creatorId: 'ironline_season',
      title: 'Iron 500 Volume Trial',
      description: 'Accumulate 180 minutes of heavy strength or conditioning work before Sunday reset.',
      category: 'strength',
      targetType: 'minutes',
      targetValue: 180,
      rewardXp: 450,
      weekKey,
      isPublic: true,
      isFeatured: true,
      imageUrl: EVENT_IMAGES.strength,
    },
    {
      id: `season_dawn_threshold_${weekKey}`,
      creatorId: 'ironline_season',
      title: 'Threshold 4-Session Block',
      description: 'Complete 4 verified training sessions across any discipline during the current weekly cycle.',
      category: 'endurance',
      targetType: 'sessions',
      targetValue: 4,
      rewardXp: 400,
      weekKey,
      isPublic: true,
      isFeatured: true,
      imageUrl: EVENT_IMAGES.endurance,
    },
    {
      id: `season_monk_discipline_${weekKey}`,
      creatorId: 'ironline_season',
      title: 'Unbroken Protocol 20',
      description: 'Check off 20 non-negotiable daily discipline protocols across the week to earn Vanguard bonus.',
      category: 'discipline',
      targetType: 'protocols',
      targetValue: 20,
      rewardXp: 550,
      weekKey,
      isPublic: true,
      isFeatured: true,
      imageUrl: EVENT_IMAGES.discipline,
    },
  ];
}

export function getSeasonPacers(weekKey: string): LeaderboardEntry[] {
  return [
    {
      userId: 'pacer_apex_1',
      displayName: 'Marcus Vance',
      division: 'Apex',
      weekKey,
      weeklyPoints: 1480,
      totalPoints: 76000,
      streakDays: 84,
      weeklyMinutes: 420,
      weeklySessions: 7,
      isPublic: true,
      isPacer: true,
    },
    {
      userId: 'pacer_apex_2',
      displayName: 'Elena Rostova',
      division: 'Apex',
      weekKey,
      weeklyPoints: 1265,
      totalPoints: 46500,
      streakDays: 58,
      weeklyMinutes: 365,
      weeklySessions: 6,
      isPublic: true,
      isPacer: true,
    },
    {
      userId: 'pacer_vanguard_1',
      displayName: 'Devon Kestrel',
      division: 'Vanguard',
      weekKey,
      weeklyPoints: 940,
      totalPoints: 23500,
      streakDays: 39,
      weeklyMinutes: 270,
      weeklySessions: 5,
      isPublic: true,
      isPacer: true,
    },
    {
      userId: 'pacer_vanguard_2',
      displayName: 'Sora Takahashi',
      division: 'Vanguard',
      weekKey,
      weeklyPoints: 790,
      totalPoints: 13200,
      streakDays: 24,
      weeklyMinutes: 215,
      weeklySessions: 4,
      isPublic: true,
      isPacer: true,
    },
    {
      userId: 'pacer_contender_1',
      displayName: 'Julian Mercer',
      division: 'Contender',
      weekKey,
      weeklyPoints: 520,
      totalPoints: 5800,
      streakDays: 14,
      weeklyMinutes: 145,
      weeklySessions: 3,
      isPublic: true,
      isPacer: true,
    },
    {
      userId: 'pacer_initiate_1',
      displayName: 'Nadia Okafor',
      division: 'Initiate',
      weekKey,
      weeklyPoints: 230,
      totalPoints: 1450,
      streakDays: 6,
      weeklyMinutes: 75,
      weeklySessions: 2,
      isPublic: true,
      isPacer: true,
    },
  ];
}
