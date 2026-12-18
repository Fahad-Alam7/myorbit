import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

const CLOCK_THEMES = {
  indigo: {
    top: 'bg-[#182034]',
    bottom: 'bg-[#1E2942]',
    text: 'text-indigo-50',
    border: 'border-indigo-400/25',
    split: 'bg-[#0B0F1A]',
    accent: 'text-indigo-400',
    dot: 'bg-indigo-400',
    swatch: 'from-indigo-500 to-[#1E2942]',
  },
  obsidian: {
    top: 'bg-[#1C1C1E]',
    bottom: 'bg-[#252528]',
    text: 'text-zinc-100',
    border: 'border-white/10',
    split: 'bg-[#0E0E10]',
    accent: 'text-zinc-400',
    dot: 'bg-zinc-400',
    swatch: 'from-zinc-600 to-zinc-900',
  },
  crimson: {
    top: 'bg-[#23141C]',
    bottom: 'bg-[#2E1923]',
    text: 'text-rose-100',
    border: 'border-rose-400/25',
    split: 'bg-[#10080C]',
    accent: 'text-rose-400',
    dot: 'bg-rose-400',
    swatch: 'from-rose-500 to-[#2E1923]',
  },
  emerald: {
    top: 'bg-[#112220]',
    bottom: 'bg-[#162D29]',
    text: 'text-emerald-100',
    border: 'border-emerald-400/25',
    split: 'bg-[#07100E]',
    accent: 'text-emerald-400',
    dot: 'bg-emerald-400',
    swatch: 'from-emerald-500 to-[#162D29]',
  },
};

function FlipTile({ value, label, themeKey, badge }) {
  const t = CLOCK_THEMES[themeKey] || CLOCK_THEMES.indigo;
  return (
    <div className="flex flex-col items-center gap-2 sm:gap-3">
      <div
        className={`relative w-[78px] h-[84px] sm:w-32 sm:h-36 md:w-40 md:h-44 rounded-2xl sm:rounded-[24px] border shadow-xl flex flex-col overflow-hidden select-none ${t.top} ${t.border}`}
      >
        {badge && (
          <span
            className={`absolute top-1.5 left-2 sm:top-2.5 sm:left-3 z-20 text-[9px] sm:text-xs font-extrabold tracking-wider px-1.5 py-0.5 rounded bg-black/25 ${t.accent}`}
          >
            {badge}
          </span>
        )}
        <div className={`relative w-full h-1/2 overflow-hidden flex items-end justify-center ${t.top}`}>
          <span
            className={`text-[2.2rem] sm:text-[4rem] md:text-[5rem] font-extrabold leading-none translate-y-1/2 tabular-nums ${t.text}`}
          >
            {value}
          </span>
        </div>
        <motion.div
          key={value}
          initial={{ rotateX: -55, opacity: 0.85 }}
          animate={{ rotateX: 0, opacity: 1 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          style={{ transformOrigin: 'top center' }}
          className={`relative w-full h-1/2 overflow-hidden flex items-start justify-center shadow-inner ${t.bottom}`}
        >
          <span
            className={`text-[2.2rem] sm:text-[4rem] md:text-[5rem] font-extrabold leading-none -translate-y-1/2 tabular-nums ${t.text}`}
          >
            {value}
          </span>
        </motion.div>
        <div className={`absolute top-1/2 inset-x-0 h-[3px] -translate-y-1/2 z-10 ${t.split}`} />
      </div>
      <span className="text-[10px] sm:text-xs font-bold tracking-[0.14em] uppercase text-slate-500">
        {label}
      </span>
    </div>
  );
}

export default function FlipClockView() {
  const [prefs, setPrefs] = useState(() => {
    try {
      const saved = localStorage.getItem('focusflow_clock_v1');
      return saved ? JSON.parse(saved) : { is24Hour: false, showSeconds: true, theme: 'indigo' };
    } catch {
      return { is24Hour: false, showSeconds: true, theme: 'indigo' };
    }
  });

  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 250);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('focusflow_clock_v1', JSON.stringify(prefs));
    } catch {
      // ignore
    }
  }, [prefs]);

  let hours = now.getHours();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  if (!prefs.is24Hour) {
    hours = hours % 12 || 12;
  }
  const hh = String(hours).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  const t = CLOCK_THEMES[prefs.theme] || CLOCK_THEMES.indigo;

  const dateText = now.toLocaleDateString('en-IN', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div className="glass-card rounded-[32px] p-4 sm:p-8 flex flex-col items-center gap-6 sm:gap-8">
      <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-2.5">
        <span className="text-xs sm:text-sm font-semibold text-slate-700 bg-white/80 border border-white px-4 py-1.5 rounded-full text-center">
          {dateText}
        </span>
        <span className="text-[11px] font-extrabold tracking-[0.14em] uppercase px-3.5 py-1.5 rounded-full bg-slate-900 text-white">
          LIVE CLOCK
        </span>
      </div>

      {/* Flip Clock Stage */}
      <div className="flex items-center justify-center gap-2 sm:gap-4 py-2 w-full">
        <FlipTile
          value={hh}
          label="Hours"
          themeKey={prefs.theme}
          badge={!prefs.is24Hour ? ampm : undefined}
        />

        <div className="flex flex-col gap-2 sm:gap-3 pb-6">
          <span className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full ${t.dot}`} />
          <span className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full ${t.dot}`} />
        </div>

        <FlipTile value={mm} label="Minutes" themeKey={prefs.theme} />

        {prefs.showSeconds && (
          <>
            <div className="flex flex-col gap-2 sm:gap-3 pb-6">
              <span className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full ${t.dot}`} />
              <span className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full ${t.dot}`} />
            </div>
            <FlipTile value={ss} label="Seconds" themeKey={prefs.theme} />
          </>
        )}
      </div>

      {/* Controls */}
      <div className="w-full pt-4 border-t border-white/80 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap justify-center">
          <button
            type="button"
            onClick={() => setPrefs((p) => ({ ...p, is24Hour: false }))}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
              !prefs.is24Hour
                ? 'orbit-pill-active border-transparent'
                : 'bg-white/75 text-slate-600 border-white'
            }`}
          >
            12H
          </button>
          <button
            type="button"
            onClick={() => setPrefs((p) => ({ ...p, is24Hour: true }))}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
              prefs.is24Hour
                ? 'orbit-pill-active border-transparent'
                : 'bg-white/75 text-slate-600 border-white'
            }`}
          >
            24H
          </button>
          <button
            type="button"
            onClick={() => setPrefs((p) => ({ ...p, showSeconds: !p.showSeconds }))}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
              prefs.showSeconds
                ? 'orbit-pill-active border-transparent'
                : 'bg-white/75 text-slate-600 border-white'
            }`}
          >
            Seconds: {prefs.showSeconds ? 'ON' : 'OFF'}
          </button>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Style:
          </span>
          {Object.entries(CLOCK_THEMES).map(([key, val]) => (
            <button
              key={key}
              type="button"
              onClick={() => setPrefs((p) => ({ ...p, theme: key }))}
              aria-label={`Clock theme ${key}`}
              className={`w-6 h-6 rounded-full bg-gradient-to-br ${val.swatch} border-2 transition-transform hover:scale-110 ${
                prefs.theme === key ? 'border-slate-900 scale-110 shadow' : 'border-white'
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
