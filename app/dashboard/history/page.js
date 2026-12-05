import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { Filter, Printer, Clock, ChevronLeft, ChevronRight } from 'lucide-react';
import { getCurrentUser } from '@/lib/dal';
import { buildHistoryFilter, listAnalyses } from '@/lib/analysis/store';
import { Skeleton } from '@/components/ui/Skeleton';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Localized } from '@/components/ui/Localized';
import { DeleteAnalysisButton } from './delete-button';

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
  unknown: 'Unknown',
};

const RISK_LEVELS = ['low', 'medium', 'high', 'critical'];
const CATEGORIES = Object.keys(CATEGORY_LABELS);

function categoryLabel(value) {
  return CATEGORY_LABELS[value] || value;
}

function riskTone(level) {
  if (level === 'critical' || level === 'high') return 'high';
  if (level === 'medium') return 'mid';
  return 'low';
}

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toISOString().slice(0, 10);
}

function truncate(value, length = 140) {
  if (!value) return '';
  return value.length > length ? `${value.slice(0, length)}…` : value;
}

function HistorySkeleton() {
  return (
    <div className="space-y-6" role="status" aria-live="polite">
      <span className="sr-only">Loading history…</span>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Skeleton className="h-24" /><Skeleton className="h-24" /><Skeleton className="h-24" /><Skeleton className="h-24" />
      </div>
      <Skeleton className="h-40 w-full" />
    </div>
  );
}

async function HistoryContent({ searchParams }) {
  const params = await searchParams;
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/dashboard/history');

  const riskLevel = params.get('riskLevel');
  const category = params.get('category');
  const query = params.get('q')?.trim() || '';
  const page = Math.max(1, Number.parseInt(params.get('page'), 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(params.get('limit'), 10) || 20));

  const filter = await buildHistoryFilter(params, user.id);
  const { items, total } = await listAnalyses({ userId: user.id, filter, page, limit });

  const totalPages = Math.max(1, Math.ceil(total / limit));
  const currentPage = Math.min(page, totalPages);

  return (
    <div className="space-y-8">
      <div>
        <p className="eyebrow flex items-center gap-2"><Clock aria-hidden="true" className="h-3.5 w-3.5" /> Analysis history</p>
        <h1 className="section-title mt-2">Analysis history</h1>
        <p className="muted mt-2 text-sm">
          Each row is one of your stored analyses. Delete a row to remove it from your history.
        </p>
      </div>

      <form method="get" className="panel p-5 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-4 sm:flex-col sm:gap-3">
          <div className="flex items-center gap-2">
            <Filter aria-hidden="true" className="h-4 w-4 shrink-0 text-low" />
            <span className="text-sm font-semibold"><Localized k="history.filters" /></span>
          </div>
          <div className="flex flex-wrap gap-3 md:gap-5">
            <select name="riskLevel" defaultValue={riskLevel || ''} className="field text-sm border border-line rounded-lg bg-surface-1/40 px-3 py-2 focus:border-low">
              <option value="">All risk levels</option>
              {RISK_LEVELS.map((level) => (
                <option key={level} value={level}>{level.charAt(0).toUpperCase() + level.slice(1)}</option>
              ))}
            </select>
            <select name="category" defaultValue={category || ''} className="field text-sm border border-line rounded-lg bg-surface-1/40 px-3 py-2 focus:border-low">
              <option value="">All categories</option>
              {CATEGORIES.map((value) => (
                <option key={value} value={value}>{categoryLabel(value)}</option>
              ))}
            </select>
            <input
              name="q"
              defaultValue={query}
              placeholder="Search summary or category"
              className="field text-sm border border-line rounded-lg bg-surface-1/40 px-3 py-2 w-48 focus:border-low"
            />
            <button type="submit" className="btn btn-primary text-sm px-4 py-2"><Localized k="history.apply" /></button>
            <button type="button" className="btn btn-quiet text-sm px-4 py-2" onClick={() => (window.location.search = '')}><Localized k="history.reset" /></button>
          </div>
        </div>
      </form>

      {items.length === 0 ? (
        <div className="panel p-10 text-center">
          <p className="muted text-sm">{total ? 'No analyses match these filters.' : 'You have not run any analyses yet.'}</p>
          {total && <p className="muted mt-2 text-xs"><a href="?" className="text-low underline underline-offset-4">Clear filters</a></p>}
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between gap-3 sm:flex-col sm:gap-3">
            <p className="muted text-sm tnum">
              {items.length} of <span className="font-semibold">{total}</span> analysis{total === 1 ? '' : 's'}
            </p>
            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={() => window.print()} title="Print / save as PDF">
                <Printer className="mr-2 h-3.5 w-3.5" aria-hidden="true" /> Print / save as PDF
              </Button>
            </div>
          </div>

          <div className="overflow-x-auto border border-line rounded-lg">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-surface-1/30">
                  <th className="text-left pb-3 text-[0.65rem] font-semibold text-inksoft uppercase tracking-wider">Score</th>
                  <th className="text-left pb-3 text-[0.65rem] font-semibold text-inksoft uppercase tracking-wider">Category</th>
                  <th className="text-left pb-3 text-[0.65rem] font-semibold text-inksoft uppercase tracking-wider">Summary</th>
                  <th className="text-left pb-3 text-[0.65rem] font-semibold text-inksoft uppercase tracking-wider">Date</th>
                  <th className="text-right pb-3 text-[0.65rem] font-semibold text-inksoft uppercase tracking-wider">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {items.map((item) => (
                  <tr key={item.id} className="group hover:bg-surface-1/20">
                    <td className="p-4">
                      <div className="tnum text-xl font-bold">{item.riskScore}</div>
                      <span className="faint text-[0.65rem]">/100</span>
                      <div className="mt-1"><Badge tone={riskTone(item.riskLevel)}>{item.riskLevel.charAt(0).toUpperCase() + item.riskLevel.slice(1)}</Badge></div>
                    </td>
                    <td className="p-4">{categoryLabel(item.category)}</td>
                    <td className="p-4 text-inksoft truncate max-w-xs">{truncate(item.summary)}</td>
                    <td className="p-4 faint text-xs">{formatDate(item.createdAt)}</td>
                    <td className="p-4 text-right"><DeleteAnalysisButton id={item.id} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-5 flex items-center justify-between gap-3 sm:flex-col sm:gap-3">
            <Button variant="outline" disabled={currentPage === 1} onClick={() => {
              const url = new URL(window.location);
              url.searchParams.set('page', String(currentPage - 1));
              window.location.href = url.toString();
            }}><Localized k="history.prev" /></Button>
            <p className="muted text-sm tnum">Page <span className="font-semibold">{currentPage}</span> of {totalPages}</p>
            <Button variant="outline" disabled={currentPage === totalPages} onClick={() => {
              const url = new URL(window.location);
              url.searchParams.set('page', String(currentPage + 1));
              window.location.href = url.toString();
            }}><Localized k="history.next" /></Button>
          </div>
        </>
      )}
    </div>
  );
}

export default function HistoryPage({ searchParams }) {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
      <Suspense fallback={<HistorySkeleton />}>
        <HistoryContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
