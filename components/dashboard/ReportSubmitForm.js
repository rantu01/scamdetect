'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, OctagonAlert, PlusCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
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
    <Card className="w-full p-5 sm:p-6">
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-semibold">Submit a community scam report</h2>
          <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
            Cancel
          </Button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="report-title" className="text-xs font-medium text-muted-foreground">Title</label>
            <Input
              id="report-title"
              required
              minLength={5}
              maxLength={140}
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="e.g. Fake bKash verification SMS"
              className="mt-1"
            />
          </div>
          <div>
            <label htmlFor="report-category" className="text-xs font-medium text-muted-foreground">Category</label>
            <select
              id="report-category"
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              className="field mt-1 h-9 py-1.5 text-sm"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="report-website" className="text-xs font-medium text-muted-foreground">Suspicious website (optional)</label>
            <Input
              id="report-website"
              value={form.website}
              onChange={(e) => setForm((f) => ({ ...f, website: e.target.value }))}
              placeholder="https://example.xyz"
              className="mt-1"
            />
          </div>
          <div>
            <label htmlFor="report-region" className="text-xs font-medium text-muted-foreground">Region (optional)</label>
            <Input
              id="report-region"
              value={form.region}
              onChange={(e) => setForm((f) => ({ ...f, region: e.target.value }))}
              placeholder="Bangladesh"
              className="mt-1"
            />
          </div>
        </div>

        <div>
          <label htmlFor="report-desc" className="text-xs font-medium text-muted-foreground">Description (min 20 characters)</label>
          <Textarea
            id="report-desc"
            required
            minLength={20}
            maxLength={8000}
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            placeholder="Describe what happened without sharing your real passwords or OTPs..."
            className="mt-1 min-h-24"
          />
        </div>

        {error && (
          <Alert variant="destructive">
            <OctagonAlert className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className="flex justify-end gap-2">
          <Button type="submit" disabled={submitting}>
            {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            Submit report
          </Button>
        </div>
      </form>
    </Card>
  );
}
