import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { SlidersHorizontal, ShieldCheck, Plus, Trash2 } from 'lucide-react';
import { getCurrentUser } from '@/lib/dal';
import * as db from '@/lib/db';
import { Skeleton } from '@/components/ui/Skeleton';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { redactConfigValue } from '@/lib/admin-config';

function ConfigSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-live="polite">
      <span className="sr-only">Loading system settings…</span>
      <Skeleton className="h-40 w-full" />
    </div>
  );
}

async function ConfigContent() {
  'use server';
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/admin/config');
  if (user.role !== 'admin') redirect('/dashboard');

  const { items } = await db.findMany('system_settings', { sort: { key: 1 } });

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
      <div className="flex items-start justify-between gap-4 sm:flex-col sm:gap-3">
        <div>
          <p className="eyebrow flex items-center gap-2"><SlidersHorizontal aria-hidden="true" className="h-3.5 w-3.5" /> System configuration</p>
          <h1 className="section-title mt-2">Configuration</h1>
          <p className="muted mt-2 text-sm">
            System settings stored in the database. Editable only by administrators.
          </p>
        </div>
        <Button asChild><a href="/admin">Back to dashboard</a></Button>
      </div>

      <div className="mt-5 overflow-x-auto border border-line rounded-lg">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line bg-surface-1/30">
              <th className="text-left pb-3 text-[0.65rem] font-semibold text-inksoft uppercase tracking-wider">Key</th>
              <th className="text-left pb-3 text-[0.65rem] font-semibold text-inksoft uppercase tracking-wider">Value</th>
              <th className="text-right pb-3 text-[0.65rem] font-semibold text-inksoft uppercase tracking-wider">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {items.map((setting) => (
              <tr key={setting.key} className="group hover:bg-surface-1/20">
                <td className="p-4 faint text-xs truncate max-w-xs">{setting.key}</td>
                <td className="p-4 faint text-xs truncate max-w-xs">
                  {setting.value == null ? '-' : JSON.stringify(redactConfigValue(setting.key, setting.value))}
                </td>
                <td className="p-4 text-right">
                  <Button variant="quiet" className="text-xs" asChild>
                    <a href={`/admin/config/${setting.id}`}><ShieldCheck className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />Edit</a>
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {items.length === 0 && (
        <div className="mt-5 panel p-10 text-center">
          <p className="muted text-sm">No system settings configured yet.</p>
        </div>
      )}
    </main>
  );
}

export default function ConfigPage() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
      <Suspense fallback={<ConfigSkeleton />}>
        <ConfigContent />
      </Suspense>
    </div>
  );
}
