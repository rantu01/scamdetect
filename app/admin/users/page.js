import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { Users } from 'lucide-react';
import { getCurrentUser } from '@/lib/dal';
import * as db from '@/lib/db';
import { Skeleton } from '@/components/ui/Skeleton';
import { Badge } from '@/components/ui/Badge';
import { ButtonLink } from '@/components/ui/Button';
import { UserRoleAction } from '@/components/admin/AdminActions';

function UsersSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-live="polite">
      <span className="sr-only">Loading users…</span>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Skeleton className="h-24" /><Skeleton className="h-24" /><Skeleton className="h-24" /><Skeleton className="h-24" />
      </div>
      <Skeleton className="h-40 w-full" />
    </div>
  );
}

async function UsersContent() {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/admin/users');
  if (user.role !== 'admin') redirect('/dashboard');

  const [items, total] = await Promise.all([
    db.findMany('users', { sort: { createdAt: -1 }, limit: 100 }),
    db.count('users'),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="eyebrow flex items-center gap-2"><Users aria-hidden="true" className="h-3.5 w-3.5" /> User management</p>
          <h1 className="section-title mt-2">Users</h1>
          <p className="muted mt-2 text-sm">
            Manage platform accounts. Suspended users cannot sign in or submit analyses or reports.
          </p>
        </div>
        <ButtonLink href="/admin" variant="outline">Back to dashboard</ButtonLink>
      </div>

      <p className="muted tnum text-sm">{total} account{total === 1 ? '' : 's'}</p>

      <div className="overflow-x-auto rounded-lg border border-line">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line bg-surface-1/30">
              <th className="px-4 py-3 text-left text-[0.65rem] font-semibold uppercase tracking-wider text-inksoft">Name</th>
              <th className="px-4 py-3 text-left text-[0.65rem] font-semibold uppercase tracking-wider text-inksoft">Email</th>
              <th className="px-4 py-3 text-left text-[0.65rem] font-semibold uppercase tracking-wider text-inksoft">Role</th>
              <th className="px-4 py-3 text-left text-[0.65rem] font-semibold uppercase tracking-wider text-inksoft">Status</th>
              <th className="px-4 py-3 text-left text-[0.65rem] font-semibold uppercase tracking-wider text-inksoft">Joined</th>
              <th className="px-4 py-3 text-right text-[0.65rem] font-semibold uppercase tracking-wider text-inksoft">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {items.map((u) => (
              <tr key={u.id} className="group hover:bg-surface-1/20">
                <td className="p-4">{u.name}</td>
                <td className="p-4 text-xs faint">{u.email}</td>
                <td className="p-4"><Badge tone="neutral">{u.role}</Badge></td>
                <td className="p-4"><Badge tone={u.status === 'suspended' ? 'high' : 'low'}>{u.status}</Badge></td>
                <td className="p-4 text-xs faint">{u.createdAt ? new Date(u.createdAt).toISOString().slice(0, 10) : '—'}</td>
                <td className="p-4 text-right">
                  <UserRoleAction
                    userId={u.id}
                    currentRole={u.role}
                    currentStatus={u.status}
                    isSelf={String(u.id) === String(user.id)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="faint text-center text-[0.7rem]">
        Role changes take effect on the next sign-in. Administrators cannot suspend themselves.
      </p>
    </div>
  );
}

export default function UsersPage() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
      <Suspense fallback={<UsersSkeleton />}>
        <UsersContent />
      </Suspense>
    </main>
  );
}
