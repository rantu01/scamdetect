'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ShieldCheck, Users, Clock, Globe, FileText, SlidersHorizontal, ChevronDown } from 'lucide-react';
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';

const ADMIN_ITEMS = [
  { key: 'dashboard', label: 'Admin dashboard', href: '/admin', icon: ShieldCheck, adminOnly: true },
  { key: 'users', label: 'Users', href: '/admin/users', icon: Users, adminOnly: true },
  { key: 'reports', label: 'Report queue', href: '/admin/reports', icon: Clock },
  { key: 'threats', label: 'Threat records', href: '/admin/threats', icon: Globe },
  { key: 'audit', label: 'Audit log', href: '/admin/audit', icon: FileText },
  { key: 'config', label: 'Configuration', href: '/admin/config', icon: SlidersHorizontal, adminOnly: true },
];

export function AdminNav() {
  const pathname = usePathname();
  const [user, setUser] = useState(null);
  const [open, setOpen] = useState(false);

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

  const isStaff = user && (user.role === 'moderator' || user.role === 'admin');
  const isAdmin = user && user.role === 'admin';
  const items = isStaff
    ? ADMIN_ITEMS.filter((item) => !item.adminOnly || isAdmin)
    : [];

  if (!isStaff || items.length === 0) return null;

  return (
    <div className="relative inline-block">
      <Button
        variant="outline"
        size="sm"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="h-9 gap-1.5 px-2.5 text-xs font-medium"
      >
        <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5" />
        <span>Admin</span>
        <ChevronDown aria-hidden="true" className="h-3 w-3" />
      </Button>

      {open && (
        <div
          id="admin-menu"
          role="menu"
          className="absolute right-0 z-50 mt-2 w-52 rounded-lg border border-border bg-popover py-1.5 shadow-sm"
        >
          {items.map((item) => (
            <Link
              key={item.key}
              href={item.href}
              onClick={() => setOpen(false)}
              role="menuitem"
              className="flex items-center gap-2.5 px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              <item.icon aria-hidden="true" className="h-4 w-4 shrink-0" />
              {item.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
