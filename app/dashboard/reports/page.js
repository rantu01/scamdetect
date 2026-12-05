import { Suspense } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Clock } from 'lucide-react';
import { getCurrentUser } from '@/lib/dal';
import { listReports, REPORT_STATUSES } from '@/lib/reports';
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
import { ReportSubmitForm } from '@/components/dashboard/ReportSubmitForm';

const STATUS_LABELS = {
  pending: 'Pending',
  under_investigation: 'Under investigation',
  verified: 'Verified',
  rejected: 'Rejected',
  resolved: 'Resolved',
};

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

function statusLevel(status) {
  if (status === 'rejected') return 'high';
  if (status === 'verified' || status === 'resolved') return 'low';
  if (status === 'under_investigation') return 'medium';
  return 'neutral';
}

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

function ReportsSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-live="polite">
      <span className="sr-only">Loading reports…</span>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Skeleton className="h-24" /><Skeleton className="h-24" /><Skeleton className="h-24" /><Skeleton className="h-24" />
      </div>
      <Skeleton className="h-40 w-full" />
    </div>
  );
}

async function ReportsContent({ searchParams }) {
  const rawParams = (await searchParams) || {};
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/dashboard/reports');

  const status = typeof rawParams.status === 'string' ? rawParams.status : '';
  const category = typeof rawParams.category === 'string' ? rawParams.category : '';
  const query = typeof rawParams.q === 'string' ? rawParams.q.trim() : '';
  const page = Math.max(1, Number.parseInt(rawParams.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(rawParams.limit, 10) || 20));

  const filters = {};
  if (status && REPORT_STATUSES.includes(status)) filters.status = status;
  if (category) filters.category = category;
  if (query) filters.q = query;

  const { items, total } = await listReports({ user, filters, page, limit });
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const currentPage = Math.min(page, totalPages);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="eyebrow flex items-center gap-2"><Clock aria-hidden="true" className="h-3.5 w-3.5" /> Your reports</p>
          <h1 className="section-title mt-2">Your reports</h1>
          <p className="muted mt-2 text-sm">
            Reports you submitted are allegations until a moderator verifies them. Duplicate reports are detected automatically.
          </p>
        </div>
        <ReportSubmitForm />
      </div>

      <Card className="p-5 sm:p-6">
        <form key={`${status}-${category}-${query}`} method="get" action="/dashboard/reports" className="flex flex-wrap items-end gap-3 md:gap-4">
          <select name="status" defaultValue={status} className="field h-9 w-full py-1.5 text-sm sm:w-auto">
            <option value="">All statuses</option>
            {REPORT_STATUSES.map((value) => (
              <option key={value} value={value}>{STATUS_LABELS[value]}</option>
            ))}
          </select>
          <select name="category" defaultValue={category} className="field h-9 w-full py-1.5 text-sm sm:w-auto">
            <option value="">All categories</option>
            {Object.keys(CATEGORY_LABELS).map((value) => (
              <option key={value} value={value}>{categoryLabel(value)}</option>
            ))}
          </select>
          <Input
            name="q"
            defaultValue={query}
            placeholder="Search title or description"
            className="h-9 w-full sm:w-auto lg:w-64"
          />
          <div className="flex w-full gap-2 sm:w-auto">
            <Button type="submit" className="flex-1 sm:flex-initial"><Localized k="history.apply" /></Button>
            <Button variant="ghost" render={<Link href="/dashboard/reports" />} className="flex-1 sm:flex-initial"><Localized k="history.reset" /></Button>
          </div>
        </form>
      </Card>

      {items.length === 0 ? (
        <Card className="p-10 text-center">
          <p className="muted text-sm">{total > 0 ? 'No reports match these filters.' : 'You have not submitted any reports yet.'}</p>
          {(status || category || query) && (
            <p className="muted mt-2 text-xs">
              <Link href="/dashboard/reports" className="font-medium text-foreground underline underline-offset-4">Clear filters</Link>
            </p>
          )}
        </Card>
      ) : (
        <>
          <div className="flex items-center justify-between gap-3">
            <p className="muted font-mono text-xs tnum">
              {items.length} of <span className="font-semibold text-foreground">{total}</span> report{total === 1 ? '' : 's'}
            </p>
          </div>

          <Card className="overflow-hidden py-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-secondary/50">
                  <TableHead className="px-4 py-3 font-mono text-[11px] uppercase tracking-wider">Title</TableHead>
                  <TableHead className="px-4 py-3 font-mono text-[11px] uppercase tracking-wider">Category</TableHead>
                  <TableHead className="px-4 py-3 font-mono text-[11px] uppercase tracking-wider">Status</TableHead>
                  <TableHead className="px-4 py-3 font-mono text-[11px] uppercase tracking-wider">Submitted</TableHead>
                  <TableHead className="px-4 py-3 text-right font-mono text-[11px] uppercase tracking-wider">Ref</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((report) => (
                  <TableRow key={report.id}>
                    <TableCell className="p-4 whitespace-normal font-medium">{truncate(report.title)}</TableCell>
                    <TableCell className="p-4">{categoryLabel(report.category)}</TableCell>
                    <TableCell className="p-4"><RiskBadge level={statusLevel(report.status)} label={STATUS_LABELS[report.status]} /></TableCell>
                    <TableCell className="p-4 font-mono text-xs text-muted-foreground">{formatDate(report.createdAt)}</TableCell>
                    <TableCell className="p-4 text-right font-mono text-xs text-muted-foreground">{report.id}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>

          <PaginationControls
            currentPage={currentPage}
            totalPages={totalPages}
            basePath="/dashboard/reports"
            searchParamsObj={{ status, category, q: query }}
          />
        </>
      )}
    </div>
  );
}

export default function ReportsPage({ searchParams }) {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
      <Suspense fallback={<ReportsSkeleton />}>
        <ReportsContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
