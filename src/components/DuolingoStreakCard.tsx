import { useState } from 'react';
import { Check, Flame, Gift } from 'lucide-react';
import { getRatingGain } from '../utils/season';
import {
  DuolingoStreakState,
  STREAK_BONUS_XP,
  STREAK_CYCLE_DAYS,
} from '../utils/streak';

const STREAK_MILESTONES = [3, 7, 14, 30, 60, 100];

interface DuolingoStreakCardProps {
  streak: DuolingoStreakState;
  weeklyPoints: number;
  totalPoints: number;
  isSignedIn: boolean;
  onSignIn: () => void;
  onClaimBonus: (milestoneDay: number) => Promise<void>;
}

export function DuolingoStreakCard({
  streak,
  weeklyPoints,
  totalPoints,
  isSignedIn,
  onSignIn,
  onClaimBonus,
}: DuolingoStreakCardProps) {
  const [claiming, setClaiming] = useState(false);

  const ratingGain = getRatingGain(weeklyPoints, totalPoints, STREAK_BONUS_XP);
  const progressPct = Math.min(
    100,
    Math.round((streak.cycleDay / STREAK_CYCLE_DAYS) * 100)
  );

  const handleClaim = async () => {
    if (!isSignedIn) {
      onSignIn();
      return;
    }
    if (!streak.claimableMilestone || claiming) return;
    setClaiming(true);
    try {
      await onClaimBonus(streak.claimableMilestone);
    } finally {
      setClaiming(false);
    }
  };

  return (
    <div className="bg-[#10121C] border border-white/[0.08] rounded-2xl p-5 space-y-4">
      {/* Duolingo-style Hero Flame Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3.5 min-w-0">
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center border shrink-0 transition-colors ${
              streak.streakDays > 0
                ? 'bg-gradient-to-br from-amber-400/25 via-orange-500/20 to-rose-500/15 border-amber-400/50 text-amber-400 shadow-[0_0_20px_-6px_rgba(251,146,60,0.65)]'
                : 'bg-[#07080D] border-white/10 text-[#9AA4B8]'
            }`}
          >
            <Flame className={`w-6 h-6 ${streak.streakDays > 0 ? 'fill-orange-400/80 text-amber-300' : ''}`} />
          </div>
          <div className="min-w-0">
            <div className="flex items-baseline gap-1.5">
              <span className="font-mono text-2xl font-bold text-white tabular-nums leading-none">
                {streak.streakDays}
              </span>
              <span className="text-xs font-semibold text-amber-300">
                {streak.streakDays === 1 ? 'day streak' : 'day streak'}
              </span>
            </div>
            <p className="text-[11px] text-[#9AA4B8] leading-snug mt-0.5">
              {streak.claimableMilestone !== null
                ? `You hit Day ${streak.claimableMilestone}! Claim your +${STREAK_BONUS_XP} XP bonus.`
                : streak.activeToday
                ? `Flame lit today · ${streak.daysRemaining}d left for +${STREAK_BONUS_XP} XP`
                : 'Do any exercise today to keep your flame alive.'}
            </p>
          </div>
        </div>
        <span
          className={`px-2 py-1 rounded-lg border font-mono text-[10px] font-bold shrink-0 ${
            streak.activeToday
              ? 'bg-amber-400/15 border-amber-300/40 text-amber-200'
              : 'bg-[#07080D] border-white/10 text-[#9AA4B8]'
          }`}
        >
          {streak.activeToday ? 'Lit' : 'Pending'}
        </span>
      </div>

      {/* Duolingo-style 7-Day Flame Strip */}
      <div className="bg-[#07080D] border border-white/[0.06] rounded-xl p-3 space-y-2.5">
        <div className="grid grid-cols-7 gap-1.5">
          {streak.weekStrip.map((node) => (
            <div key={node.key} className="flex flex-col items-center gap-1">
              <span
                className={`text-[10px] font-semibold ${
                  node.isToday ? 'text-white' : 'text-[#9AA4B8]'
                }`}
              >
                {node.label}
              </span>
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center border transition-colors ${
                  node.lit
                    ? 'bg-gradient-to-b from-amber-400 to-orange-500 border-amber-200/80 text-white shadow-[0_0_12px_-3px_rgba(251,146,60,0.8)]'
                    : node.isToday
                    ? 'bg-[#161927] border-amber-300/50 border-dashed text-amber-300/70'
                    : 'bg-[#10121C] border-white/[0.08] text-[#9AA4B8]/40'
                }`}
              >
                {node.lit ? (
                  <Check className="w-4 h-4 stroke-[2.8]" />
                ) : (
                  <Flame className="w-3.5 h-3.5" />
                )}
              </div>
            </div>
          ))}
        </div>

        {/* 7-Day +100 XP Reward Progress Bar */}
        <div className="space-y-1 pt-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="inline-flex items-center gap-1 text-[#C7D0E0] font-medium">
              <Gift className="w-3.5 h-3.5 text-amber-300" />
              Day {streak.nextMilestoneDay} Bonus
            </span>
            <span className="font-mono font-bold text-amber-300 tabular-nums">
              {streak.cycleDay}/{STREAK_CYCLE_DAYS} · +{STREAK_BONUS_XP} XP
            </span>
          </div>
          <div className="w-full h-2 bg-[#161927] rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                streak.claimableMilestone !== null
                  ? 'bg-emerald-400'
                  : 'bg-gradient-to-r from-amber-400 to-orange-500'
              }`}
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Claimable +100 XP Streak Reward Button */}
      {streak.claimableMilestone !== null && (
        <button
          type="button"
          disabled={claiming}
          onClick={() => void handleClaim()}
          className="w-full h-10 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-[#160D00] text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors shadow-lg shadow-orange-500/20"
        >
          <Gift className="w-4 h-4" />
          <span>
            {claiming
              ? 'Claiming...'
              : `Claim ${streak.claimableMilestone}-Day Streak Bonus (+${STREAK_BONUS_XP} XP · +${ratingGain} rating)`}
          </span>
        </button>
      )}

      {/* Milestone Badges */}
      <div className="grid grid-cols-6 gap-1.5">
        {STREAK_MILESTONES.map((days) => {
          const unlocked = streak.streakDays >= days;
          return (
            <div
              key={days}
              className={`py-2 px-1 rounded-xl border text-center transition-colors ${
                unlocked
                  ? 'bg-amber-400/12 border-amber-300/40 text-amber-200'
                  : 'bg-[#07080D] border-white/[0.06] text-[#9AA4B8]'
              }`}
            >
              <span className="font-mono text-[11px] font-bold tabular-nums block">
                {days}d
              </span>
              <span className="text-[9px] block opacity-80">
                {unlocked ? 'Hit' : 'Lock'}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
