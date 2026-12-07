'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, Moon, ShieldCheck, Sun, X } from 'lucide-react';
import { useState } from 'react';
import { useApp } from '@/components/providers/AppProvider';
import { AuthStatus } from '@/components/auth/AuthStatus';
import { AdminNav } from '@/components/layout/AdminNav';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

const navItems = [
  { key: 'nav.home', href: '/' },
  { key: 'nav.check', href: '/check' },
  { key: 'nav.url', href: '/analyze/url' },
  { key: 'nav.image', href: '/analyze/image' },
  { key: 'nav.services', href: '/services' },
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

  const labelFor = (item) => {
    if (item.href === '/analyze/url') return language === 'bn' ? 'লিংক যাচাই' : 'Link check';
    if (item.href === '/analyze/image') return language === 'bn' ? 'স্ক্রিনশট' : 'Screenshot';
    return t(item.key);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="group flex items-center gap-2.5" aria-label="ScamShield home">
          <span className="grid h-9 w-9 place-items-center rounded-md border border-border bg-card text-foreground transition-colors group-hover:border-foreground/40">
            <ShieldCheck aria-hidden="true" className="h-5 w-5 text-[var(--signal-safe)]" />
          </span>
          <span className="flex flex-col leading-tight">
            <span className="font-display text-lg font-semibold tracking-tight text-foreground">
              ScamShield
            </span>
            <span className="hidden font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground sm:block">
              {language === 'bn' ? 'সাইবার নিরাপত্তা টুলকিট' : 'Editorial Security'}
            </span>
          </span>
        </Link>

        <nav aria-label="Primary" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {navItems.map((item) => {
              const active = isActive(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'inline-flex min-h-9 items-center rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                      active
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
                    )}
                  >
                    {labelFor(item)}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setLanguage(language === 'en' ? 'bn' : 'en')}
                  className="hidden h-9 min-h-0 px-3 font-mono text-xs font-medium sm:inline-flex"
                  aria-label={t('action.language')}
                />
              }
            >
              {language === 'en' ? 'EN · বাং' : 'বাং · EN'}
            </TooltipTrigger>
            <TooltipContent>{t('action.language')}</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                  className="h-9 w-9"
                  aria-label={t('action.theme')}
                />
              }
            >
              {theme === 'dark' ? (
                <Sun aria-hidden="true" className="h-4 w-4" />
              ) : (
                <Moon aria-hidden="true" className="h-4 w-4" />
              )}
            </TooltipTrigger>
            <TooltipContent>{t('action.theme')}</TooltipContent>
          </Tooltip>

          <AuthStatus onNavigate={() => setMenuOpen(false)} />
          <AdminNav />

          <Button
            variant="outline"
            size="icon"
            className="h-9 w-9 lg:hidden"
            aria-label={t('nav.menu')}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X aria-hidden="true" className="h-4 w-4" /> : <Menu aria-hidden="true" className="h-4 w-4" />}
          </Button>
        </div>
      </div>

      {menuOpen && (
        <nav id="mobile-nav" aria-label="Mobile navigation" className="border-t border-border bg-card px-4 py-3 lg:hidden">
          <ul className="flex flex-col gap-1">
            {navItems.map((item) => {
              const active = isActive(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    className={cn(
                      'block rounded-md px-3 py-2.5 text-sm font-medium',
                      active
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
                    )}
                  >
                    {labelFor(item)}
                  </Link>
                </li>
              );
            })}
            <li className="pt-2 sm:hidden">
              <AuthStatus mobile onNavigate={() => setMenuOpen(false)} />
            </li>
            <li className="pt-1 sm:hidden">
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => {
                  setLanguage(language === 'en' ? 'bn' : 'en');
                  setMenuOpen(false);
                }}
              >
                {language === 'en' ? 'বাংলা ভাষায় দেখুন' : 'Switch to English'}
              </Button>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
