'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function Error({ error, reset }) {
  const router = useRouter();

  useEffect(() => {
    console.error('Route error:', error);
  }, [error]);

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col items-center px-4 py-24 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-xl border border-[var(--signal-danger-border)] bg-[var(--signal-danger-bg)]">
        <TriangleAlert aria-hidden="true" className="h-6 w-6 text-[var(--signal-danger)]" />
      </span>
      <h1 className="section-title mt-6">Something went wrong</h1>
      <p className="muted mt-3 max-w-md text-sm leading-relaxed">
        The page could not be rendered. Your data was not changed. Try again, or reload the page.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Button onClick={reset}>Try again</Button>
        <Button variant="outline" onClick={() => router.push('/')}>Go home</Button>
      </div>
    </main>
  );
}
