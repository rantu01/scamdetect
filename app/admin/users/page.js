import { Suspense } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Users } from 'lucide-react';
import { getCurrentUser } from '@/lib/dal';
import * as db from '@/lib/db';
import { Skeleton } from '@/components/ui/Skeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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
        <Button variant="outline" render={<Link href="/admin" />}>Back to dashboard</Button>
      </div>

      <p className="muted font-mono text-xs tnum">{total} account{total === 1 ? '' : 's'}</p>

      <Card className="overflow-hidden py-0">
        <Table>
          <TableHeader>
            <TableRow className="bg-secondary/50">
              <TableHead className="px-4 py-3 font-mono text-[11px] uppercase tracking-wider">Name</TableHead>
              <TableHead className="px-4 py-3 font-mono text-[11px] uppercase tracking-wider">Email</TableHead>
              <TableHead className="px-4 py-3 font-mono text-[11px] uppercase tracking-wider">Role</TableHead>
              <TableHead className="px-4 py-3 font-mono text-[11px] uppercase tracking-wider">Status</TableHead>
              <TableHead className="px-4 py-3 font-mono text-[11px] uppercase tracking-wider">Joined</TableHead>
              <TableHead className="px-4 py-3 text-right font-mono text-[11px] uppercase tracking-wider">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((u) => (
              <TableRow key={u.id}>
                <TableCell className="p-4 font-medium">{u.name}</TableCell>
                <TableCell className="p-4 font-mono text-xs text-muted-foreground">{u.email}</TableCell>
                <TableCell className="p-4"><Badge variant="outline" className="font-mono text-xs">{u.role}</Badge></TableCell>
                <TableCell className="p-4"><RiskBadge level={u.status === 'suspended' ? 'high' : 'low'} label={u.status} /></TableCell>
                <TableCell className="p-4 font-mono text-xs text-muted-foreground">{u.createdAt ? new Date(u.createdAt).toISOString().slice(0, 10) : '—'}</TableCell>
                <TableCell className="p-4 text-right">
                  <UserRoleAction
                    userId={u.id}
                    currentRole={u.role}
                    currentStatus={u.status}
                    isSelf={String(u.id) === String(user.id)}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <p className="text-center text-xs text-inkfaint">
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
