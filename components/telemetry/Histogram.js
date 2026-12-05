'use client';

import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Layers3, RotateCcw } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';

const SLOT_COUNT = 96;

function lowerBarColor(score, isReal) {
  if (!isReal) {
    if (score < 32) return 'rgba(56, 189, 248, 0.28)';
    if (score < 62) return 'rgba(245, 158, 11, 0.26)';
    return 'rgba(239, 68, 68, 0.28)';
  }
  if (score >= 80) return '#ef4444';
  if (score >= 60) return '#f97316';
  if (score >= 30) return '#f59e0b';
  return '#22d3ee';
}

export function Histogram({ events = [], mode = 'all', onModeChange, onSelect, selectedId }) {
  const { t } = useApp();
  const [hovered, setHovered] = useState(null);

  const slots = useMemo(() => {
    let list = [...events];
    if (mode === 'sorted') {
      list.sort((a, b) => a.riskScore - b.riskScore);
    } else if (mode === 'grouped') {
      const groups = new Map();
      for (const event of list) {
        const current = groups.get(event.category);
        if (!current || event.riskScore > current.riskScore) {
          groups.set(event.category, event);
        }
      }
      list = [...groups.values()];
    }

    const real = list.slice(0, SLOT_COUNT);
    // Build full 96-slot symmetric command-center waveform; real DB events occupy
    // prominent slots while remaining slots form a subtle ambient baseline grid.
    const out = [];
    for (let i = 0; i < SLOT_COUNT; i += 1) {
      if (i < real.length) {
        const ev = real[i];
        const norm = Math.max(12, Math.min(100, Number(ev.riskScore || 18)));
        out.push({
          key: ev.id,
          isReal: true,
          event: ev,
          upperH: Math.round(12 + (norm / 100) * 34),
          lowerH: Math.round(10 + (norm / 100) * 34),
          score: norm,
        });
      } else {
        // Deterministic subtle wave pattern for ambient telemetry grid
        const wave = Math.abs(Math.sin(i * 0.43) * 0.55 + Math.cos(i * 0.19) * 0.45);
        const pseudoScore = mode === 'sorted' ? Math.round((i / SLOT_COUNT) * 95) : Math.round(wave * 85);
        out.push({
          key: `ambient-${i}`,
          isReal: false,
          event: null,
          upperH: Math.round(5 + wave * 18),
          lowerH: Math.round(4 + wave * 15),
          score: pseudoScore,
        });
      }
    }
    return out;
  }, [events, mode]);

  const activeInfo = hovered?.event || events.find((e) => e.id === selectedId) || null;

  return (
    <section
      className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#060f1c]/75 px-4 py-3.5 backdrop-blur-md sm:px-5"
      aria-labelledby="histogram-heading"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h2 id="histogram-heading" className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-200">
            Scam Detection Events
          </h2>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/25 bg-cyan-400/10 px-2 py-0.5 text-[10px] font-medium text-cyan-300">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-cyan-400" aria-hidden="true" />
            <span className="tnum">{events.length} live</span>
          </span>
          {activeInfo && (
            <span className="hidden text-[11px] text-slate-300 lg:inline">
              {activeInfo.label || activeInfo.category} · <span className="tnum font-semibold text-cyan-300">{activeInfo.riskScore}/100</span>
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px]" role="group" aria-label="Histogram filters">
          <button
            type="button"
            aria-pressed={mode === 'all'}
            onClick={() => onModeChange('all')}
            className={`inline-flex items-center gap-1.5 transition-colors ${
              mode === 'all' ? 'font-semibold text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${mode === 'all' ? 'bg-cyan-400 shadow-[0_0_6px_#22d3ee]' : 'bg-slate-500'}`} />
            Events
          </button>

          <button
            type="button"
            aria-pressed={mode === 'sorted'}
            onClick={() => onModeChange('sorted')}
            className={`inline-flex items-center gap-1.5 transition-colors ${
              mode === 'sorted' ? 'font-semibold text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <span className="inline-flex items-center gap-0.5" aria-hidden="true">
              <span className="h-1 w-1 rounded-full bg-slate-200" />
              <span className="h-1 w-1 rounded-full bg-cyan-400" />
              <span className="h-1 w-1 rounded-full bg-amber-400" />
              <span className="h-1 w-1 rounded-full bg-red-500" />
            </span>
            {t('telemetry.sort')}
          </button>

          <button
            type="button"
            aria-pressed={mode === 'grouped'}
            onClick={() => onModeChange('grouped')}
            className={`inline-flex items-center gap-1.5 transition-colors ${
              mode === 'grouped' ? 'font-semibold text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layers3 aria-hidden="true" className="h-3 w-3" />
            {t('telemetry.group')}
          </button>

          <button
            type="button"
            onClick={() => onModeChange('all')}
            className="inline-flex items-center gap-1 text-slate-400 transition-colors hover:text-white"
          >
            <RotateCcw aria-hidden="true" className="h-3 w-3" />
            {t('telemetry.reset')}
          </button>
        </div>
      </div>

      {/* Dual-mirrored waveform timeline */}
      <div className="relative mt-2 h-[78px] select-none overflow-hidden">
        {/* Subtle horizontal sweep highlight */}
        <div
          className="telemetry-scan-beam pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-transparent via-cyan-400/12 to-transparent"
          aria-hidden="true"
        />
        {/* Center baseline */}
        <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-white/10" aria-hidden="true" />

        <div className="relative flex h-full items-center gap-[2px]">
          {slots.map((slot, index) => {
            const isSelected = slot.event && selectedId === slot.event.id;
            const color = lowerBarColor(slot.score, slot.isReal);
            return (
              <button
                key={slot.key}
                type="button"
                disabled={!slot.isReal}
                onMouseEnter={() => slot.isReal && setHovered(slot)}
                onMouseLeave={() => setHovered(null)}
                onClick={() => slot.event && onSelect?.(slot.event)}
                aria-label={
                  slot.event
                    ? `${slot.event.label || slot.event.category}: ${slot.event.riskScore} / 100`
                    : 'Baseline telemetry slot'
                }
                className={`group relative flex h-full min-w-[2px] flex-1 flex-col items-center justify-center ${
                  slot.isReal ? 'cursor-pointer' : 'cursor-default'
                }`}
              >
                {/* Upper half: crisp silver-white bar growing upward */}
                <span className="flex h-1/2 w-full items-end justify-center pb-[1px]">
                  <motion.span
                    initial={{ height: 0 }}
                    animate={{ height: slot.upperH }}
                    transition={{ duration: 0.45, delay: Math.min(index * 0.004, 0.25) }}
                    className={`w-[2px] rounded-t-[1px] transition-all sm:w-[3px] ${
                      slot.isReal
                        ? isSelected
                          ? 'bg-white shadow-[0_0_8px_#ffffff]'
                          : 'bg-slate-200/85 group-hover:bg-white'
                        : 'bg-slate-500/25'
                    }`}
                  />
                </span>

                {/* Lower half: mirrored color-graded glow bar growing downward */}
                <span className="flex h-1/2 w-full items-start justify-center pt-[1px]">
                  <motion.span
                    initial={{ height: 0 }}
                    animate={{ height: slot.lowerH }}
                    transition={{ duration: 0.45, delay: Math.min(index * 0.004, 0.25) }}
                    className="w-[2px] rounded-b-[1px] transition-all sm:w-[3px]"
                    style={{
                      backgroundColor: color,
                      boxShadow: slot.isReal ? `0 0 8px ${color}80` : 'none',
                    }}
                  />
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
