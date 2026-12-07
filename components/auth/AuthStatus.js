'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LogOut, User } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import { Button } from '@/components/ui/button';
import { getUserDisplayName } from '@/lib/user';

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
    window.addEventListener('scamshield:auth-changed', load);
    return () => {
      active = false;
      window.removeEventListener('scamshield:auth-changed', load);
    };
  }, [pathname]);

  async function logout() {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      setUser(null);
      window.dispatchEvent(new CustomEvent('scamshield:auth-changed'));
      toast('You have been signed out.', 'success');
      router.refresh();
    } catch {
      toast('Could not sign out. Please try again.', 'error');
    }
  }

  if (user) {
    return (
      <div className={`flex items-center gap-1.5 ${mobile ? 'w-full' : 'hidden sm:flex'}`}>
        <Button
          variant="outline"
          size="sm"
          className={`h-9 max-w-36 truncate px-2.5 text-xs ${mobile ? 'flex-1 justify-start' : ''}`}
          render={<Link href="/dashboard" onClick={onNavigate} title={user.email} />}
        >
          <User aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{getUserDisplayName(user)}</span>
        </Button>
        <Button
          variant="outline"
          size="icon"
          onClick={logout}
          className="h-9 w-9"
          aria-label="Sign out"
          title="Sign out"
        >
          <LogOut aria-hidden="true" className="h-4 w-4" />
        </Button>
      </div>
    );
  }

  return (
    <Button
      variant="default"
      size="sm"
      className={mobile ? 'h-9 w-full justify-center sm:hidden' : 'hidden h-9 px-3.5 text-xs sm:inline-flex'}
      render={<Link href="/login" onClick={onNavigate} />}
    >
      {t('nav.signin')}
    </Button>
  );
}
