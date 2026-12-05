'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Loader2, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useApp } from '@/components/providers/AppProvider';

export function AuthForm({ mode }) {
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
      toast(isRegister ? 'Account created. Welcome to ScamSathi.' : 'Signed in successfully.', 'success');
      window.dispatchEvent(new CustomEvent('scamsathi:auth-changed'));
      router.refresh();
      router.push('/dashboard');
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-col px-4 py-14 sm:px-6">
      <div className="panel p-6 sm:p-8">
        <span className="grid h-10 w-10 place-items-center rounded-xl border border-low/30 bg-low/10">
          <ShieldCheck aria-hidden="true" className="h-5 w-5 text-low" />
        </span>
        <h1 className="mt-5 text-2xl font-semibold tracking-tight">
          {isRegister ? 'Create your account' : 'Welcome back'}
        </h1>
        <p className="muted mt-2 text-sm leading-relaxed">
          {isRegister
            ? 'Save your checks, submit reports, and track results privately.'
            : 'Sign in to view your history and saved threats.'}
        </p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          {isRegister && (
            <div>
              <label htmlFor="name" className="text-xs font-medium text-inksoft">Name</label>
              <input id="name" className="field mt-1.5" autoComplete="name" required minLength={2} maxLength={80}
                value={form.name} onChange={update('name')} placeholder="Your name" />
            </div>
          )}
          <div>
            <label htmlFor="email" className="text-xs font-medium text-inksoft">Email</label>
            <input id="email" type="email" className="field mt-1.5" autoComplete="email" required maxLength={254}
              value={form.email} onChange={update('email')} placeholder="you@example.com" />
          </div>
          <div>
            <label htmlFor="password" className="text-xs font-medium text-inksoft">Password</label>
            <input id="password" type="password" className="field mt-1.5"
              autoComplete={isRegister ? 'new-password' : 'current-password'} required minLength={isRegister ? 8 : 1} maxLength={128}
              value={form.password} onChange={update('password')}
              placeholder={isRegister ? 'At least 8 characters' : 'Your password'} />
          </div>

          {error && <p role="alert" className="rounded-lg border border-high/40 bg-high/10 px-3 py-2 text-sm text-high">{error}</p>}

          <Button type="submit" className="w-full" disabled={pending}>
            {pending && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />}
            {isRegister ? 'Create account' : 'Sign in'}
          </Button>
        </form>

        <p className="muted mt-5 text-center text-xs">
          {isRegister ? 'Already have an account?' : 'New to ScamSathi?'}{' '}
          <Link href={isRegister ? '/login' : '/register'} className="font-medium text-low hover:underline">
            {isRegister ? 'Sign in' : 'Create an account'}
          </Link>
        </p>
      </div>
      <p className="faint mt-4 text-center text-[0.7rem] leading-relaxed">
        Never reuse a password from another site. ScamSathi staff will never ask for your password or OTP.
      </p>
    </main>
  );
}
