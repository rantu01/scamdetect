'use client';

import { useState } from 'react';
import {
  Search, ShieldAlert, ShieldCheck, Copy, Barcode,
  AlertTriangle, Info,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { useApp } from '@/components/providers/AppProvider';
import { verifyBarcode, getBarcodeTips } from '@/lib/services/barcode';

export default function BarcodeVerifierPage() {
  const { language } = useApp();
  const lang = language === 'bn' ? 'bn' : 'en';
  const [barcode, setBarcode] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleVerify = async () => {
    if (!barcode.trim()) return;
    setLoading(true);
    try {
      const verification = verifyBarcode(barcode);
      setResult(verification);
    } catch {
      setResult(null);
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
          <p className="eyebrow">Security &amp; Privacy</p>
          <h1 className="section-title mt-2">Barcode Authenticity Verifier</h1>
          <p className="muted mt-2">
            Enter a product barcode to check it against known counterfeit patterns and GS1 prefixes.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="panel-hover h-full">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Barcode className="h-5 w-5 text-[var(--signal-safe)]" aria-hidden="true" />
                <CardTitle>Scan or Enter Barcode</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
                  Barcode number
                </label>
                <div className="relative">
                  <Input
                    type="text"
                    value={barcode}
                    onChange={(e) => setBarcode(e.target.value.replace(/\D/g, ''))}
                    placeholder="e.g. 8901234567890"
                    className="font-mono text-sm pr-10"
                    maxLength={14}
                  />
                  <Button
                    onClick={handleVerify}
                    disabled={loading || !barcode.trim()}
                    className="absolute right-2 top-2 h-8"
                  >
                    {loading ? (
                      <Search className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Search className="h-4 w-4" aria-hidden="true" />
                    )}
                  </Button>
                </div>
                <p className="text-[10px] text-inkfaint">
                  8–14 digits. No camera access required.
                </p>
              </div>

              {result && (
                <div className="space-y-3 pt-4 border-t border-border">
                  {result.valid === false || !result.status ? (
                    <Alert variant="destructive">
                      <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                      <AlertDescription>{result.error || 'Invalid barcode format.'}</AlertDescription>
                    </Alert>
                  ) : (
                    <>
                      <div className="flex items-baseline gap-2">
                        <Badge
                          variant={
                            result.status === 'likely_authentic'
                              ? 'default'
                              : result.status === 'suspicious'
                                ? 'destructive'
                                : 'secondary'
                          }
                        >
                          {result.status.replace('_', ' ')}
                        </Badge>
                        <span className="text-xs text-muted-foreground font-mono">
                          {result.barcode}
                        </span>
                      </div>

                      <div className="bg-secondary/40 rounded-lg p-3">
                        <p className="text-sm text-foreground">{result.reason}</p>
                        {result.prefix && (
                          <p className="text-[10px] text-inkfaint font-mono mt-1">
                            GS1 Prefix: {result.prefix}{result.brand ? ` · ${result.brand}` : ''}
                          </p>
                        )}
                      </div>

                      <p className="text-sm text-foreground">{result.recommendation}</p>
                    </>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="panel-hover h-full">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Info className="h-5 w-5 text-[var(--signal-safe)]" aria-hidden="true" />
                <CardTitle>Verification Tips</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3 text-sm text-muted-foreground">
                {getBarcodeTips().map((tip, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <ShieldCheck className="h-3.5 w-3.5 mt-0.5 shrink-0 text-emerald-500" aria-hidden="true" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
              <Separator className="my-4" />
              <div className="bg-amber-50/50 border border-amber-100 rounded-lg p-3">
                <p className="text-xs text-amber-800">
                  <AlertTriangle className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
                  This is a reference check, not a guarantee. Always buy from authorized retailers.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}
