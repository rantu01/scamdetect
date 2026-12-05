'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { Menu, Moon, ShieldCheck, Sun, X } from 'lucide-react';
import { useState } from 'react';
import { useApp } from '@/components/providers/AppProvider';
import { AuthStatus } from '@/components/auth/AuthStatus';
import { AdminNav } from '@/components/layout/AdminNav';

const items = [
  { key: 'nav.home', href: '/' },
  { key: 'nav.check', href: '/check' },
  { key: 'nav.threats', href: '/threats' },
  { key: 'nav.learn', href: '/learn' },
];

export function TopBar() {
  const pathname = usePathname();
  const { language, setLanguage, theme, setTheme, t } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);

  const isActive = (href) => {
    const path = href.split('#')[0];
    return path === '/' ? pathname === '/' : pathname.startsWith(path);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface-0/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" className="group flex items-center gap-2.5" aria-label="ScamSathi home">
          <span className="relative grid h-9 w-9 place-items-center rounded-xl border border-low/30 bg-low/10">
            <ShieldCheck aria-hidden="true" className="h-5 w-5 text-low" />
            <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-teal" aria-hidden="true" />
          </span>
          <span className="flex flex-col leading-tight">
            <span className="text-sm font-bold tracking-tight">ScamSathi</span>
            <span className="hidden text-[0.65rem] text-inkfaint sm:block">{t('status.label')}</span>
          </span>
        </Link>

        <nav aria-label="Primary" className="hidden md:block">
          <ul className="flex items-center gap-1 rounded-full border border-line bg-panel p-1">
            {items.map((item) => {
              const active = isActive(item.href);
              return (
                <li key={item.key} className="relative">
                  <Link
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={`relative z-10 block rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                      active ? 'text-[var(--pill-ink)]' : 'text-inksoft hover:text-ink'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="topbar-active-pill"
                        className="absolute inset-0 -z-10 rounded-full bg-low"
                        transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      />
                    )}
                    {t(item.key)}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setLanguage(language === 'en' ? 'bn' : 'en')}
            className="btn-quiet hidden h-9 min-h-0 items-center rounded-lg border border-line px-2.5 text-xs font-semibold sm:inline-flex"
            aria-label={t('action.language')}
            title={t('action.language')}
          >
            {language === 'en' ? 'EN' : 'বাং'}
          </button>
          <button
            type="button"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="btn-quiet grid h-9 w-9 place-items-center rounded-lg border border-line"
            aria-label={t('action.theme')}
            title={t('action.theme')}
          >
            {theme === 'dark' ? (
              <Sun aria-hidden="true" className="h-4 w-4" />
            ) : (
              <Moon aria-hidden="true" className="h-4 w-4" />
            )}
          </button>
          <AuthStatus onNavigate={() => setMenuOpen(false)} />
          <AdminNav />
          <button
            type="button"
            className="btn-quiet grid h-9 w-9 place-items-center rounded-lg border border-line md:hidden"
            aria-label={t('nav.menu')}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X aria-hidden="true" className="h-4 w-4" /> : <Menu aria-hidden="true" className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav id="mobile-nav" aria-label="Mobile navigation" className="border-t border-line px-4 py-3 md:hidden">
          <ul className="flex flex-col gap-1">
            {items.map((item) => (
              <li key={item.key}>
                <Link
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="block rounded-lg px-3 py-2.5 text-sm text-inksoft hover:bg-panel hover:text-ink"
                >
                  {t(item.key)}
                </Link>
              </li>
            ))}
            <li className="pt-1 sm:hidden">
              <AuthStatus mobile onNavigate={() => setMenuOpen(false)} />
            </li>
            <li>
              <button
                type="button"
                onClick={() => {
                  setLanguage(language === 'en' ? 'bn' : 'en');
                  setMenuOpen(false);
                }}
                className="w-full rounded-lg px-3 py-2.5 text-left text-sm text-inksoft hover:bg-panel hover:text-ink sm:hidden"
              >
                {language === 'en' ? 'বাংলা' : 'English'}
              </button>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
