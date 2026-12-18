import React, { useMemo, useState } from 'react';
import { toDateKey } from '../services/demoSeed';

/**
 * GitHub-style Consistency Calendar Heatmap driven by checkIns/{yyyy-mm-dd}.
 */
export default function Heatmap({ checkIns = {}, weeks = 12 }) {
  const [hovered, setHovered] = useState(null);

  const grid = useMemo(() => {
    const totalDays = weeks * 7;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Align end to today's column
    const cols = [];
    const start = new Date(today);
    start.setDate(today.getDate() - (totalDays - 1));

    let currentWeek = [];
    for (let i = 0; i < totalDays; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const key = toDateKey(d);
      const entry = checkIns[key] || { completedGoalIds: [], focusMinutes: 0, tasksDone: 0 };
      const score =
        (entry.completedGoalIds?.length || 0) * 2 +
        Math.floor((entry.focusMinutes || 0) / 25) +
        (entry.tasksDone || 0);

      let level = 0;
      if (score >= 6) level = 4;
      else if (score >= 4) level = 3;
      else if (score >= 2) level = 2;
      else if (score >= 1) level = 1;

      currentWeek.push({
        key,
        label: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
        score,
        level,
        goalsCount: entry.completedGoalIds?.length || 0,
        focusMinutes: entry.focusMinutes || 0,
        tasksDone: entry.tasksDone || 0,
      });

      if (currentWeek.length === 7) {
        cols.push(currentWeek);
        currentWeek = [];
      }
    }
    if (currentWeek.length) cols.push(currentWeek);
    return cols;
  }, [checkIns, weeks]);

  const levelColors = [
    'bg-slate-200/70',
    'bg-orange-200',
    'bg-orange-300',
    'bg-orange-400',
    'bg-[#FF7A2F]',
  ];

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-slate-500 font-medium">
          {hovered
            ? `${hovered.label}: ${hovered.goalsCount} habits • ${hovered.focusMinutes}m focus • ${hovered.tasksDone} tasks`
            : 'Last 12 weeks activity from daily check-ins'}
        </p>
        <div className="flex items-center gap-1 text-[10px] text-slate-400 shrink-0">
          <span>Less</span>
          {levelColors.map((cls, idx) => (
            <span key={idx} className={`w-2.5 h-2.5 rounded-[3px] ${cls}`} />
          ))}
          <span>More</span>
        </div>
      </div>

      <div className="overflow-x-auto pb-1">
        <div className="inline-flex gap-1.5 min-w-full justify-between">
          {grid.map((week, wIdx) => (
            <div key={wIdx} className="flex flex-col gap-1.5">
              {week.map((cell) => (
                <button
                  key={cell.key}
                  type="button"
                  onMouseEnter={() => setHovered(cell)}
                  onFocus={() => setHovered(cell)}
                  onMouseLeave={() => setHovered(null)}
                  title={`${cell.label}: ${cell.goalsCount} habits, ${cell.focusMinutes}m focus`}
                  className={`w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-[4px] transition-transform hover:scale-125 focus:outline-none ${levelColors[cell.level]}`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
