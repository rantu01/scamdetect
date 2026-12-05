'use client';

const REGIONS = [
  { name: 'Sweden', lat: 60.1, lon: 18.6 },
  { name: 'United States', lat: 39.8, lon: -98.5 },
  { name: 'Canada', lat: 56.1, lon: -106.3 },
  { name: 'Germany', lat: 51.1, lon: 10.4 },
  { name: 'India', lat: 22.5, lon: 78.9 },
  { name: 'Singapore', lat: 1.35, lon: 103.8 },
  { name: 'Bangladesh', lat: 23.8, lon: 90.3 },
  { name: 'United Kingdom', lat: 53.5, lon: -2.0 },
  { name: 'Malaysia', lat: 3.14, lon: 101.69 },
  { name: 'UAE', lat: 25.2, lon: 55.27 },
  { name: 'Saudi Arabia', lat: 24.7, lon: 46.67 },
  { name: 'France', lat: 46.2, lon: 2.2 },
  { name: 'Netherlands', lat: 52.1, lon: 5.29 },
  { name: 'Norway', lat: 60.4, lon: 8.46 },
];

const NODES = [
  { code: 'SAFE-01', category: 'unknown' },
  { code: 'PHSH-41', category: 'phishing' },
  { code: 'OTP-87', category: 'otp_theft' },
  { code: 'BKS-42', category: 'financial_fraud' },
  { code: 'JOB-19', category: 'fake_job_offer' },
  { code: 'IMP-65', category: 'impersonation' },
  { code: 'INV-28', category: 'investment_scam' },
  { code: 'PAY-76', category: 'suspicious_payment' },
  { code: 'ECO-58', category: 'fake_ecommerce' },
  { code: 'URL-38', category: 'suspicious_website' },
  { code: 'SOC-69', category: 'social_engineering' },
  { code: 'GIV-22', category: 'fake_giveaway' },
  { code: 'OTH-14', category: 'other_suspicious_activity' },
];

function MeterBar({ level = 0, tone = 'cyan', align = 'right' }) {
  const widthPct = Math.max(14, Math.min(100, Math.round(level)));
  const color =
    tone === 'red' ? '#ef4444' : tone === 'amber' ? '#f59e0b' : tone === 'white' ? '#cbd5e1' : '#22d3ee';
  return (
    <span className={`inline-flex h-[3px] w-9 overflow-hidden rounded-full bg-white/10 ${align === 'right' ? 'justify-end' : 'justify-start'}`}>
      <span
        className="h-full rounded-full transition-all duration-500"
        style={{ width: `${widthPct}%`, backgroundColor: color }}
      />
    </span>
  );
}

export function LeftRegionColumn({ events = [], activeRegion = 'Bangladesh', onSelectRegion }) {
  const counts = new Map();
  const maxScores = new Map();
  for (const ev of events) {
    const reg = ev.region || 'Bangladesh';
    counts.set(reg, (counts.get(reg) || 0) + 1);
    maxScores.set(reg, Math.max(maxScores.get(reg) || 0, Number(ev.riskScore || 0)));
  }

  return (
    <div className="hidden flex-col justify-between py-1 md:flex" aria-label="Monitored regions">
      <div className="mb-1.5 flex items-center justify-between gap-2 px-1 text-[9px] uppercase tracking-[0.14em] text-slate-500">
        <span className="hidden xl:inline">Traffic space</span>
        <span>Indicators</span>
        <span>Country</span>
      </div>
      <ul className="space-y-1">
        {REGIONS.map((region, idx) => {
          const count = counts.get(region.name) || 0;
          const score = maxScores.get(region.name) || ((idx * 13) % 45) + 10;
          const isActive = activeRegion === region.name;
          // Gentle horizontal arc offset mimicking video's curved flank around the globe
          const curveOffset = Math.round(Math.sin((idx / (REGIONS.length - 1)) * Math.PI) * 20);

          return (
            <li key={region.name} style={{ paddingRight: `${curveOffset}px` }}>
              <button
                type="button"
                onClick={() => onSelectRegion?.(region)}
                className={`group flex w-full items-center justify-end gap-2 rounded-md px-1 py-0.5 text-right text-[11px] transition-colors ${
                  isActive ? 'font-semibold text-white' : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                <span className="hidden xl:inline-flex">
                  <MeterBar level={Math.min(100, 18 + count * 18)} tone="white" align="right" />
                </span>
                <MeterBar
                  level={score}
                  tone={score >= 75 ? 'red' : score >= 45 ? 'amber' : 'cyan'}
                  align="right"
                />
                <span className="w-24 truncate">{region.name}</span>
                <span
                  className={`h-1.5 w-1.5 shrink-0 rounded-full transition-all ${
                    isActive
                      ? 'bg-red-500 shadow-[0_0_8px_#ef4444]'
                      : count > 0
                        ? 'bg-cyan-400/75'
                        : 'bg-slate-600/50 group-hover:bg-slate-400'
                  }`}
                />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function RightNodeColumn({ events = [], activeCategory = null, onSelectCategory }) {
  const counts = new Map();
  const maxScores = new Map();
  for (const ev of events) {
    const cat = ev.category || 'unknown';
    counts.set(cat, (counts.get(cat) || 0) + 1);
    maxScores.set(cat, Math.max(maxScores.get(cat) || 0, Number(ev.riskScore || 0)));
  }

  return (
    <div className="hidden flex-col justify-between py-1 md:flex" aria-label="Threat vectors">
      <div className="mb-1.5 flex items-center justify-between gap-2 px-1 text-[9px] uppercase tracking-[0.14em] text-slate-500">
        <span>Vector</span>
        <span className="hidden xl:inline">Traffic space</span>
        <span>Severity</span>
      </div>
      <ul className="space-y-1">
        {NODES.map((node, idx) => {
          const count = counts.get(node.category) || 0;
          const score = maxScores.get(node.category) || ((idx * 17) % 55) + 15;
          const isActive = activeCategory === node.category;
          const curveOffset = Math.round(Math.sin((idx / (NODES.length - 1)) * Math.PI) * 20);

          return (
            <li key={node.code} style={{ paddingLeft: `${curveOffset}px` }}>
              <button
                type="button"
                onClick={() => onSelectCategory?.(isActive ? null : node.category)}
                className={`group flex w-full items-center justify-start gap-2 rounded-md px-1 py-0.5 text-left text-[11px] transition-colors ${
                  isActive ? 'font-semibold text-white' : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 shrink-0 rounded-full transition-all ${
                    isActive
                      ? 'bg-cyan-400 shadow-[0_0_8px_#22d3ee]'
                      : count > 0
                        ? 'bg-amber-400/80'
                        : 'bg-slate-600/50 group-hover:bg-slate-400'
                  }`}
                />
                <span className="tnum w-16 font-mono text-[10px] tracking-wider">{node.code}</span>
                <span className="hidden xl:inline-flex">
                  <MeterBar level={Math.min(100, 15 + count * 20)} tone="white" align="left" />
                </span>
                <MeterBar
                  level={score}
                  tone={score >= 75 ? 'red' : score >= 45 ? 'amber' : 'cyan'}
                  align="left"
                />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function TickColumns({ events = [] }) {
  return <LeftRegionColumn events={events} />;
}
