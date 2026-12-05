'use client';

import { useState } from 'react';
import { Image as ImageIcon, Loader2, OctagonAlert, ScanSearch } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { AssessmentResult } from '@/components/check/AssessmentResult';
import { useApp } from '@/components/providers/AppProvider';

function HighlightedText({ text, phrases = [] }) {
  const unique = [...new Set(phrases.filter(Boolean))].sort((a, b) => b.length - a.length);
  if (!unique.length) return <p className="whitespace-pre-wrap">{text}</p>;
  const pattern = new RegExp(`(${unique.map((value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'giu');
  const parts = text.split(pattern);
  return (
    <p className="whitespace-pre-wrap">
      {parts.map((part, index) => unique.some((value) => value.toLowerCase() === part.toLowerCase())
        ? <mark key={index} className="rounded bg-[var(--signal-caution-bg)] px-1 text-[var(--signal-caution)]">{part}</mark>
        : <span key={index}>{part}</span>)}
    </p>
  );
}

export function ImageChecker({ embedded = false }) {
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
      window.dispatchEvent(new CustomEvent('scamshield:analysis-complete'));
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
      window.dispatchEvent(new CustomEvent('scamshield:analysis-complete'));
    } catch {
      setError(t('check.error.generic'));
    } finally {
      setRunning(false);
    }
  }

  const extraBody = extracted ? (
    <div>
      <h4 className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
        {t('image.extracted')}
      </h4>
      <div className="mt-2 max-h-52 overflow-y-auto rounded-lg border border-border bg-secondary/40 p-3 font-mono text-xs leading-relaxed">
        <HighlightedText text={extracted} phrases={phrases} />
      </div>
    </div>
  ) : null;

  const inner = (
    <>
      <label htmlFor="screenshot" className="block text-xs font-medium text-muted-foreground">
        {t('image.upload')}
      </label>
      <Input
        id="screenshot"
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={(event) => setFile(event.target.files?.[0] || null)}
        className="mt-1.5 h-auto cursor-pointer py-2 file:mr-3 file:rounded-md file:border-0 file:bg-secondary file:px-3 file:py-1 file:text-xs file:font-medium file:text-foreground"
      />

      <div className="mt-3 flex flex-wrap gap-2">
        <Button onClick={analyzeImage} disabled={running || !file}>
          {running ? <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> : <ScanSearch aria-hidden="true" className="h-4 w-4" />}
          {t('image.button')}
        </Button>
        <Button variant="outline" onClick={() => setShowManual((value) => !value)}>
          {t('image.manualAnalyze')}
        </Button>
        {result && (
          <Button variant="ghost" onClick={() => setConfirming(true)}>
            {t('check.clear')}
          </Button>
        )}
      </div>

      {showManual && (
        <div className="mt-4 rounded-lg border border-border bg-secondary/40 p-4">
          <p className="text-sm font-medium text-[var(--signal-caution)]">{t('image.manual')}</p>
          <label htmlFor="manual-ocr" className="sr-only">{t('image.extracted')}</label>
          <Textarea
            id="manual-ocr"
            className="mt-3 min-h-28 bg-background"
            value={manualText}
            onChange={(event) => setManualText(event.target.value)}
            placeholder={t('check.placeholder')}
          />
          <Button className="mt-3" onClick={analyzeManual} disabled={running || !manualText.trim()}>
            {t('image.manualAnalyze')}
          </Button>
        </div>
      )}

      {error && (
        <Alert variant="destructive" className="mt-4">
          <OctagonAlert className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <p className="mt-3 text-xs leading-relaxed text-inkfaint">{t('check.limit')}</p>

      <AssessmentResult result={result} extraBody={extraBody} />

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
    </>
  );

  if (embedded) return <div>{inner}</div>;

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div>
          <CardTitle className="font-display text-lg">{t('image.title')}</CardTitle>
          <CardDescription className="mt-1">{t('image.subtitle')}</CardDescription>
        </div>
        <ImageIcon aria-hidden="true" className="h-5 w-5 shrink-0 text-[var(--signal-safe)]" />
      </CardHeader>
      <CardContent>{inner}</CardContent>
    </Card>
  );
}
