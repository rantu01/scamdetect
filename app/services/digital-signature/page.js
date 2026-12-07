import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/dal';
import { SignatureClient } from './client';

async function SignatureContent() {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/services/digital-signature');
  return <SignatureClient user={user} />;
}

function SignatureSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-live="polite">
      <span className="sr-only">Loading digital signature…</span>
      <div className="h-80 bg-secondary/40 rounded-lg" />
    </div>
  );
}

export default function DigitalSignaturePage() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:py-12">
      <Suspense fallback={<SignatureSkeleton />}>
        <SignatureContent />
      </Suspense>
    </main>
  );
}
