import { Suspense } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Globe } from 'lucide-react';
import { getCurrentUser } from '@/lib/dal';
import { listThreats } from '@/lib/threats';
import { Skeleton } from '@/components/ui/Skeleton';
import { Badge } from '@/components/ui/Badge';
import { ButtonLink } from '@/components/ui/Button';
import { PaginationControls } from '@/components/ui/PaginationControls';
import { ThreatReviewAction } from '@/components/admin/AdminActions';

function ThreatsSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-live="polite">
      <span className="sr-only">Loading threat records…</span>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Skeleton className="h-24" /><Skeleton className="h-24" /><Skeleton className="h-24" /><Skeleton className="h-24" />
      </div>
      <Skeleton className="h-40 w-full" />
    </div>
  );
}

async function ThreatsContent({ searchParams }) {
  const rawParams = (await searchParams) || {};
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/admin/threats');
  if (user.role !== 'moderator' && user.role !== 'admin') redirect('/dashboard');

  const status = typeof rawParams.verificationStatus === 'string' ? rawParams.verificationStatus : '';
  const query = typeof rawParams.q === 'string' ? rawParams.q.trim() : '';
  const page = Math.max(1, Number.parseInt(rawParams.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(rawParams.limit, 10) || 20));

  const filteredParams = new URLSearchParams();
  if (status) filteredParams.set('verificationStatus', status);
  if (query) filteredParams.set('q', query);

  const { items, total } = await listThreats({ params: filteredParams, page, limit });
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const currentPage = Math.min(page, totalPages);

  const STATUS_TONES = { verified: 'low', reference: 'neutral', pending: 'mid' };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="eyebrow flex items-center gap-2"><Globe aria-hidden="true" className="h-3.5 w-3.5" /> Threat intelligence review</p>
          <h1 className="section-title mt-2">Threat records</h1>
          <p className="muted mt-2 text-sm">
            Review and verify reported domains and patterns. Verified records feed the analysis engine threat-intelligence lookup.
          </p>
        </div>
        <ButtonLink href="/admin" variant="outline">Back to dashboard</ButtonLink>
      </div>

      <form method="get" action="/admin/threats" className="panel space-y-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-end gap-3 md:gap-4">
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
            <button type="submit" className="btn btn-primary flex-1 px-4 py-2 text-sm sm:flex-initial">Apply</button>
            <Link href="/admin/threats" className="btn btn-quiet flex-1 px-4 py-2 text-sm sm:flex-initial">Reset</Link>
          </div>
        </div>
      </form>

      <p className="muted tnum text-sm">{items.length} of <span className="font-semibold">{total}</span> record{total === 1 ? '' : 's'}</p>

      {items.length === 0 ? (
        <div className="panel p-10 text-center">
          <p className="muted text-sm">No threat records match these filters.</p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-lg border border-line">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-surface-1/30">
                  <th className="px-4 py-3 text-left text-[0.65rem] font-semibold uppercase tracking-wider text-inksoft">Title</th>
                  <th className="px-4 py-3 text-left text-[0.65rem] font-semibold uppercase tracking-wider text-inksoft">Category</th>
                  <th className="px-4 py-3 text-left text-[0.65rem] font-semibold uppercase tracking-wider text-inksoft">Source</th>
                  <th className="px-4 py-3 text-left text-[0.65rem] font-semibold uppercase tracking-wider text-inksoft">Verification</th>
                  <th className="px-4 py-3 text-left text-[0.65rem] font-semibold uppercase tracking-wider text-inksoft">Domain</th>
                  <th className="px-4 py-3 text-right text-[0.65rem] font-semibold uppercase tracking-wider text-inksoft">Review</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {items.map((record) => (
                  <tr key={record.id} className="group hover:bg-surface-1/20">
                    <td className="p-4">{record.title}</td>
                    <td className="p-4">{record.category.replace(/_/g, ' ')}</td>
                    <td className="p-4 text-xs faint">{record.source}</td>
                    <td className="p-4"><Badge tone={STATUS_TONES[record.verificationStatus] || 'neutral'}>{record.verificationStatus}</Badge></td>
                    <td className="p-4 max-w-xs truncate text-xs faint">{record.domain || '—'}</td>
                    <td className="p-4 text-right">
                      <ThreatReviewAction threatId={record.id} verificationStatus={record.verificationStatus} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <PaginationControls
            currentPage={currentPage}
            totalPages={totalPages}
            basePath="/admin/threats"
            searchParamsObj={{ verificationStatus: status, q: query }}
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
