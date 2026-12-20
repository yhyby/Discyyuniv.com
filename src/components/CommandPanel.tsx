import { useState } from 'react';
import { Check, Play, Plus, Trash2 } from 'lucide-react';
import {
  DisciplineProtocol,
  ProtocolCategory,
  SCHEMA_LIMITS,
  WorkoutDiscipline,
  WorkoutLog,
} from '../types/ironline';
import { getLiftoffRankProgress, getRatingFromXp } from '../utils/season';
import { IntervalTimer } from './IntervalTimer';
import { DisciplineBalance } from './DisciplineBalance';
import { RankBadge } from './RankBadge';
import { MuscleMapCard } from './MuscleMapCard';
import { DailyGoalCard } from './DailyGoalCard';
import { DuolingoStreakCard } from './DuolingoStreakCard';
import { QUICK_WORKOUT_PRESETS } from '../utils/exercises';
import { DailyGoalDefinition } from '../utils/goals';
import { DuolingoStreakState } from '../utils/streak';

interface CommandPanelProps {
  protocols: DisciplineProtocol[];
  completedIds: string[];
  workouts: WorkoutLog[];
  weekKey: string;
  weeklyPoints: number;
  totalPoints: number;
  streakDays: number;
  streakState: DuolingoStreakState;
  isSignedIn: boolean;
  busyProtocolId: string | null;
  onSignIn: () => void;
  onToggleProtocol: (protocol: DisciplineProtocol) => Promise<void>;
  onAddProtocol: (payload: {
    title: string;
    category: ProtocolCategory;
    xpValue: number;
  }) => Promise<void>;
  onDeleteProtocol: (protocolId: string) => Promise<void>;
  onTimerComplete: (minutes: number, label: string) => void;
  onQuickLog: (
    title: string,
    discipline: WorkoutDiscipline,
    minutes: number,
    exerciseIds?: string[]
  ) => void;
  onCompleteGoal: (goal: DailyGoalDefinition) => Promise<void>;
  onClaimStreakBonus: (milestoneDay: number) => Promise<void>;
}

export function CommandPanel({
  protocols,
  completedIds,
  workouts,
  weekKey,
  weeklyPoints,
  totalPoints,
  streakState,
  isSignedIn,
  busyProtocolId,
  onSignIn,
  onToggleProtocol,
  onAddProtocol,
  onDeleteProtocol,
  onTimerComplete,
  onQuickLog,
  onCompleteGoal,
  onClaimStreakBonus,
}: CommandPanelProps) {
  const [filterCat, setFilterCat] = useState<'all' | ProtocolCategory>('all');
  const [newTitle, setNewTitle] = useState('');
  const [newCat, setNewCat] = useState<ProtocolCategory>('training');
  const [newXp, setNewXp] = useState(25);
  const [adding, setAdding] = useState(false);

  const visibleProtocols = protocols.filter(
    (p) => p.isActive && (filterCat === 'all' || p.category === filterCat)
  );

  const completedTodayCount = protocols.filter(
    (p) => p.isActive && completedIds.includes(p.id)
  ).length;
  const activeCount = protocols.filter((p) => p.isActive).length;
  const completionPct = activeCount > 0 ? Math.round((completedTodayCount / activeCount) * 100) : 0;

  const rating = getRatingFromXp(weeklyPoints, totalPoints);
  const rankProgress = getLiftoffRankProgress(rating);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSignedIn) {
      onSignIn();
      return;
    }
    const clean = newTitle.trim().slice(0, SCHEMA_LIMITS.protocolTitleMax);
    if (clean.length < 2) return;
    setAdding(true);
    try {
      await onAddProtocol({ title: clean, category: newCat, xpValue: newXp });
      setNewTitle('');
    } finally {
      setAdding(false);
    }
  };

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-7 space-y-6">
        <DailyGoalCard
          workouts={workouts}
          weeklyPoints={weeklyPoints}
          totalPoints={totalPoints}
          isSignedIn={isSignedIn}
          onSignIn={onSignIn}
          onCompleteGoal={onCompleteGoal}
        />

        <div className="bg-[#10121C] border border-white/[0.08] rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/[0.08]">
            <div>
              <h2 className="font-display text-2xl font-bold text-white tracking-tight">
                Daily Quests
              </h2>
              <p className="text-xs text-[#9AA4B8]">
                Finish every quest today for a <span className="text-emerald-400 font-medium">+50 XP Perfect Day</span> rank bonus.
              </p>
            </div>
            <div className="text-right">
              <span className="font-mono text-xl font-bold text-white tabular-nums">
                {completedTodayCount}/{activeCount}
              </span>
              <span className="block text-xs text-[#9AA4B8] font-mono tabular-nums">
                {completionPct}% cleared
              </span>
            </div>
          </div>

          <div className="w-full h-2 bg-[#07080D] rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                completionPct === 100 && activeCount > 0 ? 'bg-emerald-500' : 'bg-[#5B7CFF]'
              }`}
              style={{ width: `${completionPct}%` }}
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#07080D] border border-white/[0.06] rounded-xl overflow-x-auto">
            {(['all', 'training', 'nutrition', 'recovery', 'focus'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilterCat(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg capitalize transition-colors whitespace-nowrap shrink-0 ${
                  filterCat === cat
                    ? 'bg-[#181B2A] text-white border border-white/10'
                    : 'text-[#9AA4B8] hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="divide-y divide-white/[0.06]">
            {visibleProtocols.length === 0 ? (
              <div className="py-8 text-center text-sm text-[#9AA4B8]">
                No daily quests in this category yet. Add one below.
              </div>
            ) : (
              visibleProtocols.map((item) => {
                const checked = completedIds.includes(item.id);
                const isBusy = busyProtocolId === item.id;
                return (
                  <div
                    key={item.id}
                    className="py-3.5 flex items-center justify-between gap-3 group"
                  >
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => {
                        if (!isSignedIn) {
                          onSignIn();
                          return;
                        }
                        void onToggleProtocol(item);
                      }}
                      className="flex-1 flex items-center gap-3.5 text-left min-w-0"
                    >
                      <span
                        className={`h-6 w-6 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                          checked
                            ? 'bg-[#5B7CFF] border-[#5B7CFF] text-white'
                            : 'bg-[#07080D] border-white/20 group-hover:border-[#5B7CFF]'
                        }`}
                      >
                        {checked && <Check className="w-3.5 h-3.5 stroke-[2.75]" />}
                      </span>
                      <div className="min-w-0">
                        <span
                          className={`block text-sm font-medium truncate transition-colors ${
                            checked ? 'line-through text-[#9AA4B8]' : 'text-[#F4F6FB]'
                          }`}
                        >
                          {item.title}
                        </span>
                        <span className="text-xs text-[#9AA4B8] capitalize">
                          {item.category} ·{' '}
                          <span className="font-mono tabular-nums text-[#7C9BFF]">
                            +{item.xpValue} XP
                          </span>
                        </span>
                      </div>
                    </button>

                    {isSignedIn && (
                      <button
                        type="button"
                        onClick={() => void onDeleteProtocol(item.id)}
                        aria-label={`Remove ${item.title}`}
                        className="h-9 w-9 flex items-center justify-center rounded-lg text-neutral-500 hover:text-rose-400 hover:bg-white/5 transition-colors shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <form onSubmit={handleCreate} className="pt-4 border-t border-white/[0.08] flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              maxLength={SCHEMA_LIMITS.protocolTitleMax}
              placeholder="Add daily quest (e.g. 10,000 Steps)"
              className="flex-1 h-10 px-3 bg-[#07080D] border border-white/10 rounded-xl text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#5B7CFF]"
            />
            <select
              value={newCat}
              onChange={(e) => setNewCat(e.target.value as ProtocolCategory)}
              aria-label="Protocol category"
              className="h-10 px-2.5 bg-[#07080D] border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:border-[#5B7CFF]"
            >
              <option value="training">Training</option>
              <option value="nutrition">Nutrition</option>
              <option value="recovery">Recovery</option>
              <option value="focus">Focus</option>
            </select>
            <select
              value={newXp}
              onChange={(e) => setNewXp(Number(e.target.value))}
              aria-label="Protocol XP reward"
              className="h-10 px-2.5 bg-[#07080D] border border-white/10 rounded-xl text-xs font-mono text-white focus:outline-none focus:border-[#5B7CFF]"
            >
              <option value={15}>+15 XP</option>
              <option value={25}>+25 XP</option>
              <option value={35}>+35 XP</option>
              <option value={50}>+50 XP</option>
            </select>
            <button
              type="submit"
              disabled={adding}
              className="h-10 px-4 bg-[#161927] hover:bg-[#1E2235] border border-white/10 text-white text-sm font-medium rounded-xl inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4 text-[#7C9BFF]" />
              <span>{adding ? 'Adding...' : 'Add Quest'}</span>
            </button>
          </form>
        </div>

        <MuscleMapCard
          workouts={workouts}
          weekKey={weekKey}
          onQuickLog={onQuickLog}
        />

        <DisciplineBalance
          protocols={protocols}
          completedIds={completedIds}
          workouts={workouts}
          weekKey={weekKey}
        />
      </div>

      <div className="lg:col-span-5 space-y-6">
        {/* Liftoff / Brawl Stars-style Current Rank Card */}
        <div className="bg-[#10121C] border border-white/[0.08] rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <RankBadge
                tier={rankProgress.current.name}
                division={rankProgress.division}
                size="xl"
              />
              <div className="min-w-0">
                <span className="text-xs text-[#9AA4B8] block">Strength &amp; Discipline Rank</span>
                <span
                  className={`font-display text-3xl font-bold leading-tight block ${rankProgress.current.textClass}`}
                >
                  {rankProgress.currentLabel}
                </span>
                <span className="font-mono text-xs text-white tabular-nums">
                  {rating} / 1000 rating
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-white/[0.08]">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#9AA4B8]">
                {rankProgress.nextLabel
                  ? `Next Rank: ${rankProgress.nextLabel}`
                  : 'Maximum Rank Achieved'}
              </span>
              <span className="font-mono text-white tabular-nums">
                {rankProgress.nextLabel ? `${rankProgress.pointsNeeded} pts left` : 'Alien III'}
              </span>
            </div>

            {/* Brawl Stars 3-step division bar (I · II · III) */}
            <div className="grid grid-cols-3 gap-1.5">
              {([1, 2, 3] as const).map((divNum) => {
                const roman = divNum === 1 ? 'I' : divNum === 2 ? 'II' : 'III';
                const fillPct =
                  divNum < rankProgress.division
                    ? 100
                    : divNum === rankProgress.division
                    ? rankProgress.progressPct
                    : 0;
                return (
                  <div key={divNum} className="space-y-1">
                    <div className="w-full h-2.5 bg-[#07080D] rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${fillPct}%`,
                          backgroundColor: rankProgress.current.color,
                        }}
                      />
                    </div>
                    <span
                      className={`block text-center font-mono text-[10px] font-semibold ${
                        divNum === rankProgress.division
                          ? rankProgress.current.textClass
                          : divNum < rankProgress.division
                          ? 'text-white/75'
                          : 'text-[#9AA4B8]/60'
                      }`}
                    >
                      {roman}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <DuolingoStreakCard
          streak={streakState}
          weeklyPoints={weeklyPoints}
          totalPoints={totalPoints}
          isSignedIn={isSignedIn}
          onSignIn={onSignIn}
          onClaimBonus={onClaimStreakBonus}
        />

        {/* Quick-Start Ranked Sessions */}
        <div className="bg-[#10121C] border border-white/[0.08] rounded-2xl p-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">Quick-Start Ranked Workouts</h3>
            <span className="text-[11px] text-[#9AA4B8]">Pre-loaded sets</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {QUICK_WORKOUT_PRESETS.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() =>
                  onQuickLog(tpl.title, tpl.discipline, tpl.minutes, tpl.exerciseIds)
                }
                className="group p-3 bg-[#07080D] hover:bg-[#161927] border border-white/[0.08] hover:border-[#5B7CFF]/50 rounded-xl text-left transition-colors flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <span className="text-xs font-semibold text-white block truncate">
                    {tpl.title}
                  </span>
                  <span className="text-[11px] text-[#9AA4B8] font-mono tabular-nums">
                    {tpl.exerciseIds.length} exercises · {tpl.minutes}m
                  </span>
                </div>
                <Play className="w-3.5 h-3.5 text-[#7C9BFF] shrink-0 group-hover:translate-x-0.5 transition-transform" />
              </button>
            ))}
          </div>
        </div>

        <IntervalTimer onCompleteBlock={onTimerComplete} />
      </div>
    </section>
  );
}
