import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Download,
  FileSpreadsheet,
  LogOut,
  Upload,
  X,
  RotateCcw,
  Sun,
  Moon,
  Orbit,
  Info,
  ArrowUpRight,
  Bell,
} from 'lucide-react';
import {
  getNotificationStatus,
  requestNotificationPermission,
} from '../services/reminderService';
import { useApp, APP_THEMES } from '../context/AppContext';
import { ProgressMorphButton } from '../components/motion';
import OrbitLogo from '../components/OrbitLogo';
import { updateUserProfile, resetDemoData } from '../services/dataService';
import { exportFullBackupJSON, exportTransactionsCSV } from '../services/backupService';
import { logout } from '../services/authService';
import { getInitials } from '../utils/formatters';

function compressImageTo200(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 200;
        let { width, height } = img;
        if (width > height) {
          if (width > maxDim) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          }
        } else if (height > maxDim) {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function Settings() {
  const {
    authUser,
    userData,
    isDemoMode,
    bannerDismissed,
    dismissDemoBanner,
    appTheme,
    setAppTheme,
  } = useApp();
  const navigate = useNavigate();
  const uid = authUser?.uid;

  const profile = userData?.profile || {};
  const [name, setName] = useState(profile.name || authUser?.displayName || '');
  const [currency, setCurrency] = useState(profile.currency || '₹');
  const [weekStart, setWeekStart] = useState(profile.weekStart || 'mon');
  const [density, setDensity] = useState(profile.density || 'comfortable');
  const [avatarPreview, setAvatarPreview] = useState(profile.avatarBase64 || '');
  const [notifStatus, setNotifStatus] = useState(() => getNotificationStatus());

  useEffect(() => {
    if (userData?.profile) {
      setName(userData.profile.name || authUser?.displayName || '');
      setCurrency(userData.profile.currency || '₹');
      setWeekStart(userData.profile.weekStart || 'mon');
      setDensity(userData.profile.density || 'comfortable');
      setAvatarPreview(userData.profile.avatarBase64 || '');
    }
  }, [userData?.profile, authUser?.displayName]);

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !uid) return;
    const base64 = await compressImageTo200(file);
    setAvatarPreview(base64);
    await updateUserProfile(uid, { avatarBase64: base64 });
  };

  const handleSaveProfile = async () => {
    if (!uid) return false;
    await updateUserProfile(uid, {
      name: name.trim() || 'MyOrbit User',
      currency,
      weekStart,
      density,
      ...(avatarPreview ? { avatarBase64: avatarPreview } : {}),
    });
    return true;
  };

  const handleSignOut = async () => {
    await logout();
    navigate('/auth');
  };

  return (
    <div className="space-y-8 text-stone-900 max-w-5xl">
      {/* Header */}
      <div className="border-b border-[#DEDED3] pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-stone-500 mb-1">
            <span className="w-2 h-2 rounded-full border-2 border-[#FF7A2F]" />
            <span>System Preferences</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Settings &amp; Backup</h1>
        </div>

        <Link
          to="/about"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#DEDED3] bg-white/80 hover:border-stone-900 text-xs font-bold transition-colors self-start sm:self-auto"
        >
          <Info className="w-3.5 h-3.5 text-[#FF7A2F]" />
          <span>About MyOrbit</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Subtle Dismissible Demo Mode Banner */}
      {isDemoMode && !bannerDismissed && (
        <div className="border border-[#DEDED3] bg-white/80 rounded-2xl p-4 flex items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#FF7A2F]">
              Local Demo Mode Active
            </p>
            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
              Your data is currently persisted locally in{' '}
              <code className="px-1.5 py-0.5 rounded bg-stone-200/70 text-[11px]">localStorage</code>.
              Logging in with a new email automatically isolates a fresh starter workspace for that account. To enable Firebase Spark cloud sync, copy{' '}
              <code className="px-1.5 py-0.5 rounded bg-stone-200/70 text-[11px]">.env.example</code> to{' '}
              <code className="px-1.5 py-0.5 rounded bg-stone-200/70 text-[11px]">.env</code> and paste your{' '}
              <code className="px-1.5 py-0.5 rounded bg-stone-200/70 text-[11px]">VITE_FIREBASE_*</code> keys.
            </p>
          </div>
          <button
            type="button"
            onClick={dismissDemoBanner}
            aria-label="Dismiss banner"
            className="p-1.5 rounded-full border border-[#DEDED3] hover:bg-stone-100 text-stone-500 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Appearance Theme Picker (Light | Dark | Cosmic Orbit) */}
      <section className="border border-[#DEDED3] rounded-2xl p-6 space-y-4 bg-white/50">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-extrabold tracking-tight">Appearance Theme</h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Choose between Light, Dark, or Cosmic Orbit across your entire workspace
            </p>
          </div>
          <span className="w-2.5 h-2.5 rounded-full bg-[#FF7A2F]" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {APP_THEMES.map((t) => {
            const active = appTheme === t.id;
            const Icon = t.id === 'dark' ? Moon : t.id === 'orbit' ? Orbit : Sun;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setAppTheme(t.id)}
                className={`p-4 rounded-2xl border text-left transition-all flex items-start gap-3 ${
                  active
                    ? 'orbit-pill-active border-transparent'
                    : 'bg-white/80 border-[#DEDED3] hover:border-stone-900'
                }`}
              >
                <span
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    active ? 'bg-[#FF7A2F] text-white' : 'bg-stone-100 text-stone-700'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-extrabold">{t.label}</p>
                  <p className={`text-[11px] mt-0.5 ${active ? 'opacity-80' : 'text-stone-500'}`}>
                    {t.desc}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Profile & Preferences */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        <section className="md:col-span-6 border border-[#DEDED3] rounded-2xl p-6 space-y-5 bg-white/50">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold tracking-tight">Profile</h2>
            <span className="w-2.5 h-2.5 rounded-full bg-[#FF7A2F]" />
          </div>

          <div className="flex items-center gap-4">
            {avatarPreview || profile.avatarBase64 ? (
              <img
                src={avatarPreview || profile.avatarBase64}
                alt={name}
                className="w-16 h-16 rounded-2xl object-cover border border-[#DEDED3]"
              />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-[#141413] text-white font-extrabold text-lg flex items-center justify-center">
                {getInitials(name || profile.name)}
              </div>
            )}

            <label className="cursor-pointer px-4 py-2 rounded-full border border-[#DEDED3] bg-white hover:border-stone-900 text-xs font-bold inline-flex items-center gap-2 transition-colors">
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Photo (200px)</span>
              <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
            </label>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-stone-500 mb-1">Display Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-[#DEDED3] bg-white text-sm font-semibold focus:outline-none focus:border-stone-900"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-500 mb-1">Account Email</label>
              <input
                type="email"
                disabled
                value={profile.email || authUser?.email || ''}
                className="w-full px-4 py-2.5 rounded-xl border border-[#DEDED3] bg-stone-100/70 text-sm text-stone-500"
              />
            </div>
          </div>
        </section>

        <section className="md:col-span-6 border border-[#DEDED3] rounded-2xl p-6 space-y-5 bg-white/50">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold tracking-tight">Preferences</h2>
            <span className="text-xs font-semibold text-stone-400">Regional &amp; Layout</span>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-stone-500 mb-1.5">Currency Symbol</label>
              <div className="grid grid-cols-4 gap-2">
                {['₹', '$', '€', '£'].map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCurrency(c)}
                    className={`py-2 rounded-xl border text-sm font-extrabold transition-colors ${
                      currency === c
                        ? 'orbit-pill-active border-transparent'
                        : 'bg-white border-[#DEDED3] text-stone-700 hover:border-stone-900'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-500 mb-1.5">Week Starts On</label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { v: 'mon', l: 'Monday' },
                  { v: 'sun', l: 'Sunday' },
                ].map((opt) => (
                  <button
                    key={opt.v}
                    type="button"
                    onClick={() => setWeekStart(opt.v)}
                    className={`py-2 rounded-xl border text-xs font-bold transition-colors ${
                      weekStart === opt.v
                        ? 'orbit-pill-active border-transparent'
                        : 'bg-white border-[#DEDED3] text-stone-700 hover:border-stone-900'
                    }`}
                  >
                    {opt.l}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-500 mb-1.5">Card Density</label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { v: 'comfortable', l: 'Comfortable' },
                  { v: 'compact', l: 'Compact' },
                ].map((opt) => (
                  <button
                    key={opt.v}
                    type="button"
                    onClick={() => setDensity(opt.v)}
                    className={`py-2 rounded-xl border text-xs font-bold transition-colors ${
                      density === opt.v
                        ? 'orbit-pill-active border-transparent'
                        : 'bg-white border-[#DEDED3] text-stone-700 hover:border-stone-900'
                    }`}
                  >
                    {opt.l}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#DEDED3]">
              <div>
                <p className="text-xs font-bold text-stone-700">Calendar Alerts</p>
                <p className="text-[11px] text-stone-500">System notifications for event reminders</p>
              </div>
              <button
                type="button"
                onClick={async () => setNotifStatus(await requestNotificationPermission())}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold border inline-flex items-center gap-1.5 shrink-0 ${
                  notifStatus === 'granted'
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700'
                    : notifStatus === 'denied'
                    ? 'bg-rose-500/15 border-rose-500/40 text-rose-700'
                    : 'bg-white border-[#DEDED3] text-stone-800 hover:border-stone-900'
                }`}
              >
                <Bell className="w-3.5 h-3.5" />
                <span>
                  {notifStatus === 'granted'
                    ? 'Enabled'
                    : notifStatus === 'denied'
                    ? 'Blocked'
                    : 'Enable Alerts'}
                </span>
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Save Preferences Bar */}
      <div className="flex justify-end">
        <ProgressMorphButton
          onClick={handleSaveProfile}
          loadingText="Saving..."
          successText="Preferences Saved!"
          className="px-7 py-3 rounded-full orbit-pill-active text-xs sm:text-sm font-bold"
        >
          Save Profile &amp; Preferences
        </ProgressMorphButton>
      </div>

      {/* Data & Backup + About MyOrbit */}
      <section className="border border-[#DEDED3] rounded-2xl p-6 space-y-5 bg-white/50">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold tracking-tight">Data &amp; Backup</h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Download a portable copy of your entire MyOrbit workspace anytime.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <OrbitLogo className="w-7 h-7" />
            <div className="text-xs">
              <p className="font-extrabold">MyOrbit v1.0</p>
              <p className="text-stone-500">Your entire life, in one orbit.</p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <ProgressMorphButton
            onClick={() => exportFullBackupJSON(userData)}
            loadingText="Exporting..."
            successText="JSON Ready!"
            className="px-5 py-2.5 rounded-full orbit-pill-active text-xs font-bold"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Full JSON</span>
          </ProgressMorphButton>

          <ProgressMorphButton
            onClick={() => exportTransactionsCSV(userData)}
            loadingText="Building CSV..."
            successText="CSV Ready!"
            className="px-5 py-2.5 rounded-full border border-[#DEDED3] bg-white hover:border-stone-900 text-stone-900 text-xs font-bold"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Export Transactions CSV</span>
          </ProgressMorphButton>

          {isDemoMode && (
            <ProgressMorphButton
              onClick={() => resetDemoData(uid, authUser)}
              loadingText="Resetting..."
              successText="Restored!"
              className="px-5 py-2.5 rounded-full border border-[#DEDED3] bg-white hover:border-stone-900 text-stone-700 text-xs font-bold"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Workspace</span>
            </ProgressMorphButton>
          )}

          <button
            type="button"
            onClick={handleSignOut}
            className="ml-auto px-5 py-2.5 rounded-full border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out / Switch Account</span>
          </button>
        </div>
      </section>
    </div>
  );
}
