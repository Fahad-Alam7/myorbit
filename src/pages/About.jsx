import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutGrid,
  Wallet,
  CalendarDays,
  Target,
  Timer,
  FileText,
  ArrowUpRight,
  Copy,
  Mail,
  ShieldCheck,
  WifiOff,
  Database,
  CheckCircle2,
} from 'lucide-react';
import creatorPhoto from '../assets/creator.jpg';
import OrbitLogo from '../components/OrbitLogo';
import { MagneticButton, ProgressMorphButton } from '../components/motion';
import { useApp } from '../context/AppContext';

const MODULES = [
  {
    to: '/',
    title: 'Dashboard',
    desc: 'Daily overview, progress rings, and consistency heatmap.',
    icon: LayoutGrid,
  },
  {
    to: '/finance',
    title: 'Finance',
    desc: '₹ cash flow, budgets, UPI/Cash/Card logs, and recurring bills.',
    icon: Wallet,
  },
  {
    to: '/calendar',
    title: 'Calendar',
    desc: 'Notion-style Month, Week, Day, and Agenda planner.',
    icon: CalendarDays,
  },
  {
    to: '/goals',
    title: 'Goals',
    desc: 'Milestones, streaks, and 1-tap daily habit check-ins.',
    icon: Target,
  },
  {
    to: '/focus',
    title: 'FocusFlow',
    desc: 'Built-in Pomodoro timer, flip clock, and ambient sound engine.',
    icon: Timer,
  },
  {
    to: '/notes',
    title: 'Notes',
    desc: 'Distraction-free rich-text pad for ideas, pins, and reflections.',
    icon: FileText,
  },
];

const PILLARS = [
  {
    title: 'Offline-First',
    desc: 'Works smoothly without internet using local caching and PWA support.',
    icon: WifiOff,
  },
  {
    title: 'Private by Default',
    desc: 'Your data is isolated strictly to your own account via Firebase Security Rules.',
    icon: ShieldCheck,
  },
  {
    title: 'Own Your Data',
    desc: 'Export everything anytime as a 1-tap JSON or CSV backup.',
    icon: Database,
  },
];

export default function About() {
  const { appTheme } = useApp();
  const isDark = appTheme !== 'light';
  const [toast, setToast] = useState('');

  const scrollToCreator = () => {
    document.getElementById('creator')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleCopyEmail = async () => {
    const email = 'shaikhfahadd7@gmail.com';
    try {
      await navigator.clipboard.writeText(email);
    } catch {
      const input = document.createElement('input');
      input.value = email;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      input.remove();
    }
    setToast('Copied shaikhfahadd7@gmail.com to clipboard');
    setTimeout(() => setToast(''), 2600);
    return true;
  };

  const headingCls = isDark ? 'text-slate-50' : 'text-[#141413]';
  const bodyCls = isDark ? 'text-slate-300' : 'text-[#52524E]';
  const mutedCls = isDark ? 'text-slate-400' : 'text-stone-500';
  const cardCls = isDark
    ? 'bg-[#121826]/85 border-white/10'
    : 'bg-white border-[#D8D8CC]';
  const subCardCls = isDark
    ? 'bg-[#1A2336]/80 border-white/10'
    : 'bg-[#F2F2EA]/70 border-[#D8D8CC]';

  return (
    <div className={`space-y-10 max-w-6xl mx-auto ${headingCls}`}>
      {/* 1. Hero & Mission Card */}
      <section className={`border rounded-[28px] p-6 sm:p-10 space-y-6 ${cardCls}`}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <OrbitLogo className="w-11 h-11 rounded-2xl shadow-md" />
            <span
              className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-bold ${
                isDark
                  ? 'bg-[#1A2336] border-white/15 text-slate-200'
                  : 'bg-[#F2F2EA]/70 border-[#D8D8CC] text-stone-700'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-[#FF7A2F]" />
              v1.0 • Personal Beta
            </span>
          </div>
        </div>

        <div className="space-y-3 max-w-3xl">
          <h1 className={`text-4xl sm:text-5xl font-extrabold tracking-tight ${headingCls}`}>
            MyOrbit
          </h1>
          <p className={`text-lg sm:text-xl font-bold ${isDark ? 'text-slate-200' : 'text-stone-700'}`}>
            Your entire life, in one orbit.
          </p>
          <p className={`text-sm sm:text-base leading-relaxed ${bodyCls}`}>
            Instead of juggling five separate apps for money, schedules, habits, and deep work,
            MyOrbit brings everything that matters into one calm, fast, offline-first workspace
            across phone and laptop.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Link to="/">
            <MagneticButton
              className={`px-6 py-3 rounded-full text-xs sm:text-sm font-bold inline-flex items-center gap-2 shadow-sm transition-colors ${
                isDark
                  ? 'bg-white text-slate-900 hover:bg-slate-200'
                  : 'bg-[#141413] text-white hover:bg-stone-800'
              }`}
            >
              <span>Open Dashboard</span>
              <ArrowUpRight className="w-4 h-4" />
            </MagneticButton>
          </Link>
          <button
            type="button"
            onClick={scrollToCreator}
            className={`px-6 py-3 rounded-full border text-xs sm:text-sm font-bold transition-colors ${
              isDark
                ? 'border-white/15 bg-[#1A2336] text-slate-100 hover:border-white/40'
                : 'border-[#D8D8CC] bg-white text-[#141413] hover:border-[#141413]'
            }`}
          >
            Contact Creator
          </button>
        </div>
      </section>

      {/* 2. What's Inside MyOrbit (6-Card Grid) */}
      <section className="space-y-4">
        <div className="flex items-center gap-2.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#FF7A2F] shrink-0" />
          <h2 className={`text-xl sm:text-2xl font-extrabold tracking-tight ${headingCls}`}>
            What&apos;s Inside MyOrbit
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {MODULES.map((mod) => {
            const Icon = mod.icon;
            return (
              <Link
                key={mod.to}
                to={mod.to}
                className={`group border rounded-2xl p-5 flex flex-col justify-between gap-4 transition-colors ${cardCls} ${
                  isDark ? 'hover:border-white/30' : 'hover:border-[#141413]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <span
                    className={`w-10 h-10 rounded-xl border flex items-center justify-center ${
                      isDark
                        ? 'bg-[#1A2336] border-white/15 text-slate-100'
                        : 'bg-[#F2F2EA]/70 border-[#D8D8CC] text-[#141413]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                  <ArrowUpRight
                    className={`w-4 h-4 transition-colors ${
                      isDark
                        ? 'text-slate-400 group-hover:text-[#FF7A2F]'
                        : 'text-stone-400 group-hover:text-[#FF7A2F]'
                    }`}
                  />
                </div>
                <div>
                  <h3 className={`text-base font-extrabold ${headingCls}`}>{mod.title}</h3>
                  <p className={`text-xs sm:text-sm mt-1 leading-relaxed ${bodyCls}`}>
                    {mod.desc}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 3. Built for Privacy & Speed (3-Column Minimal Strip) */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {PILLARS.map((p) => {
          const Icon = p.icon;
          return (
            <div key={p.title} className={`border rounded-2xl p-5 space-y-2.5 ${cardCls}`}>
              <div className="flex items-center gap-2.5">
                <Icon className="w-4 h-4 text-[#FF7A2F]" />
                <h3 className={`text-sm font-extrabold ${headingCls}`}>{p.title}</h3>
              </div>
              <p className={`text-xs sm:text-sm leading-relaxed ${bodyCls}`}>{p.desc}</p>
            </div>
          );
        })}
      </section>

      {/* 4. Creator Card ("Made by Fahad Alam") */}
      <section
        id="creator"
        className={`border rounded-[28px] p-5 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-center ${cardCls}`}
      >
        <div className="md:col-span-4 flex justify-center">
          <div
            className={`w-full max-w-[280px] aspect-square sm:aspect-[4/5] rounded-[24px] overflow-hidden border bg-[#141413] ${
              isDark ? 'border-white/15' : 'border-[#D8D8CC]'
            }`}
          >
            <img
              src={creatorPhoto}
              alt="Fahad Alam — Creator of MyOrbit"
              className="w-full h-full object-cover object-[50%_20%] scale-105"
            />
          </div>
        </div>

        <div className="md:col-span-8 space-y-5">
          <div>
            <div
              className={`flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-widest mb-1.5 ${mutedCls}`}
            >
              <span className="w-2 h-2 rounded-full bg-[#FF7A2F]" />
              <span>CREATED &amp; DESIGNED BY</span>
            </div>
            <h2 className={`text-2xl sm:text-3xl font-extrabold tracking-tight ${headingCls}`}>
              Fahad Alam
            </h2>
            <p className={`text-sm leading-relaxed mt-2 max-w-2xl ${bodyCls}`}>
              Built MyOrbit (including FocusFlow Pro) to replace scattered productivity tools with
              one clean, fast, distraction-free personal workspace.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Instagram Card */}
            <a
              href="https://www.instagram.com/shaikh_fahad.07?avpt=NmsybTByZTBvdnc1"
              target="_blank"
              rel="noopener noreferrer"
              className={`group border rounded-2xl p-4 flex items-center justify-between gap-3 transition-colors ${subCardCls} ${
                isDark ? 'hover:border-white/30' : 'hover:border-[#141413]'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-500 via-pink-600 to-indigo-600 text-white font-extrabold text-sm flex items-center justify-center shrink-0">
                  IG
                </div>
                <div className="min-w-0">
                  <p className={`text-[10px] font-extrabold uppercase tracking-wider ${mutedCls}`}>
                    Instagram
                  </p>
                  <p className={`text-sm font-extrabold truncate ${headingCls}`}>@shaikh_fahad.07</p>
                </div>
              </div>
              <ArrowUpRight
                className={`w-4 h-4 shrink-0 transition-colors ${
                  isDark
                    ? 'text-slate-400 group-hover:text-[#FF7A2F]'
                    : 'text-stone-400 group-hover:text-[#FF7A2F]'
                }`}
              />
            </a>

            {/* Email Card */}
            <div className={`border rounded-2xl p-4 space-y-3 ${subCardCls}`}>
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                    isDark ? 'bg-white text-slate-900' : 'bg-[#141413] text-white'
                  }`}
                >
                  <Mail className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className={`text-[10px] font-extrabold uppercase tracking-wider ${mutedCls}`}>
                    Email
                  </p>
                  <p className={`text-xs sm:text-sm font-extrabold break-all ${headingCls}`}>
                    shaikhfahadd7@gmail.com
                  </p>
                </div>
              </div>

              <div
                className={`flex flex-wrap items-center gap-1.5 pt-2 border-t ${
                  isDark ? 'border-white/10' : 'border-[#D8D8CC]'
                }`}
              >
                <a
                  href="https://mail.google.com/mail/?view=cm&fs=1&to=shaikhfahadd7@gmail.com&su=MyOrbit%20App%20-%20Contact"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`px-3 py-1.5 rounded-full text-[11px] font-bold ${
                    isDark ? 'bg-white text-slate-900' : 'bg-[#141413] text-white'
                  }`}
                >
                  Send via Gmail
                </a>
                <a
                  href="mailto:shaikhfahadd7@gmail.com?subject=MyOrbit%20App%20-%20Contact"
                  className={`px-3 py-1.5 rounded-full border text-[11px] font-bold ${
                    isDark
                      ? 'bg-[#121826] border-white/15 text-slate-200 hover:border-white/40'
                      : 'bg-white border-[#D8D8CC] text-[#141413] hover:border-[#141413]'
                  }`}
                >
                  Mail App
                </a>
                <ProgressMorphButton
                  onClick={handleCopyEmail}
                  loadingText="..."
                  successText="Copied"
                  className={`px-3 py-1.5 rounded-full border text-[11px] font-bold ${
                    isDark
                      ? 'bg-[#121826] border-white/15 text-slate-200 hover:border-white/40'
                      : 'bg-white border-[#D8D8CC] text-[#141413] hover:border-[#141413]'
                  }`}
                >
                  <Copy className="w-3 h-3" />
                  <span>Copy</span>
                </ProgressMorphButton>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer Strip */}
      <footer
        className={`border-t pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
          isDark ? 'border-white/10 text-slate-400' : 'border-[#D8D8CC] text-stone-500'
        }`}
      >
        <div className="flex flex-wrap items-center gap-3">
          <span className={`font-extrabold ${headingCls}`}>MyOrbit v1.0</span>
          <span>•</span>
          <span>All your records stay private to your signed-in account.</span>
        </div>
        <div className={`flex items-center gap-4 font-bold ${headingCls}`}>
          <Link to="/settings" className="hover:underline">
            Settings &amp; Backup
          </Link>
          <a
            href="mailto:shaikhfahadd7@gmail.com?subject=MyOrbit%20Feedback"
            className="hover:underline"
          >
            Send Feedback
          </a>
        </div>
      </footer>

      {toast && (
        <div className="fixed bottom-24 md:bottom-6 right-4 z-50 px-4 py-2.5 rounded-full bg-[#141413] text-white text-xs font-bold shadow-xl border border-white/15 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
