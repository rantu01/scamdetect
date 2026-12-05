import { Suspense } from 'react';
import Link from 'next/link';
import { connection } from 'next/server';
import { Globe } from 'lucide-react';
import { listThreats } from '@/lib/threats';
import { Skeleton } from '@/components/ui/Skeleton';
import { Badge } from '@/components/ui/Badge';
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

const STATUS_TONES = { verified: 'low', reference: 'neutral', pending: 'mid' };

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
        <p className="muted mt-2 text-sm">
          A searchable record of reported patterns. Source and verification status are shown for every record; allegations are never published as verified facts.
        </p>
      </div>

      <form key={`${category}-${status}-${query}`} method="get" action="/threats" className="panel space-y-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-end gap-3 md:gap-4">
          <select name="category" defaultValue={category} className="field w-full rounded-lg border border-line bg-surface-1/40 px-3 py-2 text-sm focus:border-low sm:w-auto">
            <option value="">All categories</option>
            {Object.keys(CATEGORY_LABELS).map((value) => (
              <option key={value} value={value}>{categoryLabel(value)}</option>
            ))}
          </select>
          <select name="verificationStatus" defaultValue={status} className="field w-full rounded-lg border border-line bg-surface-1/40 px-3 py-2 text-sm focus:border-low sm:w-auto">
            <option value="">All sources</option>
            <option value="verified">Verified</option>
            <option value="reference">Reference patterns</option>
            <option value="pending">Pending review</option>
          </select>
          <input
            name="q"
            defaultValue={query}
            placeholder="Search domains, patterns, or categories"
            className="field w-full rounded-lg border border-line bg-surface-1/40 px-3 py-2 text-sm focus:border-low sm:w-auto lg:w-64"
          />
          <div className="flex w-full gap-2 sm:w-auto">
            <button type="submit" className="btn btn-primary flex-1 px-4 py-2 text-sm sm:flex-initial"><Localized k="history.apply" /></button>
            <Link href="/threats" className="btn btn-quiet flex-1 px-4 py-2 text-sm sm:flex-initial"><Localized k="history.reset" /></Link>
          </div>
        </div>
      </form>

      {items.length === 0 ? (
        <div className="panel p-10 text-center">
          <p className="muted text-sm">{total > 0 ? 'No threat records match these filters.' : 'No verified threat records have been published yet.'}</p>
          {(category || status || query) && (
            <p className="muted mt-2 text-xs">
              <Link href="/threats" className="text-low underline underline-offset-4">Clear filters</Link>
            </p>
          )}
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between gap-3">
            <p className="muted tnum text-sm">
              {items.length} of <span className="font-semibold">{total}</span> record{total === 1 ? '' : 's'}
            </p>
          </div>

          <div className="overflow-x-auto rounded-lg border border-line">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-surface-1/30">
                  <th className="px-4 py-3 text-left text-[0.65rem] font-semibold uppercase tracking-wider text-inksoft">Title</th>
                  <th className="px-4 py-3 text-left text-[0.65rem] font-semibold uppercase tracking-wider text-inksoft">Category</th>
                  <th className="px-4 py-3 text-left text-[0.65rem] font-semibold uppercase tracking-wider text-inksoft">Source</th>
                  <th className="px-4 py-3 text-left text-[0.65rem] font-semibold uppercase tracking-wider text-inksoft">Verification</th>
                  <th className="px-4 py-3 text-left text-[0.65rem] font-semibold uppercase tracking-wider text-inksoft">Domain</th>
                  <th className="px-4 py-3 text-left text-[0.65rem] font-semibold uppercase tracking-wider text-inksoft">Reported</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {items.map((record) => (
                  <tr key={record.id} className="group hover:bg-surface-1/20">
                    <td className="p-4">{truncate(record.title)}</td>
                    <td className="p-4">{categoryLabel(record.category)}</td>
                    <td className="p-4 text-xs faint">{record.source}</td>
                    <td className="p-4"><Badge tone={STATUS_TONES[record.verificationStatus] || 'neutral'}>{record.verificationStatus}</Badge></td>
                    <td className="p-4 max-w-xs truncate text-xs faint">{record.domain || '—'}</td>
                    <td className="p-4 text-xs faint">{formatDate(record.dateReported)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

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
