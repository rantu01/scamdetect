'use client';

import { useEffect } from 'react';
import { motion, useSpring, useTransform } from 'framer-motion';

const R = 46;
const CIRCUMFERENCE = 2 * Math.PI * R;

const tones = {
  low: 'var(--cyan)',
  mid: 'var(--amber)',
  critical: 'var(--red)',
};

export function GaugeDial({ label, value, max = 1, tone = 'low', active = false, onClick }) {
  const spring = useSpring(0, { stiffness: 170, damping: 26 });
  const display = useTransform(spring, (current) => Math.round(current));

  useEffect(() => {
    const target = Math.max(0, Math.round(value));
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      spring.jump(target);
    } else {
      spring.set(target);
    }
  }, [value, spring]);

  const ratio = max > 0 ? Math.min(1, value / max) : 0;
  const angle = -90 + ratio * 360;
  const dotX = 60 + R * Math.cos((angle * Math.PI) / 180);
  const dotY = 60 + R * Math.sin((angle * Math.PI) / 180);

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={`${label}: ${value} events. Click to filter.`}
      className={`group flex flex-col items-center rounded-2xl border p-3 transition-colors ${
        active ? 'border-line-strong bg-panel-hover' : 'border-line bg-panel hover:bg-panel-hover'
      }`}
    >
      <span className="relative block">
        <svg viewBox="0 0 120 120" className="h-24 w-24" aria-hidden="true">
          <circle cx="60" cy="60" r="55" fill="none" stroke="var(--line)" strokeWidth="1" strokeDasharray="2 5" />
          <circle cx="60" cy="60" r={R} fill="none" stroke="var(--line)" strokeWidth="6" />
          <circle
            cx="60"
            cy="60"
            r={R}
            fill="none"
            stroke={tones[tone] || tones.low}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={CIRCUMFERENCE * (1 - ratio)}
            transform="rotate(-90 60 60)"
            className="transition-[stroke-dashoffset] duration-500"
          />
          {ratio > 0 && <circle cx={dotX} cy={dotY} r="3" fill={tones[tone] || tones.low} />}
        </svg>
        <motion.span className="tnum absolute inset-0 grid place-items-center text-2xl font-semibold">{display}</motion.span>
      </span>
      <span className="mt-2 text-xs font-medium uppercase tracking-wider text-inksoft">{label}</span>
    </button>
  );
}
