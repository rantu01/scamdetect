import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  Fingerprint,
  Globe2,
  Image as ImageIcon,
  Languages,
  Link2,
  MessageSquareWarning,
  ScanSearch,
  ShieldCheck,
  Users,
  GraduationCap,
  ExternalLink,
  Database,
  LockKeyhole,
  Lightbulb,
} from 'lucide-react';
import { ButtonLink } from '@/components/ui/Button';
import { Localized } from '@/components/ui/Localized';
import { ScamChecker } from '@/components/check/ScamChecker';
import { Faq } from '@/components/landing/Faq';
import { TelemetryBoard } from '@/components/telemetry/TelemetryBoard';
import { sampleText } from '@/lib/demo-scenarios';

const steps = [
  { icon: MessageSquareWarning, title: 'how.1.title', body: 'how.1.body' },
  { icon: ScanSearch, title: 'how.2.title', body: 'how.2.body' },
  { icon: Fingerprint, title: 'how.3.title', body: 'how.3.body' },
  { icon: ShieldCheck, title: 'how.4.title', body: 'how.4.body' },
];

const features = [
  { icon: MessageSquareWarning, title: 'features.text.title', body: 'features.text.body' },
  { icon: Link2, title: 'features.url.title', body: 'features.url.body' },
  { icon: ImageIcon, title: 'features.image.title', body: 'features.image.body' },
  { icon: Languages, title: 'features.bn.title', body: 'features.bn.body' },
  { icon: Users, title: 'features.community.title', body: 'features.community.body' },
  { icon: BookOpen, title: 'features.learning.title', body: 'features.learning.body' },
];

const topics = [
  'How phishing works',
  'Identifying fake job offers',
  'Facebook account security',
  'Mobile banking safety',
  'OTP protection',
  'Online shopping scams',
  'Investment fraud awareness',
  'Password security',
  'Social engineering',
  'Safe internet practices',
];

function SectionHeading({ id, kicker, titleKey, subtitleKey }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className="eyebrow"><Localized k={kicker} /></p>
      <h2 id={id} className="section-title mt-2"><Localized k={titleKey} /></h2>
      <p className="muted mt-3 text-sm leading-relaxed sm:text-base"><Localized k={subtitleKey} /></p>
    </div>
  );
}

export default function Home() {
  return (
    <main>
      {/* 1. Hero */}
      <section className="relative overflow-hidden border-b border-line">
        <div className="pointer-events-none absolute inset-0 stage-glow opacity-60" aria-hidden="true" />
        <div className="relative mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:py-24">
          <div>
            <span className="badge badge-low"><ShieldCheck aria-hidden="true" className="h-3.5 w-3.5" /><Localized k="hero.badge" /></span>
            <h1 className="mt-6 max-w-3xl text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
              <Localized k="hero.title" />
            </h1>
            <p className="muted mt-5 max-w-2xl text-base leading-relaxed sm:text-lg">
              <Localized k="hero.subtitle" />
            </p>
            <p className="faint mt-3 text-sm font-medium"><Localized k="hero.disclaimer" /></p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="#check"><ScanSearch aria-hidden="true" className="h-4 w-4" /><Localized k="hero.primary" /></ButtonLink>
              <ButtonLink href="#learn" variant="outline"><BookOpen aria-hidden="true" className="h-4 w-4" /><Localized k="hero.secondary" /></ButtonLink>
            </div>
          </div>

          <div className="panel relative self-center overflow-hidden p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <span className="badge"><Localized k="example.label" /></span>
              <span className="faint text-xs tnum">01 / 05</span>
            </div>
            <p className="mt-5 text-xs font-semibold uppercase tracking-wider text-inksoft">Sample input</p>
            <blockquote className="mt-2 rounded-xl border border-line bg-surface-1/50 p-4 text-sm leading-relaxed text-inksoft">
              {sampleText}
            </blockquote>
            <div className="mt-5 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg border border-line p-2"><p className="tnum text-lg font-semibold text-low">—</p><p className="faint text-[0.65rem]">Score</p></div>
              <div className="rounded-lg border border-line p-2"><p className="tnum text-lg font-semibold text-mid">—</p><p className="faint text-[0.65rem]">Signals</p></div>
              <div className="rounded-lg border border-line p-2"><p className="tnum text-lg font-semibold text-high">—</p><p className="faint text-[0.65rem]">Category</p></div>
            </div>
            <p className="faint mt-3 text-[0.7rem] leading-relaxed">
              Results appear only after the real engine runs — see the live example below.
            </p>
            <Link href="#example" className="btn btn-outline mt-4 w-full">
              <Localized k="example.run" /><ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 2. Interactive checker */}
      <section id="check" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-16 sm:px-6 lg:py-20">
        <div className="grid gap-6 lg:grid-cols-[1.3fr_0.7fr]">
          <ScamChecker />
          <aside className="panel-flat p-5 sm:p-6 lg:self-start">
            <h2 className="text-sm font-semibold">What you will see</h2>
            <ul className="mt-4 space-y-4">
              {[
                { icon: ScanSearch, title: 'A transparent score', body: 'Every point is linked to a named indicator.' },
                { icon: Languages, title: 'Bangla or English', body: 'Switch language at any time in the top bar.' },
                { icon: LockKeyhole, title: 'Private by default', body: 'Guest checks are not saved to any database.' },
              ].map(({ icon: Icon, title, body }) => (
                <li key={title} className="flex gap-3">
                  <Icon aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-low" />
                  <div><p className="text-sm font-medium">{title}</p><p className="muted mt-0.5 text-xs leading-relaxed">{body}</p></div>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </section>

      {/* 3. How it works */}
      <section id="how-it-works" className="scroll-mt-20 border-y border-line bg-surface-1/30 py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeading kicker="how.title" titleKey="how.title" subtitleKey="how.subtitle" />
          <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map(({ icon: Icon, title, body }, index) => (
              <li key={title} className="panel panel-hover p-5">
                <div className="flex items-center justify-between">
                  <Icon aria-hidden="true" className="h-5 w-5 text-low" />
                  <span className="tnum text-xs text-inkfaint">0{index + 1}</span>
                </div>
                <h3 className="mt-5 text-sm font-semibold"><Localized k={title} /></h3>
                <p className="muted mt-2 text-xs leading-relaxed"><Localized k={body} /></p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 4. Core features */}
      <section id="features" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-16 sm:px-6 lg:py-20">
        <SectionHeading kicker="features.title" titleKey="features.title" subtitleKey="features.subtitle" />
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, body }) => (
            <article key={title} className="panel panel-hover p-5">
              <Icon aria-hidden="true" className="h-5 w-5 text-low" />
              <h3 className="mt-4 text-sm font-semibold"><Localized k={title} /></h3>
              <p className="muted mt-2 text-xs leading-relaxed"><Localized k={body} /></p>
            </article>
          ))}
        </div>
      </section>

      {/* 5. Live example analysis */}
      <section id="example" className="scroll-mt-20 border-y border-line bg-surface-1/30 py-16 lg:py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <SectionHeading kicker="example.label" titleKey="example.title" subtitleKey="example.subtitle" />
          <div className="mt-8">
            <ScamChecker initialText={sampleText} autoRun showSample={false} id="example-checker" />
          </div>
        </div>
      </section>

      {/* 6. Community threat intelligence + telemetry */}
      <section id="threat-intelligence" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-16 sm:px-6 lg:py-20">
        <SectionHeading kicker="intel.title" titleKey="intel.title" subtitleKey="intel.subtitle" />
        <div className="mt-10 grid gap-4 lg:grid-cols-3">
          {[
            { icon: Database, title: 'Reported domains', body: 'Normalized domains with source and review status.' },
            { icon: Fingerprint, title: 'Scam patterns', body: 'Recurring techniques grouped by category.' },
            { icon: ShieldCheck, title: 'Evidence first', body: 'Allegations are never published as verified facts.' },
          ].map(({ icon: Icon, title, body }) => (
            <div key={title} className="panel-flat p-5">
              <Icon aria-hidden="true" className="h-5 w-5 text-low" />
              <h3 className="mt-4 text-sm font-semibold">{title}</h3>
              <p className="muted mt-2 text-xs leading-relaxed">{body}</p>
            </div>
          ))}
        </div>
        <p className="faint mt-4 text-xs"><Localized k="intel.provenance" /></p>

        <div className="mt-8">
          <TelemetryBoard />
        </div>
        <div className="panel mt-4 flex flex-wrap items-center justify-between gap-3 p-5">
          <p className="muted max-w-xl text-sm leading-relaxed"><Localized k="intel.empty" /></p>
          <ButtonLink href="/threats" variant="outline" className="shrink-0"><Globe2 aria-hidden="true" className="h-4 w-4" />Explore database</ButtonLink>
        </div>
      </section>

      {/* 7. Cyber safety statistics — primary sources, no invented numbers */}
      <section id="sources" className="scroll-mt-20 border-y border-line bg-surface-1/30 py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeading kicker="stats.title" titleKey="stats.title" subtitleKey="stats.subtitle" />
          <div className="mt-10 grid gap-4 md:grid-cols-2">
            {[
              { href: 'https://cybercrime.gov.bd/', titleKey: 'stats.1.title', bodyKey: 'stats.1.body' },
              { href: 'https://www.cirt.gov.bd/', titleKey: 'stats.2.title', bodyKey: 'stats.2.body' },
            ].map(({ href, titleKey, bodyKey }) => (
              <a key={href} href={href} target="_blank" rel="noopener noreferrer" className="panel panel-hover block p-5">
                <div className="flex items-start justify-between gap-3">
                  <ShieldCheck aria-hidden="true" className="h-5 w-5 text-low" />
                  <ExternalLink aria-hidden="true" className="h-4 w-4 text-inkfaint" />
                </div>
                <h3 className="mt-4 text-sm font-semibold"><Localized k={titleKey} /></h3>
                <p className="muted mt-2 text-xs leading-relaxed"><Localized k={bodyKey} /></p>
                <p className="faint mt-3 break-all text-[0.7rem]">{href}</p>
              </a>
            ))}
          </div>
          <p className="faint mt-4 text-xs"><Localized k="stats.note" /></p>
        </div>
      </section>

      {/* 8. Educational resources */}
      <section id="learn" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-16 sm:px-6 lg:py-20">
        <SectionHeading kicker="learn.title" titleKey="learn.title" subtitleKey="learn.subtitle" />
        <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {topics.map((topic) => (
            <Link key={topic} href="/learn" className="panel-flat panel-hover flex items-center gap-3 p-4 text-sm">
              <GraduationCap aria-hidden="true" className="h-4 w-4 shrink-0 text-low" />
              <span className="flex-1">{topic}</span>
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5 text-inkfaint" />
            </Link>
          ))}
        </div>
      </section>

      {/* 9. FAQ */}
      <section id="faq" className="scroll-mt-20 border-t border-line bg-surface-1/30 py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeading kicker="faq.title" titleKey="faq.title" subtitleKey="check.limit" />
          <Faq />
        </div>
      </section>

      {/* 10. Closing CTA */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="panel relative overflow-hidden p-8 text-center sm:p-12">
          <div className="stage-glow pointer-events-none absolute inset-0 opacity-50" aria-hidden="true" />
          <Lightbulb aria-hidden="true" className="relative mx-auto h-6 w-6 text-low" />
          <h2 className="relative section-title mt-4"><Localized k="hero.title" /></h2>
          <p className="muted relative mx-auto mt-3 max-w-xl text-sm leading-relaxed"><Localized k="hero.subtitle" /></p>
          <div className="relative mt-6 flex flex-wrap justify-center gap-3">
            <ButtonLink href="/check"><Localized k="hero.primary" /></ButtonLink>
            <ButtonLink href="#example" variant="outline"><Localized k="example.run" /></ButtonLink>
          </div>
        </div>
      </section>
    </main>
  );
}
