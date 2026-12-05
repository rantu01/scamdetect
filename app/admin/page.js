import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { Gauge, Users, ShieldAlert, Clock, BarChart } from 'lucide-react';
import { getCurrentUser } from '@/lib/dal';
import * as db from '@/lib/db';
import { Skeleton } from '@/components/ui/Skeleton';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

function AdminSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-live="polite">
      <span className="sr-only">Loading admin dashboard…</span>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Skeleton className="h-24" /><Skeleton className="h-24" /><Skeleton className="h-24" /><Skeleton className="h-24" />
      </div>
      <Skeleton className="h-40 w-full" />
    </div>
  );
}

async function AdminContent() {
  'use server';
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/admin');
  if (user.role !== 'admin') redirect('/dashboard');

  const [totalUsers, totalAnalyses, totalReports, pendingReports, threatCounts, categoryCounts, riskCounts] =
    await Promise.all([
      db.count('users'),
      db.count('analyses'),
      db.count('scam_reports'),
      db.count('scam_reports', { status: 'pending' }),
      db.groupCount('threat_intelligence', 'verificationStatus'),
      db.groupCount('analyses', 'category'),
      db.groupCount('analyses', 'riskLevel'),
    ]);

  const stat = (label, value, sub, Icon) => (
    <div key={label} className="panel p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="eyebrow text-[0.65rem]">{label}</p>
          <p className="tnum text-2xl font-bold">{value}</p>
          {sub && <p className="muted mt-1 text-xs">{sub}</p>}
        </div>
        <Icon aria-hidden="true" className="h-5 w-5 shrink-0 text-low" />
      </div>
    </div>
  );

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
      <div>
        <p className="eyebrow flex items-center gap-2"><ShieldAlert aria-hidden="true" className="h-3.5 w-3.5" /> Admin dashboard</p>
        <h1 className="section-title mt-2">Admin dashboard</h1>
        <p className="muted mt-2 text-sm">
          Platform aggregates for moderation and oversight. All numbers come from stored records.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stat('Total users', totalUsers, 'Registered accounts', Users)}
        {stat('Total analyses', totalAnalyses, 'Scam checks run', BarChart)}
        {stat('Total reports', totalReports, 'Community submissions', ShieldAlert)}
        {stat('Pending review', pendingReports, 'Awaiting moderator action', Clock)}
      </div>

      <section className="mt-8 panel p-5 sm:p-6">
        <p className="eyebrow mb-3">Reports by category</p>
        <div className="grid gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {Object.entries(categoryCounts || {}).map(([category, count]) => (
            <div key={category} className="rounded-lg border border-line bg-surface-1/40 p-3">
              <p className="text-xs font-semibold text-inksoft">{category.replace(/_/g, ' ')}</p>
              <p className="tnum text-lg font-bold">{count}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-8 panel p-5 sm:p-6">
        <p className="eyebrow mb-3">Threats by verification status</p>
        <div className="grid gap-2 sm:grid-cols-3">
          {Object.entries(threatCounts || {}).map(([status, count]) => (
            <div key={status} className="rounded-lg border border-line bg-surface-1/40 p-3">
              <p className="text-xs font-semibold text-inksoft">{status}</p>
              <p className="tnum text-lg font-bold">{count}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}

export default function AdminPage() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
      <Suspense fallback={<AdminSkeleton />}>
        <AdminContent />
      </Suspense>
    </div>
  );
}
