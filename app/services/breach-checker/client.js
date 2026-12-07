'use client';

import { useState } from 'react';
import {
  ShieldAlert, ShieldCheck, Mail, Phone, Copy,
  AlertTriangle, AlertCircle, RefreshCw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { useApp } from '@/components/providers/AppProvider';

// Local reference dataset of known breach indicators (for demo purposes)
// In production, this would query breach databases via k-anonymity API
const BREACH_REFERENCE = {
  'example@breached.com': [
    { name: 'Example Data Co.', date: '2023-05-15', type: 'Email + Password' },
  ],
  'test@compromised.net': [
    { name: 'Test Service Inc.', date: '2022-11-20', type: 'Email + Phone' },
  ],
};

export function BreachCheckerClient() {
  const { language, toast } = useApp();
  const [query, setQuery] = useState('');
  const [queryType, setQueryType] = useState('email');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleCheck = async () => {
    if (!query.trim()) return;
    setLoading(true);
    try {
      // Simulate API delay
      await new Promise((r) => setTimeout(r, 800));
      const normalized = query.trim().toLowerCase();
      const breaches = BREACH_REFERENCE[normalized] || [];
      setResult({
        query,
        queryType,
        breached: breaches.length > 0,
        breaches,
        checkedAt: new Date().toISOString(),
      });
    } catch {
      toast('Check failed. Please try again.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      toast('Copied to clipboard.', 'success');
    } catch {}
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow">Security &amp; Privacy</p>
        <h1 className="section-title mt-2">Data Breach Checker</h1>
        <p className="muted mt-2">
          Check if your email or phone number appeared in known data breaches.
        </p>
      </div>

      <div className="max-w-lg">
        <Card className="panel-hover">
          <CardHeader>
            <CardTitle className="text-sm font-medium">Check for Breaches</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
                Check by
              </label>
              <div className="flex gap-2">
                <Button
                  variant={queryType === 'email' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setQueryType('email')}
                >
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  Email
                </Button>
                <Button
                  variant={queryType === 'phone' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setQueryType('phone')}
                >
                  <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                  Phone
                </Button>
              </div>
            </div>
            <div className="space-y-3">
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
                {queryType === 'email' ? 'Email Address' : 'Phone Number'}
              </label>
              <Input
                type={queryType === 'email' ? 'email' : 'tel'}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={queryType === 'email' ? 'you@example.com' : '+880 1XXX XXXXXX'}
              />
            </div>
            <Button onClick={handleCheck} disabled={loading || !query.trim()} className="w-full">
              {loading ? <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" /> : <ShieldAlert className="h-4 w-4" aria-hidden="true" />}
              Check Now
            </Button>
          </CardContent>
        </Card>

        {result && (
          <div className="mt-4">
            <Card className="panel-hover">
              <CardHeader className="pb-3 flex items-center justify-between">
                <CardTitle className="text-sm font-medium">Results for {result.query}</CardTitle>
                <Badge variant={result.breached ? 'destructive' : 'default'}>
                  {result.breached ? 'BREACHED' : 'SAFE'}
                </Badge>
              </CardHeader>
              <CardContent className="space-y-3">
                {!result.breached && (
                  <div className="flex items-center gap-2 p-4 bg-emerald-50/50 rounded-lg">
                    <ShieldCheck className="h-5 w-5 text-emerald-600" aria-hidden="true" />
                    <p className="text-sm text-emerald-700">
                      No known breaches found for this {result.queryType}.
                    </p>
                  </div>
                )}
                {result.breached && result.breaches.length > 0 && (
                  <div className="p-4 bg-destructive/50 rounded-lg">
                    <p className="text-sm text-destructive mb-2">
                      Found {result.breaches.length} breach record(s) for this {result.queryType}.
                    </p>
                    <ul className="space-y-2 text-xs text-destructive/70">
                      {result.breaches.map((b, i) => (
                        <li key={i} className="flex gap-2">
                          <AlertCircle className="h-3.5 w-3.5 shrink-0 text-destructive" aria-hidden="true" />
                          <div>
                            <div className="font-medium text-sm">{b.name}</div>
                            <div className="text-[10px] text-inkfaint">
                              {b.type} · {b.date}
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-3 pt-3 border-t border-destructive/20">
                      <p className="text-xs text-destructive/70">
                        Recommended actions: Change passwords, enable 2FA, monitor accounts for unusual activity.
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        <Separator className="my-6" />
        <div className="bg-amber-50/50 border border-amber-100 rounded-lg p-3">
          <div className="flex items-start gap-2">
            <AlertTriangle className="h-3.5 w-3.5 mt-0.5 text-amber-600" aria-hidden="true" />
            <p className="text-xs text-amber-800">
              This uses a local reference dataset for demonstration. For comprehensive checks,
              use services like Have I Been Pwned. Never enter your actual password.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
