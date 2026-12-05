import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { Users, ChevronRight, Edit2, UserX, ShieldCheck } from 'lucide-react';
import { getCurrentUser } from '@/lib/dal';
import * as db from '@/lib/db';
import { Skeleton } from '@/components/ui/Skeleton';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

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
  'use server';
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/admin/users');
  if (user.role !== 'admin') redirect('/dashboard');

  const [items, total] = await Promise.all([
    db.findMany('users', { sort: { createdAt: -1 }, limit: 100 }),
    db.count('users'),
  ]);

  const publicUser = (u) => {
    const { passwordHash, ...rest } = u;
    return rest;
  };

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
      <div className="flex items-start justify-between gap-4 sm:flex-col sm:gap-3">
        <div>
          <p className="eyebrow flex items-center gap-2"><Users aria-hidden="true" className="h-3.5 w-3.5" /> User management</p>
          <h1 className="section-title mt-2">Users</h1>
          <p className="muted mt-2 text-sm">
            Manage platform accounts. Suspended users cannot sign in or submit analyses or reports.
          </p>
        </div>
        <Button asChild>
          <a href="/admin">Back to dashboard</a>
        </Button>
      </div>

      <p className="muted text-sm tnum">{total} account{total === 1 ? '' : 's'}</p>

      <div className="mt-5 overflow-x-auto border border-line rounded-lg">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line bg-surface-1/30">
              <th className="text-left pb-3 text-[0.65rem] font-semibold text-inksoft uppercase tracking-wider">Name</th>
              <th className="text-left pb-3 text-[0.65rem] font-semibold text-inksoft uppercase tracking-wider">Email</th>
              <th className="text-left pb-3 text-[0.65rem] font-semibold text-inksoft uppercase tracking-wider">Role</th>
              <th className="text-left pb-3 text-[0.65rem] font-semibold text-inksoft uppercase tracking-wider">Status</th>
              <th className="text-left pb-3 text-[0.65rem] font-semibold text-inksoft uppercase tracking-wider">Joined</th>
              <th className="text-right pb-3 text-[0.65rem] font-semibold text-inksoft uppercase tracking-wider">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {items.map((u) => {
              const u2 = publicUser(u);
              return (
                <tr key={u2.id} className="group hover:bg-surface-1/20">
                  <td className="p-4">{u2.name}</td>
                  <td className="p-4 faint text-xs">{u2.email}</td>
                  <td className="p-4"><Badge tone="neutral">{u2.role}</Badge></td>
                  <td className="p-4"><Badge tone={u2.status === 'suspended' ? 'high' : 'low'}>{u2.status}</Badge></td>
                  <td className="p-4 faint text-xs">{new Date(u2.createdAt).toISOString().slice(0, 10)}</td>
                  <td className="p-4 text-right">
                    <Button variant="quiet" className="text-xs" asChild>
                      <a href={`/admin/users/${u2.id}`}><Edit2 className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />Edit</a>
                    </Button>
                    {u2.role !== 'admin' && (
                      <Button variant="quiet" className="text-xs ml-2" asChild>
                        <a href={`/admin/users/${u2.id}`}><UserX className="h-3.5 w-3.5" aria-hidden="true" /></a>
                      </Button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="faint mt-5 text-[0.7rem] text-center">
        Role changes take effect on the next sign-in. Administrators cannot suspend themselves.
      </p>
    </main>
  );
}

export default function UsersPage() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
      <Suspense fallback={<UsersSkeleton />}>
        <UsersContent />
      </Suspense>
    </div>
  );
}
