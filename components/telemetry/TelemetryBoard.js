'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRight, Loader2, ShieldAlert, ShieldCheck, Sparkles } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import { Histogram } from './Histogram';
import { SignatureStrip } from './SignatureStrip';
import { GlobeStage } from './GlobeStage';
import { GaugeDial } from './GaugeDial';
import { LeftRegionColumn, RightNodeColumn } from './TickColumns';
import { BoardSkeleton } from '@/components/ui/Skeleton';
import { Badge } from '@/components/ui/Badge';
import { sampleText } from '@/lib/demo-scenarios';

export function TelemetryBoard({ initialEvents = null, initialSummary = null, loading: externalLoading = false, onSelect }) {
  const { language, t } = useApp();
  const [events, setEvents] = useState(initialEvents || []);
  const [summary, setSummary] = useState(initialSummary);
  const [loading, setLoading] = useState(externalLoading || initialEvents === null);
  const [mode, setMode] = useState('all');
  const [tier, setTier] = useState(null);
  const [activeRegion, setActiveRegion] = useState('Bangladesh');
  const [activeCategory, setActiveCategory] = useState(null);
  const [selected, setSelected] = useState(null);

  // Quick live command-center scanner state
  const [quickInput, setQuickInput] = useState('');
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [scanError, setScanError] = useState('');

  const refreshTelemetry = useCallback(async () => {
    try {
      const response = await fetch('/api/telemetry', { cache: 'no-store' });
      const payload = await response.json().catch(() => ({}));
      if (response.ok && payload.success) {
        setEvents(payload.data.events || []);
        setSummary(payload.data.summary || null);
      }
    } catch {
      // Keep current state on transient network failure.
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function loadInitial() {
      try {
        const response = await fetch('/api/telemetry', { cache: 'no-store' });
        const payload = await response.json().catch(() => ({}));
        if (active && response.ok && payload.success) {
          setEvents(payload.data.events || []);
          setSummary(payload.data.summary || null);
        }
      } catch {
        // Keep current state on transient network failure.
      } finally {
        if (active) setLoading(false);
      }
    }
    if (initialEvents === null) {
      loadInitial();
    }
    const onAnalysisDone = () => {
      refreshTelemetry();
    };
    window.addEventListener('scamsathi:analysis-complete', onAnalysisDone);
    return () => {
      active = false;
      window.removeEventListener('scamsathi:analysis-complete', onAnalysisDone);
    };
  }, [initialEvents, refreshTelemetry]);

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

  const tiers = useMemo(() => {
    const low = events.filter((e) => e.riskLevel === 'low').length;
    const mid = events.filter((e) => e.riskLevel === 'medium' || e.riskLevel === 'mid').length;
    const critical = events.filter((e) => e.riskLevel === 'high' || e.riskLevel === 'critical').length;
    return { low, mid, critical };
  }, [events]);

  const maxTier = Math.max(1, tiers.low + tiers.mid + tiers.critical);

  const handleSelect = (event) => {
    setSelected(event);
    if (event?.region) setActiveRegion(event.region);
    onSelect?.(event);
  };

  async function runQuickScan(e) {
    e.preventDefault();
    const trimmed = quickInput.trim();
    if (!trimmed) {
      setScanError(t('check.error.empty'));
      return;
    }
    setScanning(true);
    setScanError('');
    setScanResult(null);

    const looksLikeUrl = /^https?:\/\/[^\s]+$/i.test(trimmed) || /^www\.[^\s]+$/i.test(trimmed);
    const endpoint = looksLikeUrl ? '/api/analyze/url' : '/api/analyze/text';
    const body = looksLikeUrl
      ? { url: trimmed, language }
      : { text: trimmed, language, inputType: 'text' };

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || !payload.success) {
        setScanError(payload?.error?.message || t('check.error.generic'));
        return;
      }
      const analysis = payload.data?.analysis;
      setScanResult(analysis);
      if (analysis) {
        setEvents((prev) => [
          {
            id: `live-${Date.now()}`,
            source: 'live',
            inputType: looksLikeUrl ? 'url' : 'text',
            category: analysis.category || 'unknown',
            label: analysis.summary || analysis.category,
            riskScore: analysis.riskScore,
            riskLevel: analysis.riskLevel,
            region: 'Bangladesh',
            latitude: 23.8,
            longitude: 90.3,
            createdAt: new Date().toISOString(),
          },
          ...prev,
        ]);
      }
      window.dispatchEvent(new CustomEvent('scamsathi:analysis-complete'));
    } catch {
      setScanError(t('check.error.generic'));
    } finally {
      setScanning(false);
    }
  }

  if (loading) return <BoardSkeleton />;

  return (
    <section
      aria-labelledby="telemetry-heading"
      className="cyber-grid-bg relative overflow-hidden border-b border-white/10 text-slate-100"
    >
      <div className="mx-auto max-w-[1440px] space-y-3 px-3 pb-8 pt-4 sm:px-6">
        <h1 id="telemetry-heading" className="sr-only">
          ScamSathi Cyber Threat Command Center
        </h1>

        {/* 1. Dual-mirrored Firewall/Scam Events Histogram */}
        <Histogram
          events={visible}
          mode={mode}
          onModeChange={(next) => {
            setMode(next);
            if (next === 'all') {
              setTier(null);
              setActiveCategory(null);
              setSelected(null);
            }
          }}
          onSelect={handleSelect}
          selectedId={selected?.id}
        />

        {/* 2. Threat Vectors KPIs + Dense Spectral Barcode Strip */}
        <SignatureStrip events={visible} summary={summary} />

        {/* 3. Panoramic Centerpiece: Regions | 3D Illuminated Globe | Threat Nodes + Overlaid 3 Gauges */}
        <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#040a14]/70 px-3 pb-4 pt-2 backdrop-blur-md sm:px-5">
          <div className="grid items-center gap-2 md:grid-cols-[200px_1fr_200px] xl:grid-cols-[250px_1fr_250px]">
            <LeftRegionColumn
              events={events}
              activeRegion={activeRegion}
              onSelectRegion={(region) => setActiveRegion(region.name)}
            />

            <div className="relative flex flex-col items-center">
              <GlobeStage
                events={visible}
                onSelect={handleSelect}
                activeRegion={activeRegion}
              />

              {/* Overlaid 3 Frosted Glass Radial Gauges at bottom center of globe */}
              <div className="relative z-20 -mt-20 flex flex-wrap items-center justify-center gap-3 sm:-mt-24 sm:gap-5">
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

            <RightNodeColumn
              events={events}
              activeCategory={activeCategory}
              onSelectCategory={setActiveCategory}
            />
          </div>

          {/* Active filter chips */}
          {(tier || activeCategory || selected) && (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs">
              {tier && (
                <button
                  type="button"
                  onClick={() => setTier(null)}
                  className="rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 text-cyan-200 hover:bg-cyan-400/20"
                >
                  Tier: {tier} ×
                </button>
              )}
              {activeCategory && (
                <button
                  type="button"
                  onClick={() => setActiveCategory(null)}
                  className="rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-amber-200 hover:bg-amber-400/20"
                >
                  Vector: {activeCategory.replace(/_/g, ' ')} ×
                </button>
              )}
              {selected && (
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-white hover:bg-white/20"
                >
                  {selected.label || selected.category} ({selected.riskScore}/100) ×
                </button>
              )}
            </div>
          )}
        </div>

        {/* 4. Quick Live AI + Rule Command Scanner Bar */}
        <div className="rounded-2xl border border-cyan-400/20 bg-[#071323]/85 p-3.5 backdrop-blur-xl sm:p-4">
          <form onSubmit={runQuickScan} className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-cyan-300 sm:shrink-0">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>AI Threat Scanner</span>
            </div>
            <label htmlFor="quick-command-scan" className="sr-only">
              Paste suspicious SMS, message, or URL
            </label>
            <input
              id="quick-command-scan"
              type="text"
              value={quickInput}
              onChange={(e) => setQuickInput(e.target.value)}
              placeholder={
                language === 'bn'
                  ? 'সন্দেহজনক এসএমএস, চাকরির মেসেজ বা লিংক পেস্ট করে সাথে সাথে Gemini AI দিয়ে যাচাই করুন…'
                  : 'Paste a suspicious SMS, job offer, or https:// link to scan live with rules + Gemini AI…'
              }
              className="w-full flex-1 rounded-xl border border-white/15 bg-[#040a14]/90 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
            />
            <div className="flex items-center gap-2 sm:shrink-0">
              <button
                type="button"
                onClick={() => setQuickInput(sampleText)}
                className="rounded-xl border border-white/15 px-3 py-2.5 text-xs font-medium text-slate-300 transition-colors hover:border-white/30 hover:text-white"
              >
                Sample
              </button>
              <button
                type="submit"
                disabled={scanning}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-cyan-400 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-[#03131c] transition-colors hover:bg-sky-300 disabled:opacity-50"
              >
                {scanning ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ArrowRight className="h-3.5 w-3.5" />}
                {scanning ? 'Scanning' : 'Scan Now'}
              </button>
            </div>
          </form>

          {scanError && (
            <p role="alert" className="mt-3 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {scanError}
            </p>
          )}

          {scanResult && (
            <div className="mt-3 rounded-xl border border-white/10 bg-[#040a14]/80 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      tone={
                        scanResult.riskLevel === 'critical' || scanResult.riskLevel === 'high'
                          ? 'high'
                          : scanResult.riskLevel === 'medium'
                            ? 'mid'
                            : 'low'
                      }
                    >
                      {scanResult.riskLevel} · {scanResult.category?.replace(/_/g, ' ')}
                    </Badge>
                    {scanResult.aiAssessment && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-2.5 py-0.5 text-[10px] font-medium text-cyan-300">
                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                        {scanResult.aiAssessment.model || 'Gemini Free'}
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-sm font-semibold text-white">{scanResult.summary}</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">{scanResult.explanation}</p>
                </div>
                <div className="text-right">
                  <span
                    className={`tnum text-3xl font-bold ${
                      scanResult.riskScore >= 60
                        ? 'text-red-400'
                        : scanResult.riskScore >= 30
                          ? 'text-amber-400'
                          : 'text-cyan-300'
                    }`}
                  >
                    {scanResult.riskScore}
                  </span>
                  <span className="text-xs text-slate-400"> /100</span>
                </div>
              </div>

              {scanResult.aiAssessment && (
                <div className="mt-3 rounded-lg border border-cyan-400/20 bg-cyan-950/25 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      Google AI Studio Insight
                    </span>
                    <span className="text-[10px] text-slate-400">
                      Confidence: {scanResult.aiAssessment.confidence}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-200">{scanResult.aiAssessment.summary}</p>
                  {scanResult.aiAssessment.advice && (
                    <p className="mt-1.5 flex items-start gap-1.5 text-xs text-cyan-200/90">
                      <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{scanResult.aiAssessment.advice}</span>
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
