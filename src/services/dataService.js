import {
  collection,
  doc,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  increment,
  arrayUnion,
  arrayRemove,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';
import {
  createDemoSeedData,
  createStarterUserData,
  toDateKey,
  toMonthKey,
} from './demoSeed';

const DEMO_DATA_KEY_PREFIX = 'lifeos_demo_data_v1_';
const demoSubscribers = new Map();

function getDemoStorageKey(uid) {
  return `${DEMO_DATA_KEY_PREFIX}${uid || 'demo-user'}`;
}

export function loadDemoData(uid, authUser) {
  const key = getDemoStorageKey(uid);
  const raw = localStorage.getItem(key);
  if (raw) {
    try {
      return JSON.parse(raw);
    } catch {
      // fall through to re-seed
    }
  }
  const userPayload = {
    uid,
    name: authUser?.displayName || (uid === 'demo-user' ? 'Aarav Sharma' : authUser?.email?.split('@')[0] || 'Explorer'),
    email: authUser?.email || (uid === 'demo-user' ? 'aarav@lifeos.app' : ''),
  };
  const seeded =
    uid === 'demo-user'
      ? createDemoSeedData(userPayload)
      : createStarterUserData(userPayload);
  localStorage.setItem(key, JSON.stringify(seeded));
  return seeded;
}

function saveDemoData(uid, nextData) {
  const key = getDemoStorageKey(uid);
  localStorage.setItem(key, JSON.stringify(nextData));
  const listeners = demoSubscribers.get(uid);
  if (listeners) {
    listeners.forEach((cb) => cb({ ...nextData }));
  }
}

function generateId(prefix = 'id') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

async function ensureFirebaseUserProfile(uid, authUser) {
  const userRef = doc(db, 'users', uid);
  const snap = await getDoc(userRef);
  if (!snap.exists()) {
    const starter = createStarterUserData({
      uid,
      name: authUser?.displayName || authUser?.email?.split('@')[0] || 'MyOrbit User',
      email: authUser?.email || '',
    });
    await setDoc(userRef, starter.profile);

    // Seed 1-of-each starter examples for brand-new Firebase accounts
    const writes = [];
    starter.transactions.forEach((t) => {
      const { id, ...rest } = t;
      writes.push(setDoc(doc(db, 'users', uid, 'transactions', id), rest));
    });
    Object.entries(starter.budgets).forEach(([ym, val]) => {
      writes.push(setDoc(doc(db, 'users', uid, 'budgets', ym), val));
    });
    starter.bills.forEach((b) => {
      const { id, ...rest } = b;
      writes.push(setDoc(doc(db, 'users', uid, 'bills', id), rest));
    });
    starter.events.forEach((e) => {
      const { id, ...rest } = e;
      writes.push(setDoc(doc(db, 'users', uid, 'events', id), rest));
    });
    starter.goals.forEach((g) => {
      const { id, ...rest } = g;
      writes.push(setDoc(doc(db, 'users', uid, 'goals', id), rest));
    });
    starter.tasks.forEach((tk) => {
      const { id, ...rest } = tk;
      writes.push(setDoc(doc(db, 'users', uid, 'tasks', id), rest));
    });
    starter.notes.forEach((n) => {
      const { id, ...rest } = n;
      writes.push(setDoc(doc(db, 'users', uid, 'notes', id), rest));
    });
    starter.focusSessions.forEach((fs) => {
      const { id, ...rest } = fs;
      writes.push(setDoc(doc(db, 'users', uid, 'focusSessions', id), rest));
    });
    Object.entries(starter.checkIns).forEach(([dk, val]) => {
      writes.push(setDoc(doc(db, 'users', uid, 'checkIns', dk), val));
    });
    await Promise.all(writes);
  }
}

export function subscribeUserData(uid, authUser, onUpdate) {
  if (!uid) {
    onUpdate(null);
    return () => {};
  }

  if (!isFirebaseConfigured || !db) {
    const initial = loadDemoData(uid, authUser);
    onUpdate(initial);
    if (!demoSubscribers.has(uid)) demoSubscribers.set(uid, new Set());
    demoSubscribers.get(uid).add(onUpdate);
    return () => {
      demoSubscribers.get(uid)?.delete(onUpdate);
    };
  }

  let unsubscribed = false;
  const state = {
    profile: {
      name: authUser?.displayName || 'MyOrbit User',
      email: authUser?.email || '',
      avatarBase64: '',
      currency: '₹',
      weekStart: 'mon',
      density: 'comfortable',
      showBillsOnCalendar: true,
    },
    transactions: [],
    budgets: {},
    bills: [],
    events: [],
    goals: [],
    checkIns: {},
    focusSessions: [],
    tasks: [],
    notes: [],
  };

  const emit = () => {
    if (!unsubscribed) onUpdate({ ...state });
  };

  ensureFirebaseUserProfile(uid, authUser).catch(() => {});

  const unsubs = [];
  unsubs.push(
    onSnapshot(doc(db, 'users', uid), (snap) => {
      if (snap.exists()) {
        state.profile = { ...state.profile, ...snap.data() };
        emit();
      }
    })
  );

  const arrayCollections = [
    'transactions',
    'bills',
    'events',
    'goals',
    'focusSessions',
    'tasks',
    'notes',
  ];

  arrayCollections.forEach((colName) => {
    unsubs.push(
      onSnapshot(collection(db, 'users', uid, colName), (snap) => {
        state[colName] = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        emit();
      })
    );
  });

  ['budgets', 'checkIns'].forEach((colName) => {
    unsubs.push(
      onSnapshot(collection(db, 'users', uid, colName), (snap) => {
        const map = {};
        snap.docs.forEach((d) => {
          map[d.id] = d.data();
        });
        state[colName] = map;
        emit();
      })
    );
  });

  return () => {
    unsubscribed = true;
    unsubs.forEach((fn) => fn());
  };
}

// ---------------- PROFILE ----------------
export async function updateUserProfile(uid, updates) {
  if (!isFirebaseConfigured || !db) {
    const data = loadDemoData(uid);
    data.profile = { ...data.profile, ...updates };
    saveDemoData(uid, data);
    return data.profile;
  }
  await setDoc(doc(db, 'users', uid), updates, { merge: true });
}

// ---------------- TRANSACTIONS ----------------
export async function addTransaction(uid, tx) {
  const payload = {
    type: tx.type || 'expense',
    amount: Number(tx.amount) || 0,
    category: tx.category || 'Other',
    mode: tx.mode || 'UPI',
    date: tx.date || toDateKey(),
    note: tx.note || '',
    createdAt: Date.now(),
  };

  if (!isFirebaseConfigured || !db) {
    const data = loadDemoData(uid);
    const created = { id: generateId('tx'), ...payload };
    data.transactions = [created, ...data.transactions];
    saveDemoData(uid, data);
    return created;
  }
  const ref = await addDoc(collection(db, 'users', uid, 'transactions'), payload);
  return { id: ref.id, ...payload };
}

export async function updateTransaction(uid, txId, updates) {
  const clean = {
    ...updates,
    ...(updates.amount !== undefined ? { amount: Number(updates.amount) || 0 } : {}),
  };
  if (!isFirebaseConfigured || !db) {
    const data = loadDemoData(uid);
    data.transactions = data.transactions.map((t) => (t.id === txId ? { ...t, ...clean } : t));
    saveDemoData(uid, data);
    return;
  }
  await updateDoc(doc(db, 'users', uid, 'transactions', txId), clean);
}

export async function deleteTransaction(uid, txId) {
  if (!isFirebaseConfigured || !db) {
    const data = loadDemoData(uid);
    data.transactions = data.transactions.filter((t) => t.id !== txId);
    saveDemoData(uid, data);
    return;
  }
  await deleteDoc(doc(db, 'users', uid, 'transactions', txId));
}

// ---------------- BUDGETS ----------------
export async function saveBudget(uid, monthKey = toMonthKey(), budgetData) {
  if (!isFirebaseConfigured || !db) {
    const data = loadDemoData(uid);
    data.budgets = { ...data.budgets, [monthKey]: budgetData };
    saveDemoData(uid, data);
    return;
  }
  await setDoc(doc(db, 'users', uid, 'budgets', monthKey), budgetData, { merge: true });
}

// ---------------- BILLS ----------------
export async function addBill(uid, bill) {
  const payload = {
    title: bill.title || 'New Bill',
    amount: Number(bill.amount) || 0,
    dueDay: Math.min(31, Math.max(1, Number(bill.dueDay) || 1)),
    frequency: bill.frequency || 'monthly',
    paidMonths: bill.paidMonths || [],
  };
  if (!isFirebaseConfigured || !db) {
    const data = loadDemoData(uid);
    const created = { id: generateId('bill'), ...payload };
    data.bills = [...data.bills, created];
    saveDemoData(uid, data);
    return created;
  }
  const ref = await addDoc(collection(db, 'users', uid, 'bills'), payload);
  return { id: ref.id, ...payload };
}

export async function toggleBillPaid(uid, billId, monthKey = toMonthKey(), isCurrentlyPaid = false) {
  if (!isFirebaseConfigured || !db) {
    const data = loadDemoData(uid);
    data.bills = data.bills.map((b) => {
      if (b.id !== billId) return b;
      const paid = new Set(b.paidMonths || []);
      if (isCurrentlyPaid) paid.delete(monthKey);
      else paid.add(monthKey);
      return { ...b, paidMonths: Array.from(paid) };
    });
    saveDemoData(uid, data);
    return;
  }
  await updateDoc(doc(db, 'users', uid, 'bills', billId), {
    paidMonths: isCurrentlyPaid ? arrayRemove(monthKey) : arrayUnion(monthKey),
  });
}

export async function deleteBill(uid, billId) {
  if (!isFirebaseConfigured || !db) {
    const data = loadDemoData(uid);
    data.bills = data.bills.filter((b) => b.id !== billId);
    saveDemoData(uid, data);
    return;
  }
  await deleteDoc(doc(db, 'users', uid, 'bills', billId));
}

// ---------------- EVENTS ----------------
export async function addEvent(uid, evt) {
  const payload = {
    title: evt.title || 'Untitled Event',
    date: evt.date || toDateKey(),
    startTime: evt.startTime || '09:00',
    endTime: evt.endTime || '10:00',
    allDay: Boolean(evt.allDay),
    category: evt.category || 'Work',
    color: evt.color || 'blue',
    link: evt.link || '',
    notes: evt.notes || '',
    linkedGoalId: evt.linkedGoalId || '',
    recurrence: evt.recurrence || 'none',
    reminderOffsets: Array.isArray(evt.reminderOffsets) ? evt.reminderOffsets : [],
  };
  if (!isFirebaseConfigured || !db) {
    const data = loadDemoData(uid);
    const created = { id: generateId('evt'), ...payload };
    data.events = [...data.events, created];
    saveDemoData(uid, data);
    return created;
  }
  const ref = await addDoc(collection(db, 'users', uid, 'events'), payload);
  return { id: ref.id, ...payload };
}

export async function updateEvent(uid, evtId, updates) {
  if (!isFirebaseConfigured || !db) {
    const data = loadDemoData(uid);
    data.events = data.events.map((e) => (e.id === evtId ? { ...e, ...updates } : e));
    saveDemoData(uid, data);
    return;
  }
  await updateDoc(doc(db, 'users', uid, 'events', evtId), updates);
}

export async function deleteEvent(uid, evtId) {
  if (!isFirebaseConfigured || !db) {
    const data = loadDemoData(uid);
    data.events = data.events.filter((e) => e.id !== evtId);
    saveDemoData(uid, data);
    return;
  }
  await deleteDoc(doc(db, 'users', uid, 'events', evtId));
}

// ---------------- GOALS & CHECK-INS ----------------
export async function addGoal(uid, goal) {
  const payload = {
    title: goal.title || 'New Goal',
    category: goal.category || 'Personal',
    target: Number(goal.target) || 30,
    current: Number(goal.current) || 0,
    unit: goal.unit || 'days',
    deadline: goal.deadline || toDateKey(),
    habitLabel: goal.habitLabel || 'Daily check-in',
    streak: Number(goal.streak) || 0,
    status: goal.status || 'active',
    milestones: goal.milestones || [],
  };
  if (!isFirebaseConfigured || !db) {
    const data = loadDemoData(uid);
    const created = { id: generateId('goal'), ...payload };
    data.goals = [created, ...data.goals];
    saveDemoData(uid, data);
    return created;
  }
  const ref = await addDoc(collection(db, 'users', uid, 'goals'), payload);
  return { id: ref.id, ...payload };
}

export async function updateGoal(uid, goalId, updates) {
  if (!isFirebaseConfigured || !db) {
    const data = loadDemoData(uid);
    data.goals = data.goals.map((g) => (g.id === goalId ? { ...g, ...updates } : g));
    saveDemoData(uid, data);
    return;
  }
  await updateDoc(doc(db, 'users', uid, 'goals', goalId), updates);
}

export async function deleteGoal(uid, goalId) {
  if (!isFirebaseConfigured || !db) {
    const data = loadDemoData(uid);
    data.goals = data.goals.filter((g) => g.id !== goalId);
    saveDemoData(uid, data);
    return;
  }
  await deleteDoc(doc(db, 'users', uid, 'goals', goalId));
}

export async function toggleGoalCheckIn(uid, goal, dateKey = toDateKey()) {
  if (!isFirebaseConfigured || !db) {
    const data = loadDemoData(uid);
    const dayDoc = data.checkIns[dateKey] || {
      completedGoalIds: [],
      focusMinutes: 0,
      tasksDone: 0,
    };
    const alreadyDone = dayDoc.completedGoalIds.includes(goal.id);
    const nextIds = alreadyDone
      ? dayDoc.completedGoalIds.filter((id) => id !== goal.id)
      : [...dayDoc.completedGoalIds, goal.id];

    data.checkIns = {
      ...data.checkIns,
      [dateKey]: { ...dayDoc, completedGoalIds: nextIds },
    };

    data.goals = data.goals.map((g) => {
      if (g.id !== goal.id) return g;
      const step = g.unit === '₹' ? Math.max(1000, Math.round(g.target * 0.05)) : 1;
      const nextCurrent = alreadyDone
        ? Math.max(0, (Number(g.current) || 0) - step)
        : (Number(g.current) || 0) + step;
      const nextStreak = alreadyDone ? Math.max(0, (Number(g.streak) || 0) - 1) : (Number(g.streak) || 0) + 1;
      const nextStatus = nextCurrent >= g.target ? 'completed' : g.status === 'completed' ? 'active' : g.status;
      return { ...g, current: nextCurrent, streak: nextStreak, status: nextStatus };
    });

    saveDemoData(uid, data);
    return !alreadyDone;
  }

  const checkInRef = doc(db, 'users', uid, 'checkIns', dateKey);
  const snap = await getDoc(checkInRef);
  const existing = snap.exists() ? snap.data() : { completedGoalIds: [], focusMinutes: 0, tasksDone: 0 };
  const alreadyDone = (existing.completedGoalIds || []).includes(goal.id);

  await setDoc(
    checkInRef,
    {
      completedGoalIds: alreadyDone ? arrayRemove(goal.id) : arrayUnion(goal.id),
      focusMinutes: existing.focusMinutes || 0,
      tasksDone: existing.tasksDone || 0,
    },
    { merge: true }
  );

  const step = goal.unit === '₹' ? Math.max(1000, Math.round(goal.target * 0.05)) : 1;
  const nextCurrent = alreadyDone
    ? Math.max(0, (Number(goal.current) || 0) - step)
    : (Number(goal.current) || 0) + step;
  const nextStreak = alreadyDone ? Math.max(0, (Number(goal.streak) || 0) - 1) : (Number(goal.streak) || 0) + 1;
  const nextStatus = nextCurrent >= goal.target ? 'completed' : goal.status === 'completed' ? 'active' : goal.status;

  await updateDoc(doc(db, 'users', uid, 'goals', goal.id), {
    current: nextCurrent,
    streak: nextStreak,
    status: nextStatus,
  });

  return !alreadyDone;
}

// ---------------- TASKS ----------------
export async function addTask(uid, task) {
  const payload = {
    title: task.title || 'New Task',
    dueDate: task.dueDate || toDateKey(),
    priority: task.priority || 'medium',
    done: Boolean(task.done),
    linkedGoalId: task.linkedGoalId || '',
  };
  if (!isFirebaseConfigured || !db) {
    const data = loadDemoData(uid);
    const created = { id: generateId('task'), ...payload };
    data.tasks = [created, ...data.tasks];
    saveDemoData(uid, data);
    return created;
  }
  const ref = await addDoc(collection(db, 'users', uid, 'tasks'), payload);
  return { id: ref.id, ...payload };
}

export async function toggleTaskDone(uid, task, dateKey = toDateKey()) {
  const nextDone = !task.done;
  if (!isFirebaseConfigured || !db) {
    const data = loadDemoData(uid);
    data.tasks = data.tasks.map((t) => (t.id === task.id ? { ...t, done: nextDone } : t));
    const dayDoc = data.checkIns[dateKey] || { completedGoalIds: [], focusMinutes: 0, tasksDone: 0 };
    data.checkIns = {
      ...data.checkIns,
      [dateKey]: {
        ...dayDoc,
        tasksDone: Math.max(0, (dayDoc.tasksDone || 0) + (nextDone ? 1 : -1)),
      },
    };
    saveDemoData(uid, data);
    return;
  }

  await updateDoc(doc(db, 'users', uid, 'tasks', task.id), { done: nextDone });
  await setDoc(
    doc(db, 'users', uid, 'checkIns', dateKey),
    { tasksDone: increment(nextDone ? 1 : -1) },
    { merge: true }
  );
}

export async function deleteTask(uid, taskId) {
  if (!isFirebaseConfigured || !db) {
    const data = loadDemoData(uid);
    data.tasks = data.tasks.filter((t) => t.id !== taskId);
    saveDemoData(uid, data);
    return;
  }
  await deleteDoc(doc(db, 'users', uid, 'tasks', taskId));
}

// ---------------- FOCUS SESSIONS ----------------
export async function logFocusSession(uid, { goalId = '', taskId = '', minutes = 25, mode = 'pomodoro' }) {
  const mins = Math.max(1, Number(minutes) || 25);
  const todayKey = toDateKey();
  const payload = {
    goalId,
    taskId,
    minutes: mins,
    mode,
    completedAt: Date.now(),
  };

  if (!isFirebaseConfigured || !db) {
    const data = loadDemoData(uid);
    const created = { id: generateId('fs'), ...payload };
    data.focusSessions = [created, ...data.focusSessions];
    const dayDoc = data.checkIns[todayKey] || { completedGoalIds: [], focusMinutes: 0, tasksDone: 0 };
    data.checkIns = {
      ...data.checkIns,
      [todayKey]: {
        ...dayDoc,
        focusMinutes: (dayDoc.focusMinutes || 0) + mins,
      },
    };
    if (goalId) {
      data.goals = data.goals.map((g) => {
        if (g.id !== goalId) return g;
        if (g.unit === 'days' || g.unit === 'sessions') {
          const nextCur = (Number(g.current) || 0) + 1;
          return { ...g, current: nextCur, status: nextCur >= g.target ? 'completed' : g.status };
        }
        return g;
      });
    }
    saveDemoData(uid, data);
    return created;
  }

  const ref = await addDoc(collection(db, 'users', uid, 'focusSessions'), payload);
  await setDoc(
    doc(db, 'users', uid, 'checkIns', todayKey),
    { focusMinutes: increment(mins) },
    { merge: true }
  );
  if (goalId) {
    const goalSnap = await getDoc(doc(db, 'users', uid, 'goals', goalId));
    if (goalSnap.exists()) {
      const g = goalSnap.data();
      if (g.unit === 'days' || g.unit === 'sessions') {
        const nextCur = (Number(g.current) || 0) + 1;
        await updateDoc(doc(db, 'users', uid, 'goals', goalId), {
          current: nextCur,
          status: nextCur >= g.target ? 'completed' : g.status,
        });
      }
    }
  }
  return { id: ref.id, ...payload };
}

// ---------------- NOTES ----------------
export async function saveNote(uid, note) {
  const now = Date.now();
  if (!isFirebaseConfigured || !db) {
    const data = loadDemoData(uid);
    if (note.id) {
      data.notes = data.notes.map((n) => (n.id === note.id ? { ...n, ...note, updatedAt: now } : n));
      saveDemoData(uid, data);
      return { ...note, updatedAt: now };
    }
    const created = {
      id: generateId('note'),
      title: note.title || 'Untitled Note',
      body: note.body || '',
      tags: note.tags || [],
      pinned: Boolean(note.pinned),
      updatedAt: now,
    };
    data.notes = [created, ...data.notes];
    saveDemoData(uid, data);
    return created;
  }

  if (note.id) {
    const { id, ...rest } = note;
    await updateDoc(doc(db, 'users', uid, 'notes', id), { ...rest, updatedAt: now });
    return { ...note, updatedAt: now };
  }
  const payload = {
    title: note.title || 'Untitled Note',
    body: note.body || '',
    tags: note.tags || [],
    pinned: Boolean(note.pinned),
    updatedAt: now,
  };
  const ref = await addDoc(collection(db, 'users', uid, 'notes'), payload);
  return { id: ref.id, ...payload };
}

export async function deleteNote(uid, noteId) {
  if (!isFirebaseConfigured || !db) {
    const data = loadDemoData(uid);
    data.notes = data.notes.filter((n) => n.id !== noteId);
    saveDemoData(uid, data);
    return;
  }
  await deleteDoc(doc(db, 'users', uid, 'notes', noteId));
}

export async function resetDemoData(uid, authUser) {
  if (!isFirebaseConfigured || !db) {
    const userPayload = {
      uid,
      name: authUser?.displayName || (uid === 'demo-user' ? 'Aarav Sharma' : 'Explorer'),
      email: authUser?.email || '',
    };
    const fresh =
      uid === 'demo-user'
        ? createDemoSeedData(userPayload)
        : createStarterUserData(userPayload);
    saveDemoData(uid, fresh);
    return fresh;
  }
}
