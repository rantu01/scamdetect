'use client';

import { useMemo, useState } from 'react';
import { Radio } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import { Histogram } from './Histogram';
import { SignatureStrip } from './SignatureStrip';
import { GlobeStage } from './GlobeStage';
import { GaugeDial } from './GaugeDial';
import { TickColumns } from './TickColumns';
import { BoardSkeleton } from '@/components/ui/Skeleton';

export function TelemetryBoard({ events = [], loading = false, onSelect }) {
  const { t } = useApp();
  const [mode, setMode] = useState('all');
  const [tier, setTier] = useState(null);
  const [selected, setSelected] = useState(null);

  const visible = useMemo(() => {
    if (!tier) return events;
    return events.filter((event) => {
      if (tier === 'low') return event.riskLevel === 'low';
      if (tier === 'mid') return event.riskLevel === 'medium' || event.riskLevel === 'mid';
      return event.riskLevel === 'high' || event.riskLevel === 'critical';
    });
  }, [events, tier]);

  const tiers = useMemo(() => ({
    low: visible.filter((e) => e.riskLevel === 'low').length,
    mid: visible.filter((e) => e.riskLevel === 'medium' || e.riskLevel === 'mid').length,
    critical: visible.filter((e) => e.riskLevel === 'high' || e.riskLevel === 'critical').length,
  }), [visible]);

  const maxTier = Math.max(1, tiers.low, tiers.mid, tiers.critical);

  const handleSelect = (event) => {
    setSelected(event);
    onSelect?.(event);
  };

  if (loading) return <BoardSkeleton />;

  return (
    <section aria-labelledby="telemetry-heading" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3 px-1">
        <div>
          <p className="eyebrow flex items-center gap-2"><Radio aria-hidden="true" className="h-3.5 w-3.5" /> Live telemetry</p>
          <h1 id="telemetry-heading" className="section-title mt-1">{t('telemetry.title')}</h1>
          <p className="muted mt-1 text-sm">{t('telemetry.subtitle')}</p>
        </div>
        {selected && (
          <button type="button" onClick={() => setSelected(null)} className="badge hover:border-line-strong">
            Selected: {selected.label || selected.category} · {selected.riskScore}
          </button>
        )}
      </div>

      <Histogram
        events={visible}
        mode={mode}
        onModeChange={setMode}
        onSelect={handleSelect}
        selectedId={selected?.id}
      />
      <SignatureStrip events={visible} />

      <div className="grid gap-4 xl:grid-cols-[minmax(180px,0.8fr)_minmax(360px,2fr)_minmax(180px,0.8fr)]">
        <TickColumns events={visible} />
        <GlobeStage
          events={visible}
          onSelect={handleSelect}
          activeRegion={selected?.region}
        />
        <div className="flex flex-col justify-center gap-3">
          <GaugeDial
            label={t('telemetry.low')}
            value={tiers.low}
            max={maxTier}
            tone="low"
            active={tier === 'low'}
            onClick={() => setTier(tier === 'low' ? null : 'low')}
          />
          <GaugeDial
            label={t('telemetry.mid')}
            value={tiers.mid}
            max={maxTier}
            tone="mid"
            active={tier === 'mid'}
            onClick={() => setTier(tier === 'mid' ? null : 'mid')}
          />
          <GaugeDial
            label={t('telemetry.critical')}
            value={tiers.critical}
            max={maxTier}
            tone="critical"
            active={tier === 'critical'}
            onClick={() => setTier(tier === 'critical' ? null : 'critical')}
          />
        </div>
      </div>
    </section>
  );
}
