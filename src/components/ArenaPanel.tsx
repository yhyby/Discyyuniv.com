import { useState } from 'react';
import { Check, Flame, Plus, Target, X } from 'lucide-react';
import {
  ChallengeCategory,
  ChallengeEntry,
  ChallengeItem,
  ChallengeTargetType,
  SCHEMA_LIMITS,
} from '../types/ironline';

interface ArenaPanelProps {
  challenges: ChallengeItem[];
  entriesByChallengeId: Record<string, ChallengeEntry>;
  weeklyMinutes: number;
  weeklySessions: number;
  weeklyProtocolsCount: number;
  isSignedIn: boolean;
  busyChallengeId: string | null;
  onSignIn: () => void;
  onJoinChallenge: (challenge: ChallengeItem) => Promise<void>;
  onClaimChallenge: (challenge: ChallengeItem, currentProgress: number) => Promise<void>;
  onCreateChallenge: (payload: {
    title: string;
    description: string;
    category: ChallengeCategory;
    targetType: ChallengeTargetType;
    targetValue: number;
    rewardXp: number;
  }) => Promise<void>;
}

function EventImage({ src, alt, title }: { src?: string; alt: string; title: string }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="w-full h-52 bg-gradient-to-br from-[#161927] to-[#07080D] flex flex-col items-center justify-center p-4 text-center border-b border-white/[0.08]">
        <Target className="w-6 h-6 text-[#7C9BFF] mb-2" />
        <span className="font-display text-lg font-bold text-white">{title}</span>
      </div>
    );
  }

  return (
    <div className="relative w-full h-52 overflow-hidden border-b border-white/[0.08] bg-[#07080D]">
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#10121C] via-[#10121C]/25 to-transparent" />
    </div>
  );
}

export function ArenaPanel({
  challenges,
  entriesByChallengeId,
  weeklyMinutes,
  weeklySessions,
  weeklyProtocolsCount,
  isSignedIn,
  busyChallengeId,
  onSignIn,
  onJoinChallenge,
  onClaimChallenge,
  onCreateChallenge,
}: ArenaPanelProps) {
  const [categoryFilter, setCategoryFilter] = useState<'all' | ChallengeCategory>('all');
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ChallengeCategory>('strength');
  const [targetType, setTargetType] = useState<ChallengeTargetType>('minutes');
  const [targetValue, setTargetValue] = useState(120);
  const [rewardXp, setRewardXp] = useState(300);
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState('');

  const getProgressForChallenge = (challenge: ChallengeItem): number => {
    if (challenge.targetType === 'minutes') return weeklyMinutes;
    if (challenge.targetType === 'sessions') return weeklySessions;
    return weeklyProtocolsCount;
  };

  const filtered = challenges.filter(
    (c) => categoryFilter === 'all' || c.category === categoryFilter
  );

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim().slice(0, SCHEMA_LIMITS.challengeTitleMax);
    const cleanDesc = description.trim().slice(0, SCHEMA_LIMITS.challengeDescMax);
    if (cleanTitle.length < 3 || cleanDesc.length < 5) {
      setFormError('Provide a title (3+ chars) and concise rule description (5+ chars).');
      return;
    }
    setFormError('');
    setCreating(true);
    try {
      await onCreateChallenge({
        title: cleanTitle,
        description: cleanDesc,
        category,
        targetType,
        targetValue,
        rewardXp,
      });
      setTitle('');
      setDescription('');
      setShowCreate(false);
    } finally {
      setCreating(false);
    }
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-white/[0.08]">
        <div className="space-y-1">
          <p className="text-xs text-[#9AA4B8]">
            Weekly Ranked Events · Automatic Rating Sync
          </p>
          <h2 className="font-display text-3xl font-bold text-white tracking-tight">
            Season Quests &amp; Arena
          </h2>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!isSignedIn) {
              onSignIn();
              return;
            }
            setShowCreate((s) => !s);
          }}
          className="h-10 px-4 bg-[#161927] hover:bg-[#1E2235] border border-white/10 text-white text-sm font-medium rounded-xl inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4 text-[#7C9BFF]" />
          <span>{isSignedIn ? 'Create Community Event' : 'Sign In to Host Event'}</span>
        </button>
      </div>

      {showCreate && (
        <form
          onSubmit={handleCreateSubmit}
          className="bg-[#10121C] border border-white/15 rounded-2xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-white">Launch Weekly Challenge</h3>
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              aria-label="Close create event form"
              className="h-9 w-9 flex items-center justify-center rounded-lg text-[#9AA4B8] hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ch-title" className="block text-xs text-[#9AA4B8] mb-1">
                Event Title
              </label>
              <input
                id="ch-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={SCHEMA_LIMITS.challengeTitleMax}
                placeholder="e.g. Weekend Engine 150"
                className="w-full h-10 px-3 bg-[#07080D] border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-[#5B7CFF]"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label htmlFor="ch-cat" className="block text-xs text-[#9AA4B8] mb-1">
                  Category
                </label>
                <select
                  id="ch-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ChallengeCategory)}
                  className="w-full h-10 px-2 bg-[#07080D] border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-[#5B7CFF]"
                >
                  <option value="strength">Strength</option>
                  <option value="endurance">Endurance</option>
                  <option value="discipline">Discipline</option>
                  <option value="recovery">Recovery</option>
                </select>
              </div>
              <div>
                <label htmlFor="ch-metric" className="block text-xs text-[#9AA4B8] mb-1">
                  Target Metric
                </label>
                <select
                  id="ch-metric"
                  value={targetType}
                  onChange={(e) => setTargetType(e.target.value as ChallengeTargetType)}
                  className="w-full h-10 px-2 bg-[#07080D] border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-[#5B7CFF]"
                >
                  <option value="minutes">Minutes</option>
                  <option value="sessions">Sessions</option>
                  <option value="protocols">Quests</option>
                </select>
              </div>
              <div>
                <label htmlFor="ch-val" className="block text-xs text-[#9AA4B8] mb-1">
                  Goal Value
                </label>
                <input
                  id="ch-val"
                  type="number"
                  min={1}
                  max={5000}
                  value={targetValue}
                  onChange={(e) => setTargetValue(Math.max(1, Math.min(5000, Number(e.target.value) || 1)))}
                  className="w-full h-10 px-2.5 bg-[#07080D] border border-white/10 rounded-xl text-sm font-mono tabular-nums text-white focus:outline-none focus:border-[#5B7CFF]"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <div className="md:col-span-2">
              <label htmlFor="ch-desc" className="block text-xs text-[#9AA4B8] mb-1">
                Challenge Rules
              </label>
              <input
                id="ch-desc"
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={SCHEMA_LIMITS.challengeDescMax}
                placeholder="Complete target volume before Sunday 23:59 UTC."
                className="w-full h-10 px-3 bg-[#07080D] border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-[#5B7CFF]"
              />
            </div>

            <div>
              <label htmlFor="ch-xp" className="block text-xs text-[#9AA4B8] mb-1">
                Bonus XP (50–1000)
              </label>
              <input
                id="ch-xp"
                type="number"
                min={50}
                max={1000}
                step={50}
                value={rewardXp}
                onChange={(e) => setRewardXp(Math.max(50, Math.min(1000, Number(e.target.value) || 50)))}
                className="w-full h-10 px-3 bg-[#07080D] border border-white/10 rounded-xl text-sm font-mono tabular-nums text-white focus:outline-none focus:border-[#5B7CFF]"
              />
            </div>
          </div>

          {formError && <p className="text-xs text-rose-400">{formError}</p>}

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="h-10 px-4 rounded-xl border border-white/10 text-sm text-[#9AA4B8] hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating}
              className="h-10 px-5 rounded-xl bg-[#5B7CFF] hover:bg-[#496BFF] disabled:opacity-50 text-white text-sm font-semibold"
            >
              {creating ? 'Publishing...' : 'Publish Event'}
            </button>
          </div>
        </form>
      )}

      <div className="flex items-center gap-1 p-1 bg-[#10121C] border border-white/[0.08] rounded-xl w-fit overflow-x-auto">
        {(['all', 'strength', 'endurance', 'discipline', 'recovery'] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg capitalize transition-colors whitespace-nowrap ${
              categoryFilter === cat
                ? 'bg-[#181B2A] text-white border border-white/10'
                : 'text-[#9AA4B8] hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((challenge) => {
          const entry = entriesByChallengeId[challenge.id];
          const rawProgress = getProgressForChallenge(challenge);
          const cappedProgress = Math.min(challenge.targetValue, rawProgress);
          const pct = Math.min(100, Math.round((rawProgress / challenge.targetValue) * 100));
          const isClaimed = entry?.status === 'claimed';
          const isEligible = rawProgress >= challenge.targetValue;
          const isBusy = busyChallengeId === challenge.id;

          return (
            <article
              key={challenge.id}
              className="group bg-[#10121C] border border-white/[0.08] rounded-2xl overflow-hidden flex flex-col justify-between"
            >
              <div>
                <EventImage
                  src={challenge.imageUrl}
                  alt={challenge.title}
                  title={challenge.title}
                />
                <div className="p-5 space-y-3">
                  <div className="text-xs text-[#9AA4B8] flex items-center gap-1.5 capitalize">
                    <span>{challenge.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums text-[#7C9BFF]">
                      +{challenge.rewardXp} XP
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      Goal {challenge.targetValue} {challenge.targetType}
                    </span>
                  </div>

                  <h3 className="font-display text-2xl font-bold text-white leading-tight">
                    {challenge.title}
                  </h3>
                  <p className="text-sm text-[#9AA4B8] leading-relaxed">
                    {challenge.description}
                  </p>
                </div>
              </div>

              <div className="px-5 pb-5 pt-3 border-t border-white/[0.08] space-y-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#9AA4B8]">
                      {entry ? (isClaimed ? 'Reward Claimed' : 'Enrolled') : 'Not Enrolled'}
                    </span>
                    <span className="font-mono tabular-nums text-white font-medium">
                      {cappedProgress} / {challenge.targetValue} {challenge.targetType} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2 bg-[#07080D] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isClaimed || isEligible ? 'bg-emerald-500' : 'bg-[#5B7CFF]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                {!isSignedIn ? (
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="w-full h-10 px-4 bg-[#161927] hover:bg-[#1E2235] border border-white/10 text-white text-sm font-medium rounded-xl transition-colors whitespace-nowrap"
                  >
                    Sign In to Join Event
                  </button>
                ) : isClaimed ? (
                  <div className="w-full h-10 px-4 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-sm font-semibold rounded-xl flex items-center justify-center gap-2">
                    <Check className="w-4 h-4" />
                    <span>+{challenge.rewardXp} XP Credited</span>
                  </div>
                ) : !entry ? (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onJoinChallenge(challenge)}
                    className="w-full h-10 px-4 bg-[#5B7CFF] hover:bg-[#496BFF] disabled:opacity-50 text-white text-sm font-semibold rounded-xl transition-colors whitespace-nowrap"
                  >
                    {isBusy ? 'Joining...' : 'Join Ranked Event'}
                  </button>
                ) : isEligible ? (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onClaimChallenge(challenge, cappedProgress)}
                    className="w-full h-10 px-4 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-sm font-semibold rounded-xl flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                  >
                    <Flame className="w-4 h-4" />
                    <span>{isBusy ? 'Claiming...' : `Claim +${challenge.rewardXp} XP`}</span>
                  </button>
                ) : (
                  <div className="w-full h-10 px-4 bg-[#161927] border border-white/10 text-[#9AA4B8] text-sm font-medium rounded-xl flex items-center justify-center">
                    In Progress · {challenge.targetValue - cappedProgress} {challenge.targetType} left
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
