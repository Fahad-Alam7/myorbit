import React, { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Link2,
  Trash2,
  Check,
  PanelLeft,
  X,
  Calendar as CalIcon,
  Bell,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  SlidingPillTabs,
  OriginPopover,
  ProgressMorphButton,
  ExpandableSearch,
} from '../components/motion';
import { addEvent, updateEvent, deleteEvent } from '../services/dataService';
import { toDateKey, toMonthKey } from '../services/demoSeed';
import { formatINR } from '../utils/formatters';
import {
  getNotificationStatus,
  requestNotificationPermission,
} from '../services/reminderService';

const REMINDER_OPTIONS = [
  { value: 0, label: 'At start' },
  { value: 5, label: '5m before' },
  { value: 10, label: '10m before' },
  { value: 15, label: '15m before' },
  { value: 30, label: '30m before' },
];

const VIEW_TABS = [
  { value: 'month', label: 'Month' },
  { value: 'week', label: 'Week' },
  { value: 'day', label: 'Day' },
  { value: 'agenda', label: 'Agenda' },
];

const COLOR_STYLES = {
  blue: 'bg-[#3B82F6] text-white border-sky-400/30',
  green: 'bg-[#22C55E] text-slate-950 border-emerald-300/30',
  purple: 'bg-[#7C3AED] text-white border-violet-400/30',
  coral: 'bg-[#F97316] text-white border-orange-400/30',
  bill: 'bg-amber-400/20 text-amber-200 border border-amber-400/40',
  deadline: 'bg-rose-500/25 text-rose-200 border border-rose-400/40',
  focus: 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/40',
};

const HOURS = Array.from({ length: 13 }, (_, i) => i + 7); // 07:00 to 19:00

function getWeekDays(anchorDate) {
  const d = new Date(anchorDate);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day; // Monday start
  const monday = new Date(d);
  monday.setDate(d.getDate() + diff);
  return Array.from({ length: 7 }, (_, i) => {
    const item = new Date(monday);
    item.setDate(monday.getDate() + i);
    return item;
  });
}

function getMonthCells(year, month) {
  const first = new Date(year, month, 1);
  const startOffset = (first.getDay() + 6) % 7; // Mon=0
  const start = new Date(year, month, 1 - startOffset);
  return Array.from({ length: 35 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return d;
  });
}

export default function Calendar() {
  const { authUser, userData } = useApp();
  const prefersReduced = useReducedMotion();
  const uid = authUser?.uid;

  const events = userData?.events || [];
  const bills = userData?.bills || [];
  const goals = userData?.goals || [];
  const focusSessions = userData?.focusSessions || [];
  const profile = userData?.profile || {};
  const currency = profile.currency || '₹';

  const [view, setView] = useState('week');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Layer toggles ("My calendars")
  const [layers, setLayers] = useState({
    events: true,
    bills: profile.showBillsOnCalendar !== false,
    goals: true,
    focus: true,
  });

  // Origin-aware popover state for Event Detail / Edit / New
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [anchorRect, setAnchorRect] = useState(null);
  const [activeEvent, setActiveEvent] = useState(null);
  const [checkedUpcoming, setCheckedUpcoming] = useState({});
  const [notifStatus, setNotifStatus] = useState(() => getNotificationStatus());

  const handleEnableAlerts = async () => {
    const res = await requestNotificationPermission();
    setNotifStatus(res);
  };

  const selectedKey = toDateKey(selectedDate);
  const monthLabel = selectedDate.toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });

  const weekDays = useMemo(() => getWeekDays(selectedDate), [selectedDate]);
  const weekKeys = useMemo(() => new Set(weekDays.map((d) => toDateKey(d))), [weekDays]);
  const monthCells = useMemo(
    () => getMonthCells(selectedDate.getFullYear(), selectedDate.getMonth()),
    [selectedDate]
  );

  // Merge Events + Bill Due Dates + Goal Deadlines + Focus Blocks into unified calendar items
  const allCalendarItems = useMemo(() => {
    const items = [];
    const ym = toMonthKey(selectedDate);

    if (layers.events) {
      events.forEach((evt) => {
        items.push({ ...evt, itemType: 'event', editable: true });
      });
    }

    if (layers.bills) {
      bills.forEach((bill) => {
        const day = String(Math.min(28, Math.max(1, bill.dueDay || 1))).padStart(2, '0');
        items.push({
          id: `bill-cal-${bill.id}`,
          title: `Bill: ${bill.title} (${formatINR(bill.amount, currency)})`,
          date: `${ym}-${day}`,
          startTime: '09:00',
          endTime: '09:45',
          category: 'Bills',
          color: 'bill',
          itemType: 'bill',
          editable: false,
        });
      });
    }

    if (layers.goals) {
      goals
        .filter((g) => g.deadline)
        .forEach((g) => {
          items.push({
            id: `goal-cal-${g.id}`,
            title: `Goal Due: ${g.title}`,
            date: g.deadline,
            startTime: '18:00',
            endTime: '18:45',
            category: 'Goals',
            color: 'deadline',
            itemType: 'goal',
            editable: false,
          });
        });
    }

    if (layers.focus) {
      focusSessions.forEach((fs) => {
        const dKey = toDateKey(new Date(fs.completedAt || Date.now()));
        items.push({
          id: `fs-cal-${fs.id}`,
          title: `Focus (${fs.minutes}m)`,
          date: dKey,
          startTime: '13:00',
          endTime: '14:00',
          category: 'Focus',
          color: 'focus',
          itemType: 'focus',
          editable: false,
        });
      });
    }

    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => !q || item.title.toLowerCase().includes(q));
  }, [events, bills, goals, focusSessions, layers, selectedDate, searchQuery, currency]);

  const todayEvents = useMemo(
    () =>
      allCalendarItems
        .filter((e) => e.date === toDateKey())
        .sort((a, b) => (a.startTime || '').localeCompare(b.startTime || '')),
    [allCalendarItems]
  );

  // Time breakdown bar ratios
  const timeBreakdown = useMemo(() => {
    const cats = ['Work', 'Focus', 'Health', 'Finance'];
    const counts = { Work: 0, Focus: 0, Health: 0, Finance: 0 };
    events.forEach((e) => {
      if (counts[e.category] !== undefined) counts[e.category] += 1;
      else counts.Work += 1;
    });
    const max = Math.max(1, ...Object.values(counts));
    return cats.map((name) => ({
      name,
      pct: Math.max(15, Math.round((counts[name] / max) * 100)),
      color:
        name === 'Work'
          ? 'bg-sky-500'
          : name === 'Focus'
          ? 'bg-violet-500'
          : name === 'Health'
          ? 'bg-emerald-500'
          : 'bg-orange-500',
    }));
  }, [events]);

  const openEventPopover = (evt, e) => {
    if (e?.currentTarget) {
      const r = e.currentTarget.getBoundingClientRect();
      setAnchorRect({ left: r.left, top: r.top, width: r.width, height: r.height });
    } else {
      setAnchorRect(null);
    }
    setActiveEvent({ ...evt });
    setPopoverOpen(true);
  };

  const openNewEventPopover = (dateStr, startTime = '10:00', e = null) => {
    const [hh] = startTime.split(':').map(Number);
    const endTime = `${String(Math.min(23, (hh || 10) + 1)).padStart(2, '0')}:00`;
    openEventPopover(
      {
        id: null,
        title: '',
        date: dateStr || selectedKey,
        startTime,
        endTime,
        category: 'Work',
        color: 'blue',
        link: '',
        notes: '',
        linkedGoalId: '',
        reminderOffsets: [],
        editable: true,
      },
      e
    );
  };

  const handleSaveEvent = async () => {
    if (!uid || !activeEvent?.title?.trim()) return false;
    const reminderOffsets = Array.isArray(activeEvent.reminderOffsets)
      ? activeEvent.reminderOffsets
      : [];
    if (activeEvent.id) {
      await updateEvent(uid, activeEvent.id, {
        title: activeEvent.title.trim(),
        date: activeEvent.date,
        startTime: activeEvent.startTime,
        endTime: activeEvent.endTime,
        category: activeEvent.category,
        color: activeEvent.color,
        link: activeEvent.link || '',
        notes: activeEvent.notes || '',
        linkedGoalId: activeEvent.linkedGoalId || '',
        reminderOffsets,
      });
    } else {
      await addEvent(uid, { ...activeEvent, reminderOffsets });
    }
    setTimeout(() => setPopoverOpen(false), 450);
    return true;
  };

  const handleDeleteEvent = async () => {
    if (!uid || !activeEvent?.id) return;
    await deleteEvent(uid, activeEvent.id);
    setPopoverOpen(false);
  };

  // Drag-and-drop rescheduling on desktop
  const handleDropOnSlot = async (e, targetDateKey, targetHour = null) => {
    e.preventDefault();
    const evtId = e.dataTransfer.getData('text/event-id');
    if (!evtId || !uid) return;
    const orig = events.find((item) => item.id === evtId);
    if (!orig) return;

    const updates = { date: targetDateKey };
    if (targetHour !== null) {
      const startH = String(targetHour).padStart(2, '0');
      const endH = String(Math.min(23, targetHour + 1)).padStart(2, '0');
      updates.startTime = `${startH}:00`;
      updates.endTime = `${endH}:00`;
    }
    await updateEvent(uid, evtId, updates);
  };

  const stepPeriod = (dir) => {
    const next = new Date(selectedDate);
    if (view === 'month') next.setMonth(next.getMonth() + dir);
    else if (view === 'week') next.setDate(next.getDate() + dir * 7);
    else next.setDate(next.getDate() + dir);
    setSelectedDate(next);
  };

  const SidebarContent = (
    <div className="space-y-4">
      {/* Mini Calendar with Active Week Range Pill */}
      <div className="bg-[#181B22] border border-white/5 rounded-3xl p-4">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-bold text-white">{monthLabel}</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                const d = new Date(selectedDate);
                d.setMonth(d.getMonth() - 1);
                setSelectedDate(d);
              }}
              className="p-1 rounded-lg hover:bg-white/10 text-slate-400"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                const d = new Date(selectedDate);
                d.setMonth(d.getMonth() + 1);
                setSelectedDate(d);
              }}
              className="p-1 rounded-lg hover:bg-white/10 text-slate-400"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        <div className="grid grid-cols-7 gap-y-1 text-center text-[10px] font-bold text-slate-500 mb-1.5">
          {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
            <span key={i}>{d}</span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-y-1 text-center">
          {monthCells.map((cell) => {
            const k = toDateKey(cell);
            const inWeek = weekKeys.has(k);
            const isSelected = k === selectedKey;
            const inMonth = cell.getMonth() === selectedDate.getMonth();
            return (
              <button
                key={k}
                type="button"
                onClick={() => setSelectedDate(cell)}
                className={`h-7 text-[11px] font-semibold flex items-center justify-center transition-colors ${
                  isSelected
                    ? 'bg-white text-[#0F1115] rounded-full font-extrabold shadow'
                    : inWeek
                    ? 'bg-white/10 text-white rounded-md'
                    : inMonth
                    ? 'text-slate-300 hover:bg-white/5 rounded-full'
                    : 'text-slate-600'
                }`}
              >
                {cell.getDate()}
              </button>
            );
          })}
        </div>
      </div>

      {/* Upcoming events today checkboxes */}
      <div className="bg-[#181B22] border border-white/5 rounded-3xl p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-white">Upcoming today</h3>
          <span className="text-[10px] text-slate-500">{todayEvents.length}</span>
        </div>
        {todayEvents.length === 0 ? (
          <p className="text-[11px] text-slate-500">Clear schedule today.</p>
        ) : (
          todayEvents.slice(0, 4).map((evt) => {
            const checked = Boolean(checkedUpcoming[evt.id]);
            return (
              <button
                key={evt.id}
                type="button"
                onClick={() =>
                  setCheckedUpcoming((prev) => ({ ...prev, [evt.id]: !prev[evt.id] }))
                }
                className="w-full flex items-center justify-between gap-2 text-left py-1 group"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span
                    className={`w-3.5 h-3.5 rounded flex items-center justify-center border shrink-0 ${
                      checked
                        ? 'bg-white border-white text-[#0F1115]'
                        : 'border-slate-600 group-hover:border-slate-400'
                    }`}
                  >
                    {checked && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                  </span>
                  <span
                    className={`text-[11px] truncate ${
                      checked ? 'line-through text-slate-500' : 'text-slate-200'
                    }`}
                  >
                    {evt.title}
                  </span>
                </span>
                <span className="text-[10px] text-slate-500 shrink-0">{evt.startTime}</span>
              </button>
            );
          })
        )}
      </div>

      {/* Time breakdown bars */}
      <div className="bg-[#181B22] border border-white/5 rounded-3xl p-4 space-y-2.5">
        <h3 className="text-xs font-bold text-white">Time breakdown</h3>
        {timeBreakdown.map((item) => (
          <div key={item.name} className="space-y-1">
            <div className="flex justify-between text-[11px] text-slate-400">
              <span>{item.name}</span>
              <span>{item.pct}%</span>
            </div>
            <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
              <div className={`h-full rounded-full ${item.color}`} style={{ width: `${item.pct}%` }} />
            </div>
          </div>
        ))}
      </div>

      {/* My calendars toggleable layers */}
      <div className="bg-[#181B22] border border-white/5 rounded-3xl p-4 space-y-2.5">
        <h3 className="text-xs font-bold text-white">My calendars</h3>
        {[
          { key: 'events', label: 'Events', dot: 'bg-sky-500' },
          { key: 'bills', label: 'Bill Due Dates', dot: 'bg-amber-400' },
          { key: 'goals', label: 'Goal Deadlines', dot: 'bg-rose-500' },
          { key: 'focus', label: 'Focus Blocks', dot: 'bg-cyan-400' },
        ].map((layer) => (
          <button
            key={layer.key}
            type="button"
            onClick={() => setLayers((prev) => ({ ...prev, [layer.key]: !prev[layer.key] }))}
            className="w-full flex items-center justify-between text-xs py-1 text-slate-300 hover:text-white"
          >
            <span className="flex items-center gap-2">
              <span className={`w-2.5 h-2.5 rounded-full ${layer.dot}`} />
              <span>{layer.label}</span>
            </span>
            <span
              className={`w-8 h-4 rounded-full p-0.5 transition-colors ${
                layers[layer.key] ? 'bg-white/25' : 'bg-white/5'
              }`}
            >
              <span
                className={`block w-3 h-3 rounded-full bg-white transition-transform ${
                  layers[layer.key] ? 'translate-x-4' : 'translate-x-0'
                }`}
              />
            </span>
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <motion.div
      initial={prefersReduced ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.25 }}
      className="space-y-4 text-slate-100"
    >
      {/* Top Bar */}
      <div className="bg-[#181B22] border border-white/10 rounded-3xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(true)}
            className="lg:hidden p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-200"
            aria-label="Open calendar sidebar"
          >
            <PanelLeft className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-1.5">
            <CalIcon className="w-4 h-4 text-sky-400" />
            <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-white">
              {monthLabel}
            </h1>
          </div>
          <div className="flex items-center gap-1 ml-1">
            <button
              type="button"
              onClick={() => stepPeriod(-1)}
              className="p-1.5 rounded-full bg-white/5 hover:bg-white/10 text-slate-300"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setSelectedDate(new Date())}
              className="px-2.5 py-1 rounded-full bg-white/5 hover:bg-white/10 text-xs font-bold text-slate-200"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => stepPeriod(1)}
              className="p-1.5 rounded-full bg-white/5 hover:bg-white/10 text-slate-300"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <SlidingPillTabs
          items={VIEW_TABS}
          value={view}
          onChange={setView}
          layoutId="calendar-view-tabs"
          variant="dark"
          className="order-3 xl:order-2 w-full xl:w-auto justify-between sm:justify-center"
        />

        <div className="flex items-center gap-2 xl:order-3">
          <button
            type="button"
            onClick={handleEnableAlerts}
            title="Enable browser notifications for reminders"
            className={`h-10 px-3 rounded-full text-xs font-bold inline-flex items-center gap-1.5 border transition-colors shrink-0 ${
              notifStatus === 'granted'
                ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-300'
                : notifStatus === 'denied'
                ? 'bg-rose-500/15 border-rose-400/30 text-rose-300'
                : 'bg-white/5 hover:bg-white/10 border-white/10 text-slate-200'
            }`}
          >
            <Bell className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">
              {notifStatus === 'granted'
                ? 'Alerts On'
                : notifStatus === 'denied'
                ? 'Blocked'
                : 'Enable Alerts'}
            </span>
          </button>
          <ExpandableSearch
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search events..."
            variant="dark"
          />
          <button
            type="button"
            onClick={(e) => openNewEventPopover(selectedKey, '10:00', e)}
            className="h-10 px-4 rounded-full bg-white text-[#0F1115] hover:bg-slate-200 text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Event</span>
          </button>
        </div>
      </div>

      {/* Main Split: Left Sidebar + Schedule Canvas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <aside className="hidden lg:block lg:col-span-3">{SidebarContent}</aside>

        {/* Mobile Drawer */}
        {mobileSidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-black/60"
              onClick={() => setMobileSidebarOpen(false)}
            />
            <div className="relative z-10 w-80 max-w-[85vw] bg-[#0F1115] p-4 overflow-y-auto border-r border-white/10">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-bold text-white">Calendar Controls</span>
                <button
                  type="button"
                  onClick={() => setMobileSidebarOpen(false)}
                  className="p-1.5 rounded-lg bg-white/10 text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {SidebarContent}
            </div>
          </div>
        )}

        <section className="lg:col-span-9 bg-[#181B22] border border-white/10 rounded-3xl p-3 sm:p-4 overflow-hidden">
          {/* WEEK VIEW */}
          {view === 'week' && (
            <div className="overflow-x-auto">
              <div className="min-w-[640px]">
                {/* Day Headers */}
                <div className="grid grid-cols-8 gap-1.5 mb-2">
                  <div className="text-[10px] text-slate-500 font-bold flex items-center justify-center">
                    GMT+5:30
                  </div>
                  {weekDays.map((d) => {
                    const k = toDateKey(d);
                    const isActive = k === selectedKey;
                    return (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setSelectedDate(d)}
                        className={`py-2 rounded-2xl text-xs font-bold transition-colors ${
                          isActive
                            ? 'bg-white text-[#0F1115] shadow'
                            : 'bg-[#111318] text-slate-300 hover:bg-white/5'
                        }`}
                      >
                        {d.toLocaleDateString('en-IN', { weekday: 'short' })} {d.getDate()}
                      </button>
                    );
                  })}
                </div>

                {/* Hourly Grid */}
                <div className="space-y-1">
                  {HOURS.map((hour) => {
                    const hourPrefix = `${String(hour).padStart(2, '0')}:`;
                    return (
                      <div key={hour} className="grid grid-cols-8 gap-1.5 min-h-[54px]">
                        <div className="text-[11px] text-slate-500 font-medium pr-2 text-right pt-1">
                          {hourPrefix}00
                        </div>
                        {weekDays.map((d) => {
                          const dKey = toDateKey(d);
                          const slotItems = allCalendarItems.filter(
                            (it) => it.date === dKey && (it.startTime || '09:00').startsWith(hourPrefix.slice(0, 2))
                          );
                          return (
                            <div
                              key={`${dKey}-${hour}`}
                              onDragOver={(e) => e.preventDefault()}
                              onDrop={(e) => handleDropOnSlot(e, dKey, hour)}
                              onClick={(e) => {
                                if (e.target === e.currentTarget) {
                                  openNewEventPopover(dKey, `${hourPrefix}00`, e);
                                }
                              }}
                              className="rounded-xl border border-white/[0.04] bg-[#13161C]/60 hover:bg-white/[0.04] p-1 space-y-1 cursor-pointer transition-colors"
                            >
                              {slotItems.map((evt) => (
                                <div
                                  key={evt.id}
                                  draggable={evt.editable}
                                  onDragStart={(e) => {
                                    if (evt.editable) e.dataTransfer.setData('text/event-id', evt.id);
                                  }}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (evt.editable) openEventPopover(evt, e);
                                  }}
                                  className={`px-2 py-1 rounded-xl text-[11px] font-bold leading-tight cursor-pointer shadow-sm truncate ${
                                    COLOR_STYLES[evt.color] || COLOR_STYLES.blue
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-1">
                                    <p className="truncate">{evt.title}</p>
                                    {(evt.reminderOffsets || []).length > 0 && (
                                      <Bell className="w-2.5 h-2.5 shrink-0 opacity-90" />
                                    )}
                                  </div>
                                  <p className="text-[9px] opacity-80">{evt.startTime}</p>
                                </div>
                              ))}
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* MONTH VIEW */}
          {view === 'month' && (
            <div className="grid grid-cols-7 gap-1.5">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                <div key={d} className="text-center text-[11px] font-bold text-slate-400 py-1.5">
                  {d}
                </div>
              ))}
              {monthCells.map((cell) => {
                const k = toDateKey(cell);
                const dayItems = allCalendarItems.filter((it) => it.date === k);
                const isSelected = k === selectedKey;
                return (
                  <div
                    key={k}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => handleDropOnSlot(e, k)}
                    onClick={(e) => {
                      setSelectedDate(cell);
                      if (e.target === e.currentTarget) openNewEventPopover(k, '10:00', e);
                    }}
                    className={`min-h-[62px] sm:min-h-[92px] rounded-xl sm:rounded-2xl p-1 sm:p-1.5 border cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-white/10 border-white/40'
                        : 'bg-[#12151B] border-white/5 hover:border-white/15'
                    }`}
                  >
                    <span
                      className={`inline-flex w-6 h-6 items-center justify-center rounded-full text-[11px] font-bold mb-1 ${
                        isSelected
                          ? 'bg-white text-[#0F1115]'
                          : cell.getMonth() === selectedDate.getMonth()
                          ? 'text-slate-200'
                          : 'text-slate-600'
                      }`}
                    >
                      {cell.getDate()}
                    </span>
                    <div className="space-y-1">
                      {dayItems.slice(0, 3).map((evt) => (
                        <div
                          key={evt.id}
                          draggable={evt.editable}
                          onDragStart={(e) => {
                            if (evt.editable) e.dataTransfer.setData('text/event-id', evt.id);
                          }}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (evt.editable) openEventPopover(evt, e);
                          }}
                          className={`px-1.5 py-0.5 rounded-lg text-[10px] font-bold flex items-center justify-between gap-1 ${
                            COLOR_STYLES[evt.color] || COLOR_STYLES.blue
                          }`}
                        >
                          <span className="truncate">{evt.title}</span>
                          {(evt.reminderOffsets || []).length > 0 && (
                            <Bell className="w-2.5 h-2.5 shrink-0 opacity-90" />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* DAY VIEW */}
          {view === 'day' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between pb-2 border-b border-white/10">
                <h2 className="text-sm font-bold text-white">
                  {selectedDate.toLocaleDateString('en-IN', {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long',
                  })}
                </h2>
                <span className="text-xs text-slate-400">Drag events between hours</span>
              </div>
              {HOURS.map((hour) => {
                const hourPrefix = `${String(hour).padStart(2, '0')}:`;
                const items = allCalendarItems.filter(
                  (it) =>
                    it.date === selectedKey &&
                    (it.startTime || '09:00').startsWith(hourPrefix.slice(0, 2))
                );
                return (
                  <div
                    key={hour}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => handleDropOnSlot(e, selectedKey, hour)}
                    onClick={(e) => {
                      if (e.target === e.currentTarget) {
                        openNewEventPopover(selectedKey, `${hourPrefix}00`, e);
                      }
                    }}
                    className="flex items-start gap-3 min-h-[54px] p-2 rounded-2xl bg-[#12151B] border border-white/5 hover:border-white/15 cursor-pointer"
                  >
                    <span className="text-xs font-bold text-slate-500 w-12 shrink-0 pt-1">
                      {hourPrefix}00
                    </span>
                    <div className="flex-1 flex flex-wrap gap-2">
                      {items.map((evt) => (
                        <div
                          key={evt.id}
                          draggable={evt.editable}
                          onDragStart={(e) => {
                            if (evt.editable) e.dataTransfer.setData('text/event-id', evt.id);
                          }}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (evt.editable) openEventPopover(evt, e);
                          }}
                          className={`px-3 py-2 rounded-2xl text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 ${
                            COLOR_STYLES[evt.color] || COLOR_STYLES.blue
                          }`}
                        >
                          <span>
                            {evt.title} ({evt.startTime}–{evt.endTime})
                          </span>
                          {(evt.reminderOffsets || []).length > 0 && (
                            <Bell className="w-3 h-3 shrink-0 opacity-90" />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* AGENDA VIEW */}
          {view === 'agenda' && (
            <div className="space-y-2.5">
              {allCalendarItems
                .slice()
                .sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.startTime || '').localeCompare(b.startTime || ''))
                .map((evt) => (
                  <div
                    key={evt.id}
                    onClick={(e) => {
                      if (evt.editable) openEventPopover(evt, e);
                    }}
                    className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#12151B] border border-white/5 hover:border-white/15 cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-3 h-8 rounded-full shrink-0 ${
                          evt.color === 'green'
                            ? 'bg-emerald-500'
                            : evt.color === 'purple'
                            ? 'bg-violet-500'
                            : evt.color === 'coral'
                            ? 'bg-orange-500'
                            : evt.color === 'bill'
                            ? 'bg-amber-400'
                            : 'bg-sky-500'
                        }`}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="text-sm font-bold text-white truncate">{evt.title}</p>
                          {(evt.reminderOffsets || []).length > 0 && (
                            <Bell className="w-3.5 h-3.5 text-[#FF7A2F] shrink-0" />
                          )}
                        </div>
                        <p className="text-xs text-slate-400">
                          {evt.date} • {evt.startTime} – {evt.endTime}
                        </p>
                      </div>
                    </div>
                    <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-white/5 text-slate-300 shrink-0">
                      {evt.category}
                    </span>
                  </div>
                ))}
            </div>
          )}
        </section>
      </div>

      {/* Crisp White Floating Origin-Aware Event Detail / Edit Popover */}
      <OriginPopover
        open={popoverOpen}
        onClose={() => setPopoverOpen(false)}
        anchorRect={anchorRect}
        width={450}
        className="orbit-light-modal bg-white rounded-[26px] shadow-2xl border border-slate-200 p-5 text-slate-900"
      >
        {activeEvent && (
          <div style={{ colorScheme: 'light' }} className="space-y-3.5 text-slate-900">
            <div className="flex items-start justify-between gap-2">
              <input
                type="text"
                placeholder="Event title..."
                value={activeEvent.title}
                onChange={(e) => setActiveEvent({ ...activeEvent, title: e.target.value })}
                style={{ color: '#0F172A' }}
                className="w-full text-base font-extrabold text-slate-900 bg-slate-50 placeholder:text-slate-400 rounded-xl px-3 py-2 border border-slate-300 focus:outline-none focus:border-slate-900"
              />
              <button
                type="button"
                onClick={() => setPopoverOpen(false)}
                aria-label="Close event modal"
                style={{ color: '#334155' }}
                className="p-2 rounded-full hover:bg-slate-100 text-slate-700 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="date"
                value={activeEvent.date}
                onChange={(e) => setActiveEvent({ ...activeEvent, date: e.target.value })}
                style={{ colorScheme: 'light', color: '#0F172A' }}
                className="min-w-0 w-full px-2.5 py-2 rounded-xl bg-slate-50 border border-slate-300 text-xs font-semibold text-slate-900 focus:outline-none focus:border-slate-900"
              />
              <input
                type="time"
                value={activeEvent.startTime}
                onChange={(e) => setActiveEvent({ ...activeEvent, startTime: e.target.value })}
                style={{ colorScheme: 'light', color: '#0F172A' }}
                className="min-w-0 w-full px-2.5 py-2 rounded-xl bg-slate-50 border border-slate-300 text-xs font-semibold text-slate-900 focus:outline-none focus:border-slate-900"
              />
              <input
                type="time"
                value={activeEvent.endTime}
                onChange={(e) => setActiveEvent({ ...activeEvent, endTime: e.target.value })}
                style={{ colorScheme: 'light', color: '#0F172A' }}
                className="min-w-0 w-full px-2.5 py-2 rounded-xl bg-slate-50 border border-slate-300 text-xs font-semibold text-slate-900 focus:outline-none focus:border-slate-900"
              />
            </div>

            <div className="flex items-center gap-2 bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 focus-within:border-slate-900">
              <Link2 className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <input
                type="url"
                placeholder="Meeting or reference link..."
                value={activeEvent.link || ''}
                onChange={(e) => setActiveEvent({ ...activeEvent, link: e.target.value })}
                style={{ color: '#0F172A' }}
                className="w-full bg-transparent text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
            </div>

            {/* Color Tag Chips */}
            <div className="flex flex-wrap gap-1.5">
              {[
                { key: 'blue', label: 'Meeting', cls: 'bg-sky-500 text-white' },
                { key: 'green', label: 'Health', cls: 'bg-emerald-500 text-slate-950' },
                { key: 'purple', label: 'Focus', cls: 'bg-violet-600 text-white' },
                { key: 'coral', label: 'Urgent', cls: 'bg-orange-500 text-white' },
              ].map((tag) => (
                <button
                  key={tag.key}
                  type="button"
                  onClick={() =>
                    setActiveEvent({
                      ...activeEvent,
                      color: tag.key,
                      category: tag.label,
                    })
                  }
                  className={`px-3 py-1 rounded-full text-[11px] font-bold transition-all ${
                    tag.cls
                  } ${
                    activeEvent.color === tag.key
                      ? 'ring-2 ring-offset-2 ring-slate-900'
                      : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  {tag.label}
                </button>
              ))}
            </div>

            {/* Reminder Multi-Select Toggle Chips */}
            <div className="space-y-1.5 pt-1">
              <div
                style={{ color: '#0F172A' }}
                className="flex items-center gap-1.5 text-[11px] font-bold text-slate-900"
              >
                <Bell className="w-3.5 h-3.5 text-[#FF7A2F]" />
                <span>Reminder</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveEvent({ ...activeEvent, reminderOffsets: [] })}
                  style={
                    !(activeEvent.reminderOffsets || []).length
                      ? { backgroundColor: '#0F172A', color: '#FFFFFF', borderColor: '#0F172A' }
                      : { backgroundColor: '#F1F5F9', color: '#334155', borderColor: '#CBD5E1' }
                  }
                  className="px-2.5 py-1 rounded-full text-[11px] font-bold border transition-colors"
                >
                  None
                </button>
                {REMINDER_OPTIONS.map((opt) => {
                  const offsets = activeEvent.reminderOffsets || [];
                  const selected = offsets.includes(opt.value);
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        const next = selected
                          ? offsets.filter((v) => v !== opt.value)
                          : [...offsets, opt.value].sort((a, b) => b - a);
                        setActiveEvent({ ...activeEvent, reminderOffsets: next });
                      }}
                      style={
                        selected
                          ? { backgroundColor: '#FF7A2F', color: '#FFFFFF', borderColor: '#FF7A2F' }
                          : { backgroundColor: '#F1F5F9', color: '#334155', borderColor: '#CBD5E1' }
                      }
                      className="px-2.5 py-1 rounded-full text-[11px] font-bold border transition-colors hover:brightness-95"
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <textarea
              rows={2}
              placeholder="Notes..."
              value={activeEvent.notes || ''}
              onChange={(e) => setActiveEvent({ ...activeEvent, notes: e.target.value })}
              style={{ color: '#0F172A' }}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 resize-none"
            />

            <div className="flex items-center gap-2 pt-1">
              {activeEvent.id && (
                <button
                  type="button"
                  onClick={handleDeleteEvent}
                  className="p-2.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-600 transition-colors"
                  aria-label="Delete event"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <ProgressMorphButton
                onClick={handleSaveEvent}
                loadingText="Saving..."
                successText="Saved!"
                className="flex-1 py-2.5 rounded-full bg-[#0F1115] hover:bg-slate-800 text-white text-xs font-bold"
              >
                Save Event
              </ProgressMorphButton>
            </div>
          </div>
        )}
      </OriginPopover>
    </motion.div>
  );
}
