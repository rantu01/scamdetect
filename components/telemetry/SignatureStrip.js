'use client';

import { useMemo } from 'react';
import { useApp } from '@/components/providers/AppProvider';

function Counter({ label, value, tone }) {
  return (
    <div className="flex min-w-0 flex-col">
      <span className="truncate text-[0.65rem] uppercase tracking-wider text-inkfaint">{label}</span>
      <span className={`tnum text-xl font-semibold ${tone || 'text-ink'}`}>{value}</span>
    </div>
  );
}

export function SignatureStrip({ events = [] }) {
  const { t } = useApp();

  const counts = useMemo(() => {
    const total = events.length;
    const suspicious = events.filter((e) => e.riskScore >= 30).length;
    const phishing = events.filter((e) => e.category === 'phishing').length;
    const jobs = events.filter((e) => e.category === 'fake_job_offer').length;
    const critical = events.filter((e) => e.riskLevel === 'critical' || e.riskLevel === 'high').length;
    return { total, suspicious, phishing, jobs, critical };
  }, [events]);

  const bands = useMemo(() => {
    const buckets = Array.from({ length: 28 }, () => 0);
    for (const event of events) {
      const index = Math.min(buckets.length - 1, Math.floor((event.riskScore / 100) * buckets.length));
      buckets[index] += 1;
    }
    const max = Math.max(1, ...buckets);
    return buckets.map((count) => ({ height: Math.max(3, Math.round((count / max) * 44)), count }));
  }, [events]);

  return (
    <section className="panel p-4 sm:p-5" aria-labelledby="signature-heading">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 id="signature-heading" className="text-sm font-semibold">Signature counters</h2>
          <p className="faint mt-0.5 text-xs">{t('telemetry.subtitle')}</p>
          <div className="mt-4 grid grid-cols-3 gap-x-5 gap-y-3 sm:grid-cols-5">
            <Counter label={t('telemetry.analyzed')} value={counts.total} />
            <Counter label={t('telemetry.suspicious')} value={counts.suspicious} tone="text-mid" />
            <Counter label={t('telemetry.phishing')} value={counts.phishing} tone="text-low" />
            <Counter label={t('telemetry.jobs')} value={counts.jobs} tone="text-mid" />
            <Counter label={t('telemetry.critical')} value={counts.critical} tone="text-high" />
          </div>
        </div>

        <div className="lg:w-[38%]">
          <div className="flex h-14 items-end gap-[3px]" aria-hidden="true">
            {bands.map((band, index) => {
              const tone = index < 8 ? 'var(--cyan)' : index < 18 ? 'var(--amber)' : 'var(--red)';
              return (
                <span
                  key={index}
                  className={`flex-1 rounded-sm ${events.length ? 'opacity-70' : 'opacity-20'}`}
                  style={{ height: band.height, backgroundColor: tone }}
                />
              );
            })}
          </div>
          <p className="faint mt-1.5 text-right text-[0.65rem]">
            {events.length ? 'Risk distribution (0–100)' : t('telemetry.awaiting')}
          </p>
        </div>
      </div>
    </section>
  );
}
