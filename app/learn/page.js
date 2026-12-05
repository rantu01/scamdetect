'use client';

import { useEffect, useState } from 'react';
import { BookOpen, ChevronRight, OctagonAlert, Search } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import { Skeleton } from '@/components/ui/Skeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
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

  return (
    <main className="mx-auto w-full max-w-7xl space-y-8 px-4 py-12 sm:px-6 lg:py-16">
      <div>
        <p className="eyebrow flex items-center gap-2"><BookOpen aria-hidden="true" className="h-3.5 w-3.5" /> <Localized k="learn.title" /></p>
        <h1 className="section-title mt-2"><Localized k="learn.title" /></h1>
        <p className="muted mt-2 text-sm"><Localized k="learn.subtitle" /></p>
      </div>

      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-end gap-3 md:gap-4">
          <label htmlFor="learn-search" className="sr-only"><Localized k="learn.search" /></label>
          <Input
            id="learn-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('learn.search')}
            className="h-9 w-full sm:w-auto lg:w-64"
          />
          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            className="field h-9 w-full py-1.5 text-sm sm:w-auto"
          >
            <option value="">All categories</option>
            {categories.map((value) => (
              <option key={value} value={value}>{categoryLabel(value)}</option>
            ))}
          </select>
          <Button type="button" onClick={() => { setQuery(''); setCategoryFilter(''); }} variant="outline">
            <Search aria-hidden="true" className="h-3.5 w-3.5" />
            Reset
          </Button>
        </div>
      </Card>

      {error && (
        <Alert variant="destructive">
          <OctagonAlert className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {loading ? (
        <LearnListSkeleton />
      ) : articles.length === 0 ? (
        <Card className="p-10 text-center">
          <p className="muted text-sm">No safety guides match these filters.</p>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {articles.map((article) => (
            <Link key={article.slug} href={`/learn/${article.slug}`} className="group block h-full">
              <Card className="panel-hover flex h-full flex-col justify-between">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="font-display text-base leading-snug group-hover:underline">
                      {language === 'bn' && article.titleBn ? article.titleBn : article.title}
                    </CardTitle>
                    <Badge variant="outline" className="shrink-0 font-mono text-[10px]">
                      {categoryLabel(article.category)}
                    </Badge>
                  </div>
                  <CardDescription className="mt-2 text-sm leading-relaxed">
                    {language === 'bn' && article.descriptionBn ? article.descriptionBn : article.description}
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-2">
                  <div className="flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
                    <ChevronRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                    <span>{language === 'bn' ? 'নির্দেশিকা পড়ুন' : 'Read guide'}</span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
