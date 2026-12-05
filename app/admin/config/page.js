import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { SlidersHorizontal } from 'lucide-react';
import { getCurrentUser } from '@/lib/dal';
import * as db from '@/lib/db';
import { Skeleton } from '@/components/ui/Skeleton';
import { ButtonLink } from '@/components/ui/Button';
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
        <ButtonLink href="/admin" variant="outline">Back to dashboard</ButtonLink>
      </div>

      <AdminConfigAddForm />

      <div className="overflow-x-auto rounded-lg border border-line">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line bg-surface-1/30">
              <th className="px-4 py-3 text-left text-[0.65rem] font-semibold uppercase tracking-wider text-inksoft">Key</th>
              <th className="px-4 py-3 text-left text-[0.65rem] font-semibold uppercase tracking-wider text-inksoft">Value</th>
              <th className="px-4 py-3 text-right text-[0.65rem] font-semibold uppercase tracking-wider text-inksoft">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {items.map((setting) => (
              <tr key={setting.id || setting.key} className="group hover:bg-surface-1/20">
                <td className="p-4 max-w-xs truncate text-xs font-mono">{setting.key}</td>
                <td className="p-4 max-w-md truncate text-xs faint">
                  {setting.value == null ? '—' : JSON.stringify(redactConfigValue(setting.key, setting.value))}
                </td>
                <td className="p-4 text-right">
                  <AdminConfigDeleteButton settingKey={setting.key} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {items.length === 0 && (
        <div className="panel p-10 text-center">
          <p className="muted text-sm">No system settings configured yet.</p>
        </div>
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
