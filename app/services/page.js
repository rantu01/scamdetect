import { Suspense } from 'react';
import Link from 'next/link';
import {
  ShieldCheck, Briefcase, CreditCard, HardHat, LifeBuoy, Scale,
  Users, FileText, Lock, Key, Send, MapPin, Banknote, Phone,
  GraduationCap, Bot, Building2, Gavel, Signature, BookOpen,
  AlertCircle, ClipboardList, Search, BarChart3,
} from 'lucide-react';
import { getCurrentUser } from '@/lib/dal';
import { getUserDisplayName } from '@/lib/user';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/Skeleton';

const PUBLIC_SERVICES = [
  {
    id: 'password-analyzer',
    title: 'Password Strength Analyzer',
    category: 'Security',
    description: 'Check password strength and generate secure passwords instantly.',
    icon: Lock,
    auth: false,
    href: '/services/password-analyzer',
  },
  {
    id: 'currency-calculator',
    title: 'Currency & Remittance Calculator',
    category: 'Finance',
    description: 'Convert currencies and calculate remittance fees for international transfers.',
    icon: Banknote,
    auth: false,
    href: '/services/currency-calculator',
  },
  {
    id: 'barcode-verifier',
    title: 'Barcode Authenticity Verifier',
    category: 'Security',
    description: 'Verify product barcodes to detect counterfeit goods.',
    icon: Search,
    auth: false,
    href: '/services/barcode-verifier',
  },
  {
    id: 'document-translator',
    title: 'Document Translator (Bangla↔English)',
    category: 'Community',
    description: 'Translate documents between Bangla and English using AI.',
    icon: BookOpen,
    auth: false,
    href: '/services/document-translator',
  },
  {
    id: 'price-comparison',
    title: 'Local Price Comparison',
    category: 'Finance',
    description: 'Compare product prices across local stores in Bangladesh.',
    icon: BarChart3,
    auth: false,
    href: '/services/price-comparison',
  },
];

const AUTH_SERVICES = [
  {
    id: 'bill-tracker',
    title: 'Bill & Expense Tracker',
    category: 'Finance',
    description: 'Track bills, due dates, and monthly spending with alerts.',
    icon: CreditCard,
    auth: true,
    href: '/services/bill-tracker',
  },
  {
    id: 'job-tracker',
    title: 'Job Application Tracker',
    category: 'Career',
    description: 'Track job applications, follow-ups, and interview status.',
    icon: Briefcase,
    auth: true,
    href: '/services/job-tracker',
  },
  {
    id: 'study-planner',
    title: 'Study Schedule Planner',
    category: 'Career',
    description: 'Plan exam preparation with personalized study schedules.',
    icon: GraduationCap,
    auth: true,
    href: '/services/study-planner',
  },
  {
    id: 'gov-tracker',
    title: 'Government Service Tracker',
    category: 'Civic',
    description: 'Track NID, passport, birth certificate and other government applications.',
    icon: Building2,
    auth: true,
    href: '/services/gov-tracker',
  },
  {
    id: 'sos-alert',
    title: 'Emergency SOS Alert',
    category: 'Health',
    description: 'Set up emergency contacts and send SOS alerts with location.',
    icon: LifeBuoy,
    auth: true,
    href: '/services/sos-alert',
  },
  {
    id: 'lost-found',
    title: 'Lost & Found Board',
    category: 'Community',
    description: 'Post lost or found items and help reunite belongings with owners.',
    icon: AlertCircle,
    auth: true,
    href: '/services/lost-found',
  },
  {
    id: 'business-directory',
    title: 'Local Business Directory',
    category: 'Community',
    description: 'Find verified local businesses and read community reviews.',
    icon: Users,
    auth: true,
    href: '/services/business-directory',
  },
  {
    id: 'ai-assistant',
    title: 'AI Personal Assistant',
    category: 'Career',
    description: 'AI-powered assistant for writing, planning, and everyday tasks.',
    icon: Bot,
    auth: true,
    href: '/services/ai-assistant',
  },
  {
    id: 'digital-signature',
    title: 'Digital Signature',
    category: 'Legal',
    description: 'Sign documents digitally with timestamps and audit trail.',
    icon: Signature,
    auth: true,
    href: '/services/digital-signature',
  },
  {
    id: 'document-vault',
    title: 'Encrypted Document Vault',
    category: 'Security',
    description: 'Store encrypted copies of important documents securely.',
    icon: FileText,
    auth: true,
    href: '/services/document-vault',
  },
  {
    id: 'breach-checker',
    title: 'Data Breach Checker',
    category: 'Security',
    description: 'Check if your email or phone appeared in known data breaches.',
    icon: ShieldCheck,
    auth: true,
    href: '/services/breach-checker',
  },
  {
    id: 'tfa-manager',
    title: 'Two-Factor Authentication Manager',
    category: 'Security',
    description: 'Generate TOTP QR codes and manage 2FA for your accounts.',
    icon: Key,
    auth: true,
    href: '/services/tfa-manager',
  },
];

async function ServiceHubContent() {
  const user = await getCurrentUser();
  const displayName = getUserDisplayName(user);

  return (
    <div className="space-y-8">
      <div>
        <p className="eyebrow">All-in-One Service Hub</p>
        <h1 className="section-title mt-2">
          {user ? `Welcome back, ${displayName}` : 'Welcome to ScamShield Services'}
        </h1>
        <p className="muted mt-2">
          Access {PUBLIC_SERVICES.length + AUTH_SERVICES.length}+ useful services from a single platform.
          {user ? '' : ' Log in to unlock personalized, member-only services.'}
        </p>
      </div>

      {/* Public Services Section */}
      <section aria-labelledby="public-services">
        <h2 id="public-services" className="eyebrow">Public Services — No Login Required</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PUBLIC_SERVICES.map((service) => (
            <ServiceCard key={service.id} service={service} user={user} />
          ))}
        </div>
      </section>

      {/* Authenticated Services Section */}
      <section aria-labelledby="auth-services">
        <h2 id="auth-services" className="eyebrow">Member Services — Login Required</h2>
        <p className="muted text-sm mb-4">
          These services require a free ScamShield account. Your data is private and owner-scoped.
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {AUTH_SERVICES.map((service) => (
            <ServiceCard key={service.id} service={service} user={user} />
          ))}
        </div>
      </section>
    </div>
  );
}

function ServiceCard({ service, user }) {
  const canAccess = !service.auth || !!user;
  const isPublic = !service.auth;

  return (
    <Link
      href={canAccess ? service.href : `/login?next=${encodeURIComponent(service.href)}`}
      className="block group"
    >
      <div className="rounded-lg border border-border bg-card p-5 hover:border-primary/50 transition-colors">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className={`flex h-8 w-8 items-center justify-center rounded-md ${
            isPublic ? 'bg-green/10 text-green' : 'bg-blue/10 text-blue'
          }`}>
            <service.icon className="h-4 w-4" aria-hidden="true" />
          </div>
          <span className={`text-[10px] font-mono font-medium uppercase tracking-wider ${
            isPublic ? 'text-green' : 'text-blue'
          }`}>
            {isPublic ? 'Public' : 'Member'}
          </span>
        </div>
        <h3 className="font-semibold text-base group-hover:text-primary transition-colors">
          {service.title}
        </h3>
        <p className="mt-1 text-xs text-muted-foreground line-clamp-2">
          {service.description}
        </p>
        <div className="mt-4 flex items-center justify-between pt-3 border-t border-border">
          <span className="text-[10px] font-mono text-inkfaint uppercase tracking-wider">
            {service.category}
          </span>
          {!canAccess && (
            <span className="text-[10px] font-mono text-inkfaint">
              Login required
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

function ServicesHubSkeleton() {
  return (
    <div className="space-y-8" role="status" aria-live="polite">
      <span className="sr-only">Loading services…</span>
      <div className="space-y-2">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-9 w-80" />
        <Skeleton className="h-4 w-96" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <Skeleton key={i} className="h-40 w-full rounded-lg" />
        ))}
      </div>
    </div>
  );
}

export default function ServicesPage() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
      <Suspense fallback={<ServicesHubSkeleton />}>
        <ServiceHubContent />
      </Suspense>
    </main>
  );
}
