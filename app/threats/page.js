import { Suspense } from 'react';
import Link from 'next/link';
import { connection } from 'next/server';
import { Globe } from 'lucide-react';
import { listThreats } from '@/lib/threats';
import { Skeleton } from '@/components/ui/Skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { RiskBadge } from '@/components/ui/risk-badge';
import { Localized } from '@/components/ui/Localized';
import { PaginationControls } from '@/components/ui/PaginationControls';

const CATEGORY_LABELS = {
  phishing: 'Phishing',
  fake_job_offer: 'Fake job offer',
  investment_scam: 'Investment scam',
  financial_fraud: 'Financial fraud',
  fake_giveaway: 'Fake giveaway',
  impersonation: 'Impersonation',
  otp_theft: 'OTP theft',
  suspicious_payment: 'Suspicious payment',
  fake_ecommerce: 'Fake e-commerce',
  social_engineering: 'Social engineering',
  suspicious_website: 'Suspicious website',
  other_suspicious_activity: 'Other suspicious activity',
};

function categoryLabel(value) {
  return CATEGORY_LABELS[value] || value;
}

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toISOString().slice(0, 10);
}

function truncate(value, length = 120) {
  if (!value) return '';
  return value.length > length ? `${value.slice(0, length)}…` : value;
}

function ThreatsSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-live="polite">
      <span className="sr-only">Loading threat intelligence…</span>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Skeleton className="h-24" /><Skeleton className="h-24" /><Skeleton className="h-24" /><Skeleton className="h-24" />
      </div>
      <Skeleton className="h-40 w-full" />
    </div>
  );
}

async function ThreatsContent({ searchParams }) {
  await connection();
  const rawParams = (await searchParams) || {};
  const category = typeof rawParams.category === 'string' ? rawParams.category : '';
  const status = typeof rawParams.verificationStatus === 'string' ? rawParams.verificationStatus : '';
  const query = typeof rawParams.q === 'string' ? rawParams.q.trim() : '';
  const page = Math.max(1, Number.parseInt(rawParams.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(rawParams.limit, 10) || 20));

  const filteredParams = new URLSearchParams();
  if (category) filteredParams.set('category', category);
  if (status) filteredParams.set('verificationStatus', status);
  if (query) filteredParams.set('q', query);

  const { items, total } = await listThreats({ params: filteredParams, page, limit });
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const currentPage = Math.min(page, totalPages);

  return (
    <div className="space-y-8">
      <div>
        <p className="eyebrow flex items-center gap-2"><Globe aria-hidden="true" className="h-3.5 w-3.5" /> Community threat intelligence</p>
        <h1 className="section-title mt-2">Threat intelligence</h1>
        <p className="muted mt-2 max-w-2xl text-sm leading-relaxed">
          A searchable record of reported domains and scam patterns. Source and verification status are shown for every record; allegations are never published as verified facts.
        </p>
      </div>

      <Card className="p-5 sm:p-6">
        <form key={`${category}-${status}-${query}`} method="get" action="/threats" className="flex flex-wrap items-end gap-3 md:gap-4">
          <select name="category" defaultValue={category} className="field h-9 w-full py-1.5 text-sm sm:w-auto">
            <option value="">All categories</option>
            {Object.keys(CATEGORY_LABELS).map((value) => (
              <option key={value} value={value}>{categoryLabel(value)}</option>
            ))}
          </select>
          <select name="verificationStatus" defaultValue={status} className="field h-9 w-full py-1.5 text-sm sm:w-auto">
            <option value="">All sources</option>
            <option value="verified">Verified</option>
            <option value="reference">Reference patterns</option>
            <option value="pending">Pending review</option>
          </select>
          <Input
            name="q"
            defaultValue={query}
            placeholder="Search domains, patterns, or categories"
            className="h-9 w-full sm:w-auto lg:w-64"
          />
          <div className="flex w-full gap-2 sm:w-auto">
            <Button type="submit" className="flex-1 sm:flex-initial"><Localized k="history.apply" /></Button>
            <Button variant="ghost" render={<Link href="/threats" />} className="flex-1 sm:flex-initial"><Localized k="history.reset" /></Button>
          </div>
        </form>
      </Card>

      {items.length === 0 ? (
        <Card className="p-10 text-center">
          <p className="muted text-sm">{total > 0 ? 'No threat records match these filters.' : 'No verified threat records have been published yet.'}</p>
          {(category || status || query) && (
            <p className="muted mt-2 text-xs">
              <Link href="/threats" className="font-medium text-foreground underline underline-offset-4">Clear filters</Link>
            </p>
          )}
        </Card>
      ) : (
        <>
          <div className="flex items-center justify-between gap-3">
            <p className="muted font-mono text-xs tnum">
              {items.length} of <span className="font-semibold text-foreground">{total}</span> record{total === 1 ? '' : 's'}
            </p>
          </div>

          <Card className="overflow-hidden py-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-secondary/50">
                  <TableHead className="px-4 py-3 font-mono text-[11px] uppercase tracking-wider">Title</TableHead>
                  <TableHead className="px-4 py-3 font-mono text-[11px] uppercase tracking-wider">Category</TableHead>
                  <TableHead className="px-4 py-3 font-mono text-[11px] uppercase tracking-wider">Source</TableHead>
                  <TableHead className="px-4 py-3 font-mono text-[11px] uppercase tracking-wider">Verification</TableHead>
                  <TableHead className="px-4 py-3 font-mono text-[11px] uppercase tracking-wider">Domain</TableHead>
                  <TableHead className="px-4 py-3 font-mono text-[11px] uppercase tracking-wider">Reported</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((record) => (
                  <TableRow key={record.id}>
                    <TableCell className="p-4 whitespace-normal font-medium">{truncate(record.title)}</TableCell>
                    <TableCell className="p-4">{categoryLabel(record.category)}</TableCell>
                    <TableCell className="p-4 font-mono text-xs text-muted-foreground">{record.source}</TableCell>
                    <TableCell className="p-4">
                      <RiskBadge
                        level={record.verificationStatus === 'verified' ? 'high' : record.verificationStatus === 'pending' ? 'medium' : 'neutral'}
                        label={record.verificationStatus}
                      />
                    </TableCell>
                    <TableCell className="p-4 max-w-xs truncate font-mono text-xs text-muted-foreground">{record.domain || '—'}</TableCell>
                    <TableCell className="p-4 font-mono text-xs text-muted-foreground">{formatDate(record.dateReported)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>

          <PaginationControls
            currentPage={currentPage}
            totalPages={totalPages}
            basePath="/threats"
            searchParamsObj={{ category, verificationStatus: status, q: query }}
          />
        </>
      )}
    </div>
  );
}

export default function ThreatsPage({ searchParams }) {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
      <Suspense fallback={<ThreatsSkeleton />}>
        <ThreatsContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
