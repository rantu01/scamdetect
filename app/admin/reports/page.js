import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { Clock, ShieldAlert, ShieldCheck, UserX, ChevronRight } from 'lucide-react';
import { getCurrentUser } from '@/lib/dal';
import { listReports } from '@/lib/reports';
import { Skeleton } from '@/components/ui/Skeleton';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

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
  const params = await searchParams;
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/admin/reports');
  if (user.role !== 'moderator' && user.role !== 'admin') redirect('/dashboard');

  const status = params.get('status');
  const query = params.get('q')?.trim() || '';
  const page = Math.max(1, Number.parseInt(params.get('page'), 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(params.get('limit'), 10) || 20));

  const filters = {};
  if (status && ['pending', 'under_investigation', 'verified', 'rejected', 'resolved'].includes(status)) filters.status = status;
  if (query) filters.q = query;

  const { items, total } = await listReports({ user, filters, page, limit });
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const currentPage = Math.min(page, totalPages);

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
      <div className="flex items-start justify-between gap-4 sm:flex-col sm:gap-3">
        <div>
          <p className="eyebrow flex items-center gap-2"><Clock aria-hidden="true" className="h-3.5 w-3.5" /> Report moderation queue</p>
          <h1 className="section-title mt-2">Report queue</h1>
          <p className="muted mt-2 text-sm">
            Review community submissions. A report is an allegation until a moderator verifies or rejects it.
          </p>
        </div>
        <Button asChild><a href="/admin">Back to dashboard</a></Button>
      </div>

      <div className="mt-5 panel p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap gap-3 md:gap-5 items-end">
          <select defaultValue={status || ''} className="field text-sm border border-line rounded-lg bg-surface-1/40 px-3 py-2 focus:border-low w-full sm:w-auto">
            <option value="">All statuses</option>
            {['pending', 'under_investigation', 'verified', 'rejected', 'resolved'].map((value) => (
              <option key={value} value={value}>{STATUS_LABELS[value]}</option>
            ))}
          </select>
          <input
            defaultValue={query}
            placeholder="Search title or description"
            className="field text-sm border border-line rounded-lg bg-surface-1/40 px-3 py-2 w-full sm:w-auto lg:w-64 focus:border-low"
          />
          <div className="flex gap-2 w-full sm:w-auto">
            <button type="button" className="btn btn-primary text-sm px-4 py-2 flex-1 sm:flex-initial">Apply</button>
            <button type="button" className="btn btn-quiet text-sm px-4 py-2 flex-1 sm:flex-initial">Reset</button>
          </div>
        </div>
      </div>

      <p className="muted text-sm tnum">{items.length} of <span className="font-semibold">{total}</span> report{total === 1 ? '' : 's'}</p>

      {items.length === 0 ? (
        <div className="mt-5 panel p-10 text-center">
          <p className="muted text-sm">No reports match these filters.</p>
        </div>
      ) : (
        <>
          <div className="mt-5 overflow-x-auto border border-line rounded-lg">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-surface-1/30">
                  <th className="text-left pb-3 text-[0.65rem] font-semibold text-inksoft uppercase tracking-wider">Title</th>
                  <th className="text-left pb-3 text-[0.65rem] font-semibold text-inksoft uppercase tracking-wider">Category</th>
                  <th className="text-left pb-3 text-[0.65rem] font-semibold text-inksoft uppercase tracking-wider">Status</th>
                  <th className="text-left pb-3 text-[0.65rem] font-semibold text-inksoft uppercase tracking-wider">Submitted</th>
                  <th className="text-right pb-3 text-[0.65rem] font-semibold text-inksoft uppercase tracking-wider">Ref</th>
                  <th className="text-right pb-3 text-[0.65rem] font-semibold text-inksoft uppercase tracking-wider">Review</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {items.map((report) => (
                  <tr key={report.id} className="group hover:bg-surface-1/20">
                    <td className="p-4">{report.title}</td>
                    <td className="p-4">{report.category.replace(/_/g, ' ')}</td>
                    <td className="p-4"><Badge tone={report.status === 'rejected' ? 'high' : report.status === 'pending' ? 'mid' : 'low'}>{STATUS_LABELS[report.status]}</Badge></td>
                    <td className="p-4 faint text-xs">{new Date(report.createdAt).toISOString().slice(0, 10)}</td>
                    <td className="p-4 text-right faint text-xs">{report.id}</td>
                    <td className="p-4 text-right">
                      <Button variant="outline" className="text-xs" asChild>
                        <a href={`/admin/reports/${report.id}`}><ShieldCheck className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />Review</a>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-5 flex items-center justify-between gap-3 sm:flex-col sm:gap-3">
            <Button variant="outline" disabled={currentPage === 1}>Prev</Button>
            <p className="muted text-sm tnum">Page <span className="font-semibold">{currentPage}</span> of {totalPages}</p>
            <Button variant="outline" disabled={currentPage === totalPages}>Next</Button>
          </div>
        </>
      )}
    </main>
  );
}

export default function ReportsPage({ searchParams }) {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
      <Suspense fallback={<ReportsSkeleton />}>
        <ReportsContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
