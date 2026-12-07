import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/dal';
import { TFAClient } from './client';

async function TFAContent() {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/services/tfa-manager');
  return <TFAClient user={user} />;
}

function TFASkeleton() {
  return (
    <div className="space-y-6" role="status" aria-live="polite">
      <span className="sr-only">Loading 2FA manager…</span>
      <div className="grid gap-4 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-24 bg-secondary/40 rounded-lg" />
        ))}
      </div>
    </div>
  );
}

export default function TFAManagerPage() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:py-12">
      <Suspense fallback={<TFASkeleton />}>
        <TFAContent />
      </Suspense>
    </main>
  );
}
