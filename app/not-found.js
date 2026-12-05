import Link from 'next/link';
import { Compass } from 'lucide-react';
import { ButtonLink } from '@/components/ui/Button';

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col items-center px-4 py-24 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-2xl border border-line bg-panel">
        <Compass aria-hidden="true" className="h-6 w-6 text-low" />
      </span>
      <p className="eyebrow mt-6">404</p>
      <h1 className="section-title mt-2">This page could not be found</h1>
      <p className="muted mt-3 max-w-md text-sm leading-relaxed">
        The link may be outdated. You can return home or run a check directly.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <ButtonLink href="/">Back to home</ButtonLink>
        <ButtonLink href="/check" variant="outline">Check a message</ButtonLink>
      </div>
    </main>
  );
}
