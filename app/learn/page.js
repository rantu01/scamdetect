'use client';

import { useEffect, useState } from 'react';
import { BookOpen, Search, ChevronRight } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import { Skeleton } from '@/components/ui/Skeleton';
import { Badge } from '@/components/ui/Badge';
import { Localized } from '@/components/ui/Localized';
import Link from 'next/link';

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

function LearnListSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-live="polite">
      <span className="sr-only">Loading safety guides…</span>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Skeleton className="h-32" /><Skeleton className="h-32" /><Skeleton className="h-32" />
        <Skeleton className="h-32" /><Skeleton className="h-32" /><Skeleton className="h-32" />
      </div>
    </div>
  );
}

export default function LearnPage() {
  const { language, t } = useApp();
  const [articles, setArticles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [query, setQuery] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const url = new URL('/api/learning', window.location.origin);
        if (categoryFilter) url.searchParams.set('category', categoryFilter);
        if (query) url.searchParams.set('q', query);
        const response = await fetch(url.toString(), { headers: { Accept: 'application/json' } });
        if (!response.ok) throw new Error('Failed to load safety guides');
        const payload = await response.json();
        if (!cancelled) {
          setArticles(payload.data?.items || []);
          setCategories(payload.data?.categories || []);
          setError('');
        }
      } catch {
        if (!cancelled) setError(t('check.error.generic'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [categoryFilter, query, language, t]);

  const filtered = articles;

  return (
    <main className="mx-auto w-full max-w-7xl space-y-8 px-4 py-12 sm:px-6 lg:py-16">
      <div>
        <p className="eyebrow flex items-center gap-2"><BookOpen aria-hidden="true" className="h-3.5 w-3.5" /> <Localized k="learn.title" /></p>
        <h1 className="section-title mt-2"><Localized k="learn.title" /></h1>
        <p className="muted mt-2 text-sm"><Localized k="learn.subtitle" /></p>
      </div>

      <div className="panel p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap gap-3 md:gap-5 items-end">
          <label className="sr-only"><Localized k="learn.search" /></label>
          <input
            id="learn-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('learn.search')}
            className="field text-sm border border-line rounded-lg bg-surface-1/40 px-3 py-2 w-full sm:w-auto lg:w-64 focus:border-low"
          />
          <select
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            className="field text-sm border border-line rounded-lg bg-surface-1/40 px-3 py-2 w-full sm:w-auto focus:border-low"
          >
            <option value="">All categories</option>
            {categories.map((value) => (
              <option key={value} value={value}>{categoryLabel(value)}</option>
            ))}
          </select>
          <button
            type="button"
            className="btn btn-primary text-sm px-4 py-2 flex-1 sm:flex-initial"
          ><Search aria-hidden="true" className="mr-2 h-3.5 w-3.5" /><Localized k="learn.search" /></button>
        </div>
      </div>

      {error && <p role="alert" className="mt-4 rounded-lg border border-high/40 bg-high/10 px-3 py-2 text-sm text-high">{error}</p>}

      {loading ? (
        <LearnListSkeleton />
      ) : filtered.length === 0 ? (
        <div className="panel p-10 text-center">
          <p className="muted text-sm">No safety guides match these filters.</p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((article) => (
            <Link key={article.slug} href={`/learn/${article.slug}`} className="panel panel-hover p-5 flex flex-col">
              <div className="flex items-start justify-between gap-3 mb-3">
                <h3 className="text-sm font-semibold">{language === 'bn' && article.titleBn ? article.titleBn : article.title}</h3>
                <Badge tone="neutral" className="text-[0.6rem]">{categoryLabel(article.category)}</Badge>
              </div>
              <p className="muted text-sm leading-relaxed flex-1">
                {language === 'bn' && article.descriptionBn ? article.descriptionBn : article.description}
              </p>
              <div className="mt-auto flex items-center gap-2 text-[0.7rem]">
                <ChevronRight aria-hidden="true" className="h-3 w-3 shrink-0 text-inkfaint" />
                <span className="text-inksoft">Read guide</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
