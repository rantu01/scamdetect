import { Link2 } from 'lucide-react';
import { UrlChecker } from '@/components/check/UrlChecker';
import { Localized } from '@/components/ui/Localized';

export const metadata = {
  title: 'Analyze a URL',
  description: 'Check a suspicious link with SSRF-safe, explainable URL analysis.',
};

export default function UrlAnalysisPage() {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 lg:py-16">
      <p className="eyebrow flex items-center gap-2"><Link2 aria-hidden="true" className="h-3.5 w-3.5" /> Smart URL analyzer</p>
      <h1 className="section-title mt-2"><Localized k="url.title" /></h1>
      <p className="muted mt-3 max-w-2xl text-sm leading-relaxed"><Localized k="url.subtitle" /></p>
      <div className="mt-8">
        <UrlChecker />
      </div>
      <p className="faint mt-4 text-xs leading-relaxed">
        Private, loopback, link-local, and metadata addresses are rejected before any network request. Page content is never downloaded or executed.
      </p>
    </main>
  );
}
