import React, { Component, Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom';
import { motion, MotionConfig, useReducedMotion } from 'framer-motion';
import { AppProvider, useApp } from './context/AppContext';
import Layout from './components/Layout';
import QuickAddModal from './components/QuickAddModal';
import ReminderEngine from './components/ReminderEngine';

import Auth from './pages/Auth';
import Dashboard from './pages/Dashboard';
import Finance from './pages/Finance';
import Calendar from './pages/Calendar';
import Goals from './pages/Goals';
import FocusTimer from './pages/FocusTimer';
import Notes from './pages/Notes';
import Settings from './pages/Settings';

const About = lazy(() => import('./pages/About'));

class RouteErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-8 text-center space-y-3">
          <p className="text-base font-extrabold">Something went wrong loading this page.</p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false })}
            className="px-5 py-2 rounded-full bg-[#FF7A2F] text-white text-xs font-bold"
          >
            Try Again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function PageLoader() {
  return (
    <div className="min-h-[45vh] flex items-center justify-center">
      <div className="w-7 h-7 rounded-full border-[3px] border-[#FF7A2F] border-t-transparent animate-spin" />
    </div>
  );
}

/**
 * Persistent authenticated shell: keeps Layout mounted across route changes
 * so navigation never freezes or drops layoutId pills.
 */
function ProtectedShell() {
  const { authUser, authLoading } = useApp();
  const location = useLocation();
  const prefersReduced = useReducedMotion();

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F6F8FC]">
        <div className="w-8 h-8 rounded-full border-4 border-[#FF7A2F] border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!authUser) {
    return <Navigate to="/auth" replace />;
  }

  return (
    <Layout>
      <RouteErrorBoundary>
        <Suspense fallback={<PageLoader />}>
          <motion.div
            key={location.pathname}
            initial={prefersReduced ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
          >
            <Outlet />
          </motion.div>
        </Suspense>
      </RouteErrorBoundary>
      <QuickAddModal />
      <ReminderEngine />
    </Layout>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AppProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/auth" element={<Auth />} />
            <Route element={<ProtectedShell />}>
              <Route path="/" element={<Dashboard />} />
              <Route path="/finance" element={<Finance />} />
              <Route path="/calendar" element={<Calendar />} />
              <Route path="/goals" element={<Goals />} />
              <Route path="/focus" element={<FocusTimer />} />
              <Route path="/notes" element={<Notes />} />
              <Route path="/about" element={<About />} />
              <Route path="/settings" element={<Settings />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AppProvider>
    </MotionConfig>
  );
}
