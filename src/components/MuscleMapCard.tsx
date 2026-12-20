import { useMemo, useState } from 'react';
import { Dumbbell, Play } from 'lucide-react';
import { WorkoutLog } from '../types/ironline';
import { getRankDetails } from '../utils/season';
import {
  computeExerciseRecords,
  computeMuscleStats,
  EXERCISES,
  MUSCLES,
  MuscleGroupId,
} from '../utils/exercises';
import { RankBadge } from './RankBadge';
import { BodyColorMode, BodyMap3D } from './BodyMap3D';

interface MuscleMapCardProps {
  workouts: WorkoutLog[];
  weekKey: string;
  onQuickLog: (
    title: string,
    discipline: WorkoutLog['discipline'],
    minutes: number,
    exerciseIds?: string[]
  ) => void;
}

const MUSCLE_LABELS = Object.fromEntries(
  MUSCLES.map((m) => [m.id, m.label])
) as Record<MuscleGroupId, string>;

export function MuscleMapCard({ workouts, weekKey, onQuickLog }: MuscleMapCardProps) {
  const [selectedId, setSelectedId] = useState<MuscleGroupId>('chest');
  const [colorMode, setColorMode] = useState<BodyColorMode>('readiness');

  const statsByMuscle = useMemo(
    () => computeMuscleStats(workouts, weekKey),
    [workouts, weekKey]
  );

  const exerciseRecords = useMemo(
    () => computeExerciseRecords(workouts),
    [workouts]
  );

  const muscleColors = useMemo(() => {
    const out = {} as Record<MuscleGroupId, string>;
    for (const m of MUSCLES) {
      const st = statsByMuscle[m.id];
      if (colorMode === 'rank') {
        const rank = getRankDetails(st.rating);
        out[m.id] = st.rating === 0 ? '#27304A' : rank.tier.color;
      } else {
        out[m.id] =
          st.status === 'Ready'
            ? '#10B981'
            : st.status === 'Recovering'
            ? '#F59E0B'
            : '#F43F5E';
      }
    }
    return out;
  }, [statsByMuscle, colorMode]);

  const selectedMeta = MUSCLES.find((m) => m.id === selectedId) ?? MUSCLES[0];
  const selectedStat = statsByMuscle[selectedMeta.id];
  const selectedRank = getRankDetails(selectedStat.rating);

  const muscleExercises = useMemo(
    () => EXERCISES.filter((ex) => ex.primaryMuscle === selectedId).slice(0, 4),
    [selectedId]
  );

  return (
    <div className="bg-[#10121C] border border-white/[0.08] rounded-2xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-white/[0.08]">
        <div>
          <h3 className="text-base font-semibold text-white">
            3D Body Readiness &amp; Muscle Ranks
          </h3>
          <p className="text-xs text-[#9AA4B8]">
            Rotate the 3D athlete model and tap any muscle to inspect its rank, recovery, and exercises.
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-[#9AA4B8]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            Ready
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-400" />
            Recovering
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-rose-400" />
            Fatigued
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
        {/* Interactive Rotatable 3D Athlete Body */}
        <div className="md:col-span-6 space-y-2.5">
          <BodyMap3D
            selectedId={selectedId}
            colorMode={colorMode}
            muscleColors={muscleColors}
            muscleLabels={MUSCLE_LABELS}
            onSelectMuscle={setSelectedId}
            onColorModeChange={setColorMode}
          />
          <div className="flex flex-wrap gap-1.5">
            {MUSCLES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedId(m.id)}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-lg border transition-colors whitespace-nowrap ${
                  selectedId === m.id
                    ? 'bg-[#181B2A] border-[#5B7CFF]/60 text-white'
                    : 'bg-[#07080D] border-white/[0.06] text-[#9AA4B8] hover:text-white'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {/* Selected Muscle Inspector + Liftoff Exercise Ranks */}
        <div className="md:col-span-6 space-y-4">
          <div className="bg-[#07080D] border border-white/[0.08] rounded-xl p-4 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <RankBadge
                  tier={selectedRank.tier.name}
                  division={selectedRank.division}
                  size="md"
                />
                <div className="min-w-0">
                  <h4 className="text-base font-bold text-white truncate">
                    {selectedMeta.label}
                  </h4>
                  <span className={`text-xs font-semibold ${selectedRank.tier.textClass}`}>
                    {selectedRank.label} · {selectedStat.rating} rating
                  </span>
                </div>
              </div>
              <span
                className={`text-xs font-semibold ${
                  selectedStat.status === 'Ready'
                    ? 'text-emerald-400'
                    : selectedStat.status === 'Recovering'
                    ? 'text-amber-300'
                    : 'text-rose-400'
                }`}
              >
                {selectedStat.status}
              </span>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#9AA4B8]">Recovery Readiness</span>
                <span className="font-mono font-semibold text-white tabular-nums">
                  {selectedStat.readiness}%
                </span>
              </div>
              <div className="w-full h-2 bg-[#161927] rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    selectedStat.status === 'Ready'
                      ? 'bg-emerald-400'
                      : selectedStat.status === 'Recovering'
                      ? 'bg-amber-400'
                      : 'bg-rose-400'
                  }`}
                  style={{ width: `${selectedStat.readiness}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="bg-[#10121C] border border-white/[0.06] rounded-lg px-2.5 py-2">
                <span className="text-[10px] text-[#9AA4B8] block">Weekly Load</span>
                <span className="font-mono text-xs font-bold text-white tabular-nums">
                  {selectedStat.minutes}m
                </span>
              </div>
              <div className="bg-[#10121C] border border-white/[0.06] rounded-lg px-2.5 py-2">
                <span className="text-[10px] text-[#9AA4B8] block">Volume</span>
                <span className="font-mono text-xs font-bold text-white tabular-nums">
                  {selectedStat.volumeKg > 0 ? `${Math.round(selectedStat.volumeKg)}kg` : '0kg'}
                </span>
              </div>
              <div className="bg-[#10121C] border border-white/[0.06] rounded-lg px-2.5 py-2">
                <span className="text-[10px] text-[#9AA4B8] block">Sessions</span>
                <span className="font-mono text-xs font-bold text-white tabular-nums">
                  {selectedStat.sessions}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                onQuickLog(
                  selectedMeta.sampleWorkout,
                  selectedMeta.sampleDiscipline,
                  selectedMeta.sampleMinutes,
                  selectedMeta.starterExercises
                )
              }
              className="w-full h-10 bg-[#5B7CFF] hover:bg-[#4969F5] text-white text-xs font-semibold rounded-xl inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Dumbbell className="w-3.5 h-3.5" />
              <span>Start {selectedMeta.label} Workout</span>
            </button>
          </div>

          {/* Liftoff Exercise PR & Rank List for Selected Muscle */}
          <div className="bg-[#07080D] border border-white/[0.08] rounded-xl p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white">
                {selectedMeta.label} Exercises &amp; PR Ranks
              </span>
              <span className="text-[10px] text-[#9AA4B8]">Tap to log sets</span>
            </div>

            <div className="space-y-2">
              {muscleExercises.map((ex) => {
                const rec = exerciseRecords[ex.id];
                const rank = getRankDetails(rec?.rating ?? 0);
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() =>
                      onQuickLog(ex.name, ex.discipline, 30, [ex.id])
                    }
                    className="w-full px-3 py-2.5 bg-[#10121C] hover:bg-[#161927] border border-white/[0.06] hover:border-[#5B7CFF]/45 rounded-xl flex items-center justify-between gap-2.5 text-left transition-colors group"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <RankBadge
                        tier={rank.tier.name}
                        division={rank.division}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <span className="text-xs font-semibold text-white block truncate">
                          {ex.name}
                        </span>
                        <span className="text-[10px] text-[#9AA4B8] font-mono tabular-nums">
                          {rec
                            ? `Best e1RM: ${rec.bestE1RmKg}kg · ${rank.label}`
                            : `${ex.equipment} · Unranked`}
                        </span>
                      </div>
                    </div>
                    <Play className="w-3.5 h-3.5 text-[#7C9BFF] shrink-0 group-hover:translate-x-0.5 transition-transform" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
