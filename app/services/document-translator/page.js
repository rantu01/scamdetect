'use client';

import { useState } from 'react';
import {
  BookOpen, Languages, Copy, ArrowRight, RefreshCw,
  FileText, AlertTriangle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useApp } from '@/components/providers/AppProvider';
import { translateText, getSupportedLanguages } from '@/lib/services/translate';

const LANG_LABELS = {
  en: { name: 'English', native: 'English' },
  bn: { name: 'Bengali', native: 'বাংলা' },
};

export default function DocumentTranslatorPage() {
  const { toast } = useApp();
  const [sourceLang, setSourceLang] = useState('en');
  const [targetLang, setTargetLang] = useState('bn');
  const [inputText, setInputText] = useState('');
  const [translated, setTranslated] = useState('');
  const [loading, setLoading] = useState(false);
  const [aiPowered, setAIPowered] = useState(false);

  const handleSwap = () => {
    setSourceLang(sourceLang === 'en' ? 'bn' : 'en');
    setTargetLang(targetLang === 'en' ? 'bn' : 'en');
    // Swap text content
    const currentInput = inputText;
    const currentOutput = translated;
    setInputText(currentOutput);
    setTranslated(currentInput);
  };

  const handleTranslate = async () => {
    if (!inputText.trim()) return;
    setLoading(true);
    try {
      const result = await translateText(inputText, sourceLang, targetLang);
      setTranslated(result.translatedText);
      setAIPowered(result.aiPowered);
    } catch {
      toast('Translation failed. Please try again.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {}
  };

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:py-12">
      <div className="space-y-6">
        <div>
          <p className="eyebrow">Community &amp; Daily Life</p>
          <h1 className="section-title mt-2">Document Translator</h1>
          <p className="muted mt-2">
            Translate text between Bangla and English. Powered by AI when available.
          </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Languages className="h-5 w-5 text-[var(--signal-safe)]" aria-hidden="true" />
                <span className="font-medium text-sm">Source</span>
              </div>
              <Button variant="outline" size="sm" onClick={handleSwap} className="h-8">
                <ArrowRight className="h-4 w-4 rotate-180" aria-hidden="true" />
              </Button>
            </div>
            <select
              value={sourceLang}
              onChange={(e) => setSourceLang(e.target.value)}
              className="field w-full h-9 py-1.5 text-sm bg-background border border-border rounded-md"
            >
              {getSupportedLanguages().map((l) => (
                <option key={l.code} value={l.code}>{l.name}</option>
              ))}
            </select>
            <Textarea
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Paste text to translate…"
              className="mt-2 min-h-32 font-mono text-sm"
              maxLength={5000}
            />
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-[var(--signal-safe)]" aria-hidden="true" />
                <span className="font-medium text-sm">Translation</span>
              </div>
              <Button variant="outline" size="sm" onClick={() => handleCopy(translated)} disabled={!translated || loading}>
                <Copy className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
            <select
              value={targetLang}
              onChange={(e) => setTargetLang(e.target.value)}
              className="field w-full h-9 py-1.5 text-sm bg-background border border-border rounded-md"
            >
              {getSupportedLanguages().map((l) => (
                <option key={l.code} value={l.code}>{l.name}</option>
              ))}
            </select>
            <div className="relative mt-2">
              <Textarea
                value={translated}
                readOnly
                placeholder="Translation will appear here…"
                className="mt-2 min-h-32 font-mono text-sm bg-secondary/30"
              />
              {loading && (
                <div className="absolute right-2 top-2 h-8 flex items-center">
                  <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
                </div>
              )}
            </div>
            {aiPowered && (
              <div className="flex items-center gap-1 mt-1">
                <span className="text-[10px] text-emerald-600 font-mono">AI-powered</span>
              </div>
            )}
          </div>
        </div>

        <div className="mt-4 flex items-center gap-2">
          <Button onClick={handleTranslate} disabled={loading || !inputText.trim()} className="w-full lg:w-auto">
            {loading ? <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" /> : <ArrowRight className="h-4 w-4" aria-hidden="true" />}
            Translate
          </Button>
        </div>

        <div className="bg-amber-50/50 border border-amber-100 rounded-lg p-3">
          <div className="flex items-start gap-2">
            <AlertTriangle className="h-3.5 w-3.5 mt-0.5 text-amber-600" aria-hidden="true" />
            <p className="text-xs text-amber-800">
              AI translation is provided on a best-effort basis. For legal or official documents,
              always verify with a qualified translator.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
