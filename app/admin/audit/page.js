import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { Clock, ShieldCheck, FileText } from 'lucide-react';
import { getCurrentUser } from '@/lib/dal';
import { listModerationLogs } from '@/lib/threats';
import { Skeleton } from '@/components/ui/Skeleton';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

function AuditSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-live="polite">
      <span className="sr-only">Loading audit log…</span>
      <Skeleton className="h-40 w-full" />
    </div>
  );
}

async function AuditContent({ searchParams }) {
  const params = await searchParams;
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/admin/audit');
  if (user.role !== 'moderator' && user.role !== 'admin') redirect('/dashboard');

  const page = Math.max(1, Number.parseInt(params.get('page'), 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(params.get('limit'), 10) || 20));

  const { items, total } = await listModerationLogs({ user, page, limit });
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const currentPage = Math.min(page, totalPages);

  const ACTION_LABELS = {
    'admin.report.review': 'Report reviewed',
    'admin.threat.review': 'Threat reviewed',
    'admin.threat.archive': 'Threat archived',
    'admin.user.update': 'User updated',
    'report.submit': 'Report submitted',
    'analysis.delete': 'Analysis deleted',
  };

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
      <div className="flex items-start justify-between gap-4 sm:flex-col sm:gap-3">
        <div>
          <p className="eyebrow flex items-center gap-2"><FileText aria-hidden="true" className="h-3.5 w-3.5" /> Audit log</p>
          <h1 className="section-title mt-2">Audit log</h1>
          <p className="muted mt-2 text-sm">
            Moderation and administrative actions. Non-admins see only their own actions.
          </p>
        </div>
        <Button asChild><a href="/admin">Back to dashboard</a></Button>
      </div>

      <p className="muted text-sm tnum">{items.length} of <span className="font-semibold">{total}</span> entr{total === 1 ? 'y' : 'ies'}</p>

      {items.length === 0 ? (
        <div className="mt-5 panel p-10 text-center">
          <p className="muted text-sm">No audit entries yet.</p>
        </div>
      ) : (
        <>
          <div className="mt-5 overflow-x-auto border border-line rounded-lg">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-surface-1/30">
                  <th className="text-left pb-3 text-[0.65rem] font-semibold text-inksoft uppercase tracking-wider">Action</th>
                  <th className="text-left pb-3 text-[0.65rem] font-semibold text-inksoft uppercase tracking-wider">Target</th>
                  <th className="text-left pb-3 text-[0.65rem] font-semibold text-inksoft uppercase tracking-wider">Actor</th>
                  <th className="text-left pb-3 text-[0.65rem] font-semibold text-inksoft uppercase tracking-wider">When</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {items.map((entry) => (
                  <tr key={`${entry.createdAt}-${entry.action}`} className="group hover:bg-surface-1/20">
                    <td className="p-4">{ACTION_LABELS[entry.action] || entry.action}</td>
                    <td className="p-4 faint text-xs">{entry.targetType || '-'}: {entry.targetId || '-'}</td>
                    <td className="p-4 faint text-xs">{String(entry.actorId).slice(0, 8)}…</td>
                    <td className="p-4 faint text-xs">{new Date(entry.createdAt).toISOString().slice(0, 16)}</td>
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

export default function AuditPage({ searchParams }) {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
      <Suspense fallback={<AuditSkeleton />}>
        <AuditContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
