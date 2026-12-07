import { Suspense } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  ArrowUpRight,
  FileSearch,
  Link2,
  MessageSquareWarning,
  Image as ImageIcon,
  BookOpen,
  Grid,
  ShieldCheck,
} from 'lucide-react';
import { getCurrentUser } from '@/lib/dal';
import * as db from '@/lib/db';
import { Skeleton } from '@/components/ui/Skeleton';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export const metadata = {
  title: 'Dashboard',
  description: 'Your ScamShield activity and quick actions.',
};

const quickActions = [
  { href: '/check', label: 'Check a suspicious message', icon: MessageSquareWarning },
  { href: '/analyze/url', label: 'Analyze a URL', icon: Link2 },
  { href: '/analyze/image', label: 'Upload a screenshot', icon: ImageIcon },
  { href: '/dashboard/history', label: 'Analysis history', icon: FileSearch },
  { href: '/dashboard/reports', label: 'Submit / view scam reports', icon: ArrowUpRight },
  { href: '/learn', label: 'Explore safety guides', icon: BookOpen },
];

const serviceQuickActions = [
  { href: '/services/password-analyzer', label: 'Password Analyzer', icon: ShieldCheck, public: true },
  { href: '/services/currency-calculator', label: 'Currency Calculator', icon: Link2, public: true },
  { href: '/services/bill-tracker', label: 'Bill Tracker', icon: Grid, public: false },
  { href: '/services/job-tracker', label: 'Job Tracker', icon: Grid, public: false },
  { href: '/services/gov-tracker', label: 'Gov Service Tracker', icon: Grid, public: false },
  { href: '/services/document-vault', label: 'Document Vault', icon: ShieldCheck, public: false },
];

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toISOString().slice(0, 10);
}

async function DashboardContent() {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/dashboard');

  const [totalAnalyses, highRisk, reports, saved] = await Promise.all([
    db.count('analyses', { userId: user.id }),
    db.count('analyses', { userId: user.id, riskLevel: { $in: ['high', 'critical'] } }),
    db.count('scam_reports', { reporterId: user.id }),
    db.count('saved_threats', { userId: user.id }),
  ]);

  const stats = [
    { label: 'Total analyses', value: totalAnalyses },
    { label: 'High-risk detections', value: highRisk },
    { label: 'Reports submitted', value: reports },
    { label: 'Saved threats', value: saved },
  ];

  return (
    <div className="space-y-8">
      <div>
        <p className="eyebrow">Your workspace</p>
        <h1 className="section-title mt-2">Welcome, {user.name}</h1>
        <p className="muted mt-2 font-mono text-xs">
          Member since {formatDate(user.createdAt)} · Role: {user.role} · Last sign-in: {formatDate(user.lastLoginAt)}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardHeader className="pb-1">
              <CardTitle className="font-mono text-3xl font-semibold tnum">{stat.value}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="muted text-xs">{stat.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <section aria-labelledby="quick-actions">
        <h2 id="quick-actions" className="eyebrow">Quick actions</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {quickActions.map(({ href, label, icon: Icon }) => (
            <Link key={label} href={href} className="block">
              <Card className="panel-hover flex flex-row items-center justify-between gap-3 p-4 text-sm font-medium">
                <span className="flex items-center gap-3">
                  <Icon aria-hidden="true" className="h-4 w-4 text-[var(--signal-safe)]" />
                  {label}
                </span>
                <ArrowUpRight aria-hidden="true" className="h-4 w-4 text-inkfaint" />
              </Card>
            </Link>
          ))}
        </div>
      </section>

      <p className="text-xs leading-relaxed text-inkfaint">
        All numbers above are counted from stored records. No sample or placeholder statistics are used.
      </p>

      <section aria-labelledby="service-quick-actions">
        <h2 id="service-quick-actions" className="eyebrow">All Services</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {serviceQuickActions.map(({ href, label, icon: Icon, public: isPublic }) => (
            <Link key={label} href={href} className="block">
              <Card className="panel-hover flex flex-row items-center justify-between gap-3 p-4 text-sm font-medium">
                <span className="flex items-center gap-3">
                  <Icon aria-hidden="true" className="h-4 w-4 text-[var(--signal-safe)]" />
                  {label}
                </span>
                {!isPublic && (
                  <span className="text-[10px] font-mono text-blue">Member</span>
                )}
              </Card>
            </Link>
          ))}
        </div>
        <p className="mt-3 text-xs text-inkfaint">
          Items marked <span className="font-mono">Member</span> require login. Visit <Link href="/services">Service Hub</Link> for the full catalog.
        </p>
      </section>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-live="polite">
      <span className="sr-only">Loading dashboard…</span>
      <Skeleton className="h-10 w-64" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Skeleton className="h-24" /><Skeleton className="h-24" /><Skeleton className="h-24" /><Skeleton className="h-24" />
      </div>
      <Skeleton className="h-40 w-full" />
    </div>
  );
}

export default function DashboardPage() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardContent />
      </Suspense>
    </main>
  );
}
