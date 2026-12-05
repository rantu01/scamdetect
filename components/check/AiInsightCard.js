'use client';

import { ShieldAlert, Sparkles } from 'lucide-react';

export function AiInsightCard({ aiAssessment }) {
  if (!aiAssessment?.summary) return null;

  return (
    <div className="mt-4 rounded-xl border border-low/30 bg-low/5 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-low">
          <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
          Google AI Studio Insight
        </span>
        <div className="flex items-center gap-2 text-[0.7rem] text-inksoft">
          {aiAssessment.model && (
            <span className="rounded-full border border-line px-2 py-0.5 font-mono text-[0.65rem]">
              {aiAssessment.model}
            </span>
          )}
          {aiAssessment.confidence && <span>Confidence: {aiAssessment.confidence}</span>}
        </div>
      </div>

      <p className="mt-2 text-sm leading-relaxed text-ink">{aiAssessment.summary}</p>

      {Array.isArray(aiAssessment.riskSignals) && aiAssessment.riskSignals.length > 0 && (
        <ul className="mt-2.5 flex flex-wrap gap-1.5">
          {aiAssessment.riskSignals.map((cue, idx) => (
            <li key={idx} className="rounded-md border border-line bg-surface-1/50 px-2 py-0.5 text-xs text-inksoft">
              {cue}
            </li>
          ))}
        </ul>
      )}

      {aiAssessment.advice && (
        <p className="mt-2.5 flex items-start gap-2 text-xs leading-relaxed text-inksoft">
          <ShieldAlert aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-low" />
          <span>{aiAssessment.advice}</span>
        </p>
      )}

      {aiAssessment.note && <p className="faint mt-2 text-[0.68rem]">{aiAssessment.note}</p>}
    </div>
  );
}
