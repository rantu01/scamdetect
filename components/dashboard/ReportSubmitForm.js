'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, PlusCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useApp } from '@/components/providers/AppProvider';

const CATEGORIES = [
  'phishing', 'fake_job_offer', 'investment_scam', 'financial_fraud', 'fake_giveaway',
  'impersonation', 'otp_theft', 'suspicious_payment', 'fake_ecommerce',
  'social_engineering', 'suspicious_website', 'other_suspicious_activity',
];

export function ReportSubmitForm() {
  const router = useRouter();
  const { toast } = useApp();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    title: '',
    category: 'phishing',
    description: '',
    website: '',
    region: 'Bangladesh',
  });

  async function onSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const payloadBody = {
        title: form.title,
        category: form.category,
        description: form.description,
        ...(form.website.trim() ? { website: form.website.trim() } : {}),
        ...(form.region.trim() ? { region: form.region.trim() } : {}),
      };
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payloadBody),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok || !payload.success) {
        setError(payload?.error?.message || 'Could not submit report.');
        return;
      }
      toast('Report submitted for moderator review.', 'success');
      setForm({ title: '', category: 'phishing', description: '', website: '', region: 'Bangladesh' });
      setOpen(false);
      router.refresh();
    } catch {
      setError('Network error while submitting report.');
    } finally {
      setSubmitting(false);
    }
  }

  if (!open) {
    return (
      <Button onClick={() => setOpen(true)}>
        <PlusCircle className="h-4 w-4" aria-hidden="true" />
        Report a scam
      </Button>
    );
  }

  return (
    <form onSubmit={onSubmit} className="panel space-y-4 p-5 sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">Submit a community scam report</h2>
        <button type="button" onClick={() => setOpen(false)} className="text-xs text-inksoft hover:text-ink">
          Cancel
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="report-title" className="text-xs font-medium text-inksoft">Title</label>
          <input
            id="report-title"
            required
            minLength={5}
            maxLength={140}
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            placeholder="e.g. Fake bKash verification SMS"
            className="field mt-1"
          />
        </div>
        <div>
          <label htmlFor="report-category" className="text-xs font-medium text-inksoft">Category</label>
          <select
            id="report-category"
            value={form.category}
            onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
            className="field mt-1"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="report-website" className="text-xs font-medium text-inksoft">Suspicious website (optional)</label>
          <input
            id="report-website"
            value={form.website}
            onChange={(e) => setForm((f) => ({ ...f, website: e.target.value }))}
            placeholder="https://example.xyz"
            className="field mt-1"
          />
        </div>
        <div>
          <label htmlFor="report-region" className="text-xs font-medium text-inksoft">Region (optional)</label>
          <input
            id="report-region"
            value={form.region}
            onChange={(e) => setForm((f) => ({ ...f, region: e.target.value }))}
            placeholder="Bangladesh"
            className="field mt-1"
          />
        </div>
      </div>

      <div>
        <label htmlFor="report-desc" className="text-xs font-medium text-inksoft">Description (min 20 characters)</label>
        <textarea
          id="report-desc"
          required
          minLength={20}
          maxLength={8000}
          value={form.description}
          onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
          placeholder="Describe what happened without sharing your real passwords or OTPs..."
          className="field mt-1 min-h-24"
        />
      </div>

      {error && <p role="alert" className="rounded-lg border border-high/40 bg-high/10 px-3 py-2 text-xs text-high">{error}</p>}

      <div className="flex justify-end gap-2">
        <Button type="submit" disabled={submitting}>
          {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          Submit report
        </Button>
      </div>
    </form>
  );
}
