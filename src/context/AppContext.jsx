import React, { createContext, useContext, useEffect, useState, useMemo } from 'react';
import { subscribeToAuth } from '../services/authService';
import { subscribeUserData, updateUserProfile } from '../services/dataService';
import { isFirebaseConfigured } from '../services/firebase';

const AppContext = createContext(null);
const THEME_STORAGE_KEY = 'myorbit_theme_v1';

export const APP_THEMES = [
  { id: 'light', label: 'Light', desc: 'Crisp airy glass & editorial' },
  { id: 'dark', label: 'Dark', desc: 'Midnight obsidian charcoal' },
  { id: 'orbit', label: 'Cosmic Orbit', desc: 'Deep twilight indigo & aurora' },
];

export function AppProvider({ children }) {
  const [authUser, setAuthUser] = useState(undefined); // undefined = loading, null = signed out
  const [userData, setUserData] = useState(null);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickAddAnchorRect, setQuickAddAnchorRect] = useState(null);
  const [appTheme, setAppThemeState] = useState(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return ['light', 'dark', 'orbit'].includes(saved) ? saved : 'light';
  });
  const [bannerDismissed, setBannerDismissed] = useState(() => {
    return localStorage.getItem('lifeos_demo_banner_dismissed') === 'true';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-app-theme', appTheme);
    document.documentElement.classList.toggle('dark', appTheme !== 'light');
    localStorage.setItem(THEME_STORAGE_KEY, appTheme);
  }, [appTheme]);

  useEffect(() => {
    const unsubAuth = subscribeToAuth((user) => {
      setAuthUser(user);
    });
    return () => unsubAuth();
  }, []);

  useEffect(() => {
    setUserData(null);
    setQuickAddOpen(false);
    if (!authUser?.uid) {
      return;
    }
    const unsubData = subscribeUserData(authUser.uid, authUser, (data) => {
      setUserData(data);
    });
    return () => unsubData();
  }, [authUser?.uid]);

  const setAppTheme = (nextTheme) => {
    if (!['light', 'dark', 'orbit'].includes(nextTheme)) return;
    setAppThemeState(nextTheme);
    if (authUser?.uid) {
      updateUserProfile(authUser.uid, { theme: nextTheme }).catch(() => {});
    }
  };

  const cycleTheme = () => {
    const order = ['light', 'dark', 'orbit'];
    const next = order[(order.indexOf(appTheme) + 1) % order.length];
    setAppTheme(next);
  };

  const dismissDemoBanner = () => {
    setBannerDismissed(true);
    localStorage.setItem('lifeos_demo_banner_dismissed', 'true');
  };

  const openQuickAdd = (e) => {
    if (e?.currentTarget) {
      const rect = e.currentTarget.getBoundingClientRect();
      setQuickAddAnchorRect({
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,
      });
    } else {
      setQuickAddAnchorRect(null);
    }
    setQuickAddOpen(true);
  };

  const closeQuickAdd = () => setQuickAddOpen(false);

  const value = useMemo(
    () => ({
      authUser,
      authLoading: authUser === undefined,
      userData,
      isFirebaseConfigured,
      isDemoMode: !isFirebaseConfigured,
      bannerDismissed,
      dismissDemoBanner,
      quickAddOpen,
      quickAddAnchorRect,
      openQuickAdd,
      closeQuickAdd,
      appTheme,
      setAppTheme,
      cycleTheme,
    }),
    [authUser, userData, bannerDismissed, quickAddOpen, quickAddAnchorRect, appTheme]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
