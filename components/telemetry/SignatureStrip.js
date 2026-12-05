'use client';

import { useMemo } from 'react';
import { useApp } from '@/components/providers/AppProvider';

const STRIP_BARS = 140;

function spectrumColor(index, total) {
  const p = index / (total - 1);
  if (p < 0.24) {
    // Deep cool slate/blue
    const alpha = 0.22 + (p / 0.24) * 0.22;
    return `rgba(100, 116, 139, ${alpha.toFixed(2)})`;
  }
  if (p < 0.46) {
    // Electric cyan to luminous ice-white
    const t = (p - 0.24) / 0.22;
    if (t > 0.72) return 'rgba(224, 242, 254, 0.92)';
    return `rgba(56, 189, 248, ${(0.45 + t * 0.45).toFixed(2)})`;
  }
  if (p < 0.54) {
    // Transition bright sky/cyan glow
    return 'rgba(34, 211, 238, 0.72)';
  }
  if (p < 0.76) {
    // Fiery amber-orange into crimson red
    const t = (p - 0.54) / 0.22;
    if (t < 0.28) return 'rgba(251, 146, 60, 0.78)';
    return `rgba(239, 68, 68, ${(0.88 - t * 0.25).toFixed(2)})`;
  }
  // Right cool slate tail
  const t = (p - 0.76) / 0.24;
  return `rgba(100, 116, 139, ${(0.42 - t * 0.2).toFixed(2)})`;
}

export function SignatureStrip({ events = [], summary = null }) {
  const { language } = useApp();

  const metrics = useMemo(() => {
    const total = summary?.totalAnalyses ? Math.max(events.length, summary.totalAnalyses) : events.length;
    const benign = events.filter((e) => e.riskScore < 30).length;
    const suspicious = events.filter((e) => e.riskScore >= 30 && e.riskScore < 60).length;
    const phishing = events.filter((e) => e.category === 'phishing' || e.category === 'suspicious_website').length;
    const impersonation = events.filter((e) => e.category === 'impersonation' || e.category === 'fake_job_offer').length;
    const critical = events.filter((e) => e.riskScore >= 60).length;

    return [
      { key: 'benign', count: benign, label: language === 'bn' ? 'নিরাপদ' : 'benign', tone: 'text-slate-100', line: 'from-slate-300/60' },
      { key: 'unsafe', count: suspicious, label: language === 'bn' ? 'সন্দেহজনক' : 'unsafe', tone: 'text-cyan-300', line: 'from-cyan-400/70' },
      { key: 'phishing', count: phishing, label: language === 'bn' ? 'ফিশিং' : 'phishing', tone: 'text-sky-300', line: 'from-sky-400/70' },
      { key: 'rogue', count: impersonation, label: language === 'bn' ? 'ছদ্মবেশী' : 'impersonation', tone: 'text-amber-300', line: 'from-amber-400/70' },
      { key: 'critical', count: critical, label: language === 'bn' ? 'গুরুতর' : 'critical', tone: 'text-red-400', line: 'from-red-500/80' },
      { key: 'total', count: total, label: language === 'bn' ? 'মোট ইভেন্ট' : 'total scanned', tone: 'text-white', line: 'from-white/50' },
    ];
  }, [events, summary, language]);

  const bars = useMemo(() => {
    const buckets = Array.from({ length: STRIP_BARS }, () => 0);
    for (const ev of events) {
      const idx = Math.min(STRIP_BARS - 1, Math.max(0, Math.floor((Number(ev.riskScore || 0) / 100) * STRIP_BARS)));
      buckets[idx] += 1;
    }
    const maxBucket = Math.max(1, ...buckets);
    return buckets.map((count, index) => ({
      index,
      color: spectrumColor(index, STRIP_BARS),
      boost: count > 0 ? Math.min(1, 0.55 + (count / maxBucket) * 0.45) : 0.72,
    }));
  }, [events]);

  return (
    <section
      className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#050d19]/80 px-4 pb-2.5 pt-3 backdrop-blur-md sm:px-5"
      aria-labelledby="signature-heading"
    >
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-[135px_repeat(6,1fr)] md:items-start">
        <div className="col-span-2 sm:col-span-3 md:col-span-1">
          <h2 id="signature-heading" className="text-xs font-semibold tracking-wide text-slate-200">
            {language === 'bn' ? 'স্ক্যাম ভেক্টর' : 'Threat Vectors'}
          </h2>
          <p className="mt-0.5 text-[10px] text-slate-500">Live signature spectrum</p>
        </div>

        {metrics.slice(0, 5).map((item) => (
          <div key={item.key} className="relative flex flex-col items-start md:items-center">
            <span className={`tnum text-base font-semibold leading-none sm:text-lg ${item.tone}`}>{item.count}</span>
            <span className="mt-1 text-[10px] tracking-wide text-slate-400">{item.label}</span>
            <span
              className={`mt-1 hidden h-3.5 w-px bg-gradient-to-b ${item.line} to-transparent md:block`}
              aria-hidden="true"
            />
          </div>
        ))}

        <div className="relative hidden flex-col items-end md:flex">
          <span className="tnum text-base font-semibold leading-none text-white sm:text-lg">{metrics[5].count}</span>
          <span className="mt-1 text-[10px] tracking-wide text-slate-400">{metrics[5].label}</span>
          <span className="mt-1 h-3.5 w-px bg-gradient-to-b from-white/50 to-transparent" aria-hidden="true" />
        </div>
      </div>

      {/* Full-width dense spectral barcode strip */}
      <div
        className="relative mt-1.5 flex h-11 items-stretch gap-[1.5px] overflow-hidden rounded-lg border border-white/5 bg-[#030811] px-1 py-1 sm:h-12"
        aria-hidden="true"
      >
        {bars.map((bar) => (
          <span
            key={bar.index}
            className="flex-1 rounded-[0.5px] transition-opacity"
            style={{
              backgroundColor: bar.color,
              opacity: bar.boost,
            }}
          />
        ))}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#040912]/60" />
      </div>
    </section>
  );
}
