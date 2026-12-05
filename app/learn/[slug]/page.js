import { notFound } from 'next/navigation';
import { BookOpen, ArrowLeft } from 'lucide-react';
import { safetyArticles } from '@/data/safety-articles';
import { Badge } from '@/components/ui/Badge';
import Link from 'next/link';

export function generateStaticParams() {
  return safetyArticles.map((article) => ({ slug: article.slug }));
}

const CATEGORY_LABELS = {
  phishing: 'Phishing',
  fake_job_offer: 'Fake job offer',
  investment_scam: 'Investment scam',
  financial_fraud: 'Financial fraud',
  fake_giveaway: 'Fake giveaway',
  impersonation: 'Impersonation',
  otp_theft: 'OTP theft',
  suspicious_payment: 'Suspicious payment',
  fake_ecommerce: 'Fake e-commerce',
  social_engineering: 'Social engineering',
  suspicious_website: 'Suspicious website',
  other_suspicious_activity: 'Other suspicious activity',
};

function categoryLabel(value) {
  return CATEGORY_LABELS[value] || value;
}

function listItems(items, itemsBn) {
  const source = itemsBn || items;
  return items.map((item, index) => (
    <li key={index} className="list-disc list-inside text-inksoft">
      <span className="lang-en">{item}</span>
      <span className="lang-bn">{source[index] || ''}</span>
    </li>
  ));
}

export default async function LearnDetailPage({ params }) {
  const { slug } = await params;
  const article = safetyArticles.find((entry) => entry.slug === slug);
  if (!article) notFound();

  return (
    <div className="space-y-8">
      <nav className="mt-4">
        <Link href="/learn" className="text-xs text-inksoft hover:text-ink flex items-center gap-1">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Back to guides
        </Link>
      </nav>

      <div>
        <p className="eyebrow flex items-center gap-2"><BookOpen aria-hidden="true" className="h-3.5 w-3.5" /> Cyber safety learning centre</p>
        <h1 className="section-title mt-2">
          <span className="lang-en">{article.title}</span>
          <span className="lang-bn">{article.titleBn || article.title}</span>
        </h1>
        <p className="muted mt-2 text-sm flex items-center gap-2">
          <Badge tone="neutral">{categoryLabel(article.category)}</Badge>
        </p>
        <p className="muted mt-3 text-sm leading-relaxed max-w-2xl">
          <span className="lang-en">{article.description}</span>
          <span className="lang-bn">{article.descriptionBn || article.description}</span>
        </p>
      </div>

      <section className="panel p-5 sm:p-6">
        <p className="eyebrow mb-3">What to know</p>
        <ul className="space-y-3 text-sm leading-relaxed">{listItems(article.body, article.bodyBn)}</ul>
      </section>

      {article.examples.length && (
        <section className="panel p-5 sm:p-6">
          <p className="eyebrow mb-3">Examples</p>
          <ul className="space-y-2 text-sm leading-relaxed text-inksoft">
            {listItems(article.examples, article.examplesBn).map((item, index) => (
              <li key={index} className="flex gap-2">
                <span className="shrink-0 text-[0.7rem]">“</span>{item}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="panel p-5 sm:p-6">
        <p className="eyebrow mb-3">Checklist</p>
        <ol className="space-y-2 text-sm leading-relaxed list-decimal list-inside text-inksoft">{listItems(article.checklist, article.checklistBn)}</ol>
      </section>

      <p className="faint text-[0.7rem] text-center">
        General guidance only. Always verify independently before sending money or sharing personal information.
      </p>
    </div>
  );
}
