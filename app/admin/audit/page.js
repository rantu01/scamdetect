import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { FileText } from 'lucide-react';
import { getCurrentUser } from '@/lib/dal';
import * as db from '@/lib/db';
import { Skeleton } from '@/components/ui/Skeleton';
import { ButtonLink } from '@/components/ui/Button';
import { PaginationControls } from '@/components/ui/PaginationControls';

function AuditSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-live="polite">
      <span className="sr-only">Loading audit log…</span>
      <Skeleton className="h-40 w-full" />
    </div>
  );
}

async function AuditContent({ searchParams }) {
  const rawParams = (await searchParams) || {};
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/admin/audit');
  if (user.role !== 'moderator' && user.role !== 'admin') redirect('/dashboard');

  const page = Math.max(1, Number.parseInt(rawParams.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(rawParams.limit, 10) || 20));

  const filter = user.role === 'admin' ? {} : { actorId: await db.toRef(user.id) };
  const [items, total] = await Promise.all([
    db.findMany('audit_logs', { filter, sort: { createdAt: -1 }, skip: (page - 1) * limit, limit }),
    db.count('audit_logs', filter),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));
  const currentPage = Math.min(page, totalPages);

  const ACTION_LABELS = {
    'auth.login': 'Signed in',
    'auth.register': 'Registered',
    'analysis.text': 'Text analysis',
    'analysis.url': 'URL analysis',
    'analysis.image': 'Image OCR analysis',
    'admin.report.review': 'Report reviewed',
    'admin.threat.review': 'Threat reviewed',
    'admin.threat.archive': 'Threat archived',
    'admin.user.update': 'User updated',
    'report.submit': 'Report submitted',
    'analysis.delete': 'Analysis deleted',
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="eyebrow flex items-center gap-2"><FileText aria-hidden="true" className="h-3.5 w-3.5" /> Audit log</p>
          <h1 className="section-title mt-2">Audit log</h1>
          <p className="muted mt-2 text-sm">
            Moderation and administrative actions. Non-admins see only their own actions.
          </p>
        </div>
        <ButtonLink href="/admin" variant="outline">Back to dashboard</ButtonLink>
      </div>

      <p className="muted tnum text-sm">{items.length} of <span className="font-semibold">{total}</span> entr{total === 1 ? 'y' : 'ies'}</p>

      {items.length === 0 ? (
        <div className="panel p-10 text-center">
          <p className="muted text-sm">No audit entries yet.</p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-lg border border-line">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-surface-1/30">
                  <th className="px-4 py-3 text-left text-[0.65rem] font-semibold uppercase tracking-wider text-inksoft">Action</th>
                  <th className="px-4 py-3 text-left text-[0.65rem] font-semibold uppercase tracking-wider text-inksoft">Target</th>
                  <th className="px-4 py-3 text-left text-[0.65rem] font-semibold uppercase tracking-wider text-inksoft">Actor</th>
                  <th className="px-4 py-3 text-left text-[0.65rem] font-semibold uppercase tracking-wider text-inksoft">When</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {items.map((entry) => (
                  <tr key={entry.id} className="group hover:bg-surface-1/20">
                    <td className="p-4">{ACTION_LABELS[entry.action] || entry.action}</td>
                    <td className="p-4 text-xs faint">{entry.targetType || '—'}: {entry.targetId || '—'}</td>
                    <td className="p-4 text-xs faint">{entry.actorId ? `${String(entry.actorId).slice(0, 8)}…` : 'guest'}</td>
                    <td className="p-4 text-xs faint">{entry.createdAt ? new Date(entry.createdAt).toISOString().slice(0, 16).replace('T', ' ') : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <PaginationControls
            currentPage={currentPage}
            totalPages={totalPages}
            basePath="/admin/audit"
          />
        </>
      )}
    </div>
  );
}

export default function AuditPage({ searchParams }) {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
      <Suspense fallback={<AuditSkeleton />}>
        <AuditContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
