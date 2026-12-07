import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/dal';
import { AIAssistantClient } from './client';

async function AIAssistantContent() {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/services/ai-assistant');
  return <AIAssistantClient user={user} />;
}

function AIAssistantSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-live="polite">
      <span className="sr-only">Loading AI assistant…</span>
      <div className="h-80 bg-secondary/40 rounded-lg" />
    </div>
  );
}

export default function AIAssistantPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 lg:py-12">
      <Suspense fallback={<AIAssistantSkeleton />}>
        <AIAssistantContent />
      </Suspense>
    </main>
  );
}
