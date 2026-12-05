'use client';

import Link from 'next/link';
import { Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function PaginationControls({ currentPage, totalPages, basePath, searchParamsObj = {} }) {
  const buildHref = (nextPage) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(searchParamsObj)) {
      if (v !== undefined && v !== null && v !== '' && k !== 'page') {
        sp.set(k, String(v));
      }
    }
    sp.set('page', String(nextPage));
    const qs = sp.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };

  return (
    <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
      {currentPage > 1 ? (
        <Button variant="outline" render={<Link href={buildHref(currentPage - 1)} />}>
          Prev
        </Button>
      ) : (
        <Button variant="outline" disabled>Prev</Button>
      )}
      <p className="muted font-mono text-xs tnum">
        Page <span className="font-semibold text-foreground">{currentPage}</span> of {totalPages}
      </p>
      {currentPage < totalPages ? (
        <Button variant="outline" render={<Link href={buildHref(currentPage + 1)} />}>
          Next
        </Button>
      ) : (
        <Button variant="outline" disabled>Next</Button>
      )}
    </div>
  );
}

export function PrintButton({ label = 'Print / save as PDF' }) {
  return (
    <Button variant="outline" onClick={() => window.print()} title={label}>
      <Printer className="h-4 w-4" aria-hidden="true" />
      {label}
    </Button>
  );
}
