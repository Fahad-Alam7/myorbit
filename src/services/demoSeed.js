// Generates Indian Rupee (₹) sample data anchored around today's date

export function toDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function toMonthKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function offsetDateKey(daysOffset) {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return toDateKey(d);
}

/**
 * Clean 1-of-each starter workspace for brand-new accounts / new emails.
 */
export function createStarterUserData(user = { uid: 'user', name: 'New User', email: '' }) {
  const today = toDateKey();
  const currentMonth = toMonthKey();
  const displayName = user?.name || user?.displayName || (user?.email ? user.email.split('@')[0] : 'Explorer');

  return {
    profile: {
      name: displayName,
      email: user?.email || '',
      avatarBase64: '',
      currency: '₹',
      weekStart: 'mon',
      density: 'comfortable',
      showBillsOnCalendar: true,
      createdAt: new Date().toISOString(),
    },
    transactions: [
      {
        id: 'starter-tx-1',
        type: 'expense',
        amount: 250,
        category: 'Food',
        mode: 'UPI',
        date: today,
        note: 'Example: Coffee & Snack',
        createdAt: Date.now(),
      },
    ],
    budgets: {
      [currentMonth]: {
        monthlyLimit: 30000,
        categoryLimits: {
          Food: 7000,
          Travel: 4000,
          Bills: 12000,
          Fun: 3000,
          Study: 2500,
          Other: 1500,
        },
      },
    },
    bills: [
      {
        id: 'starter-bill-1',
        title: 'Example: Broadband Wi-Fi',
        amount: 799,
        dueDay: Math.min(28, Math.max(1, new Date().getDate() + 3)),
        frequency: 'monthly',
        paidMonths: [],
      },
    ],
    events: [
      {
        id: 'starter-evt-1',
        title: 'Example: Weekly Planning Block',
        date: today,
        startTime: '10:00',
        endTime: '11:00',
        allDay: false,
        category: 'Work',
        color: 'blue',
        link: '',
        notes: 'Click any event to edit or drag to reschedule.',
        linkedGoalId: 'starter-goal-1',
        recurrence: 'none',
      },
    ],
    goals: [
      {
        id: 'starter-goal-1',
        title: 'Example: 21-Day Consistency Sprint',
        category: 'Personal',
        target: 21,
        current: 0,
        unit: 'days',
        deadline: offsetDateKey(21),
        habitLabel: '25m focused daily work',
        streak: 0,
        status: 'active',
        milestones: [
          { id: 'starter-m-1', title: 'Complete your first daily check-in', done: false },
        ],
      },
    ],
    checkIns: {
      [today]: {
        completedGoalIds: [],
        focusMinutes: 0,
        tasksDone: 0,
      },
    },
    focusSessions: [
      {
        id: 'starter-fs-1',
        goalId: 'starter-goal-1',
        taskId: 'starter-task-1',
        minutes: 25,
        mode: 'pomodoro',
        completedAt: Date.now() - 3600000,
      },
    ],
    tasks: [
      {
        id: 'starter-task-1',
        title: 'Example: Customize your MyOrbit profile in Settings',
        dueDate: today,
        priority: 'medium',
        done: false,
        linkedGoalId: 'starter-goal-1',
      },
    ],
    notes: [
      {
        id: 'starter-note-1',
        title: 'Welcome to MyOrbit',
        body: 'Your entire life, in one orbit.\n\nUse "+ New Note" anytime to capture ideas, tag them, and pin your priorities to the top.',
        tags: ['welcome'],
        pinned: true,
        updatedAt: Date.now(),
      },
    ],
  };
}

/**
 * Full rich demo dataset for the default demo user (demo-user).
 */
export function createDemoSeedData(user = { uid: 'demo-user', name: 'Aarav Sharma', email: 'aarav@lifeos.app' }) {
  const today = toDateKey();
  const currentMonth = toMonthKey();

  const profile = {
    name: user.name || 'Aarav Sharma',
    email: user.email || 'aarav@lifeos.app',
    avatarBase64: '',
    currency: '₹',
    weekStart: 'mon',
    density: 'comfortable',
    showBillsOnCalendar: true,
    createdAt: new Date().toISOString(),
  };

  const transactions = [
    {
      id: 'tx-1',
      type: 'income',
      amount: 85000,
      category: 'Salary',
      mode: 'UPI',
      date: offsetDateKey(-12),
      note: 'Monthly Product Engineering Salary',
      createdAt: Date.now() - 86400000 * 12,
    },
    {
      id: 'tx-2',
      type: 'income',
      amount: 14500,
      category: 'Freelance',
      mode: 'UPI',
      date: offsetDateKey(-4),
      note: 'UI Architecture Consultation',
      createdAt: Date.now() - 86400000 * 4,
    },
    {
      id: 'tx-3',
      type: 'expense',
      amount: 18500,
      category: 'Bills',
      mode: 'UPI',
      date: offsetDateKey(-10),
      note: 'Apartment Rent & Maintenance',
      createdAt: Date.now() - 86400000 * 10,
    },
    {
      id: 'tx-4',
      type: 'expense',
      amount: 640,
      category: 'Food',
      mode: 'UPI',
      date: offsetDateKey(-5),
      note: 'Third Wave Coffee & Avocado Toast',
      createdAt: Date.now() - 86400000 * 5,
    },
    {
      id: 'tx-5',
      type: 'expense',
      amount: 2450,
      category: 'Travel',
      mode: 'Card',
      date: offsetDateKey(-4),
      note: 'Metro Smart Card + Airport Cab',
      createdAt: Date.now() - 86400000 * 4,
    },
    {
      id: 'tx-6',
      type: 'expense',
      amount: 3200,
      category: 'Study',
      mode: 'Card',
      date: offsetDateKey(-3),
      note: 'System Design & AI Course Renewal',
      createdAt: Date.now() - 86400000 * 3,
    },
    {
      id: 'tx-7',
      type: 'expense',
      amount: 1480,
      category: 'Food',
      mode: 'UPI',
      date: offsetDateKey(-2),
      note: 'Fresh Groceries & Organic Fruits',
      createdAt: Date.now() - 86400000 * 2,
    },
    {
      id: 'tx-8',
      type: 'expense',
      amount: 1890,
      category: 'Fun',
      mode: 'Card',
      date: offsetDateKey(-1),
      note: 'IMAX Movie & Dinner with Friends',
      createdAt: Date.now() - 86400000,
    },
    {
      id: 'tx-9',
      type: 'expense',
      amount: 420,
      category: 'Food',
      mode: 'Cash',
      date: today,
      note: 'South Indian Breakfast & Filter Kaapi',
      createdAt: Date.now() - 3600000 * 2,
    },
    {
      id: 'tx-10',
      type: 'expense',
      amount: 999,
      category: 'Bills',
      mode: 'UPI',
      date: offsetDateKey(-6),
      note: 'ACT Fibernet Gigabit Broadband',
      createdAt: Date.now() - 86400000 * 6,
    },
  ];

  const budgets = {
    [currentMonth]: {
      monthlyLimit: 45000,
      categoryLimits: {
        Food: 9000,
        Travel: 5000,
        Bills: 21000,
        Fun: 4000,
        Study: 4000,
        Other: 2000,
      },
    },
  };

  const bills = [
    {
      id: 'bill-1',
      title: 'Apartment Rent',
      amount: 18500,
      dueDay: Math.min(28, Math.max(1, new Date().getDate() + 2)),
      frequency: 'monthly',
      paidMonths: [currentMonth],
    },
    {
      id: 'bill-2',
      title: 'ACT Fibernet Wi-Fi',
      amount: 999,
      dueDay: Math.min(28, Math.max(1, new Date().getDate() + 4)),
      frequency: 'monthly',
      paidMonths: [],
    },
    {
      id: 'bill-3',
      title: 'BESCOM Electricity',
      amount: 1650,
      dueDay: Math.min(28, Math.max(1, new Date().getDate() + 6)),
      frequency: 'monthly',
      paidMonths: [],
    },
    {
      id: 'bill-4',
      title: 'Apple One & iCloud+',
      amount: 365,
      dueDay: Math.min(28, Math.max(1, new Date().getDate() + 1)),
      frequency: 'monthly',
      paidMonths: [],
    },
    {
      id: 'bill-5',
      title: 'Gym & Mobility Club',
      amount: 14999,
      dueDay: 25,
      frequency: 'yearly',
      paidMonths: [],
    },
  ];

  const goals = [
    {
      id: 'goal-1',
      title: 'Deep Work & Coding Sprint',
      category: 'Career',
      target: 30,
      current: 18,
      unit: 'days',
      deadline: offsetDateKey(21),
      habitLabel: '90m distraction-free build',
      streak: 12,
      status: 'active',
      milestones: [
        { id: 'm-1', title: 'Ship Offline PWA Shell', done: true },
        { id: 'm-2', title: 'Complete Finance Analytics', done: true },
        { id: 'm-3', title: 'Deploy Production Build', done: false },
      ],
    },
    {
      id: 'goal-2',
      title: 'Morning 5K Run & Mobility',
      category: 'Health',
      target: 20,
      current: 14,
      unit: 'runs',
      deadline: offsetDateKey(16),
      habitLabel: '5K outdoor run before 8 AM',
      streak: 6,
      status: 'active',
      milestones: [
        { id: 'm-4', title: 'Sub-26 min 5K pace', done: true },
        { id: 'm-5', title: 'Consistent 4x/week cadence', done: false },
      ],
    },
    {
      id: 'goal-3',
      title: 'Emergency Corpus ₹3,00,000',
      category: 'Finance',
      target: 300000,
      current: 235000,
      unit: '₹',
      deadline: offsetDateKey(65),
      habitLabel: 'Transfer weekly SIP',
      streak: 9,
      status: 'active',
      milestones: [
        { id: 'm-6', title: 'Reach ₹1,50,000 milestone', done: true },
        { id: 'm-7', title: 'Automate monthly mutual fund SIP', done: true },
        { id: 'm-8', title: 'Cross ₹2,50,000 buffer', done: false },
      ],
    },
    {
      id: 'goal-4',
      title: 'Read 12 Non-Fiction Books',
      category: 'Learning',
      target: 12,
      current: 12,
      unit: 'books',
      deadline: offsetDateKey(-3),
      habitLabel: 'Read 20 pages nightly',
      streak: 24,
      status: 'completed',
      milestones: [
        { id: 'm-9', title: 'Finish Designing Data-Intensive Apps', done: true },
        { id: 'm-10', title: 'Finish The Creative Act', done: true },
      ],
    },
  ];

  const events = [
    {
      id: 'evt-1',
      title: 'Product Design Critique',
      date: today,
      startTime: '09:30',
      endTime: '10:30',
      allDay: false,
      category: 'Work',
      color: 'blue',
      link: 'https://meet.google.com/myorbit-sync',
      notes: 'Review glassmorphism tokens and mobile bottom bar spacing.',
      linkedGoalId: 'goal-1',
      recurrence: 'none',
      reminderOffsets: [10],
    },
    {
      id: 'evt-2',
      title: 'Deep Focus Architecture Block',
      date: today,
      startTime: '11:00',
      endTime: '13:00',
      allDay: false,
      category: 'Focus',
      color: 'purple',
      link: '',
      notes: 'Zero Slack/notifications. Finish offline Firestore sync layer.',
      linkedGoalId: 'goal-1',
      recurrence: 'daily',
    },
    {
      id: 'evt-3',
      title: 'Strength & Mobility Session',
      date: today,
      startTime: '17:30',
      endTime: '18:30',
      allDay: false,
      category: 'Health',
      color: 'green',
      link: '',
      notes: 'Upper body + hip openers.',
      linkedGoalId: 'goal-2',
      recurrence: 'none',
    },
    {
      id: 'evt-4',
      title: 'Weekly Finance & SIP Audit',
      date: offsetDateKey(1),
      startTime: '10:00',
      endTime: '11:00',
      allDay: false,
      category: 'Finance',
      color: 'coral',
      link: '',
      notes: 'Reconcile UPI spends and verify monthly budget limits.',
      linkedGoalId: 'goal-3',
      recurrence: 'weekly',
    },
    {
      id: 'evt-5',
      title: 'Mentor 1:1 Coffee Catchup',
      date: offsetDateKey(2),
      startTime: '15:00',
      endTime: '16:00',
      allDay: false,
      category: 'Social',
      color: 'blue',
      link: 'https://cal.com/aarav/coffee',
      notes: 'Discuss Q1 engineering roadmap.',
      linkedGoalId: '',
      recurrence: 'none',
    },
    {
      id: 'evt-6',
      title: 'Weekend Trail Run',
      date: offsetDateKey(-1),
      startTime: '06:30',
      endTime: '07:45',
      allDay: false,
      category: 'Health',
      color: 'green',
      link: '',
      notes: 'Morning 5K loop.',
      linkedGoalId: 'goal-2',
      recurrence: 'none',
    },
  ];

  const tasks = [
    {
      id: 'task-1',
      title: 'Verify Firestore security rules & offline cache',
      dueDate: today,
      priority: 'high',
      done: true,
      linkedGoalId: 'goal-1',
    },
    {
      id: 'task-2',
      title: 'Pay ACT Fibernet bill via UPI',
      dueDate: today,
      priority: 'medium',
      done: false,
      linkedGoalId: 'goal-3',
    },
    {
      id: 'task-3',
      title: 'Complete 50-min Pomodoro on MyOrbit UI',
      dueDate: today,
      priority: 'high',
      done: false,
      linkedGoalId: 'goal-1',
    },
    {
      id: 'task-4',
      title: 'Stretch & hydrate post-run',
      dueDate: offsetDateKey(1),
      priority: 'low',
      done: false,
      linkedGoalId: 'goal-2',
    },
  ];

  const notes = [
    {
      id: 'note-1',
      title: 'Q4 MyOrbit Principles',
      body: '1. Keep mornings sacred for deep creative output before checking messages.\n2. Track every rupee with zero friction—UPI spends add up quietly.\n3. Consistency beats intensity: 45 minutes daily compounds faster than weekend marathons.',
      tags: ['mindset', 'systems'],
      pinned: true,
      updatedAt: Date.now() - 3600000 * 5,
    },
    {
      id: 'note-2',
      title: 'Monthly Budget Blueprint (₹)',
      body: '• Fixed Bills & Rent: ₹21,000\n• Food & Groceries: ₹9,000\n• Travel & Commute: ₹5,000\n• Learning & Books: ₹4,000\n• Fun & Dining: ₹4,000\n• SIP & Emergency Savings: ₹35,000/mo',
      tags: ['finance', 'planning'],
      pinned: true,
      updatedAt: Date.now() - 86400000 * 2,
    },
    {
      id: 'note-3',
      title: 'Reading Highlights — The Creative Act',
      body: 'Notice what catches your attention without immediately judging whether it is useful. Maintain a daily capture inbox so ideas stay fresh and light.',
      tags: ['reading', 'creativity'],
      pinned: false,
      updatedAt: Date.now() - 86400000 * 6,
    },
  ];

  const focusSessions = [
    {
      id: 'fs-1',
      goalId: 'goal-1',
      taskId: 'task-1',
      minutes: 50,
      mode: 'deep',
      completedAt: Date.now() - 86400000 * 2,
    },
    {
      id: 'fs-2',
      goalId: 'goal-1',
      taskId: 'task-3',
      minutes: 25,
      mode: 'pomodoro',
      completedAt: Date.now() - 86400000,
    },
    {
      id: 'fs-3',
      goalId: 'goal-2',
      taskId: '',
      minutes: 25,
      mode: 'pomodoro',
      completedAt: Date.now() - 3600000 * 3,
    },
  ];

  const checkIns = {};
  for (let i = 84; i >= 0; i--) {
    const key = offsetDateKey(-i);
    if (i === 0) {
      checkIns[key] = {
        completedGoalIds: ['goal-2'],
        focusMinutes: 25,
        tasksDone: 1,
      };
      continue;
    }
    const seed = (i * 17 + 5) % 10;
    if (seed >= 2) {
      const completedGoalIds = [];
      if (seed >= 3) completedGoalIds.push('goal-1');
      if (seed >= 5) completedGoalIds.push('goal-2');
      if (seed >= 8) completedGoalIds.push('goal-3');
      checkIns[key] = {
        completedGoalIds,
        focusMinutes: seed >= 7 ? 75 : seed >= 4 ? 50 : 25,
        tasksDone: seed >= 6 ? 3 : 1,
      };
    }
  }

  return {
    profile,
    transactions,
    budgets,
    bills,
    events,
    goals,
    checkIns,
    focusSessions,
    tasks,
    notes,
  };
}
