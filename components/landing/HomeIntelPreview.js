'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, ArrowRight, Globe2 } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/Skeleton';
import { RiskBadge } from '@/components/ui/risk-badge';
import { useApp } from '@/components/providers/AppProvider';

export function HomeIntelPreview() {
  const { language } = useApp();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch('/api/threats?limit=5', { cache: 'no-store' });
        const payload = await res.json().catch(() => ({}));
        if (!res.ok || !payload.success) throw new Error('Failed to load threat records');
        if (active) setItems(payload.data?.items || []);
      } catch {
        if (active) setError('Could not load threat records right now.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, []);

  return (
    <Card className="mt-8">
      <CardHeader className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4 sm:flex-row">
        <div>
          <CardTitle className="font-display text-lg">
            {language === 'bn' ? 'সাম্প্রতিক হুমকি রেকর্ড' : 'Recent Threat Patterns & Reported Domains'}
          </CardTitle>
          <CardDescription className="mt-1">
            {language === 'bn'
              ? 'প্রতিটি রেকর্ডে উৎস এবং যাচাইয়ের অবস্থা দেখানো হয়।'
              : 'Live records from the threat intelligence database with source and verification status.'}
          </CardDescription>
        </div>
        <Button variant="outline" size="sm" render={<Link href="/threats" />}>
          <Globe2 className="h-4 w-4" aria-hidden="true" />
          <span>{language === 'bn' ? 'সব দেখুন' : 'Explore full database'}</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
      </CardHeader>

      <CardContent className="pt-4">
        {loading ? (
          <div className="space-y-2.5" role="status" aria-live="polite">
            <span className="sr-only">Loading threat intelligence…</span>
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : error ? (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : items.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No threat intelligence records published yet.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="font-mono text-[11px] uppercase tracking-wider">Pattern / Title</TableHead>
                <TableHead className="font-mono text-[11px] uppercase tracking-wider">Category</TableHead>
                <TableHead className="font-mono text-[11px] uppercase tracking-wider">Domain</TableHead>
                <TableHead className="font-mono text-[11px] uppercase tracking-wider">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((record) => (
                <TableRow key={record.id}>
                  <TableCell className="whitespace-normal font-medium text-foreground">
                    {language === 'bn' && record.titleBn ? record.titleBn : record.title}
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="font-mono text-[11px]">
                      {record.category.replace(/_/g, ' ')}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {record.domain || '—'}
                  </TableCell>
                  <TableCell>
                    <RiskBadge
                      level={record.verificationStatus === 'verified' ? 'high' : record.verificationStatus === 'pending' ? 'medium' : 'neutral'}
                      label={record.verificationStatus}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
