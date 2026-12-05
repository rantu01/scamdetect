import Link from 'next/link';
import { Compass } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col items-center px-4 py-24 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-xl border border-border bg-card">
        <Compass aria-hidden="true" className="h-6 w-6 text-[var(--signal-safe)]" />
      </span>
      <p className="eyebrow mt-6">404</p>
      <h1 className="section-title mt-2">This page could not be found</h1>
      <p className="muted mt-3 max-w-md text-sm leading-relaxed">
        The link may be outdated. You can return home or run a check directly.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Button render={<Link href="/" />}>Back to home</Button>
        <Button variant="outline" render={<Link href="/check" />}>Check a message</Button>
      </div>
    </main>
  );
}
