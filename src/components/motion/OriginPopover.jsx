import React, { useEffect, useMemo } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';

/**
 * Origin-Aware Menu/Popover: animates scale + opacity from the exact clicked trigger rect.
 * Uses a single motion.div direct child inside AnimatePresence so exit never leaves a ghost overlay.
 */
export default function OriginPopover({
  open,
  onClose,
  anchorRect = null, // { left, top, width, height }
  children,
  className = '',
  backdropClassName = 'bg-black/30 backdrop-blur-[2px]',
  width = 360,
}) {
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const position = useMemo(() => {
    if (typeof window === 'undefined') {
      return { top: 80, left: 20, width: 360, originX: '50%', originY: '50%' };
    }
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const safeWidth = Math.min(width, vw - 24);

    if (!anchorRect) {
      return {
        top: Math.max(24, Math.min(vh * 0.14, vh - 460)),
        left: Math.max(12, (vw - safeWidth) / 2),
        width: safeWidth,
        originX: '50%',
        originY: '50%',
      };
    }

    const triggerCenterX = anchorRect.left + anchorRect.width / 2;
    const triggerCenterY = anchorRect.top + anchorRect.height / 2;

    let left = triggerCenterX + 12;
    if (left + safeWidth > vw - 12) {
      left = anchorRect.left - safeWidth - 12;
    }
    if (left < 12) {
      left = Math.max(12, (vw - safeWidth) / 2);
    }

    let top = anchorRect.top - 16;
    const estimatedHeight = 420;
    if (top + estimatedHeight > vh - 16) {
      top = Math.max(16, vh - estimatedHeight - 16);
    }
    if (top < 16) top = 16;

    const originX = `${Math.round(triggerCenterX - left)}px`;
    const originY = `${Math.round(triggerCenterY - top)}px`;

    return { top, left, width: safeWidth, originX, originY };
  }, [anchorRect, width]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="origin-popover-root"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, pointerEvents: 'none' }}
          transition={{ duration: 0.15 }}
          className="fixed inset-0 z-50"
        >
          <div
            onClick={onClose}
            className={`fixed inset-0 ${backdropClassName}`}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.78 }}
            animate={prefersReduced ? { opacity: 1 } : { opacity: 1, scale: 1 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.85 }}
            transition={{ type: 'spring', stiffness: 440, damping: 30 }}
            style={{
              position: 'fixed',
              top: position.top,
              left: position.left,
              width: position.width,
              maxHeight: 'calc(100vh - 32px)',
              transformOrigin: `${position.originX} ${position.originY}`,
            }}
            className={`overflow-y-auto z-50 ${className}`}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
