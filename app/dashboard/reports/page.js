import { Suspense } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Clock } from 'lucide-react';
import { getCurrentUser } from '@/lib/dal';
import { listReports, REPORT_STATUSES } from '@/lib/reports';
import { Skeleton } from '@/components/ui/Skeleton';
import { Badge } from '@/components/ui/Badge';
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

      <form method="get" action="/dashboard/reports" className="panel space-y-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-end gap-3 md:gap-4">
          <select name="status" defaultValue={status} className="field w-full rounded-lg border border-line bg-surface-1/40 px-3 py-2 text-sm focus:border-low sm:w-auto">
            <option value="">All statuses</option>
            {REPORT_STATUSES.map((value) => (
              <option key={value} value={value}>{STATUS_LABELS[value]}</option>
            ))}
          </select>
          <select name="category" defaultValue={category} className="field w-full rounded-lg border border-line bg-surface-1/40 px-3 py-2 text-sm focus:border-low sm:w-auto">
            <option value="">All categories</option>
            {Object.keys(CATEGORY_LABELS).map((value) => (
              <option key={value} value={value}>{categoryLabel(value)}</option>
            ))}
          </select>
          <input
            name="q"
            defaultValue={query}
            placeholder="Search title or description"
            className="field w-full rounded-lg border border-line bg-surface-1/40 px-3 py-2 text-sm focus:border-low sm:w-auto lg:w-64"
          />
          <div className="flex w-full gap-2 sm:w-auto">
            <button type="submit" className="btn btn-primary flex-1 px-4 py-2 text-sm sm:flex-initial"><Localized k="history.apply" /></button>
            <Link href="/dashboard/reports" className="btn btn-quiet flex-1 px-4 py-2 text-sm sm:flex-initial"><Localized k="history.reset" /></Link>
          </div>
        </div>
      </form>

      {items.length === 0 ? (
        <div className="panel p-10 text-center">
          <p className="muted text-sm">{total > 0 ? 'No reports match these filters.' : 'You have not submitted any reports yet.'}</p>
          {(status || category || query) && (
            <p className="muted mt-2 text-xs">
              <Link href="/dashboard/reports" className="text-low underline underline-offset-4">Clear filters</Link>
            </p>
          )}
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between gap-3">
            <p className="muted tnum text-sm">
              {items.length} of <span className="font-semibold">{total}</span> report{total === 1 ? '' : 's'}
            </p>
          </div>

          <div className="overflow-x-auto rounded-lg border border-line">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-surface-1/30">
                  <th className="px-4 py-3 text-left text-[0.65rem] font-semibold uppercase tracking-wider text-inksoft">Title</th>
                  <th className="px-4 py-3 text-left text-[0.65rem] font-semibold uppercase tracking-wider text-inksoft">Category</th>
                  <th className="px-4 py-3 text-left text-[0.65rem] font-semibold uppercase tracking-wider text-inksoft">Status</th>
                  <th className="px-4 py-3 text-left text-[0.65rem] font-semibold uppercase tracking-wider text-inksoft">Submitted</th>
                  <th className="px-4 py-3 text-right text-[0.65rem] font-semibold uppercase tracking-wider text-inksoft">Ref</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {items.map((report) => (
                  <tr key={report.id} className="group hover:bg-surface-1/20">
                    <td className="p-4">{truncate(report.title)}</td>
                    <td className="p-4">{categoryLabel(report.category)}</td>
                    <td className="p-4"><Badge tone={statusTone(report.status)}>{STATUS_LABELS[report.status]}</Badge></td>
                    <td className="p-4 text-xs faint">{formatDate(report.createdAt)}</td>
                    <td className="p-4 text-right text-xs faint">{report.id}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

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
