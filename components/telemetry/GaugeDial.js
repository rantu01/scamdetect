'use client';

import { useEffect } from 'react';
import { motion, useSpring, useTransform } from 'framer-motion';

const R = 48;
const CIRCUMFERENCE = 2 * Math.PI * R;

const tones = {
  low: {
    stroke: '#22d3ee',
    glow: 'rgba(34, 211, 238, 0.55)',
    ring: 'rgba(34, 211, 238, 0.25)',
  },
  mid: {
    stroke: '#f59e0b',
    glow: 'rgba(245, 158, 11, 0.55)',
    ring: 'rgba(245, 158, 11, 0.25)',
  },
  critical: {
    stroke: '#ef4444',
    glow: 'rgba(239, 68, 68, 0.6)',
    ring: 'rgba(239, 68, 68, 0.28)',
  },
};

export function GaugeDial({ label, value, max = 1, tone = 'low', active = false, onClick }) {
  const spring = useSpring(0, { stiffness: 150, damping: 24 });
  const display = useTransform(spring, (current) => Math.round(current));

  useEffect(() => {
    const target = Math.max(0, Math.round(value));
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      spring.jump(target);
    } else {
      spring.set(target);
    }
  }, [value, spring]);

  const palette = tones[tone] || tones.low;
  const ratio = max > 0 ? Math.min(1, Math.max(value > 0 ? 0.14 : 0.04, value / max)) : 0.04;
  const angle = -90 + ratio * 360;
  const dotX = 64 + R * Math.cos((angle * Math.PI) / 180);
  const dotY = 64 + R * Math.sin((angle * Math.PI) / 180);

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={`${label}: ${value} events. Click to filter.`}
      className={`group relative flex h-28 w-28 flex-col items-center justify-center rounded-full border backdrop-blur-xl transition-all duration-300 sm:h-36 sm:w-36 ${
        active
          ? 'scale-[1.04] border-white/40 bg-[#081628]/90 shadow-[0_0_32px_rgba(34,211,238,0.22)]'
          : 'border-white/15 bg-[#06111f]/75 hover:border-white/30 hover:bg-[#081628]/85'
      }`}
    >
      <svg viewBox="0 0 128 128" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <defs>
          <filter id={`glow-${tone}`} x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="2.8" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Fine outer dotted tick ring matching video */}
        <circle
          cx="64"
          cy="64"
          r="59"
          fill="none"
          stroke="rgba(148, 163, 184, 0.25)"
          strokeWidth="2"
          strokeDasharray="1.5 4.2"
        />
        <circle
          cx="64"
          cy="64"
          r="55"
          fill="none"
          stroke="rgba(148, 163, 184, 0.12)"
          strokeWidth="1"
        />

        {/* Track */}
        <circle
          cx="64"
          cy="64"
          r={R}
          fill="none"
          stroke="rgba(148, 163, 184, 0.16)"
          strokeWidth="5"
        />

        {/* Active glowing progress arc */}
        <circle
          cx="64"
          cy="64"
          r={R}
          fill="none"
          stroke={palette.stroke}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - ratio)}
          transform="rotate(-90 64 64)"
          filter={`url(#glow-${tone})`}
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />

        {/* Glowing tip indicator orb */}
        <circle
          cx={dotX}
          cy={dotY}
          r="3.2"
          fill="#ffffff"
          stroke={palette.stroke}
          strokeWidth="2"
          filter={`url(#glow-${tone})`}
        />
      </svg>

      <div className="relative z-10 flex flex-col items-center justify-center text-center">
        <motion.span className="tnum text-2xl font-semibold leading-none tracking-tight text-white sm:text-3xl">
          {display}
        </motion.span>
        <span className="mt-1.5 text-[10px] font-medium tracking-wider text-slate-300 sm:text-xs">{label}</span>
      </div>
    </button>
  );
}
