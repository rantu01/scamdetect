'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Loader2, RotateCcw, ShieldAlert, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { AiInsightCard } from '@/components/check/AiInsightCard';
import { useApp } from '@/components/providers/AppProvider';
import { sampleText } from '@/lib/demo-scenarios';

const levelTone = (level) => {
  if (level === 'critical' || level === 'high') return 'high';
  if (level === 'medium' || level === 'mid') return 'mid';
  return 'low';
};

export function ScamChecker({ initialText = '', autoRun = false, showSample = true, id = 'checker' }) {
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
      window.dispatchEvent(new CustomEvent('scamsathi:analysis-complete'));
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
    // Only run once per mounted checker; language changes should not rerun it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoRun, initialText]);

  const tone = result ? levelTone(result.riskLevel) : 'low';

  return (
    <div className="panel p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">{t('check.title')}</h2>
          <p className="muted mt-1 text-xs leading-relaxed">{t('check.subtitle')}</p>
        </div>
        <ShieldCheck aria-hidden="true" className="h-5 w-5 shrink-0 text-low" />
      </div>

      <label htmlFor={`${id}-input`} className="sr-only">{t('check.title')}</label>
      <textarea
        id={`${id}-input`}
        className="field mt-4 min-h-36 resize-y"
        placeholder={t('check.placeholder')}
        value={text}
        onChange={(event) => setText(event.target.value)}
        maxLength={20000}
      />

      <div className="mt-3 flex flex-wrap items-center gap-2">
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
            variant="quiet"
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

      <p className="faint mt-3 text-[0.7rem] leading-relaxed">{t('check.limit')}</p>

      {error && (
        <p role="alert" className="mt-4 rounded-lg border border-high/40 bg-high/10 px-3 py-2 text-sm text-high">
          {error}
        </p>
      )}

      {result && (
        <div className="mt-5 border-t border-line pt-5" aria-live="polite">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="eyebrow">{t('check.result')}</p>
              <h3 className="mt-1 text-lg font-semibold">{result.summary}</h3>
            </div>
            <div className="text-right">
              <span className={`tnum text-3xl font-bold ${tone === 'high' ? 'text-high' : tone === 'mid' ? 'text-mid' : 'text-low'}`}>
                {result.riskScore}
              </span>
              <span className="faint text-xs"> /100</span>
              <div className="mt-1"><Badge tone={tone}>{result.riskLevel}</Badge></div>
            </div>
          </div>

          <p className="muted mt-3 text-sm leading-relaxed">{result.explanation}</p>
          <AiInsightCard aiAssessment={result.aiAssessment} />

          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-inksoft">{t('check.signals')}</h4>
              {result.detectedSignals?.length ? (
                <ul className="mt-2 space-y-2">
                  {result.detectedSignals.map((signal, index) => (
                    <li key={`${signal.name}-${index}`} className="rounded-lg border border-line bg-surface-1/40 px-3 py-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium">{signal.name}</span>
                        <Badge tone={signal.severity === 'high' || signal.severity === 'critical' ? 'high' : signal.severity === 'medium' ? 'mid' : 'low'}>
                          {signal.severity}
                        </Badge>
                      </div>
                      <p className="muted mt-1 text-xs leading-relaxed">{signal.description}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="faint mt-2 text-xs">{t('check.empty.signals')}</p>
              )}
            </div>
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-inksoft">{t('check.recommendations')}</h4>
              <ol className="mt-2 space-y-2">
                {result.recommendations?.map((item, index) => (
                  <li key={index} className="flex gap-2 text-sm leading-relaxed">
                    <ShieldAlert aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-low" />
                    <span>{item}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
          {result.confidence && (
            <p className="faint mt-4 text-[0.7rem]">Confidence: {result.confidence} · {result.category} · {result.language}</p>
          )}
        </div>
      )}
    </div>
  );
}
