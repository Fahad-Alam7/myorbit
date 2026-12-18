import React, { useState, useEffect, useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Check, Loader2 } from 'lucide-react';

/**
 * Button-to-Progress: morphs smoothly through idle -> loading -> success checkmark, then resets.
 * Avoids AnimatePresence mode="wait" so rapid clicks or unmounts never stall transitions.
 */
export default function ProgressMorphButton({
  onClick,
  children,
  loadingText = 'Saving...',
  successText = 'Saved!',
  className = '',
  disabled = false,
  type = 'button',
  resetDelay = 1200,
  forceState = null,
}) {
  const [internalState, setInternalState] = useState('idle'); // 'idle' | 'loading' | 'success'
  const timerRef = useRef(null);
  const mountedRef = useRef(true);
  const prefersReduced = useReducedMotion();

  const status = forceState || internalState;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleClick = async (e) => {
    if (disabled || status === 'loading') return;
    if (!onClick) return;
    try {
      setInternalState('loading');
      const result = onClick(e);
      if (result && typeof result.then === 'function') {
        const res = await result;
        if (res === false) {
          if (mountedRef.current) setInternalState('idle');
          return;
        }
      }
      if (!mountedRef.current) return;
      setInternalState('success');
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        if (mountedRef.current) setInternalState('idle');
      }, resetDelay);
    } catch {
      if (mountedRef.current) setInternalState('idle');
    }
  };

  return (
    <motion.button
      type={type}
      disabled={disabled || status === 'loading'}
      onClick={handleClick}
      whileTap={prefersReduced || disabled ? undefined : { scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 450, damping: 28 }}
      className={`relative overflow-hidden inline-flex items-center justify-center gap-2 transition-colors ${className}`}
    >
      {status === 'loading' && (
        <motion.span
          initial={{ x: '-100%' }}
          animate={{ x: '100%' }}
          transition={{ repeat: Infinity, duration: 0.9, ease: 'linear' }}
          className="absolute inset-0 bg-gradient-to-r from-transparent via-white/25 to-transparent pointer-events-none"
        />
      )}

      {status === 'idle' && (
        <span className="inline-flex items-center justify-center gap-2">{children}</span>
      )}

      {status === 'loading' && (
        <span className="inline-flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>{loadingText}</span>
        </span>
      )}

      {status === 'success' && (
        <span className="inline-flex items-center justify-center gap-1.5">
          <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-500 text-white">
            <Check className="w-3.5 h-3.5 stroke-[3]" />
          </span>
          <span>{successText}</span>
        </span>
      )}
    </motion.button>
  );
}
