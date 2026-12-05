'use client';

import { ShieldAlert, Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export function AiInsightCard({ aiAssessment }) {
  if (!aiAssessment?.summary) return null;

  return (
    <div className="rounded-lg border border-border bg-secondary/50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-wider text-foreground">
          <Sparkles aria-hidden="true" className="h-3.5 w-3.5 text-[var(--signal-safe)]" />
          AI Context Summary
        </span>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          {aiAssessment.model && (
            <Badge variant="outline" className="font-mono text-[11px]">
              {aiAssessment.model}
            </Badge>
          )}
          {aiAssessment.confidence && (
            <span className="font-mono text-[11px]">Confidence: {aiAssessment.confidence}</span>
          )}
        </div>
      </div>

      <p className="mt-2.5 text-sm leading-relaxed text-foreground">{aiAssessment.summary}</p>

      {Array.isArray(aiAssessment.riskSignals) && aiAssessment.riskSignals.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {aiAssessment.riskSignals.map((cue, idx) => (
            <li key={idx}>
              <Badge variant="secondary" className="h-auto whitespace-normal py-1 font-normal leading-relaxed">
                {cue}
              </Badge>
            </li>
          ))}
        </ul>
      )}

      {aiAssessment.advice && (
        <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
          <ShieldAlert aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--signal-caution)]" />
          <span>{aiAssessment.advice}</span>
        </p>
      )}

      {aiAssessment.note && (
        <p className="mt-2.5 font-mono text-[11px] text-inkfaint">{aiAssessment.note}</p>
      )}
    </div>
  );
}
