import React, { useEffect, useState } from 'react';
import { Bell, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useApp } from '../context/AppContext';
import { evaluateEventReminders } from '../services/reminderService';

/**
 * Global Calendar Reminder Engine mounted once in App.jsx.
 * Runs across every route every 15s and renders dismissible floating alerts.
 */
export default function ReminderEngine() {
  const { userData } = useApp();
  const events = userData?.events || [];
  const [alerts, setAlerts] = useState([]);

  useEffect(() => {
    const check = () => {
      const fired = evaluateEventReminders(events, new Date());
      if (fired.length > 0) {
        setAlerts((prev) => {
          const existingKeys = new Set(prev.map((a) => a.key));
          const unique = fired.filter((f) => !existingKeys.has(f.key));
          return [...unique, ...prev].slice(0, 4);
        });
      }
    };

    check();
    const id = setInterval(check, 15_000);
    return () => clearInterval(id);
  }, [events]);

  const dismiss = (key) => {
    setAlerts((prev) => prev.filter((a) => a.key !== key));
  };

  return (
    <div className="fixed top-16 md:top-5 right-3 sm:right-5 z-[60] flex flex-col gap-2.5 max-w-xs sm:max-w-sm w-[calc(100vw-24px)] pointer-events-none">
      <AnimatePresence>
        {alerts.map((alert) => (
          <motion.div
            key={alert.key}
            initial={{ opacity: 0, y: -12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.95 }}
            transition={{ duration: 0.18 }}
            role="alert"
            className="pointer-events-auto bg-[#141413] text-white border border-white/15 rounded-2xl p-3.5 shadow-2xl flex items-start justify-between gap-3"
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-xl bg-[#FF7A2F] text-white flex items-center justify-center shrink-0">
                <Bell className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#FF7A2F]">
                  {alert.label}
                </p>
                <p className="text-sm font-bold truncate mt-0.5">{alert.title}</p>
                <p className="text-xs text-slate-300 mt-0.5">{alert.timeText}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => dismiss(alert.key)}
              aria-label="Dismiss reminder"
              className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-[11px] font-bold text-white shrink-0 inline-flex items-center gap-1"
            >
              <X className="w-3 h-3" />
              <span>Dismiss</span>
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
