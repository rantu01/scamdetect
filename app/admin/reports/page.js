import { Suspense } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Clock } from 'lucide-react';
import { getCurrentUser } from '@/lib/dal';
import { listReports } from '@/lib/reports';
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
import { PaginationControls } from '@/components/ui/PaginationControls';
import { ReportReviewAction } from '@/components/admin/AdminActions';

const STATUS_LABELS = {
  pending: 'Pending',
  under_investigation: 'Under investigation',
  verified: 'Verified',
  rejected: 'Rejected',
  resolved: 'Resolved',
};

function ReportsSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-live="polite">
      <span className="sr-only">Loading report queue…</span>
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
  if (!user) redirect('/login?next=/admin/reports');
  if (user.role !== 'moderator' && user.role !== 'admin') redirect('/dashboard');

  const status = typeof rawParams.status === 'string' ? rawParams.status : '';
  const query = typeof rawParams.q === 'string' ? rawParams.q.trim() : '';
  const page = Math.max(1, Number.parseInt(rawParams.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(rawParams.limit, 10) || 20));

  const filters = {};
  if (status && ['pending', 'under_investigation', 'verified', 'rejected', 'resolved'].includes(status)) filters.status = status;
  if (query) filters.q = query;

  const { items, total } = await listReports({ user, filters, page, limit });
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const currentPage = Math.min(page, totalPages);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="eyebrow flex items-center gap-2"><Clock aria-hidden="true" className="h-3.5 w-3.5" /> Report moderation queue</p>
          <h1 className="section-title mt-2">Report queue</h1>
          <p className="muted mt-2 text-sm">
            Review community submissions. A report is an allegation until a moderator verifies or rejects it.
          </p>
        </div>
        <Button variant="outline" render={<Link href="/admin" />}>Back to dashboard</Button>
      </div>

      <Card className="p-5 sm:p-6">
        <form key={`${status}-${query}`} method="get" action="/admin/reports" className="flex flex-wrap items-end gap-3 md:gap-4">
          <select name="status" defaultValue={status} className="field h-9 w-full py-1.5 text-sm sm:w-auto">
            <option value="">All statuses</option>
            {['pending', 'under_investigation', 'verified', 'rejected', 'resolved'].map((value) => (
              <option key={value} value={value}>{STATUS_LABELS[value]}</option>
            ))}
          </select>
          <Input
            name="q"
            defaultValue={query}
            placeholder="Search title or description"
            className="h-9 w-full sm:w-auto lg:w-64"
          />
          <div className="flex w-full gap-2 sm:w-auto">
            <Button type="submit" className="flex-1 sm:flex-initial">Apply</Button>
            <Button variant="ghost" render={<Link href="/admin/reports" />} className="flex-1 sm:flex-initial">Reset</Button>
          </div>
        </form>
      </Card>

      <p className="muted font-mono text-xs tnum">{items.length} of <span className="font-semibold text-foreground">{total}</span> report{total === 1 ? '' : 's'}</p>

      {items.length === 0 ? (
        <Card className="p-10 text-center">
          <p className="muted text-sm">No reports match these filters.</p>
        </Card>
      ) : (
        <>
          <Card className="overflow-hidden py-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-secondary/50">
                  <TableHead className="px-4 py-3 font-mono text-[11px] uppercase tracking-wider">Title</TableHead>
                  <TableHead className="px-4 py-3 font-mono text-[11px] uppercase tracking-wider">Category</TableHead>
                  <TableHead className="px-4 py-3 font-mono text-[11px] uppercase tracking-wider">Status</TableHead>
                  <TableHead className="px-4 py-3 font-mono text-[11px] uppercase tracking-wider">Submitted</TableHead>
                  <TableHead className="px-4 py-3 text-right font-mono text-[11px] uppercase tracking-wider">Review</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((report) => (
                  <TableRow key={report.id}>
                    <TableCell className="p-4 whitespace-normal font-medium">{report.title}</TableCell>
                    <TableCell className="p-4">{report.category.replace(/_/g, ' ')}</TableCell>
                    <TableCell className="p-4">
                      <RiskBadge
                        level={report.status === 'rejected' ? 'high' : report.status === 'pending' ? 'medium' : 'low'}
                        label={STATUS_LABELS[report.status]}
                      />
                    </TableCell>
                    <TableCell className="p-4 font-mono text-xs text-muted-foreground">{new Date(report.createdAt).toISOString().slice(0, 10)}</TableCell>
                    <TableCell className="p-4 text-right">
                      <ReportReviewAction reportId={report.id} status={report.status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>

          <PaginationControls
            currentPage={currentPage}
            totalPages={totalPages}
            basePath="/admin/reports"
            searchParamsObj={{ status, q: query }}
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
