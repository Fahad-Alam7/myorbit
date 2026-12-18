import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  Flame,
  Plus,
  ChevronDown,
  ChevronUp,
  Play,
  CheckCircle2,
  Circle,
  Trash2,
  PauseCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  SlidingPillTabs,
  ProgressMorphButton,
  MagneticButton,
} from '../components/motion';
import {
  addGoal,
  updateGoal,
  deleteGoal,
  toggleGoalCheckIn,
} from '../services/dataService';
import { toDateKey } from '../services/demoSeed';
import { getDaysRemaining } from '../utils/formatters';

const FILTER_TABS = [
  { value: 'active', label: 'Active' },
  { value: 'completed', label: 'Completed' },
  { value: 'paused', label: 'Paused' },
];

export default function Goals() {
  const { authUser, userData } = useApp();
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();
  const uid = authUser?.uid;

  const goals = userData?.goals || [];
  const checkIns = userData?.checkIns || {};
  const todayKey = toDateKey();
  const todayDoneIds = checkIns[todayKey]?.completedGoalIds || [];

  const [filter, setFilter] = useState('active');
  const [expandedMilestones, setExpandedMilestones] = useState({});
  const [newMilestoneText, setNewMilestoneText] = useState({});
  const [showNewGoal, setShowNewGoal] = useState(false);

  const [gTitle, setGTitle] = useState('');
  const [gCategory, setGCategory] = useState('Career');
  const [gTarget, setGTarget] = useState('30');
  const [gUnit, setGUnit] = useState('days');
  const [gHabit, setGHabit] = useState('');
  const [gDeadline, setGDeadline] = useState('');

  const filteredGoals = goals.filter((g) => g.status === filter);

  const handleCreateGoal = async (e) => {
    e?.preventDefault?.();
    if (!uid || !gTitle.trim()) return;
    await addGoal(uid, {
      title: gTitle.trim(),
      category: gCategory,
      target: Number(gTarget) || 30,
      current: 0,
      unit: gUnit || 'days',
      habitLabel: gHabit.trim() || 'Daily check-in',
      deadline: gDeadline || toDateKey(new Date(Date.now() + 86400000 * 30)),
      status: 'active',
      milestones: [],
    });
    setGTitle('');
    setGHabit('');
    setShowNewGoal(false);
  };

  const toggleMilestone = async (goal, milestoneId) => {
    const next = (goal.milestones || []).map((m) =>
      m.id === milestoneId ? { ...m, done: !m.done } : m
    );
    await updateGoal(uid, goal.id, { milestones: next });
  };

  const addMilestone = async (goal) => {
    const text = (newMilestoneText[goal.id] || '').trim();
    if (!text) return;
    const next = [
      ...(goal.milestones || []),
      { id: `m-${Date.now()}`, title: text, done: false },
    ];
    await updateGoal(uid, goal.id, { milestones: next });
    setNewMilestoneText((prev) => ({ ...prev, [goal.id]: '' }));
  };

  return (
    <motion.div
      initial={prefersReduced ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Goals & Habits
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 font-medium mt-0.5">
            1-tap daily check-ins automatically power your Dashboard heatmap
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <SlidingPillTabs
            items={FILTER_TABS.map((t) => ({
              ...t,
              badge: goals.filter((g) => g.status === t.value).length,
            }))}
            value={filter}
            onChange={setFilter}
            layoutId="goals-filter-tabs"
            variant="glass"
          />
          <MagneticButton
            onClick={() => setShowNewGoal((v) => !v)}
            className="h-10 px-4 rounded-full bg-[#FF7A2F] hover:bg-orange-600 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 shadow-lg shadow-orange-500/25"
          >
            <Plus className="w-4 h-4" />
            <span>New Goal</span>
          </MagneticButton>
        </div>
      </div>

      {/* New Goal Drawer */}
      <AnimatePresence>
        {showNewGoal && (
          <motion.form
            onSubmit={handleCreateGoal}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="glass-card rounded-[28px] p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
              <input
                type="text"
                required
                placeholder="Goal title (e.g. Ship MVP)"
                value={gTitle}
                onChange={(e) => setGTitle(e.target.value)}
                className="lg:col-span-2 px-4 py-2.5 rounded-2xl bg-white/80 border border-white text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-orange-400"
              />
              <input
                type="text"
                placeholder="Daily habit label"
                value={gHabit}
                onChange={(e) => setGHabit(e.target.value)}
                className="px-4 py-2.5 rounded-2xl bg-white/80 border border-white text-sm focus:outline-none"
              />
              <div className="flex gap-2">
                <input
                  type="number"
                  min="1"
                  value={gTarget}
                  onChange={(e) => setGTarget(e.target.value)}
                  className="w-20 px-3 py-2.5 rounded-2xl bg-white/80 border border-white text-sm font-bold"
                />
                <input
                  type="text"
                  value={gUnit}
                  onChange={(e) => setGUnit(e.target.value)}
                  placeholder="unit"
                  className="flex-1 min-w-0 px-3 py-2.5 rounded-2xl bg-white/80 border border-white text-sm"
                />
              </div>
              <select
                value={gCategory}
                onChange={(e) => setGCategory(e.target.value)}
                className="px-3 py-2.5 rounded-2xl bg-white/80 border border-white text-xs font-bold"
              >
                {['Career', 'Health', 'Finance', 'Learning', 'Personal'].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <ProgressMorphButton
                type="submit"
                onClick={handleCreateGoal}
                loadingText="Creating..."
                successText="Created!"
                className="px-4 py-2.5 rounded-full bg-slate-900 text-white text-xs font-bold"
              >
                Create Goal
              </ProgressMorphButton>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Goals Grid */}
      {filteredGoals.length === 0 ? (
        <div className="glass-card rounded-[28px] p-10 text-center text-sm text-slate-500">
          No {filter} goals right now.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredGoals.map((goal) => {
            const pct = Math.min(100, Math.round(((goal.current || 0) / (goal.target || 1)) * 100));
            const daysLeft = getDaysRemaining(goal.deadline);
            const checkedToday = todayDoneIds.includes(goal.id);
            const drawerOpen = Boolean(expandedMilestones[goal.id]);

            return (
              <div key={goal.id} className="glass-card rounded-[28px] p-5 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="px-2.5 py-0.5 rounded-full bg-white/80 border border-white text-[11px] font-bold text-slate-600">
                          {goal.category}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-orange-100 text-orange-700 text-[11px] font-bold">
                          <Flame className="w-3 h-3 fill-orange-500 text-orange-500" />
                          {goal.streak || 0}d
                        </span>
                        {daysLeft !== null && (
                          <span className="text-[11px] font-semibold text-slate-500">
                            {daysLeft >= 0 ? `${daysLeft}d left` : 'Past due'}
                          </span>
                        )}
                      </div>
                      <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                        {goal.title}
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Habit: <span className="font-semibold text-slate-700">{goal.habitLabel}</span>
                      </p>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        title={goal.status === 'paused' ? 'Resume goal' : 'Pause goal'}
                        onClick={() =>
                          updateGoal(uid, goal.id, {
                            status: goal.status === 'paused' ? 'active' : 'paused',
                          })
                        }
                        className="p-2 rounded-full hover:bg-white/70 text-slate-400 hover:text-slate-800"
                      >
                        <PauseCircle className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        title="Delete goal"
                        onClick={() => deleteGoal(uid, goal.id)}
                        className="p-2 rounded-full hover:bg-rose-50 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-bold">
                      <span className="text-slate-600">
                        {goal.current} / {goal.target} {goal.unit}
                      </span>
                      <span className="text-[#FF7A2F]">{pct}%</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-slate-200/75 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#FF7A2F] to-amber-400 transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Action Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <ProgressMorphButton
                    onClick={() => toggleGoalCheckIn(uid, goal, todayKey)}
                    loadingText="..."
                    successText={checkedToday ? 'Removed' : 'Checked!'}
                    className={`px-4 py-2 rounded-full text-xs font-bold shadow-sm ${
                      checkedToday
                        ? 'bg-emerald-500 text-white'
                        : 'bg-[#FF7A2F] hover:bg-orange-600 text-white'
                    }`}
                  >
                    {checkedToday ? 'Checked In Today ✓' : 'Daily Habit Check-in'}
                  </ProgressMorphButton>

                  <div className="flex items-center gap-2">
                    <MagneticButton
                      onClick={() => navigate(`/focus?goalId=${goal.id}`)}
                      className="px-3.5 py-2 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      <span>Start Focus</span>
                    </MagneticButton>

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedMilestones((prev) => ({
                          ...prev,
                          [goal.id]: !prev[goal.id],
                        }))
                      }
                      className="px-3 py-2 rounded-full bg-white/75 border border-white text-xs font-bold text-slate-700 inline-flex items-center gap-1"
                    >
                      <span>Milestones ({(goal.milestones || []).length})</span>
                      {drawerOpen ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Expandable Milestones Drawer */}
                <AnimatePresence>
                  {drawerOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden border-t border-white/70 pt-3 space-y-2"
                    >
                      {(goal.milestones || []).map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => toggleMilestone(goal, m.id)}
                          className="w-full flex items-center gap-2.5 text-left py-1 text-xs"
                        >
                          {m.done ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                          ) : (
                            <Circle className="w-4 h-4 text-slate-300 shrink-0" />
                          )}
                          <span
                            className={
                              m.done ? 'line-through text-slate-400' : 'text-slate-700 font-medium'
                            }
                          >
                            {m.title}
                          </span>
                        </button>
                      ))}
                      <div className="flex gap-2 pt-1">
                        <input
                          type="text"
                          placeholder="Add milestone..."
                          value={newMilestoneText[goal.id] || ''}
                          onChange={(e) =>
                            setNewMilestoneText((prev) => ({
                              ...prev,
                              [goal.id]: e.target.value,
                            }))
                          }
                          className="flex-1 px-3 py-1.5 rounded-full bg-white/80 border border-white text-xs focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => addMilestone(goal)}
                          className="px-3 py-1.5 rounded-full bg-slate-900 text-white text-xs font-bold"
                        >
                          Add
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}
