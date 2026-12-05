'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ShieldCheck, Users, Clock, Globe, FileText, SlidersHorizontal, ChevronDown } from 'lucide-react';
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/Button';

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
    window.addEventListener('scamsathi:auth-changed', load);
    return () => {
      active = false;
      window.removeEventListener('scamsathi:auth-changed', load);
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
        variant="quiet"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex items-center gap-1.5 text-xs font-medium"
      >
        <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5" /> Admin
        <ChevronDown aria-hidden="true" className="ml-1 h-3 w-3" />
      </Button>

      {open && (
        <div
          id="admin-menu"
          role="menu"
          className="absolute right-0 mt-2 w-48 rounded-lg border border-line bg-panel shadow-lg py-2 z-50"
        >
          {items.map((item) => (
            <Link
              key={item.key}
              href={item.href}
              onClick={() => setOpen(false)}
              role="menuitem"
              className="flex items-center gap-2.5 px-3 py-2 text-sm text-inksoft hover:bg-low hover:text-ink"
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
