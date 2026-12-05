import { Image as ImageIcon } from 'lucide-react';
import { ImageChecker } from '@/components/check/ImageChecker';
import { Localized } from '@/components/ui/Localized';

export const metadata = {
  title: 'Screenshot scam detector',
  description: 'Extract text from a suspicious screenshot and run an explainable scam check.',
};

export default function ImageAnalysisPage() {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 lg:py-16">
      <p className="eyebrow flex items-center gap-2"><ImageIcon aria-hidden="true" className="h-3.5 w-3.5" /> Screenshot scanner</p>
      <h1 className="section-title mt-2"><Localized k="image.title" /></h1>
      <p className="muted mt-3 max-w-2xl text-sm leading-relaxed"><Localized k="image.subtitle" /></p>
      <div className="mt-8"><ImageChecker /></div>
      <p className="faint mt-4 text-xs leading-relaxed">
        Images are stored outside the public directory and are only accessible to their owner. If OCR language data is unavailable, paste the visible text manually.
      </p>
    </main>
  );
}
