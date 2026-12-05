'use client';

import { useApp } from '@/components/providers/AppProvider';

function TickList({ title, items, emptyLabel, tone = 'low' }) {
  const toneClass = tone === 'high' ? 'text-high' : tone === 'mid' ? 'text-mid' : 'text-low';
  return (
    <div className="panel p-4">
      <h2 className="text-xs font-semibold uppercase tracking-wider text-inksoft">{title}</h2>
      {items.length === 0 ? (
        <p className="faint mt-4 text-xs leading-relaxed">{emptyLabel}</p>
      ) : (
        <ul className="mt-3 space-y-2.5">
          {items.map((item) => (
            <li key={item.id || item.label} className="flex items-start gap-2 text-xs">
              <span className={`tick-mark mt-0.5 h-3 w-px shrink-0 opacity-80 ${toneClass}`} aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate text-inksoft">{item.label}</span>
              {typeof item.value === 'number' && <span className="tnum text-inkfaint">{item.value}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function TickColumns({ events = [] }) {
  const { t } = useApp();

  const regions = new Map();
  const vectors = new Map();
  for (const event of events) {
    const region = event.region || 'Unspecified';
    const vector = event.category || 'unknown';
    regions.set(region, (regions.get(region) || 0) + 1);
    vectors.set(vector, (vectors.get(vector) || 0) + 1);
  }

  const regionItems = [...regions.entries()].map(([label, value]) => ({ id: label, label, value }));
  const vectorItems = [...vectors.entries()].map(([label, value]) => ({ id: label, label, value }));
  const activeItems = events
    .filter((event) => event.riskScore >= 60)
    .slice(0, 6)
    .map((event) => ({ id: event.id, label: `${event.category} · ${event.riskScore}`, value: null }));

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
      <TickList title={t('telemetry.regions')} items={regionItems} emptyLabel={t('telemetry.awaiting')} />
      <TickList title={t('telemetry.vectors')} items={vectorItems} emptyLabel={t('telemetry.awaiting')} tone="mid" />
      <div className="sm:col-span-2 lg:col-span-1">
        <TickList title={t('telemetry.active')} items={activeItems} emptyLabel={t('telemetry.awaiting')} tone="high" />
      </div>
    </div>
  );
}
