'use client';

import { useState } from 'react';
import { Check, Copy, OctagonAlert, ShieldAlert, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { RiskBadge } from '@/components/ui/risk-badge';
import { NumberTicker } from '@/components/ui/number-ticker';
import { AnimatedList } from '@/components/ui/animated-list';
import { AiInsightCard } from '@/components/check/AiInsightCard';
import { useApp } from '@/components/providers/AppProvider';
import { cn } from '@/lib/utils';

export function AssessmentResult({ result, extraHeader = null, extraBody = null }) {
  const { language, t, toast } = useApp();
  const [copied, setCopied] = useState(false);

  if (!result) return null;

  const level = String(result.riskLevel || 'low').toLowerCase();
  const isDanger = level === 'critical' || level === 'high';
  const isCaution = level === 'medium' || level === 'mid';

  const scoreColorClass = isDanger
    ? 'text-[var(--signal-danger)]'
    : isCaution
      ? 'text-[var(--signal-caution)]'
      : 'text-[var(--signal-safe)]';

  const progressColorClass = isDanger
    ? '[&_[data-slot=progress-indicator]]:bg-[var(--signal-danger)]'
    : isCaution
      ? '[&_[data-slot=progress-indicator]]:bg-[var(--signal-caution)]'
      : '[&_[data-slot=progress-indicator]]:bg-[var(--signal-safe)]';

  async function copySummary() {
    const lines = [
      `ScamShield Assessment — ${result.riskScore}/100 (${result.riskLevel})`,
      result.summary,
      result.explanation,
      result.recommendations?.length
        ? `Recommendations:\n${result.recommendations.map((r, i) => `${i + 1}. ${r}`).join('\n')}`
        : '',
    ].filter(Boolean);

    try {
      await navigator.clipboard.writeText(lines.join('\n\n'));
      setCopied(true);
      toast('Assessment copied to clipboard.', 'success');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast('Could not copy automatically.', 'error');
    }
  }

  const signals = result.detectedSignals || [];
  // AnimatedList reverses the visible slice; passing reversed list reveals highest-priority items cleanly top-to-bottom.
  const staggeredSignals = [...signals].reverse();

  return (
    <div className="mt-6 space-y-5 border-t border-border pt-6" aria-live="polite">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="eyebrow">{t('check.result')}</p>
          <h3 className="mt-1 font-display text-xl font-semibold leading-snug text-foreground">
            {result.summary}
          </h3>
        </div>

        <div className="flex flex-col items-end gap-1.5">
          <div className="flex items-baseline gap-1 font-mono">
            <NumberTicker
              value={Number(result.riskScore || 0)}
              className={cn('text-4xl font-semibold tracking-tight', scoreColorClass)}
            />
            <span className="text-xs text-muted-foreground">/100</span>
          </div>
          <RiskBadge level={result.riskLevel} />
        </div>
      </div>

      <Progress
        value={Math.min(100, Math.max(0, Number(result.riskScore || 0)))}
        className={cn('w-full', progressColorClass)}
        aria-label={`Risk score ${result.riskScore} out of 100`}
      />

      {extraHeader}

      <p className="text-sm leading-relaxed text-muted-foreground">{result.explanation}</p>

      {extraBody}

      <AiInsightCard aiAssessment={result.aiAssessment} />

      <Separator />

      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <h4 className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
            {t('check.signals')}
          </h4>
          {signals.length > 0 ? (
            <AnimatedList delay={140} className="mt-3 items-stretch gap-2.5">
              {staggeredSignals.map((signal, index) => {
                const sigName = language === 'bn' && signal.nameBn ? signal.nameBn : signal.name;
                const sigDesc = language === 'bn' && signal.descriptionBn ? signal.descriptionBn : signal.description;
                return (
                  <div
                    key={`${signal.ruleId || signal.name}-${index}`}
                    className="rounded-lg border border-border bg-card p-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-foreground">{sigName}</span>
                      <RiskBadge level={signal.severity} />
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{sigDesc}</p>
                    {signal.evidence && (
                      <p className="mt-2 break-all rounded bg-secondary px-2 py-1 font-mono text-[11px] text-foreground">
                        {signal.evidence}
                      </p>
                    )}
                  </div>
                );
              })}
            </AnimatedList>
          ) : (
            <Alert className="mt-3">
              <ShieldCheck className="h-4 w-4 text-[var(--signal-safe)]" />
              <AlertTitle className="text-xs font-medium">{t('check.empty.signals')}</AlertTitle>
              <AlertDescription className="text-xs">
                {t('check.limit')}
              </AlertDescription>
            </Alert>
          )}
        </div>

        <div>
          <h4 className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
            {t('check.recommendations')}
          </h4>
          <ol className="mt-3 space-y-2.5">
            {result.recommendations?.map((item, index) => (
              <li
                key={index}
                className="flex gap-2.5 rounded-lg border border-border bg-secondary/40 p-3 text-sm leading-relaxed text-foreground"
              >
                {isDanger ? (
                  <OctagonAlert aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[var(--signal-danger)]" />
                ) : (
                  <ShieldAlert aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[var(--signal-caution)]" />
                )}
                <span>{item}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <p className="font-mono text-[11px] text-inkfaint">
          {result.confidence ? `Confidence: ${result.confidence}` : 'Heuristic'} · {result.category} · {result.language}
        </p>
        <Button variant="outline" size="sm" onClick={copySummary}>
          {copied ? <Check className="h-3.5 w-3.5 text-[var(--signal-safe)]" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? 'Copied' : 'Copy summary'}
        </Button>
      </div>
    </div>
  );
}
