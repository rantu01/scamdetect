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

function listItems(items, itemsBn, ordered = false) {
  const source = itemsBn || items;
  return items.map((item, index) => (
    <li key={index} className={ordered ? 'text-inksoft' : 'list-inside list-disc text-inksoft'}>
      <span className="lang-en">{item}</span>
      <span className="lang-bn">{source[index] || item}</span>
    </li>
  ));
}

export default async function LearnDetailPage({ params }) {
  const { slug } = await params;
  const article = safetyArticles.find((entry) => entry.slug === slug);
  if (!article) notFound();

  return (
    <main className="mx-auto w-full max-w-4xl space-y-8 px-4 py-12 sm:px-6 lg:py-16">
      <nav>
        <Link href="/learn" className="inline-flex items-center gap-1.5 text-xs text-inksoft hover:text-ink">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Back to guides
        </Link>
      </nav>

      <div>
        <p className="eyebrow flex items-center gap-2"><BookOpen aria-hidden="true" className="h-3.5 w-3.5" /> Cyber safety learning centre</p>
        <h1 className="section-title mt-2">
          <span className="lang-en">{article.title}</span>
          <span className="lang-bn">{article.titleBn || article.title}</span>
        </h1>
        <div className="mt-2 flex items-center gap-2">
          <Badge tone="neutral">{categoryLabel(article.category)}</Badge>
        </div>
        <p className="muted mt-3 max-w-2xl text-sm leading-relaxed">
          <span className="lang-en">{article.description}</span>
          <span className="lang-bn">{article.descriptionBn || article.description}</span>
        </p>
      </div>

      <section className="panel p-5 sm:p-6">
        <p className="eyebrow mb-3">What to know</p>
        <ul className="space-y-3 text-sm leading-relaxed">{listItems(article.body, article.bodyBn)}</ul>
      </section>

      {article.examples?.length > 0 && (
        <section className="panel p-5 sm:p-6">
          <p className="eyebrow mb-3">Examples</p>
          <ul className="space-y-2 text-sm leading-relaxed text-inksoft">
            {article.examples.map((item, index) => {
              const source = article.examplesBn || article.examples;
              return (
                <li key={index} className="flex gap-2 rounded-lg border border-line bg-surface-1/30 px-3 py-2">
                  <span className="shrink-0 text-low">“</span>
                  <span>
                    <span className="lang-en">{item}</span>
                    <span className="lang-bn">{source[index] || item}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="panel p-5 sm:p-6">
        <p className="eyebrow mb-3">Checklist</p>
        <ol className="list-inside list-decimal space-y-2 text-sm leading-relaxed text-inksoft">
          {listItems(article.checklist, article.checklistBn, true)}
        </ol>
      </section>

      <p className="faint text-center text-[0.7rem]">
        General guidance only. Always verify independently before sending money or sharing personal information.
      </p>
    </main>
  );
}
