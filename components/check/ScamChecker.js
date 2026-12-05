'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Loader2, OctagonAlert, RotateCcw, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AssessmentResult } from '@/components/check/AssessmentResult';
import { useApp } from '@/components/providers/AppProvider';
import { sampleText } from '@/lib/demo-scenarios';

export function ScamChecker({ initialText = '', autoRun = false, showSample = true, id = 'checker', embedded = false }) {
  const { language, t } = useApp();
  const [text, setText] = useState(initialText);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [running, setRunning] = useState(false);
  const hasAutoRun = useRef(false);

  const analyze = async (input) => {
    const value = input.trim();
    if (!value) {
      setError(t('check.error.empty'));
      return;
    }
    setError('');
    setResult(null);
    setRunning(true);
    try {
      const response = await fetch('/api/analyze/text', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: value, language, inputType: 'text' }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || !payload.success) {
        const code = payload?.error?.code;
        setError(code === 'VALIDATION_ERROR' && payload.error.message?.includes('long')
          ? t('check.error.long')
          : t('check.error.generic'));
        return;
      }
      setResult(payload.data?.analysis || payload.analysis || null);
      window.dispatchEvent(new CustomEvent('scamshield:analysis-complete'));
    } catch {
      setError(t('check.error.generic'));
    } finally {
      setRunning(false);
    }
  };

  useEffect(() => {
    if (autoRun && initialText && !hasAutoRun.current) {
      hasAutoRun.current = true;
      analyze(initialText);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoRun, initialText]);

  const inner = (
    <>
      <label htmlFor={`${id}-input`} className="sr-only">{t('check.title')}</label>
      <Textarea
        id={`${id}-input`}
        className="min-h-36 resize-y bg-background text-sm leading-relaxed"
        placeholder={t('check.placeholder')}
        value={text}
        onChange={(event) => setText(event.target.value)}
        maxLength={20000}
      />

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={() => analyze(text)} disabled={running}>
            {running ? <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> : <ArrowRight aria-hidden="true" className="h-4 w-4" />}
            {running ? t('check.running') : t('check.button')}
          </Button>
          {showSample && (
            <Button variant="outline" onClick={() => setText(sampleText)}>
              {t('hero.sample')}
            </Button>
          )}
          {(text || result) && (
            <Button
              variant="ghost"
              onClick={() => {
                setText('');
                setResult(null);
                setError('');
              }}
            >
              <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
              {t('check.clear')}
            </Button>
          )}
        </div>
        <span className="font-mono text-[11px] text-inkfaint tnum">
          {text.length} / 20000
        </span>
      </div>

      <p className="mt-3 text-xs leading-relaxed text-inkfaint">{t('check.limit')}</p>

      {error && (
        <Alert variant="destructive" className="mt-4">
          <OctagonAlert className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <AssessmentResult result={result} />
    </>
  );

  if (embedded) return <div>{inner}</div>;

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div>
          <CardTitle className="font-display text-lg">{t('check.title')}</CardTitle>
          <CardDescription className="mt-1">{t('check.subtitle')}</CardDescription>
        </div>
        <ShieldCheck aria-hidden="true" className="h-5 w-5 shrink-0 text-[var(--signal-safe)]" />
      </CardHeader>
      <CardContent>{inner}</CardContent>
    </Card>
  );
}
