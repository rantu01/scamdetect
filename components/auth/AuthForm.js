'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Loader2, OctagonAlert, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useApp } from '@/components/providers/AppProvider';

export function AuthForm({ mode, next = '/dashboard' }) {
  const isRegister = mode === 'register';
  const router = useRouter();
  const { toast } = useApp();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  const update = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  async function submit(event) {
    event.preventDefault();
    setPending(true);
    setError('');
    try {
      const body = isRegister
        ? { name: form.name, email: form.email, password: form.password }
        : { email: form.email, password: form.password };
      const response = await fetch(`/api/auth/${mode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || !payload.success) {
        setError(payload?.error?.message || 'Unable to continue. Please try again.');
        return;
      }
      toast(isRegister ? 'Account created. Welcome to ScamShield.' : 'Signed in successfully.', 'success');
      window.dispatchEvent(new CustomEvent('scamshield:auth-changed'));
      router.refresh();
      router.push(next);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-col px-4 py-14 sm:px-6">
      <Card>
        <CardHeader>
          <span className="grid h-10 w-10 place-items-center rounded-lg border border-[var(--signal-safe-border)] bg-[var(--signal-safe-bg)]">
            <ShieldCheck aria-hidden="true" className="h-5 w-5 text-[var(--signal-safe)]" />
          </span>
          <CardTitle className="mt-4 font-display text-2xl font-semibold tracking-tight">
            {isRegister ? 'Create your account' : 'Welcome back'}
          </CardTitle>
          <CardDescription>
            {isRegister
              ? 'Save your checks, submit reports, and track results privately.'
              : 'Sign in to view your history and saved threats.'}
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={submit} className="space-y-4">
            {isRegister && (
              <div>
                <label htmlFor="name" className="text-xs font-medium text-muted-foreground">Name</label>
                <Input id="name" className="mt-1.5" autoComplete="name" required minLength={2} maxLength={80}
                  value={form.name} onChange={update('name')} placeholder="Your name" />
              </div>
            )}
            <div>
              <label htmlFor="email" className="text-xs font-medium text-muted-foreground">Email</label>
              <Input id="email" type="email" className="mt-1.5" autoComplete="email" required maxLength={254}
                value={form.email} onChange={update('email')} placeholder="you@example.com" />
            </div>
            <div>
              <label htmlFor="password" className="text-xs font-medium text-muted-foreground">Password</label>
              <Input id="password" type="password" className="mt-1.5"
                autoComplete={isRegister ? 'new-password' : 'current-password'} required minLength={isRegister ? 8 : 1} maxLength={128}
                value={form.password} onChange={update('password')}
                placeholder={isRegister ? 'At least 8 characters' : 'Your password'} />
            </div>

            {error && (
              <Alert variant="destructive">
                <OctagonAlert className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <Button type="submit" className="w-full" disabled={pending}>
              {pending && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />}
              {isRegister ? 'Create account' : 'Sign in'}
            </Button>
          </form>

          <p className="muted mt-5 text-center text-xs">
            {isRegister ? 'Already have an account?' : 'New to ScamShield?'}{' '}
            <Link href={isRegister ? '/login' : '/register'} className="font-medium text-foreground underline underline-offset-4">
              {isRegister ? 'Sign in' : 'Create an account'}
            </Link>
          </p>
        </CardContent>
      </Card>
      <p className="mt-4 text-center text-[11px] leading-relaxed text-inkfaint">
        Never reuse a password from another site. ScamShield staff will never ask for your password or OTP.
      </p>
    </main>
  );
}
