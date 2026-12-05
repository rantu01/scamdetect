'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';

const questions = ['faq.1', 'faq.2', 'faq.3', 'faq.4', 'faq.5'];

export function Faq() {
  const { t } = useApp();
  const [open, setOpen] = useState('faq.1');

  return (
    <div className="mx-auto mt-8 max-w-3xl divide-y divide-line rounded-2xl border border-line bg-panel">
      {questions.map((key) => {
        const expanded = open === key;
        return (
          <div key={key}>
            <h3>
              <button
                type="button"
                aria-expanded={expanded}
                aria-controls={`${key}-answer`}
                onClick={() => setOpen(expanded ? '' : key)}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-medium sm:px-6"
              >
                {t(`${key}.q`)}
                <Plus aria-hidden="true" className={`h-4 w-4 shrink-0 text-low transition-transform ${expanded ? 'rotate-45' : ''}`} />
              </button>
            </h3>
            {expanded && (
              <p id={`${key}-answer`} className="muted px-5 pb-5 text-sm leading-relaxed sm:px-6">
                {t(`${key}.a`)}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
