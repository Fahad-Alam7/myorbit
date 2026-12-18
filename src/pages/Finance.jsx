import React, { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  ShieldCheck,
  Trash2,
  Pencil,
  Check,
  X,
  CalendarClock,
  Plus,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  SlidingPillTabs,
  ProgressMorphButton,
  ExpandableSearch,
} from '../components/motion';
import {
  MiniSparkline,
  CashflowAreaChart,
  CategoryDonutChart,
} from '../components/Charts';
import { formatINR, formatShortDate } from '../utils/formatters';
import { toDateKey, toMonthKey } from '../services/demoSeed';
import {
  addTransaction,
  updateTransaction,
  deleteTransaction,
  saveBudget,
  addBill,
  toggleBillPaid,
  deleteBill,
  updateUserProfile,
} from '../services/dataService';

const SUB_TABS = [
  { value: 'overview', label: 'Overview' },
  { value: 'transactions', label: 'Transactions' },
  { value: 'budgets', label: 'Budgets' },
  { value: 'bills', label: 'Bills & Subscriptions' },
];

const EXPENSE_CATEGORIES = ['Food', 'Travel', 'Bills', 'Fun', 'Study', 'Other'];
const INCOME_CATEGORIES = ['Salary', 'Freelance', 'Returns', 'Other'];

export default function Finance() {
  const { authUser, userData } = useApp();
  const prefersReduced = useReducedMotion();
  const [subTab, setSubTab] = useState('overview');

  const uid = authUser?.uid;
  const profile = userData?.profile || {};
  const currency = profile.currency || '₹';
  const transactions = userData?.transactions || [];
  const budgets = userData?.budgets || {};
  const bills = userData?.bills || [];
  const currentMonth = toMonthKey();

  const currentBudget = budgets[currentMonth] || {
    monthlyLimit: 45000,
    categoryLimits: {
      Food: 9000,
      Travel: 5000,
      Bills: 21000,
      Fun: 4000,
      Study: 4000,
      Other: 2000,
    },
  };

  // Transactions Tab State
  const [txType, setTxType] = useState('expense');
  const [txAmount, setTxAmount] = useState('');
  const [txCategory, setTxCategory] = useState('Food');
  const [txMode, setTxMode] = useState('UPI');
  const [txDate, setTxDate] = useState(toDateKey());
  const [txNote, setTxNote] = useState('');
  const [txSearch, setTxSearch] = useState('');
  const [txFilter, setTxFilter] = useState('all'); // all | income | expense | UPI | Cash | Card
  const [editingTxId, setEditingTxId] = useState(null);
  const [editDraft, setEditDraft] = useState({});

  // Budgets State
  const [budgetLimitInput, setBudgetLimitInput] = useState(String(currentBudget.monthlyLimit));
  const [catLimitsInput, setCatLimitsInput] = useState(currentBudget.categoryLimits || {});

  useEffect(() => {
    if (budgets[currentMonth]) {
      setBudgetLimitInput(String(budgets[currentMonth].monthlyLimit || 45000));
      setCatLimitsInput(budgets[currentMonth].categoryLimits || {});
    }
  }, [budgets, currentMonth]);

  // Bills State
  const [billTitle, setBillTitle] = useState('');
  const [billAmount, setBillAmount] = useState('');
  const [billDueDay, setBillDueDay] = useState('5');
  const [billFreq, setBillFreq] = useState('monthly');

  // Computations
  const stats = useMemo(() => {
    const monthTxs = transactions.filter((t) => (t.date || '').startsWith(currentMonth));
    const income = monthTxs
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + (Number(t.amount) || 0), 0);
    const spending = monthTxs
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + (Number(t.amount) || 0), 0);
    const balance = income - spending;
    const safeToSpend = Math.max(0, (currentBudget.monthlyLimit || 0) - spending);

    // Build 7-day sparklines & cashflow series
    const cashflow = [];
    const balSpark = [];
    const incSpark = [];
    const expSpark = [];
    const now = new Date();
    for (let i = 9; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const k = toDateKey(d);
      const label = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
      const dayInc = transactions
        .filter((t) => t.type === 'income' && t.date === k)
        .reduce((s, t) => s + (Number(t.amount) || 0), 0);
      const dayExp = transactions
        .filter((t) => t.type === 'expense' && t.date === k)
        .reduce((s, t) => s + (Number(t.amount) || 0), 0);
      cashflow.push({ label, income: dayInc, expense: dayExp });
      incSpark.push({ value: dayInc || 1200 });
      expSpark.push({ value: dayExp || 650 });
      balSpark.push({ value: Math.max(1000, balance - i * 900) });
    }

    // Category breakdown
    const catMap = {};
    monthTxs
      .filter((t) => t.type === 'expense')
      .forEach((t) => {
        const c = t.category || 'Other';
        catMap[c] = (catMap[c] || 0) + (Number(t.amount) || 0);
      });
    const donutData = Object.entries(catMap)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);

    return {
      income,
      spending,
      balance,
      safeToSpend,
      cashflow,
      balSpark,
      incSpark,
      expSpark,
      catMap,
      donutData,
    };
  }, [transactions, currentMonth, currentBudget.monthlyLimit]);

  const filteredTxs = useMemo(() => {
    const q = txSearch.trim().toLowerCase();
    return [...transactions]
      .sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.createdAt || 0) - (a.createdAt || 0))
      .filter((t) => {
        if (txFilter === 'income' && t.type !== 'income') return false;
        if (txFilter === 'expense' && t.type !== 'expense') return false;
        if (['UPI', 'Cash', 'Card'].includes(txFilter) && t.mode !== txFilter) return false;
        if (!q) return true;
        return (
          (t.note || '').toLowerCase().includes(q) ||
          (t.category || '').toLowerCase().includes(q) ||
          (t.mode || '').toLowerCase().includes(q)
        );
      });
  }, [transactions, txFilter, txSearch]);

  const handleAddTx = async (e) => {
    e?.preventDefault?.();
    if (!uid || !txAmount || Number(txAmount) <= 0) return;
    await addTransaction(uid, {
      type: txType,
      amount: Number(txAmount),
      category: txCategory,
      mode: txMode,
      date: txDate || toDateKey(),
      note: txNote.trim() || txCategory,
    });
    setTxAmount('');
    setTxNote('');
  };

  const handleSaveEditTx = async (id) => {
    if (!uid) return;
    await updateTransaction(uid, id, editDraft);
    setEditingTxId(null);
  };

  const handleSaveBudgets = async () => {
    if (!uid) return;
    await saveBudget(uid, currentMonth, {
      monthlyLimit: Number(budgetLimitInput) || 45000,
      categoryLimits: Object.fromEntries(
        EXPENSE_CATEGORIES.map((c) => [c, Number(catLimitsInput[c] ?? currentBudget.categoryLimits?.[c] ?? 5000)])
      ),
    });
  };

  const handleAddBill = async (e) => {
    e?.preventDefault?.();
    if (!uid || !billTitle.trim() || !billAmount) return;
    await addBill(uid, {
      title: billTitle.trim(),
      amount: Number(billAmount),
      dueDay: Number(billDueDay) || 1,
      frequency: billFreq,
    });
    setBillTitle('');
    setBillAmount('');
  };

  return (
    <motion.div
      initial={prefersReduced ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      className="space-y-6 text-slate-800"
    >
      {/* Header & Sub-tab Pill Glide */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Finance Studio
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 font-medium mt-0.5">
            Neumorphic cashflow, UPI/Cash/Card tracking & budgets in {currency}
          </p>
        </div>

        <SlidingPillTabs
          items={SUB_TABS}
          value={subTab}
          onChange={setSubTab}
          layoutId="finance-subtabs"
          variant="neu"
          className="w-full lg:w-auto"
        />
      </div>

      {/* TAB 1: OVERVIEW */}
      {subTab === 'overview' && (
        <div className="space-y-6">
          {/* 4 Sparkline KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                label: 'Net Balance',
                val: stats.balance,
                icon: Wallet,
                color: '#3B82F6',
                spark: stats.balSpark,
                sub: 'This month',
              },
              {
                label: 'Income',
                val: stats.income,
                icon: TrendingUp,
                color: '#10B981',
                spark: stats.incSpark,
                sub: 'Salary & freelance',
              },
              {
                label: 'Spending',
                val: stats.spending,
                icon: TrendingDown,
                color: '#FF7A2F',
                spark: stats.expSpark,
                sub: 'All modes',
              },
              {
                label: 'Safe-to-Spend',
                val: stats.safeToSpend,
                icon: ShieldCheck,
                color: '#8B5CF6',
                spark: stats.balSpark,
                sub: `Of ${formatINR(currentBudget.monthlyLimit, currency)} cap`,
              },
            ].map((kpi) => {
              const Icon = kpi.icon;
              return (
                <div key={kpi.label} className="neu-card rounded-3xl p-4 sm:p-5">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-slate-500">{kpi.label}</span>
                    <span className="w-8 h-8 rounded-xl neu-card-sm flex items-center justify-center text-slate-700">
                      <Icon className="w-4 h-4" style={{ color: kpi.color }} />
                    </span>
                  </div>
                  <p className="text-xl sm:text-2xl font-extrabold text-slate-900">
                    {formatINR(kpi.val, currency)}
                  </p>
                  <p className="text-[11px] text-slate-400 font-medium mt-0.5">{kpi.sub}</p>
                  <div className="mt-2">
                    <MiniSparkline data={kpi.spark} color={kpi.color} height={38} />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Cashflow Area Chart + Category Donut */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 neu-card rounded-3xl p-5">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900">Cashflow Momentum</h2>
                  <p className="text-xs text-slate-400">10-day income vs spending trend</p>
                </div>
              </div>
              <CashflowAreaChart data={stats.cashflow} />
            </div>

            <div className="lg:col-span-5 neu-card rounded-3xl p-5 flex flex-col justify-between">
              <div>
                <h2 className="text-sm font-extrabold text-slate-900">Category Split</h2>
                <p className="text-xs text-slate-400 mb-2">Where your {currency} went this month</p>
              </div>
              <CategoryDonutChart data={stats.donutData} />
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: TRANSACTIONS */}
      {subTab === 'transactions' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Fast Add Form */}
          <form onSubmit={handleAddTx} className="lg:col-span-4 neu-card rounded-3xl p-5 space-y-4 h-fit">
            <h2 className="text-sm font-extrabold text-slate-900">Fast Entry</h2>

            <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl neu-inset">
              {['expense', 'income'].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setTxType(t);
                    setTxCategory(t === 'income' ? 'Salary' : 'Food');
                  }}
                  className={`py-2 rounded-xl text-xs font-bold capitalize transition-all ${
                    txType === t
                      ? 'orbit-pill-active'
                      : 'orbit-pill-inactive hover:opacity-100'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-500 mb-1 block">Amount ({currency})</label>
              <input
                type="number"
                required
                min="1"
                placeholder="e.g. 850"
                value={txAmount}
                onChange={(e) => setTxAmount(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl neu-inset text-sm font-bold text-slate-900 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-bold text-slate-500 mb-1 block">Category</label>
                <select
                  value={txCategory}
                  onChange={(e) => setTxCategory(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-2xl neu-inset text-xs font-bold text-slate-800 focus:outline-none"
                >
                  {(txType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-500 mb-1 block">Payment Mode</label>
                <select
                  value={txMode}
                  onChange={(e) => setTxMode(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-2xl neu-inset text-xs font-bold text-slate-800 focus:outline-none"
                >
                  {['UPI', 'Cash', 'Card'].map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-500 mb-1 block">Date</label>
              <input
                type="date"
                value={txDate}
                onChange={(e) => setTxDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl neu-inset text-xs font-bold text-slate-800 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-500 mb-1 block">Note</label>
              <input
                type="text"
                placeholder="Coffee, Metro, Client invoice..."
                value={txNote}
                onChange={(e) => setTxNote(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl neu-inset text-sm text-slate-800 focus:outline-none"
              />
            </div>

            <ProgressMorphButton
              type="submit"
              onClick={handleAddTx}
              loadingText="Recording..."
              successText="Recorded!"
              className="w-full py-3 rounded-2xl bg-[#3B82F6] hover:bg-blue-600 text-white text-sm font-bold shadow-lg shadow-blue-500/25"
            >
              Save Transaction
            </ProgressMorphButton>
          </form>

          {/* Transactions List */}
          <div className="lg:col-span-8 neu-card rounded-3xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {['all', 'expense', 'income', 'UPI', 'Cash', 'Card'].map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setTxFilter(f)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold capitalize transition-all ${
                      txFilter === f
                        ? 'orbit-pill-active'
                        : 'neu-card-sm orbit-pill-inactive hover:opacity-100'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
              <ExpandableSearch
                value={txSearch}
                onChange={setTxSearch}
                placeholder="Filter notes or category..."
                variant="neu"
              />
            </div>

            <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
              {filteredTxs.length === 0 ? (
                <p className="text-center text-xs text-slate-400 py-10">
                  No matching transactions found.
                </p>
              ) : (
                filteredTxs.map((tx) => {
                  const isEditing = editingTxId === tx.id;
                  return (
                    <div
                      key={tx.id}
                      className="neu-card-sm rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      {isEditing ? (
                        <div className="flex-1 grid grid-cols-2 sm:grid-cols-4 gap-2">
                          <input
                            type="number"
                            value={editDraft.amount}
                            onChange={(e) => setEditDraft({ ...editDraft, amount: e.target.value })}
                            className="px-2.5 py-1.5 rounded-xl neu-inset text-xs font-bold"
                          />
                          <input
                            type="text"
                            value={editDraft.note}
                            onChange={(e) => setEditDraft({ ...editDraft, note: e.target.value })}
                            className="px-2.5 py-1.5 rounded-xl neu-inset text-xs"
                          />
                          <select
                            value={editDraft.mode}
                            onChange={(e) => setEditDraft({ ...editDraft, mode: e.target.value })}
                            className="px-2.5 py-1.5 rounded-xl neu-inset text-xs font-bold"
                          >
                            {['UPI', 'Cash', 'Card'].map((m) => (
                              <option key={m} value={m}>
                                {m}
                              </option>
                            ))}
                          </select>
                          <div className="flex items-center gap-1.5 justify-end">
                            <button
                              type="button"
                              onClick={() => handleSaveEditTx(tx.id)}
                              className="p-2 rounded-xl bg-emerald-500 text-white"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingTxId(null)}
                              className="p-2 rounded-xl bg-slate-200 text-slate-700"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className={`w-10 h-10 rounded-2xl neu-inset flex items-center justify-center text-xs font-extrabold shrink-0 ${
                                tx.type === 'income' ? 'text-emerald-600' : 'text-orange-600'
                              }`}
                            >
                              {tx.mode}
                            </span>
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-slate-900 truncate">
                                {tx.note || tx.category}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                {tx.category} • {formatShortDate(tx.date)}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                            <span
                              className={`text-sm sm:text-base font-extrabold ${
                                tx.type === 'income' ? 'text-emerald-600' : 'text-slate-900'
                              }`}
                            >
                              {tx.type === 'income' ? '+' : '-'}
                              {formatINR(tx.amount, currency)}
                            </span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                aria-label="Edit transaction"
                                onClick={() => {
                                  setEditingTxId(tx.id);
                                  setEditDraft({
                                    amount: tx.amount,
                                    note: tx.note || '',
                                    mode: tx.mode || 'UPI',
                                  });
                                }}
                                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-800"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                aria-label="Delete transaction"
                                onClick={() => deleteTransaction(uid, tx.id)}
                                className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: BUDGETS */}
      {subTab === 'budgets' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 neu-card rounded-3xl p-5 space-y-4 h-fit">
            <h2 className="text-sm font-extrabold text-slate-900">
              Monthly Cap ({currentMonth})
            </h2>
            <div>
              <label className="text-[11px] font-bold text-slate-500 mb-1 block">
                Overall Monthly Budget ({currency})
              </label>
              <input
                type="number"
                value={budgetLimitInput}
                onChange={(e) => setBudgetLimitInput(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl neu-inset text-sm font-bold"
              />
            </div>

            <div className="space-y-2.5 pt-2">
              <p className="text-xs font-bold text-slate-500">Category Caps</p>
              {EXPENSE_CATEGORIES.map((cat) => (
                <div key={cat} className="flex items-center justify-between gap-3">
                  <span className="text-xs font-bold text-slate-700 w-20">{cat}</span>
                  <input
                    type="number"
                    value={catLimitsInput[cat] ?? currentBudget.categoryLimits?.[cat] ?? 5000}
                    onChange={(e) =>
                      setCatLimitsInput({ ...catLimitsInput, [cat]: e.target.value })
                    }
                    className="flex-1 px-3 py-2 rounded-xl neu-inset text-xs font-bold"
                  />
                </div>
              ))}
            </div>

            <ProgressMorphButton
              onClick={handleSaveBudgets}
              loadingText="Updating..."
              successText="Budgets Saved!"
              className="w-full py-3 rounded-2xl bg-[#3B82F6] text-white text-sm font-bold shadow-lg shadow-blue-500/25"
            >
              Save Budget Limits
            </ProgressMorphButton>
          </div>

          <div className="lg:col-span-7 neu-card rounded-3xl p-5 space-y-5">
            {(() => {
              const overallPct = Math.round(
                (stats.spending / (Number(currentBudget.monthlyLimit) || 1)) * 100
              );
              const overallColor =
                overallPct >= 100
                  ? 'bg-rose-500'
                  : overallPct >= 75
                  ? 'bg-amber-500'
                  : 'bg-emerald-500';
              return (
                <div className="neu-card-sm rounded-2xl p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-extrabold text-slate-900">
                      Overall Monthly Usage
                    </span>
                    <span
                      className={`text-xs font-extrabold ${
                        overallPct >= 100
                          ? 'text-rose-600'
                          : overallPct >= 75
                          ? 'text-amber-600'
                          : 'text-emerald-600'
                      }`}
                    >
                      {formatINR(stats.spending, currency)} /{' '}
                      {formatINR(currentBudget.monthlyLimit, currency)} ({overallPct}%)
                    </span>
                  </div>
                  <div className="h-3 rounded-full neu-inset overflow-hidden p-0.5">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${overallColor}`}
                      style={{ width: `${Math.min(100, overallPct)}%` }}
                    />
                  </div>
                </div>
              );
            })()}

            <div className="space-y-4">
              {EXPENSE_CATEGORIES.map((cat) => {
                const spent = stats.catMap[cat] || 0;
                const limit = currentBudget.categoryLimits?.[cat] || 5000;
                const pct = Math.round((spent / limit) * 100);
                const barColor =
                  pct >= 100 ? 'bg-rose-500' : pct >= 75 ? 'bg-amber-500' : 'bg-blue-500';
                return (
                  <div key={cat} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-slate-700">{cat}</span>
                      <span
                        className={
                          pct >= 100
                            ? 'text-rose-600'
                            : pct >= 75
                            ? 'text-amber-600'
                            : 'text-slate-600'
                        }
                      >
                        {formatINR(spent, currency)} / {formatINR(limit, currency)} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full neu-inset overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                        style={{ width: `${Math.min(100, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: BILLS & SUBSCRIPTIONS */}
      {subTab === 'bills' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 space-y-5">
            <div className="neu-card rounded-3xl p-5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-2xl neu-inset flex items-center justify-center text-blue-600">
                  <CalendarClock className="w-5 h-5" />
                </span>
                <div>
                  <p className="text-xs font-extrabold text-slate-900">Sync to Calendar</p>
                  <p className="text-[11px] text-slate-500">Auto-show due dates on Calendar</p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={profile.showBillsOnCalendar !== false}
                onClick={() =>
                  updateUserProfile(uid, {
                    showBillsOnCalendar: profile.showBillsOnCalendar === false,
                  })
                }
                className={`w-12 h-7 rounded-full p-1 transition-colors ${
                  profile.showBillsOnCalendar !== false ? 'bg-blue-600' : 'bg-slate-300'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    profile.showBillsOnCalendar !== false ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <form onSubmit={handleAddBill} className="neu-card rounded-3xl p-5 space-y-3.5">
              <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-blue-600" /> Add Recurring Bill
              </h2>
              <input
                type="text"
                required
                placeholder="Bill title (e.g. Jio Fiber)"
                value={billTitle}
                onChange={(e) => setBillTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl neu-inset text-sm"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="number"
                  required
                  min="1"
                  placeholder="Amount ₹"
                  value={billAmount}
                  onChange={(e) => setBillAmount(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl neu-inset text-sm font-bold"
                />
                <input
                  type="number"
                  min="1"
                  max="31"
                  placeholder="Due day (1-31)"
                  value={billDueDay}
                  onChange={(e) => setBillDueDay(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl neu-inset text-sm font-bold"
                />
              </div>
              <select
                value={billFreq}
                onChange={(e) => setBillFreq(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl neu-inset text-xs font-bold"
              >
                <option value="monthly">Monthly</option>
                <option value="yearly">Yearly</option>
              </select>
              <ProgressMorphButton
                type="submit"
                onClick={handleAddBill}
                loadingText="Adding..."
                successText="Bill Added!"
                className="w-full py-3 rounded-2xl bg-[#3B82F6] text-white text-sm font-bold"
              >
                Add Bill
              </ProgressMorphButton>
            </form>
          </div>

          <div className="lg:col-span-8 neu-card rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between mb-1">
              <h2 className="text-sm font-extrabold text-slate-900">
                Recurring Bills ({currentMonth})
              </h2>
              <span className="text-xs font-bold text-slate-500">
                {bills.filter((b) => (b.paidMonths || []).includes(currentMonth)).length}/
                {bills.length} paid
              </span>
            </div>

            {bills.map((bill) => {
              const isPaid = (bill.paidMonths || []).includes(currentMonth);
              return (
                <div
                  key={bill.id}
                  className="neu-card-sm rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-extrabold text-slate-900">{bill.title}</p>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-slate-200/70 text-slate-600">
                        {bill.frequency}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Due on day {bill.dueDay} • {formatINR(bill.amount, currency)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <ProgressMorphButton
                      onClick={() => toggleBillPaid(uid, bill.id, currentMonth, isPaid)}
                      loadingText="..."
                      successText={isPaid ? 'Unmarked' : 'Paid!'}
                      className={`px-4 py-2 rounded-full text-xs font-bold transition-colors ${
                        isPaid
                          ? 'bg-emerald-500 text-white'
                          : 'bg-slate-900 text-white hover:bg-slate-800'
                      }`}
                    >
                      {isPaid ? 'Paid ✓' : 'Mark Paid'}
                    </ProgressMorphButton>
                    <button
                      type="button"
                      aria-label="Delete bill"
                      onClick={() => deleteBill(uid, bill.id)}
                      className="p-2 rounded-xl text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </motion.div>
  );
}
