'use client';

import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import { Separator } from '@/components/ui/separator';

export function Footer() {
  const { t } = useApp();

  return (
    <footer className="mt-20 border-t border-border bg-card">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-2 font-display text-lg font-semibold text-foreground">
            <ShieldCheck aria-hidden="true" className="h-5 w-5 text-[var(--signal-safe)]" />
            ScamShield
          </div>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">{t('footer.tagline')}</p>
          <p className="mt-3 max-w-sm text-xs leading-relaxed text-inkfaint">{t('footer.disclaimer')}</p>
        </div>

        <div>
          <h2 className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
            Explore
          </h2>
          <ul className="mt-3 space-y-2.5 text-sm">
            <li><Link className="text-muted-foreground hover:text-foreground" href="/check">{t('nav.check')}</Link></li>
            <li><Link className="text-muted-foreground hover:text-foreground" href="/analyze/url">{t('url.title')}</Link></li>
            <li><Link className="text-muted-foreground hover:text-foreground" href="/analyze/image">{t('image.title')}</Link></li>
            <li><Link className="text-muted-foreground hover:text-foreground" href="/threats">{t('nav.threats')}</Link></li>
            <li><Link className="text-muted-foreground hover:text-foreground" href="/learn">{t('nav.learn')}</Link></li>
          </ul>
        </div>

        <div>
          <h2 className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
            Principles
          </h2>
          <ul className="mt-3 space-y-2.5 text-sm text-muted-foreground">
            <li>Heuristic scores, not guarantees</li>
            <li>Private by default</li>
            <li>Evidence before allegations</li>
            <li>Bangla and English</li>
          </ul>
        </div>
      </div>
      <Separator />
      <div className="mx-auto max-w-7xl px-4 py-5 text-center font-mono text-xs text-inkfaint sm:px-6">
        {t('footer.rights')}
      </div>
    </footer>
  );
}
