import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  LayoutGrid,
  Wallet,
  CalendarDays,
  Target,
  Timer,
  FileText,
  Info,
  Settings,
  Plus,
  Sun,
  Moon,
  Orbit,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MagneticButton } from './motion';
import OrbitLogo from './OrbitLogo';
import { getInitials } from '../utils/formatters';

const DESKTOP_NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutGrid },
  { to: '/finance', label: 'Finance', icon: Wallet },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/goals', label: 'Goals', icon: Target },
  { to: '/focus', label: 'FocusFlow', icon: Timer },
  { to: '/notes', label: 'Notes', icon: FileText },
  { to: '/about', label: 'About', icon: Info },
  { to: '/settings', label: 'Settings', icon: Settings },
];

// 5 core icons max for uncrowded mobile bottom pill bar
const MOBILE_NAV = [
  { to: '/', label: 'Home', icon: LayoutGrid },
  { to: '/finance', label: 'Money', icon: Wallet },
  { to: '/calendar', label: 'Plan', icon: CalendarDays },
  { to: '/goals', label: 'Goals', icon: Target },
  { to: '/focus', label: 'Focus', icon: Timer },
];

function getRouteTheme(pathname, appTheme) {
  if (appTheme === 'dark') {
    return {
      mode: 'dark',
      bg: 'bg-[#0B0D12] text-slate-100',
      sidebar: 'bg-[#11141C]/95 border-white/10 text-slate-200',
      mobileHeader: 'bg-[#11141C]/90 border-white/10 text-slate-100',
      mobileBar: 'bg-[#161B24]/95 border-white/10 text-slate-300 shadow-2xl',
      activePill: 'bg-[#FF7A2F] text-white shadow-md shadow-orange-500/25',
      inactiveText: 'text-slate-400 hover:text-white',
      blobs: false,
      orbitBlobs: false,
    };
  }

  if (appTheme === 'orbit') {
    return {
      mode: 'orbit',
      bg: 'bg-[#0B1220] text-slate-100',
      sidebar: 'bg-[#0E182B]/90 backdrop-blur-2xl border-cyan-400/15 text-slate-200',
      mobileHeader: 'bg-[#0E182B]/90 border-cyan-400/15 text-slate-100',
      mobileBar: 'bg-[#111E36]/95 border-cyan-400/20 text-slate-300 shadow-2xl',
      activePill: 'bg-gradient-to-r from-[#FF7A2F] to-[#F97316] text-white shadow-md shadow-orange-500/30',
      inactiveText: 'text-slate-400 hover:text-white',
      blobs: false,
      orbitBlobs: true,
    };
  }

  // Light theme per-section visual identity
  if (pathname.startsWith('/calendar')) {
    return {
      mode: 'dark',
      bg: 'bg-[#0F1115] text-slate-100',
      sidebar: 'bg-[#14171D]/95 border-white/10 text-slate-200',
      mobileHeader: 'bg-[#14171D]/90 border-white/10 text-slate-100',
      mobileBar: 'bg-[#181B22]/95 border-white/10 text-slate-300 shadow-2xl',
      activePill: 'bg-white text-[#0F1115]',
      inactiveText: 'text-slate-400 hover:text-white',
      blobs: false,
      orbitBlobs: false,
    };
  }
  if (pathname.startsWith('/finance')) {
    return {
      mode: 'neu',
      bg: 'bg-[#EBF0F7] text-slate-800',
      sidebar: 'bg-[#EBF0F7] border-white/60 text-slate-700',
      mobileHeader: 'bg-[#EBF0F7]/90 border-white/70 text-slate-800',
      mobileBar: 'bg-[#EBF0F7]/95 border-white/80 text-slate-600 shadow-neu',
      activePill: 'bg-[#3B82F6] text-white shadow-md shadow-blue-500/25',
      inactiveText: 'text-slate-500 hover:text-slate-900',
      blobs: false,
      orbitBlobs: false,
    };
  }
  if (
    pathname.startsWith('/notes') ||
    pathname.startsWith('/settings') ||
    pathname.startsWith('/about')
  ) {
    return {
      mode: 'minimal',
      bg: 'bg-[#F2F2EA] text-stone-900',
      sidebar: 'bg-[#F2F2EA] border-[#D8D8CC] text-stone-800',
      mobileHeader: 'bg-[#F2F2EA]/90 border-[#D8D8CC] text-stone-900',
      mobileBar: 'bg-[#F2F2EA]/95 border-[#D8D8CC] text-stone-600 shadow-lg',
      activePill: 'bg-[#141413] text-white',
      inactiveText: 'text-stone-500 hover:text-stone-900',
      blobs: false,
      orbitBlobs: false,
    };
  }
  return {
    mode: 'glass',
    bg: 'bg-[#F6F8FC] text-slate-900',
    sidebar: 'bg-white/65 backdrop-blur-2xl border-white/70 text-slate-800',
    mobileHeader: 'bg-white/75 backdrop-blur-xl border-white/80 text-slate-900',
    mobileBar: 'bg-white/85 backdrop-blur-2xl border-white/90 text-slate-600 shadow-glass-lg',
    activePill: 'bg-[#FF7A2F] text-white shadow-md shadow-orange-500/25',
    inactiveText: 'text-slate-500 hover:text-slate-900',
    blobs: true,
    orbitBlobs: false,
  };
}

export default function Layout({ children }) {
  const { pathname } = useLocation();
  const { userData, openQuickAdd, isDemoMode, appTheme, cycleTheme } = useApp();
  const prefersReduced = useReducedMotion();
  const theme = getRouteTheme(pathname, appTheme);
  const profile = userData?.profile;
  const isDarkCalendarPill = theme.mode === 'dark' && appTheme === 'light';

  const ThemeIcon = appTheme === 'dark' ? Moon : appTheme === 'orbit' ? Orbit : Sun;
  const themeLabel =
    appTheme === 'dark' ? 'Dark' : appTheme === 'orbit' ? 'Cosmic Orbit' : 'Light';

  return (
    <div className={`min-h-screen relative flex flex-col md:flex-row transition-colors duration-300 ${theme.bg}`}>
      {/* Ambient blurred blobs for Glassmorphism pages */}
      {theme.blobs && (
        <div className="fixed inset-0 pointer-events-none overflow-hidden z-0" aria-hidden="true">
          <div className="absolute -top-28 -left-24 w-72 sm:w-96 h-72 sm:h-96 rounded-full bg-sky-200/50 blur-[90px]" />
          <div className="absolute top-1/4 -right-24 w-80 sm:w-[420px] h-80 sm:h-[420px] rounded-full bg-indigo-200/45 blur-[100px]" />
          <div className="absolute bottom-0 left-1/3 w-72 sm:w-80 h-72 sm:h-80 rounded-full bg-orange-200/35 blur-[95px]" />
        </div>
      )}

      {/* Cosmic Orbit Nebula Blobs */}
      {theme.orbitBlobs && (
        <div className="fixed inset-0 pointer-events-none overflow-hidden z-0" aria-hidden="true">
          <div className="absolute -top-28 -left-24 w-96 h-96 rounded-full bg-cyan-500/15 blur-[110px]" />
          <div className="absolute top-1/3 -right-24 w-[420px] h-[420px] rounded-full bg-indigo-500/20 blur-[120px]" />
          <div className="absolute bottom-0 left-1/3 w-80 h-80 rounded-full bg-orange-500/15 blur-[100px]" />
        </div>
      )}

      {/* Mobile Top Utility Bar (< md) */}
      <header
        className={`md:hidden sticky top-0 z-30 border-b backdrop-blur-xl px-3 py-2.5 flex items-center justify-between transition-colors duration-300 ${theme.mobileHeader}`}
      >
        <NavLink to="/" className="flex items-center gap-2 min-w-0">
          <OrbitLogo className="w-8 h-8 shrink-0" />
          <div className="min-w-0">
            <p className="text-sm font-extrabold tracking-tight leading-none truncate">MyOrbit</p>
            <p className="text-[10px] opacity-60 mt-0.5 truncate">
              {isDemoMode ? 'Local Demo' : 'Cloud Sync'}
            </p>
          </div>
        </NavLink>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={openQuickAdd}
            aria-label="Quick Add"
            className={`h-8 px-2.5 rounded-full text-xs font-bold inline-flex items-center gap-1 transition-colors ${
              isDarkCalendarPill
                ? 'bg-white text-[#0F1115]'
                : theme.mode === 'minimal'
                ? 'bg-[#141413] text-white'
                : 'bg-[#FF7A2F] text-white shadow-sm'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>

          <NavLink
            to="/notes"
            aria-label="Notes"
            className={`w-8 h-8 rounded-full flex items-center justify-center border transition-colors ${
              pathname.startsWith('/notes')
                ? theme.activePill + ' border-transparent'
                : theme.mode === 'dark' || theme.mode === 'orbit'
                ? 'border-white/15 bg-white/5 text-slate-300'
                : 'border-black/10 bg-black/5'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
          </NavLink>

          <button
            type="button"
            onClick={cycleTheme}
            aria-label={`Switch theme (${themeLabel})`}
            title={`Theme: ${themeLabel}`}
            className={`w-8 h-8 rounded-full flex items-center justify-center border transition-colors ${
              theme.mode === 'dark' || theme.mode === 'orbit'
                ? 'border-white/15 bg-white/5 text-slate-300'
                : 'border-black/10 bg-black/5'
            }`}
          >
            <ThemeIcon className="w-3.5 h-3.5" />
          </button>

          <NavLink
            to="/settings"
            aria-label="Settings"
            className={`w-8 h-8 rounded-full flex items-center justify-center border transition-colors ${
              pathname.startsWith('/settings') || pathname.startsWith('/about')
                ? theme.activePill + ' border-transparent'
                : theme.mode === 'dark' || theme.mode === 'orbit'
                ? 'border-white/15 bg-white/5 text-slate-300'
                : 'border-black/10 bg-black/5'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
          </NavLink>
        </div>
      </header>

      {/* Tablet Compact Icon Rail (md) & Desktop Full Sidebar (lg+) */}
      <aside
        className={`hidden md:flex md:flex-col md:w-20 lg:w-64 shrink-0 border-r sticky top-0 h-screen z-20 px-2.5 lg:px-4 py-5 justify-between transition-all duration-300 ${theme.sidebar}`}
      >
        <div className="space-y-5 overflow-y-auto pr-0.5">
          <div className="flex flex-col lg:flex-row items-center justify-between gap-2 lg:px-2">
            <NavLink to="/" className="flex items-center gap-2.5">
              <OrbitLogo className="w-9 h-9 shrink-0 shadow-md rounded-2xl" />
              <div className="hidden lg:block">
                <p className="text-sm font-extrabold tracking-tight leading-none">MyOrbit</p>
                <p className="text-[10px] opacity-60 mt-0.5">
                  {isDemoMode ? 'Local Demo' : 'Cloud Sync'}
                </p>
              </div>
            </NavLink>

            <MagneticButton
              onClick={openQuickAdd}
              aria-label="Quick Add"
              title="Quick Add"
              className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors shrink-0 ${
                isDarkCalendarPill
                  ? 'bg-white text-[#0F1115] hover:bg-slate-200'
                  : theme.mode === 'minimal'
                  ? 'bg-[#141413] text-white hover:bg-stone-800'
                  : 'bg-[#FF7A2F] text-white shadow-md shadow-orange-500/25 hover:bg-orange-600'
              }`}
            >
              <Plus className="w-4 h-4" />
            </MagneticButton>
          </div>

          <nav className="space-y-1">
            {DESKTOP_NAV.map((item) => {
              const Icon = item.icon;
              const isActive = item.to === '/' ? pathname === '/' : pathname.startsWith(item.to);
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  title={item.label}
                  className={`relative flex items-center justify-center lg:justify-start gap-3 px-3 lg:px-3.5 py-2.5 rounded-2xl text-sm font-semibold transition-colors ${
                    isActive ? 'text-white' : theme.inactiveText
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="desktop-nav-pill"
                      transition={
                        prefersReduced
                          ? { duration: 0.08 }
                          : { type: 'spring', stiffness: 460, damping: 35 }
                      }
                      className={`absolute inset-0 rounded-2xl -z-0 ${theme.activePill}`}
                    />
                  )}
                  <Icon
                    className={`w-5 h-5 lg:w-4 lg:h-4 relative z-10 shrink-0 ${
                      isActive && isDarkCalendarPill ? 'text-[#0F1115]' : ''
                    }`}
                  />
                  <span
                    className={`hidden lg:inline relative z-10 ${
                      isActive && isDarkCalendarPill ? 'text-[#0F1115]' : ''
                    }`}
                  >
                    {item.label}
                  </span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Bottom Controls: Theme Cycle + User Chip */}
        <div className="space-y-2 pt-3">
          <button
            type="button"
            onClick={cycleTheme}
            title={`Switch Theme (Current: ${themeLabel})`}
            className={`w-full flex items-center justify-center lg:justify-between gap-2 px-3 py-2 rounded-2xl border text-xs font-bold transition-colors ${
              theme.mode === 'dark' || theme.mode === 'orbit'
                ? 'bg-white/5 border-white/10 hover:bg-white/10 text-slate-200'
                : 'bg-white/60 border-black/10 hover:bg-white text-slate-700'
            }`}
          >
            <span className="flex items-center gap-2">
              <ThemeIcon className="w-4 h-4 text-[#FF7A2F]" />
              <span className="hidden lg:inline">Theme: {themeLabel}</span>
            </span>
          </button>

          <NavLink
            to="/settings"
            title={profile?.name || 'Settings'}
            className={`flex items-center justify-center lg:justify-start gap-3 p-2 lg:p-2.5 rounded-2xl border transition-colors ${
              theme.mode === 'dark' || theme.mode === 'orbit'
                ? 'bg-white/5 border-white/10 hover:bg-white/10'
                : theme.mode === 'minimal'
                ? 'bg-white/70 border-[#D8D8CC] hover:bg-white'
                : 'bg-white/60 border-white/80 hover:bg-white/90'
            }`}
          >
            {profile?.avatarBase64 ? (
              <img
                src={profile.avatarBase64}
                alt={profile.name}
                className="w-9 h-9 rounded-full object-cover shrink-0"
              />
            ) : (
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-orange-400 to-rose-500 text-white text-xs font-bold flex items-center justify-center shrink-0">
                {getInitials(profile?.name)}
              </div>
            )}
            <div className="hidden lg:block min-w-0 flex-1">
              <p className="text-xs font-bold truncate">{profile?.name || 'Explorer'}</p>
              <p className="text-[11px] opacity-60 truncate">{profile?.email || 'MyOrbit'}</p>
            </div>
          </NavLink>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 relative z-10 pb-24 md:pb-10 overflow-x-clip">
        <div className="max-w-7xl mx-auto px-3 sm:px-5 lg:px-8 py-4 sm:py-6">
          {children}
        </div>
      </main>

      {/* Mobile Floating Frosted Pill Bottom Navigation Bar (5 core icons) */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-30 px-3 pb-2.5 safe-bottom pointer-events-none">
        <nav
          className={`pointer-events-auto mx-auto max-w-md rounded-full border px-2 py-1.5 flex items-center justify-between ${theme.mobileBar}`}
        >
          {MOBILE_NAV.map((item) => {
            const Icon = item.icon;
            const isActive = item.to === '/' ? pathname === '/' : pathname.startsWith(item.to);
            return (
              <NavLink
                key={item.to}
                to={item.to}
                aria-label={item.label}
                className="relative flex flex-col items-center justify-center py-1.5 px-2 rounded-full flex-1 min-w-0"
              >
                {isActive && (
                  <motion.span
                    layoutId="mobile-bottom-pill"
                    transition={
                      prefersReduced
                        ? { duration: 0.08 }
                        : { type: 'spring', stiffness: 460, damping: 34 }
                    }
                    className={`absolute inset-0.5 rounded-full ${theme.activePill}`}
                  />
                )}
                <Icon
                  className={`w-4 h-4 relative z-10 transition-colors ${
                    isActive
                      ? isDarkCalendarPill
                        ? 'text-[#0F1115]'
                        : 'text-white'
                      : ''
                  }`}
                />
                <span
                  className={`text-[10px] font-semibold mt-0.5 relative z-10 truncate max-w-full ${
                    isActive
                      ? isDarkCalendarPill
                        ? 'text-[#0F1115]'
                        : 'text-white'
                      : ''
                  }`}
                >
                  {item.label}
                </span>
              </NavLink>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
