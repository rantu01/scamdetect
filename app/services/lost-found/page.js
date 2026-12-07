import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/dal';
import { LostFoundClient } from './client';

async function LostFoundContent() {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/services/lost-found');
  return <LostFoundClient user={user} />;
}

function LostFoundSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-live="polite">
      <span className="sr-only">Loading lost &amp; found…</span>
      <div className="grid gap-4 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="h-32 bg-secondary/40 rounded-lg" />
        ))}
      </div>
    </div>
  );
}

export default function LostFoundPage() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:py-12">
      <Suspense fallback={<LostFoundSkeleton />}>
        <LostFoundContent />
      </Suspense>
    </main>
  );
}
