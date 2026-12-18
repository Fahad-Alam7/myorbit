import React, { useEffect, useState, useRef } from 'react';
import { Play, Pause, RotateCcw, CheckCircle2 } from 'lucide-react';
import { MagneticButton, SlidingPillTabs } from './motion';

const PRESETS = [
  { value: '25', label: '25m Focus' },
  { value: '50', label: '50m Deep' },
  { value: 'custom', label: 'Custom' },
];

/**
 * Isolated Pomodoro Timer Engine.
 * Designed as a clean drop-in boundary: calls `onComplete({ minutes, mode })` when a session finishes.
 */
export default function PomodoroEngine({ onComplete }) {
  const [preset, setPreset] = useState('25');
  const [customMins, setCustomMins] = useState(15);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [justCompleted, setJustCompleted] = useState(false);

  const totalMinutes = preset === 'custom' ? Math.max(1, Number(customMins) || 15) : Number(preset);
  const totalSeconds = totalMinutes * 60;
  const completedCallbackRef = useRef(onComplete);
  completedCallbackRef.current = onComplete;

  useEffect(() => {
    setRunning(false);
    setJustCompleted(false);
    setSecondsLeft(totalMinutes * 60);
  }, [preset, totalMinutes]);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(id);
          setRunning(false);
          setJustCompleted(true);
          completedCallbackRef.current?.({
            minutes: totalMinutes,
            mode: preset === '50' ? 'deep' : 'pomodoro',
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running, totalMinutes, preset]);

  const minsDisplay = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secsDisplay = String(secondsLeft % 60).padStart(2, '0');
  const progressPct = totalSeconds > 0 ? ((totalSeconds - secondsLeft) / totalSeconds) * 100 : 0;

  const size = 240;
  const stroke = 12;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ - (progressPct / 100) * circ;

  const handleReset = () => {
    setRunning(false);
    setJustCompleted(false);
    setSecondsLeft(totalSeconds);
  };

  const handleFinishEarly = () => {
    const elapsed = Math.max(1, Math.round((totalSeconds - secondsLeft) / 60) || totalMinutes);
    setRunning(false);
    setJustCompleted(true);
    completedCallbackRef.current?.({
      minutes: elapsed,
      mode: preset === '50' ? 'deep' : 'pomodoro',
    });
    setSecondsLeft(totalSeconds);
  };

  return (
    <div className="flex flex-col items-center space-y-6">
      <SlidingPillTabs
        items={PRESETS}
        value={preset}
        onChange={setPreset}
        layoutId="focus-presets"
        variant="glass"
      />

      {preset === 'custom' && (
        <div className="flex items-center gap-2">
          <label className="text-xs font-bold text-slate-500">Minutes:</label>
          <input
            type="number"
            min="1"
            max="180"
            value={customMins}
            onChange={(e) => setCustomMins(e.target.value)}
            className="w-20 px-3 py-1.5 rounded-full bg-white/80 border border-white text-sm font-bold text-center focus:outline-none focus:ring-2 focus:ring-orange-400"
          />
        </div>
      )}

      {/* Circular Ring Progress */}
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="transparent"
            stroke="rgba(148, 163, 184, 0.2)"
            strokeWidth={stroke}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="transparent"
            stroke="#FF7A2F"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={dashOffset}
            className="transition-all duration-500"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-5xl font-extrabold tracking-tight text-slate-900 tabular-nums">
            {minsDisplay}:{secsDisplay}
          </span>
          <span className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">
            {running ? 'Focusing' : justCompleted ? 'Completed' : 'Ready'}
          </span>
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-3">
        <MagneticButton
          onClick={() => {
            setJustCompleted(false);
            setRunning((r) => !r);
          }}
          className="h-12 px-7 rounded-full bg-[#FF7A2F] hover:bg-orange-600 text-white text-sm font-bold inline-flex items-center gap-2 shadow-lg shadow-orange-500/25"
        >
          {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
          <span>{running ? 'Pause' : 'Start Focus'}</span>
        </MagneticButton>

        <button
          type="button"
          onClick={handleReset}
          aria-label="Reset timer"
          className="w-12 h-12 rounded-full bg-white/80 hover:bg-white border border-white text-slate-700 flex items-center justify-center shadow-sm transition-colors"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={handleFinishEarly}
          title="Log session now"
          className="h-12 px-4 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>Log</span>
        </button>
      </div>
    </div>
  );
}
