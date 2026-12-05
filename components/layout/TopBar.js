'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { useState } from 'react';
import { useApp } from '@/components/providers/AppProvider';
import { AuthStatus } from '@/components/auth/AuthStatus';
import { AdminNav } from '@/components/layout/AdminNav';

const items = [
  { key: 'nav.home', labelFallback: 'Overview', href: '/' },
  { key: 'nav.check', labelFallback: 'Check', href: '/check' },
  { key: 'nav.url', labelFallback: 'URL', href: '/analyze/url' },
  { key: 'nav.image', labelFallback: 'Image', href: '/analyze/image' },
  { key: 'nav.threats', labelFallback: 'Threats', href: '/threats' },
  { key: 'nav.learn', labelFallback: 'Learn', href: '/learn' },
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
    if (item.href === '/') return language === 'bn' ? 'ওভারভিউ' : 'Overview';
    if (item.href === '/analyze/url') return language === 'bn' ? 'লিংক' : 'URL';
    if (item.href === '/analyze/image') return language === 'bn' ? 'স্ক্রিনশট' : 'Image';
    return t(item.key);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#040a14]/88 text-slate-100 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" className="group flex items-center gap-2.5" aria-label="ScamSathi home">
          <span className="relative grid h-9 w-9 place-items-center rounded-xl border border-cyan-400/35 bg-cyan-400/10 shadow-[0_0_18px_rgba(34,211,238,0.18)]">
            <svg viewBox="0 0 28 28" className="h-5 w-5 text-cyan-300" fill="none" aria-hidden="true">
              <path
                d="M14 2.5L24 7.5V15.5C24 20.8 19.6 24.7 14 26C8.4 24.7 4 20.8 4 15.5V7.5L14 2.5Z"
                stroke="currentColor"
                strokeWidth="1.6"
              />
              <circle cx="14" cy="14" r="3.4" stroke="currentColor" strokeWidth="1.5" />
              <circle cx="14" cy="14" r="1.2" fill="#22d3ee" />
            </svg>
            <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee]" aria-hidden="true" />
          </span>
          <span className="flex flex-col leading-tight">
            <span className="text-sm font-bold uppercase tracking-[0.14em] text-white">ScamSathi</span>
            <span className="hidden text-[0.62rem] uppercase tracking-[0.18em] text-cyan-300/75 sm:block">
              {language === 'bn' ? 'এআই থ্রেট ডিফেন্স' : 'Cyber Defense'}
            </span>
          </span>
        </Link>

        <nav aria-label="Primary" className="hidden md:block">
          <ul className="flex items-center gap-1 rounded-full border border-white/10 bg-[#081322]/90 p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
            {items.map((item) => {
              const active = isActive(item.href);
              return (
                <li key={item.href} className="relative">
                  <Link
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={`relative z-10 flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium tracking-wide transition-colors ${
                      active ? 'text-white' : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="topbar-active-pill"
                        className="absolute inset-0 -z-10 rounded-full border border-white/15 bg-white/10 shadow-[0_0_16px_rgba(34,211,238,0.16)]"
                        transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      />
                    )}
                    {active && <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee]" aria-hidden="true" />}
                    {labelFor(item)}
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
            className="hidden h-9 items-center justify-center rounded-xl border border-white/10 bg-[#081322]/85 px-2.5 text-xs font-semibold text-slate-200 transition-colors hover:border-cyan-400/40 hover:text-white sm:inline-flex"
            aria-label={t('action.language')}
            title={t('action.language')}
          >
            {language === 'en' ? 'EN' : 'বাং'}
          </button>
          <button
            type="button"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="grid h-9 w-9 place-items-center rounded-xl border border-white/10 bg-[#081322]/85 text-slate-200 transition-colors hover:border-cyan-400/40 hover:text-white"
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
            className="grid h-9 w-9 place-items-center rounded-xl border border-white/10 bg-[#081322]/85 text-slate-200 md:hidden"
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
        <nav id="mobile-nav" aria-label="Mobile navigation" className="border-t border-white/10 bg-[#050c17] px-4 py-3 md:hidden">
          <ul className="flex flex-col gap-1">
            {items.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className={`block rounded-lg px-3 py-2.5 text-sm ${
                    isActive(item.href) ? 'bg-cyan-400/10 text-cyan-300' : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  {labelFor(item)}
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
                className="w-full rounded-lg px-3 py-2.5 text-left text-sm text-slate-300 hover:bg-white/5 hover:text-white sm:hidden"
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
