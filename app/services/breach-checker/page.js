import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/dal';
import { BreachCheckerClient } from './client';

async function BreachCheckerContent() {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/services/breach-checker');
  return <BreachCheckerClient />;
}

function BreachCheckerSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-live="polite">
      <span className="sr-only">Loading breach checker…</span>
      <div className="h-64 bg-secondary/40 rounded-lg" />
    </div>
  );
}

export default function BreachCheckerPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 lg:py-12">
      <Suspense fallback={<BreachCheckerSkeleton />}>
        <BreachCheckerContent />
      </Suspense>
    </main>
  );
}
