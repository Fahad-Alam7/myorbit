import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { Check, Eye, EyeOff, ArrowRight } from 'lucide-react';
import authHeroImg from '../assets/auth-hero.png';
import OrbitLogo from '../components/OrbitLogo';
import {
  loginWithEmail,
  registerWithEmail,
  sendPasswordReset,
} from '../services/authService';
import { useApp } from '../context/AppContext';
import { MagneticButton, ProgressMorphButton, SlidingPillTabs } from '../components/motion';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Auth() {
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();
  const { isDemoMode } = useApp();

  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const isEmailValid = EMAIL_REGEX.test(email.trim());

  const handleSubmit = async (e) => {
    e?.preventDefault?.();
    setError('');
    setInfoMsg('');
    try {
      if (mode === 'login') {
        await loginWithEmail(email.trim(), password);
      } else {
        await registerWithEmail(email.trim(), password, name.trim());
      }
      setTimeout(() => navigate('/'), 380);
    } catch (err) {
      setError(err?.message || 'Authentication failed. Please try again.');
      throw err;
    }
  };

  const handleForgot = async () => {
    setError('');
    setInfoMsg('');
    if (!isEmailValid) {
      setError('Enter a valid email address first to reset your password.');
      return;
    }
    try {
      await sendPasswordReset(email.trim());
      setInfoMsg(
        isDemoMode
          ? 'Local mode: Password reset simulated for ' + email.trim()
          : 'Password reset link sent to ' + email.trim()
      );
    } catch (err) {
      setError(err?.message || 'Could not send reset email.');
    }
  };

  return (
    <div className="min-h-screen w-full relative overflow-hidden flex items-center justify-center p-4 sm:p-8 bg-[#0B0F17]">
      {/* MyOrbit Deep Charcoal + Warm Orbital Sunset Glows */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <div
          className="absolute inset-0 opacity-15 bg-cover bg-center blur-3xl scale-110"
          style={{ backgroundImage: `url(${authHeroImg})` }}
        />
        <div className="absolute -top-32 -left-24 w-96 h-96 rounded-full bg-sky-500/15 blur-[110px]" />
        <div className="absolute -bottom-28 -right-24 w-[30rem] h-[30rem] rounded-full bg-[#FF7A2F]/25 blur-[120px]" />
      </div>

      {/* Split Card */}
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 280, damping: 26 }}
        className="relative z-10 w-full max-w-4xl bg-[#FAF9F5] rounded-[32px] border border-white/15 shadow-[0_30px_90px_rgba(0,0,0,0.55)] overflow-hidden grid grid-cols-1 md:grid-cols-12"
      >
        {/* Left Side: Email/Password Form */}
        <div className="md:col-span-6 p-6 sm:p-8 flex flex-col justify-between bg-[#FAF9F5]">
          <div>
            <div className="flex items-center justify-between gap-2 mb-5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-stone-200/80 text-[#0F1115] text-xs font-extrabold shadow-sm">
                <OrbitLogo className="w-5 h-5" />
                <span>MyOrbit</span>
              </div>
              <SlidingPillTabs
                items={[
                  { value: 'login', label: 'Log in' },
                  { value: 'signup', label: 'Sign up' },
                ]}
                value={mode}
                onChange={(val) => {
                  setMode(val);
                  setError('');
                  setInfoMsg('');
                }}
                layoutId="auth-mode-pill"
                variant="glass"
                className="!bg-stone-200/80 !border-stone-300/70"
                pillClassName="!bg-[#0F1115] !shadow-md"
                itemClassName="aria-[selected=false]:!text-stone-700 aria-[selected=true]:!text-white"
              />
            </div>

            <h1 className="font-script text-4xl sm:text-5xl leading-tight pb-1 bg-gradient-to-r from-[#0F1115] via-[#C2410C] to-[#FF7A2F] bg-clip-text text-transparent">
              Welcome
            </h1>
            <p className="text-xs sm:text-sm text-stone-500 mt-1 mb-5">
              {mode === 'login'
                ? 'Your entire life, in one orbit. Sign in to sync across devices.'
                : 'Create your private, offline-first MyOrbit workspace.'}
            </p>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {mode === 'signup' && (
                <div>
                  <label className="block text-xs font-bold text-stone-600 mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="w-full px-4 py-3 rounded-2xl bg-white border border-stone-200 text-sm text-slate-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#FF7A2F] focus:border-transparent transition-all"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-stone-600 mb-1.5">Email</label>
                <div className="relative">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-4 pr-10 py-3 rounded-2xl bg-white border border-stone-200 text-sm text-slate-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#FF7A2F] focus:border-transparent transition-all"
                  />
                  {isEmailValid && (
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-sm">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </span>
                  )}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-stone-600">Password</label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={handleForgot}
                      className="text-xs font-bold text-[#EA580C] hover:text-[#0F1115] transition-colors"
                    >
                      Forgot?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-4 pr-10 py-3 rounded-2xl bg-white border border-stone-200 text-sm text-slate-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#FF7A2F] focus:border-transparent transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    aria-label={showPass ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                  {error}
                </p>
              )}
              {infoMsg && (
                <p className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                  {infoMsg}
                </p>
              )}

              <div className="pt-2">
                <MagneticButton as="div" className="w-full">
                  <ProgressMorphButton
                    type="submit"
                    onClick={handleSubmit}
                    loadingText={mode === 'login' ? 'Signing in...' : 'Creating account...'}
                    successText="Welcome aboard!"
                    className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#FF7A2F] to-[#EA580C] hover:from-[#F97316] hover:to-[#C2410C] text-white text-sm font-bold shadow-lg shadow-orange-500/30"
                  >
                    <span>{mode === 'login' ? 'Log in' : 'Sign up'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </ProgressMorphButton>
                </MagneticButton>
              </div>
            </form>
          </div>

          <div className="mt-6 pt-4 border-t border-stone-200/80 flex items-center justify-between text-[11px] font-semibold text-stone-500">
            <span>Private &amp; Offline-First</span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#FF7A2F]" />
              MyOrbit v1.0
            </span>
          </div>
        </div>

        {/* Right Side: Painted Coastal Illustration (Boy with Surfboard & Orange Rock Arch) */}
        <div className="md:col-span-6 relative min-h-[240px] sm:min-h-[300px] md:min-h-[500px] bg-[#0F1115] overflow-hidden">
          <img
            src={authHeroImg}
            alt="Boy holding a surfboard under an orange coastal rock arch looking out at the sea"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B0F17]/70 via-transparent to-transparent pointer-events-none" />
          <div className="absolute bottom-5 left-5 right-5 text-white pointer-events-none">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/35 backdrop-blur-md border border-white/15 text-[11px] font-bold tracking-wide mb-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#FF7A2F]" />
              Offline-First PWA
            </span>
            <p className="text-sm sm:text-base font-bold leading-snug drop-shadow">
              MyOrbit — Your entire life, in one orbit.
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
