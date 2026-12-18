import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Play,
  Pause,
  RotateCcw,
  SkipForward,
  Volume2,
  VolumeX,
  Settings as SettingsIcon,
  Clock,
  BarChart3,
  Info,
  Timer as TimerIcon,
  Flame,
  CheckCircle2,
  Trash2,
  Download,
  Mail,
  ExternalLink,
  Copy,
  Target,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SlidingPillTabs, MagneticButton } from '../components/motion';
import FlipClockView from '../components/FlipClockView';
import { SevenDayMiniBar } from '../components/Charts';
import { soundSynth } from '../utils/focusSoundSynth';
import { logFocusSession } from '../services/dataService';
import { toDateKey } from '../services/demoSeed';

const SETTINGS_KEY = 'focusflow_settings_v1';
const getHistoryKey = (uid) => (!uid || uid === 'demo-user' ? 'focusflow_history_v1' : `focusflow_history_v1_${uid}`);

const DEFAULT_SETTINGS = {
  pomodoro: 25,
  shortBreak: 5,
  longBreak: 15,
  longInterval: 4,
  autoBreak: false,
  autoPomodoro: false,
  soundTone: 'bell',
  soundVolume: 80,
  ticking: false,
  dailyTarget: 2.0,
  isMuted: false,
};

const VIEW_TABS = [
  { value: 'timer', label: 'Timer', icon: TimerIcon },
  { value: 'clock', label: 'Clock', icon: Clock },
  { value: 'analytics', label: 'Analytics', icon: BarChart3 },
  { value: 'about', label: 'About', icon: Info },
];

const MODE_META = {
  pomodoro: {
    label: 'Pomodoro',
    badge: 'FOCUS SESSION',
    color: '#EF4444',
    dotClass: 'bg-rose-500',
    pillClass: 'bg-rose-500 text-white shadow-rose-500/25',
  },
  shortBreak: {
    label: 'Short Break',
    badge: 'SHORT BREAK',
    color: '#10B981',
    dotClass: 'bg-emerald-500',
    pillClass: 'bg-emerald-500 text-white shadow-emerald-500/25',
  },
  longBreak: {
    label: 'Long Break',
    badge: 'LONG BREAK',
    color: '#06B6D4',
    dotClass: 'bg-cyan-500',
    pillClass: 'bg-cyan-500 text-white shadow-cyan-500/25',
  },
  stopwatch: {
    label: 'Stopwatch',
    badge: 'STOPWATCH ACTIVE',
    color: '#F59E0B',
    dotClass: 'bg-amber-500',
    pillClass: 'bg-amber-500 text-white shadow-amber-500/25',
  },
};

const TAGS = [
  { value: 'Work', label: '💼 Work', color: '#3B82F6' },
  { value: 'Study', label: '📚 Study', color: '#10B981' },
  { value: 'Coding', label: '💻 Coding', color: '#6366F1' },
  { value: 'Reading', label: '📖 Reading', color: '#F59E0B' },
  { value: 'Health', label: '🧘 Health', color: '#EC4899' },
  { value: 'Creative', label: '🎨 Creative', color: '#8B5CF6' },
  { value: 'Other', label: '⚡ Other', color: '#64748B' },
];

function formatTimerClock(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function FocusTimer() {
  const { authUser, userData, appTheme } = useApp();
  const [searchParams] = useSearchParams();
  const prefersReduced = useReducedMotion();
  const uid = authUser?.uid;
  const isDarkTheme = appTheme !== 'light';

  const goals = userData?.goals || [];
  const tasks = userData?.tasks || [];
  const checkIns = userData?.checkIns || {};
  const activeGoals = goals.filter((g) => g.status === 'active');

  // Persisted FocusFlow settings & history
  const [settings, setSettings] = useState(() => {
    try {
      const saved = localStorage.getItem(SETTINGS_KEY);
      return saved ? { ...DEFAULT_SETTINGS, ...JSON.parse(saved) } : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  });

  const [history, setHistory] = useState(() => {
    try {
      const saved = localStorage.getItem(getHistoryKey(uid));
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem(getHistoryKey(uid));
      setHistory(saved ? JSON.parse(saved) : []);
    } catch {
      setHistory([]);
    }
  }, [uid]);

  // UI state
  const [activeView, setActiveView] = useState('timer');
  const [mode, setMode] = useState('pomodoro');
  const [timeLeft, setTimeLeft] = useState(settings.pomodoro * 60);
  const [totalDuration, setTotalDuration] = useState(settings.pomodoro * 60);
  const [stopwatchElapsed, setStopwatchElapsed] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [cycleCount, setCycleCount] = useState(1);

  const activePreset =
    settings.pomodoro === 25 && settings.shortBreak === 5 && settings.longBreak === 15
      ? '25'
      : settings.pomodoro === 50 && settings.shortBreak === 10 && settings.longBreak === 20
      ? '50'
      : settings.pomodoro === 15 && settings.shortBreak === 3 && settings.longBreak === 10
      ? '15'
      : 'custom';

  const [taskTitle, setTaskTitle] = useState('');
  const [taskTag, setTaskTag] = useState('Work');
  const [selectedGoalId, setSelectedGoalId] = useState(searchParams.get('goalId') || '');
  const [selectedTaskId, setSelectedTaskId] = useState('');

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [draftSettings, setDraftSettings] = useState(settings);

  useEffect(() => {
    if (!settingsOpen) return;
    const onEsc = (e) => {
      if (e.key === 'Escape') setSettingsOpen(false);
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [settingsOpen]);
  const [toastMsg, setToastMsg] = useState('');

  const targetEndRef = useRef(null);
  const swStartRef = useRef(null);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(''), 3000);
  }, []);

  useEffect(() => {
    const qGoal = searchParams.get('goalId');
    if (qGoal) setSelectedGoalId(qGoal);
  }, [searchParams]);

  useEffect(() => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    localStorage.setItem(getHistoryKey(uid), JSON.stringify(history));
  }, [history, uid]);

  // Document title sync while running
  useEffect(() => {
    if (isRunning) {
      const str = mode === 'stopwatch' ? formatTimerClock(stopwatchElapsed) : formatTimerClock(timeLeft);
      document.title = `(${str}) ${mode === 'pomodoro' ? 'Focus' : 'Break'} | MyOrbit`;
    } else {
      document.title = 'MyOrbit — Your entire life, in one orbit.';
    }
    return () => {
      document.title = 'MyOrbit — Your entire life, in one orbit.';
    };
  }, [isRunning, timeLeft, stopwatchElapsed, mode]);

  const recordSession = useCallback(
    async ({ type, task, tag, durationSeconds, completed }) => {
      const entry = {
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        timestamp: new Date().toISOString(),
        type,
        task: task || 'Deep Work',
        tag: tag || 'Work',
        duration: Math.max(0, Math.round(durationSeconds || 0)),
        completed: Boolean(completed),
      };
      setHistory((prev) => [entry, ...prev]);

      // Sync completed Pomodoro or Stopwatch (at least 1 min) into Life OS Firestore/Demo
      if (uid && completed && (type === 'pomodoro' || type === 'stopwatch')) {
        const mins = Math.max(1, Math.round(durationSeconds / 60));
        await logFocusSession(uid, {
          goalId: selectedGoalId,
          taskId: selectedTaskId,
          minutes: mins,
          mode: type,
        });
      }
    },
    [uid, selectedGoalId, selectedTaskId]
  );

  const switchMode = useCallback(
    (nextMode, overrideSettings = settings) => {
      setIsRunning(false);
      setMode(nextMode);
      if (nextMode === 'stopwatch') {
        setStopwatchElapsed(0);
        setTotalDuration(60);
      } else {
        const mins =
          nextMode === 'pomodoro'
            ? overrideSettings.pomodoro
            : nextMode === 'shortBreak'
            ? overrideSettings.shortBreak
            : overrideSettings.longBreak;
        const secs = Math.round(mins * 60);
        setTimeLeft(secs);
        setTotalDuration(secs);
      }
    },
    [settings]
  );

  const advanceCycle = useCallback(
    (prevMode) => {
      if (prevMode === 'pomodoro') {
        if (cycleCount >= settings.longInterval) {
          setCycleCount(1);
          switchMode('longBreak');
        } else {
          setCycleCount((c) => c + 1);
          switchMode('shortBreak');
        }
      } else {
        switchMode('pomodoro');
      }
    },
    [cycleCount, settings.longInterval, switchMode]
  );

  const handleComplete = useCallback(() => {
    setIsRunning(false);
    soundSynth.playTone(settings.soundTone, settings.soundVolume, settings.isMuted);

    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification(
          mode === 'pomodoro' ? 'Focus Session Finished!' : 'Break Time Over!',
          {
            body:
              mode === 'pomodoro'
                ? 'Great job! Time to take a quick break.'
                : 'Ready for your next focus sprint?',
          }
        );
      } catch {
        // ignore notification errors
      }
    }

    const linkedGoal = goals.find((g) => g.id === selectedGoalId);
    const label = taskTitle.trim() || linkedGoal?.title || (mode === 'pomodoro' ? 'Deep Work' : 'Break');
    recordSession({
      type: mode,
      task: label,
      tag: taskTag,
      durationSeconds: totalDuration,
      completed: true,
    });

    showToast(mode === 'pomodoro' ? 'Focus session logged to MyOrbit!' : 'Break complete!');

    const prevMode = mode;
    advanceCycle(prevMode);

    if (
      (prevMode === 'pomodoro' && settings.autoBreak) ||
      ((prevMode === 'shortBreak' || prevMode === 'longBreak') && settings.autoPomodoro)
    ) {
      setTimeout(() => {
        setIsRunning(true);
      }, 900);
    }
  }, [
    settings,
    mode,
    goals,
    selectedGoalId,
    taskTitle,
    taskTag,
    totalDuration,
    recordSession,
    showToast,
    advanceCycle,
  ]);

  // Drift-free timer loop
  useEffect(() => {
    if (!isRunning) return;

    if (mode === 'stopwatch') {
      swStartRef.current = Date.now() - stopwatchElapsed * 1000;
      const id = setInterval(() => {
        setStopwatchElapsed(Math.floor((Date.now() - swStartRef.current) / 1000));
      }, 400);
      return () => clearInterval(id);
    }

    targetEndRef.current = Date.now() + timeLeft * 1000;
    const id = setInterval(() => {
      const remMs = targetEndRef.current - Date.now();
      const nextLeft = Math.max(0, Math.ceil(remMs / 1000));
      setTimeLeft((prev) => {
        if (nextLeft !== prev && settings.ticking) {
          soundSynth.playTick(settings.soundVolume, settings.isMuted);
        }
        return nextLeft;
      });
      if (nextLeft <= 0) {
        clearInterval(id);
        handleComplete();
      }
    }, 250);

    return () => clearInterval(id);
  }, [isRunning, mode, settings.ticking, settings.soundVolume, settings.isMuted, handleComplete]);

  const toggleStartPause = useCallback(() => {
    soundSynth.init();
    setIsRunning((r) => !r);
  }, []);

  const resetTimer = useCallback(() => {
    setIsRunning(false);
    if (mode === 'stopwatch') {
      setStopwatchElapsed(0);
    } else {
      const mins =
        mode === 'pomodoro'
          ? settings.pomodoro
          : mode === 'shortBreak'
          ? settings.shortBreak
          : settings.longBreak;
      const secs = Math.round(mins * 60);
      setTimeLeft(secs);
      setTotalDuration(secs);
    }
    showToast('Timer reset');
  }, [mode, settings, showToast]);

  const skipTimer = useCallback(() => {
    setIsRunning(false);
    if (mode === 'stopwatch') {
      if (stopwatchElapsed >= 60) {
        const linkedGoal = goals.find((g) => g.id === selectedGoalId);
        recordSession({
          type: 'stopwatch',
          task: taskTitle.trim() || linkedGoal?.title || 'Stopwatch Block',
          tag: taskTag,
          durationSeconds: stopwatchElapsed,
          completed: true,
        });
        showToast('Stopwatch block logged to MyOrbit!');
      }
      setStopwatchElapsed(0);
      return;
    }

    recordSession({
      type: mode,
      task: taskTitle.trim() || 'Focus Session',
      tag: taskTag,
      durationSeconds: Math.max(0, totalDuration - timeLeft),
      completed: false,
    });
    advanceCycle(mode);
    showToast('Skipped to next interval');
  }, [
    mode,
    stopwatchElapsed,
    goals,
    selectedGoalId,
    taskTitle,
    taskTag,
    totalDuration,
    timeLeft,
    recordSession,
    advanceCycle,
    showToast,
  ]);

  const adjustTime = (deltaSeconds) => {
    if (mode === 'stopwatch') return;
    const next = Math.max(60, timeLeft + deltaSeconds);
    setTimeLeft(next);
    setTotalDuration((prev) => Math.max(prev, next));
    if (isRunning) {
      targetEndRef.current = Date.now() + next * 1000;
    }
    showToast(`${deltaSeconds > 0 ? '+' : ''}${deltaSeconds / 60}m adjusted`);
  };

  const applyPreset = (focus, shortB, longB) => {
    const next = { ...settings, pomodoro: focus, shortBreak: shortB, longBreak: longB };
    setSettings(next);
    setIsRunning(false);
    setMode('pomodoro');
    setTimeLeft(focus * 60);
    setTotalDuration(focus * 60);
    showToast(`Preset: ${focus}m Focus / ${shortB}m Break`);
  };

  // Keyboard shortcuts (Space, R, S, M)
  useEffect(() => {
    const onKeyDown = (e) => {
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
      if (activeView !== 'timer') return;
      if (e.code === 'Space') {
        e.preventDefault();
        toggleStartPause();
      } else if (e.code === 'KeyR') {
        e.preventDefault();
        resetTimer();
      } else if (e.code === 'KeyS') {
        e.preventDefault();
        skipTimer();
      } else if (e.code === 'KeyM') {
        e.preventDefault();
        setSettings((s) => ({ ...s, isMuted: !s.isMuted }));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeView, toggleStartPause, resetTimer, skipTimer]);

  // Analytics derived from Life OS checkIns + FocusFlow local history
  const analytics = useMemo(() => {
    const todayKey = toDateKey();
    const todaySecs = history
      .filter(
        (h) =>
          (h.timestamp || '').startsWith(todayKey) &&
          (h.type === 'pomodoro' || h.type === 'stopwatch')
      )
      .reduce((acc, h) => acc + (h.duration || 0), 0);

    const lifeOsTodayMins = checkIns[todayKey]?.focusMinutes || 0;
    const todayTotalMins = Math.max(Math.round(todaySecs / 60), lifeOsTodayMins);

    const todayCompletedCount = history.filter(
      (h) => (h.timestamp || '').startsWith(todayKey) && h.type === 'pomodoro' && h.completed
    ).length;

    const allSecs = history
      .filter((h) => h.type === 'pomodoro' || h.type === 'stopwatch')
      .reduce((acc, h) => acc + (h.duration || 0), 0);
    const lifeOsTotalMins = (userData?.focusSessions || []).reduce(
      (s, f) => s + (Number(f.minutes) || 0),
      0
    );
    const allTotalMins = Math.max(Math.round(allSecs / 60), lifeOsTotalMins);

    // Streak from Life OS checkIns + history
    let streak = 0;
    const d = new Date();
    for (let i = 0; i < 60; i++) {
      const copy = new Date(d);
      copy.setDate(d.getDate() - i);
      const k = toDateKey(copy);
      const hasCheckIn = (checkIns[k]?.focusMinutes || 0) > 0;
      const hasHist = history.some((h) => (h.timestamp || '').startsWith(k) && h.completed);
      if (hasCheckIn || hasHist) streak++;
      else if (i > 0) break;
    }

    // 7-day trend
    const sevenDay = [];
    for (let i = 6; i >= 0; i--) {
      const copy = new Date(d);
      copy.setDate(d.getDate() - i);
      const k = toDateKey(copy);
      const histMins = Math.round(
        history
          .filter(
            (h) =>
              (h.timestamp || '').startsWith(k) &&
              (h.type === 'pomodoro' || h.type === 'stopwatch')
          )
          .reduce((a, b) => a + (b.duration || 0), 0) / 60
      );
      const mins = Math.max(histMins, checkIns[k]?.focusMinutes || 0);
      sevenDay.push({
        day: i === 0 ? 'Today' : copy.toLocaleDateString('en-IN', { weekday: 'short' }),
        value: mins,
      });
    }

    // Category breakdown
    const catMap = {};
    history
      .filter((h) => h.type === 'pomodoro' || h.type === 'stopwatch')
      .forEach((h) => {
        const tag = h.tag || 'Other';
        catMap[tag] = (catMap[tag] || 0) + (h.duration || 0);
      });
    const catTotal = Object.values(catMap).reduce((a, b) => a + b, 0);
    const categories = Object.entries(catMap)
      .sort((a, b) => b[1] - a[1])
      .map(([tag, secs]) => {
        const meta = TAGS.find((t) => t.value === tag) || TAGS[TAGS.length - 1];
        return {
          tag,
          label: meta.label,
          color: meta.color,
          secs,
          pct: catTotal > 0 ? Math.round((secs / catTotal) * 100) : 0,
        };
      });

    return {
      todayTotalMins,
      todayCompletedCount,
      allTotalMins,
      streak,
      sevenDay,
      categories,
      targetPct: Math.min(
        100,
        Math.round((todayTotalMins / ((settings.dailyTarget || 2) * 60)) * 100)
      ),
    };
  }, [history, checkIns, userData?.focusSessions, settings.dailyTarget]);

  const exportFocusCSV = () => {
    if (!history.length) {
      showToast('No FocusFlow records to export yet');
      return;
    }
    const headers = ['ID', 'Timestamp', 'Type', 'Task', 'Tag', 'DurationSeconds', 'Completed'];
    const rows = history.map((h) =>
      [
        h.id,
        h.timestamp,
        h.type,
        `"${(h.task || '').replace(/"/g, '""')}"`,
        h.tag,
        h.duration,
        h.completed ? 'Yes' : 'No',
      ].join(',')
    );
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `focusflow_history_${toDateKey()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('FocusFlow CSV exported!');
  };

  const modeMeta = MODE_META[mode];
  const radius = 132;
  const circumference = 2 * Math.PI * radius;
  const fraction =
    mode === 'stopwatch'
      ? (stopwatchElapsed % 60) / 60
      : totalDuration > 0
      ? timeLeft / totalDuration
      : 0;
  const dashOffset = circumference * (1 - fraction);

  return (
    <motion.div
      initial={prefersReduced ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="space-y-5"
    >
      {/* FocusFlow PRO Header */}
      <header className="glass-card rounded-[28px] px-4 py-3 sm:px-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 shrink-0">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center text-white shadow-md"
            style={{ background: `linear-gradient(135deg, ${modeMeta.color}, #4F46E5)` }}
          >
            <Clock className="w-5 h-5" />
          </div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg sm:text-xl font-extrabold tracking-tight text-slate-900">
              FocusFlow
            </h1>
            <span
              className="text-[10px] font-extrabold px-1.5 py-0.5 rounded text-white tracking-wider"
              style={{ backgroundColor: modeMeta.color }}
            >
              PRO
            </span>
          </div>
        </div>

        <SlidingPillTabs
          items={VIEW_TABS}
          value={activeView}
          onChange={setActiveView}
          layoutId="focusflow-tabs"
          variant="glass"
          className="order-3 lg:order-2 w-full lg:w-auto justify-between sm:justify-center"
        />

        <div className="flex items-center gap-2 lg:order-3">
          <button
            type="button"
            onClick={() => {
              setSettings((s) => ({ ...s, isMuted: !s.isMuted }));
              showToast(settings.isMuted ? 'Sound unmuted' : 'Sound muted');
            }}
            aria-label="Toggle sound mute"
            title="Mute / Unmute (M)"
            className="w-9 h-9 rounded-xl bg-white/80 hover:bg-white border border-white text-slate-700 flex items-center justify-center shadow-sm"
          >
            {settings.isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => {
              setDraftSettings(settings);
              setSettingsOpen(true);
            }}
            aria-label="Timer Settings"
            className="w-9 h-9 rounded-xl bg-white/80 hover:bg-white border border-white text-slate-700 flex items-center justify-center shadow-sm"
          >
            <SettingsIcon className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* VIEW 1: TIMER */}
      {activeView === 'timer' && (
        <div className="max-w-2xl mx-auto space-y-4">
          <section className="glass-card rounded-[32px] p-4 sm:p-7 flex flex-col items-center">
            {/* Mode Tabs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 w-full orbit-pill-track border border-white/80 dark:border-white/10 p-1.5 rounded-2xl sm:rounded-full mb-5">
              {Object.entries(MODE_META).map(([key, meta]) => {
                const active = mode === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => switchMode(key)}
                    className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl sm:rounded-full text-xs sm:text-sm font-bold transition-all ${
                      active
                        ? 'orbit-pill-active'
                        : 'orbit-pill-inactive hover:opacity-100'
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${meta.dotClass}`} />
                    <span>{meta.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Life OS Goal/Task Linkage + FocusFlow Task & Tag Input */}
            <div className="w-full space-y-2.5 mb-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="relative">
                  <Target className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <select
                    value={selectedGoalId}
                    onChange={(e) => setSelectedGoalId(e.target.value)}
                    className={`w-full pl-8 pr-3 py-2 rounded-xl text-xs font-bold focus:outline-none ${
                      isDarkTheme
                        ? 'bg-[#1A2336] text-slate-100 border border-white/15'
                        : 'bg-white text-slate-900 border border-slate-300'
                    }`}
                  >
                    <option
                      value=""
                      className={isDarkTheme ? 'bg-[#1A2336] text-[#F8FAFC]' : 'bg-white text-[#0F172A]'}
                    >
                      Link MyOrbit Goal (Optional)
                    </option>
                    {activeGoals.map((g) => (
                      <option
                        key={g.id}
                        value={g.id}
                        className={isDarkTheme ? 'bg-[#1A2336] text-[#F8FAFC]' : 'bg-white text-[#0F172A]'}
                      >
                        Goal: {g.title}
                      </option>
                    ))}
                  </select>
                </div>

                <select
                  value={selectedTaskId}
                  onChange={(e) => setSelectedTaskId(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl text-xs font-bold focus:outline-none ${
                    isDarkTheme
                      ? 'bg-[#1A2336] text-slate-100 border border-white/15'
                      : 'bg-white text-slate-900 border border-slate-300'
                  }`}
                >
                  <option
                    value=""
                    className={isDarkTheme ? 'bg-[#1A2336] text-[#F8FAFC]' : 'bg-white text-[#0F172A]'}
                  >
                    Link MyOrbit Task (Optional)
                  </option>
                  {tasks
                    .filter((t) => !t.done)
                    .map((t) => (
                      <option
                        key={t.id}
                        value={t.id}
                        className={isDarkTheme ? 'bg-[#1A2336] text-[#F8FAFC]' : 'bg-white text-[#0F172A]'}
                      >
                        Task: {t.title}
                      </option>
                    ))}
                </select>
              </div>

              <div
                className={`flex flex-col sm:flex-row sm:items-center gap-2 rounded-2xl px-3.5 py-2 border ${
                  isDarkTheme
                    ? 'bg-[#121826] border-white/15'
                    : 'bg-white/85 border-slate-200'
                }`}
              >
                <input
                  type="text"
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="What are you focusing on right now?"
                  maxLength={80}
                  className={`flex-1 bg-transparent text-sm placeholder:text-slate-400 focus:outline-none min-w-0 ${
                    isDarkTheme ? 'text-slate-100' : 'text-slate-900'
                  }`}
                />
                <select
                  value={taskTag}
                  onChange={(e) => setTaskTag(e.target.value)}
                  aria-label="Select Category Tag"
                  className={`text-xs font-bold px-2.5 py-1.5 rounded-xl outline-none shrink-0 ${
                    isDarkTheme
                      ? 'bg-[#1A2336] text-slate-100 border border-white/15'
                      : 'bg-white text-slate-900 border border-slate-300'
                  }`}
                >
                  {TAGS.map((t) => (
                    <option
                      key={t.value}
                      value={t.value}
                      className={isDarkTheme ? 'bg-[#1A2336] text-[#F8FAFC]' : 'bg-white text-[#0F172A]'}
                    >
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Circular SVG Progress Ring */}
            <div className="relative w-60 h-60 sm:w-72 sm:h-72 flex items-center justify-center my-1 mb-5">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 300 300">
                <circle
                  cx="150"
                  cy="150"
                  r={radius}
                  fill="none"
                  stroke="rgba(148, 163, 184, 0.2)"
                  strokeWidth="10"
                />
                <circle
                  cx="150"
                  cy="150"
                  r={radius}
                  fill="none"
                  stroke={modeMeta.color}
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  className="transition-all duration-300"
                />
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
                <span
                  className="text-[11px] font-extrabold tracking-[0.16em] uppercase mb-1"
                  style={{ color: modeMeta.color }}
                >
                  {modeMeta.badge}
                </span>
                <span className="font-mono text-5xl sm:text-6xl font-extrabold tracking-tight text-slate-900 tabular-nums leading-none">
                  {mode === 'stopwatch'
                    ? formatTimerClock(stopwatchElapsed)
                    : formatTimerClock(timeLeft)}
                </span>
                <span className="text-xs text-slate-500 font-semibold mt-2">
                  {mode === 'stopwatch'
                    ? `Elapsed: ${Math.floor(stopwatchElapsed / 60)} min`
                    : mode === 'pomodoro'
                    ? `Session ${cycleCount} of ${settings.longInterval}`
                    : mode === 'shortBreak'
                    ? 'Rest & Recharge'
                    : 'Deep Break'}
                </span>

                {mode !== 'stopwatch' && (
                  <div className="flex items-center gap-1.5 mt-3">
                    {Array.from({ length: settings.longInterval }, (_, idx) => {
                      const filled = idx + 1 <= cycleCount;
                      return (
                        <span
                          key={idx}
                          className="w-2.5 h-2.5 rounded-full border transition-all"
                          style={{
                            backgroundColor: filled ? modeMeta.color : 'transparent',
                            borderColor: filled ? modeMeta.color : 'rgba(148,163,184,0.45)',
                          }}
                        />
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Quick Adjust Chips */}
            {mode !== 'stopwatch' && (
              <div className="flex gap-2 mb-5">
                {[
                  { delta: -60, label: '-1m' },
                  { delta: 60, label: '+1m' },
                  { delta: 300, label: '+5m' },
                ].map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => adjustTime(chip.delta)}
                    className="px-3.5 py-1 rounded-full bg-white/80 hover:bg-white border border-white text-xs font-mono font-bold text-slate-700 shadow-sm transition-colors"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            )}

            {/* Main Action Buttons */}
            <div className="grid grid-cols-2 sm:flex items-center justify-center gap-2.5 sm:gap-3.5 w-full max-w-md mb-6">
              <button
                type="button"
                onClick={resetTimer}
                className="order-2 sm:order-1 inline-flex items-center justify-center gap-2 font-bold text-sm rounded-full bg-white/80 hover:bg-white border border-white text-slate-800 px-4 py-3 sm:flex-1 shadow-sm"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset</span>
              </button>

              <MagneticButton
                onClick={toggleStartPause}
                className="col-span-2 order-1 sm:order-2 inline-flex items-center justify-center gap-2 font-bold text-sm sm:text-base rounded-full text-white px-6 py-3.5 sm:flex-[1.5] shadow-lg"
                style={{ backgroundColor: modeMeta.color }}
              >
                {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
                <span>
                  {isRunning ? 'Pause' : mode === 'pomodoro' ? 'Start Focus' : 'Start'}
                </span>
              </MagneticButton>

              <button
                type="button"
                onClick={skipTimer}
                className="order-3 inline-flex items-center justify-center gap-2 font-bold text-sm rounded-full bg-white/80 hover:bg-white border border-white text-slate-800 px-4 py-3 sm:flex-1 shadow-sm"
              >
                <SkipForward className="w-4 h-4" />
                <span>{mode === 'stopwatch' ? 'Log' : 'Skip'}</span>
              </button>
            </div>

            {/* Quick Presets */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-4 border-t border-white/80 w-full">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Quick Presets:
              </span>
              <div className="flex flex-wrap justify-center gap-1.5">
                {[
                  { key: '25', f: 25, s: 5, l: 15, label: 'Classic 25/5' },
                  { key: '50', f: 50, s: 10, l: 20, label: 'Deep Work 50/10' },
                  { key: '15', f: 15, s: 3, l: 10, label: 'Sprint 15/3' },
                ].map((p) => (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => applyPreset(p.f, p.s, p.l)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                      activePreset === p.key
                        ? 'orbit-pill-active border-transparent'
                        : isDarkTheme
                        ? 'bg-[#1A2336] text-slate-300 border-white/15 hover:text-white'
                        : 'bg-white/75 text-slate-600 border-white hover:text-slate-900'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setDraftSettings(settings);
                    setSettingsOpen(true);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                    activePreset === 'custom'
                      ? 'orbit-pill-active border-transparent'
                      : isDarkTheme
                      ? 'bg-[#1A2336] text-slate-300 border-white/15 hover:text-white'
                      : 'bg-white/75 text-slate-600 border-white hover:text-slate-900'
                  }`}
                >
                  Custom ⚙️
                </button>
              </div>
            </div>
          </section>

          {/* Mini Summary Bar */}
          <div className="glass-card rounded-2xl px-3 sm:px-6 py-3.5 grid grid-cols-3 items-center">
            <div className="text-center px-1">
              <p className="font-extrabold text-base sm:text-lg font-mono text-slate-900">
                {analytics.todayTotalMins >= 60
                  ? `${Math.floor(analytics.todayTotalMins / 60)}h ${analytics.todayTotalMins % 60}m`
                  : `${analytics.todayTotalMins}m`}
              </p>
              <p className="text-[11px] text-slate-500">Focused Today</p>
            </div>
            <div className="text-center px-1 border-x border-slate-200/70">
              <p className="font-extrabold text-base sm:text-lg font-mono text-slate-900">
                {analytics.todayCompletedCount}
              </p>
              <p className="text-[11px] text-slate-500">Pomodoros</p>
            </div>
            <div className="text-center px-1">
              <p className="font-extrabold text-base sm:text-lg font-mono text-slate-900 inline-flex items-center gap-1 justify-center">
                {analytics.streak} <Flame className="w-4 h-4 text-orange-500 fill-orange-500" />
              </p>
              <p className="text-[11px] text-slate-500">Day Streak</p>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: FLIP CLOCK */}
      {activeView === 'clock' && (
        <div className="max-w-4xl mx-auto">
          <FlipClockView />
        </div>
      )}

      {/* VIEW 3: ANALYTICS */}
      {activeView === 'analytics' && (
        <div className="space-y-5">
          {/* KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
            <div className="glass-card rounded-3xl p-4 sm:p-5">
              <p className="text-xs font-bold text-slate-500">Today&apos;s Focus</p>
              <p className="text-xl sm:text-2xl font-extrabold font-mono text-slate-900 mt-1">
                {Math.floor(analytics.todayTotalMins / 60)}h {analytics.todayTotalMins % 60}m
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                Goal: {settings.dailyTarget}h ({analytics.targetPct}% met)
              </p>
            </div>
            <div className="glass-card rounded-3xl p-4 sm:p-5">
              <p className="text-xs font-bold text-slate-500">Completed Today</p>
              <p className="text-xl sm:text-2xl font-extrabold font-mono text-slate-900 mt-1">
                {analytics.todayCompletedCount}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">Pomodoro rounds</p>
            </div>
            <div className="glass-card rounded-3xl p-4 sm:p-5">
              <p className="text-xs font-bold text-slate-500">Streak</p>
              <p className="text-xl sm:text-2xl font-extrabold font-mono text-slate-900 mt-1">
                {analytics.streak} Days
              </p>
              <p className="text-[11px] text-slate-400 mt-1">Consecutive focus days</p>
            </div>
            <div className="glass-card rounded-3xl p-4 sm:p-5">
              <p className="text-xs font-bold text-slate-500">All-Time Focus</p>
              <p className="text-xl sm:text-2xl font-extrabold font-mono text-slate-900 mt-1">
                {Math.floor(analytics.allTotalMins / 60)}h {analytics.allTotalMins % 60}m
              </p>
              <p className="text-[11px] text-slate-400 mt-1">{history.length} FocusFlow logs</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 glass-card rounded-3xl p-5">
              <h2 className="text-sm font-extrabold text-slate-900">7-Day Focus Trend</h2>
              <p className="text-xs text-slate-400 mb-3">Combined MyOrbit + FocusFlow activity</p>
              <SevenDayMiniBar data={analytics.sevenDay} color="#6366F1" unit="min" />
            </div>

            <div className="lg:col-span-5 glass-card rounded-3xl p-5 space-y-3">
              <div>
                <h2 className="text-sm font-extrabold text-slate-900">Activity by Category</h2>
                <p className="text-xs text-slate-400">Breakdown across tags</p>
              </div>
              {analytics.categories.length === 0 ? (
                <p className="text-xs text-slate-400 py-8 text-center">
                  Complete a session to see category distribution.
                </p>
              ) : (
                analytics.categories.map((c) => (
                  <div key={c.tag} className="space-y-1">
                    <div className="flex justify-between text-xs font-bold">
                      <span>{c.label}</span>
                      <span className="font-mono text-slate-500">
                        {Math.floor(c.secs / 60)}m ({c.pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200/70 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${c.pct}%`, backgroundColor: c.color }}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Session History Log */}
          <div className="glass-card rounded-3xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-extrabold text-slate-900">FocusFlow Session Log</h2>
                <p className="text-xs text-slate-400">Completed & skipped intervals</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={exportFocusCSV}
                  className="px-3 py-1.5 rounded-xl bg-white/80 border border-white text-xs font-bold text-slate-700 inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" /> Export CSV
                </button>
                {history.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setHistory([])}
                    className="px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-100 text-xs font-bold text-rose-600"
                  >
                    Clear Log
                  </button>
                )}
              </div>
            </div>

            {history.length === 0 ? (
              <p className="text-xs text-slate-400 py-8 text-center">
                No completed FocusFlow sessions recorded yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[540px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200/70 text-slate-400 uppercase text-[10px]">
                      <th className="py-2 pr-3">When</th>
                      <th className="py-2 pr-3">Type</th>
                      <th className="py-2 pr-3">Task &amp; Tag</th>
                      <th className="py-2 pr-3">Duration</th>
                      <th className="py-2 pr-3">Status</th>
                      <th className="py-2 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.slice(0, 30).map((item) => (
                      <tr key={item.id} className="border-b border-slate-100/80">
                        <td className="py-2.5 pr-3 text-slate-600">
                          {new Date(item.timestamp).toLocaleString('en-IN', {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>
                        <td className="py-2.5 pr-3 font-bold capitalize">{item.type}</td>
                        <td className="py-2.5 pr-3">
                          <span className="font-semibold text-slate-800">{item.task}</span>{' '}
                          <span className="px-2 py-0.5 rounded-md bg-white/80 border border-white text-[10px] font-bold text-slate-500">
                            {item.tag}
                          </span>
                        </td>
                        <td className="py-2.5 pr-3 font-mono font-bold">
                          {Math.floor((item.duration || 0) / 60)}m {(item.duration || 0) % 60}s
                        </td>
                        <td className="py-2.5 pr-3 font-bold">
                          {item.completed ? (
                            <span className="text-emerald-600">✓ Done</span>
                          ) : (
                            <span className="text-slate-400">Skipped</span>
                          )}
                        </td>
                        <td className="py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => setHistory((h) => h.filter((x) => x.id !== item.id))}
                            className="p-1 text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* VIEW 4: ABOUT (FocusFlow PRO Credits) */}
      {activeView === 'about' && (
        <div className="max-w-3xl mx-auto space-y-5">
          <div className="glass-card rounded-[32px] p-6 sm:p-10 text-center flex flex-col items-center gap-3">
            <div
              className="w-16 h-16 rounded-2xl text-white font-extrabold text-xl flex items-center justify-center shadow-lg"
              style={{ background: `linear-gradient(135deg, ${modeMeta.color}, #4F46E5)` }}
            >
              FA
            </div>
            <span className="text-[11px] font-extrabold tracking-widest uppercase px-3 py-1 rounded-full bg-orange-100 text-orange-700">
              ABOUT FOCUSFLOW PRO
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">FocusFlow Timer</h2>
            <p className="text-sm text-slate-500 max-w-lg leading-relaxed">
              A distraction-free Pomodoro timer, flip clock, stopwatch, and Web Audio chime suite
              integrated directly into MyOrbit for end-to-end daily focus tracking.
            </p>
            <div className="px-5 py-2 rounded-full bg-white/80 border border-white text-sm font-bold text-slate-800">
              Made By <span className="font-extrabold">Fahad Alam</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <a
              href="https://www.instagram.com/shaikh_fahad.07?avpt=NmsybTByZTBvdnc1"
              target="_blank"
              rel="noopener noreferrer"
              className="glass-card rounded-3xl p-5 flex items-center gap-4 hover:-translate-y-0.5 transition-transform"
            >
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500 via-pink-600 to-indigo-600 text-white font-extrabold flex items-center justify-center shrink-0">
                IG
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-bold uppercase text-slate-400">Instagram</p>
                <p className="text-sm font-extrabold text-slate-900 truncate">shaikh_fahad.07</p>
                <p className="text-xs text-slate-500">Follow &amp; connect on Instagram</p>
              </div>
              <ExternalLink className="w-4 h-4 text-slate-400 shrink-0" />
            </a>

            <div className="glass-card rounded-3xl p-5 space-y-3">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-600 to-cyan-500 text-white flex items-center justify-center shrink-0">
                  <Mail className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold uppercase text-slate-400">Email</p>
                  <p className="text-sm font-extrabold text-slate-900 break-all">
                    shaikhfahadd7@gmail.com
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 pt-2 border-t border-white/80">
                <a
                  href="https://mail.google.com/mail/?view=cm&fs=1&to=shaikhfahadd7@gmail.com&su=FocusFlow%20Timer%20-%20Contact"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold"
                >
                  Send via Gmail
                </a>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText('shaikhfahadd7@gmail.com');
                    showToast('Copied email to clipboard!');
                  }}
                  className="px-3 py-1.5 rounded-xl bg-white/80 border border-white text-xs font-bold text-slate-700 inline-flex items-center gap-1"
                >
                  <Copy className="w-3.5 h-3.5" /> Copy
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FocusFlow Preferences Centered 3-Part Modal */}
      {settingsOpen && (
        <div
          className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSettingsOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="FocusFlow Preferences"
            className={`w-full max-w-lg max-h-[85vh] flex flex-col rounded-3xl overflow-hidden border shadow-2xl ${
              isDarkTheme
                ? 'bg-[#121826] text-[#F8FAFC] border-white/15'
                : 'bg-white text-[#0F172A] border-slate-200'
            }`}
          >
            {/* 1. Sticky Header */}
            <div
              className={`shrink-0 px-5 py-4 border-b flex items-center justify-between ${
                isDarkTheme ? 'border-white/10' : 'border-slate-200'
              }`}
            >
              <h3
                className={`text-base font-extrabold ${
                  isDarkTheme ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
                }`}
              >
                FocusFlow Preferences
              </h3>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                aria-label="Close Preferences"
                className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                  isDarkTheme
                    ? 'bg-[#1A2336] text-[#F8FAFC] hover:bg-white/15'
                    : 'bg-[#F1F5F9] text-[#0F172A] hover:bg-slate-200'
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 2. Scrollable Body */}
            <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4 space-y-5">
              <div className="grid grid-cols-2 gap-3">
                {[
                  { key: 'pomodoro', label: 'Focus (min)', min: 1, max: 180 },
                  { key: 'shortBreak', label: 'Short Break (min)', min: 1, max: 60 },
                  { key: 'longBreak', label: 'Long Break (min)', min: 1, max: 90 },
                  { key: 'longInterval', label: 'Long Break Rounds', min: 1, max: 12 },
                ].map((f) => (
                  <div key={f.key}>
                    <label
                      className={`text-[11px] font-bold block mb-1 ${
                        isDarkTheme ? 'text-[#94A3B8]' : 'text-[#64748B]'
                      }`}
                    >
                      {f.label}
                    </label>
                    <input
                      type="number"
                      min={f.min}
                      max={f.max}
                      value={draftSettings[f.key]}
                      onChange={(e) =>
                        setDraftSettings((d) => ({ ...d, [f.key]: Number(e.target.value) || f.min }))
                      }
                      style={{ color: isDarkTheme ? '#F8FAFC' : '#0F172A' }}
                      className={`w-full px-3 py-2 rounded-xl border text-sm font-mono font-bold focus:outline-none ${
                        isDarkTheme
                          ? 'bg-[#1A2336] border-white/15 text-[#F8FAFC]'
                          : 'bg-[#F1F5F9] border-slate-200 text-[#0F172A]'
                      }`}
                    />
                  </div>
                ))}
              </div>

              <div className="space-y-3 pt-1">
                {[
                  {
                    key: 'autoBreak',
                    label: 'Auto-start Breaks',
                    desc: 'Automatically start break countdown when focus ends',
                  },
                  {
                    key: 'autoPomodoro',
                    label: 'Auto-start Pomodoros',
                    desc: 'Automatically start next focus round after a break',
                  },
                  {
                    key: 'ticking',
                    label: 'Subtle Ticking Sound',
                    desc: 'Plays a gentle synthesized tick every second',
                  },
                ].map((toggle) => (
                  <label
                    key={toggle.key}
                    className="flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div>
                      <span
                        className={`text-xs font-bold block ${
                          isDarkTheme ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
                        }`}
                      >
                        {toggle.label}
                      </span>
                      <span
                        className={`text-[11px] block ${
                          isDarkTheme ? 'text-[#94A3B8]' : 'text-[#64748B]'
                        }`}
                      >
                        {toggle.desc}
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={Boolean(draftSettings[toggle.key])}
                      onChange={(e) =>
                        setDraftSettings((d) => ({ ...d, [toggle.key]: e.target.checked }))
                      }
                      className="w-4 h-4 accent-[#FF7A2F] shrink-0"
                    />
                  </label>
                ))}
              </div>

              <div className="space-y-3 pt-1">
                <div>
                  <label
                    className={`text-[11px] font-bold block mb-1.5 ${
                      isDarkTheme ? 'text-[#94A3B8]' : 'text-[#64748B]'
                    }`}
                  >
                    Alarm Chime Style
                  </label>
                  <div className="flex gap-2">
                    <select
                      value={draftSettings.soundTone}
                      onChange={(e) =>
                        setDraftSettings((d) => ({ ...d, soundTone: e.target.value }))
                      }
                      style={{ color: isDarkTheme ? '#F8FAFC' : '#0F172A' }}
                      className={`flex-1 px-3 py-2 rounded-xl border text-xs font-bold focus:outline-none ${
                        isDarkTheme
                          ? 'bg-[#1A2336] border-white/15 text-[#F8FAFC]'
                          : 'bg-[#F1F5F9] border-slate-200 text-[#0F172A]'
                      }`}
                    >
                      {[
                        { v: 'bell', l: 'Zen Temple Bell' },
                        { v: 'chime', l: 'Crystal Digital Chime' },
                        { v: 'marimba', l: 'Warm Marimba Arpeggio' },
                        { v: 'gong', l: 'Deep Focus Gong' },
                        { v: 'beep', l: 'Subtle Dual Beep' },
                      ].map((opt) => (
                        <option
                          key={opt.v}
                          value={opt.v}
                          className={
                            isDarkTheme ? 'bg-[#1A2336] text-[#F8FAFC]' : 'bg-white text-[#0F172A]'
                          }
                        >
                          {opt.l}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        soundSynth.playTone(
                          draftSettings.soundTone,
                          draftSettings.soundVolume,
                          false
                        )
                      }
                      className={`px-3.5 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 shrink-0 transition-colors ${
                        isDarkTheme
                          ? 'bg-[#1A2336] border-white/15 text-[#F8FAFC] hover:bg-white/10'
                          : 'bg-[#F1F5F9] border-slate-200 text-[#0F172A] hover:bg-slate-200'
                      }`}
                    >
                      <Volume2 className="w-3.5 h-3.5 text-[#FF7A2F]" />
                      <span>Test</span>
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    className={`text-[11px] font-bold block mb-1 ${
                      isDarkTheme ? 'text-[#94A3B8]' : 'text-[#64748B]'
                    }`}
                  >
                    Volume ({draftSettings.soundVolume}%)
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={draftSettings.soundVolume}
                    onChange={(e) =>
                      setDraftSettings((d) => ({ ...d, soundVolume: Number(e.target.value) }))
                    }
                    className="w-full accent-[#FF7A2F]"
                  />
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span
                    className={`text-xs font-bold ${
                      isDarkTheme ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
                    }`}
                  >
                    Daily Focus Target (hrs)
                  </span>
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    max="16"
                    value={draftSettings.dailyTarget}
                    onChange={(e) =>
                      setDraftSettings((d) => ({
                        ...d,
                        dailyTarget: parseFloat(e.target.value) || 2.0,
                      }))
                    }
                    style={{ color: isDarkTheme ? '#F8FAFC' : '#0F172A' }}
                    className={`w-20 px-2.5 py-1.5 rounded-xl border text-xs font-mono font-bold text-center focus:outline-none ${
                      isDarkTheme
                        ? 'bg-[#1A2336] border-white/15 text-[#F8FAFC]'
                        : 'bg-[#F1F5F9] border-slate-200 text-[#0F172A]'
                    }`}
                  />
                </div>
              </div>
            </div>

            {/* 3. Sticky Footer */}
            <div
              className={`shrink-0 px-5 py-3.5 border-t flex items-center justify-end gap-3 ${
                isDarkTheme ? 'border-white/10 bg-[#0F1420]' : 'border-slate-200 bg-slate-50'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  setDraftSettings(DEFAULT_SETTINGS);
                  setSettings(DEFAULT_SETTINGS);
                  switchMode('pomodoro', DEFAULT_SETTINGS);
                  setSettingsOpen(false);
                  showToast('Defaults restored');
                }}
                className={`px-4 py-2 rounded-full border text-xs font-bold transition-colors ${
                  isDarkTheme
                    ? 'bg-[#1A2336] border-white/15 text-[#F8FAFC] hover:bg-white/10'
                    : 'bg-[#F1F5F9] border-slate-200 text-[#0F172A] hover:bg-slate-200'
                }`}
              >
                Reset Defaults
              </button>
              <button
                type="button"
                onClick={() => {
                  setSettings(draftSettings);
                  if (!isRunning && mode !== 'stopwatch') {
                    switchMode(mode, draftSettings);
                  }
                  setSettingsOpen(false);
                  showToast('FocusFlow settings applied!');
                }}
                className="px-5 py-2 rounded-full bg-[#FF7A2F] hover:bg-orange-600 text-white text-xs font-bold shadow-md shadow-orange-500/25 transition-colors"
              >
                Save &amp; Apply
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-24 md:bottom-6 right-4 z-50 px-4 py-2.5 rounded-2xl bg-slate-900 text-white text-xs font-bold shadow-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMsg}</span>
        </div>
      )}
    </motion.div>
  );
}
