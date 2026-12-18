import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Flame,
  Plus,
  CheckCircle2,
  Circle,
  Wallet,
  Target,
  Clock,
  ArrowUpRight,
  CalendarDays,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  ExpandableSearch,
  MagneticButton,
  ProgressMorphButton,
} from '../components/motion';
import Heatmap from '../components/Heatmap';
import { SevenDayMiniBar } from '../components/Charts';
import {
  formatFullDate,
  formatINR,
  getInitials,
  getTimeGreeting,
} from '../utils/formatters';
import { toDateKey, toMonthKey } from '../services/demoSeed';
import { addTask, toggleGoalCheckIn, toggleTaskDone } from '../services/dataService';

function ProgressRing({ percent = 0, size = 68, stroke = 6, color = '#FF7A2F', label, valueText }) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, percent));
  const offset = circ - (clamped / 100) * circ;

  return (
    <div className="flex flex-col items-center text-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="transparent"
            stroke="rgba(148, 163, 184, 0.22)"
            strokeWidth={stroke}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="transparent"
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={offset}
            className="transition-all duration-500"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-xs font-extrabold text-slate-800">{valueText}</span>
        </div>
      </div>
      <span className="text-[11px] font-semibold text-slate-500 mt-1.5">{label}</span>
    </div>
  );
}

export default function Dashboard() {
  const { authUser, userData, openQuickAdd } = useApp();
  const prefersReduced = useReducedMotion();
  const [searchQuery, setSearchQuery] = useState('');
  const [newTaskTitle, setNewTaskTitle] = useState('');

  const todayKey = toDateKey();
  const currentMonth = toMonthKey();
  const profile = userData?.profile || {};
  const currency = profile.currency || '₹';
  const transactions = userData?.transactions || [];
  const goals = userData?.goals || [];
  const tasks = userData?.tasks || [];
  const events = userData?.events || [];
  const checkIns = userData?.checkIns || {};
  const budgets = userData?.budgets || {};

  const todayCheckIn = checkIns[todayKey] || {
    completedGoalIds: [],
    focusMinutes: 0,
    tasksDone: 0,
  };

  // Compute current consecutive streak from checkIns
  const overallStreak = useMemo(() => {
    let streak = 0;
    const d = new Date();
    for (let i = 0; i < 60; i++) {
      const copy = new Date(d);
      copy.setDate(d.getDate() - i);
      const k = toDateKey(copy);
      const c = checkIns[k];
      const active =
        c &&
        ((c.completedGoalIds?.length || 0) > 0 ||
          (c.focusMinutes || 0) > 0 ||
          (c.tasksDone || 0) > 0);
      if (active) streak++;
      else if (i > 0) break;
    }
    return streak;
  }, [checkIns]);

  // Finance Snapshot for current month
  const financeStats = useMemo(() => {
    const monthTxs = transactions.filter((t) => (t.date || '').startsWith(currentMonth));
    const income = monthTxs
      .filter((t) => t.type === 'income')
      .reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
    const expense = monthTxs
      .filter((t) => t.type === 'expense')
      .reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
    const limit = budgets[currentMonth]?.monthlyLimit || 45000;
    const safeToSpend = Math.max(0, limit - expense);
    return {
      income,
      expense,
      balance: income - expense,
      limit,
      safeToSpend,
      budgetPct: limit > 0 ? Math.round((expense / limit) * 100) : 0,
    };
  }, [transactions, budgets, currentMonth]);

  // 7-day Spending + Focus chart arrays
  const sevenDayData = useMemo(() => {
    const spending = [];
    const focus = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const k = toDateKey(d);
      const dayLabel = d.toLocaleDateString('en-IN', { weekday: 'short' }).slice(0, 2);
      const daySpend = transactions
        .filter((t) => t.type === 'expense' && t.date === k)
        .reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
      const dayFocus = checkIns[k]?.focusMinutes || 0;
      spending.push({ day: dayLabel, value: daySpend });
      focus.push({ day: dayLabel, value: dayFocus });
    }
    return { spending, focus };
  }, [transactions, checkIns]);

  const q = searchQuery.trim().toLowerCase();
  const activeGoals = goals.filter((g) => g.status !== 'paused').filter((g) => !q || g.title.toLowerCase().includes(q));
  const todayTasks = tasks.filter((t) => !q || t.title.toLowerCase().includes(q));
  const todayEvents = events
    .filter((e) => e.date === todayKey)
    .filter((e) => !q || e.title.toLowerCase().includes(q))
    .sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));

  const completedTasksCount = tasks.filter((t) => t.done).length;
  const taskPercent = tasks.length ? Math.round((completedTasksCount / tasks.length) * 100) : 0;
  const activeOnlyGoals = goals.filter((g) => g.status === 'active');
  const habitsDoneToday = activeOnlyGoals.filter((g) =>
    todayCheckIn.completedGoalIds?.includes(g.id)
  ).length;
  const habitPercent = activeOnlyGoals.length
    ? Math.round((habitsDoneToday / activeOnlyGoals.length) * 100)
    : 0;
  const focusTargetMins = 90;
  const focusPercent = Math.min(100, Math.round(((todayCheckIn.focusMinutes || 0) / focusTargetMins) * 100));

  const handleQuickTaskAdd = async (e) => {
    e.preventDefault();
    if (!newTaskTitle.trim() || !authUser?.uid) return;
    await addTask(authUser.uid, {
      title: newTaskTitle.trim(),
      dueDate: todayKey,
      priority: 'medium',
    });
    setNewTaskTitle('');
  };

  return (
    <motion.div
      initial={prefersReduced ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      className="space-y-5"
    >
      {/* Top Profile Hero Card */}
      <section className="glass-card rounded-[28px] p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            {profile.avatarBase64 ? (
              <img
                src={profile.avatarBase64}
                alt={profile.name}
                className="w-14 h-14 rounded-2xl object-cover shadow-md border-2 border-white shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#FF7A2F] to-rose-500 text-white font-extrabold text-lg flex items-center justify-center shadow-md border-2 border-white shrink-0">
                {getInitials(profile.name)}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight text-slate-900 truncate">
                  {getTimeGreeting()}, {(profile.name || 'Aarav').split(' ')[0]}
                </h1>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-orange-100 text-[#EA580C] text-xs font-bold shrink-0">
                  <Flame className="w-3.5 h-3.5 fill-orange-500 text-orange-500" />
                  {overallStreak}d streak
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 font-medium mt-0.5">
                {formatFullDate()}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 self-end sm:self-center">
            <ExpandableSearch
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder="Search tasks, goals, agenda..."
              variant="glass"
            />
            <MagneticButton
              onClick={openQuickAdd}
              className="h-10 px-4 rounded-full bg-[#FF7A2F] hover:bg-orange-600 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 shadow-lg shadow-orange-500/25 shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Quick Add</span>
            </MagneticButton>
          </div>
        </div>
      </section>

      {/* Circular Progress Rings + Money Snapshot */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-5 glass-card rounded-[28px] p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-extrabold text-slate-800 uppercase tracking-wider">
              Daily Pulse
            </h2>
            <span className="text-xs font-semibold text-slate-400">Today</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-2 py-2">
            <ProgressRing
              percent={habitPercent}
              color="#FF7A2F"
              label="Habits"
              valueText={`${habitsDoneToday}/${activeOnlyGoals.length}`}
            />
            <ProgressRing
              percent={taskPercent}
              color="#0EA5E9"
              label="Tasks"
              valueText={`${completedTasksCount}/${tasks.length}`}
            />
            <ProgressRing
              percent={focusPercent}
              color="#8B5CF6"
              label="Focus"
              valueText={`${todayCheckIn.focusMinutes || 0}m`}
            />
            <ProgressRing
              percent={Math.min(100, financeStats.budgetPct)}
              color={financeStats.budgetPct > 85 ? '#EF4444' : '#10B981'}
              label="Budget"
              valueText={`${financeStats.budgetPct}%`}
            />
          </div>
        </section>

        <section className="lg:col-span-7 glass-card rounded-[28px] p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <Wallet className="w-4 h-4" />
              </span>
              <div>
                <h2 className="text-sm font-extrabold text-slate-800">Money Snapshot</h2>
                <p className="text-[11px] text-slate-400">This month in {currency}</p>
              </div>
            </div>
            <Link
              to="/finance"
              className="text-xs font-bold text-[#FF7A2F] hover:text-orange-700 inline-flex items-center gap-1"
            >
              Open Finance <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-2xl bg-white/70 border border-white p-3">
              <p className="text-[11px] text-slate-400 font-semibold">Net Balance</p>
              <p className="text-base sm:text-lg font-extrabold text-slate-900 mt-0.5">
                {formatINR(financeStats.balance, currency)}
              </p>
            </div>
            <div className="rounded-2xl bg-white/70 border border-white p-3">
              <p className="text-[11px] text-slate-400 font-semibold">Income</p>
              <p className="text-base sm:text-lg font-extrabold text-emerald-600 mt-0.5">
                {formatINR(financeStats.income, currency)}
              </p>
            </div>
            <div className="rounded-2xl bg-white/70 border border-white p-3">
              <p className="text-[11px] text-slate-400 font-semibold">Spending</p>
              <p className="text-base sm:text-lg font-extrabold text-orange-600 mt-0.5">
                {formatINR(financeStats.expense, currency)}
              </p>
            </div>
            <div className="rounded-2xl bg-orange-50/90 border border-orange-100 p-3">
              <p className="text-[11px] text-orange-600 font-semibold">Safe to Spend</p>
              <p className="text-base sm:text-lg font-extrabold text-orange-700 mt-0.5">
                {formatINR(financeStats.safeToSpend, currency)}
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Today's Agenda + Tasks Checklist */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-6 glass-card rounded-[28px] p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-[#FF7A2F]" />
              <h2 className="text-sm font-extrabold text-slate-800">Today&apos;s Agenda</h2>
            </div>
            <Link to="/calendar" className="text-xs font-bold text-slate-500 hover:text-slate-900">
              View Calendar
            </Link>
          </div>
          {todayEvents.length === 0 ? (
            <div className="rounded-2xl bg-white/50 border border-white p-6 text-center text-xs text-slate-400">
              No scheduled blocks for today. Tap Quick Add to plan your day.
            </div>
          ) : (
            <div className="space-y-2.5">
              {todayEvents.map((evt) => (
                <div
                  key={evt.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-white/75 border border-white"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-2.5 h-8 rounded-full shrink-0 ${
                        evt.color === 'green'
                          ? 'bg-emerald-500'
                          : evt.color === 'purple'
                          ? 'bg-violet-500'
                          : evt.color === 'coral'
                          ? 'bg-orange-500'
                          : 'bg-sky-500'
                      }`}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-800 truncate">{evt.title}</p>
                      <p className="text-xs text-slate-500">
                        {evt.startTime} – {evt.endTime} • {evt.category}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-6 glass-card rounded-[28px] p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-sky-500" />
                <h2 className="text-sm font-extrabold text-slate-800">Action Checklist</h2>
              </div>
              <span className="text-xs font-bold text-slate-400">
                {completedTasksCount}/{tasks.length} done
              </span>
            </div>

            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {todayTasks.map((task) => (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => toggleTaskDone(authUser?.uid, task, todayKey)}
                  className="w-full flex items-center justify-between gap-3 p-2.5 rounded-2xl bg-white/70 hover:bg-white border border-white transition-colors text-left"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {task.done ? (
                      <CheckCircle2 className="w-4 h-4 text-[#FF7A2F] shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-slate-300 shrink-0" />
                    )}
                    <span
                      className={`text-xs sm:text-sm font-medium truncate ${
                        task.done ? 'line-through text-slate-400' : 'text-slate-700'
                      }`}
                    >
                      {task.title}
                    </span>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase shrink-0 ${
                      task.priority === 'high'
                        ? 'bg-rose-100 text-rose-700'
                        : task.priority === 'medium'
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {task.priority}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleQuickTaskAdd} className="mt-3 flex gap-2">
            <input
              type="text"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="Add a quick task..."
              className="flex-1 px-3.5 py-2 rounded-full bg-white/80 border border-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors"
            >
              Add
            </button>
          </form>
        </section>
      </div>

      {/* Consistency Heatmap + 1-Tap Goal Check-ins */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 glass-card rounded-[28px] p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-extrabold text-slate-800">Consistency Heatmap</h2>
            <Link to="/focus" className="text-xs font-bold text-[#FF7A2F] hover:text-orange-700 inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" /> Start Focus
            </Link>
          </div>
          <Heatmap checkIns={checkIns} weeks={14} />
        </section>

        <section className="lg:col-span-5 glass-card rounded-[28px] p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4 text-[#FF7A2F]" />
              <h2 className="text-sm font-extrabold text-slate-800">Goal Check-ins</h2>
            </div>
            <Link to="/goals" className="text-xs font-bold text-slate-500 hover:text-slate-900">
              All Goals
            </Link>
          </div>
          <div className="space-y-3">
            {activeGoals.slice(0, 3).map((goal) => {
              const pct = Math.min(100, Math.round(((goal.current || 0) / (goal.target || 1)) * 100));
              const checkedToday = todayCheckIn.completedGoalIds?.includes(goal.id);
              return (
                <div key={goal.id} className="p-3 rounded-2xl bg-white/75 border border-white space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-slate-800 truncate">
                        {goal.title}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {goal.current}/{goal.target} {goal.unit} • {goal.streak}d streak
                      </p>
                    </div>
                    <ProgressMorphButton
                      onClick={() => toggleGoalCheckIn(authUser?.uid, goal, todayKey)}
                      loadingText="..."
                      successText={checkedToday ? 'Undone' : 'Checked!'}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold shrink-0 ${
                        checkedToday
                          ? 'bg-emerald-500 text-white'
                          : 'bg-[#FF7A2F] text-white hover:bg-orange-600'
                      }`}
                    >
                      {checkedToday ? 'Done ✓' : '+1 Today'}
                    </ProgressMorphButton>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200/70 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#FF7A2F] to-amber-400 transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* 7-Day Spending & Focus Mini-Charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <section className="glass-card rounded-[28px] p-5">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm font-extrabold text-slate-800">7-Day Spending</h2>
            <span className="text-xs font-bold text-orange-600">
              {formatINR(
                sevenDayData.spending.reduce((a, b) => a + b.value, 0),
                currency
              )}
            </span>
          </div>
          <SevenDayMiniBar data={sevenDayData.spending} color="#FF7A2F" unit="₹" />
        </section>

        <section className="glass-card rounded-[28px] p-5">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm font-extrabold text-slate-800">7-Day Focus Minutes</h2>
            <span className="text-xs font-bold text-violet-600">
              {sevenDayData.focus.reduce((a, b) => a + b.value, 0)} mins
            </span>
          </div>
          <SevenDayMiniBar data={sevenDayData.focus} color="#8B5CF6" unit="min" />
        </section>
      </div>
    </motion.div>
  );
}
