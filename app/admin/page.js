import { Suspense } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Users, ShieldAlert, Clock, BarChart, Globe, FileText, SlidersHorizontal, ArrowRight } from 'lucide-react';
import { getCurrentUser } from '@/lib/dal';
import * as db from '@/lib/db';
import { Skeleton } from '@/components/ui/Skeleton';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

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

const adminLinks = [
  { href: '/admin/users', label: 'Users', desc: 'Manage roles and status', icon: Users },
  { href: '/admin/reports', label: 'Report queue', desc: 'Verify or reject reports', icon: Clock },
  { href: '/admin/threats', label: 'Threat records', desc: 'Review verified domains', icon: Globe },
  { href: '/admin/audit', label: 'Audit log', desc: 'Inspect platform activity', icon: FileText },
  { href: '/admin/config', label: 'Configuration', desc: 'Database system settings', icon: SlidersHorizontal },
];

async function AdminContent() {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/admin');
  if (user.role !== 'admin') redirect('/dashboard');

  const [totalUsers, totalAnalyses, totalReports, pendingReports, threatCounts, categoryCounts] =
    await Promise.all([
      db.count('users'),
      db.count('analyses'),
      db.count('scam_reports'),
      db.count('scam_reports', { status: 'pending' }),
      db.groupCount('threat_intelligence', 'verificationStatus'),
      db.groupCount('analyses', 'category'),
    ]);

  const stat = (label, value, sub, Icon) => (
    <Card key={label}>
      <CardHeader className="flex flex-row items-start justify-between gap-3 pb-1">
        <div>
          <p className="eyebrow text-[11px]">{label}</p>
          <CardTitle className="mt-1 font-mono text-2xl font-semibold tnum">{value}</CardTitle>
        </div>
        <Icon aria-hidden="true" className="h-5 w-5 shrink-0 text-[var(--signal-safe)]" />
      </CardHeader>
      <CardContent>
        {sub && <p className="muted text-xs">{sub}</p>}
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-8">
      <div>
        <p className="eyebrow flex items-center gap-2"><ShieldAlert aria-hidden="true" className="h-3.5 w-3.5" /> Admin dashboard</p>
        <h1 className="section-title mt-2">Admin dashboard</h1>
        <p className="muted mt-2 text-sm">
          Platform aggregates for moderation and oversight. All numbers come from stored database records.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stat('Total users', totalUsers, 'Registered accounts', Users)}
        {stat('Total analyses', totalAnalyses, 'Scam checks run', BarChart)}
        {stat('Total reports', totalReports, 'Community submissions', ShieldAlert)}
        {stat('Pending review', pendingReports, 'Awaiting moderator action', Clock)}
      </div>

      <section>
        <p className="eyebrow mb-3">Administration tools</p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {adminLinks.map(({ href, label, desc, icon: Icon }) => (
            <Link key={href} href={href} className="block">
              <Card className="panel-hover flex h-full flex-col justify-between p-4">
                <div className="flex items-center justify-between">
                  <Icon aria-hidden="true" className="h-4 w-4 text-[var(--signal-safe)]" />
                  <ArrowRight aria-hidden="true" className="h-3.5 w-3.5 text-inkfaint" />
                </div>
                <div className="mt-3">
                  <p className="text-sm font-semibold">{label}</p>
                  <p className="muted mt-0.5 text-xs">{desc}</p>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      <Card className="p-5 sm:p-6">
        <p className="eyebrow mb-3">Analyses by category</p>
        {Object.keys(categoryCounts || {}).length === 0 ? (
          <p className="muted text-xs">No analyses recorded yet.</p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {Object.entries(categoryCounts).map(([category, count]) => (
              <div key={category} className="rounded-lg border border-border bg-secondary/40 p-3">
                <p className="text-xs font-medium text-muted-foreground">{category.replace(/_/g, ' ')}</p>
                <p className="mt-1 font-mono text-lg font-semibold tnum">{count}</p>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card className="p-5 sm:p-6">
        <p className="eyebrow mb-3">Threats by verification status</p>
        <div className="grid gap-2 sm:grid-cols-3">
          {Object.entries(threatCounts || {}).map(([status, count]) => (
            <div key={status} className="rounded-lg border border-border bg-secondary/40 p-3">
              <p className="text-xs font-medium text-muted-foreground">{status}</p>
              <p className="mt-1 font-mono text-lg font-semibold tnum">{count}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

export default function AdminPage() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
      <Suspense fallback={<AdminSkeleton />}>
        <AdminContent />
      </Suspense>
    </main>
  );
}
