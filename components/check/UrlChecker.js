'use client';

import { useState } from 'react';
import { ArrowRight, Link2, Loader2, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { AiInsightCard } from '@/components/check/AiInsightCard';
import { useApp } from '@/components/providers/AppProvider';
import { demoScenarios } from '@/lib/demo-scenarios';

const toneFor = (level) => (level === 'critical' || level === 'high' ? 'high' : level === 'medium' ? 'mid' : 'low');

export function UrlChecker() {
  const { language, t } = useApp();
  const [url, setUrl] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [running, setRunning] = useState(false);
  const sample = demoScenarios.find((scenario) => scenario.id === 'phishing_url');

  async function analyze() {
    if (!url.trim()) {
      setError(t('url.placeholder'));
      return;
    }
    setError('');
    setResult(null);
    setRunning(true);
    try {
      const response = await fetch('/api/analyze/url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url.trim(), language }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || !payload.success) {
        setError(payload?.error?.message || t('check.error.generic'));
        return;
      }
      setResult(payload.data.analysis);
      window.dispatchEvent(new CustomEvent('scamsathi:analysis-complete'));
    } catch {
      setError(t('check.error.generic'));
    } finally {
      setRunning(false);
    }
  }

  const tone = result ? toneFor(result.riskLevel) : 'low';
  const details = result?.urlDetails;

  return (
    <div className="panel p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">{t('url.title')}</h2>
          <p className="muted mt-1 text-xs leading-relaxed">{t('url.subtitle')}</p>
        </div>
        <Link2 aria-hidden="true" className="h-5 w-5 shrink-0 text-low" />
      </div>

      <label htmlFor="url-input" className="sr-only">{t('url.title')}</label>
      <input
        id="url-input"
        type="url"
        inputMode="url"
        className="field mt-4"
        placeholder={t('url.placeholder')}
        value={url}
        onChange={(event) => setUrl(event.target.value)}
        maxLength={2048}
      />

      <div className="mt-3 flex flex-wrap gap-2">
        <Button onClick={analyze} disabled={running}>
          {running ? <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> : <ArrowRight aria-hidden="true" className="h-4 w-4" />}
          {running ? t('check.running') : t('url.button')}
        </Button>
        <Button variant="outline" onClick={() => setUrl(sample.content)}>{t('url.sample')}</Button>
        {(url || result) && (
          <Button variant="quiet" onClick={() => { setUrl(''); setResult(null); setError(''); }}>
            <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />{t('check.clear')}
          </Button>
        )}
      </div>

      <p className="faint mt-3 text-[0.7rem] leading-relaxed">{t('check.limit')}</p>
      {error && <p role="alert" className="mt-4 rounded-lg border border-high/40 bg-high/10 px-3 py-2 text-sm text-high">{error}</p>}

      {result && (
        <div className="mt-5 border-t border-line pt-5" aria-live="polite">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="eyebrow">{t('check.result')}</p>
              <h3 className="mt-1 break-all text-sm font-medium">{result.summary}</h3>
            </div>
            <div className="text-right">
              <span className={`tnum text-3xl font-bold ${tone === 'high' ? 'text-high' : tone === 'mid' ? 'text-mid' : 'text-low'}`}>{result.riskScore}</span>
              <span className="faint text-xs"> /100</span>
              <div className="mt-1"><Badge tone={tone}>{result.riskLevel}</Badge></div>
            </div>
          </div>

          {details?.networkBlocked && (
            <p className="mt-3 rounded-lg border border-high/40 bg-high/10 px-3 py-2 text-sm text-high">{t('url.blocked')}</p>
          )}

          <dl className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
            <div className="rounded-lg border border-line p-3">
              <dt className="faint">{t('url.normalized')}</dt>
              <dd className="mt-1 break-all font-medium">{details?.domain || '—'}</dd>
            </div>
            <div className="rounded-lg border border-line p-3">
              <dt className="faint">{t('url.reputation')}</dt>
              <dd className="mt-1 font-medium">{details?.reputationSource || '—'}</dd>
            </div>
            <div className="rounded-lg border border-line p-3 sm:col-span-2">
              <dt className="faint">{t('url.checkedAt')}</dt>
              <dd className="tnum mt-1">{details?.checkedAt ? new Date(details.checkedAt).toLocaleString() : '—'}</dd>
            </div>
          </dl>

          <p className="muted mt-4 text-sm leading-relaxed">{result.explanation}</p>
          <AiInsightCard aiAssessment={result.aiAssessment} />

          <h4 className="mt-5 text-xs font-semibold uppercase tracking-wider text-inksoft">{t('check.signals')}</h4>
          {result.detectedSignals?.length ? (
            <ul className="mt-2 space-y-2">
              {result.detectedSignals.map((signal, index) => (
                <li key={`${signal.ruleId}-${index}`} className="rounded-lg border border-line px-3 py-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium">{language === 'bn' ? signal.nameBn : signal.name}</span>
                    <Badge tone={signal.severity === 'high' || signal.severity === 'critical' ? 'high' : signal.severity === 'medium' ? 'mid' : 'low'}>{signal.severity}</Badge>
                  </div>
                  <p className="muted mt-1 text-xs leading-relaxed">{language === 'bn' ? signal.descriptionBn : signal.description}</p>
                  <p className="faint mt-1 break-all text-[0.65rem]">{signal.provenance} · {signal.evidence}</p>
                </li>
              ))}
            </ul>
          ) : <p className="faint mt-2 text-xs">{t('check.empty.signals')}</p>}

          <h4 className="mt-5 text-xs font-semibold uppercase tracking-wider text-inksoft">{t('check.recommendations')}</h4>
          <ol className="muted mt-2 space-y-1.5 text-sm leading-relaxed">
            {result.recommendations?.map((item, index) => <li key={index}>{index + 1}. {item}</li>)}
          </ol>
        </div>
      )}
    </div>
  );
}
