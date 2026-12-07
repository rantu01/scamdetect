import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/dal';
import { SOSClient } from './client';

async function SOSContent() {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/services/sos-alert');
  return <SOSClient user={user} />;
}

function SOSSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-live="polite">
      <span className="sr-only">Loading SOS…</span>
      <div className="grid gap-4 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-24 bg-secondary/40 rounded-lg" />
        ))}
      </div>
    </div>
  );
}

export default function SOSPage() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:py-12">
      <Suspense fallback={<SOSSkeleton />}>
        <SOSContent />
      </Suspense>
    </main>
  );
}
