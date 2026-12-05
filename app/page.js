import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  Database,
  ExternalLink,
  Fingerprint,
  Image as ImageIcon,
  Languages,
  Lightbulb,
  Link2,
  MessageSquareWarning,
  ScanSearch,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Localized } from '@/components/ui/Localized';
import { HeroWorkbench } from '@/components/check/HeroWorkbench';
import { ScamChecker } from '@/components/check/ScamChecker';
import { Faq } from '@/components/landing/Faq';
import { HomeIntelPreview } from '@/components/landing/HomeIntelPreview';
import { HomeLearnSection } from '@/components/landing/HomeLearnSection';
import { EditorialTelemetry } from '@/components/landing/EditorialTelemetry';
import { MotionReveal } from '@/components/landing/MotionSection';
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
      {/* 1. Editorial Hero + Multi-mode Paste Workbench */}
      <section className="border-b border-border py-12 sm:py-16 lg:py-20">
        <div className="mx-auto grid max-w-7xl items-start gap-10 px-4 sm:px-6 lg:grid-cols-[0.95fr_1.05fr] lg:gap-12">
          <div className="pt-2">
            <Badge
              variant="outline"
              className="h-auto gap-1.5 border-[var(--signal-safe-border)] bg-[var(--signal-safe-bg)] px-3 py-1 font-mono text-[11px] font-medium uppercase tracking-wider text-[var(--signal-safe)]"
            >
              <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
              <Localized k="hero.badge" />
            </Badge>

            <h1 className="mt-5 font-display text-4xl font-semibold leading-[1.08] tracking-tight text-foreground sm:text-5xl lg:text-[3.35rem]">
              <Localized k="hero.title" />
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              <Localized k="hero.subtitle" />
            </p>

            <p className="mt-3 font-mono text-xs text-inkfaint">
              <Localized k="hero.disclaimer" />
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <Button size="lg" render={<Link href="/check" />}>
                <ScanSearch aria-hidden="true" className="h-4 w-4" />
                <Localized k="hero.primary" />
              </Button>
              <Button variant="outline" size="lg" render={<Link href="#learn" />}>
                <BookOpen aria-hidden="true" className="h-4 w-4" />
                <Localized k="hero.secondary" />
              </Button>
            </div>

            <Separator className="my-8" />

            <dl className="grid grid-cols-3 gap-4 text-xs">
              <div>
                <dt className="font-mono text-[11px] uppercase tracking-wider text-inkfaint">Scoring</dt>
                <dd className="mt-1 font-medium text-foreground">Traceable rules</dd>
              </div>
              <div>
                <dt className="font-mono text-[11px] uppercase tracking-wider text-inkfaint">Languages</dt>
                <dd className="mt-1 font-medium text-foreground">Bangla &amp; English</dd>
              </div>
              <div>
                <dt className="font-mono text-[11px] uppercase tracking-wider text-inkfaint">Link safety</dt>
                <dd className="mt-1 font-medium text-foreground">SSRF-guarded</dd>
              </div>
            </dl>
          </div>

          <div>
            <HeroWorkbench />
          </div>
        </div>
      </section>

      {/* 2. Video-inspired Live Telemetry Stage (Histogram, Vector Strip, Globe & 3 Risk Dials) */}
      <EditorialTelemetry />

      {/* 3. How ScamShield works */}
      <section id="how-it-works" className="scroll-mt-20 border-b border-border bg-secondary/40 py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <MotionReveal>
            <SectionHeading kicker="how.title" titleKey="how.title" subtitleKey="how.subtitle" />
          </MotionReveal>
          <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map(({ icon: Icon, title, body }, index) => (
              <MotionReveal key={title} delay={index * 0.05}>
                <Card className="panel-hover h-full">
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <Icon aria-hidden="true" className="h-5 w-5 text-[var(--signal-safe)]" />
                      <span className="font-mono text-xs text-inkfaint tnum">0{index + 1}</span>
                    </div>
                    <CardTitle className="mt-4 text-base font-semibold">
                      <Localized k={title} />
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-xs leading-relaxed text-muted-foreground"><Localized k={body} /></p>
                  </CardContent>
                </Card>
              </MotionReveal>
            ))}
          </ol>
        </div>
      </section>

      {/* 3. Core features */}
      <section id="features" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-16 sm:px-6 lg:py-20">
        <MotionReveal>
          <SectionHeading kicker="features.title" titleKey="features.title" subtitleKey="features.subtitle" />
        </MotionReveal>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, body }, index) => (
            <MotionReveal key={title} delay={index * 0.04}>
              <Card className="panel-hover h-full">
                <CardHeader className="pb-2">
                  <Icon aria-hidden="true" className="h-5 w-5 text-[var(--signal-safe)]" />
                  <CardTitle className="mt-3 text-base font-semibold">
                    <Localized k={title} />
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs leading-relaxed text-muted-foreground"><Localized k={body} /></p>
                </CardContent>
              </Card>
            </MotionReveal>
          ))}
        </div>
      </section>

      {/* 4. Live example analysis */}
      <section id="example" className="scroll-mt-20 border-y border-border bg-secondary/40 py-16 lg:py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <MotionReveal>
            <SectionHeading kicker="example.label" titleKey="example.title" subtitleKey="example.subtitle" />
          </MotionReveal>
          <div className="mt-8">
            <ScamChecker initialText={sampleText} autoRun showSample={false} id="example-checker" />
          </div>
        </div>
      </section>

      {/* 5. Community threat intelligence */}
      <section id="threat-intelligence" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-16 sm:px-6 lg:py-20">
        <MotionReveal>
          <SectionHeading kicker="intel.title" titleKey="intel.title" subtitleKey="intel.subtitle" />
        </MotionReveal>

        <div className="mt-10 grid gap-4 lg:grid-cols-3">
          {[
            { icon: Database, title: 'Reported domains', body: 'Normalized domains with source and review status.' },
            { icon: Fingerprint, title: 'Scam patterns', body: 'Recurring techniques grouped by category.' },
            { icon: ShieldCheck, title: 'Evidence first', body: 'Allegations are never published as verified facts.' },
          ].map(({ icon: Icon, title, body }) => (
            <Card key={title}>
              <CardHeader className="pb-2">
                <Icon aria-hidden="true" className="h-5 w-5 text-[var(--signal-safe)]" />
                <CardTitle className="mt-3 text-sm font-semibold">{title}</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-xs leading-relaxed">{body}</CardDescription>
              </CardContent>
            </Card>
          ))}
        </div>

        <HomeIntelPreview />
      </section>

      {/* 6. Official reporting & primary cyber safety sources */}
      <section id="sources" className="scroll-mt-20 border-y border-border bg-secondary/40 py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeading kicker="stats.title" titleKey="stats.title" subtitleKey="stats.subtitle" />
          <div className="mt-10 grid gap-4 md:grid-cols-2">
            {[
              { href: 'https://cybercrime.gov.bd/', titleKey: 'stats.1.title', bodyKey: 'stats.1.body' },
              { href: 'https://www.cirt.gov.bd/', titleKey: 'stats.2.title', bodyKey: 'stats.2.body' },
            ].map(({ href, titleKey, bodyKey }) => (
              <a key={href} href={href} target="_blank" rel="noopener noreferrer" className="block">
                <Card className="panel-hover h-full">
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-3">
                      <ShieldCheck aria-hidden="true" className="h-5 w-5 text-[var(--signal-safe)]" />
                      <ExternalLink aria-hidden="true" className="h-4 w-4 text-inkfaint" />
                    </div>
                    <CardTitle className="mt-3 text-base font-semibold">
                      <Localized k={titleKey} />
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-xs leading-relaxed text-muted-foreground"><Localized k={bodyKey} /></p>
                    <p className="mt-3 break-all font-mono text-[11px] text-inkfaint">{href}</p>
                  </CardContent>
                </Card>
              </a>
            ))}
          </div>
          <p className="mt-4 text-xs text-inkfaint"><Localized k="stats.note" /></p>
        </div>
      </section>

      {/* 7. Learning centre */}
      <section id="learn" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-16 sm:px-6 lg:py-20">
        <MotionReveal>
          <SectionHeading kicker="learn.title" titleKey="learn.title" subtitleKey="learn.subtitle" />
        </MotionReveal>
        <HomeLearnSection />
        <div className="mt-6 flex justify-center">
          <Button variant="outline" render={<Link href="/learn" />}>
            <span>Explore all 10 safety guides</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </section>

      {/* 8. FAQ */}
      <section id="faq" className="scroll-mt-20 border-t border-border bg-secondary/40 py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeading kicker="faq.title" titleKey="faq.title" subtitleKey="check.limit" />
          <Faq />
        </div>
      </section>

      {/* 9. Closing CTA */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <Card className="p-8 text-center sm:p-12">
          <Lightbulb aria-hidden="true" className="mx-auto h-6 w-6 text-[var(--signal-caution)]" />
          <h2 className="section-title mt-4"><Localized k="hero.title" /></h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">
            <Localized k="hero.subtitle" />
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button size="lg" render={<Link href="/check" />}><Localized k="hero.primary" /></Button>
            <Button variant="outline" size="lg" render={<Link href="#example" />}><Localized k="example.run" /></Button>
          </div>
        </Card>
      </section>
    </main>
  );
}
