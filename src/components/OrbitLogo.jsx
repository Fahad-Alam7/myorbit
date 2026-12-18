import React from 'react';

/**
 * Minimal orbital ring mark with a glowing warm-orange planet dot (#FF7A2F)
 * over a dark charcoal (#0F1115) rounded square.
 */
export default function OrbitLogo({ className = 'w-9 h-9' }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      aria-hidden="true"
    >
      <rect width="64" height="64" rx="16" fill="#0F1115" />
      <circle
        cx="32"
        cy="32"
        r="17"
        fill="none"
        stroke="#F8FAFC"
        strokeWidth="3.5"
        opacity="0.92"
      />
      <circle cx="32" cy="32" r="4" fill="#FFFFFF" opacity="0.32" />
      <circle cx="44" cy="20" r="7" fill="#FF7A2F" opacity="0.3" />
      <circle cx="44" cy="20" r="4.2" fill="#FF7A2F" />
    </svg>
  );
}
