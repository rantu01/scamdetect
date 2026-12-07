import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/dal';
import { BillTrackerClient } from './client';

async function BillTrackerContent() {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/services/bill-tracker');
  return <BillTrackerClient user={user} />;
}

function BillTrackerSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-live="polite">
      <span className="sr-only">Loading bill tracker…</span>
      <div className="grid gap-4 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-24 bg-secondary/40 rounded-lg" />
        ))}
      </div>
      <div className="h-64 bg-secondary/40 rounded-lg" />
    </div>
  );
}

export default function BillTrackerPage() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:py-12">
      <Suspense fallback={<BillTrackerSkeleton />}>
        <BillTrackerContent />
      </Suspense>
    </main>
  );
}
