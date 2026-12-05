'use client';

import { useState } from 'react';
import { ArrowRight, Link2, Loader2, OctagonAlert, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AssessmentResult } from '@/components/check/AssessmentResult';
import { useApp } from '@/components/providers/AppProvider';
import { demoScenarios } from '@/lib/demo-scenarios';

export function UrlChecker({ embedded = false }) {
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
      window.dispatchEvent(new CustomEvent('scamshield:analysis-complete'));
    } catch {
      setError(t('check.error.generic'));
    } finally {
      setRunning(false);
    }
  }

  const details = result?.urlDetails;

  const extraHeader = details?.networkBlocked ? (
    <Alert variant="destructive">
      <OctagonAlert className="h-4 w-4" />
      <AlertDescription>{t('url.blocked')}</AlertDescription>
    </Alert>
  ) : null;

  const extraBody = details ? (
    <dl className="grid gap-3 text-xs sm:grid-cols-2">
      <div className="rounded-lg border border-border bg-secondary/40 p-3">
        <dt className="font-mono text-[11px] uppercase tracking-wider text-inkfaint">{t('url.normalized')}</dt>
        <dd className="mt-1 break-all font-mono font-medium text-foreground">{details.domain || '—'}</dd>
      </div>
      <div className="rounded-lg border border-border bg-secondary/40 p-3">
        <dt className="font-mono text-[11px] uppercase tracking-wider text-inkfaint">{t('url.reputation')}</dt>
        <dd className="mt-1 font-medium text-foreground">{details.reputationSource || 'Local heuristic + threat index'}</dd>
      </div>
      <div className="rounded-lg border border-border bg-secondary/40 p-3 sm:col-span-2">
        <dt className="font-mono text-[11px] uppercase tracking-wider text-inkfaint">{t('url.checkedAt')}</dt>
        <dd className="mt-1 font-mono tnum text-muted-foreground">
          {details.checkedAt ? new Date(details.checkedAt).toLocaleString() : '—'}
        </dd>
      </div>
    </dl>
  ) : null;

  const inner = (
    <>
      <label htmlFor="url-input" className="sr-only">{t('url.title')}</label>
      <Input
        id="url-input"
        type="url"
        inputMode="url"
        className="h-11 bg-background font-mono text-sm"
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
          <Button variant="ghost" onClick={() => { setUrl(''); setResult(null); setError(''); }}>
            <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
            {t('check.clear')}
          </Button>
        )}
      </div>

      <p className="mt-3 text-xs leading-relaxed text-inkfaint">{t('check.limit')}</p>

      {error && (
        <Alert variant="destructive" className="mt-4">
          <OctagonAlert className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <AssessmentResult result={result} extraHeader={extraHeader} extraBody={extraBody} />
    </>
  );

  if (embedded) return <div>{inner}</div>;

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div>
          <CardTitle className="font-display text-lg">{t('url.title')}</CardTitle>
          <CardDescription className="mt-1">{t('url.subtitle')}</CardDescription>
        </div>
        <Link2 aria-hidden="true" className="h-5 w-5 shrink-0 text-[var(--signal-safe)]" />
      </CardHeader>
      <CardContent>{inner}</CardContent>
    </Card>
  );
}
