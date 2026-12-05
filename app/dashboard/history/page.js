import { Suspense } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Filter, Clock } from 'lucide-react';
import { getCurrentUser } from '@/lib/dal';
import { buildHistoryFilter, listAnalyses } from '@/lib/analysis/store';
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
import { PaginationControls, PrintButton } from '@/components/ui/PaginationControls';
import { DeleteAnalysisButton } from './delete-button';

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
  unknown: 'Unknown',
};

const RISK_LEVELS = ['low', 'medium', 'high', 'critical'];
const CATEGORIES = Object.keys(CATEGORY_LABELS);

function categoryLabel(value) {
  return CATEGORY_LABELS[value] || value;
}

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toISOString().slice(0, 10);
}

function truncate(value, length = 140) {
  if (!value) return '';
  return value.length > length ? `${value.slice(0, length)}…` : value;
}

function HistorySkeleton() {
  return (
    <div className="space-y-6" role="status" aria-live="polite">
      <span className="sr-only">Loading history…</span>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Skeleton className="h-24" /><Skeleton className="h-24" /><Skeleton className="h-24" /><Skeleton className="h-24" />
      </div>
      <Skeleton className="h-40 w-full" />
    </div>
  );
}

async function HistoryContent({ searchParams }) {
  const rawParams = (await searchParams) || {};
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/dashboard/history');

  const riskLevel = typeof rawParams.riskLevel === 'string' ? rawParams.riskLevel : '';
  const category = typeof rawParams.category === 'string' ? rawParams.category : '';
  const query = typeof rawParams.q === 'string' ? rawParams.q.trim() : '';
  const page = Math.max(1, Number.parseInt(rawParams.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(rawParams.limit, 10) || 20));

  const filter = await buildHistoryFilter(rawParams, user.id);
  const { items, total } = await listAnalyses({ userId: user.id, filter, page, limit });

  const totalPages = Math.max(1, Math.ceil(total / limit));
  const currentPage = Math.min(page, totalPages);

  return (
    <div className="space-y-8">
      <div>
        <p className="eyebrow flex items-center gap-2"><Clock aria-hidden="true" className="h-3.5 w-3.5" /> Analysis history</p>
        <h1 className="section-title mt-2">Analysis history</h1>
        <p className="muted mt-2 text-sm">
          Each row is one of your stored analyses. Delete a row to remove it from your history.
        </p>
      </div>

      <Card className="p-5 sm:p-6">
        <form key={`${riskLevel}-${category}-${query}`} method="get" action="/dashboard/history" className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <Filter aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--signal-safe)]" />
            <span className="text-sm font-semibold"><Localized k="history.filters" /></span>
          </div>
          <div className="flex flex-wrap gap-3 md:gap-4">
            <select name="riskLevel" defaultValue={riskLevel} className="field h-9 w-full py-1.5 text-sm sm:w-auto">
              <option value="">All risk levels</option>
              {RISK_LEVELS.map((level) => (
                <option key={level} value={level}>{level.charAt(0).toUpperCase() + level.slice(1)}</option>
              ))}
            </select>
            <select name="category" defaultValue={category} className="field h-9 w-full py-1.5 text-sm sm:w-auto">
              <option value="">All categories</option>
              {CATEGORIES.map((value) => (
                <option key={value} value={value}>{categoryLabel(value)}</option>
              ))}
            </select>
            <Input
              name="q"
              defaultValue={query}
              placeholder="Search summary or category"
              className="h-9 w-full sm:w-56"
            />
            <Button type="submit"><Localized k="history.apply" /></Button>
            <Button variant="ghost" render={<Link href="/dashboard/history" />}><Localized k="history.reset" /></Button>
          </div>
        </form>
      </Card>

      {items.length === 0 ? (
        <Card className="p-10 text-center">
          <p className="muted text-sm">{total > 0 ? 'No analyses match these filters.' : 'You have not run any analyses yet.'}</p>
          {(riskLevel || category || query) && (
            <p className="muted mt-2 text-xs">
              <Link href="/dashboard/history" className="font-medium text-foreground underline underline-offset-4">Clear filters</Link>
            </p>
          )}
        </Card>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="muted font-mono text-xs tnum">
              {items.length} of <span className="font-semibold text-foreground">{total}</span> analys{total === 1 ? 'is' : 'es'}
            </p>
            <PrintButton />
          </div>

          <Card className="overflow-hidden py-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-secondary/50">
                  <TableHead className="px-4 py-3 font-mono text-[11px] uppercase tracking-wider">Score</TableHead>
                  <TableHead className="px-4 py-3 font-mono text-[11px] uppercase tracking-wider">Category</TableHead>
                  <TableHead className="px-4 py-3 font-mono text-[11px] uppercase tracking-wider">Summary</TableHead>
                  <TableHead className="px-4 py-3 font-mono text-[11px] uppercase tracking-wider">Date</TableHead>
                  <TableHead className="px-4 py-3 text-right font-mono text-[11px] uppercase tracking-wider">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="p-4">
                      <div className="flex items-baseline gap-1 font-mono">
                        <span className="text-xl font-semibold tnum">{item.riskScore}</span>
                        <span className="text-[11px] text-inkfaint">/100</span>
                      </div>
                      <div className="mt-1">
                        <RiskBadge level={item.riskLevel} />
                      </div>
                    </TableCell>
                    <TableCell className="p-4">{categoryLabel(item.category)}</TableCell>
                    <TableCell className="p-4 max-w-xs truncate text-muted-foreground">{truncate(item.summary)}</TableCell>
                    <TableCell className="p-4 font-mono text-xs text-muted-foreground">{formatDate(item.createdAt)}</TableCell>
                    <TableCell className="p-4 text-right"><DeleteAnalysisButton id={item.id} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>

          <PaginationControls
            currentPage={currentPage}
            totalPages={totalPages}
            basePath="/dashboard/history"
            searchParamsObj={{ riskLevel, category, q: query }}
          />
        </>
      )}
    </div>
  );
}

export default function HistoryPage({ searchParams }) {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
      <Suspense fallback={<HistorySkeleton />}>
        <HistoryContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
