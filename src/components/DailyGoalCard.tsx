import { useEffect, useMemo, useState } from 'react';
import { Check, Flame, SlidersHorizontal, Target, Trophy } from 'lucide-react';
import { WorkoutLog } from '../types/ironline';
import { getDateKey, getRatingGain } from '../utils/season';
import {
  calculateGoalXp,
  computeGoalStreak,
  DailyGoalDefinition,
  getGoalLevelFromXp,
  GOAL_PRESETS,
  GOAL_STREAK_REQUIRED,
  GOAL_TARGETS_META,
} from '../utils/goals';

interface DailyGoalCardProps {
  workouts: WorkoutLog[];
  weeklyPoints: number;
  totalPoints: number;
  isSignedIn: boolean;
  onSignIn: () => void;
  onCompleteGoal: (goal: DailyGoalDefinition) => Promise<void>;
}

type GoalProgress = Record<keyof DailyGoalDefinition['targets'], number>;

const ZERO_PROGRESS: GoalProgress = {
  pushups: 0,
  situps: 0,
  squats: 0,
  runKm: 0,
};

const STORAGE_GOAL_KEY = 'discyy_selected_goal_v1';
const STORAGE_PROG_PREFIX = 'discyy_goal_prog_v1_';

export function DailyGoalCard({
  workouts,
  weeklyPoints,
  totalPoints,
  isSignedIn,
  onSignIn,
  onCompleteGoal,
}: DailyGoalCardProps) {
  const todayKey = useMemo(() => getDateKey(), []);
  const streakState = useMemo(
    () => computeGoalStreak(workouts, todayKey),
    [workouts, todayKey]
  );

  const [selectedId, setSelectedId] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_GOAL_KEY);
      if (saved) return JSON.parse(saved).id || 'hero_100';
    } catch {
      // ignore storage errors
    }
    return 'hero_100';
  });

  const [customTargets, setCustomTargets] = useState<DailyGoalDefinition['targets']>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_GOAL_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.customTargets) return parsed.customTargets;
      }
    } catch {
      // ignore storage errors
    }
    return { pushups: 100, situps: 100, squats: 100, runKm: 10 };
  });

  const [progress, setProgress] = useState<GoalProgress>(() => {
    try {
      const raw = localStorage.getItem(`${STORAGE_PROG_PREFIX}${todayKey}`);
      if (raw) return { ...ZERO_PROGRESS, ...JSON.parse(raw) };
    } catch {
      // ignore storage errors
    }
    return ZERO_PROGRESS;
  });

  const [pickerOpen, setPickerOpen] = useState(false);
  const [claiming, setClaiming] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_GOAL_KEY,
        JSON.stringify({ id: selectedId, customTargets })
      );
    } catch {
      // ignore storage errors
    }
  }, [selectedId, customTargets]);

  useEffect(() => {
    try {
      localStorage.setItem(`${STORAGE_PROG_PREFIX}${todayKey}`, JSON.stringify(progress));
    } catch {
      // ignore storage errors
    }
  }, [progress, todayKey]);

  const activeGoal: DailyGoalDefinition = useMemo(() => {
    if (selectedId === 'custom') {
      const xp = calculateGoalXp(customTargets);
      const level = getGoalLevelFromXp(xp);
      return {
        id: 'custom',
        name: 'Custom Daily Goal',
        level,
        description: 'Complete 7 consecutive days to unlock XP scaled to your goal.',
        targets: customTargets,
        xpReward: xp,
        estimatedMinutes: Math.max(
          15,
          Math.min(
            180,
            Math.round(
              (customTargets.pushups + customTargets.situps + customTargets.squats) * 0.08 +
                customTargets.runKm * 4.5
            )
          )
        ),
        discipline: customTargets.runKm >= 5 ? 'endurance' : 'conditioning',
        accentClass:
          level === 'Titan'
            ? 'text-rose-300'
            : level === 'Elite'
            ? 'text-slate-100'
            : level === 'Hero'
            ? 'text-amber-300'
            : level === 'Contender'
            ? 'text-sky-300'
            : 'text-slate-300',
      };
    }
    return GOAL_PRESETS.find((g) => g.id === selectedId) ?? GOAL_PRESETS[2];
  }, [selectedId, customTargets]);

  const projectedRatingGain = useMemo(
    () => getRatingGain(weeklyPoints, totalPoints, activeGoal.xpReward),
    [weeklyPoints, totalPoints, activeGoal.xpReward]
  );

  // Next day number that today's check-in will lock in (1..7)
  const nextStreakDay = streakState.checkedInToday
    ? streakState.streakProgress
    : (streakState.streakDays % GOAL_STREAK_REQUIRED) + 1;
  const isPayoutDay = !streakState.checkedInToday && nextStreakDay === GOAL_STREAK_REQUIRED;

  const activeTargets = GOAL_TARGETS_META.filter(
    (t) => activeGoal.targets[t.key] > 0
  );

  const overallPct = useMemo(() => {
    if (activeTargets.length === 0) return 0;
    const sum = activeTargets.reduce((acc, t) => {
      const target = Math.max(1, activeGoal.targets[t.key]);
      return acc + Math.min(1, (progress[t.key] || 0) / target);
    }, 0);
    return Math.round((sum / activeTargets.length) * 100);
  }, [activeTargets, activeGoal.targets, progress]);

  const allTargetsMet = activeTargets.length > 0 && overallPct === 100;

  const bumpTarget = (key: keyof GoalProgress, delta: number, max: number) => {
    setProgress((prev) => ({
      ...prev,
      [key]: Math.max(0, Math.min(max, (prev[key] || 0) + delta)),
    }));
  };

  const setTargetFull = (key: keyof GoalProgress, target: number) => {
    setProgress((prev) => ({
      ...prev,
      [key]: prev[key] >= target ? 0 : target,
    }));
  };

  const handleClaim = async () => {
    if (!isSignedIn) {
      onSignIn();
      return;
    }
    if (!allTargetsMet || streakState.checkedInToday || claiming) return;
    setClaiming(true);
    try {
      await onCompleteGoal(activeGoal);
    } finally {
      setClaiming(false);
    }
  };

  return (
    <div className="bg-[#10121C] border border-white/[0.08] rounded-2xl p-5 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/[0.08]">
        <div className="space-y-0.5 min-w-0">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-[#7C9BFF] shrink-0" />
            <h2 className="font-display text-2xl font-bold text-white tracking-tight truncate">
              7-Day Goal Challenge
            </h2>
          </div>
          <p className="text-xs text-[#9AA4B8]">
            Hit your daily goal 7 days in a row to unlock the full{' '}
            <span className="text-white font-semibold">+{activeGoal.xpReward} XP</span> reward.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setPickerOpen((v) => !v)}
          className="h-9 px-3 bg-[#161927] hover:bg-[#1E2338] border border-white/10 rounded-xl text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#7C9BFF]" />
          <span>{pickerOpen ? 'Hide Goals' : 'Change Goal'}</span>
        </button>
      </div>

      {/* Goal Picker Drawer */}
      {pickerOpen && (
        <div className="bg-[#07080D] border border-white/[0.08] rounded-xl p-4 space-y-3">
          <span className="text-xs font-semibold text-white block">
            Select Daily Goal Difficulty (Paid After 7-Day Streak)
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {GOAL_PRESETS.map((g) => {
              const active = selectedId === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(g.id);
                    setPickerOpen(false);
                  }}
                  className={`p-3 rounded-xl border text-left transition-colors space-y-1 ${
                    active
                      ? 'bg-[#161927] border-[#5B7CFF] text-white'
                      : 'bg-[#10121C] border-white/[0.06] hover:border-white/20 text-[#C7D0E0]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-[10px] font-bold uppercase tracking-wider ${g.accentClass}`}>
                      {g.level}
                    </span>
                    <span className="font-mono text-xs font-bold text-[#7C9BFF] tabular-nums">
                      +{g.xpReward} XP
                    </span>
                  </div>
                  <span className="text-xs font-semibold text-white block truncate">
                    {g.name}
                  </span>
                  <span className="text-[10px] text-[#9AA4B8] block font-mono tabular-nums">
                    {g.targets.pushups}P · {g.targets.situps}S · {g.targets.squats}Sq · {g.targets.runKm}km
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setSelectedId('custom')}
              className={`p-3 rounded-xl border text-left transition-colors space-y-1 ${
                selectedId === 'custom'
                  ? 'bg-[#161927] border-[#5B7CFF] text-white'
                  : 'bg-[#10121C] border-dashed border-white/20 hover:border-[#5B7CFF]/60 text-[#C7D0E0]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#9AB2FF]">
                  Custom
                </span>
                <span className="font-mono text-xs font-bold text-[#7C9BFF] tabular-nums">
                  +{calculateGoalXp(customTargets)} XP
                </span>
              </div>
              <span className="text-xs font-semibold text-white block">Build Your Own</span>
              <span className="text-[10px] text-[#9AA4B8] block">
                Set exact reps &amp; running km
              </span>
            </button>
          </div>

          {selectedId === 'custom' && (
            <div className="pt-3 border-t border-white/[0.08] space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {GOAL_TARGETS_META.map((t) => (
                  <label key={t.key} className="block space-y-1">
                    <span className="text-[10px] text-[#9AA4B8] block">
                      {t.label} ({t.unit})
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={t.key === 'runKm' ? 50 : 1000}
                      step={t.key === 'runKm' ? 1 : 5}
                      value={customTargets[t.key]}
                      onChange={(e) =>
                        setCustomTargets((prev) => ({
                          ...prev,
                          [t.key]: Math.max(
                            0,
                            Math.min(t.key === 'runKm' ? 50 : 1000, Number(e.target.value) || 0)
                          ),
                        }))
                      }
                      className="w-full h-9 px-2.5 bg-[#10121C] border border-white/15 rounded-lg font-mono text-xs text-white tabular-nums focus:outline-none focus:border-[#5B7CFF]"
                    />
                  </label>
                ))}
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#9AA4B8]">
                  Difficulty Tier:{' '}
                  <strong className="text-white">
                    {getGoalLevelFromXp(calculateGoalXp(customTargets))}
                  </strong>
                </span>
                <span className="font-mono font-bold text-[#7C9BFF] tabular-nums">
                  7-Day Reward: +{calculateGoalXp(customTargets)} XP
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Active Goal Overview */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className={`text-[11px] font-bold uppercase tracking-wider ${activeGoal.accentClass}`}>
            {activeGoal.level} Level
          </span>
          <h3 className="text-base font-bold text-white">{activeGoal.name}</h3>
        </div>
        <div className="text-right">
          <span className="font-mono text-lg font-bold text-[#7C9BFF] tabular-nums block leading-tight">
            +{activeGoal.xpReward} XP
          </span>
          <span className="font-mono text-[11px] text-[#9AA4B8] tabular-nums">
            on Day 7 · +{projectedRatingGain} rating
          </span>
        </div>
      </div>

      {/* 7-Day Streak Progress Strip */}
      <div className="bg-[#07080D] border border-white/[0.08] rounded-xl p-3.5 space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-white">
            <Flame className="w-3.5 h-3.5 text-amber-400" />
            7-Day Streak Progress
          </span>
          <span className="font-mono font-bold text-amber-300 tabular-nums">
            {streakState.streakProgress} / {GOAL_STREAK_REQUIRED} days
          </span>
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {Array.from({ length: GOAL_STREAK_REQUIRED }).map((_, idx) => {
            const dayNum = idx + 1;
            const done = dayNum <= streakState.streakProgress;
            const isGoalDay = dayNum === GOAL_STREAK_REQUIRED;
            const isNext = !streakState.checkedInToday && dayNum === nextStreakDay;
            return (
              <div
                key={dayNum}
                className={`py-2 rounded-lg border text-center transition-colors ${
                  done
                    ? isGoalDay
                      ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-200'
                      : 'bg-amber-400/18 border-amber-300/50 text-amber-200'
                    : isNext
                    ? 'bg-[#5B7CFF]/15 border-[#5B7CFF]/60 text-white'
                    : 'bg-[#10121C] border-white/[0.06] text-[#9AA4B8]'
                }`}
              >
                <span className="font-mono text-[10px] font-bold block">
                  {isGoalDay ? 'D7' : `D${dayNum}`}
                </span>
                <span className="text-[9px] block opacity-85">
                  {done ? '✓' : isGoalDay ? `+${activeGoal.xpReward}` : '·'}
                </span>
              </div>
            );
          })}
        </div>
        <p className="text-[11px] text-[#9AA4B8]">
          Missing a day resets your streak to Day 0. Complete all 7 days straight to bank{' '}
          <span className="text-white font-medium">+{activeGoal.xpReward} XP</span>.
        </p>
      </div>

      {/* Overall Today Progress Bar */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-[#9AA4B8]">Today&apos;s Completion</span>
          <span className="font-mono font-semibold text-white tabular-nums">
            {streakState.checkedInToday ? '100%' : `${overallPct}%`}
          </span>
        </div>
        <div className="w-full h-2 bg-[#07080D] rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              streakState.checkedInToday || allTargetsMet ? 'bg-emerald-500' : 'bg-[#5B7CFF]'
            }`}
            style={{ width: `${streakState.checkedInToday ? 100 : overallPct}%` }}
          />
        </div>
      </div>

      {/* 4 Interactive Exercise Target Trackers */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {activeTargets.map((t) => {
          const target = activeGoal.targets[t.key];
          const done = streakState.checkedInToday
            ? target
            : Math.min(target, progress[t.key] || 0);
          const pct = Math.min(100, Math.round((done / Math.max(1, target)) * 100));
          const isComplete = done >= target;

          return (
            <div
              key={t.key}
              className={`p-3.5 rounded-xl border space-y-2.5 transition-colors ${
                isComplete
                  ? 'bg-emerald-500/10 border-emerald-400/35'
                  : 'bg-[#07080D] border-white/[0.08]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-white">{t.label}</span>
                <span
                  className={`font-mono text-xs font-bold tabular-nums ${
                    isComplete ? 'text-emerald-300' : 'text-[#C7D0E0]'
                  }`}
                >
                  {done} / {target} {t.unit}
                </span>
              </div>

              <div className="w-full h-1.5 bg-[#161927] rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    isComplete ? 'bg-emerald-400' : 'bg-[#5B7CFF]'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>

              {!streakState.checkedInToday && (
                <div className="flex items-center justify-between gap-1.5">
                  <button
                    type="button"
                    onClick={() => bumpTarget(t.key, t.step, target)}
                    className="flex-1 h-7 rounded-lg bg-[#161927] hover:bg-[#1E2338] text-[11px] font-mono font-semibold text-white transition-colors"
                  >
                    +{t.step} {t.key === 'runKm' ? 'km' : ''}
                  </button>
                  <button
                    type="button"
                    onClick={() => setTargetFull(t.key, target)}
                    aria-label={`Toggle ${t.label} complete`}
                    className={`h-7 px-2.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 transition-colors ${
                      isComplete
                        ? 'bg-emerald-500 border-emerald-400 text-white'
                        : 'bg-[#10121C] border-white/15 text-[#9AA4B8] hover:text-white'
                    }`}
                  >
                    <Check className="w-3 h-3" />
                    <span>{isComplete ? 'Done' : 'All'}</span>
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Daily Check-in / Day 7 Reward Claim */}
      {streakState.rewardClaimedToday ? (
        <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-emerald-500/15 border border-emerald-400/45">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="text-xs font-semibold text-emerald-200">
              7-Day Streak Complete! +{streakState.rewardXpToday} XP banked
            </span>
          </div>
          <span className="text-[11px] text-emerald-300/80 font-mono">Cycle 7/7</span>
        </div>
      ) : streakState.checkedInToday ? (
        <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-amber-400/12 border border-amber-300/35">
          <div className="flex items-center gap-2.5">
            <Flame className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="text-xs font-semibold text-amber-200">
              Day {streakState.streakProgress}/{GOAL_STREAK_REQUIRED} checked in ·{' '}
              {GOAL_STREAK_REQUIRED - streakState.streakProgress} days left for +{activeGoal.xpReward} XP
            </span>
          </div>
          <span className="text-[11px] text-amber-300/80 font-mono">0 XP yet</span>
        </div>
      ) : (
        <button
          type="button"
          disabled={!allTargetsMet || claiming}
          onClick={() => void handleClaim()}
          className={`w-full h-11 rounded-xl text-sm font-semibold transition-colors ${
            allTargetsMet
              ? isPayoutDay
                ? 'bg-emerald-500 hover:bg-emerald-400 text-[#04110A]'
                : 'bg-[#5B7CFF] hover:bg-[#4969F5] text-white'
              : 'bg-[#161927] text-[#9AA4B8] border border-white/10 cursor-not-allowed'
          }`}
        >
          {claiming
            ? 'Saving Check-In...'
            : allTargetsMet
            ? isPayoutDay
              ? `Finish Day 7 & Claim +${activeGoal.xpReward} XP (+${projectedRatingGain} rating)`
              : `Check In Day ${nextStreakDay} / ${GOAL_STREAK_REQUIRED} (XP unlocks on Day 7)`
            : `Finish today's targets to check in Day ${nextStreakDay}/${GOAL_STREAK_REQUIRED}`}
        </button>
      )}
    </div>
  );
}
