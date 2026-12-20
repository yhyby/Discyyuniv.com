import { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';

interface TimerPreset {
  id: string;
  label: string;
  workSeconds: number;
  restSeconds: number;
  rounds: number;
}

const PRESETS: TimerPreset[] = [
  { id: 'hiit', label: '45/15 Conditioning', workSeconds: 45, restSeconds: 15, rounds: 8 },
  { id: 'emom', label: '60s EMOM', workSeconds: 60, restSeconds: 0, rounds: 10 },
  { id: 'focus', label: '25m Deep Block', workSeconds: 1500, restSeconds: 0, rounds: 1 },
];

export function IntervalTimer({
  onCompleteBlock,
}: {
  onCompleteBlock?: (minutes: number, label: string) => void;
}) {
  const [preset, setPreset] = useState<TimerPreset>(PRESETS[0]);
  const [isRunning, setIsRunning] = useState(false);
  const [phase, setPhase] = useState<'work' | 'rest'>('work');
  const [round, setRound] = useState(1);
  const [secondsLeft, setSecondsLeft] = useState(PRESETS[0].workSeconds);
  const [muted, setMuted] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const playBeep = (freq = 660, duration = 0.12) => {
    if (muted || typeof window === 'undefined') return;
    try {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new Ctx();
      }
      const ctx = audioCtxRef.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch {
      // ignore audio context restrictions
    }
  };

  useEffect(() => {
    if (!isRunning) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev > 1) return prev - 1;

        if (phase === 'work') {
          if (preset.restSeconds > 0) {
            playBeep(520, 0.14);
            setPhase('rest');
            return preset.restSeconds;
          }
          if (round < preset.rounds) {
            playBeep(740, 0.14);
            setRound((r) => r + 1);
            return preset.workSeconds;
          }
          playBeep(880, 0.3);
          setIsRunning(false);
          const totalMins = Math.max(
            5,
            Math.round(((preset.workSeconds + preset.restSeconds) * preset.rounds) / 60)
          );
          onCompleteBlock?.(totalMins, preset.label);
          return 0;
        }

        if (round < preset.rounds) {
          playBeep(740, 0.14);
          setRound((r) => r + 1);
          setPhase('work');
          return preset.workSeconds;
        }
        playBeep(880, 0.3);
        setIsRunning(false);
        const totalMins = Math.max(
          5,
          Math.round(((preset.workSeconds + preset.restSeconds) * preset.rounds) / 60)
        );
        onCompleteBlock?.(totalMins, preset.label);
        return 0;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isRunning, phase, round, preset, muted, onCompleteBlock]);

  const selectPreset = (next: TimerPreset) => {
    setIsRunning(false);
    setPreset(next);
    setPhase('work');
    setRound(1);
    setSecondsLeft(next.workSeconds);
  };

  const resetTimer = () => {
    setIsRunning(false);
    setPhase('work');
    setRound(1);
    setSecondsLeft(preset.workSeconds);
  };

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const totalPhaseSeconds = phase === 'work' ? preset.workSeconds : Math.max(1, preset.restSeconds);
  const progress = secondsLeft / totalPhaseSeconds;
  const radius = 78;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progress);

  return (
    <div className="bg-[#10121C] border border-white/[0.08] rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-[#F4F6FB]">Training Chronograph</h3>
          <p className="text-xs text-[#9AA4B8]">
            Round <span className="font-mono tabular-nums text-white">{round}/{preset.rounds}</span> ·{' '}
            {phase === 'work' ? 'Work Interval' : 'Recovery Window'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setMuted((m) => !m)}
          aria-label={muted ? 'Unmute interval cue' : 'Mute interval cue'}
          className="h-10 w-10 flex items-center justify-center rounded-xl border border-white/10 text-[#9AA4B8] hover:text-white hover:border-white/20 transition-colors shrink-0"
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
      </div>

      <div className="flex items-center gap-1 p-1 bg-[#07080D] rounded-xl border border-white/[0.06]">
        {PRESETS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => selectPreset(item)}
            className={`flex-1 px-2.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap truncate ${
              preset.id === item.id
                ? 'bg-[#181B2A] text-white border border-white/10'
                : 'text-[#9AA4B8] hover:text-white'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Precision SVG Chronograph Dial */}
      <div className="relative flex items-center justify-center py-2">
        <svg viewBox="0 0 200 200" className="w-48 h-48 -rotate-90" aria-hidden="true">
          <circle
            cx="100"
            cy="100"
            r="92"
            fill="none"
            stroke="rgba(255,255,255,0.06)"
            strokeWidth="1"
          />
          {Array.from({ length: 60 }).map((_, i) => {
            const angle = (i * 6 * Math.PI) / 180;
            const isMajor = i % 5 === 0;
            const r1 = isMajor ? 84 : 86.5;
            const r2 = 90;
            const x1 = 100 + r1 * Math.cos(angle);
            const y1 = 100 + r1 * Math.sin(angle);
            const x2 = 100 + r2 * Math.cos(angle);
            const y2 = 100 + r2 * Math.sin(angle);
            return (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={isMajor ? 'rgba(124,155,255,0.45)' : 'rgba(255,255,255,0.1)'}
                strokeWidth={isMajor ? '1.5' : '0.8'}
              />
            );
          })}
          <circle
            cx="100"
            cy="100"
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.07)"
            strokeWidth="5.5"
          />
          <circle
            cx="100"
            cy="100"
            r={radius}
            fill="none"
            stroke={phase === 'work' ? '#5B7CFF' : '#10B981'}
            strokeWidth="5.5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            className="transition-[stroke-dashoffset] duration-300 ease-out"
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span
            className={`font-mono text-4xl font-bold tracking-tight tabular-nums ${
              phase === 'work' ? 'text-white' : 'text-emerald-400'
            }`}
          >
            {mins}:{secs}
          </span>
          <span
            className={`text-xs font-medium mt-1 ${
              phase === 'work' ? 'text-[#7C9BFF]' : 'text-emerald-400'
            }`}
          >
            {isRunning
              ? phase === 'work'
                ? 'Active Work'
                : 'Rest Window'
              : secondsLeft === 0
              ? 'Session Complete'
              : 'Standby'}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => {
            if (secondsLeft === 0) resetTimer();
            setIsRunning((r) => !r);
          }}
          className="flex-1 h-11 px-4 bg-[#5B7CFF] hover:bg-[#496BFF] text-white text-sm font-semibold rounded-xl flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
        >
          {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          <span>{isRunning ? 'Pause' : secondsLeft === 0 ? 'Restart' : 'Start Clock'}</span>
        </button>
        <button
          type="button"
          onClick={resetTimer}
          className="h-11 px-4 bg-[#161927] hover:bg-[#1E2235] border border-white/10 text-[#F4F6FB] text-sm font-medium rounded-xl flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Reset</span>
        </button>
      </div>
    </div>
  );
}
