'use client';

import { useState } from 'react';
import { Image as ImageIcon, Loader2, ScanSearch } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { AiInsightCard } from '@/components/check/AiInsightCard';
import { useApp } from '@/components/providers/AppProvider';

function HighlightedText({ text, phrases = [] }) {
  const unique = [...new Set(phrases.filter(Boolean))].sort((a, b) => b.length - a.length);
  if (!unique.length) return <p className="whitespace-pre-wrap">{text}</p>;
  const pattern = new RegExp(`(${unique.map((value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'giu');
  const parts = text.split(pattern);
  return (
    <p className="whitespace-pre-wrap">
      {parts.map((part, index) => unique.some((value) => value.toLowerCase() === part.toLowerCase())
        ? <mark key={index} className="rounded bg-mid/25 px-0.5 text-ink">{part}</mark>
        : <span key={index}>{part}</span>)}
    </p>
  );
}

export function ImageChecker() {
  const { language, t } = useApp();
  const [file, setFile] = useState(null);
  const [manualText, setManualText] = useState('');
  const [showManual, setShowManual] = useState(false);
  const [result, setResult] = useState(null);
  const [extracted, setExtracted] = useState('');
  const [phrases, setPhrases] = useState([]);
  const [error, setError] = useState('');
  const [running, setRunning] = useState(false);
  const [confirming, setConfirming] = useState(false);

  async function analyzeImage() {
    if (!file) {
      setError(t('image.upload'));
      return;
    }
    setRunning(true);
    setError('');
    setResult(null);
    try {
      const form = new FormData();
      form.append('image', file);
      form.append('language', language);
      const response = await fetch('/api/analyze/image', { method: 'POST', body: form });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (payload?.error?.code === 'OCR_UNAVAILABLE') {
          setShowManual(true);
          setError(t('image.manual'));
          return;
        }
        setError(payload?.error?.message || t('check.error.generic'));
        return;
      }
      setExtracted(payload.data.extractedText || '');
      setPhrases(payload.data.suspiciousPhrases || []);
      setResult(payload.data.analysis);
      window.dispatchEvent(new CustomEvent('scamsathi:analysis-complete'));
    } catch {
      setError(t('check.error.generic'));
    } finally {
      setRunning(false);
    }
  }

  async function analyzeManual() {
    if (!manualText.trim()) return;
    setRunning(true);
    setError('');
    try {
      const response = await fetch('/api/analyze/text', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: manualText, language, inputType: 'image' }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || !payload.success) {
        setError(payload?.error?.message || t('check.error.generic'));
        return;
      }
      setExtracted(manualText);
      setPhrases(payload.data.analysis.detectedSignals.map((signal) => signal.evidence).filter(Boolean));
      setResult(payload.data.analysis);
      setShowManual(false);
      window.dispatchEvent(new CustomEvent('scamsathi:analysis-complete'));
    } catch {
      setError(t('check.error.generic'));
    } finally {
      setRunning(false);
    }
  }

  const tone = result?.riskLevel === 'critical' || result?.riskLevel === 'high'
    ? 'high' : result?.riskLevel === 'medium' ? 'mid' : 'low';

  return (
    <div className="panel p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">{t('image.title')}</h2>
          <p className="muted mt-1 text-xs leading-relaxed">{t('image.subtitle')}</p>
        </div>
        <ImageIcon aria-hidden="true" className="h-5 w-5 shrink-0 text-low" />
      </div>

      <label htmlFor="screenshot" className="mt-4 block text-xs font-medium text-inksoft">{t('image.upload')}</label>
      <input
        id="screenshot"
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={(event) => setFile(event.target.files?.[0] || null)}
        className="field mt-1.5 file:mr-3 file:rounded-md file:border-0 file:bg-low/15 file:px-3 file:py-1 file:text-low"
      />

      <div className="mt-3 flex flex-wrap gap-2">
        <Button onClick={analyzeImage} disabled={running || !file}>
          {running ? <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> : <ScanSearch aria-hidden="true" className="h-4 w-4" />}
          {t('image.button')}
        </Button>
        <Button variant="outline" onClick={() => setShowManual((value) => !value)}>{t('image.manualAnalyze')}</Button>
        {result && <Button variant="quiet" onClick={() => setConfirming(true)}>{t('check.clear')}</Button>}
      </div>

      {showManual && (
        <div className="mt-4 rounded-xl border border-line bg-surface-1/40 p-4">
          <p className="text-sm text-mid">{t('image.manual')}</p>
          <label htmlFor="manual-ocr" className="sr-only">{t('image.extracted')}</label>
          <textarea id="manual-ocr" className="field mt-3 min-h-28" value={manualText}
            onChange={(event) => setManualText(event.target.value)} placeholder={t('check.placeholder')} />
          <Button className="mt-3" onClick={analyzeManual} disabled={running || !manualText.trim()}>
            {t('image.manualAnalyze')}
          </Button>
        </div>
      )}

      {error && <p role="alert" className="mt-4 rounded-lg border border-high/40 bg-high/10 px-3 py-2 text-sm text-high">{error}</p>}
      <p className="faint mt-3 text-[0.7rem] leading-relaxed">{t('check.limit')}</p>

      {result && (
        <div className="mt-5 border-t border-line pt-5" aria-live="polite">
          <div className="flex items-start justify-between gap-4">
            <div><p className="eyebrow">{t('check.result')}</p><h3 className="mt-1 text-lg font-semibold">{result.summary}</h3></div>
            <div className="text-right">
              <span className={`tnum text-3xl font-bold ${tone === 'high' ? 'text-high' : tone === 'mid' ? 'text-mid' : 'text-low'}`}>{result.riskScore}</span>
              <span className="faint text-xs"> /100</span>
              <div className="mt-1"><Badge tone={tone}>{result.riskLevel}</Badge></div>
            </div>
          </div>
          <p className="muted mt-3 text-sm leading-relaxed">{result.explanation}</p>
          <AiInsightCard aiAssessment={result.aiAssessment} />

          {extracted && (
            <div className="mt-4">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-inksoft">{t('image.extracted')}</h4>
              <div className="mt-2 max-h-52 overflow-y-auto rounded-lg border border-line bg-surface-1/40 p-3 text-sm leading-relaxed">
                <HighlightedText text={extracted} phrases={phrases} />
              </div>
            </div>
          )}

          <h4 className="mt-5 text-xs font-semibold uppercase tracking-wider text-inksoft">{t('check.recommendations')}</h4>
          <ol className="muted mt-2 space-y-1.5 text-sm leading-relaxed">
            {result.recommendations.map((item, index) => <li key={index}>{index + 1}. {item}</li>)}
          </ol>
        </div>
      )}

      <ConfirmDialog
        open={confirming}
        title="Clear this result?"
        description="The uploaded image and displayed result will be removed from this screen."
        confirmLabel="Clear"
        onCancel={() => setConfirming(false)}
        onConfirm={() => {
          setFile(null);
          setManualText('');
          setResult(null);
          setExtracted('');
          setPhrases([]);
          setError('');
          setConfirming(false);
        }}
      />
    </div>
  );
}
