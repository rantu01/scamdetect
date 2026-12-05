'use client';

import { useApp } from '@/components/providers/AppProvider';

const CX = 260;
const CY = 205;
const R = 136;

// Approximate equirectangular placement for the reference marker.
function place(lat, lon) {
  return {
    x: CX + (R * Math.cos((lat * Math.PI) / 180) * (lon - 90)) / 90,
    y: CY - (R * Math.sin((lat * Math.PI) / 180)),
  };
}

const bd = place(23.8, 90.3);

export function GlobeStage({ events = [], onSelect, activeRegion }) {
  const { t } = useApp();
  const nodes = events.slice(0, 12).map((event) => ({
    ...event,
    ...place(event.latitude ?? 23.8, event.longitude ?? 90.3),
  }));

  return (
    <section className="panel relative overflow-hidden p-3 sm:p-4" aria-labelledby="globe-heading">
      <div className="stage-glow pointer-events-none absolute inset-6 rounded-full blur-2xl" aria-hidden="true" />
      <div className="relative flex items-center justify-between px-2">
        <h2 id="globe-heading" className="text-sm font-semibold">Regional radar</h2>
        <span className="badge">{activeRegion || 'Global + BD focus'}</span>
      </div>

      <svg
        viewBox="0 0 520 410"
        className="relative mx-auto block h-auto w-full max-w-[520px]"
        role="img"
        aria-label={`Radar view. Focus region: Bangladesh. ${nodes.length} threat nodes from stored events.`}
      >
        <defs>
          <radialGradient id="globe-fill" cx="50%" cy="45%" r="60%">
            <stop offset="0%" stopColor="rgba(34,211,238,0.10)" />
            <stop offset="100%" stopColor="rgba(4,9,17,0.02)" />
          </radialGradient>
          <linearGradient id="orbit-line" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--cyan)" stopOpacity="0.05" />
            <stop offset="50%" stopColor="var(--cyan)" stopOpacity="0.55" />
            <stop offset="100%" stopColor="var(--teal)" stopOpacity="0.05" />
          </linearGradient>
        </defs>

        <circle cx={CX} cy={CY} r={R} fill="url(#globe-fill)" stroke="var(--line-strong)" strokeWidth="1" />
        {[0.45, 0.75].map((factor) => (
          <ellipse
            key={`lat-${factor}`}
            cx={CX}
            cy={CY}
            rx={R}
            ry={R * factor}
            fill="none"
            stroke="var(--line)"
            strokeWidth="1"
            aria-hidden="true"
          />
        ))}
        {[0.35, 0.7].map((factor) => (
          <ellipse
            key={`lon-${factor}`}
            cx={CX}
            cy={CY}
            rx={R * factor}
            ry={R}
            fill="none"
            stroke="var(--line)"
            strokeWidth="1"
            aria-hidden="true"
          />
        ))}
        <line x1={CX - R} y1={CY} x2={CX + R} y2={CY} stroke="var(--line)" strokeWidth="1" aria-hidden="true" />
        <line x1={CX} y1={CY - R} x2={CX} y2={CY + R} stroke="var(--line)" strokeWidth="1" aria-hidden="true" />

        <ellipse
          cx={CX}
          cy={CY}
          rx={R + 34}
          ry={R * 0.5}
          fill="none"
          stroke="url(#orbit-line)"
          strokeWidth="1"
          transform={`rotate(-18 ${CX} ${CY})`}
          aria-hidden="true"
        />
        <ellipse
          cx={CX}
          cy={CY}
          rx={R + 20}
          ry={R * 0.66}
          fill="none"
          stroke="var(--line)"
          strokeDasharray="3 7"
          strokeWidth="1"
          transform={`rotate(24 ${CX} ${CY})`}
          aria-hidden="true"
        />

        {nodes.map((node) => {
          const tone = node.riskLevel === 'critical' || node.riskLevel === 'high'
            ? 'var(--red)'
            : node.riskLevel === 'medium' || node.riskLevel === 'mid'
              ? 'var(--amber)'
              : 'var(--cyan)';
          return (
            <g
              key={node.id}
              role="button"
              tabIndex={0}
              aria-label={`${node.label || node.category}, risk ${node.riskScore}`}
              onClick={() => onSelect?.(node)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onSelect?.(node);
                }
              }}
              className="cursor-pointer"
            >
              <circle cx={node.x} cy={node.y} r="10" fill={tone} opacity="0.25" className="node-pulse" />
              <circle cx={node.x} cy={node.y} r="3.5" fill={tone} stroke="var(--surface-0)" strokeWidth="1" />
            </g>
          );
        })}

        <circle cx={bd.x} cy={bd.y} r="7" fill="none" stroke="var(--cyan)" strokeWidth="1" strokeDasharray="2 3" aria-hidden="true" />
        <circle cx={bd.x} cy={bd.y} r="2.5" fill="var(--cyan)" aria-hidden="true" />
        <line x1={bd.x + 6} y1={bd.y - 6} x2={bd.x + 34} y2={bd.y - 30} stroke="var(--line-strong)" strokeWidth="1" aria-hidden="true" />
        <text x={bd.x + 38} y={bd.y - 32} fill="var(--ink-soft)" fontSize="10">Bangladesh</text>
        <text x={bd.x + 38} y={bd.y - 20} fill="var(--ink-faint)" fontSize="9">focus region</text>
      </svg>

      <p className="faint px-2 pb-1 text-center text-[0.7rem]">{t('telemetry.subtitle')}</p>
    </section>
  );
}
