'use client';

import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';

export function Footer() {
  const { t } = useApp();

  return (
    <footer className="mt-20 border-t border-line">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-2 font-semibold">
            <ShieldCheck aria-hidden="true" className="h-5 w-5 text-low" />
            ScamSathi
          </div>
          <p className="muted mt-3 max-w-sm text-sm leading-relaxed">{t('footer.tagline')}</p>
          <p className="faint mt-3 max-w-sm text-xs leading-relaxed">{t('footer.disclaimer')}</p>
        </div>
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-widest text-inksoft">Explore</h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link className="muted hover:text-ink" href="/check">{t('nav.check')}</Link></li>
            <li><Link className="muted hover:text-ink" href="/#how-it-works">{t('how.title')}</Link></li>
            <li><Link className="muted hover:text-ink" href="/#threat-intelligence">{t('nav.threats')}</Link></li>
            <li><Link className="muted hover:text-ink" href="/#learn">{t('nav.learn')}</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-widest text-inksoft">Principles</h2>
          <ul className="muted mt-3 space-y-2 text-sm">
            <li>Heuristic scores, not guarantees</li>
            <li>Private by default</li>
            <li>Evidence before allegations</li>
            <li>Bangla and English</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line px-4 py-5 text-center text-xs text-inkfaint sm:px-6">
        {t('footer.rights')}
      </div>
    </footer>
  );
}
