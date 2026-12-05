import { Suspense } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Filter, Clock } from 'lucide-react';
import { getCurrentUser } from '@/lib/dal';
import { buildHistoryFilter, listAnalyses } from '@/lib/analysis/store';
import { Skeleton } from '@/components/ui/Skeleton';
import { Badge } from '@/components/ui/Badge';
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

function riskTone(level) {
  if (level === 'critical' || level === 'high') return 'high';
  if (level === 'medium') return 'mid';
  return 'low';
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

      <form method="get" action="/dashboard/history" className="panel space-y-4 p-5 sm:p-6">
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <Filter aria-hidden="true" className="h-4 w-4 shrink-0 text-low" />
            <span className="text-sm font-semibold"><Localized k="history.filters" /></span>
          </div>
          <div className="flex flex-wrap gap-3 md:gap-4">
            <select name="riskLevel" defaultValue={riskLevel} className="field w-full rounded-lg border border-line bg-surface-1/40 px-3 py-2 text-sm focus:border-low sm:w-auto">
              <option value="">All risk levels</option>
              {RISK_LEVELS.map((level) => (
                <option key={level} value={level}>{level.charAt(0).toUpperCase() + level.slice(1)}</option>
              ))}
            </select>
            <select name="category" defaultValue={category} className="field w-full rounded-lg border border-line bg-surface-1/40 px-3 py-2 text-sm focus:border-low sm:w-auto">
              <option value="">All categories</option>
              {CATEGORIES.map((value) => (
                <option key={value} value={value}>{categoryLabel(value)}</option>
              ))}
            </select>
            <input
              name="q"
              defaultValue={query}
              placeholder="Search summary or category"
              className="field w-full rounded-lg border border-line bg-surface-1/40 px-3 py-2 text-sm focus:border-low sm:w-56"
            />
            <button type="submit" className="btn btn-primary px-4 py-2 text-sm"><Localized k="history.apply" /></button>
            <Link href="/dashboard/history" className="btn btn-quiet px-4 py-2 text-sm"><Localized k="history.reset" /></Link>
          </div>
        </div>
      </form>

      {items.length === 0 ? (
        <div className="panel p-10 text-center">
          <p className="muted text-sm">{total > 0 ? 'No analyses match these filters.' : 'You have not run any analyses yet.'}</p>
          {(riskLevel || category || query) && (
            <p className="muted mt-2 text-xs">
              <Link href="/dashboard/history" className="text-low underline underline-offset-4">Clear filters</Link>
            </p>
          )}
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="muted tnum text-sm">
              {items.length} of <span className="font-semibold">{total}</span> analys{total === 1 ? 'is' : 'es'}
            </p>
            <PrintButton />
          </div>

          <div className="overflow-x-auto rounded-lg border border-line">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-surface-1/30">
                  <th className="px-4 py-3 text-left text-[0.65rem] font-semibold uppercase tracking-wider text-inksoft">Score</th>
                  <th className="px-4 py-3 text-left text-[0.65rem] font-semibold uppercase tracking-wider text-inksoft">Category</th>
                  <th className="px-4 py-3 text-left text-[0.65rem] font-semibold uppercase tracking-wider text-inksoft">Summary</th>
                  <th className="px-4 py-3 text-left text-[0.65rem] font-semibold uppercase tracking-wider text-inksoft">Date</th>
                  <th className="px-4 py-3 text-right text-[0.65rem] font-semibold uppercase tracking-wider text-inksoft">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {items.map((item) => (
                  <tr key={item.id} className="group hover:bg-surface-1/20">
                    <td className="p-4">
                      <div className="flex items-baseline gap-1">
                        <span className="tnum text-xl font-bold">{item.riskScore}</span>
                        <span className="faint text-[0.65rem]">/100</span>
                      </div>
                      <div className="mt-1"><Badge tone={riskTone(item.riskLevel)}>{item.riskLevel.charAt(0).toUpperCase() + item.riskLevel.slice(1)}</Badge></div>
                    </td>
                    <td className="p-4">{categoryLabel(item.category)}</td>
                    <td className="p-4 max-w-xs truncate text-inksoft">{truncate(item.summary)}</td>
                    <td className="p-4 text-xs faint">{formatDate(item.createdAt)}</td>
                    <td className="p-4 text-right"><DeleteAnalysisButton id={item.id} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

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
