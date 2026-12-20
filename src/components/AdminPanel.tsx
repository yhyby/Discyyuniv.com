import { useMemo, useState } from 'react';
import { Timestamp } from 'firebase/firestore';
import { Cake, Check, Copy, Download, Loader2, RefreshCw, Search, ShieldCheck, Users } from 'lucide-react';
import { LeaderboardEntry, UserProfile } from '../types/ironline';
import {
  getLiftoffRankProgress,
  getRatingFromXp,
  LiftoffTier,
  RankDivision,
} from '../utils/season';
import { RankBadge } from './RankBadge';

interface AdminPanelProps {
  profiles: UserProfile[];
  loading: boolean;
  errorMsg: string;
  onRefresh: () => Promise<void>;
  leaderboardEntries: LeaderboardEntry[];
  weekKey: string;
}

interface MemberRow {
  uid: string;
  displayName: string;
  email: string;
  birthDate: string;
  birthdayLabel: string;
  heightCm: number | null;
  weightKg: number | null;
  bodyStatsLabel: string;
  dailyTargetMinutes: number;
  joinedAtMs: number;
  joinedLabel: string;
  weeklyPoints: number;
  totalPoints: number;
  streakDays: number;
  weeklyMinutes: number;
  weeklySessions: number;
  rankLabel: string;
  rankTier: LiftoffTier;
  rankDivision: RankDivision;
  rankTextClass: string;
}

type SortKey = 'totalPoints' | 'weeklyPoints' | 'newest';

function formatJoinDate(value: unknown): { ms: number; label: string } {
  if (value instanceof Timestamp) {
    const ms = value.toMillis();
    return {
      ms,
      label: new Date(ms).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
    };
  }
  return { ms: 0, label: '—' };
}

function formatBirthDate(value?: string): { raw: string; label: string } {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return { raw: '', label: '—' };
  }
  const [y, m, d] = value.split('-').map(Number);
  const dob = new Date(y, m - 1, d);
  const now = new Date();
  let age = now.getFullYear() - y;
  const beforeBirthday =
    now.getMonth() < m - 1 || (now.getMonth() === m - 1 && now.getDate() < d);
  if (beforeBirthday) age -= 1;
  const dateText = dob.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  return {
    raw: value,
    label: age >= 0 && age <= 130 ? `${dateText} (${age})` : dateText,
  };
}

function getDaysUntilBirthday(value?: string): { daysUntil: number; turningAge: number } | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [y, m, d] = value.split('-').map(Number);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let next = new Date(now.getFullYear(), m - 1, d);
  if (next < today) {
    next = new Date(now.getFullYear() + 1, m - 1, d);
  }
  const daysUntil = Math.round((next.getTime() - today.getTime()) / (24 * 60 * 60 * 1000));
  const turningAge = next.getFullYear() - y;
  return { daysUntil, turningAge };
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  // Guard against spreadsheet formula injection
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export function AdminPanel({
  profiles,
  loading,
  errorMsg,
  onRefresh,
  leaderboardEntries,
  weekKey,
}: AdminPanelProps) {
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('totalPoints');
  const [copiedBirthdays, setCopiedBirthdays] = useState(false);

  const rows: MemberRow[] = useMemo(() => {
    const lbMap = new Map<string, LeaderboardEntry>();
    for (const entry of leaderboardEntries) {
      lbMap.set(entry.userId, entry);
    }

    return profiles.map((p) => {
      const lb = lbMap.get(p.uid);
      const weeklyPoints = lb && lb.weekKey === weekKey ? lb.weeklyPoints : 0;
      const totalPoints = lb?.totalPoints ?? 0;
      const streakDays = lb?.streakDays ?? 0;
      const weeklyMinutes = lb && lb.weekKey === weekKey ? lb.weeklyMinutes : 0;
      const weeklySessions = lb && lb.weekKey === weekKey ? lb.weeklySessions : 0;
      const rating = getRatingFromXp(weeklyPoints, totalPoints);
      const rank = getLiftoffRankProgress(rating);
      const joined = formatJoinDate(p.createdAt);
      const bday = formatBirthDate(p.birthDate);
      const heightCm = typeof p.heightCm === 'number' ? p.heightCm : null;
      const weightKg = typeof p.weightKg === 'number' ? p.weightKg : null;
      const parts: string[] = [];
      if (heightCm !== null) parts.push(`${heightCm} cm`);
      if (weightKg !== null) parts.push(`${weightKg} kg`);
      const bodyStatsLabel = parts.length > 0 ? parts.join(' · ') : '—';

      return {
        uid: p.uid,
        displayName: p.displayName || 'Athlete',
        email: p.email || '—',
        birthDate: bday.raw,
        birthdayLabel: bday.label,
        heightCm,
        weightKg,
        bodyStatsLabel,
        dailyTargetMinutes: p.dailyTargetMinutes ?? 45,
        joinedAtMs: joined.ms,
        joinedLabel: joined.label,
        weeklyPoints,
        totalPoints,
        streakDays,
        weeklyMinutes,
        weeklySessions,
        rankLabel: rank.currentLabel,
        rankTier: rank.current.name,
        rankDivision: rank.division,
        rankTextClass: rank.current.textClass,
      };
    });
  }, [profiles, leaderboardEntries, weekKey]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = q
      ? rows.filter(
          (r) =>
            r.displayName.toLowerCase().includes(q) ||
            r.email.toLowerCase().includes(q) ||
            r.rankLabel.toLowerCase().includes(q)
        )
      : rows;

    return [...list].sort((a, b) => {
      if (sortBy === 'weeklyPoints') return b.weeklyPoints - a.weeklyPoints;
      if (sortBy === 'newest') return b.joinedAtMs - a.joinedAtMs;
      return b.totalPoints - a.totalPoints;
    });
  }, [rows, search, sortBy]);

  const totalCombinedXp = useMemo(
    () => rows.reduce((sum, r) => sum + r.totalPoints, 0),
    [rows]
  );
  const activeThisWeek = useMemo(
    () => rows.filter((r) => r.weeklyPoints > 0 || r.weeklySessions > 0).length,
    [rows]
  );
  const topLeader = useMemo(() => {
    if (rows.length === 0) return null;
    return [...rows].sort((a, b) => b.totalPoints - a.totalPoints)[0];
  }, [rows]);

  const birthdayMembers = useMemo(() => {
    return rows
      .filter((r) => Boolean(r.birthDate))
      .map((r) => {
        const info = getDaysUntilBirthday(r.birthDate);
        return {
          ...r,
          daysUntil: info?.daysUntil ?? 999,
          turningAge: info?.turningAge ?? 0,
        };
      })
      .sort((a, b) => a.daysUntil - b.daysUntil);
  }, [rows]);

  const upcomingBirthdays = useMemo(
    () => birthdayMembers.filter((b) => b.daysUntil <= 30),
    [birthdayMembers]
  );

  const handleCopyBirthdays = async () => {
    const lines =
      birthdayMembers.length > 0
        ? birthdayMembers.map(
            (b) =>
              `${b.displayName} (${b.email}) — ${b.birthdayLabel}${
                b.daysUntil === 0
                  ? ' [TODAY!]'
                  : b.daysUntil <= 30
                  ? ` [in ${b.daysUntil}d]`
                  : ''
              }`
          )
        : ['No member birthdays saved yet.'];

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedBirthdays(true);
      window.setTimeout(() => setCopiedBirthdays(false), 2500);
    } catch {
      // Clipboard blocked in restricted browser contexts
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'Display Name',
      'Email / Contact',
      'Birthday',
      'Height (cm)',
      'Weight (kg)',
      'Joined Date',
      'Rank',
      'Weekly XP',
      'Total XP',
      'Streak Days',
      'Weekly Minutes',
      'Weekly Sessions',
    ];
    const csvLines = [
      headers.map(escapeCsvCell).join(','),
      ...filteredRows.map((r) =>
        [
          r.displayName,
          r.email,
          r.birthDate || 'Not set',
          r.heightCm ?? '',
          r.weightKg ?? '',
          r.joinedLabel,
          r.rankLabel,
          r.weeklyPoints,
          r.totalPoints,
          r.streakDays,
          r.weeklyMinutes,
          r.weeklySessions,
        ]
          .map(escapeCsvCell)
          .join(',')
      ),
    ];

    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `discyy-members-${weekKey}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-[#7C9BFF] font-medium">
            <ShieldCheck className="w-4 h-4" />
            <span>Owner-only access</span>
          </div>
          <h2 className="font-display text-3xl font-bold text-white tracking-tight">
            Joined Members
          </h2>
          <p className="text-sm text-[#9AA4B8]">
            View member names, verified emails or phone contacts, birthdays, join dates, and live XP.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={loading}
            onClick={() => void onRefresh()}
            className="h-10 px-3.5 bg-white/[0.05] hover:bg-white/[0.09] disabled:opacity-60 border border-white/10 text-white text-xs font-semibold rounded-xl inline-flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            {loading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5" />
            )}
            <span>Refresh</span>
          </button>

          <button
            type="button"
            disabled={filteredRows.length === 0}
            onClick={handleExportCsv}
            className="h-10 px-4 bg-[#5B7CFF] hover:bg-[#4969F5] disabled:opacity-50 text-white text-xs font-semibold rounded-xl inline-flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#10121C] border border-white/[0.08] rounded-2xl p-4 space-y-1">
          <span className="text-xs text-[#9AA4B8] block">Total Members</span>
          <span className="font-mono text-2xl font-bold text-white tabular-nums block">
            {rows.length}
          </span>
        </div>

        <div className="bg-[#10121C] border border-white/[0.08] rounded-2xl p-4 space-y-1">
          <span className="text-xs text-[#9AA4B8] block">Active This Week</span>
          <span className="font-mono text-2xl font-bold text-white tabular-nums block">
            {activeThisWeek}
          </span>
        </div>

        <div className="bg-[#10121C] border border-white/[0.08] rounded-2xl p-4 space-y-1">
          <span className="text-xs text-[#9AA4B8] block">Combined Total XP</span>
          <span className="font-mono text-2xl font-bold text-white tabular-nums block">
            {totalCombinedXp.toLocaleString()}
          </span>
        </div>

        <div className="bg-[#10121C] border border-white/[0.08] rounded-2xl p-4 space-y-1">
          <span className="text-xs text-[#9AA4B8] block">Top XP Leader</span>
          <span className="text-lg font-bold text-white truncate block">
            {topLeader ? topLeader.displayName : '—'}
          </span>
          {topLeader && (
            <span className="text-xs font-mono text-[#9AA4B8] tabular-nums block">
              {topLeader.totalPoints.toLocaleString()} XP
            </span>
          )}
        </div>
      </div>

      {/* Birthday Alerts & Summary */}
      <div className="bg-[#10121C] border border-white/[0.08] rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#5B7CFF]/15 border border-[#5B7CFF]/30 flex items-center justify-center shrink-0">
              <Cake className="w-4 h-4 text-[#7C9BFF]" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">Birthday Alerts</h3>
              <p className="text-xs text-[#9AA4B8]">
                {birthdayMembers.length} of {rows.length} members shared their birthday
                {upcomingBirthdays.length > 0
                  ? ` · ${upcomingBirthdays.length} coming up within 30 days`
                  : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={birthdayMembers.length === 0}
            onClick={() => void handleCopyBirthdays()}
            className="h-9 px-3.5 bg-white/[0.05] hover:bg-white/[0.09] disabled:opacity-45 border border-white/10 text-white text-xs font-medium rounded-xl inline-flex items-center gap-2 transition-colors whitespace-nowrap self-start sm:self-center"
          >
            {copiedBirthdays ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>{copiedBirthdays ? 'Copied!' : 'Copy Birthday List'}</span>
          </button>
        </div>

        {upcomingBirthdays.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {upcomingBirthdays.map((b) => (
              <div
                key={`bday_${b.uid}`}
                className={`rounded-xl p-3 border flex items-center justify-between gap-3 ${
                  b.daysUntil === 0
                    ? 'bg-[#5B7CFF]/15 border-[#5B7CFF]/45'
                    : 'bg-[#07080D]/80 border-white/[0.08]'
                }`}
              >
                <div className="min-w-0">
                  <span className="text-sm font-semibold text-white block truncate">
                    {b.displayName}
                  </span>
                  <span className="text-xs text-[#9AA4B8] block truncate">{b.email}</span>
                  <span className="text-[11px] text-[#C7D0E0] font-mono tabular-nums">
                    {b.birthdayLabel}
                  </span>
                </div>
                <span
                  className={`text-xs font-mono font-semibold whitespace-nowrap shrink-0 ${
                    b.daysUntil === 0 ? 'text-[#7C9BFF]' : 'text-[#9AA4B8]'
                  }`}
                >
                  {b.daysUntil === 0 ? 'Today!' : `In ${b.daysUntil}d`}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-[#6F7B91]">
            {birthdayMembers.length === 0
              ? 'No birthdays submitted yet. When members enter their date of birth, it will appear here and trigger an alert.'
              : 'No member birthdays fall within the next 30 days. View all saved birthdays in the table below.'}
          </p>
        )}
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-[#6F7B91] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, or rank…"
            className="w-full h-10 pl-9 pr-3.5 rounded-xl bg-[#10121C] border border-white/10 focus:border-[#5B7CFF] focus:outline-none text-sm text-white placeholder:text-[#6F7B91]"
          />
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#10121C] border border-white/[0.08] self-start">
          {(
            [
              { id: 'totalPoints', label: 'Total XP' },
              { id: 'weeklyPoints', label: 'Weekly XP' },
              { id: 'newest', label: 'Newest' },
            ] as Array<{ id: SortKey; label: string }>
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSortBy(opt.id)}
              className={`h-8 px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                sortBy === opt.id
                  ? 'bg-[#1D2235] text-white'
                  : 'text-[#9AA4B8] hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="bg-rose-500/10 border border-rose-500/30 rounded-xl px-4 py-3 text-sm text-rose-200"
        >
          {errorMsg}
        </div>
      )}

      {/* Members Table */}
      <div className="bg-[#10121C] border border-white/[0.08] rounded-2xl overflow-hidden">
        {loading && rows.length === 0 ? (
          <div className="py-16 flex flex-col items-center justify-center gap-2 text-[#9AA4B8]">
            <Loader2 className="w-5 h-5 animate-spin text-[#5B7CFF]" />
            <span className="text-sm">Loading members…</span>
          </div>
        ) : filteredRows.length === 0 ? (
          <div className="py-16 flex flex-col items-center justify-center gap-2 text-[#9AA4B8]">
            <Users className="w-6 h-6 text-[#6F7B91]" />
            <span className="text-sm">No matching members found.</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] text-[11px] uppercase tracking-wider text-[#9AA4B8]">
                  <th className="py-3.5 px-4 font-semibold">Member</th>
                  <th className="py-3.5 px-4 font-semibold">Email / Contact</th>
                  <th className="py-3.5 px-4 font-semibold">Birthday</th>
                  <th className="py-3.5 px-4 font-semibold">Height / Weight</th>
                  <th className="py-3.5 px-4 font-semibold">Joined</th>
                  <th className="py-3.5 px-4 font-semibold text-right">Weekly XP</th>
                  <th className="py-3.5 px-4 font-semibold text-right">Total XP</th>
                  <th className="py-3.5 px-4 font-semibold text-right">Streak</th>
                  <th className="py-3.5 px-4 font-semibold text-right">Volume</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-sm">
                {filteredRows.map((m) => (
                  <tr
                    key={m.uid}
                    className="hover:bg-white/[0.02] transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <RankBadge
                          tier={m.rankTier}
                          division={m.rankDivision}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <span className="font-semibold text-white block truncate max-w-[180px]">
                            {m.displayName}
                          </span>
                          <span className={`text-[11px] font-medium ${m.rankTextClass}`}>
                            {m.rankLabel}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-[#C7D0E0] font-mono text-xs">
                      {m.email}
                    </td>
                    <td className="py-3.5 px-4 text-[#C7D0E0] text-xs whitespace-nowrap">
                      {m.birthdayLabel}
                    </td>
                    <td className="py-3.5 px-4 text-[#C7D0E0] font-mono text-xs whitespace-nowrap tabular-nums">
                      {m.bodyStatsLabel}
                    </td>
                    <td className="py-3.5 px-4 text-[#9AA4B8] text-xs whitespace-nowrap">
                      {m.joinedLabel}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-semibold text-[#7C9BFF] tabular-nums">
                      {m.weeklyPoints.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-semibold text-white tabular-nums">
                      {m.totalPoints.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-[#C7D0E0] tabular-nums whitespace-nowrap">
                      {m.streakDays}d
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs text-[#9AA4B8] tabular-nums whitespace-nowrap">
                      {m.weeklyMinutes}m · {m.weeklySessions}s
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="text-xs text-[#6F7B91]">
        Passwords are encrypted by Firebase Authentication and are never stored, readable, or exported.
      </p>
    </section>
  );
}
