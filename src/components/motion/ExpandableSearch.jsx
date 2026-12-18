import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Search, X } from 'lucide-react';

/**
 * Search Expand: compact circular icon button that smoothly expands into a pill input.
 */
export default function ExpandableSearch({
  value,
  onChange,
  placeholder = 'Search...',
  variant = 'glass', // 'glass' | 'neu' | 'dark' | 'minimal'
  className = '',
}) {
  const [expanded, setExpanded] = useState(Boolean(value));
  const inputRef = useRef(null);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (expanded) {
      const id = setTimeout(() => inputRef.current?.focus(), 60);
      return () => clearTimeout(id);
    }
  }, [expanded]);

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      if (value) {
        onChange('');
      } else {
        setExpanded(false);
      }
    }
  };

  const themeClasses = {
    glass: 'bg-white/75 backdrop-blur-lg border border-white/80 text-slate-800 placeholder:text-slate-400 shadow-sm',
    neu: 'neu-inset text-slate-800 placeholder:text-slate-400',
    dark: 'bg-[#181B22] border border-white/10 text-white placeholder:text-slate-500',
    minimal: 'bg-white/80 border border-[#DEDED3] text-stone-900 placeholder:text-stone-400',
  };

  const buttonClasses = {
    glass: 'bg-white/75 hover:bg-white border border-white/80 text-slate-700 shadow-sm',
    neu: 'neu-card-sm text-slate-600 hover:text-slate-900',
    dark: 'bg-[#181B22] hover:bg-[#222630] border border-white/10 text-slate-300',
    minimal: 'bg-white/80 hover:bg-white border border-[#DEDED3] text-stone-700',
  };

  return (
    <div className={`relative flex items-center ${className}`}>
      <AnimatePresence mode="wait" initial={false}>
        {!expanded ? (
          <motion.button
            key="search-trigger"
            type="button"
            aria-label="Open search"
            onClick={() => setExpanded(true)}
            initial={prefersReduced ? false : { scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={prefersReduced ? undefined : { scale: 0.85, opacity: 0 }}
            whileTap={{ scale: 0.92 }}
            transition={{ type: 'spring', stiffness: 450, damping: 28 }}
            className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${buttonClasses[variant]}`}
          >
            <Search className="w-4 h-4" />
          </motion.button>
        ) : (
          <motion.div
            key="search-bar"
            initial={prefersReduced ? false : { width: 42, opacity: 0.4 }}
            animate={{ width: 'min(230px, 48vw)', opacity: 1 }}
            exit={prefersReduced ? undefined : { width: 42, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 400, damping: 32 }}
            className={`h-10 rounded-full flex items-center gap-2 px-3 overflow-hidden ${themeClasses[variant]}`}
          >
            <Search className="w-4 h-4 shrink-0 opacity-60" />
            <input
              ref={inputRef}
              type="text"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={placeholder}
              className="w-full bg-transparent text-sm outline-none min-w-0"
            />
            <button
              type="button"
              aria-label="Close search"
              onClick={() => {
                onChange('');
                setExpanded(false);
              }}
              className="p-1 rounded-full hover:bg-black/10 transition-colors shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
