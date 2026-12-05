import { ScanSearch } from 'lucide-react';
import { ScamChecker } from '@/components/check/ScamChecker';
import { Localized } from '@/components/ui/Localized';

export const metadata = {
  title: 'Check a suspicious message',
  description: 'Run a transparent, heuristic scam check on Bangla or English text.',
};

export default function CheckPage() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 lg:py-16">
      <p className="eyebrow flex items-center gap-2"><ScanSearch aria-hidden="true" className="h-3.5 w-3.5" /> Scam check</p>
      <h1 className="section-title mt-2"><Localized k="check.title" /></h1>
      <p className="muted mt-3 max-w-2xl text-sm leading-relaxed"><Localized k="check.subtitle" /></p>
      <div className="mt-8 grid gap-5 lg:grid-cols-[1.5fr_0.5fr]">
        <ScamChecker id="page-checker" />
        <aside className="panel-flat h-fit p-5">
          <h2 className="text-sm font-semibold">Also in this toolkit</h2>
          <ul className="muted mt-3 space-y-2 text-xs leading-relaxed">
            <li><a href="/analyze/url" className="text-low hover:underline">URL analysis with SSRF protections</a></li>
            <li><a href="/analyze/image" className="text-low hover:underline">Screenshot OCR text extraction</a></li>
            <li><a href="/dashboard/reports" className="text-low hover:underline">Community reporting and moderation</a></li>
          </ul>
          <p className="faint mt-4 text-[0.7rem]">Powered by transparent deterministic rules and free-tier Google Gemini insight.</p>
        </aside>
      </div>
    </main>
  );
}
