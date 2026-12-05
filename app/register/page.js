import { AuthForm } from '@/components/auth/AuthForm';

export const metadata = {
  title: 'Create an account',
  description: 'Create a ScamSathi account to save checks and submit reports.',
};

export default function RegisterPage() {
  return <AuthForm mode="register" />;
}
