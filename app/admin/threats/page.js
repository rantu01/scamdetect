import { Suspense } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Globe } from 'lucide-react';
import { getCurrentUser } from '@/lib/dal';
import { listThreats } from '@/lib/threats';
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
        <Button variant="outline" render={<Link href="/admin" />}>Back to dashboard</Button>
      </div>

      <Card className="p-5 sm:p-6">
        <form key={`${status}-${query}`} method="get" action="/admin/threats" className="flex flex-wrap items-end gap-3 md:gap-4">
          <select name="verificationStatus" defaultValue={status} className="field h-9 w-full py-1.5 text-sm sm:w-auto">
            <option value="">All sources</option>
            <option value="verified">Verified</option>
            <option value="reference">Reference patterns</option>
            <option value="pending">Pending review</option>
          </select>
          <Input
            name="q"
            defaultValue={query}
            placeholder="Search domains, patterns, or categories"
            className="h-9 w-full sm:w-auto lg:w-64"
          />
          <div className="flex w-full gap-2 sm:w-auto">
            <Button type="submit" className="flex-1 sm:flex-initial">Apply</Button>
            <Button variant="ghost" render={<Link href="/admin/threats" />} className="flex-1 sm:flex-initial">Reset</Button>
          </div>
        </form>
      </Card>

      <p className="muted font-mono text-xs tnum">{items.length} of <span className="font-semibold text-foreground">{total}</span> record{total === 1 ? '' : 's'}</p>

      {items.length === 0 ? (
        <Card className="p-10 text-center">
          <p className="muted text-sm">No threat records match these filters.</p>
        </Card>
      ) : (
        <>
          <Card className="overflow-hidden py-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-secondary/50">
                  <TableHead className="px-4 py-3 font-mono text-[11px] uppercase tracking-wider">Title</TableHead>
                  <TableHead className="px-4 py-3 font-mono text-[11px] uppercase tracking-wider">Category</TableHead>
                  <TableHead className="px-4 py-3 font-mono text-[11px] uppercase tracking-wider">Source</TableHead>
                  <TableHead className="px-4 py-3 font-mono text-[11px] uppercase tracking-wider">Verification</TableHead>
                  <TableHead className="px-4 py-3 font-mono text-[11px] uppercase tracking-wider">Domain</TableHead>
                  <TableHead className="px-4 py-3 text-right font-mono text-[11px] uppercase tracking-wider">Review</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((record) => (
                  <TableRow key={record.id}>
                    <TableCell className="p-4 whitespace-normal font-medium">{record.title}</TableCell>
                    <TableCell className="p-4">{record.category.replace(/_/g, ' ')}</TableCell>
                    <TableCell className="p-4 font-mono text-xs text-muted-foreground">{record.source}</TableCell>
                    <TableCell className="p-4">
                      <RiskBadge
                        level={record.verificationStatus === 'verified' ? 'high' : record.verificationStatus === 'pending' ? 'medium' : 'neutral'}
                        label={record.verificationStatus}
                      />
                    </TableCell>
                    <TableCell className="p-4 max-w-xs truncate font-mono text-xs text-muted-foreground">{record.domain || '—'}</TableCell>
                    <TableCell className="p-4 text-right">
                      <ThreatReviewAction threatId={record.id} verificationStatus={record.verificationStatus} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>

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
