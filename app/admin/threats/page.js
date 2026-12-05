import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { Globe, ShieldCheck, Archive, ChevronRight } from 'lucide-react';
import { getCurrentUser } from '@/lib/dal';
import { listThreats } from '@/lib/threats';
import { Skeleton } from '@/components/ui/Skeleton';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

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
  const params = await searchParams;
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/admin/threats');
  if (user.role !== 'moderator' && user.role !== 'admin') redirect('/dashboard');

  const status = params.get('verificationStatus');
  const query = params.get('q')?.trim() || '';
  const page = Math.max(1, Number.parseInt(params.get('page'), 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(params.get('limit'), 10) || 20));

  const filteredParams = new URLSearchParams(params);
  if (!status) filteredParams.delete('verificationStatus');
  if (!query) filteredParams.delete('q');

  const { items, total } = await listThreats({ params: filteredParams, page, limit });
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const currentPage = Math.min(page, totalPages);

  const STATUS_TONES = { verified: 'low', reference: 'neutral', pending: 'mid' };

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
      <div className="flex items-start justify-between gap-4 sm:flex-col sm:gap-3">
        <div>
          <p className="eyebrow flex items-center gap-2"><Globe aria-hidden="true" className="h-3.5 w-3.5" /> Threat intelligence review</p>
          <h1 className="section-title mt-2">Threat records</h1>
          <p className="muted mt-2 text-sm">
            Review and verify reported domains and patterns. Verified records feed the analysis engine threat-intelligence lookup.
          </p>
        </div>
        <Button asChild><a href="/admin">Back to dashboard</a></Button>
      </div>

      <div className="mt-5 panel p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap gap-3 md:gap-5 items-end">
          <select defaultValue={status || ''} className="field text-sm border border-line rounded-lg bg-surface-1/40 px-3 py-2 focus:border-low w-full sm:w-auto">
            <option value="">All sources</option>
            <option value="verified">Verified</option>
            <option value="reference">Reference patterns</option>
            <option value="pending">Pending review</option>
          </select>
          <input
            defaultValue={query}
            placeholder="Search domains, patterns, or categories"
            className="field text-sm border border-line rounded-lg bg-surface-1/40 px-3 py-2 w-full sm:w-auto lg:w-64 focus:border-low"
          />
          <div className="flex gap-2 w-full sm:w-auto">
            <button type="button" className="btn btn-primary text-sm px-4 py-2 flex-1 sm:flex-initial">Apply</button>
            <button type="button" className="btn btn-quiet text-sm px-4 py-2 flex-1 sm:flex-initial">Reset</button>
          </div>
        </div>
      </div>

      <p className="muted text-sm tnum">{items.length} of <span className="font-semibold">{total}</span> record{total === 1 ? '' : 's'}</p>

      {items.length === 0 ? (
        <div className="mt-5 panel p-10 text-center">
          <p className="muted text-sm">No threat records match these filters.</p>
        </div>
      ) : (
        <>
          <div className="mt-5 overflow-x-auto border border-line rounded-lg">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-surface-1/30">
                  <th className="text-left pb-3 text-[0.65rem] font-semibold text-inksoft uppercase tracking-wider">Title</th>
                  <th className="text-left pb-3 text-[0.65rem] font-semibold text-inksoft uppercase tracking-wider">Category</th>
                  <th className="text-left pb-3 text-[0.65rem] font-semibold text-inksoft uppercase tracking-wider">Source</th>
                  <th className="text-left pb-3 text-[0.65rem] font-semibold text-inksoft uppercase tracking-wider">Verification</th>
                  <th className="text-left pb-3 text-[0.65rem] font-semibold text-inksoft uppercase tracking-wider">Domain</th>
                  <th className="text-right pb-3 text-[0.65rem] font-semibold text-inksoft uppercase tracking-wider">Review</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {items.map((record) => (
                  <tr key={record.id} className="group hover:bg-surface-1/20">
                    <td className="p-4">{record.title}</td>
                    <td className="p-4">{record.category.replace(/_/g, ' ')}</td>
                    <td className="p-4 faint text-xs">{record.source}</td>
                    <td className="p-4"><Badge tone={STATUS_TONES[record.verificationStatus] || 'neutral'}>{record.verificationStatus}</Badge></td>
                    <td className="p-4 faint text-xs truncate max-w-xs">{record.domain || '-'}</td>
                    <td className="p-4 text-right">
                      <Button variant="outline" className="text-xs" asChild>
                        <a href={`/admin/threats/${record.id}`}><ShieldCheck className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />Review</a>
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

export default function ThreatsPage({ searchParams }) {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
      <Suspense fallback={<ThreatsSkeleton />}>
        <ThreatsContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
