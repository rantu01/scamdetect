import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { Clock, ChevronLeft, ChevronRight } from 'lucide-react';
import { getCurrentUser } from '@/lib/dal';
import { listReports, REPORT_STATUSES } from '@/lib/reports';
import { Skeleton } from '@/components/ui/Skeleton';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Localized } from '@/components/ui/Localized';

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

function statusTone(status) {
  if (status === 'rejected') return 'high';
  if (status === 'verified' || status === 'resolved') return 'low';
  if (status === 'under_investigation') return 'mid';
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
  const params = await searchParams;
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/dashboard/reports');

  const status = params.get('status');
  const category = params.get('category');
  const query = params.get('q')?.trim() || '';
  const page = Math.max(1, Number.parseInt(params.get('page'), 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(params.get('limit'), 10) || 20));

  const filters = {};
  if (status && REPORT_STATUSES.includes(status)) filters.status = status;
  if (category) filters.category = category;
  if (query) filters.q = query;

  const { items, total } = await listReports({ user, filters, page, limit });
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const currentPage = Math.min(page, totalPages);

  return (
    <div className="space-y-8">
      <div>
        <p className="eyebrow flex items-center gap-2"><Clock aria-hidden="true" className="h-3.5 w-3.5" /> Your reports</p>
        <h1 className="section-title mt-2">Your reports</h1>
        <p className="muted mt-2 text-sm">
          Reports you submitted are allegations until a moderator verifies them. Duplicate reports are detected automatically.
        </p>
      </div>

      <form method="get" className="panel p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap gap-3 md:gap-5 items-end">
          <select name="status" defaultValue={status || ''} className="field text-sm border border-line rounded-lg bg-surface-1/40 px-3 py-2 focus:border-low w-full sm:w-auto">
            <option value="">All statuses</option>
            {REPORT_STATUSES.map((value) => (
              <option key={value} value={value}>{STATUS_LABELS[value]}</option>
            ))}
          </select>
          <select name="category" defaultValue={category || ''} className="field text-sm border border-line rounded-lg bg-surface-1/40 px-3 py-2 focus:border-low w-full sm:w-auto">
            <option value="">All categories</option>
            {Object.keys(CATEGORY_LABELS).map((value) => (
              <option key={value} value={value}>{categoryLabel(value)}</option>
            ))}
          </select>
          <input
            name="q"
            defaultValue={query}
            placeholder="Search title or description"
            className="field text-sm border border-line rounded-lg bg-surface-1/40 px-3 py-2 w-full sm:w-auto lg:w-64 focus:border-low"
          />
          <div className="flex gap-2 w-full sm:w-auto">
            <button type="submit" className="btn btn-primary text-sm px-4 py-2 flex-1 sm:flex-initial"><Localized k="history.apply" /></button>
            <button type="button" className="btn btn-quiet text-sm px-4 py-2 flex-1 sm:flex-initial" onClick={() => (window.location.search = '')}><Localized k="history.reset" /></button>
          </div>
        </div>
      </form>

      {items.length === 0 ? (
        <div className="panel p-10 text-center">
          <p className="muted text-sm">{total ? 'No reports match these filters.' : 'You have not submitted any reports yet.'}</p>
          {total && <p className="muted mt-2 text-xs"><a href="?" className="text-low underline underline-offset-4">Clear filters</a></p>}
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between gap-3 sm:flex-col sm:gap-3">
            <p className="muted text-sm tnum">
              {items.length} of <span className="font-semibold">{total}</span> report{total === 1 ? '' : 's'}
            </p>
          </div>

          <div className="overflow-x-auto border border-line rounded-lg">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-surface-1/30">
                  <th className="text-left pb-3 text-[0.65rem] font-semibold text-inksoft uppercase tracking-wider">Title</th>
                  <th className="text-left pb-3 text-[0.65rem] font-semibold text-inksoft uppercase tracking-wider">Category</th>
                  <th className="text-left pb-3 text-[0.65rem] font-semibold text-inksoft uppercase tracking-wider">Status</th>
                  <th className="text-left pb-3 text-[0.65rem] font-semibold text-inksoft uppercase tracking-wider">Submitted</th>
                  <th className="text-right pb-3 text-[0.65rem] font-semibold text-inksoft uppercase tracking-wider">Ref</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {items.map((report) => (
                  <tr key={report.id} className="group hover:bg-surface-1/20">
                    <td className="p-4">{truncate(report.title)}</td>
                    <td className="p-4">{categoryLabel(report.category)}</td>
                    <td className="p-4"><Badge tone={statusTone(report.status)}>{STATUS_LABELS[report.status]}</Badge></td>
                    <td className="p-4 faint text-xs">{formatDate(report.createdAt)}</td>
                    <td className="p-4 text-right faint text-xs">{report.id}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-5 flex items-center justify-between gap-3 sm:flex-col sm:gap-3">
            <Button variant="outline" disabled={currentPage === 1} onClick={() => {
              const url = new URL(window.location);
              url.searchParams.set('page', String(currentPage - 1));
              window.location.href = url.toString();
            }}><Localized k="history.prev" /></Button>
            <p className="muted text-sm tnum">Page <span className="font-semibold">{currentPage}</span> of {totalPages}</p>
            <Button variant="outline" disabled={currentPage === totalPages} onClick={() => {
              const url = new URL(window.location);
              url.searchParams.set('page', String(currentPage + 1));
              window.location.href = url.toString();
            }}><Localized k="history.next" /></Button>
          </div>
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
