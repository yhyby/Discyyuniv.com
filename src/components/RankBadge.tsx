import { useId } from 'react';
import { LIFTOFF_TIERS, LiftoffTier, RankDivision } from '../utils/season';

interface RankBadgeProps {
  tier: LiftoffTier;
  division?: RankDivision;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

const SIZE_MAP = {
  sm: 'w-8 h-8',
  md: 'w-12 h-12',
  lg: 'w-16 h-16',
  xl: 'w-24 h-24',
} as const;

const SIZE_PX = {
  sm: 32,
  md: 48,
  lg: 64,
  xl: 96,
} as const;

function getTierRankIndex(tier: LiftoffTier): number {
  const idx = LIFTOFF_TIERS.findIndex((t) => t.name === tier);
  return idx >= 0 ? idx : 0;
}

const HIGHLIGHT_COLORS: Record<LiftoffTier, string> = {
  Beginner: '#E2E8F0',
  Bronze: '#FFD39B',
  Silver: '#FFFFFF',
  Gold: '#FFF5B8',
  Diamond: '#E0F2FE',
  Mythic: '#FFE4E6',
  Legendary: '#FEF9C3',
  Pro: '#DCE6FF',
  Master: '#F3E8FF',
  'Grand Master': '#FCE7F3',
  Elite: '#FFFFFF',
  Champion: '#FEFCE8',
  Titan: '#FFE4E6',
  Alien: '#CCFBF1',
};

const MID_SPECULAR: Record<LiftoffTier, string> = {
  Beginner: '#94A3B8',
  Bronze: '#E69952',
  Silver: '#E2E8F0',
  Gold: '#FACC15',
  Diamond: '#7DD3FC',
  Mythic: '#FB7185',
  Legendary: '#FCD34D',
  Pro: '#7C9BFF',
  Master: '#C084FC',
  'Grand Master': '#F472B6',
  Elite: '#D4D4D8',
  Champion: '#FDE047',
  Titan: '#FB7185',
  Alien: '#5EEAD4',
};

const DEEP_COLORS: Record<LiftoffTier, string> = {
  Beginner: '#0F172A',
  Bronze: '#2B1205',
  Silver: '#131D2E',
  Gold: '#381E03',
  Diamond: '#052238',
  Mythic: '#380414',
  Legendary: '#361502',
  Pro: '#0C1540',
  Master: '#1E0845',
  'Grand Master': '#380318',
  Elite: '#000000',
  Champion: '#301603',
  Titan: '#380312',
  Alien: '#02201E',
};

export function RankBadge({ tier, division, size = 'md' }: RankBadgeProps) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const idx = getTierRankIndex(tier);
  const meta = LIFTOFF_TIERS[idx];
  const highlight = HIGHLIGHT_COLORS[tier];
  const midSpec = MID_SPECULAR[tier];
  const deep = DEEP_COLORS[tier];
  const roman = division === 1 ? 'I' : division === 2 ? 'II' : division === 3 ? 'III' : null;
  const px = SIZE_PX[size];

  const gMetal = `rm_${uid}`;
  const gRim = `rr_${uid}`;
  const gBevel = `rb_${uid}`;
  const gCore = `rc_${uid}`;
  const gGem = `rg_${uid}`;
  const gSheen = `rsh_${uid}`;
  const cpBody = `cp_${uid}`;

  // Free Fire-inspired sharp angular V-crest & dagger-point silhouettes (original disc.yy geometry)
  const chassisPath =
    tier === 'Beginner'
      ? 'M40 12 L59 20 L59 47 L40 67 L21 47 L21 20 Z'
      : tier === 'Diamond'
      ? 'M40 5 L63 24 L56 48 L40 73 L24 48 L17 24 Z'
      : tier === 'Alien'
      ? 'M40 8 L64 18 L60 44 L40 73 L20 44 L16 18 Z'
      : 'M40 8 L62 16 L66 28 L57 50 L40 73 L23 50 L14 28 L18 16 Z';

  const innerFramePath =
    tier === 'Beginner'
      ? 'M40 18 L53 24 L53 45 L40 59 L27 45 L27 24 Z'
      : tier === 'Diamond'
      ? 'M40 13 L56 26 L51 45 L40 64 L29 45 L24 26 Z'
      : 'M40 14 L56 21 L59 30 L52 47 L40 64 L28 47 L21 30 L24 21 Z';

  // Progressive Aura System scaled by tier (0..13) AND division (I, II, III)
  const divOpacityBoost = division === 3 ? 0.12 : division === 2 ? 0.06 : 0;
  const divSpreadBoost = division === 3 ? 6 : division === 2 ? 3 : 0;

  const auraOpacity =
    idx === 0
      ? 0
      : Math.min(
          1,
          [0, 0.44, 0.52, 0.6, 0.68, 0.74, 0.8, 0.84, 0.88, 0.91, 0.94, 0.96, 0.98, 1][idx] +
            divOpacityBoost
        );

  const auraSpreadPct =
    idx === 0
      ? 0
      : [0, 18, 21, 24, 28, 31, 34, 37, 40, 42, 45, 48, 50, 54][idx] + divSpreadBoost;

  const auraBlurPx = Math.max(4, Math.round(((idx === 0 ? 0 : 4 + idx * 1.15) * px) / 48));

  const dropShadow =
    idx === 0
      ? undefined
      : tier === 'Elite'
      ? `drop-shadow(0 0 ${Math.max(3, Math.round(px * 0.08))}px #000000) drop-shadow(0 0 ${Math.max(5, Math.round(px * 0.14))}px #9CA3AF) drop-shadow(0 0 ${Math.max(7, Math.round(px * 0.2))}px #FFFFFF)`
      : idx <= 2
      ? `drop-shadow(0 0 ${Math.max(3, Math.round(px * 0.1))}px ${meta.color})`
      : idx <= 5
      ? `drop-shadow(0 0 ${Math.max(4, Math.round(px * 0.13))}px ${meta.color})`
      : idx <= 9
      ? `drop-shadow(0 0 ${Math.max(5, Math.round(px * 0.15))}px ${meta.color}) drop-shadow(0 0 ${Math.max(2, Math.round(px * 0.07))}px ${highlight})`
      : `drop-shadow(0 0 ${Math.max(6, Math.round(px * 0.19))}px ${meta.color}) drop-shadow(0 0 ${Math.max(3, Math.round(px * 0.09))}px ${highlight})`;

  const breatheDuration = `${Math.max(1.8, 4.2 - idx * 0.19).toFixed(2)}s`;
  const swirlDuration = `${Math.max(2.5, 8.2 - idx * 0.4).toFixed(2)}s`;
  const orbitDuration = `${Math.max(3.6, 12 - idx * 0.58).toFixed(2)}s`;
  const orbitRevDuration = `${Math.max(4.6, 14.5 - idx * 0.68).toFixed(2)}s`;
  const sheenDuration = `${Math.max(2.6, 5.4 - idx * 0.2).toFixed(2)}s`;

  const hasSparkles = idx >= 1;
  const hasAuraRing = idx >= 4;
  const hasFlareRays = idx >= 6;
  const hasOrbitNodes = idx >= 11;
  const hasSheen = idx >= 1;
  const hasRimGlint = idx >= 3;

  // Wing tier tiers — iconic wide swept razor blades!
  const wingStyle: 'none' | 'stub' | 'blade' | 'sovereign' | 'apex' =
    idx === 0
      ? 'none'
      : idx <= 2
      ? 'stub'
      : idx <= 5
      ? 'blade'
      : idx <= 9
      ? 'sovereign'
      : 'apex';

  const sparklePoints: Array<[number, number, number]> =
    idx === 1
      ? [[80, 22, 3.6]]
      : idx === 2
      ? [
          [16, 20, 3.5],
          [81, 24, 3.2],
        ]
      : idx === 3
      ? [
          [14, 18, 4.0],
          [82, 20, 3.6],
        ]
      : idx === 4
      ? [
          [12, 16, 4.2],
          [84, 18, 4.0],
          [48, 3, 3.5],
        ]
      : idx <= 6
      ? [
          [10, 16, 4.4],
          [86, 16, 4.2],
          [12, 70, 3.4],
          [84, 70, 3.4],
        ]
      : idx <= 9
      ? [
          [8, 14, 4.6],
          [88, 14, 4.6],
          [5, 48, 3.5],
          [91, 48, 3.5],
          [20, 84, 3.4],
          [76, 84, 3.4],
        ]
      : [
          [9, 13, 5.0],
          [87, 13, 5.0],
          [4, 46, 3.8],
          [92, 46, 3.8],
          [13, 80, 4.0],
          [83, 80, 4.0],
          [48, 2, 4.2],
        ];

  return (
    <span
      className={`relative inline-flex items-center justify-center ${SIZE_MAP[size]} shrink-0`}
      role="img"
      aria-label={`${tier}${roman ? ` ${roman}` : ''} rank emblem`}
    >
      {/* MOVING OUTER AURA BLOOM & SWIRLING VORTEX (Zero for Beginner) */}
      {auraOpacity > 0 && (
        <>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute rounded-full rank-aura-breathe"
            style={{
              inset: `-${auraSpreadPct}%`,
              background:
                tier === 'Elite'
                  ? `radial-gradient(circle, #FFFFFF 10%, #A1A1AA 26%, #27272A 44%, #000000 58%, rgba(255,255,255,0.45) 68%, transparent 78%)`
                  : idx >= 13
                  ? `radial-gradient(circle, #CCFBF1 14%, ${meta.color} 38%, ${meta.secondary} 62%, transparent 76%)`
                  : idx >= 10
                  ? `radial-gradient(circle, ${highlight} 12%, ${meta.color} 35%, ${meta.secondary} 58%, transparent 75%)`
                  : `radial-gradient(circle, ${meta.color} 18%, ${meta.secondary} 46%, transparent 74%)`,
              opacity: auraOpacity,
              filter: `blur(${auraBlurPx}px)`,
              animationDuration: breatheDuration,
            }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute rounded-full rank-aura-swirl"
            style={{
              inset: `-${Math.round(auraSpreadPct * 0.92)}%`,
              background:
                tier === 'Elite'
                  ? `conic-gradient(from 0deg, #000000 0deg, #52525B 36deg, #FFFFFF 70deg, transparent 105deg, #000000 140deg, #71717A 185deg, #F4F4F5 220deg, transparent 255deg, #09090B 290deg, #A1A1AA 328deg, #FFFFFF 355deg)`
                  : idx >= 13
                  ? `conic-gradient(from 0deg, transparent 0deg, ${meta.color} 45deg, #FFFFFF 80deg, transparent 130deg, #34D399 200deg, #99F6E4 245deg, transparent 300deg, ${meta.color} 345deg)`
                  : idx >= 6
                  ? `conic-gradient(from 0deg, transparent 0deg, ${meta.color} 55deg, ${highlight} 90deg, transparent 150deg, ${meta.secondary} 225deg, ${meta.color} 280deg, transparent 340deg)`
                  : `conic-gradient(from 0deg, transparent 0deg, ${meta.color} 55deg, transparent 140deg, ${highlight} 215deg, transparent 300deg)`,
              opacity: tier === 'Elite' ? 0.95 : Math.min(0.95, 0.28 + idx * 0.055),
              filter: `blur(${Math.max(4, auraBlurPx)}px)`,
              animationDuration: swirlDuration,
            }}
          />
          {tier === 'Elite' && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute rounded-full"
              style={{
                inset: `-${Math.round(auraSpreadPct * 0.48)}%`,
                border: '1.5px solid rgba(255,255,255,0.42)',
                boxShadow: 'inset 0 0 8px #000000, 0 0 10px rgba(255,255,255,0.35)',
              }}
            />
          )}
        </>
      )}

      <svg
        viewBox="0 0 96 96"
        className="relative z-10 w-full h-full overflow-visible"
        style={dropShadow ? { filter: dropShadow } : undefined}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gMetal} x1="8%" y1="0%" x2="92%" y2="100%">
            <stop offset="0%" stopColor={highlight} />
            <stop offset="28%" stopColor={midSpec} />
            <stop offset="56%" stopColor={meta.color} />
            <stop offset="82%" stopColor={meta.secondary} />
            <stop offset="100%" stopColor={midSpec} />
          </linearGradient>

          <linearGradient id={gRim} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.96" />
            <stop offset="35%" stopColor={highlight} stopOpacity="0.88" />
            <stop offset="70%" stopColor={meta.color} stopOpacity="0.7" />
            <stop offset="100%" stopColor={meta.secondary} stopOpacity="0.95" />
          </linearGradient>

          <linearGradient id={gBevel} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.54" />
            <stop offset="40%" stopColor={meta.color} stopOpacity="0.1" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.58" />
          </linearGradient>

          <radialGradient id={gCore} cx="50%" cy="32%" r="68%">
            <stop offset="0%" stopColor={midSpec} stopOpacity={idx <= 0 ? '0.2' : '0.46'} />
            <stop offset="38%" stopColor={meta.color} stopOpacity={idx <= 0 ? '0.16' : '0.32'} />
            <stop offset="74%" stopColor={deep} stopOpacity="0.96" />
            <stop offset="100%" stopColor="#05060B" stopOpacity="1" />
          </radialGradient>

          <linearGradient id={gGem} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="32%" stopColor={highlight} />
            <stop offset="70%" stopColor={meta.color} />
            <stop offset="100%" stopColor={meta.secondary} />
          </linearGradient>

          <linearGradient id={gSheen} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
            <stop offset="45%" stopColor="#FFFFFF" stopOpacity={idx >= 4 ? '0.56' : '0.32'} />
            <stop offset="55%" stopColor={highlight} stopOpacity={idx >= 4 ? '0.72' : '0.42'} />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>

          <clipPath id={cpBody}>
            <path d={chassisPath} />
          </clipPath>
        </defs>

        {/* Counter-rotating radial flare rays (Legendary → Alien) */}
        {hasFlareRays && (
          <g
            className="rank-aura-orbit-rev"
            style={{ animationDuration: orbitRevDuration }}
            opacity={idx >= 12 ? 0.85 : idx >= 9 ? 0.68 : 0.5}
          >
            {Array.from({ length: idx >= 13 ? 12 : idx >= 10 ? 8 : 6 }).map((_, i, arr) => {
              const angle = (360 / arr.length) * i;
              const rayStroke =
                tier === 'Elite'
                  ? i % 3 === 0
                    ? '#FFFFFF'
                    : i % 3 === 1
                    ? '#71717A'
                    : '#18181B'
                  : i % 2 === 0
                  ? '#FFFFFF'
                  : meta.color;
              return (
                <line
                  key={i}
                  x1="48"
                  y1={idx >= 12 ? 1 : 5}
                  x2="48"
                  y2="20"
                  stroke={rayStroke}
                  strokeWidth={idx >= 13 || tier === 'Elite' ? 2.2 : 1.6}
                  strokeLinecap="round"
                  transform={`rotate(${angle} 48 48)`}
                />
              );
            })}
          </g>
        )}

        {/* Spinning orbital ring & glowing nodes (Diamond → Alien) */}
        {hasAuraRing && (
          <g className="rank-aura-orbit" style={{ animationDuration: orbitDuration }}>
            <circle
              cx="48"
              cy="48"
              r={idx >= 12 ? 42 : 39}
              fill="none"
              stroke={tier === 'Elite' ? '#E4E4E7' : meta.color}
              strokeWidth={idx >= 11 || tier === 'Elite' ? 1.8 : idx >= 6 ? 1.4 : 1.1}
              strokeDasharray={tier === 'Alien' ? '6 5' : idx >= 10 ? '12 7' : '4 8'}
              strokeOpacity={idx >= 10 ? 0.9 : 0.66}
            />
            {(hasOrbitNodes || tier === 'Elite') && (
              <>
                <circle
                  cx="48"
                  cy={idx >= 12 ? 6 : 9}
                  r={tier === 'Alien' ? 3.2 : 2.8}
                  fill="#FFFFFF"
                />
                <circle
                  cx="48"
                  cy={idx >= 12 ? 90 : 87}
                  r={tier === 'Alien' ? 3.2 : 2.8}
                  fill={tier === 'Elite' ? '#09090B' : highlight}
                  stroke={tier === 'Elite' ? '#FFFFFF' : undefined}
                  strokeWidth={tier === 'Elite' ? 1.1 : undefined}
                />
                {(tier === 'Alien' || tier === 'Elite') && (
                  <>
                    <circle
                      cx="6"
                      cy="48"
                      r={tier === 'Alien' ? 2.8 : 2.3}
                      fill={tier === 'Elite' ? '#71717A' : '#99F6E4'}
                      stroke={tier === 'Elite' ? '#FFFFFF' : undefined}
                      strokeWidth={tier === 'Elite' ? 0.8 : undefined}
                    />
                    <circle
                      cx="90"
                      cy="48"
                      r={tier === 'Alien' ? 2.8 : 2.3}
                      fill={tier === 'Elite' ? '#71717A' : '#99F6E4'}
                      stroke={tier === 'Elite' ? '#FFFFFF' : undefined}
                      strokeWidth={tier === 'Elite' ? 0.8 : undefined}
                    />
                  </>
                )}
              </>
            )}
          </g>
        )}

        {/* Extra inner counter-rotating warp/eclipse ring for Elite & Alien */}
        {(tier === 'Alien' || tier === 'Elite') && (
          <circle
            cx="48"
            cy="48"
            r="34.5"
            fill="none"
            stroke={tier === 'Elite' ? '#52525B' : '#CCFBF1'}
            strokeWidth={tier === 'Elite' ? 1.8 : 1.5}
            strokeDasharray={tier === 'Elite' ? '10 6' : '14 6'}
            strokeOpacity="0.88"
            className="rank-aura-orbit-rev"
            style={{ animationDuration: tier === 'Elite' ? '6.2s' : '5.5s' }}
          />
        )}

        {/* Twinkling 4-point star sparkles (Bronze → Alien) */}
        {hasSparkles &&
          sparklePoints.map(([sx, sy, sr], i) => (
            <path
              key={i}
              className="rank-aura-twinkle"
              style={{
                animationDelay: `${(i * 0.37).toFixed(2)}s`,
                animationDuration: `${Math.max(1.2, 2.5 - idx * 0.08).toFixed(2)}s`,
              }}
              d={`M${sx} ${sy - sr} L${sx + sr * 0.28} ${sy - sr * 0.28} L${sx + sr} ${sy} L${sx + sr * 0.28} ${sy + sr * 0.28} L${sx} ${sy + sr} L${sx - sr * 0.28} ${sy + sr * 0.28} L${sx - sr} ${sy} L${sx - sr * 0.28} ${sy - sr * 0.28} Z`}
              fill={i % 2 === 0 ? '#FFFFFF' : highlight}
            />
          ))}

        {/* ORIGINAL FREE-FIRE-INSPIRED ANGULAR V-WING CREST */}
        <g transform="translate(8, 8)">
          {/* Swept Razor Blade Wings (Free Fire energy, original disc.yy geometry) */}
          {wingStyle === 'stub' && (
            <g fill={`url(#${gMetal})`} stroke={deep} strokeWidth="1.2" strokeLinejoin="round">
              <path d="M18 22 L7 16 L12 31 L19 36 Z" />
              <path d="M62 22 L73 16 L68 31 L61 36 Z" />
            </g>
          )}

          {wingStyle === 'blade' && (
            <g stroke={deep} strokeWidth="1.15" strokeLinejoin="round">
              {/* Left stepped twin blades */}
              <path d="M18 18 L1 9 L9 24 L20 31 Z" fill={`url(#${gMetal})`} />
              <path d="M17 31 L4 29 L11 42 L22 46 Z" fill={`url(#${gMetal})`} />
              <path d="M19 23 L7 17 M18 36 L9 35" stroke="#FFFFFF" strokeWidth="1" strokeOpacity="0.65" />
              {/* Right stepped twin blades */}
              <path d="M62 18 L79 9 L71 24 L60 31 Z" fill={`url(#${gMetal})`} />
              <path d="M63 31 L76 29 L69 42 L58 46 Z" fill={`url(#${gMetal})`} />
              <path d="M61 23 L73 17 M62 36 L71 35" stroke="#FFFFFF" strokeWidth="1" strokeOpacity="0.65" />
            </g>
          )}

          {wingStyle === 'sovereign' && (
            <g stroke={deep} strokeWidth="1.15" strokeLinejoin="round">
              {/* Left triple swept hawk pinions */}
              <path d="M19 16 L-1 4 L8 22 L20 28 Z" fill={`url(#${gMetal})`} />
              <path d="M17 26 L0 21 L9 35 L21 39 Z" fill={`url(#${gMetal})`} />
              <path d="M19 38 L5 41 L14 52 L24 52 Z" fill={`url(#${gMetal})`} />
              <path d="M18 20 L4 11 M18 31 L5 27 M20 43 L11 46" stroke="#FFFFFF" strokeWidth="1.05" strokeOpacity="0.7" />
              {/* Right triple swept hawk pinions */}
              <path d="M61 16 L81 4 L72 22 L60 28 Z" fill={`url(#${gMetal})`} />
              <path d="M63 26 L80 21 L71 35 L59 39 Z" fill={`url(#${gMetal})`} />
              <path d="M61 38 L75 41 L66 52 L56 52 Z" fill={`url(#${gMetal})`} />
              <path d="M62 20 L76 11 M62 31 L75 27 M60 43 L69 46" stroke="#FFFFFF" strokeWidth="1.05" strokeOpacity="0.7" />
            </g>
          )}

          {wingStyle === 'apex' && (
            <g stroke={deep} strokeWidth="1.2" strokeLinejoin="round">
              {/* Left colossal bio-mech soaring wings */}
              <path d="M20 14 L-3 0 L6 20 L19 26 Z" fill={`url(#${gGem})`} />
              <path d="M18 23 L-4 17 L6 33 L21 38 Z" fill={`url(#${gMetal})`} />
              <path d="M18 34 L1 37 L11 49 L23 48 Z" fill={`url(#${gMetal})`} />
              <path d="M22 45 L10 56 L22 60 L29 55 Z" fill={`url(#${gMetal})`} />
              <path d="M18 18 L2 8 M18 29 L2 24 M20 40 L7 42" stroke="#FFFFFF" strokeWidth="1.15" strokeOpacity="0.78" />
              {/* Right colossal bio-mech soaring wings */}
              <path d="M60 14 L83 0 L74 20 L61 26 Z" fill={`url(#${gGem})`} />
              <path d="M62 23 L84 17 L74 33 L59 38 Z" fill={`url(#${gMetal})`} />
              <path d="M62 34 L79 37 L69 49 L57 48 Z" fill={`url(#${gMetal})`} />
              <path d="M58 45 L70 56 L58 60 L51 55 Z" fill={`url(#${gMetal})`} />
              <path d="M62 18 L78 8 M62 29 L78 24 M60 40 L73 42" stroke="#FFFFFF" strokeWidth="1.15" strokeOpacity="0.78" />
            </g>
          )}

          {/* Top Sharp Crest / Horns / Crown */}
          {tier === 'Titan' && (
            <g stroke={deep} strokeWidth="1.2" strokeLinejoin="round">
              <path d="M24 18 L10 1 L31 12 Z" fill={`url(#${gGem})`} />
              <path d="M56 18 L70 1 L49 12 Z" fill={`url(#${gGem})`} />
              <path d="M40 0 L45 11 L40 15 L35 11 Z" fill={`url(#${gMetal})`} />
            </g>
          )}

          {tier === 'Alien' && (
            <g stroke={deep} strokeWidth="1.1" strokeLinejoin="round">
              <path d="M40 -1 L47 11 L40 16 L33 11 Z" fill={`url(#${gGem})`} />
              <path d="M23 14 L11 0 L30 9 Z" fill={`url(#${gMetal})`} />
              <path d="M57 14 L69 0 L50 9 Z" fill={`url(#${gMetal})`} />
            </g>
          )}

          {(tier === 'Legendary' ||
            tier === 'Master' ||
            tier === 'Grand Master' ||
            tier === 'Elite' ||
            tier === 'Champion') && (
            <g stroke={deep} strokeWidth="1.15" strokeLinejoin="round">
              <polygon
                points={
                  tier === 'Champion' || tier === 'Elite'
                    ? '20,19 24,4 33,14 40,0 47,14 56,4 60,19'
                    : '23,19 28,6 35,14 40,3 45,14 52,6 57,19'
                }
                fill={`url(#${gMetal})`}
              />
              <polygon
                points="40,5 42.6,10.5 40,14 37.4,10.5"
                fill="#FFFFFF"
                fillOpacity="0.92"
              />
            </g>
          )}

          {/* Outer Battle-Forged Metallic Frame */}
          <path
            d={chassisPath}
            fill={`url(#${gMetal})`}
            stroke={deep}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />

          {/* Sharp Top Shoulder Notch Bar (distinctive tactical emblem feel) */}
          {idx >= 1 && (
            <path
              d="M22 16 L40 9 L58 16 L54 20 L40 14.5 L26 20 Z"
              fill="#FFFFFF"
              fillOpacity="0.28"
            />
          )}

          {/* Recessed Obsidian Enamel Core Plate */}
          <path
            d={chassisPath}
            fill={`url(#${gCore})`}
            stroke={`url(#${gRim})`}
            strokeWidth={idx >= 7 ? '2.4' : '2'}
            strokeLinejoin="round"
            transform="translate(40 40) scale(0.89) translate(-40 -40)"
          />

          {/* 3D Left-Right Specular Facet Split + Moving Light Sweep */}
          <g clipPath={`url(#${cpBody})`}>
            <path d="M40 2 L74 2 L74 78 L40 78 Z" fill="#FFFFFF" fillOpacity="0.1" />
            <path d="M6 2 L40 2 L40 78 L6 78 Z" fill="#000000" fillOpacity="0.24" />
            <path d={chassisPath} fill={`url(#${gBevel})`} />

            {hasSheen && (
              <rect
                x="0"
                y="0"
                width="26"
                height="90"
                fill={`url(#${gSheen})`}
                className="rank-sheen-sweep"
                style={{ animationDuration: sheenDuration }}
              />
            )}
          </g>

          {/* Razor Inner Neon Frame */}
          <path
            d={innerFramePath}
            fill="none"
            stroke={`url(#${gRim})`}
            strokeWidth="1.3"
            strokeOpacity="0.9"
            strokeLinejoin="round"
          />

          {/* Bottom Dagger Tip Accent */}
          {idx >= 2 && (
            <polygon
              points="36,61 40,71 44,61 40,64"
              fill={`url(#${gGem})`}
            />
          )}

          {/* Center Original Tactical Emblem Insignia */}
          {tier === 'Beginner' && (
            <g>
              <polygon points="40,25 48,33 40,41 32,33" fill={`url(#${gMetal})`} stroke={deep} strokeWidth="0.9" />
              <polyline points="29,46 40,54 51,46" fill="none" stroke={highlight} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          )}
          {tier === 'Bronze' && (
            <g>
              <polygon points="40,22 49,31 40,40 31,31" fill={`url(#${gGem})`} stroke={deep} strokeWidth="1" />
              <polygon points="40,22 44.5,31 40,35 35.5,31" fill="#FFFFFF" fillOpacity="0.7" />
              <polyline points="27,44 40,53 53,44" fill="none" stroke={highlight} strokeWidth="3.1" strokeLinecap="round" strokeLinejoin="round" />
              <polyline points="31,51 40,58 49,51" fill="none" stroke={meta.color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          )}
          {tier === 'Silver' && (
            <g>
              {/* Twin crossed blade chevrons */}
              <polygon points="40,19 49,30 40,43 31,30" fill={`url(#${gGem})`} stroke={deep} strokeWidth="1" />
              <polygon points="40,19 45,30 40,36 35,30" fill="#FFFFFF" fillOpacity="0.78" />
              <polyline points="26,44 40,53 54,44" fill="none" stroke="#FFFFFF" strokeWidth="3.1" strokeLinecap="round" strokeLinejoin="round" />
              <polyline points="30,51 40,58 50,51" fill="none" stroke={midSpec} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          )}
          {tier === 'Gold' && (
            <g>
              {/* Tactical winged star crest */}
              <polygon points="40,19 43.4,28 53,28.5 45.4,34 48,43.5 40,38 32,43.5 34.6,34 27,28.5 36.6,28" fill={`url(#${gGem})`} stroke={deep} strokeWidth="0.9" />
              <polygon points="40,22.5 42,29 40,32.5 38,29" fill="#FFFFFF" fillOpacity="0.9" />
              <polyline points="26,46 40,55 54,46" fill="none" stroke={highlight} strokeWidth="3.1" strokeLinecap="round" strokeLinejoin="round" />
              <polyline points="30,53 40,60 50,53" fill="none" stroke={meta.color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          )}
          {tier === 'Diamond' && (
            <g>
              {/* Split crystalline diamond core */}
              <polygon points="40,17 55,30 40,52 25,30" fill={`url(#${gGem})`} stroke={deep} strokeWidth="1" />
              <polygon points="40,17 48,30 40,52 32,30" fill="#FFFFFF" fillOpacity="0.45" />
              <polygon points="40,17 45,25 35,25" fill="#FFFFFF" fillOpacity="0.92" />
              <line x1="25" y1="30" x2="55" y2="30" stroke="#FFFFFF" strokeWidth="1.2" strokeOpacity="0.92" />
            </g>
          )}
          {tier === 'Mythic' && (
            <g>
              {/* Crimson lotus shard + razor V */}
              <path d="M40 16 L47 31 L40 48 L33 31 Z" fill={`url(#${gGem})`} stroke={deep} strokeWidth="0.9" />
              <path d="M40 16 L43.5 29 L40 33 L36.5 29 Z" fill="#FFFFFF" fillOpacity="0.9" />
              <path d="M40 46 L27 27 L24 39 Z" fill={`url(#${gMetal})`} stroke={deep} strokeWidth="0.8" />
              <path d="M40 46 L53 27 L56 39 Z" fill={`url(#${gMetal})`} stroke={deep} strokeWidth="0.8" />
              <polyline points="26,48 40,57 54,48" fill="none" stroke={highlight} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          )}
          {tier === 'Legendary' && (
            <g>
              {/* Solar sunburst crest */}
              <polygon points="40,16 44,26 54.5,23 48,32 56.5,37 46.5,39.5 48.5,49 40,42.5 31.5,49 33.5,39.5 23.5,37 32,32 25.5,23 36,26" fill={`url(#${gGem})`} stroke={deep} strokeWidth="0.8" />
              <circle cx="40" cy="33" r="4.8" fill="#FFFFFF" />
              <polyline points="27,49 40,58 53,49" fill="none" stroke={highlight} strokeWidth="2.9" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          )}
          {tier === 'Pro' && (
            <g>
              {/* Electric strike bolt */}
              <polygon points="44,17 30,37 40,37 35,54 51,31 41,31" fill={`url(#${gGem})`} stroke={deep} strokeWidth="1" strokeLinejoin="round" />
              <polyline points="42,21 34,34 40,34" fill="none" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
              <polyline points="26,48 40,57 54,48" fill="none" stroke={highlight} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          )}
          {tier === 'Master' && (
            <g>
              <polygon points="40,19 52,33 40,48 28,33" fill={`url(#${gGem})`} stroke={deep} strokeWidth="0.9" />
              <polygon points="40,19 46.5,33 40,39 33.5,33" fill="#FFFFFF" fillOpacity="0.86" />
              <polyline points="25,46 40,55 55,46" fill="none" stroke={highlight} strokeWidth="2.9" strokeLinecap="round" strokeLinejoin="round" />
              <polyline points="30,53 40,60 50,53" fill="none" stroke={meta.color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          )}
          {tier === 'Grand Master' && (
            <g>
              <polygon points="40,18 53,32 40,47 27,32" fill={`url(#${gGem})`} stroke={deep} strokeWidth="0.9" />
              <polygon points="40,18 46.5,32 40,38.5 33.5,32" fill="#FFFFFF" fillOpacity="0.9" />
              <polyline points="24,43 40,52 56,43" fill="none" stroke={highlight} strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round" />
              <polyline points="28,49 40,57 52,49" fill="none" stroke={meta.color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              <polyline points="32,55 40,61 48,55" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          )}
          {tier === 'Elite' && (
            <g>
              <path d="M40 16 C46.5 24 52 30 49.5 39 C47.5 44.5 43.2 47.5 40 47.5 C36.8 47.5 32.5 44.5 30.5 39 C28 30.5 33.5 26 40 16 Z" fill={`url(#${gGem})`} stroke={deep} strokeWidth="0.9" />
              <path d="M40 25.5 C43 30 44.6 33.5 43.5 38.5 C42.6 41.2 41.1 42.8 40 42.8 C38.9 42.8 37.4 41.2 36.5 38.5 C35.4 33.5 37.6 30 40 25.5 Z" fill="#FFFFFF" />
              <polyline points="25,48 40,57 55,48" fill="none" stroke={highlight} strokeWidth="2.9" strokeLinecap="round" strokeLinejoin="round" />
              <polyline points="30,54 40,61 50,54" fill="none" stroke={meta.color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          )}
          {tier === 'Champion' && (
            <g>
              <polygon points="40,18 44.4,28.5 55.5,29.5 47,36.8 49.8,47.5 40,42 30.2,47.5 33,36.8 24.5,29.5 35.6,28.5" fill={`url(#${gGem})`} stroke={deep} strokeWidth="1" />
              <polygon points="40,24 43.2,32 40,38.5 36.8,32" fill="#FFFFFF" fillOpacity="0.94" />
              <polyline points="25,48 40,57 55,48" fill="none" stroke={highlight} strokeWidth="3.1" strokeLinecap="round" strokeLinejoin="round" />
              <polyline points="30,54 40,61 50,54" fill="none" stroke={meta.color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          )}
          {tier === 'Titan' && (
            <g>
              <path d="M25 23 L40 31 L55 23 L49.5 39 L40 49.5 L30.5 39 Z" fill={`url(#${gMetal})`} stroke={deep} strokeWidth="1" strokeLinejoin="round" />
              <polygon points="40,29 47.5,35 40,44.5 32.5,35" fill="#FFFFFF" />
              <polyline points="25,48 40,57 55,48" fill="none" stroke={highlight} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              <polyline points="29,54 40,62 51,54" fill="none" stroke={meta.color} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          )}
          {tier === 'Alien' && (
            <g>
              <path d="M40 18 C27.5 18 23.5 27 26.5 36.5 C28.8 43.5 35.2 49 40 49 C44.8 49 51.2 43.5 53.5 36.5 C56.5 27 52.5 18 40 18 Z" fill={`url(#${gGem})`} stroke={deep} strokeWidth="1.2" />
              <polygon points="40,21 43.2,26.5 40,29.5 36.8,26.5" fill="#FFFFFF" fillOpacity="0.95" />
              <path d="M29.2 33.2 C31.6 30.4 36.8 31.8 38.4 37.2 C35.2 39 30.6 37.4 29.2 33.2 Z" fill="#020617" />
              <path d="M50.8 33.2 C48.4 30.4 43.2 31.8 41.6 37.2 C44.8 39 49.4 37.4 50.8 33.2 Z" fill="#020617" />
              <ellipse cx="33.4" cy="34" rx="2.0" ry="1.0" transform="rotate(24 33.4 34)" fill="#99F6E4" />
              <ellipse cx="46.6" cy="34" rx="2.0" ry="1.0" transform="rotate(-24 46.6 34)" fill="#99F6E4" />
              <polyline points="26,50 40,59 54,50" fill="none" stroke={highlight} strokeWidth="2.9" strokeLinecap="round" strokeLinejoin="round" />
              <polyline points="31,56 40,63 49,56" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          )}

          {/* Corner specular star glint on Gold+ crests */}
          {hasRimGlint && (
            <path
              d="M21 15 L22.2 19.2 L26.5 20.5 L22.2 21.8 L21 26 L19.8 21.8 L15.5 20.5 L19.8 19.2 Z"
              fill="#FFFFFF"
              className="rank-aura-twinkle"
              style={{ animationDuration: '2.4s' }}
            />
          )}

          {/* Forged V-Banner Division Plate (I / II / III) */}
          {roman && (
            <g>
              <polygon
                points="26,62 54,62 57,69.5 40,78 23,69.5"
                fill="#05060B"
                stroke={`url(#${gRim})`}
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <text
                x="40"
                y="71.4"
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="9.8"
                fontWeight="800"
                fontFamily="Space Grotesk, Plus Jakarta Sans, sans-serif"
                letterSpacing="0.6"
              >
                {roman}
              </text>
            </g>
          )}
        </g>
      </svg>
    </span>
  );
}
