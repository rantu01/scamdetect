'use client';

import { useState, useCallback } from 'react';
import {
  Lock, ShieldCheck, Copy, ArrowRight, RotateCcw, AlertCircle,
  CheckCircle2, Battery, Key,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { useApp } from '@/components/providers/AppProvider';
import { analyzePassword, generatePassword } from '@/lib/services/password';

const STRENGTH_COLORS = {
  empty: 'text-inkfaint',
  'very-weak': 'text-destructive',
  weak: 'text-orange-500',
  fair: 'text-amber-500',
  good: 'text-emerald-500',
  strong: 'text-green-500',
};

const STRENGTH_LABELS = {
  empty: { en: 'Enter a password', bn: 'একটি পাসওয়ার্ড লিখুন' },
  'very-weak': { en: 'Very Weak', bn: 'খুব দুর্বল' },
  weak: { en: 'Weak', bn: 'দুর্বল' },
  fair: { en: 'Fair', bn: 'মাঝারি' },
  good: { en: 'Good', bn: 'ভালো' },
  strong: { en: 'Strong', bn: 'শক্তিশালী' },
};

export default function PasswordAnalyzerPage() {
  const { language, t, toast } = useApp();
  const [password, setPassword] = useState('');
  const [analysis, setAnalysis] = useState(null);
  const [generatedPassword, setGeneratedPassword] = useState('');
  const [showGenerated, setShowGenerated] = useState(false);
  const [options, setOptions] = useState({
    length: 16,
    includeLower: true,
    includeUpper: true,
    includeDigit: true,
    includeSymbol: true,
  });

  const lang = language === 'bn' ? 'bn' : 'en';

  const handlePasswordChange = useCallback((value) => {
    setPassword(value);
    if (!value.trim()) {
      setAnalysis(null);
      return;
    }
    setAnalysis(analyzePassword(value));
  }, []);

  const handleGenerate = useCallback(() => {
    try {
      const pwd = generatePassword(options);
      setGeneratedPassword(pwd);
      setShowGenerated(true);
    } catch {
      toast('Could not generate password.', 'error');
    }
  }, [options, toast]);

  const handleCopy = useCallback(async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      toast('Copied to clipboard.', 'success');
    } catch {
      toast('Could not copy.', 'error');
    }
  }, [toast]);

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:py-12">
      <div className="space-y-6">
        <div>
          <p className="eyebrow">Security &amp; Privacy</p>
          <h1 className="section-title mt-2">Password Strength Analyzer</h1>
          <p className="muted mt-2">
            Analyze password strength locally in your browser. No password is ever sent to our servers.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Analyzer Panel */}
          <Card className="panel-hover h-full">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Lock className="h-5 w-5 text-[var(--signal-safe)]" aria-hidden="true" />
                <CardTitle>Analyze Your Password</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Password to analyze
                </label>
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => handlePasswordChange(e.target.value)}
                  placeholder="Type your password here…"
                  className="font-mono text-sm"
                />
                <p className="text-[10px] text-inkfaint">
                  100% client-side — nothing leaves this page
                </p>
              </div>

              {analysis && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-inkfaint">Strength</span>
                    <Badge
                      variant={analysis.score >= 60 ? 'default' : analysis.score >= 40 ? 'secondary' : 'destructive'}
                      className="font-mono text-xs uppercase tracking-wider"
                    >
                      {analysis.strength}
                    </Badge>
                  </div>
                  <div className="w-full bg-secondary/30 rounded-full h-2">
                    <div
                      className={`h-2 rounded-full transition-all duration-500 ${
                        STRENGTH_COLORS[analysis.strength] === 'text-green-500'
                          ? 'bg-green-500'
                          : STRENGTH_COLORS[analysis.strength] === 'text-emerald-500'
                            ? 'bg-emerald-500'
                            : STRENGTH_COLORS[analysis.strength] === 'text-amber-500'
                              ? 'bg-amber-500'
                              : STRENGTH_COLORS[analysis.strength] === 'text-orange-500'
                                ? 'bg-orange-500'
                                : 'bg-destructive'
                      }`}
                      style={{ width: `${analysis.score}%` }}
                    ></div>
                  </div>
                  <div className="flex items-baseline gap-1">
                    <span className={`font-mono font-semibold ${STRENGTH_COLORS[analysis.strength]}`}>
                      {analysis.score}/100
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {STRENGTH_LABELS[analysis.strength]?.[lang] || analysis.strength}
                      · {analysis.crackTime} to crack
                    </span>
                  </div>

                  {analysis.issues.length > 0 && (
                    <div className="space-y-1">
                      <p className="text-[10px] font-medium text-destructive uppercase tracking-wider">
                        Issues to fix
                      </p>
                      <ul className="text-xs space-y-1 text-destructive/70 list-disc list-inside">
                        {analysis.issues.map((issue, i) => (
                          <li key={i}>{issue}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {analysis.suggestions.length > 0 && (
                    <div className="space-y-1">
                      <p className="text-[10px] font-medium text-emerald-600 uppercase tracking-wider">
                        Suggestions
                      </p>
                      <ul className="text-xs space-y-1 text-emerald-600/70 list-disc list-inside">
                        {analysis.suggestions.map((s, i) => (
                          <li key={i}>{s}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Generator Panel */}
          <Card className="panel-hover h-full">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Key className="h-5 w-5 text-[var(--signal-safe)]" aria-hidden="true" />
                <CardTitle>Generate Secure Password</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Length
                </label>
                <input
                  type="range"
                  min="8"
                  max="64"
                  value={options.length}
                  onChange={(e) => setOptions({ ...options, length: Number(e.target.value) })}
                  className="w-full accent-primary"
                />
                <div className="flex justify-between text-[10px] text-inkfaint font-mono">
                  <span>8</span>
                  <span>{options.length}</span>
                  <span>64</span>
                </div>
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                <label className="flex items-center gap-2 cursor-pointer text-sm">
                  <input
                    type="checkbox"
                    checked={options.includeLower}
                    onChange={(e) => setOptions({ ...options, includeLower: e.target.checked })}
                    className="accent-primary"
                  />
                  Lowercase
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-sm">
                  <input
                    type="checkbox"
                    checked={options.includeUpper}
                    onChange={(e) => setOptions({ ...options, includeUpper: e.target.checked })}
                    className="accent-primary"
                  />
                  Uppercase
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-sm">
                  <input
                    type="checkbox"
                    checked={options.includeDigit}
                    onChange={(e) => setOptions({ ...options, includeDigit: e.target.checked })}
                    className="accent-primary"
                  />
                  Numbers
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-sm">
                  <input
                    type="checkbox"
                    checked={options.includeSymbol}
                    onChange={(e) => setOptions({ ...options, includeSymbol: e.target.checked })}
                    className="accent-primary"
                  />
                  Symbols
                </label>
              </div>

              <Button
                onClick={handleGenerate}
                className="w-full"
                disabled={!options.includeLower && !options.includeUpper && !options.includeDigit && !options.includeSymbol}
              >
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
                Generate Password
              </Button>

              {showGenerated && generatedPassword && (
                <div className="space-y-3 pt-2 border-t border-border">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-inkfaint">Generated</span>
                    <Button variant="outline" size="sm" onClick={() => handleCopy(generatedPassword)}>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                  <div className="flex items-center gap-2 bg-secondary/40 rounded-lg p-3">
                    <span className="font-mono text-sm font-semibold break-all flex-1">
                      {generatedPassword}
                    </span>
                    <Button variant="ghost" size="sm" onClick={handleGenerate}>
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                  <p className="text-[10px] text-inkfaint">
                    Generated securely in your browser using Web Crypto API.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}
