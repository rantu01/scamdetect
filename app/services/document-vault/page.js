import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/dal';
import { VaultClient } from './client';

async function VaultContent() {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/services/document-vault');
  return <VaultClient user={user} />;
}

function VaultSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-live="polite">
      <span className="sr-only">Loading document vault…</span>
      <div className="grid gap-4 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-24 bg-secondary/40 rounded-lg" />
        ))}
      </div>
    </div>
  );
}

export default function DocumentVaultPage() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:py-12">
      <Suspense fallback={<VaultSkeleton />}>
        <VaultContent />
      </Suspense>
    </main>
  );
}
