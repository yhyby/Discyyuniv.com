import { Trash2, Dumbbell } from 'lucide-react';
import { DailyLog, WorkoutLog } from '../types/ironline';
import { parseWorkoutSummary } from '../utils/exercises';
import { parseGoalSummary } from '../utils/goals';
import { parseStreakBonusNote } from '../utils/streak';
import { WeeklyPulseChart } from './WeeklyPulseChart';

interface HistoryPanelProps {
  workouts: WorkoutLog[];
  dailyLogs: DailyLog[];
  isSignedIn: boolean;
  onSignIn: () => void;
  onOpenLogModal: () => void;
  onDeleteWorkout: (workout: WorkoutLog) => Promise<void>;
}

export function HistoryPanel({
  workouts,
  dailyLogs,
  isSignedIn,
  onSignIn,
  onOpenLogModal,
  onDeleteWorkout,
}: HistoryPanelProps) {
  const recentDays = Array.from({ length: 7 }).map((_, idx) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - idx));
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const label = d.toLocaleDateString('en-US', { weekday: 'short' });
    const log = dailyLogs.find((item) => item.dateKey === key);
    return {
      key,
      label,
      dayNum: d.getDate(),
      count: log?.completedIds.length ?? 0,
      xp: log?.earnedXp ?? 0,
      perfect: log?.perfectDay ?? false,
    };
  });

  const heatmapDays = Array.from({ length: 28 }).map((_, idx) => {
    const d = new Date();
    d.setDate(d.getDate() - (27 - idx));
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const log = dailyLogs.find((item) => item.dateKey === key);
    return {
      key,
      label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      xp: log?.earnedXp ?? 0,
      count: log?.completedIds.length ?? 0,
      perfect: log?.perfectDay ?? false,
    };
  });

  const bestSessionXp = workouts.reduce(
    (max, w) => (w.notes?.startsWith('[GOALCHECK:') ? max : Math.max(max, w.xpEarned)),
    0
  );
  const longestSession = workouts.reduce((max, w) => Math.max(max, w.durationMinutes), 0);
  const totalHours = (workouts.reduce((sum, w) => sum + w.durationMinutes, 0) / 60).toFixed(1);
  const perfectDays = dailyLogs.filter((l) => l.perfectDay).length;
  const peakDayXp = dailyLogs.reduce((max, l) => Math.max(max, l.earnedXp), 0);
  const totalLiftedKg = workouts.reduce((sum, w) => {
    const parsed = parseWorkoutSummary(w.notes);
    return sum + (parsed?.totalVolumeKg ?? 0);
  }, 0);
  const avgRpe =
    workouts.length > 0
      ? (workouts.reduce((sum, w) => sum + w.rpe, 0) / workouts.length).toFixed(1)
      : '—';

  if (!isSignedIn) {
    return (
      <section className="bg-[#10121C] border border-white/[0.08] rounded-2xl p-10 text-center space-y-4">
        <Dumbbell className="w-7 h-7 text-[#7C9BFF] mx-auto" />
        <h2 className="font-display text-2xl font-bold text-white">
          Your Training &amp; Consistency Ledger
        </h2>
        <p className="text-sm text-[#9AA4B8] max-w-md mx-auto">
          Sign in to sync your 7-day quest streak, workout sessions, and Liftoff rank progression across devices.
        </p>
        <button
          type="button"
          onClick={onSignIn}
          className="h-10 px-5 bg-[#5B7CFF] hover:bg-[#4969F5] text-white text-sm font-semibold rounded-xl transition-colors whitespace-nowrap"
        >
          Sign In with Google
        </button>
      </section>
    );
  }

  return (
    <section className="space-y-8">
      <div className="space-y-4">
        <div className="flex items-end justify-between gap-4 pb-4 border-b border-white/[0.08]">
          <div>
            <p className="text-xs text-[#9AA4B8]">Rolling 28-Day Discipline Window</p>
            <h2 className="font-display text-3xl font-bold text-white tracking-tight">
              Consistency &amp; Training Log
            </h2>
          </div>
          <button
            type="button"
            onClick={onOpenLogModal}
            className="h-10 px-4 bg-[#5B7CFF] hover:bg-[#4969F5] text-white text-sm font-semibold rounded-xl transition-colors whitespace-nowrap"
          >
            Log Session
          </button>
        </div>

        {/* Personal Records & Milestones Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: 'Best Workout', value: `+${bestSessionXp} XP` },
            { label: 'Longest Block', value: `${longestSession}m` },
            {
              label: 'Lifted Volume',
              value:
                totalLiftedKg >= 1000
                  ? `${(totalLiftedKg / 1000).toFixed(1)}t`
                  : totalLiftedKg > 0
                  ? `${totalLiftedKg}kg`
                  : `${totalHours}h`,
            },
            { label: 'Perfect Days', value: `${perfectDays}` },
            { label: 'Peak Day XP', value: `${peakDayXp}` },
            { label: 'Avg Effort', value: avgRpe === '—' ? '—' : `${avgRpe}/10` },
          ].map((stat) => (
            <div
              key={stat.label}
              className="bg-[#10121C] border border-white/[0.08] rounded-xl p-3.5 space-y-1"
            >
              <span className="text-[11px] text-[#9AA4B8] block">{stat.label}</span>
              <span className="font-mono text-lg font-bold text-white tabular-nums block">
                {stat.value}
              </span>
            </div>
          ))}
        </div>

        <WeeklyPulseChart dailyLogs={dailyLogs} workouts={workouts} />

        {/* 28-Day Consistency Heatmap */}
        <div className="bg-[#10121C] border border-white/[0.08] rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-white">28-Day Consistency Heatmap</h3>
            <div className="flex items-center gap-1.5 text-[10px] text-[#9AA4B8]">
              <span>Rest</span>
              <span className="w-2.5 h-2.5 rounded-sm bg-[#161927]" />
              <span className="w-2.5 h-2.5 rounded-sm bg-[#5B7CFF]/45" />
              <span className="w-2.5 h-2.5 rounded-sm bg-[#5B7CFF]" />
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-400" />
              <span>Perfect</span>
            </div>
          </div>
          <div className="grid grid-cols-7 gap-2">
            {heatmapDays.map((d) => (
              <div
                key={d.key}
                title={`${d.label}: ${d.count} quests · ${d.xp} XP`}
                className={`h-9 rounded-lg border flex items-center justify-center font-mono text-[10px] tabular-nums transition-colors ${
                  d.perfect
                    ? 'bg-emerald-500/25 border-emerald-400/50 text-emerald-200'
                    : d.xp >= 90
                    ? 'bg-[#5B7CFF]/45 border-[#5B7CFF]/60 text-white'
                    : d.count > 0
                    ? 'bg-[#5B7CFF]/20 border-[#5B7CFF]/35 text-[#C7D4FF]'
                    : 'bg-[#07080D] border-white/[0.06] text-[#9AA4B8]/50'
                }`}
              >
                {d.xp > 0 ? d.xp : '·'}
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-7 gap-2 sm:gap-2.5">
          {recentDays.map((day) => (
            <div
              key={day.key}
              className={`p-2.5 sm:p-3 rounded-xl border text-center space-y-1 ${
                day.perfect
                  ? 'bg-emerald-500/10 border-emerald-500/30'
                  : day.count > 0
                  ? 'bg-[#5B7CFF]/12 border-[#5B7CFF]/35'
                  : 'bg-[#10121C] border-white/[0.08]'
              }`}
            >
              <span className="text-xs text-[#9AA4B8] block">{day.label}</span>
              <span className="font-mono text-lg font-bold text-white tabular-nums block">
                {day.dayNum}
              </span>
              <span
                className={`font-mono text-xs tabular-nums block ${
                  day.perfect
                    ? 'text-emerald-400'
                    : day.count > 0
                    ? 'text-[#7C9BFF]'
                    : 'text-neutral-500'
                }`}
              >
                {day.count > 0 ? `${day.count} done` : 'Rest'}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-[#10121C] border border-white/[0.08] rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between">
          <h3 className="text-base font-semibold text-white">Verified Training Sessions</h3>
          <span className="font-mono text-xs text-[#9AA4B8] tabular-nums">
            {workouts.length} logged
          </span>
        </div>

        {workouts.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm font-medium text-white">No workouts logged yet</p>
            <p className="text-xs text-[#9AA4B8]">
              Record your first strength, endurance, or conditioning session to earn weekly rating points.
            </p>
            <button
              type="button"
              onClick={onOpenLogModal}
              className="h-10 px-4 bg-[#161927] hover:bg-[#1E2235] border border-white/10 text-white text-sm font-medium rounded-xl transition-colors"
            >
              Log First Entry
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] text-xs font-medium text-[#9AA4B8]">
                  <th className="py-3 px-4">Session</th>
                  <th className="py-3 px-4">Discipline</th>
                  <th className="py-3 px-4 text-right">Duration</th>
                  <th className="py-3 px-4 text-right">RPE</th>
                  <th className="py-3 px-4 text-right">XP Earned</th>
                  <th className="py-3 px-4 w-14 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05] text-sm">
                {workouts.map((item) => (
                  <tr key={item.id} className="h-12 hover:bg-white/[0.03]">
                    <td className="py-2.5 px-4">
                      <div className="font-medium text-white truncate max-w-xs">{item.title}</div>
                      {item.notes && (() => {
                        const streakBonus = parseStreakBonusNote(item.notes);
                        if (streakBonus) {
                          return (
                            <div className="text-xs text-amber-300/95 truncate max-w-xs">
                              {streakBonus.label}
                            </div>
                          );
                        }
                        const goal = parseGoalSummary(item.notes);
                        if (goal) {
                          return (
                            <div className="text-xs text-emerald-300/90 truncate max-w-xs">
                              {goal.label}
                            </div>
                          );
                        }
                        const parsed = parseWorkoutSummary(item.notes);
                        if (parsed) {
                          const exPreview = parsed.exercises
                            .slice(0, 3)
                            .map((ex) => ex.name)
                            .join(', ');
                          return (
                            <div className="text-xs text-[#9AA4B8] truncate max-w-xs">
                              {parsed.totalSets} sets · {parsed.totalVolumeKg.toLocaleString()}kg
                              {exPreview ? ` · ${exPreview}` : ''}
                              {parsed.userNote ? ` — ${parsed.userNote}` : ''}
                            </div>
                          );
                        }
                        return (
                          <div className="text-xs text-[#9AA4B8] truncate max-w-xs">
                            {item.notes}
                          </div>
                        );
                      })()}
                    </td>
                    <td className="py-2.5 px-4 capitalize text-xs text-[#9AA4B8]">
                      {item.discipline}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#F4F6FB]">
                      {item.durationMinutes}m
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#9AA4B8]">
                      {item.rpe}/10
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold">
                      {item.notes?.startsWith('[GOALCHECK:') ? (
                        <span className="text-amber-300/90 text-xs">Streak</span>
                      ) : (
                        <span className="text-[#7C9BFF]">+{item.xpEarned}</span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteWorkout(item)}
                        aria-label={`Delete ${item.title}`}
                        className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-[#9AA4B8] hover:text-rose-400 hover:bg-white/5 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
