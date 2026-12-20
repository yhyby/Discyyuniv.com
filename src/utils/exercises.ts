import { WorkoutDiscipline, WorkoutLog } from '../types/ironline';

export type MuscleGroupId =
  | 'chest'
  | 'shoulders'
  | 'biceps'
  | 'core'
  | 'quads'
  | 'upperBack'
  | 'lowerBack'
  | 'glutes'
  | 'hamstrings'
  | 'calves';

export interface MuscleMeta {
  id: MuscleGroupId;
  label: string;
  defaultSide: 'front' | 'back' | 'side';
  keywords: string[];
  disciplines: WorkoutDiscipline[];
  sampleWorkout: string;
  sampleDiscipline: WorkoutDiscipline;
  sampleMinutes: number;
  starterExercises: string[];
}

export interface ExerciseDefinition {
  id: string;
  name: string;
  primaryMuscle: MuscleGroupId;
  secondaryMuscles: MuscleGroupId[];
  equipment: 'Barbell' | 'Dumbbell' | 'Machine' | 'Cable' | 'Bodyweight' | 'Cardio';
  discipline: WorkoutDiscipline;
  /** Weight (kg) estimated 1RM benchmark corresponding to Alien III (1000 rating). */
  alien1RmKg: number;
  defaultWeightKg: number;
  defaultReps: number;
  defaultSets: number;
  isBodyweight?: boolean;
  isCardio?: boolean;
}

export interface LoggedSetEntry {
  id: string;
  weightKg: number;
  reps: number;
  done: boolean;
}

export interface LoggedExerciseDraft {
  exerciseId: string;
  sets: LoggedSetEntry[];
}

export interface ParsedExerciseSummary {
  exerciseId: string;
  name: string;
  setsCount: number;
  bestWeightKg: number;
  bestReps: number;
  e1RmKg: number;
}

export interface ParsedWorkoutSummary {
  totalVolumeKg: number;
  totalSets: number;
  exercises: ParsedExerciseSummary[];
  userNote: string;
}

export const MUSCLES: MuscleMeta[] = [
  {
    id: 'chest',
    label: 'Chest',
    defaultSide: 'front',
    keywords: ['chest', 'bench', 'push', 'pec', 'dip', 'incline', 'fly'],
    disciplines: ['strength'],
    sampleWorkout: 'Push Power — Chest Focus',
    sampleDiscipline: 'strength',
    sampleMinutes: 45,
    starterExercises: ['bench_press', 'incline_db_press', 'weighted_dip'],
  },
  {
    id: 'shoulders',
    label: 'Shoulders',
    defaultSide: 'front',
    keywords: ['shoulder', 'delt', 'ohp', 'press', 'lateral', 'arnold'],
    disciplines: ['strength', 'conditioning'],
    sampleWorkout: 'Overhead Press & Delts',
    sampleDiscipline: 'strength',
    sampleMinutes: 40,
    starterExercises: ['overhead_press', 'db_lateral_raise', 'face_pull'],
  },
  {
    id: 'biceps',
    label: 'Arms',
    defaultSide: 'front',
    keywords: ['arm', 'bicep', 'tricep', 'curl', 'pushdown', 'skull'],
    disciplines: ['strength'],
    sampleWorkout: 'Arm Hypertrophy Block',
    sampleDiscipline: 'strength',
    sampleMinutes: 35,
    starterExercises: ['barbell_curl', 'hammer_curl', 'tricep_pushdown'],
  },
  {
    id: 'core',
    label: 'Core & Abs',
    defaultSide: 'front',
    keywords: ['core', 'ab', 'plank', 'hiit', 'crunch', 'leg raise', 'conditioning'],
    disciplines: ['conditioning', 'mobility'],
    sampleWorkout: 'Core Armor & Conditioning',
    sampleDiscipline: 'conditioning',
    sampleMinutes: 25,
    starterExercises: ['hanging_leg_raise', 'cable_crunch', 'weighted_plank'],
  },
  {
    id: 'quads',
    label: 'Quads',
    defaultSide: 'front',
    keywords: ['quad', 'squat', 'leg', 'lunge', 'extension', 'hack'],
    disciplines: ['strength', 'endurance'],
    sampleWorkout: 'Heavy Squat & Quads',
    sampleDiscipline: 'strength',
    sampleMinutes: 50,
    starterExercises: ['barbell_squat', 'leg_press', 'bulgarian_split_squat'],
  },
  {
    id: 'upperBack',
    label: 'Upper Back',
    defaultSide: 'back',
    keywords: ['back', 'row', 'pull', 'lat', 'pulldown', 'chin', 'erg'],
    disciplines: ['strength', 'conditioning'],
    sampleWorkout: 'Pull & Upper Back Block',
    sampleDiscipline: 'strength',
    sampleMinutes: 45,
    starterExercises: ['weighted_pullup', 'barbell_row', 'lat_pulldown'],
  },
  {
    id: 'lowerBack',
    label: 'Lower Back',
    defaultSide: 'back',
    keywords: ['deadlift', 'lower back', 'hinge', 'good morning', 'hyper', 'rdl'],
    disciplines: ['strength', 'mobility'],
    sampleWorkout: 'Posterior Chain & Spine',
    sampleDiscipline: 'strength',
    sampleMinutes: 40,
    starterExercises: ['conventional_deadlift', 'romanian_deadlift', 'back_extension'],
  },
  {
    id: 'glutes',
    label: 'Glutes',
    defaultSide: 'back',
    keywords: ['glute', 'hip', 'thrust', 'squat', 'deadlift', 'lunge'],
    disciplines: ['strength', 'endurance'],
    sampleWorkout: 'Glute Drive & Lower Power',
    sampleDiscipline: 'strength',
    sampleMinutes: 45,
    starterExercises: ['hip_thrust', 'barbell_squat', 'bulgarian_split_squat'],
  },
  {
    id: 'hamstrings',
    label: 'Hamstrings',
    defaultSide: 'back',
    keywords: ['hamstring', 'rdl', 'deadlift', 'curl', 'hinge', 'sprint'],
    disciplines: ['strength', 'endurance'],
    sampleWorkout: 'Hamstring Hinge & Power',
    sampleDiscipline: 'strength',
    sampleMinutes: 40,
    starterExercises: ['romanian_deadlift', 'leg_curl', 'conventional_deadlift'],
  },
  {
    id: 'calves',
    label: 'Calves',
    defaultSide: 'back',
    keywords: ['calf', 'calves', 'run', 'sprint', 'jump', 'rope', 'ruck'],
    disciplines: ['endurance', 'conditioning'],
    sampleWorkout: 'Zone 2 Run & Calves',
    sampleDiscipline: 'endurance',
    sampleMinutes: 35,
    starterExercises: ['standing_calf_raise', 'seated_calf_raise', 'zone2_run'],
  },
];

export const EXERCISES: ExerciseDefinition[] = [
  // Chest
  { id: 'bench_press', name: 'Barbell Bench Press', primaryMuscle: 'chest', secondaryMuscles: ['shoulders', 'biceps'], equipment: 'Barbell', discipline: 'strength', alien1RmKg: 145, defaultWeightKg: 60, defaultReps: 8, defaultSets: 3 },
  { id: 'incline_db_press', name: 'Incline DB Press', primaryMuscle: 'chest', secondaryMuscles: ['shoulders'], equipment: 'Dumbbell', discipline: 'strength', alien1RmKg: 54, defaultWeightKg: 24, defaultReps: 10, defaultSets: 3 },
  { id: 'weighted_dip', name: 'Weighted Dips', primaryMuscle: 'chest', secondaryMuscles: ['biceps', 'shoulders'], equipment: 'Bodyweight', discipline: 'strength', alien1RmKg: 65, defaultWeightKg: 15, defaultReps: 10, defaultSets: 3, isBodyweight: true },
  { id: 'cable_fly', name: 'Cable Chest Fly', primaryMuscle: 'chest', secondaryMuscles: ['shoulders'], equipment: 'Cable', discipline: 'strength', alien1RmKg: 35, defaultWeightKg: 15, defaultReps: 12, defaultSets: 3 },
  // Shoulders
  { id: 'overhead_press', name: 'Overhead Press', primaryMuscle: 'shoulders', secondaryMuscles: ['biceps', 'core'], equipment: 'Barbell', discipline: 'strength', alien1RmKg: 95, defaultWeightKg: 40, defaultReps: 8, defaultSets: 3 },
  { id: 'db_lateral_raise', name: 'DB Lateral Raise', primaryMuscle: 'shoulders', secondaryMuscles: [], equipment: 'Dumbbell', discipline: 'strength', alien1RmKg: 22, defaultWeightKg: 10, defaultReps: 12, defaultSets: 3 },
  { id: 'arnold_press', name: 'Arnold Press', primaryMuscle: 'shoulders', secondaryMuscles: ['biceps'], equipment: 'Dumbbell', discipline: 'strength', alien1RmKg: 40, defaultWeightKg: 18, defaultReps: 10, defaultSets: 3 },
  { id: 'face_pull', name: 'Cable Face Pull', primaryMuscle: 'shoulders', secondaryMuscles: ['upperBack'], equipment: 'Cable', discipline: 'mobility', alien1RmKg: 40, defaultWeightKg: 18, defaultReps: 15, defaultSets: 3 },
  // Arms
  { id: 'barbell_curl', name: 'Barbell Curl', primaryMuscle: 'biceps', secondaryMuscles: [], equipment: 'Barbell', discipline: 'strength', alien1RmKg: 68, defaultWeightKg: 30, defaultReps: 10, defaultSets: 3 },
  { id: 'hammer_curl', name: 'DB Hammer Curl', primaryMuscle: 'biceps', secondaryMuscles: [], equipment: 'Dumbbell', discipline: 'strength', alien1RmKg: 32, defaultWeightKg: 14, defaultReps: 12, defaultSets: 3 },
  { id: 'tricep_pushdown', name: 'Cable Tricep Pushdown', primaryMuscle: 'biceps', secondaryMuscles: [], equipment: 'Cable', discipline: 'strength', alien1RmKg: 55, defaultWeightKg: 25, defaultReps: 12, defaultSets: 3 },
  { id: 'skull_crusher', name: 'EZ Skull Crusher', primaryMuscle: 'biceps', secondaryMuscles: [], equipment: 'Barbell', discipline: 'strength', alien1RmKg: 60, defaultWeightKg: 25, defaultReps: 10, defaultSets: 3 },
  // Core
  { id: 'hanging_leg_raise', name: 'Hanging Leg Raise', primaryMuscle: 'core', secondaryMuscles: [], equipment: 'Bodyweight', discipline: 'conditioning', alien1RmKg: 25, defaultWeightKg: 0, defaultReps: 12, defaultSets: 3, isBodyweight: true },
  { id: 'cable_crunch', name: 'Cable Rope Crunch', primaryMuscle: 'core', secondaryMuscles: [], equipment: 'Cable', discipline: 'conditioning', alien1RmKg: 70, defaultWeightKg: 30, defaultReps: 15, defaultSets: 3 },
  { id: 'weighted_plank', name: 'Weighted Plank (s)', primaryMuscle: 'core', secondaryMuscles: ['shoulders'], equipment: 'Bodyweight', discipline: 'mobility', alien1RmKg: 40, defaultWeightKg: 10, defaultReps: 60, defaultSets: 3, isBodyweight: true },
  // Quads
  { id: 'barbell_squat', name: 'Barbell Back Squat', primaryMuscle: 'quads', secondaryMuscles: ['glutes', 'lowerBack', 'hamstrings'], equipment: 'Barbell', discipline: 'strength', alien1RmKg: 185, defaultWeightKg: 80, defaultReps: 8, defaultSets: 4 },
  { id: 'leg_press', name: 'Leg Press', primaryMuscle: 'quads', secondaryMuscles: ['glutes'], equipment: 'Machine', discipline: 'strength', alien1RmKg: 320, defaultWeightKg: 140, defaultReps: 10, defaultSets: 3 },
  { id: 'bulgarian_split_squat', name: 'Bulgarian Split Squat', primaryMuscle: 'quads', secondaryMuscles: ['glutes', 'hamstrings'], equipment: 'Dumbbell', discipline: 'strength', alien1RmKg: 45, defaultWeightKg: 20, defaultReps: 10, defaultSets: 3 },
  { id: 'leg_extension', name: 'Leg Extension', primaryMuscle: 'quads', secondaryMuscles: [], equipment: 'Machine', discipline: 'strength', alien1RmKg: 110, defaultWeightKg: 50, defaultReps: 12, defaultSets: 3 },
  // Upper Back
  { id: 'weighted_pullup', name: 'Weighted Pull-Up', primaryMuscle: 'upperBack', secondaryMuscles: ['biceps', 'core'], equipment: 'Bodyweight', discipline: 'strength', alien1RmKg: 60, defaultWeightKg: 10, defaultReps: 8, defaultSets: 3, isBodyweight: true },
  { id: 'barbell_row', name: 'Barbell Bent Row', primaryMuscle: 'upperBack', secondaryMuscles: ['biceps', 'lowerBack'], equipment: 'Barbell', discipline: 'strength', alien1RmKg: 125, defaultWeightKg: 60, defaultReps: 8, defaultSets: 3 },
  { id: 'lat_pulldown', name: 'Lat Pulldown', primaryMuscle: 'upperBack', secondaryMuscles: ['biceps'], equipment: 'Cable', discipline: 'strength', alien1RmKg: 110, defaultWeightKg: 55, defaultReps: 10, defaultSets: 3 },
  { id: 'chest_supported_row', name: 'Chest-Supported Row', primaryMuscle: 'upperBack', secondaryMuscles: ['biceps'], equipment: 'Machine', discipline: 'strength', alien1RmKg: 100, defaultWeightKg: 45, defaultReps: 10, defaultSets: 3 },
  // Lower Back
  { id: 'conventional_deadlift', name: 'Conventional Deadlift', primaryMuscle: 'lowerBack', secondaryMuscles: ['hamstrings', 'glutes', 'upperBack'], equipment: 'Barbell', discipline: 'strength', alien1RmKg: 225, defaultWeightKg: 100, defaultReps: 5, defaultSets: 3 },
  { id: 'back_extension', name: 'Weighted Back Extension', primaryMuscle: 'lowerBack', secondaryMuscles: ['glutes', 'hamstrings'], equipment: 'Machine', discipline: 'mobility', alien1RmKg: 40, defaultWeightKg: 15, defaultReps: 12, defaultSets: 3 },
  // Glutes
  { id: 'hip_thrust', name: 'Barbell Hip Thrust', primaryMuscle: 'glutes', secondaryMuscles: ['hamstrings'], equipment: 'Barbell', discipline: 'strength', alien1RmKg: 210, defaultWeightKg: 80, defaultReps: 10, defaultSets: 3 },
  // Hamstrings
  { id: 'romanian_deadlift', name: 'Romanian Deadlift', primaryMuscle: 'hamstrings', secondaryMuscles: ['glutes', 'lowerBack'], equipment: 'Barbell', discipline: 'strength', alien1RmKg: 165, defaultWeightKg: 70, defaultReps: 8, defaultSets: 3 },
  { id: 'leg_curl', name: 'Seated Leg Curl', primaryMuscle: 'hamstrings', secondaryMuscles: [], equipment: 'Machine', discipline: 'strength', alien1RmKg: 95, defaultWeightKg: 40, defaultReps: 12, defaultSets: 3 },
  // Calves & Cardio
  { id: 'standing_calf_raise', name: 'Standing Calf Raise', primaryMuscle: 'calves', secondaryMuscles: [], equipment: 'Machine', discipline: 'strength', alien1RmKg: 160, defaultWeightKg: 60, defaultReps: 15, defaultSets: 3 },
  { id: 'seated_calf_raise', name: 'Seated Calf Raise', primaryMuscle: 'calves', secondaryMuscles: [], equipment: 'Machine', discipline: 'strength', alien1RmKg: 110, defaultWeightKg: 40, defaultReps: 15, defaultSets: 3 },
  { id: 'zone2_run', name: 'Zone 2 Run (min)', primaryMuscle: 'calves', secondaryMuscles: ['quads', 'hamstrings', 'core'], equipment: 'Cardio', discipline: 'endurance', alien1RmKg: 60, defaultWeightKg: 0, defaultReps: 35, defaultSets: 1, isCardio: true },
  { id: 'hiit_sled', name: 'HIIT Sled / Bike (min)', primaryMuscle: 'quads', secondaryMuscles: ['glutes', 'calves', 'core'], equipment: 'Cardio', discipline: 'conditioning', alien1RmKg: 45, defaultWeightKg: 20, defaultReps: 20, defaultSets: 1, isCardio: true },
];

export const EXERCISE_BY_ID: Record<string, ExerciseDefinition> = Object.fromEntries(
  EXERCISES.map((ex) => [ex.id, ex])
);

export const MUSCLE_BY_ID: Record<MuscleGroupId, MuscleMeta> = Object.fromEntries(
  MUSCLES.map((m) => [m.id, m])
) as Record<MuscleGroupId, MuscleMeta>;

/** Epley estimated 1RM formula (handles bodyweight/cardio gracefully). */
export function computeE1Rm(weightKg: number, reps: number, isBodyweight = false): number {
  const safeWeight = Math.max(0, weightKg);
  const safeReps = Math.max(1, Math.min(30, reps));
  if (isBodyweight && safeWeight === 0) {
    // Score pure bodyweight reps cleanly
    return Math.round(safeReps * 2.2);
  }
  if (safeReps === 1) return Math.round(safeWeight * 10) / 10;
  return Math.round(safeWeight * (1 + safeReps / 30) * 10) / 10;
}

/** Converts an exercise e1RM into a Liftoff 0–1000 rank rating. */
export function getExerciseRating(ex: ExerciseDefinition, e1RmKg: number): number {
  if (e1RmKg <= 0) return 0;
  if (ex.isCardio) {
    return Math.max(40, Math.min(1000, Math.round((e1RmKg / Math.max(10, ex.alien1RmKg)) * 960)));
  }
  const ratio = e1RmKg / Math.max(1, ex.alien1RmKg);
  return Math.max(30, Math.min(1000, Math.round(ratio * 960)));
}

export function createStarterDraft(exerciseIds: string[]): LoggedExerciseDraft[] {
  return exerciseIds
    .map((id) => EXERCISE_BY_ID[id])
    .filter((ex): ex is ExerciseDefinition => Boolean(ex))
    .map((ex) => ({
      exerciseId: ex.id,
      sets: Array.from({ length: ex.defaultSets }, (_, i) => ({
        id: `${ex.id}_${i}_${Date.now()}`,
        weightKg: ex.defaultWeightKg,
        reps: ex.defaultReps,
        done: false,
      })),
    }));
}

/**
 * Encodes structured Liftoff workout sets into a compact string that fits
 * cleanly inside Firestore's `workoutLogs.notes` (max 300 chars).
 */
export function encodeWorkoutSummary(
  drafts: LoggedExerciseDraft[],
  userNote: string
): string {
  const parts: string[] = [];
  let totalVolumeKg = 0;
  let totalSets = 0;

  for (const draft of drafts) {
    const doneSets = draft.sets.filter((s) => s.done && s.reps > 0);
    if (doneSets.length === 0) continue;
    const ex = EXERCISE_BY_ID[draft.exerciseId];
    if (!ex) continue;
    totalSets += doneSets.length;
    let best = doneSets[0];
    let bestScore = computeE1Rm(best.weightKg, best.reps, ex.isBodyweight);
    for (const s of doneSets) {
      totalVolumeKg += Math.max(0, s.weightKg) * s.reps;
      const sc = computeE1Rm(s.weightKg, s.reps, ex.isBodyweight);
      if (sc > bestScore) {
        best = s;
        bestScore = sc;
      }
    }
    const w = best.weightKg > 0 ? `${best.weightKg}` : 'BW';
    parts.push(`${ex.id}:${doneSets.length}x${w}x${best.reps}`);
  }

  if (parts.length === 0) {
    return userNote.trim().slice(0, 300);
  }

  const cleanNote = userNote.trim().replace(/[|;]/g, ' ').slice(0, 70);
  const header = `[LX:${Math.round(totalVolumeKg)}:${totalSets}|${parts.join(',')}]`;
  const full = cleanNote ? `${header} ${cleanNote}` : header;
  if (full.length <= 300) return full;

  // Trim trailing exercise tokens if very long so Firestore never rejects
  while (parts.length > 1) {
    parts.pop();
    const compact = `[LX:${Math.round(totalVolumeKg)}:${totalSets}|${parts.join(',')}]`;
    if (compact.length <= 300) return compact;
  }
  return header.slice(0, 300);
}

/**
 * Decodes `[LX:volume:sets|id:setsxweightxreps,...]` summaries back into
 * rich structured exercise metrics for PR tracking & 3D muscle ranks.
 */
export function parseWorkoutSummary(notes: string): ParsedWorkoutSummary | null {
  if (!notes || !notes.startsWith('[LX:')) return null;
  const closeIdx = notes.indexOf(']');
  if (closeIdx < 0) return null;
  const inner = notes.slice(4, closeIdx);
  const pipeIdx = inner.indexOf('|');
  if (pipeIdx < 0) return null;

  const metaParts = inner.slice(0, pipeIdx).split(':');
  const totalVolumeKg = Number(metaParts[0]) || 0;
  const totalSets = Number(metaParts[1]) || 0;
  const listRaw = inner.slice(pipeIdx + 1).trim();
  const exercises: ParsedExerciseSummary[] = [];

  if (listRaw) {
    for (const token of listRaw.split(',')) {
      const colonIdx = token.indexOf(':');
      if (colonIdx < 0) continue;
      const exId = token.slice(0, colonIdx);
      const val = token.slice(colonIdx + 1);
      const [setsStr, weightStr, repsStr] = val.split('x');
      const ex = EXERCISE_BY_ID[exId];
      const setsCount = Number(setsStr) || 1;
      const bestWeightKg = weightStr === 'BW' ? 0 : Number(weightStr) || 0;
      const bestReps = Number(repsStr) || 1;
      exercises.push({
        exerciseId: exId,
        name: ex?.name ?? exId.replace(/_/g, ' '),
        setsCount,
        bestWeightKg,
        bestReps,
        e1RmKg: computeE1Rm(bestWeightKg, bestReps, ex?.isBodyweight),
      });
    }
  }

  return {
    totalVolumeKg,
    totalSets,
    exercises,
    userNote: notes.slice(closeIdx + 1).trim(),
  };
}

/** Returns user's best recorded e1RM and rating per exercise from logged workouts. */
export function computeExerciseRecords(workouts: WorkoutLog[]): Record<
  string,
  { bestE1RmKg: number; bestWeightKg: number; bestReps: number; rating: number; timesLogged: number }
> {
  const records: Record<
    string,
    { bestE1RmKg: number; bestWeightKg: number; bestReps: number; rating: number; timesLogged: number }
  > = {};

  for (const w of workouts) {
    const parsed = parseWorkoutSummary(w.notes);
    if (!parsed) continue;
    for (const item of parsed.exercises) {
      const ex = EXERCISE_BY_ID[item.exerciseId];
      if (!ex) continue;
      const rating = getExerciseRating(ex, item.e1RmKg);
      const existing = records[item.exerciseId];
      if (!existing) {
        records[item.exerciseId] = {
          bestE1RmKg: item.e1RmKg,
          bestWeightKg: item.bestWeightKg,
          bestReps: item.bestReps,
          rating,
          timesLogged: 1,
        };
      } else {
        existing.timesLogged += 1;
        if (item.e1RmKg > existing.bestE1RmKg) {
          existing.bestE1RmKg = item.e1RmKg;
          existing.bestWeightKg = item.bestWeightKg;
          existing.bestReps = item.bestReps;
          existing.rating = rating;
        }
      }
    }
  }
  return records;
}

export interface MuscleStatSummary {
  minutes: number;
  sessions: number;
  volumeKg: number;
  rating: number;
  readiness: number;
  status: 'Ready' | 'Recovering' | 'Fatigued';
}

export function computeMuscleStats(
  workouts: WorkoutLog[],
  weekKey: string
): Record<MuscleGroupId, MuscleStatSummary> {
  const weekly = workouts.filter((w) => w.weekKey === weekKey);
  const map = {} as Record<MuscleGroupId, MuscleStatSummary>;

  for (const m of MUSCLES) {
    let minutes = 0;
    let sessions = 0;
    let volumeKg = 0;
    let directSets = 0;

    for (const w of weekly) {
      const parsed = parseWorkoutSummary(w.notes);
      if (parsed && parsed.exercises.length > 0) {
        let hitThisWorkout = false;
        for (const item of parsed.exercises) {
          const ex = EXERCISE_BY_ID[item.exerciseId];
          if (!ex) continue;
          const vol = Math.max(0, item.bestWeightKg) * item.bestReps * item.setsCount;
          if (ex.primaryMuscle === m.id) {
            directSets += item.setsCount;
            volumeKg += vol;
            minutes += Math.round(w.durationMinutes / Math.max(1, parsed.exercises.length));
            hitThisWorkout = true;
          } else if (ex.secondaryMuscles.includes(m.id)) {
            directSets += item.setsCount * 0.45;
            volumeKg += Math.round(vol * 0.4);
            minutes += Math.round((w.durationMinutes / Math.max(1, parsed.exercises.length)) * 0.45);
          }
        }
        if (hitThisWorkout) sessions += 1;
        continue;
      }

      const hay = `${w.title} ${w.notes}`.toLowerCase();
      const kwMatch = m.keywords.some((kw) => hay.includes(kw));
      if (kwMatch) {
        minutes += w.durationMinutes;
        sessions += 1;
        volumeKg += Math.round(w.durationMinutes * 55);
      } else if (m.disciplines.includes(w.discipline)) {
        minutes += Math.round(w.durationMinutes * 0.4);
      }
    }

    const rating = Math.min(
      1000,
      Math.round(minutes * 6.2 + sessions * 52 + directSets * 14 + volumeKg * 0.015)
    );
    const readiness = Math.max(22, Math.min(100, 100 - Math.round(minutes * 0.36 + directSets * 1.4)));
    const status = readiness >= 80 ? 'Ready' : readiness >= 55 ? 'Recovering' : 'Fatigued';

    map[m.id] = {
      minutes,
      sessions,
      volumeKg: Math.round(volumeKg),
      rating,
      readiness,
      status,
    };
  }

  return map;
}

export const QUICK_WORKOUT_PRESETS: Array<{
  id: string;
  title: string;
  discipline: WorkoutDiscipline;
  minutes: number;
  note: string;
  exerciseIds: string[];
}> = [
  {
    id: 'push',
    title: 'Push Power (Chest & Shoulders)',
    discipline: 'strength',
    minutes: 45,
    note: 'Strength',
    exerciseIds: ['bench_press', 'incline_db_press', 'overhead_press', 'db_lateral_raise', 'tricep_pushdown'],
  },
  {
    id: 'pull',
    title: 'Pull & Upper Back Block',
    discipline: 'strength',
    minutes: 45,
    note: 'Strength',
    exerciseIds: ['weighted_pullup', 'barbell_row', 'lat_pulldown', 'face_pull', 'barbell_curl'],
  },
  {
    id: 'legs',
    title: 'Legs, Quads & Glutes',
    discipline: 'strength',
    minutes: 50,
    note: 'Strength',
    exerciseIds: ['barbell_squat', 'romanian_deadlift', 'hip_thrust', 'leg_curl', 'standing_calf_raise'],
  },
  {
    id: 'arms',
    title: 'Arms & Delts Hypertrophy',
    discipline: 'strength',
    minutes: 35,
    note: 'Hypertrophy',
    exerciseIds: ['overhead_press', 'barbell_curl', 'hammer_curl', 'tricep_pushdown', 'skull_crusher'],
  },
  {
    id: 'endurance',
    title: 'Zone 2 Run & Calves',
    discipline: 'endurance',
    minutes: 35,
    note: 'Endurance',
    exerciseIds: ['zone2_run', 'standing_calf_raise'],
  },
  {
    id: 'hiit',
    title: 'HIIT Core & Conditioning',
    discipline: 'conditioning',
    minutes: 25,
    note: 'Conditioning',
    exerciseIds: ['hiit_sled', 'hanging_leg_raise', 'cable_crunch'],
  },
];
