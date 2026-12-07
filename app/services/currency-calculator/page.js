'use client';

import { useState, useMemo } from 'react';
import {
  Banknote, RefreshCw, Copy, ArrowRight, Phone,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { useApp } from '@/components/providers/AppProvider';
import { convertCurrency, calculateAllRemittanceOptions, getDefaultRates } from '@/lib/services/currency';

const CURRENCIES = [
  { code: 'USD', label: 'US Dollar', symbol: '$' },
  { code: 'BDT', label: 'Bangladeshi Taka', symbol: '৳' },
  { code: 'EUR', label: 'Euro', symbol: '€' },
  { code: 'GBP', label: 'British Pound', symbol: '£' },
  { code: 'SAR', label: 'Saudi Riyal', symbol: '﷼' },
  { code: 'AED', label: 'UAE Dirham', symbol: 'د.إ' },
  { code: 'INR', label: 'Indian Rupee', symbol: '₹' },
  { code: 'JPY', label: 'Japanese Yen', symbol: '¥' },
  { code: 'CAD', label: 'Canadian Dollar', symbol: 'C$' },
  { code: 'AUD', label: 'Australian Dollar', symbol: 'A$' },
];

export default function CurrencyCalculatorPage() {
  const { language } = useApp();
  const [rates, setRates] = useState(getDefaultRates());
  const [loading, setLoading] = useState(false);
  const [fromCurrency, setFromCurrency] = useState('USD');
  const [toCurrency, setToCurrency] = useState('BDT');
  const [amount, setAmount] = useState('');
  const [remittanceAmount, setRemittanceAmount] = useState('100');

  const result = useMemo(() => {
    if (!amount || !fromCurrency || !toCurrency) return null;
    try {
      return convertCurrency(Number(amount), fromCurrency, toCurrency, rates);
    } catch {
      return null;
    }
  }, [amount, fromCurrency, toCurrency, rates]);

  const remittanceResults = useMemo(() => {
    if (!remittanceAmount) return [];
    try {
      return calculateAllRemittanceOptions(Number(remittanceAmount), rates);
    } catch {
      return [];
    }
  }, [remittanceAmount, rates]);

  const handleFetchRates = async () => {
    setLoading(true);
    try {
      const response = await fetch('https://open.er-api.com/v6/latest/USD', { signal: AbortSignal.timeout(5000) });
      if (response.ok) {
        const data = await response.json();
        if (data.rates) {
          setRates({ USD: 1, ...data.rates });
        }
      }
    } catch {
      // Keep default rates
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:py-12">
      <div className="space-y-6">
        <div>
          <p className="eyebrow">Finance &amp; Commerce</p>
          <h1 className="section-title mt-2">Currency &amp; Remittance Calculator</h1>
          <p className="muted mt-2">
            Convert currencies and calculate how much your recipient will receive after remittance fees.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Converter Panel */}
          <Card className="panel-hover h-full">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Banknote className="h-5 w-5 text-[var(--signal-safe)]" aria-hidden="true" />
                  <CardTitle>Currency Converter</CardTitle>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleFetchRates}
                  disabled={loading}
                >
                  {loading ? <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-3 items-end">
                <div className="space-y-2">
                  <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">From</label>
                  <select
                    value={fromCurrency}
                    onChange={(e) => setFromCurrency(e.target.value)}
                    className="field w-full h-9 py-1.5 text-sm bg-background border border-border rounded-md"
                  >
                    {CURRENCIES.map((c) => (
                      <option key={c.code} value={c.code}>{c.label}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Amount</label>
                  <Input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0"
                    className="font-mono"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">To</label>
                  <select
                    value={toCurrency}
                    onChange={(e) => setToCurrency(e.target.value)}
                    className="field w-full h-9 py-1.5 text-sm bg-background border border-border rounded-md"
                  >
                    {CURRENCIES.map((c) => (
                      <option key={c.code} value={c.code}>{c.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              {result && (
                <div className="pt-4 border-t border-border">
                  <div className="flex items-baseline gap-1 mb-1">
                    <span className="font-mono text-3xl font-semibold">
                      {result.symbol || ''}{result.convertedAmount.toLocaleString()}
                    </span>
                    <span className="text-xs text-muted-foreground">{result.toCurrency}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {result.amount.toLocaleString()} {result.fromCurrency} =
                    {result.convertedAmount.toLocaleString()} {result.toCurrency}
                  </p>
                  <p className="text-[10px] text-inkfaint font-mono">
                    Rate: 1 {result.fromCurrency} = {result.rate} {result.toCurrency}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Remittance Panel */}
          <Card className="panel-hover h-full">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Phone className="h-5 w-5 text-[var(--signal-safe)]" aria-hidden="true" />
                <CardTitle>Remittance Fee Calculator</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
                  Amount to send (USD)
                </label>
                <Input
                  type="number"
                  value={remittanceAmount}
                  onChange={(e) => setRemittanceAmount(e.target.value)}
                  placeholder="100"
                  className="font-mono"
                />
              </div>

              {remittanceResults.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider mb-2">
                    Compare transfer services
                  </p>
                  {remittanceResults.map((option) => (
                    <Card key={option.service} className="p-3 bg-secondary/30 border border-border/50">
                      <div className="flex justify-between items-start mb-1">
                        <span className="font-semibold text-sm">{option.service}</span>
                        <Badge variant="outline" className="h-auto">
                          ৳{option.recipientBDT.toLocaleString()}
                        </Badge>
                      </div>
                      <div className="grid gap-1 text-[10px] text-muted-foreground font-mono">
                        <div className="flex justify-between">
                          <span>Fee:</span>
                          <span>$ {option.totalCost}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Rate:</span>
                          <span>1 USD = ৳{option.effectiveRate}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Recipient gets:</span>
                          <span className="font-semibold">৳{option.recipientBDT.toLocaleString()}</span>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <Separator className="my-6" />
        <p className="text-[11px] text-inkfaint text-center">
          Exchange rates are approximate and for reference only. Check with your bank or transfer service for exact rates.
        </p>
      </div>
    </main>
  );
}
