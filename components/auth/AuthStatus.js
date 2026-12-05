'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';

export function AuthStatus({ mobile = false, onNavigate }) {
  const { t, toast } = useApp();
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const response = await fetch('/api/auth/me', { cache: 'no-store' });
        const payload = await response.json();
        if (active && payload.success) setUser(payload.data.user);
      } catch {
        // Signed-out state is the safe default.
      }
    }
    load();
    window.addEventListener('scamsathi:auth-changed', load);
    return () => {
      active = false;
      window.removeEventListener('scamsathi:auth-changed', load);
    };
  }, [pathname]);

  async function logout() {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      setUser(null);
      window.dispatchEvent(new CustomEvent('scamsathi:auth-changed'));
      toast('You have been signed out.', 'success');
      router.refresh();
    } catch {
      toast('Could not sign out. Please try again.', 'error');
    }
  }

  if (user) {
    return (
      <div className={`flex items-center gap-2 ${mobile ? '' : 'hidden sm:flex'}`}>
        <Link
          href="/dashboard"
          onClick={onNavigate}
          className="max-w-28 truncate rounded-lg border border-line px-2.5 py-1.5 text-xs font-medium text-inksoft hover:text-ink"
          title={user.email}
        >
          {user.name}
        </Link>
        <button
          type="button"
          onClick={logout}
          className="btn-quiet grid h-9 w-9 place-items-center rounded-lg border border-line"
          aria-label="Sign out"
          title="Sign out"
        >
          <LogOut aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <Link
      href="/login"
      onClick={onNavigate}
      className={`btn btn-outline h-9 min-h-0 px-3 text-xs ${mobile ? 'w-full justify-center sm:hidden' : 'hidden sm:inline-flex'}`}
    >
      {t('nav.signin')}
    </Link>
  );
}
