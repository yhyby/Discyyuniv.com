import { useMemo } from 'react';
import { DisciplineProtocol, WorkoutLog } from '../types/ironline';
import { getRankDetails } from '../utils/season';
import { RankBadge } from './RankBadge';

interface DisciplineBalanceProps {
  protocols: DisciplineProtocol[];
  completedIds: string[];
  workouts: WorkoutLog[];
  weekKey: string;
}

interface PillarStat {
  label: string;
  rating: number;
}

export function DisciplineBalance({
  protocols,
  completedIds,
  workouts,
  weekKey,
}: DisciplineBalanceProps) {
  const pillars = useMemo<PillarStat[]>(() => {
    const weekly = workouts.filter((w) => w.weekKey === weekKey);

    const strengthMins = weekly
      .filter((w) => w.discipline === 'strength' || w.discipline === 'conditioning')
      .reduce((sum, w) => sum + w.durationMinutes, 0);
    const enduranceMins = weekly
      .filter((w) => w.discipline === 'endurance')
      .reduce((sum, w) => sum + w.durationMinutes, 0);
    const mobilityMins = weekly
      .filter((w) => w.discipline === 'mobility')
      .reduce((sum, w) => sum + w.durationMinutes, 0);

    const catRatio = (cat: string) => {
      const list = protocols.filter((p) => p.isActive && p.category === cat);
      if (list.length === 0) return 0;
      const done = list.filter((p) => completedIds.includes(p.id)).length;
      return done / list.length;
    };

    return [
      {
        label: 'Strength',
        rating: Math.min(1000, Math.round(strengthMins * 4.5 + catRatio('training') * 280)),
      },
      {
        label: 'Endurance',
        rating: Math.min(1000, Math.round(enduranceMins * 5.2 + catRatio('training') * 220)),
      },
      {
        label: 'Nutrition',
        rating: Math.min(1000, Math.round(catRatio('nutrition') * 780 + weekly.length * 40)),
      },
      {
        label: 'Recovery',
        rating: Math.min(1000, Math.round(mobilityMins * 7 + catRatio('recovery') * 720)),
      },
      {
        label: 'Focus',
        rating: Math.min(1000, Math.round(catRatio('focus') * 820 + weekly.length * 30)),
      },
    ];
  }, [protocols, completedIds, workouts, weekKey]);

  const composite = Math.round(pillars.reduce((sum, p) => sum + p.rating, 0) / pillars.length);
  const compositeRank = getRankDetails(composite);

  const cx = 130;
  const cy = 120;
  const maxR = 82;

  const getPoint = (index: number, ratio: number) => {
    const angle = (-90 + index * 72) * (Math.PI / 180);
    return {
      x: cx + Math.cos(angle) * maxR * ratio,
      y: cy + Math.sin(angle) * maxR * ratio,
    };
  };

  const dataPoints = pillars
    .map((p, idx) => {
      const pt = getPoint(idx, Math.max(0.08, p.rating / 1000));
      return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="bg-[#10121C] border border-white/[0.08] rounded-2xl p-5 sm:p-6 space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-white">Pillar Balance</h3>
          <p className="text-xs text-[#9AA4B8]">
            Composite rating across all five discipline pillars
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="text-right">
            <span className={`text-xs font-semibold block ${compositeRank.tier.textClass}`}>
              {compositeRank.label}
            </span>
            <span className="font-mono text-sm font-bold text-white tabular-nums">
              {composite} / 1000
            </span>
          </div>
          <RankBadge
            tier={compositeRank.tier.name}
            division={compositeRank.division}
            size="md"
          />
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-5">
        <svg viewBox="0 0 260 236" className="w-52 h-48 shrink-0" role="img" aria-label="Five-pillar discipline rating chart">
          {/* Concentric pentagons */}
          {[0.25, 0.5, 0.75, 1].map((level) => {
            const pts = pillars
              .map((_, i) => {
                const pt = getPoint(i, level);
                return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
              })
              .join(' ');
            return (
              <polygon
                key={level}
                points={pts}
                fill="none"
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="1"
              />
            );
          })}

          {/* Spokes */}
          {pillars.map((_, i) => {
            const outer = getPoint(i, 1);
            return (
              <line
                key={i}
                x1={cx}
                y1={cy}
                x2={outer.x}
                y2={outer.y}
                stroke="rgba(255,255,255,0.07)"
                strokeWidth="1"
              />
            );
          })}

          {/* Active radar polygon */}
          <polygon
            points={dataPoints}
            fill="rgba(91, 124, 255, 0.24)"
            stroke="#5B7CFF"
            strokeWidth="2"
            strokeLinejoin="round"
          />

          {/* Vertex dots + labels */}
          {pillars.map((p, i) => {
            const pt = getPoint(i, Math.max(0.08, p.rating / 1000));
            const labelPt = getPoint(i, 1.24);
            const rank = getRankDetails(p.rating);
            return (
              <g key={p.label}>
                <circle cx={pt.x} cy={pt.y} r="3.5" fill={rank.tier.color} />
                <text
                  x={labelPt.x}
                  y={labelPt.y}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill="#CBD5E1"
                  fontSize="10.5"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                  fontWeight="500"
                >
                  {p.label}
                </text>
              </g>
            );
          })}
        </svg>

        <div className="flex-1 w-full divide-y divide-white/[0.06]">
          {pillars.map((p) => {
            const rank = getRankDetails(p.rating);
            return (
              <div key={p.label} className="py-2 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <RankBadge tier={rank.tier.name} division={rank.division} size="sm" />
                  <div>
                    <span className="text-sm font-medium text-white block leading-tight">
                      {p.label}
                    </span>
                    <span className={`text-xs ${rank.tier.textClass}`}>{rank.label}</span>
                  </div>
                </div>
                <span className="font-mono text-sm font-semibold text-white tabular-nums">
                  {p.rating}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
