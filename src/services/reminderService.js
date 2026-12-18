import { soundSynth } from '../utils/focusSoundSynth';
import { toDateKey } from './demoSeed';

const FIRED_STORAGE_KEY = 'myorbit_fired_reminders_v1';

export function getNotificationStatus() {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission; // 'granted' | 'denied' | 'default'
}

export async function requestNotificationPermission() {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission || 'default';
  }
}

function getFiredSet() {
  try {
    const raw = localStorage.getItem(FIRED_STORAGE_KEY);
    return new Set(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set();
  }
}

function saveFiredSet(set) {
  try {
    const arr = Array.from(set).slice(-300);
    localStorage.setItem(FIRED_STORAGE_KEY, JSON.stringify(arr));
  } catch {
    // ignore storage errors
  }
}

function isSoundMuted() {
  try {
    const raw = localStorage.getItem('focusflow_settings_v1');
    if (!raw) return false;
    return Boolean(JSON.parse(raw)?.isMuted);
  } catch {
    return false;
  }
}

export function formatReminderLabel(offset) {
  return offset === 0 ? 'Starting now' : `Starts in ${offset} min`;
}

export function formatTime12h(timeStr = '09:00') {
  const [hhStr, mmStr] = timeStr.split(':');
  const hh = Number(hhStr);
  const mm = Number(mmStr || 0);
  if (Number.isNaN(hh)) return timeStr;
  const ampm = hh >= 12 ? 'PM' : 'AM';
  const h12 = hh % 12 || 12;
  return `${h12}:${String(mm).padStart(2, '0')} ${ampm}`;
}

/**
 * Checks upcoming events (today & tomorrow) against the current time.
 * Fires sound chime + browser Notification + returns any newly triggered alerts for in-app banner.
 */
export function evaluateEventReminders(events = [], nowDate = new Date()) {
  if (!events.length) return [];

  const todayKey = toDateKey(nowDate);
  const tomorrow = new Date(nowDate);
  tomorrow.setDate(nowDate.getDate() + 1);
  const tomorrowKey = toDateKey(tomorrow);

  const nowMs = nowDate.getTime();
  const firedSet = getFiredSet();
  const triggered = [];

  events.forEach((evt) => {
    if (!evt?.date || (evt.date !== todayKey && evt.date !== tomorrowKey)) return;
    const offsets = Array.isArray(evt.reminderOffsets) ? evt.reminderOffsets : [];
    if (!offsets.length) return;

    const startTime = evt.startTime || '09:00';
    const startMs = new Date(`${evt.date}T${startTime}:00`).getTime();
    if (Number.isNaN(startMs)) return;

    offsets.forEach((offsetRaw) => {
      const offset = Number(offsetRaw);
      if (Number.isNaN(offset)) return;
      const fireAtMs = startMs - offset * 60_000;
      const diffMs = nowMs - fireAtMs;

      // Fire within [0, 90s] window after scheduled trigger
      if (diffMs >= 0 && diffMs <= 90_000) {
        const dedupKey = `${evt.id}_${evt.date}_${offset}`;
        if (firedSet.has(dedupKey)) return;

        firedSet.add(dedupKey);
        const label = formatReminderLabel(offset);
        const timeText = formatTime12h(startTime);

        triggered.push({
          key: dedupKey,
          eventId: evt.id,
          title: evt.title || 'Scheduled Event',
          date: evt.date,
          startTime,
          timeText,
          offset,
          label,
        });
      }
    });
  });

  if (triggered.length > 0) {
    saveFiredSet(firedSet);

    // 1. Web Audio API Chime
    if (!isSoundMuted()) {
      soundSynth.playTone('chime', 80, false);
    }

    // 2. Browser / System Notification (if granted)
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      triggered.forEach((item) => {
        try {
          new Notification(`🔔 ${item.title}`, {
            body: `${item.label} • ${item.timeText}`,
            tag: item.key,
          });
        } catch {
          // ignore notification error
        }
      });
    }
  }

  return triggered;
}
