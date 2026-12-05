'use client';

import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { ArrowDownWideNarrow, Layers3, RotateCcw } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';

const toneFor = (level) => {
  if (level === 'critical' || level === 'high') return 'var(--red)';
  if (level === 'medium' || level === 'mid') return 'var(--amber)';
  return 'var(--cyan)';
};

export function Histogram({ events = [], mode = 'all', onModeChange, onSelect, selectedId }) {
  const { t } = useApp();

  const bars = useMemo(() => {
    let list = [...events];
    if (mode === 'sorted') list.sort((a, b) => a.riskScore - b.riskScore);
    if (mode === 'grouped') {
      const groups = new Map();
      for (const event of list) {
        const current = groups.get(event.category);
        if (!current || event.riskScore > current.riskScore) {
          groups.set(event.category, event);
        }
      }
      list = [...groups.values()];
    }
    return list.slice(0, 48);
  }, [events, mode]);

  const controls = [
    { id: 'all', label: t('telemetry.all'), Icon: null },
    { id: 'sorted', label: t('telemetry.sort'), Icon: ArrowDownWideNarrow },
    { id: 'grouped', label: t('telemetry.group'), Icon: Layers3 },
  ];

  return (
    <section className="panel p-4 sm:p-5" aria-labelledby="histogram-heading">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="histogram-heading" className="text-sm font-semibold">Event histogram</h2>
          <p className="faint mt-0.5 text-xs">{t('telemetry.subtitle')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Histogram filters">
          {controls.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              aria-pressed={mode === id}
              onClick={() => onModeChange(id)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                mode === id
                  ? 'border-low/40 bg-low/10 text-low'
                  : 'border-line text-inksoft hover:border-line-strong hover:text-ink'
              }`}
            >
              {Icon && <Icon aria-hidden="true" className="h-3.5 w-3.5" />}
              {label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => onModeChange('all')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-1.5 text-xs font-medium text-inksoft hover:text-ink"
          >
            <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
            {t('telemetry.reset')}
          </button>
        </div>
      </div>

      {bars.length === 0 ? (
        <div className="mt-5 flex h-28 items-center justify-center rounded-xl border border-dashed border-line text-center">
          <p className="muted max-w-sm px-4 text-xs leading-relaxed">{t('telemetry.noevents')}</p>
        </div>
      ) : (
        <div className="mt-5">
          <div className="flex h-28 items-end gap-1.5 overflow-x-auto pb-1 sm:gap-2">
            {bars.map((event, index) => {
              const height = Math.max(8, Math.round((event.riskScore / 100) * 96));
              const selected = selectedId === event.id;
              return (
                <button
                  key={event.id}
                  type="button"
                  onClick={() => onSelect?.(event)}
                  aria-label={`${event.label || event.category}: ${event.riskScore} / 100, ${event.riskLevel}`}
                  aria-pressed={selected}
                  title={`${event.label || event.category} — ${event.riskScore}/100`}
                  className="group relative flex h-full min-w-3 flex-1 items-end justify-center gap-0.5"
                >
                  <motion.span
                    initial={{ height: 0 }}
                    animate={{ height }}
                    transition={{ duration: 0.45, delay: index * 0.008 }}
                    className="w-1/2 rounded-t-sm opacity-45"
                    style={{ backgroundColor: 'var(--ink-faint)' }}
                    aria-hidden="true"
                  />
                  <motion.span
                    initial={{ height: 0 }}
                    animate={{ height }}
                    transition={{ duration: 0.45, delay: index * 0.008 }}
                    className={`w-1/2 rounded-t-sm ${selected ? 'ring-1 ring-ink' : ''}`}
                    style={{ backgroundColor: toneFor(event.riskLevel) }}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>
          <div className="mt-2 flex items-center justify-between text-[0.65rem] text-inkfaint">
            <span>0</span>
            <span className="tnum">{bars.length} events shown</span>
            <span>100</span>
          </div>
        </div>
      )}
    </section>
  );
}
