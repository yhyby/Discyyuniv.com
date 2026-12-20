import { useState } from 'react';
import { DailyLog, WorkoutLog } from '../types/ironline';

interface WeeklyPulseChartProps {
  dailyLogs: DailyLog[];
  workouts: WorkoutLog[];
}

export function WeeklyPulseChart({ dailyLogs, workouts }: WeeklyPulseChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const days = Array.from({ length: 7 }).map((_, idx) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - idx));
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const label = d.toLocaleDateString('en-US', { weekday: 'short' });

    const protocolXp = dailyLogs.find((l) => l.dateKey === key)?.earnedXp ?? 0;
    const workoutXp = workouts
      .filter((w) => {
        if (!w.createdAt || typeof w.createdAt !== 'object') return false;
        const maybeTs = w.createdAt as { toDate?: () => Date };
        if (typeof maybeTs.toDate !== 'function') return false;
        const wd = maybeTs.toDate();
        const wKey = `${wd.getFullYear()}-${String(wd.getMonth() + 1).padStart(2, '0')}-${String(wd.getDate()).padStart(2, '0')}`;
        return wKey === key;
      })
      .reduce((sum, w) => sum + w.xpEarned, 0);

    return {
      key,
      label,
      protocolXp,
      workoutXp,
      totalXp: protocolXp + workoutXp,
    };
  });

  const maxXp = Math.max(200, ...days.map((d) => d.totalXp));
  const chartHeight = 140;
  const activeDay = hoveredIdx !== null ? days[hoveredIdx] : days[days.length - 1];

  return (
    <div className="bg-[#10121C] border border-white/[0.08] rounded-2xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-white/[0.08]">
        <div>
          <h3 className="text-base font-semibold text-white">7-Day Output Telemetry</h3>
          <p className="text-xs text-[#9AA4B8]">
            Combined daily quest XP and verified workout XP
          </p>
        </div>
        <div className="text-xs text-[#9AA4B8] font-mono tabular-nums">
          {activeDay.label} ({activeDay.key}):{' '}
          <span className="text-white font-semibold">{activeDay.totalXp} XP</span>
          {' · '}
          <span className="text-[#7C9BFF]">{activeDay.workoutXp} train</span>
          {' / '}
          <span className="text-emerald-400">{activeDay.protocolXp} quest</span>
        </div>
      </div>

      <div className="relative pt-2">
        <svg viewBox="0 0 640 180" className="w-full h-44 overflow-visible" role="img" aria-label="7-day XP output bar chart">
          {/* Reference Gridlines */}
          {[0, 0.5, 1].map((ratio) => {
            const y = chartHeight - ratio * chartHeight + 10;
            const val = Math.round(maxXp * ratio);
            return (
              <g key={ratio}>
                <line
                  x1="36"
                  y1={y}
                  x2="632"
                  y2={y}
                  stroke="rgba(255,255,255,0.07)"
                  strokeWidth="1"
                  strokeDasharray={ratio > 0 ? '3 4' : undefined}
                />
                <text
                  x="0"
                  y={y + 4}
                  fill="#9AA4B8"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {val}
                </text>
              </g>
            );
          })}

          {days.map((day, idx) => {
            const slotWidth = 84;
            const x = 50 + idx * slotWidth;
            const barWidth = 34;
            const totalH = (day.totalXp / maxXp) * chartHeight;
            const workoutH = (day.workoutXp / maxXp) * chartHeight;
            const protocolH = (day.protocolXp / maxXp) * chartHeight;
            const baseY = chartHeight + 10;
            const isHovered = hoveredIdx === idx;

            return (
              <g
                key={day.key}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                {/* Background column track */}
                <rect
                  x={x}
                  y={10}
                  width={barWidth}
                  height={chartHeight}
                  rx="4"
                  fill={isHovered ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.015)'}
                />

                {/* Protocol XP segment (bottom) */}
                {protocolH > 0 && (
                  <rect
                    x={x}
                    y={baseY - protocolH}
                    width={barWidth}
                    height={protocolH}
                    rx="3"
                    fill="#10B981"
                    opacity={isHovered ? 1 : 0.85}
                  />
                )}

                {/* Workout XP segment (top) */}
                {workoutH > 0 && (
                  <rect
                    x={x}
                    y={baseY - totalH}
                    width={barWidth}
                    height={workoutH}
                    rx="3"
                    fill="#5B7CFF"
                    opacity={isHovered ? 1 : 0.92}
                  />
                )}

                <text
                  x={x + barWidth / 2}
                  y={170}
                  textAnchor="middle"
                  fill={isHovered ? '#FFFFFF' : '#9CA3AF'}
                  fontSize="11"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                  fontWeight={isHovered ? '600' : '400'}
                >
                  {day.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
