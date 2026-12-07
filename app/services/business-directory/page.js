import { Suspense } from 'react';
import { getCurrentUser } from '@/lib/dal';
import { BusinessDirectoryClient } from './client';

async function BusinessDirectoryContent() {
  const user = await getCurrentUser();
  return <BusinessDirectoryClient user={user} />;
}

function BusinessDirectorySkeleton() {
  return (
    <div className="space-y-6" role="status" aria-live="polite">
      <span className="sr-only">Loading business directory…</span>
      <div className="grid gap-4 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="h-48 bg-secondary/40 rounded-lg" />
        ))}
      </div>
    </div>
  );
}

export default function BusinessDirectoryPage() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:py-12">
      <Suspense fallback={<BusinessDirectorySkeleton />}>
        <BusinessDirectoryContent />
      </Suspense>
    </main>
  );
}
