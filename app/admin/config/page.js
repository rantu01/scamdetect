import { Suspense } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { SlidersHorizontal } from 'lucide-react';
import { getCurrentUser } from '@/lib/dal';
import * as db from '@/lib/db';
import { Skeleton } from '@/components/ui/Skeleton';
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
import { redactConfigValue } from '@/lib/admin-config';
import { AdminConfigAddForm, AdminConfigDeleteButton } from '@/components/admin/AdminActions';

function ConfigSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-live="polite">
      <span className="sr-only">Loading system settings…</span>
      <Skeleton className="h-40 w-full" />
    </div>
  );
}

async function ConfigContent() {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/admin/config');
  if (user.role !== 'admin') redirect('/dashboard');

  const items = await db.findMany('system_settings', { sort: { key: 1 }, limit: 100 });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="eyebrow flex items-center gap-2"><SlidersHorizontal aria-hidden="true" className="h-3.5 w-3.5" /> System configuration</p>
          <h1 className="section-title mt-2">Configuration</h1>
          <p className="muted mt-2 text-sm">
            System settings stored in the database. Editable only by administrators; secret keys are redacted.
          </p>
        </div>
        <Button variant="outline" render={<Link href="/admin" />}>Back to dashboard</Button>
      </div>

      <AdminConfigAddForm />

      <Card className="overflow-hidden py-0">
        <Table>
          <TableHeader>
            <TableRow className="bg-secondary/50">
              <TableHead className="px-4 py-3 font-mono text-[11px] uppercase tracking-wider">Key</TableHead>
              <TableHead className="px-4 py-3 font-mono text-[11px] uppercase tracking-wider">Value</TableHead>
              <TableHead className="px-4 py-3 text-right font-mono text-[11px] uppercase tracking-wider">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((setting) => (
              <TableRow key={setting.id || setting.key}>
                <TableCell className="p-4 max-w-xs truncate font-mono text-xs">{setting.key}</TableCell>
                <TableCell className="p-4 max-w-md truncate font-mono text-xs text-muted-foreground">
                  {setting.value == null ? '—' : JSON.stringify(redactConfigValue(setting.key, setting.value))}
                </TableCell>
                <TableCell className="p-4 text-right">
                  <AdminConfigDeleteButton settingKey={setting.key} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      {items.length === 0 && (
        <Card className="p-10 text-center">
          <p className="muted text-sm">No system settings configured yet.</p>
        </Card>
      )}
    </div>
  );
}

export default function ConfigPage() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
      <Suspense fallback={<ConfigSkeleton />}>
        <ConfigContent />
      </Suspense>
    </main>
  );
}
