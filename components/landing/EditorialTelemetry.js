'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { AlertTriangle, Layers3, OctagonAlert, RotateCcw, ShieldCheck } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Globe } from '@/components/ui/globe';
import { NumberTicker } from '@/components/ui/number-ticker';
import { Skeleton } from '@/components/ui/Skeleton';
import { useApp } from '@/components/providers/AppProvider';
import { cn } from '@/lib/utils';

const SLOT_COUNT = 72;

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
  { name: 'France', lat: 46.2, lon: 2.2 },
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
];

const SPECTRUM_BARS = 112;

function spectrumBarColor(index, total) {
  const p = index / (total - 1);
  if (p < 0.26) return 'var(--muted-foreground)';
  if (p < 0.48) return 'var(--signal-safe)';
  if (p < 0.64) return 'var(--signal-caution)';
  if (p < 0.80) return 'var(--signal-danger)';
  return 'var(--muted-foreground)';
}

function lowerBarColor(score, isReal) {
  if (!isReal) return 'var(--border)';
  if (score >= 60) return 'var(--signal-danger)';
  if (score >= 30) return 'var(--signal-caution)';
  return 'var(--signal-safe)';
}

function EditorialDial({ label, value, max, tone, active, onClick }) {
  const R = 42;
  const C = 2 * Math.PI * R;
  const ratio = max > 0 ? Math.min(1, Math.max(value > 0 ? 0.14 : 0.04, value / max)) : 0.04;

  const cfg =
    tone === 'critical'
      ? { color: 'var(--signal-danger)', Icon: OctagonAlert }
      : tone === 'mid'
        ? { color: 'var(--signal-caution)', Icon: AlertTriangle }
        : { color: 'var(--signal-safe)', Icon: ShieldCheck };

  const Icon = cfg.Icon;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={`${label}: ${value} events. Click to filter.`}
      className={cn(
        'relative flex h-24 w-24 flex-col items-center justify-center rounded-full border bg-card transition-all sm:h-32 sm:w-32',
        active
          ? 'border-foreground ring-2 ring-ring/40'
          : 'border-border hover:border-line-strong',
      )}
    >
      <svg viewBox="0 0 112 112" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <circle
          cx="56"
          cy="56"
          r="51"
          fill="none"
          stroke="var(--border)"
          strokeWidth="1.5"
          strokeDasharray="1.5 4"
        />
        <circle cx="56" cy="56" r={R} fill="none" stroke="var(--muted)" strokeWidth="4.5" />
        <circle
          cx="56"
          cy="56"
          r={R}
          fill="none"
          stroke={cfg.color}
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeDasharray={C}
          strokeDashoffset={C * (1 - ratio)}
          transform="rotate(-90 56 56)"
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>

      <div className="relative z-10 flex flex-col items-center text-center">
        <NumberTicker value={value} className="font-mono text-2xl font-semibold leading-none text-foreground" />
        <span className="mt-1 inline-flex items-center gap-1 font-mono text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          <Icon className="h-3 w-3" style={{ color: cfg.color }} aria-hidden="true" />
          {label}
        </span>
      </div>
    </button>
  );
}

export function EditorialTelemetry() {
  const { language, t } = useApp();
  const prefersReduced = useReducedMotion();
  const [events, setEvents] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState('all');
  const [tier, setTier] = useState(null);
  const [activeRegion, setActiveRegion] = useState('Bangladesh');
  const [activeCategory, setActiveCategory] = useState(null);
  const [selected, setSelected] = useState(null);

  const loadTelemetry = useCallback(async () => {
    try {
      const response = await fetch('/api/telemetry', { cache: 'no-store' });
      const payload = await response.json().catch(() => ({}));
      if (response.ok && payload.success) {
        setEvents(payload.data.events || []);
        setSummary(payload.data.summary || null);
      }
    } catch {
      // keep existing state
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const response = await fetch('/api/telemetry', { cache: 'no-store' });
        const payload = await response.json().catch(() => ({}));
        if (active && response.ok && payload.success) {
          setEvents(payload.data.events || []);
          setSummary(payload.data.summary || null);
        }
      } catch {
        // ignore transient error
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    const onDone = () => loadTelemetry();
    window.addEventListener('scamshield:analysis-complete', onDone);
    return () => {
      active = false;
      window.removeEventListener('scamshield:analysis-complete', onDone);
    };
  }, [loadTelemetry]);

  const visible = useMemo(() => {
    return events.filter((event) => {
      if (tier) {
        const isLow = event.riskLevel === 'low';
        const isMid = event.riskLevel === 'medium' || event.riskLevel === 'mid';
        const isCrit = event.riskLevel === 'high' || event.riskLevel === 'critical';
        if (tier === 'low' && !isLow) return false;
        if (tier === 'mid' && !isMid) return false;
        if (tier === 'critical' && !isCrit) return false;
      }
      if (activeCategory && event.category !== activeCategory) return false;
      return true;
    });
  }, [events, tier, activeCategory]);

  const slots = useMemo(() => {
    let list = [...visible];
    if (mode === 'sorted') list.sort((a, b) => a.riskScore - b.riskScore);
    else if (mode === 'grouped') {
      const groups = new Map();
      for (const ev of list) {
        const cur = groups.get(ev.category);
        if (!cur || ev.riskScore > cur.riskScore) groups.set(ev.category, ev);
      }
      list = [...groups.values()];
    }
    const real = list.slice(0, SLOT_COUNT);
    const out = [];
    for (let i = 0; i < SLOT_COUNT; i += 1) {
      if (i < real.length) {
        const ev = real[i];
        const norm = Math.max(12, Math.min(100, Number(ev.riskScore || 18)));
        out.push({
          key: ev.id,
          isReal: true,
          event: ev,
          upperH: Math.round(10 + (norm / 100) * 24),
          lowerH: Math.round(8 + (norm / 100) * 24),
          score: norm,
        });
      } else {
        const wave = Math.abs(Math.sin(i * 0.45) * 0.55 + Math.cos(i * 0.21) * 0.45);
        out.push({
          key: `slot-${i}`,
          isReal: false,
          event: null,
          upperH: Math.round(4 + wave * 14),
          lowerH: Math.round(4 + wave * 12),
          score: 0,
        });
      }
    }
    return out;
  }, [visible, mode]);

  const tiers = useMemo(() => {
    const low = events.filter((e) => e.riskLevel === 'low').length;
    const mid = events.filter((e) => e.riskLevel === 'medium' || e.riskLevel === 'mid').length;
    const critical = events.filter((e) => e.riskLevel === 'high' || e.riskLevel === 'critical').length;
    return { low, mid, critical };
  }, [events]);

  const maxTier = Math.max(1, tiers.low + tiers.mid + tiers.critical);

  const metrics = useMemo(() => {
    const total = summary?.totalAnalyses ? Math.max(events.length, summary.totalAnalyses) : events.length;
    return [
      { key: 'benign', count: events.filter((e) => e.riskScore < 30).length, label: language === 'bn' ? 'নিরাপদ' : 'benign', color: 'text-foreground' },
      { key: 'unsafe', count: events.filter((e) => e.riskScore >= 30 && e.riskScore < 60).length, label: language === 'bn' ? 'সতর্কতা' : 'caution', color: 'text-[var(--signal-caution)]' },
      { key: 'phishing', count: events.filter((e) => e.category === 'phishing' || e.category === 'suspicious_website').length, label: language === 'bn' ? 'ফিশিং' : 'phishing', color: 'text-[var(--signal-safe)]' },
      { key: 'rogue', count: events.filter((e) => e.category === 'impersonation' || e.category === 'fake_job_offer').length, label: language === 'bn' ? 'ছদ্মবেশী' : 'impersonation', color: 'text-[var(--signal-caution)]' },
      { key: 'critical', count: events.filter((e) => e.riskScore >= 60).length, label: language === 'bn' ? 'গুরুতর' : 'critical', color: 'text-[var(--signal-danger)]' },
      { key: 'total', count: total, label: language === 'bn' ? 'মোট' : 'total scanned', color: 'text-foreground' },
    ];
  }, [events, summary, language]);

  const regionCounts = useMemo(() => {
    const map = new Map();
    for (const ev of events) {
      const r = ev.region || 'Bangladesh';
      map.set(r, (map.get(r) || 0) + 1);
    }
    return map;
  }, [events]);

  const nodeCounts = useMemo(() => {
    const map = new Map();
    for (const ev of events) {
      const c = ev.category || 'unknown';
      map.set(c, (map.get(c) || 0) + 1);
    }
    return map;
  }, [events]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl space-y-4 px-4 py-10 sm:px-6">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  return (
    <section
      aria-labelledby="telemetry-section-title"
      className="border-b border-border bg-secondary/25 py-10 sm:py-12"
    >
      <div className="mx-auto max-w-7xl space-y-4 px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="eyebrow">{language === 'bn' ? 'লাইভ হুমকি টেলিমেট্রি' : 'Live Threat Signal Monitor'}</p>
            <h2 id="telemetry-section-title" className="font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              {t('telemetry.title')}
            </h2>
          </div>
          <p className="font-mono text-xs text-muted-foreground">{t('telemetry.subtitle')}</p>
        </div>

        {/* Band 1: Dual-mirrored Activity Waveform (inspired by video top histogram) */}
        <Card className="overflow-hidden py-4">
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 pb-2">
            <div className="flex items-center gap-2.5">
              <span className="font-mono text-xs font-medium uppercase tracking-[0.14em] text-foreground">
                Scam Detection Events
              </span>
              <Badge variant="outline" className="font-mono text-[11px] tnum">
                {events.length} stored
              </Badge>
              {selected && (
                <span className="hidden font-mono text-xs text-muted-foreground md:inline">
                  {selected.label || selected.category} · {selected.riskScore}/100
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                variant={mode === 'all' ? 'default' : 'ghost'}
                size="xs"
                onClick={() => { setMode('all'); setTier(null); setActiveCategory(null); setSelected(null); }}
              >
                {t('telemetry.all')}
              </Button>
              <Button
                variant={mode === 'sorted' ? 'default' : 'ghost'}
                size="xs"
                onClick={() => setMode('sorted')}
                className="gap-1.5"
              >
                <span className="inline-flex items-center gap-0.5" aria-hidden="true">
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--signal-safe)]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--signal-caution)]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--signal-danger)]" />
                </span>
                {t('telemetry.sort')}
              </Button>
              <Button
                variant={mode === 'grouped' ? 'default' : 'ghost'}
                size="xs"
                onClick={() => setMode('grouped')}
              >
                <Layers3 className="h-3 w-3" aria-hidden="true" />
                {t('telemetry.group')}
              </Button>
              <Button
                variant="ghost"
                size="xs"
                onClick={() => { setMode('all'); setTier(null); setActiveCategory(null); setSelected(null); }}
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                {t('telemetry.reset')}
              </Button>
            </div>
          </CardHeader>

          <CardContent className="pt-1">
            <div className="relative h-20 select-none overflow-hidden">
              <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-border" aria-hidden="true" />
              <div className="relative flex h-full items-center gap-[1px] sm:gap-[2px]">
                {slots.map((slot, index) => (
                  <button
                    key={slot.key}
                    type="button"
                    disabled={!slot.isReal}
                    onClick={() => {
                      if (slot.event) {
                        setSelected(slot.event);
                        if (slot.event.region) setActiveRegion(slot.event.region);
                      }
                    }}
                    aria-label={slot.event ? `${slot.event.label || slot.event.category}: ${slot.event.riskScore}/100` : 'Empty slot'}
                    className={cn(
                      'flex h-full min-w-[1px] flex-1 flex-col items-center justify-center',
                      slot.isReal ? 'cursor-pointer' : 'cursor-default',
                    )}
                  >
                    <span className="flex h-1/2 w-full items-end justify-center pb-[1px]">
                      <motion.span
                        initial={prefersReduced ? false : { height: 0 }}
                        animate={{ height: slot.upperH }}
                        transition={{ duration: 0.35, delay: prefersReduced ? 0 : Math.min(index * 0.004, 0.2) }}
                        className={cn(
                          'w-[2px] rounded-t-[1px] sm:w-[3px]',
                          slot.isReal ? 'bg-foreground/80' : 'bg-border',
                        )}
                      />
                    </span>
                    <span className="flex h-1/2 w-full items-start justify-center pt-[1px]">
                      <motion.span
                        initial={prefersReduced ? false : { height: 0 }}
                        animate={{ height: slot.lowerH }}
                        transition={{ duration: 0.35, delay: prefersReduced ? 0 : Math.min(index * 0.004, 0.2) }}
                        className="w-[2px] rounded-b-[1px] sm:w-[3px]"
                        style={{ backgroundColor: lowerBarColor(slot.score, slot.isReal) }}
                      />
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Band 2: 5-KPI Vector Row + Hairline Spectrum Strip */}
        <Card className="py-4">
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-[140px_repeat(6,1fr)] md:items-start">
              <div className="col-span-2 sm:col-span-3 md:col-span-1">
                <p className="text-xs font-semibold text-foreground">
                  {language === 'bn' ? 'স্ক্যাম ভেক্টর' : 'Threat Vectors'}
                </p>
                <p className="mt-0.5 font-mono text-[10px] text-inkfaint">Distribution strip</p>
              </div>
              {metrics.map((m, idx) => (
                <div key={m.key} className={cn('flex flex-col', idx === 5 && 'hidden md:flex md:items-end')}>
                  <NumberTicker value={m.count} className={cn('font-mono text-lg font-semibold leading-none', m.color)} />
                  <span className="mt-1 font-mono text-[11px] text-muted-foreground">{m.label}</span>
                  <span className="mt-1.5 hidden h-3 w-px bg-border md:block" aria-hidden="true" />
                </div>
              ))}
            </div>

            <div
              className="flex h-10 items-stretch gap-[1px] overflow-hidden rounded-md border border-border bg-background p-1 sm:gap-[1.5px]"
              aria-hidden="true"
            >
              {Array.from({ length: SPECTRUM_BARS }, (_, i) => (
                <span
                  key={i}
                  className="flex-1 rounded-[0.5px] opacity-80"
                  style={{ backgroundColor: spectrumBarColor(i, SPECTRUM_BARS) }}
                />
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Band 3: Panoramic 3-Column Stage — Regions | Globe + 3 Radial Dials | Vector Nodes */}
        <Card className="p-4 sm:p-6">
          <div className="grid items-center gap-6 md:grid-cols-[190px_1fr_190px] xl:grid-cols-[220px_1fr_220px]">
            {/* Left Regions */}
            <div className="hidden flex-col justify-between md:flex" aria-label="Monitored regions">
              <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-inkfaint">
                Monitored regions
              </p>
              <ul className="space-y-1">
                {REGIONS.map((region) => {
                  const count = regionCounts.get(region.name) || 0;
                  const isActive = activeRegion === region.name;
                  return (
                    <li key={region.name}>
                      <button
                        type="button"
                        onClick={() => setActiveRegion(region.name)}
                        className={cn(
                          'flex w-full items-center justify-between gap-2 rounded-md px-2 py-1 text-xs transition-colors',
                          isActive
                            ? 'bg-secondary font-semibold text-foreground'
                            : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground',
                        )}
                      >
                        <span className="truncate">{region.name}</span>
                        <span className="flex items-center gap-1.5 font-mono text-[10px]">
                          {count > 0 && <span className="tnum text-inkfaint">{count}</span>}
                          <span
                            className={cn(
                              'h-1.5 w-1.5 rounded-full',
                              isActive ? 'bg-[var(--signal-danger)]' : count > 0 ? 'bg-[var(--signal-safe)]' : 'bg-border',
                            )}
                          />
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Centerpiece Globe + Overlaid 3 Radial Dials */}
            <div className="relative flex flex-col items-center">
              <Globe
                events={visible}
                activeRegion={activeRegion}
                onSelect={(ev) => {
                  setSelected(ev);
                  if (ev?.region) setActiveRegion(ev.region);
                }}
              />

              <div className="relative z-20 -mt-14 flex flex-wrap items-center justify-center gap-3 sm:-mt-16 sm:gap-5">
                <EditorialDial
                  label={t('telemetry.low')}
                  value={tiers.low}
                  max={maxTier}
                  tone="low"
                  active={tier === 'low'}
                  onClick={() => setTier(tier === 'low' ? null : 'low')}
                />
                <EditorialDial
                  label={t('telemetry.mid')}
                  value={tiers.mid}
                  max={maxTier}
                  tone="mid"
                  active={tier === 'mid'}
                  onClick={() => setTier(tier === 'mid' ? null : 'mid')}
                />
                <EditorialDial
                  label={t('telemetry.critical')}
                  value={tiers.critical}
                  max={maxTier}
                  tone="critical"
                  active={tier === 'critical'}
                  onClick={() => setTier(tier === 'critical' ? null : 'critical')}
                />
              </div>
            </div>

            {/* Right Threat Vector Nodes */}
            <div className="hidden flex-col justify-between md:flex" aria-label="Attack vectors">
              <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-inkfaint">
                Vector codes
              </p>
              <ul className="space-y-1">
                {NODES.map((node) => {
                  const count = nodeCounts.get(node.category) || 0;
                  const isActive = activeCategory === node.category;
                  return (
                    <li key={node.code}>
                      <button
                        type="button"
                        onClick={() => setActiveCategory(isActive ? null : node.category)}
                        className={cn(
                          'flex w-full items-center justify-between gap-2 rounded-md px-2 py-1 text-xs transition-colors',
                          isActive
                            ? 'bg-secondary font-semibold text-foreground'
                            : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground',
                        )}
                      >
                        <span className="flex items-center gap-2 font-mono text-[11px]">
                          <span
                            className={cn(
                              'h-1.5 w-1.5 rounded-full',
                              isActive ? 'bg-[var(--signal-caution)]' : count > 0 ? 'bg-[var(--signal-caution)]' : 'bg-border',
                            )}
                          />
                          {node.code}
                        </span>
                        <span className="font-mono text-[10px] text-inkfaint tnum">
                          {count}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          {(tier || activeCategory || selected) && (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              {tier && (
                <Button variant="outline" size="xs" onClick={() => setTier(null)}>
                  Tier: {tier} ×
                </Button>
              )}
              {activeCategory && (
                <Button variant="outline" size="xs" onClick={() => setActiveCategory(null)}>
                  Vector: {activeCategory.replace(/_/g, ' ')} ×
                </Button>
              )}
              {selected && (
                <Button variant="outline" size="xs" onClick={() => setSelected(null)}>
                  {selected.label || selected.category} ({selected.riskScore}/100) ×
                </Button>
              )}
            </div>
          )}
        </Card>
      </div>
    </section>
  );
}
