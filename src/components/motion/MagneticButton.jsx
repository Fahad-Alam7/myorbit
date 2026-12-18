import React, { useRef } from 'react';
import { motion, useMotionValue, useSpring, useReducedMotion } from 'framer-motion';

export default function MagneticButton({
  children,
  className = '',
  strength = 0.28,
  onClick,
  type = 'button',
  disabled = false,
  as = 'button',
  ...props
}) {
  const ref = useRef(null);
  const prefersReduced = useReducedMotion();

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);

  const springConfig = { stiffness: 320, damping: 22, mass: 0.5 };
  const x = useSpring(rawX, springConfig);
  const y = useSpring(rawY, springConfig);

  const handlePointerMove = (e) => {
    if (prefersReduced || disabled || e.pointerType === 'touch') return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    rawX.set((e.clientX - centerX) * strength);
    rawY.set((e.clientY - centerY) * strength);
  };

  const handlePointerLeave = () => {
    rawX.set(0);
    rawY.set(0);
  };

  const Component = as === 'div' ? motion.div : motion.button;

  return (
    <Component
      ref={ref}
      {...(as === 'button' ? { type, disabled } : {})}
      onClick={onClick}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={prefersReduced ? undefined : { x, y }}
      whileTap={prefersReduced || disabled ? undefined : { scale: 0.95 }}
      whileHover={prefersReduced || disabled ? undefined : { scale: 1.02 }}
      transition={{ type: 'spring', stiffness: 420, damping: 25 }}
      className={className}
      {...props}
    >
      {children}
    </Component>
  );
}
