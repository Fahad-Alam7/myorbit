import React, { useEffect, useState } from 'react';
import { X, Wallet, CheckSquare, CalendarDays, FileText } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { OriginPopover, SlidingPillTabs, ProgressMorphButton } from './motion';
import { addTransaction, addTask, addEvent, saveNote } from '../services/dataService';
import { toDateKey } from '../services/demoSeed';

const TABS = [
  { value: 'tx', label: 'Expense', icon: Wallet },
  { value: 'task', label: 'Task', icon: CheckSquare },
  { value: 'event', label: 'Event', icon: CalendarDays },
  { value: 'note', label: 'Note', icon: FileText },
];

export default function QuickAddModal() {
  const { authUser, quickAddOpen, quickAddAnchorRect, closeQuickAdd } = useApp();
  const [tab, setTab] = useState('tx');
  const [errorMsg, setErrorMsg] = useState('');

  const [txAmount, setTxAmount] = useState('');
  const [txType, setTxType] = useState('expense');
  const [txCategory, setTxCategory] = useState('Food');
  const [txMode, setTxMode] = useState('UPI');
  const [txNote, setTxNote] = useState('');

  const [taskTitle, setTaskTitle] = useState('');
  const [taskPriority, setTaskPriority] = useState('medium');

  const [evtTitle, setEvtTitle] = useState('');
  const [evtDate, setEvtDate] = useState(toDateKey());
  const [evtTime, setEvtTime] = useState('10:00');
  const [evtColor, setEvtColor] = useState('blue');

  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');

  useEffect(() => {
    setErrorMsg('');
  }, [tab, quickAddOpen]);

  const handleSave = async () => {
    const uid = authUser?.uid;
    if (!uid) return false;
    setErrorMsg('');

    if (tab === 'tx') {
      if (!txAmount || Number(txAmount) <= 0) {
        setErrorMsg('Please enter an amount greater than 0.');
        return false;
      }
      await addTransaction(uid, {
        type: txType,
        amount: Number(txAmount),
        category: txCategory,
        mode: txMode,
        date: toDateKey(),
        note: txNote.trim() || txCategory,
      });
      setTxAmount('');
      setTxNote('');
    } else if (tab === 'task') {
      if (!taskTitle.trim()) {
        setErrorMsg('Please enter a task title.');
        return false;
      }
      await addTask(uid, {
        title: taskTitle.trim(),
        dueDate: toDateKey(),
        priority: taskPriority,
      });
      setTaskTitle('');
    } else if (tab === 'event') {
      if (!evtTitle.trim()) {
        setErrorMsg('Please enter an event title.');
        return false;
      }
      const [hh, mm] = evtTime.split(':').map(Number);
      const endHour = String(Math.min(23, (hh || 10) + 1)).padStart(2, '0');
      await addEvent(uid, {
        title: evtTitle.trim(),
        date: evtDate || toDateKey(),
        startTime: evtTime,
        endTime: `${endHour}:${String(mm || 0).padStart(2, '0')}`,
        color: evtColor,
      });
      setEvtTitle('');
    } else if (tab === 'note') {
      if (!noteTitle.trim() && !noteBody.trim()) {
        setErrorMsg('Please enter a note title or body.');
        return false;
      }
      await saveNote(uid, {
        title: noteTitle.trim() || 'Quick Note',
        body: noteBody.trim(),
        tags: ['quick'],
      });
      setNoteTitle('');
      setNoteBody('');
    }

    setTimeout(() => {
      closeQuickAdd();
    }, 350);
    return true;
  };

  return (
    <OriginPopover
      open={quickAddOpen}
      onClose={closeQuickAdd}
      anchorRect={quickAddAnchorRect}
      width={400}
      className="bg-white/95 backdrop-blur-2xl rounded-3xl border border-white shadow-2xl p-5 text-slate-900"
    >
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-base font-extrabold tracking-tight">Quick Capture</h3>
          <p className="text-xs text-slate-500">Instant entry synced to your MyOrbit</p>
        </div>
        <button
          type="button"
          onClick={closeQuickAdd}
          aria-label="Close quick capture"
          className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <SlidingPillTabs
        items={TABS}
        value={tab}
        onChange={setTab}
        layoutId="quick-add-tabs"
        variant="glass"
        className="w-full mb-4"
      />

      {tab === 'tx' && (
        <div className="space-y-3">
          <div className="flex gap-2">
            {['expense', 'income'].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setTxType(t);
                  setTxCategory(t === 'income' ? 'Salary' : 'Food');
                }}
                className={`flex-1 py-2 rounded-xl text-xs font-bold capitalize border transition-all ${
                  txType === t
                    ? t === 'expense'
                      ? 'bg-orange-50 border-orange-300 text-orange-700'
                      : 'bg-emerald-50 border-emerald-300 text-emerald-700'
                    : 'bg-slate-50 border-slate-200 text-slate-500'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold">
              ₹
            </span>
            <input
              type="number"
              placeholder="Amount (e.g. 450)"
              value={txAmount}
              onChange={(e) => setTxAmount(e.target.value)}
              className="w-full pl-8 pr-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-orange-400"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={txCategory}
              onChange={(e) => setTxCategory(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold"
            >
              {['Food', 'Travel', 'Bills', 'Fun', 'Study', 'Salary', 'Freelance', 'Other'].map(
                (c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                )
              )}
            </select>
            <select
              value={txMode}
              onChange={(e) => setTxMode(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold"
            >
              {['UPI', 'Cash', 'Card'].map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
          <input
            type="text"
            placeholder="Note (e.g. Metro recharge)"
            value={txNote}
            onChange={(e) => setTxNote(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
          />
        </div>
      )}

      {tab === 'task' && (
        <div className="space-y-3">
          <input
            type="text"
            placeholder="What needs to get done today?"
            value={taskTitle}
            onChange={(e) => setTaskTitle(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
          />
          <div className="flex gap-2">
            {['low', 'medium', 'high'].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setTaskPriority(p)}
                className={`flex-1 py-2 rounded-xl text-xs font-bold capitalize border ${
                  taskPriority === p
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-600 border-slate-200'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      )}

      {tab === 'event' && (
        <div className="space-y-3">
          <input
            type="text"
            placeholder="Event title"
            value={evtTitle}
            onChange={(e) => setEvtTitle(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="date"
              value={evtDate}
              onChange={(e) => setEvtDate(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold"
            />
            <input
              type="time"
              value={evtTime}
              onChange={(e) => setEvtTime(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold"
            />
          </div>
          <div className="flex items-center gap-2">
            {['blue', 'green', 'purple', 'coral'].map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setEvtColor(c)}
                className={`w-7 h-7 rounded-full border-2 transition-transform ${
                  evtColor === c ? 'scale-110 border-slate-900' : 'border-transparent'
                } ${
                  c === 'blue'
                    ? 'bg-sky-500'
                    : c === 'green'
                    ? 'bg-emerald-500'
                    : c === 'purple'
                    ? 'bg-violet-500'
                    : 'bg-orange-500'
                }`}
              />
            ))}
          </div>
        </div>
      )}

      {tab === 'note' && (
        <div className="space-y-3">
          <input
            type="text"
            placeholder="Note title"
            value={noteTitle}
            onChange={(e) => setNoteTitle(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-orange-400"
          />
          <textarea
            rows={3}
            placeholder="Write a quick thought..."
            value={noteBody}
            onChange={(e) => setNoteBody(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 resize-none"
          />
        </div>
      )}

      {errorMsg && (
        <p className="mt-3 text-xs font-bold text-rose-600 bg-rose-50 border border-rose-100 rounded-xl px-3 py-2">
          {errorMsg}
        </p>
      )}

      <div className="mt-4">
        <ProgressMorphButton
          onClick={handleSave}
          loadingText="Saving..."
          successText="Added!"
          className="w-full py-2.5 rounded-full bg-[#FF7A2F] hover:bg-orange-600 text-white text-sm font-bold shadow-md shadow-orange-500/20"
        >
          Save to MyOrbit
        </ProgressMorphButton>
      </div>
    </OriginPopover>
  );
}
