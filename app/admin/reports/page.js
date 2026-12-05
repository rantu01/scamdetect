import { Suspense } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Clock } from 'lucide-react';
import { getCurrentUser } from '@/lib/dal';
import { listReports } from '@/lib/reports';
import { Skeleton } from '@/components/ui/Skeleton';
import { Badge } from '@/components/ui/Badge';
import { ButtonLink } from '@/components/ui/Button';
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
        <ButtonLink href="/admin" variant="outline">Back to dashboard</ButtonLink>
      </div>

      <form method="get" action="/admin/reports" className="panel space-y-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-end gap-3 md:gap-4">
          <select name="status" defaultValue={status} className="field w-full rounded-lg border border-line bg-surface-1/40 px-3 py-2 text-sm focus:border-low sm:w-auto">
            <option value="">All statuses</option>
            {['pending', 'under_investigation', 'verified', 'rejected', 'resolved'].map((value) => (
              <option key={value} value={value}>{STATUS_LABELS[value]}</option>
            ))}
          </select>
          <input
            name="q"
            defaultValue={query}
            placeholder="Search title or description"
            className="field w-full rounded-lg border border-line bg-surface-1/40 px-3 py-2 text-sm focus:border-low sm:w-auto lg:w-64"
          />
          <div className="flex w-full gap-2 sm:w-auto">
            <button type="submit" className="btn btn-primary flex-1 px-4 py-2 text-sm sm:flex-initial">Apply</button>
            <Link href="/admin/reports" className="btn btn-quiet flex-1 px-4 py-2 text-sm sm:flex-initial">Reset</Link>
          </div>
        </div>
      </form>

      <p className="muted tnum text-sm">{items.length} of <span className="font-semibold">{total}</span> report{total === 1 ? '' : 's'}</p>

      {items.length === 0 ? (
        <div className="panel p-10 text-center">
          <p className="muted text-sm">No reports match these filters.</p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-lg border border-line">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-surface-1/30">
                  <th className="px-4 py-3 text-left text-[0.65rem] font-semibold uppercase tracking-wider text-inksoft">Title</th>
                  <th className="px-4 py-3 text-left text-[0.65rem] font-semibold uppercase tracking-wider text-inksoft">Category</th>
                  <th className="px-4 py-3 text-left text-[0.65rem] font-semibold uppercase tracking-wider text-inksoft">Status</th>
                  <th className="px-4 py-3 text-left text-[0.65rem] font-semibold uppercase tracking-wider text-inksoft">Submitted</th>
                  <th className="px-4 py-3 text-right text-[0.65rem] font-semibold uppercase tracking-wider text-inksoft">Review</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {items.map((report) => (
                  <tr key={report.id} className="group hover:bg-surface-1/20">
                    <td className="p-4">{report.title}</td>
                    <td className="p-4">{report.category.replace(/_/g, ' ')}</td>
                    <td className="p-4"><Badge tone={report.status === 'rejected' ? 'high' : report.status === 'pending' ? 'mid' : 'low'}>{STATUS_LABELS[report.status]}</Badge></td>
                    <td className="p-4 text-xs faint">{new Date(report.createdAt).toISOString().slice(0, 10)}</td>
                    <td className="p-4 text-right">
                      <ReportReviewAction reportId={report.id} status={report.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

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
