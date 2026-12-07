import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/dal';
import { StudyPlannerClient } from './client';

async function StudyPlannerContent() {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/services/study-planner');
  return <StudyPlannerClient user={user} />;
}

function StudyPlannerSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-live="polite">
      <span className="sr-only">Loading study planner…</span>
      <div className="grid gap-4 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-24 bg-secondary/40 rounded-lg" />
        ))}
      </div>
      <div className="h-64 bg-secondary/40 rounded-lg" />
    </div>
  );
}

export default function StudyPlannerPage() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:py-12">
      <Suspense fallback={<StudyPlannerSkeleton />}>
        <StudyPlannerContent />
      </Suspense>
    </main>
  );
}
