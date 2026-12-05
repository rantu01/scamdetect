'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Archive, CheckCircle2, Loader2, Plus, ShieldCheck, Trash2, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useApp } from '@/components/providers/AppProvider';

export function UserRoleAction({ userId, currentRole, currentStatus, isSelf }) {
  const router = useRouter();
  const { toast } = useApp();
  const [busy, setBusy] = useState(false);

  async function updateAccount(patch) {
    setBusy(true);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, ...patch }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok || !payload.success) {
        toast(payload?.error?.message || 'Could not update user.', 'error');
        return;
      }
      toast('User updated.', 'success');
      router.refresh();
    } catch {
      toast('Network error updating user.', 'error');
    } finally {
      setBusy(false);
    }
  }

  if (isSelf) {
    return <span className="faint text-xs">Current admin</span>;
  }

  return (
    <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
      <select
        aria-label="Role"
        disabled={busy}
        value={currentRole}
        onChange={(e) => updateAccount({ role: e.target.value })}
        className="rounded-lg border border-line bg-surface-1/60 px-2 py-1 text-xs text-ink"
      >
        <option value="user">user</option>
        <option value="moderator">moderator</option>
        <option value="admin">admin</option>
      </select>
      <Button
        variant="outline"
        disabled={busy}
        onClick={() => updateAccount({ status: currentStatus === 'suspended' ? 'active' : 'suspended' })}
        className="min-h-0 px-2.5 py-1 text-xs"
      >
        {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : currentStatus === 'suspended' ? 'Activate' : 'Suspend'}
      </Button>
    </div>
  );
}

export function ReportReviewAction({ reportId, status }) {
  const router = useRouter();
  const { toast } = useApp();
  const [busy, setBusy] = useState(false);

  const canReview = status === 'pending' || status === 'under_investigation';

  async function review(nextStatus) {
    let moderatorNotes;
    if (nextStatus === 'rejected') {
      moderatorNotes = window.prompt('Reason for rejecting this report (required):');
      if (!moderatorNotes || !moderatorNotes.trim()) return;
    }
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/reports/${reportId}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus, ...(moderatorNotes ? { moderatorNotes } : {}) }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok || !payload.success) {
        toast(payload?.error?.message || 'Review failed.', 'error');
        return;
      }
      toast(`Report marked ${nextStatus}.`, 'success');
      router.refresh();
    } catch {
      toast('Network error reviewing report.', 'error');
    } finally {
      setBusy(false);
    }
  }

  if (!canReview) {
    return <span className="faint text-xs">Finalized</span>;
  }

  return (
    <div className="inline-flex items-center justify-end gap-1.5">
      <Button
        variant="outline"
        disabled={busy}
        onClick={() => review('verified')}
        className="min-h-0 px-2.5 py-1 text-xs text-low"
      >
        {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : <CheckCircle2 className="h-3 w-3" />}
        Verify
      </Button>
      <Button
        variant="quiet"
        disabled={busy}
        onClick={() => review('rejected')}
        className="min-h-0 px-2.5 py-1 text-xs text-high"
      >
        <XCircle className="h-3 w-3" />
        Reject
      </Button>
    </div>
  );
}

export function ThreatReviewAction({ threatId, verificationStatus }) {
  const router = useRouter();
  const { toast } = useApp();
  const [busy, setBusy] = useState(false);

  async function act(body) {
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/threats/${threatId}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok || !payload.success) {
        toast(payload?.error?.message || 'Action failed.', 'error');
        return;
      }
      toast('Threat record updated.', 'success');
      router.refresh();
    } catch {
      toast('Network error updating threat.', 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="inline-flex items-center justify-end gap-1.5">
      {verificationStatus !== 'verified' && (
        <Button
          variant="outline"
          disabled={busy}
          onClick={() => act({ verificationStatus: 'verified', reliability: 'high' })}
          className="min-h-0 px-2.5 py-1 text-xs text-low"
        >
          {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : <ShieldCheck className="h-3 w-3" />}
          Verify
        </Button>
      )}
      <Button
        variant="quiet"
        disabled={busy}
        onClick={() => act({ action: 'archive' })}
        className="min-h-0 px-2.5 py-1 text-xs text-inksoft"
        title="Archive threat record"
      >
        <Archive className="h-3 w-3" />
        Archive
      </Button>
    </div>
  );
}

export function AdminConfigAddForm() {
  const router = useRouter();
  const { toast } = useApp();
  const [keyName, setKeyName] = useState('');
  const [valueText, setValueText] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    if (!keyName.trim()) return;
    setBusy(true);
    try {
      let parsedValue = valueText;
      try {
        parsedValue = JSON.parse(valueText);
      } catch {
        // store as string
      }
      const res = await fetch('/api/admin/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: keyName.trim(), value: parsedValue }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok || !payload.success) {
        toast(payload?.error?.message || 'Could not save setting.', 'error');
        return;
      }
      toast('Setting created.', 'success');
      setKeyName('');
      setValueText('');
      router.refresh();
    } catch {
      toast('Network error saving setting.', 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-5 panel flex flex-wrap items-end gap-3 p-4">
      <div className="min-w-[180px] flex-1">
        <label htmlFor="cfg-key" className="text-xs font-medium text-inksoft">Setting key</label>
        <input
          id="cfg-key"
          required
          value={keyName}
          onChange={(e) => setKeyName(e.target.value)}
          placeholder="e.g. feature.banner"
          className="field mt-1 py-2 text-sm"
        />
      </div>
      <div className="min-w-[200px] flex-[2]">
        <label htmlFor="cfg-val" className="text-xs font-medium text-inksoft">Value (JSON or text)</label>
        <input
          id="cfg-val"
          value={valueText}
          onChange={(e) => setValueText(e.target.value)}
          placeholder='e.g. {"enabled":true}'
          className="field mt-1 py-2 text-sm"
        />
      </div>
      <Button type="submit" disabled={busy}>
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
        Add setting
      </Button>
    </form>
  );
}

export function AdminConfigDeleteButton({ settingKey }) {
  const router = useRouter();
  const { toast } = useApp();
  const [busy, setBusy] = useState(false);

  async function remove() {
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/config?key=${encodeURIComponent(settingKey)}`, { method: 'DELETE' });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok || !payload.success) {
        toast(payload?.error?.message || 'Could not delete setting.', 'error');
        return;
      }
      toast('Setting deleted.', 'success');
      router.refresh();
    } catch {
      toast('Network error deleting setting.', 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button variant="quiet" disabled={busy} onClick={remove} className="min-h-0 px-2.5 py-1 text-xs text-high">
      {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
      Delete
    </Button>
  );
}
