import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

/**
 * Tap Pill Glide: shared layoutId spring indicator for tabs and filters.
 * Uses explicit high-contrast theme variables so active labels never clash with active pill backgrounds.
 */
export default function SlidingPillTabs({
  items = [],
  value,
  onChange,
  layoutId = 'sliding-pill',
  variant = 'glass', // 'glass' | 'neu' | 'dark' | 'minimal'
  className = '',
  pillClassName = '',
  itemClassName = '',
}) {
  const prefersReduced = useReducedMotion();

  const containerStyles = {
    glass: 'bg-white/60 dark:bg-[#121722] border border-white/75 dark:border-white/10 p-1 rounded-full shadow-sm',
    neu: 'neu-inset p-1.5 rounded-2xl',
    dark: 'bg-[#111318] border border-white/10 p-1 rounded-full',
    minimal: 'bg-[#E7E7DC] dark:bg-[#161B24] border border-[#DEDED3] dark:border-white/10 p-1 rounded-full',
  };

  const activePillStyles = {
    glass: 'bg-[#FF7A2F] shadow-md shadow-orange-500/20',
    neu: 'bg-[var(--pill-active-bg)] shadow-[var(--pill-active-shadow)]',
    dark: 'bg-white shadow-md',
    minimal: 'bg-[var(--pill-active-bg)] shadow-[var(--pill-active-shadow)]',
  };

  const activeTextStyles = {
    glass: '!text-white',
    neu: '!text-[var(--pill-active-text)]',
    dark: '!text-[#0F1115]',
    minimal: '!text-[var(--pill-active-text)]',
  };

  const inactiveTextStyles = {
    glass: 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white',
    neu: 'text-[var(--pill-inactive-text)] hover:opacity-100',
    dark: 'text-slate-300 hover:text-white',
    minimal: 'text-stone-600 dark:text-slate-300 hover:text-stone-900 dark:hover:text-white',
  };

  return (
    <div
      role="tablist"
      className={`inline-flex items-center gap-1 max-w-full overflow-x-auto no-scrollbar ${
        containerStyles[variant] || containerStyles.glass
      } ${className}`}
    >
      {items.map((item) => {
        const isActive = item.value === value;
        const Icon = item.icon;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            data-pill-active={isActive ? 'true' : 'false'}
            onClick={() => onChange(item.value)}
            className={`relative z-10 flex items-center justify-center gap-1.5 px-3.5 py-1.5 text-xs sm:text-sm font-bold whitespace-nowrap transition-colors select-none ${
              variant === 'neu' ? 'rounded-xl' : 'rounded-full'
            } ${isActive ? activeTextStyles[variant] : inactiveTextStyles[variant]} ${itemClassName}`}
          >
            {isActive && (
              <motion.span
                layoutId={layoutId}
                transition={
                  prefersReduced
                    ? { duration: 0.1 }
                    : { type: 'spring', stiffness: 460, damping: 34 }
                }
                className={`absolute inset-0 -z-10 ${
                  variant === 'neu' ? 'rounded-xl' : 'rounded-full'
                } ${activePillStyles[variant]} ${pillClassName}`}
              />
            )}
            {Icon && <Icon className="w-3.5 h-3.5 shrink-0" />}
            <span>{item.label}</span>
            {item.badge !== undefined && (
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                  isActive ? 'bg-black/10 text-current' : 'bg-black/5 dark:bg-white/10 text-current'
                }`}
              >
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
