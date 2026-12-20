import { useMemo, useState } from 'react';
import { Search, Trophy, X } from 'lucide-react';
import { LeaderboardEntry } from '../types/ironline';
import {
  getRankDetails,
  getRatingFromXp,
  LIFTOFF_TIERS,
  LiftoffTier,
} from '../utils/season';
import { RankBadge } from './RankBadge';

interface LeaderboardPanelProps {
  entries: LeaderboardEntry[];
  currentUserId?: string;
  weekKey: string;
  countdown: string;
  loading: boolean;
  isSignedIn: boolean;
  onSignIn: () => void;
}

const TIER_FILTERS: Array<'All' | 'Elite' | 'Mid' | 'Starter'> = [
  'All',
  'Elite',
  'Mid',
  'Starter',
];

function matchesTierGroup(tier: LiftoffTier, group: 'All' | 'Elite' | 'Mid' | 'Starter') {
  if (group === 'All') return true;
  if (group === 'Elite')
    return tier === 'Elite' || tier === 'Champion' || tier === 'Titan' || tier === 'Alien';
  if (group === 'Mid')
    return (
      tier === 'Diamond' ||
      tier === 'Mythic' ||
      tier === 'Legendary' ||
      tier === 'Pro' ||
      tier === 'Master' ||
      tier === 'Grand Master'
    );
  return tier === 'Beginner' || tier === 'Bronze' || tier === 'Silver' || tier === 'Gold';
}

export function LeaderboardPanel({
  entries,
  currentUserId,
  weekKey,
  countdown,
  loading,
  isSignedIn,
  onSignIn,
}: LeaderboardPanelProps) {
  const [tierGroup, setTierGroup] = useState<'All' | 'Elite' | 'Mid' | 'Starter'>('All');
  const [queryText, setQueryText] = useState('');
  const [inspectedTier, setInspectedTier] = useState<LiftoffTier | null>(null);

  const rankedAll = useMemo(() => {
    return [...entries]
      .map((entry) => {
        const rating = getRatingFromXp(entry.weeklyPoints, entry.totalPoints);
        const rankInfo = getRankDetails(rating);
        return { ...entry, rating, rankInfo, rankMeta: rankInfo.tier };
      })
      .sort((a, b) => b.rating - a.rating || b.weeklyPoints - a.weeklyPoints)
      .map((entry, idx) => ({ ...entry, rank: idx + 1 }));
  }, [entries]);

  const filtered = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return rankedAll.filter((item) => {
      if (!matchesTierGroup(item.rankMeta.name, tierGroup)) return false;
      if (q && !item.displayName.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [rankedAll, tierGroup, queryText]);

  const topThree = rankedAll.slice(0, 3);
  const userStanding = rankedAll.find((e) => e.userId === currentUserId);

  return (
    <section className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-white/[0.08]">
        <div className="space-y-1">
          <p className="text-xs text-[#9AA4B8]">
            Global Ladder {weekKey} · Resets in{' '}
            <span className="font-mono tabular-nums text-[#F4F6FB]">{countdown}</span>
          </p>
          <h2 className="font-display text-3xl font-bold text-white tracking-tight">
            Ranked Leaderboards
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!isSignedIn && (
            <button
              type="button"
              onClick={onSignIn}
              className="h-10 px-4 bg-[#5B7CFF] hover:bg-[#496BFF] text-white text-sm font-semibold rounded-xl transition-colors whitespace-nowrap"
            >
              Sign In to Enter Ladder
            </button>
          )}
          {userStanding && (
            <div className="flex items-center gap-2.5 text-sm text-[#9AA4B8]">
              <RankBadge
                tier={userStanding.rankMeta.name}
                division={userStanding.rankInfo.division}
                size="sm"
              />
              <span>
                Your Rank:{' '}
                <span className="font-mono font-bold text-white tabular-nums">
                  #{userStanding.rank}
                </span>
                {' · '}
                <span className={userStanding.rankMeta.textClass}>
                  {userStanding.rankInfo.label} ({userStanding.rating})
                </span>
              </span>
            </div>
          )}
        </div>
      </div>

      {/* 14-Tier × 3-Division Interactive Rank Ladder Showcase */}
      <div className="bg-[#10121C] border border-white/[0.08] rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-medium text-[#9AA4B8]">
            Tap any rank crest to inspect its I · II · III divisions &amp; live ladder distribution
          </span>
          {inspectedTier && (
            <button
              type="button"
              onClick={() => setInspectedTier(null)}
              className="text-xs text-[#7C9BFF] hover:text-white inline-flex items-center gap-1 whitespace-nowrap"
            >
              <X className="w-3.5 h-3.5" />
              <span>Close inspector</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-3 sm:gap-4">
          {LIFTOFF_TIERS.map((tier) => {
            const isCurrentUserTier = userStanding?.rankMeta.name === tier.name;
            const isInspected = inspectedTier === tier.name;
            const count = rankedAll.filter((r) => r.rankMeta.name === tier.name).length;
            return (
              <button
                key={tier.name}
                type="button"
                onClick={() =>
                  setInspectedTier((prev) => (prev === tier.name ? null : tier.name))
                }
                className={`flex flex-col items-center text-center gap-2 py-3.5 px-2 rounded-xl border transition-colors cursor-pointer ${
                  isInspected
                    ? `${tier.bgClass} ${tier.borderClass} ring-1 ring-white/25`
                    : isCurrentUserTier
                    ? `${tier.bgClass} ${tier.borderClass}`
                    : 'border-transparent hover:bg-white/[0.04]'
                }`}
              >
                <RankBadge
                  tier={tier.name}
                  division={isCurrentUserTier ? userStanding?.rankInfo.division : undefined}
                  size="md"
                />
                <span className={`text-xs font-semibold ${tier.textClass}`}>
                  {tier.name}
                </span>
                <span className="font-mono text-[10px] text-[#9AA4B8] tabular-nums tracking-wider">
                  I · II · III{count > 0 ? ` · ${count}` : ''}
                </span>
              </button>
            );
          })}
        </div>

        {inspectedTier && (() => {
          const tier = LIFTOFF_TIERS.find((t) => t.name === inspectedTier) ?? LIFTOFF_TIERS[0];
          const span = tier.maxRating - tier.minRating + 1;
          const step = span / 3;
          const divRanges = [
            { div: 1 as const, roman: 'I', min: tier.minRating, max: tier.minRating + Math.ceil(step) - 1 },
            { div: 2 as const, roman: 'II', min: tier.minRating + Math.ceil(step), max: tier.minRating + Math.ceil(step * 2) - 1 },
            { div: 3 as const, roman: 'III', min: tier.minRating + Math.ceil(step * 2), max: tier.maxRating },
          ];
          const athletesInTier = rankedAll.filter((r) => r.rankMeta.name === tier.name).length;

          return (
            <div className={`bg-[#07080D] border ${tier.borderClass} rounded-2xl p-5 flex flex-col lg:flex-row items-center justify-between gap-6`}>
              <div className="flex items-center gap-5">
                <RankBadge tier={tier.name} division={3} size="xl" />
                <div className="space-y-1">
                  <span className={`font-display text-3xl font-bold block ${tier.textClass}`}>
                    {tier.name}
                  </span>
                  <span className="font-mono text-xs text-[#9AA4B8] tabular-nums block">
                    Rating Bracket: {tier.minRating} – {tier.maxRating}
                  </span>
                  <span className="text-xs text-white/80 block">
                    {athletesInTier} {athletesInTier === 1 ? 'athlete' : 'athletes'} currently in {tier.name}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 w-full lg:w-auto">
                {divRanges.map((item) => (
                  <div
                    key={item.div}
                    className="bg-[#10121C] border border-white/[0.08] rounded-xl px-3.5 py-3 flex flex-col items-center text-center gap-2 min-w-[100px]"
                  >
                    <RankBadge tier={tier.name} division={item.div} size="md" />
                    <span className={`text-xs font-semibold ${tier.textClass}`}>
                      {tier.name} {item.roman}
                    </span>
                    <span className="font-mono text-[11px] text-[#9AA4B8] tabular-nums">
                      {item.min}–{item.max}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}
      </div>

      {/* Top 3 Podium Spotlight */}
      {!loading && topThree.length >= 3 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          {[topThree[1], topThree[0], topThree[2]].map((athlete, visualIdx) => {
            const isFirst = visualIdx === 1;
            return (
              <div
                key={athlete.userId}
                className={`bg-[#10121C] rounded-2xl border p-5 flex items-center justify-between gap-4 ${
                  isFirst
                    ? `${athlete.rankMeta.borderClass} md:pb-7`
                    : 'border-white/[0.08]'
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <RankBadge
                    tier={athlete.rankMeta.name}
                    division={athlete.rankInfo.division}
                    size={isFirst ? 'lg' : 'md'}
                  />
                  <div className="min-w-0">
                    <span className="font-mono text-xs text-[#9AA4B8] tabular-nums block">
                      #{athlete.rank} Global
                    </span>
                    <span className="text-base font-semibold text-white truncate block">
                      {athlete.displayName}
                    </span>
                    <span className={`text-xs font-medium ${athlete.rankMeta.textClass}`}>
                      {athlete.rankInfo.label}
                    </span>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="font-mono text-xl font-bold text-white tabular-nums block">
                    {athlete.rating}
                  </span>
                  <span className="font-mono text-[11px] text-[#9AA4B8] tabular-nums">
                    {athlete.weeklyPoints.toLocaleString()} XP
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#10121C] border border-white/[0.08] rounded-xl overflow-x-auto">
          {TIER_FILTERS.map((group) => (
            <button
              key={group}
              type="button"
              onClick={() => setTierGroup(group)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                tierGroup === group
                  ? 'bg-[#181B2A] text-white border border-white/10'
                  : 'text-[#9AA4B8] hover:text-white'
              }`}
            >
              {group === 'All'
                ? 'All Tiers'
                : group === 'Elite'
                ? 'Elite – Alien'
                : group === 'Mid'
                ? 'Diamond – Grand Master'
                : 'Beginner – Gold'}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-[#9AA4B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Search athlete..."
            aria-label="Filter athletes by name"
            className="w-full h-10 pl-9 pr-3 bg-[#10121C] border border-white/[0.08] rounded-xl text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#5B7CFF]"
          />
        </div>
      </div>

      <div className="bg-[#10121C] border border-white/[0.08] rounded-2xl overflow-hidden">
        {loading ? (
          <div className="divide-y divide-white/[0.06]">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="h-14 px-5 flex items-center justify-between">
                <div className="h-3.5 w-44 bg-white/5 rounded" />
                <div className="h-3.5 w-24 bg-white/5 rounded" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Trophy className="w-6 h-6 text-[#9AA4B8] mx-auto" />
            <p className="text-sm text-[#F4F6FB] font-medium">No athletes match this filter</p>
            <p className="text-xs text-[#9AA4B8]">
              Clear your search query or switch rank groups to inspect the full ladder.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] text-xs font-medium text-[#9AA4B8]">
                  <th className="py-3 px-4 w-16">Rank</th>
                  <th className="py-3 px-4">Athlete</th>
                  <th className="py-3 px-4">Tier</th>
                  <th className="py-3 px-4 text-right">Rating</th>
                  <th className="py-3 px-4 text-right">Streak</th>
                  <th className="py-3 px-4 text-right">Sessions</th>
                  <th className="py-3 px-4 text-right">Gap to #1</th>
                  <th className="py-3 px-4 text-right">Weekly XP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05] text-sm">
                {filtered.map((row) => {
                  const isSelf = row.userId === currentUserId;
                  const leaderRating = rankedAll[0]?.rating ?? row.rating;
                  const gap = Math.max(0, leaderRating - row.rating);
                  return (
                    <tr
                      key={row.userId}
                      className={`h-14 transition-colors ${
                        isSelf
                          ? 'bg-[#5B7CFF]/12 text-white'
                          : 'hover:bg-white/[0.03] text-[#F4F6FB]'
                      }`}
                    >
                      <td className="py-2.5 px-4 font-mono tabular-nums font-semibold">
                        #{row.rank}
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="flex items-center gap-3">
                          <RankBadge
                            tier={row.rankMeta.name}
                            division={row.rankInfo.division}
                            size="sm"
                          />
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-medium truncate max-w-[160px] sm:max-w-xs">
                              {row.displayName}
                            </span>
                            {isSelf && (
                              <span className="text-xs font-medium text-[#7C9BFF]">· You</span>
                            )}
                            {row.isPacer && (
                              <span className="text-xs text-[#9AA4B8]">· Ladder Pacer</span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className={`py-2.5 px-4 text-xs font-semibold whitespace-nowrap ${row.rankMeta.textClass}`}>
                        {row.rankInfo.label}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums font-bold text-white">
                        {row.rating}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#9AA4B8]">
                        {row.streakDays}d
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#9AA4B8]">
                        {row.weeklySessions}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-xs text-[#9AA4B8]">
                        {gap === 0 ? 'Leader' : `-${gap} pts`}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-[#CBD5E1]">
                        {row.weeklyPoints.toLocaleString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
