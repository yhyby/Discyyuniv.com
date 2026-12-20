import { useEffect, useMemo, useState } from 'react';
import { Check, Dumbbell, Plus, Search, Timer, Trash2, X } from 'lucide-react';
import { SCHEMA_LIMITS, WorkoutDiscipline } from '../types/ironline';
import { calculateWorkoutXp, getRankDetails, getRatingGain } from '../utils/season';
import {
  computeE1Rm,
  createStarterDraft,
  encodeWorkoutSummary,
  EXERCISE_BY_ID,
  EXERCISES,
  getExerciseRating,
  LoggedExerciseDraft,
  MUSCLE_BY_ID,
  MUSCLES,
  MuscleGroupId,
} from '../utils/exercises';
import { RankBadge } from './RankBadge';

interface WorkoutModalProps {
  open: boolean;
  initialTitle?: string;
  initialMinutes?: number;
  initialDiscipline?: WorkoutDiscipline;
  initialExerciseIds?: string[];
  weeklyPoints?: number;
  totalPoints?: number;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    title: string;
    discipline: WorkoutDiscipline;
    durationMinutes: number;
    rpe: number;
    notes: string;
  }) => Promise<void>;
}

const DISCIPLINES: Array<{ id: WorkoutDiscipline; label: string }> = [
  { id: 'strength', label: 'Strength' },
  { id: 'endurance', label: 'Endurance' },
  { id: 'conditioning', label: 'Conditioning' },
  { id: 'mobility', label: 'Mobility' },
];

const REST_PRESETS = [60, 90, 120, 180];

export function WorkoutModal({
  open,
  initialTitle = '',
  initialMinutes = 45,
  initialDiscipline = 'strength',
  initialExerciseIds,
  weeklyPoints = 0,
  totalPoints = 0,
  submitting,
  onClose,
  onSubmit,
}: WorkoutModalProps) {
  const starterIds =
    initialExerciseIds && initialExerciseIds.length > 0
      ? initialExerciseIds
      : ['bench_press', 'overhead_press', 'barbell_row'];

  const [mode, setMode] = useState<'guided' | 'quick'>('guided');
  const [title, setTitle] = useState(
    initialTitle || (initialExerciseIds?.length ? 'Ranked Training Block' : 'Push & Compound Strength')
  );
  const [discipline, setDiscipline] = useState<WorkoutDiscipline>(initialDiscipline);
  const [durationMinutes, setDurationMinutes] = useState(initialMinutes);
  const [rpe, setRpe] = useState(8);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  // Guided Liftoff Workout Builder State
  const [drafts, setDrafts] = useState<LoggedExerciseDraft[]>(() =>
    createStarterDraft(starterIds)
  );
  const [pickerOpen, setPickerOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [muscleFilter, setMuscleFilter] = useState<'all' | MuscleGroupId>('all');

  // Auto Rest Timer State
  const [restDuration, setRestDuration] = useState(90);
  const [restRemaining, setRestRemaining] = useState(0);

  useEffect(() => {
    if (restRemaining <= 0) return;
    const id = window.setInterval(() => {
      setRestRemaining((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [restRemaining > 0]);

  const guidedStats = useMemo(() => {
    let doneSets = 0;
    let totalVolumeKg = 0;
    let bestRating = 0;
    for (const d of drafts) {
      const ex = EXERCISE_BY_ID[d.exerciseId];
      if (!ex) continue;
      for (const s of d.sets) {
        if (!s.done) continue;
        doneSets += 1;
        totalVolumeKg += Math.max(0, s.weightKg) * Math.max(0, s.reps);
        const e1rm = computeE1Rm(s.weightKg, s.reps, ex.isBodyweight);
        bestRating = Math.max(bestRating, getExerciseRating(ex, e1rm));
      }
    }
    return {
      doneSets,
      totalVolumeKg: Math.round(totalVolumeKg),
      bestRating,
    };
  }, [drafts]);

  const filteredLibrary = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return EXERCISES.filter((ex) => {
      if (muscleFilter !== 'all' && ex.primaryMuscle !== muscleFilter) return false;
      if (q && !ex.name.toLowerCase().includes(q) && !ex.equipment.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [searchTerm, muscleFilter]);

  if (!open) return null;

  const computedMinutes =
    mode === 'guided' && guidedStats.doneSets > 0
      ? Math.max(15, Math.min(180, Math.round(guidedStats.doneSets * 3.8 + drafts.length * 4)))
      : durationMinutes;

  const estimatedXp = calculateWorkoutXp(computedMinutes, rpe, discipline);
  const estimatedRatingGain = getRatingGain(weeklyPoints, totalPoints, estimatedXp);

  const handleToggleSetDone = (exerciseIdx: number, setId: string) => {
    setDrafts((prev) =>
      prev.map((ex, i) => {
        if (i !== exerciseIdx) return ex;
        return {
          ...ex,
          sets: ex.sets.map((s) => {
            if (s.id !== setId) return s;
            const nextDone = !s.done;
            if (nextDone) setRestRemaining(restDuration);
            return { ...s, done: nextDone };
          }),
        };
      })
    );
  };

  const handleUpdateSet = (
    exerciseIdx: number,
    setId: string,
    field: 'weightKg' | 'reps',
    value: number
  ) => {
    const safeVal = Math.max(0, Math.min(field === 'weightKg' ? 600 : 120, value || 0));
    setDrafts((prev) =>
      prev.map((ex, i) => {
        if (i !== exerciseIdx) return ex;
        return {
          ...ex,
          sets: ex.sets.map((s) => (s.id === setId ? { ...s, [field]: safeVal } : s)),
        };
      })
    );
  };

  const handleAddSet = (exerciseIdx: number) => {
    setDrafts((prev) =>
      prev.map((ex, i) => {
        if (i !== exerciseIdx) return ex;
        const last = ex.sets[ex.sets.length - 1];
        const def = EXERCISE_BY_ID[ex.exerciseId];
        return {
          ...ex,
          sets: [
            ...ex.sets,
            {
              id: `${ex.exerciseId}_${Date.now()}_${ex.sets.length}`,
              weightKg: last?.weightKg ?? def?.defaultWeightKg ?? 20,
              reps: last?.reps ?? def?.defaultReps ?? 10,
              done: false,
            },
          ],
        };
      })
    );
  };

  const handleRemoveSet = (exerciseIdx: number, setId: string) => {
    setDrafts((prev) =>
      prev.map((ex, i) => {
        if (i !== exerciseIdx) return ex;
        if (ex.sets.length <= 1) return ex;
        return { ...ex, sets: ex.sets.filter((s) => s.id !== setId) };
      })
    );
  };

  const handleRemoveExercise = (exerciseIdx: number) => {
    setDrafts((prev) => prev.filter((_, i) => i !== exerciseIdx));
  };

  const handleAddExercise = (exerciseId: string) => {
    const ex = EXERCISE_BY_ID[exerciseId];
    if (!ex) return;
    setDrafts((prev) => [
      ...prev,
      {
        exerciseId,
        sets: Array.from({ length: ex.defaultSets }, (_, i) => ({
          id: `${exerciseId}_${Date.now()}_${i}`,
          weightKg: ex.defaultWeightKg,
          reps: ex.defaultReps,
          done: false,
        })),
      },
    ]);
    setPickerOpen(false);
    setSearchTerm('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim().slice(0, SCHEMA_LIMITS.workoutTitleMax);
    if (cleanTitle.length < 2) {
      setError('Enter a session title of at least 2 characters.');
      return;
    }

    if (mode === 'guided') {
      if (guidedStats.doneSets === 0) {
        setError('Check off at least one completed set before saving.');
        return;
      }
      const encodedNotes = encodeWorkoutSummary(drafts, notes);
      setError('');
      await onSubmit({
        title: cleanTitle,
        discipline,
        durationMinutes: computedMinutes,
        rpe,
        notes: encodedNotes,
      });
      return;
    }

    if (durationMinutes < 5 || durationMinutes > 360) {
      setError('Duration must be between 5 and 360 minutes.');
      return;
    }
    setError('');
    await onSubmit({
      title: cleanTitle,
      discipline,
      durationMinutes,
      rpe,
      notes: notes.trim().slice(0, SCHEMA_LIMITS.workoutNotesMax),
    });
  };

  const formatRest = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="log-workout-heading"
    >
      <div className="w-full max-w-2xl max-h-[92vh] bg-[#10121C] border border-white/15 rounded-2xl flex flex-col overflow-hidden shadow-2xl">
        {/* Sticky Header */}
        <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <h2
              id="log-workout-heading"
              className="font-display text-xl sm:text-2xl font-bold text-white truncate"
            >
              Active Ranked Workout
            </h2>
            <p className="text-xs text-[#9AA4B8]">
              Log sets to calculate volume, PR 1RM ranks, and muscle readiness.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="h-9 w-9 flex items-center justify-center rounded-xl border border-white/10 text-[#9AA4B8] hover:text-white transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <form id="workout-logger-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* Mode Switch + Rest Timer Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="inline-flex p-1 bg-[#07080D] border border-white/10 rounded-xl self-start">
              <button
                type="button"
                onClick={() => setMode('guided')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors inline-flex items-center gap-1.5 ${
                  mode === 'guided' ? 'bg-[#5B7CFF] text-white' : 'text-[#9AA4B8] hover:text-white'
                }`}
              >
                <Dumbbell className="w-3.5 h-3.5" />
                <span>Set-by-Set</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('quick')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                  mode === 'quick' ? 'bg-[#5B7CFF] text-white' : 'text-[#9AA4B8] hover:text-white'
                }`}
              >
                Quick Session
              </button>
            </div>

            {mode === 'guided' && (
              <div className="flex items-center gap-2 bg-[#07080D] border border-white/10 rounded-xl px-3 py-1.5">
                <Timer className="w-3.5 h-3.5 text-[#7C9BFF]" />
                {restRemaining > 0 ? (
                  <>
                    <span className="font-mono text-xs font-bold text-white tabular-nums">
                      Rest {formatRest(restRemaining)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setRestRemaining(0)}
                      className="text-[10px] font-medium text-[#9AA4B8] hover:text-white underline"
                    >
                      Skip
                    </button>
                  </>
                ) : (
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] text-[#9AA4B8] mr-1">Rest:</span>
                    {REST_PRESETS.map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => setRestDuration(sec)}
                        className={`px-1.5 py-0.5 rounded text-[10px] font-mono transition-colors ${
                          restDuration === sec
                            ? 'bg-[#5B7CFF]/25 text-[#9AB2FF]'
                            : 'text-[#9AA4B8] hover:text-white'
                        }`}
                      >
                        {sec}s
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Workout Title & Discipline */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-7">
              <label htmlFor="session-title" className="block text-[11px] font-medium text-[#9AA4B8] mb-1">
                Workout Title
              </label>
              <input
                id="session-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={SCHEMA_LIMITS.workoutTitleMax}
                placeholder="e.g. Push Power Day"
                className="w-full h-10 px-3 bg-[#07080D] border border-white/10 rounded-xl text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#5B7CFF]"
              />
            </div>
            <div className="sm:col-span-5">
              <label htmlFor="session-discipline" className="block text-[11px] font-medium text-[#9AA4B8] mb-1">
                Discipline
              </label>
              <select
                id="session-discipline"
                value={discipline}
                onChange={(e) => setDiscipline(e.target.value as WorkoutDiscipline)}
                className="w-full h-10 px-3 bg-[#07080D] border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-[#5B7CFF]"
              >
                {DISCIPLINES.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {mode === 'guided' ? (
            <div className="space-y-3">
              {/* Live Session Telemetry Strip */}
              <div className="grid grid-cols-3 gap-2">
                <div className="bg-[#07080D] border border-white/[0.06] rounded-xl px-3 py-2">
                  <span className="text-[10px] text-[#9AA4B8] block">Sets Completed</span>
                  <span className="font-mono text-sm font-bold text-white tabular-nums">
                    {guidedStats.doneSets} sets
                  </span>
                </div>
                <div className="bg-[#07080D] border border-white/[0.06] rounded-xl px-3 py-2">
                  <span className="text-[10px] text-[#9AA4B8] block">Total Volume</span>
                  <span className="font-mono text-sm font-bold text-white tabular-nums">
                    {guidedStats.totalVolumeKg.toLocaleString()} kg
                  </span>
                </div>
                <div className="bg-[#07080D] border border-white/[0.06] rounded-xl px-3 py-2">
                  <span className="text-[10px] text-[#9AA4B8] block">Est. Duration</span>
                  <span className="font-mono text-sm font-bold text-white tabular-nums">
                    {computedMinutes} min
                  </span>
                </div>
              </div>

              {/* Exercise Cards */}
              {drafts.map((draft, exIdx) => {
                const ex = EXERCISE_BY_ID[draft.exerciseId];
                if (!ex) return null;
                let bestE1Rm = 0;
                for (const s of draft.sets) {
                  if (s.reps > 0) {
                    const e1 = computeE1Rm(s.weightKg, s.reps, ex.isBodyweight);
                    if (e1 > bestE1Rm) bestE1Rm = e1;
                  }
                }
                const projectedRating = getExerciseRating(ex, bestE1Rm);
                const projectedRank = getRankDetails(projectedRating);
                const muscleLabel = MUSCLE_BY_ID[ex.primaryMuscle]?.label ?? ex.primaryMuscle;

                return (
                  <div
                    key={`${draft.exerciseId}_${exIdx}`}
                    className="bg-[#07080D] border border-white/[0.08] rounded-xl p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <RankBadge
                          tier={projectedRank.tier.name}
                          division={projectedRank.division}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <h4 className="text-sm font-semibold text-white truncate">
                            {ex.name}
                          </h4>
                          <span className="text-[11px] text-[#9AA4B8]">
                            {muscleLabel} · {ex.equipment} ·{' '}
                            <span className={projectedRank.tier.textClass}>
                              {projectedRank.label}
                            </span>
                            {bestE1Rm > 0 && !ex.isCardio && (
                              <span className="font-mono tabular-nums"> · e1RM {bestE1Rm}kg</span>
                            )}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveExercise(exIdx)}
                        aria-label={`Remove ${ex.name}`}
                        className="p-1.5 rounded-lg text-neutral-500 hover:text-rose-400 hover:bg-white/5 transition-colors shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Sets Table */}
                    <div className="space-y-1.5">
                      <div className="grid grid-cols-12 gap-2 text-[10px] font-medium text-[#9AA4B8] px-1">
                        <span className="col-span-2">Set</span>
                        <span className="col-span-4">{ex.isBodyweight ? 'Added (kg)' : 'Weight (kg)'}</span>
                        <span className="col-span-3">{ex.isCardio ? 'Minutes' : 'Reps'}</span>
                        <span className="col-span-3 text-right">Done</span>
                      </div>

                      {draft.sets.map((set, setIdx) => (
                        <div
                          key={set.id}
                          className={`grid grid-cols-12 gap-2 items-center px-1 py-1 rounded-lg transition-colors ${
                            set.done ? 'bg-emerald-500/10' : ''
                          }`}
                        >
                          <div className="col-span-2 flex items-center gap-1">
                            <span className="font-mono text-xs font-semibold text-white tabular-nums">
                              {setIdx + 1}
                            </span>
                            {draft.sets.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleRemoveSet(exIdx, set.id)}
                                aria-label="Remove set"
                                className="text-neutral-600 hover:text-rose-400 text-[10px]"
                              >
                                ×
                              </button>
                            )}
                          </div>
                          <div className="col-span-4">
                            <input
                              type="number"
                              min={0}
                              max={600}
                              step="2.5"
                              value={set.weightKg}
                              onChange={(e) =>
                                handleUpdateSet(exIdx, set.id, 'weightKg', Number(e.target.value))
                              }
                              className="w-full h-8 px-2 bg-[#10121C] border border-white/10 rounded-lg font-mono text-xs text-white tabular-nums focus:outline-none focus:border-[#5B7CFF]"
                            />
                          </div>
                          <div className="col-span-3">
                            <input
                              type="number"
                              min={1}
                              max={120}
                              value={set.reps}
                              onChange={(e) =>
                                handleUpdateSet(exIdx, set.id, 'reps', Number(e.target.value))
                              }
                              className="w-full h-8 px-2 bg-[#10121C] border border-white/10 rounded-lg font-mono text-xs text-white tabular-nums focus:outline-none focus:border-[#5B7CFF]"
                            />
                          </div>
                          <div className="col-span-3 flex justify-end">
                            <button
                              type="button"
                              onClick={() => handleToggleSetDone(exIdx, set.id)}
                              aria-label={`Mark set ${setIdx + 1} complete`}
                              className={`h-8 w-10 rounded-lg border flex items-center justify-center transition-colors ${
                                set.done
                                  ? 'bg-emerald-500 border-emerald-400 text-white'
                                  : 'bg-[#10121C] border-white/15 text-[#9AA4B8] hover:border-[#5B7CFF] hover:text-white'
                              }`}
                            >
                              <Check className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleAddSet(exIdx)}
                      className="w-full h-8 rounded-lg border border-dashed border-white/15 hover:border-[#5B7CFF]/60 text-[11px] font-medium text-[#9AA4B8] hover:text-white inline-flex items-center justify-center gap-1 transition-colors"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Add Set</span>
                    </button>
                  </div>
                );
              })}

              {/* Add Exercise Library Picker */}
              {!pickerOpen ? (
                <button
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  className="w-full h-10 rounded-xl bg-[#161927] hover:bg-[#1E2338] border border-white/10 text-xs font-semibold text-white inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <Plus className="w-4 h-4 text-[#7C9BFF]" />
                  <span>Add Exercise from Library</span>
                </button>
              ) : (
                <div className="bg-[#07080D] border border-[#5B7CFF]/40 rounded-xl p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-white">Exercise Library</span>
                    <button
                      type="button"
                      onClick={() => setPickerOpen(false)}
                      className="text-[11px] text-[#9AA4B8] hover:text-white"
                    >
                      Close
                    </button>
                  </div>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-[#9AA4B8] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Search barbell, squat, curl, cable..."
                      className="w-full h-9 pl-8 pr-3 bg-[#10121C] border border-white/10 rounded-lg text-xs text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#5B7CFF]"
                    />
                  </div>
                  <div className="flex gap-1 overflow-x-auto pb-1">
                    <button
                      type="button"
                      onClick={() => setMuscleFilter('all')}
                      className={`px-2 py-1 rounded-md text-[10px] font-medium whitespace-nowrap shrink-0 ${
                        muscleFilter === 'all' ? 'bg-[#5B7CFF] text-white' : 'bg-[#10121C] text-[#9AA4B8]'
                      }`}
                    >
                      All
                    </button>
                    {MUSCLES.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setMuscleFilter(m.id)}
                        className={`px-2 py-1 rounded-md text-[10px] font-medium whitespace-nowrap shrink-0 ${
                          muscleFilter === m.id
                            ? 'bg-[#5B7CFF] text-white'
                            : 'bg-[#10121C] text-[#9AA4B8]'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                  <div className="max-h-44 overflow-y-auto divide-y divide-white/[0.06]">
                    {filteredLibrary.map((ex) => (
                      <button
                        key={ex.id}
                        type="button"
                        onClick={() => handleAddExercise(ex.id)}
                        className="w-full py-2 px-1 flex items-center justify-between text-left hover:bg-white/5 rounded-lg transition-colors"
                      >
                        <div>
                          <span className="text-xs font-medium text-white block">{ex.name}</span>
                          <span className="text-[10px] text-[#9AA4B8]">
                            {MUSCLE_BY_ID[ex.primaryMuscle]?.label} · {ex.equipment}
                          </span>
                        </div>
                        <Plus className="w-3.5 h-3.5 text-[#7C9BFF]" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="session-duration" className="block text-xs font-medium text-[#9AA4B8] mb-1.5">
                  Duration (Minutes)
                </label>
                <input
                  id="session-duration"
                  type="number"
                  min={5}
                  max={360}
                  value={durationMinutes}
                  onChange={(e) =>
                    setDurationMinutes(Math.max(5, Math.min(360, Number(e.target.value) || 5)))
                  }
                  className="w-full h-11 px-3.5 bg-[#07080D] border border-white/10 rounded-xl text-sm font-mono tabular-nums text-white focus:outline-none focus:border-[#5B7CFF]"
                />
              </div>
              <div className="flex flex-col justify-center text-xs text-[#9AA4B8]">
                <span className="block font-medium text-white">Fast Ranked Log</span>
                <span>Ideal for runs, cycling, erg blocks, or mobility resets.</span>
              </div>
            </div>
          )}

          {/* Effort Slider & Optional Note */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-1">
            <div className="sm:col-span-5">
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="session-rpe" className="text-[11px] font-medium text-[#9AA4B8]">
                  Session Effort (RPE)
                </label>
                <span className="font-mono text-xs font-semibold text-[#7C9BFF] tabular-nums">
                  {rpe} / 10
                </span>
              </div>
              <input
                id="session-rpe"
                type="range"
                min={1}
                max={10}
                value={rpe}
                onChange={(e) => setRpe(Number(e.target.value))}
                className="w-full h-9 accent-[#5B7CFF] cursor-pointer"
              />
            </div>
            <div className="sm:col-span-7">
              <label htmlFor="session-notes" className="block text-[11px] font-medium text-[#9AA4B8] mb-1">
                Notes (Optional)
              </label>
              <input
                id="session-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                maxLength={mode === 'guided' ? 70 : SCHEMA_LIMITS.workoutNotesMax}
                placeholder="PR feel, form cue, or energy..."
                className="w-full h-9 px-3 bg-[#07080D] border border-white/10 rounded-xl text-xs text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#5B7CFF]"
              />
            </div>
          </div>

          {error && <p className="text-xs text-rose-400">{error}</p>}
        </form>

        {/* Sticky Footer */}
        <div className="px-5 py-3.5 border-t border-white/[0.08] bg-[#0B0D16] flex items-center justify-between gap-4 shrink-0">
          <div>
            <span className="text-[11px] text-[#9AA4B8] block">Projected Rank Reward</span>
            <span className="font-mono text-base sm:text-lg font-bold text-[#7C9BFF] tabular-nums">
              +{estimatedXp} XP{' '}
              <span className="text-xs font-medium text-[#9AA4B8]">
                (+{estimatedRatingGain} rating)
              </span>
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-xl border border-white/10 text-xs sm:text-sm font-medium text-[#9AA4B8] hover:text-white transition-colors whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="workout-logger-form"
              disabled={submitting}
              className="h-10 px-5 rounded-xl bg-[#5B7CFF] hover:bg-[#496BFF] disabled:opacity-50 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
            >
              {submitting ? 'Saving...' : 'Finish & Save'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
