import { Suspense } from 'react';
import { AuthForm } from '@/components/auth/AuthForm';

export const metadata = {
  title: 'Sign in',
  description: 'Sign in to your ScamShield account.',
};

function sanitizeNext(next) {
  if (typeof next === 'string' && next.startsWith('/') && !next.startsWith('//')) {
    return next;
  }
  return '/dashboard';
}

async function LoginContent({ searchParams }) {
  const params = await searchParams;
  return <AuthForm mode="login" next={sanitizeNext(params?.next)} />;
}

export default function LoginPage({ searchParams }) {
  return (
    <Suspense fallback={<AuthForm mode="login" next="/dashboard" />}>
      <LoginContent searchParams={searchParams} />
    </Suspense>
  );
}
