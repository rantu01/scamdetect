import Link from 'next/link';
import { ScanSearch } from 'lucide-react';
import { ScamChecker } from '@/components/check/ScamChecker';
import { Localized } from '@/components/ui/Localized';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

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
      <div className="mt-8 grid gap-6 lg:grid-cols-[1.5fr_0.6fr]">
        <ScamChecker id="page-checker" />
        <Card className="h-fit">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Also in this toolkit</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs leading-relaxed">
            <ul className="space-y-2 text-muted-foreground">
              <li><Link href="/analyze/url" className="font-medium text-foreground underline underline-offset-4">URL analysis with SSRF protections</Link></li>
              <li><Link href="/analyze/image" className="font-medium text-foreground underline underline-offset-4">Screenshot OCR text extraction</Link></li>
              <li><Link href="/dashboard/reports" className="font-medium text-foreground underline underline-offset-4">Community reporting and moderation</Link></li>
            </ul>
            <p className="text-[11px] text-inkfaint">
              Powered by transparent deterministic rules and optional free-tier AI context.
            </p>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
