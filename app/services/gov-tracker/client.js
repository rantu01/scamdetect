'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Building2, Plus, Trash2, Edit3, RefreshCw, Link2,
  Clock, AlertTriangle, CheckCircle2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useApp } from '@/components/providers/AppProvider';
import {
  listGovApps, createGovApp, updateGovApp, deleteGovApp, getGovSummary,
  GOV_PORTALS,
} from '@/lib/service-client';

const STATUS_LABELS = {
  pending: { label: 'Pending', color: 'bg-amber-50 text-amber-700 border-amber-100' },
  approved: { label: 'Approved', color: 'bg-emerald-50 text-emerald-700 border-emerald-100' },
  rejected: { label: 'Rejected', color: 'bg-destructive/10 text-destructive border-destructive/20' },
  needs_documents: { label: 'Needs Documents', color: 'bg-blue-50 text-blue-700 border-blue-100' },
};

const SERVICE_LABELS = {
  nid: 'National ID (NID)',
  passport: 'Passport',
  birth_certificate: 'Birth Certificate',
  land_mutation: 'Land Mutation',
  e_tin: 'e-TIN',
  driving_license: 'Driving License',
  trade_license: 'Trade License',
  e_passport: 'E-Passport',
  other: 'Other',
};

export function GovTrackerClient({ user }) {
  const { toast } = useApp();
  const [apps, setApps] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    serviceType: 'nid',
    referenceNumber: '',
    status: 'pending',
    appliedDate: '',
    office: '',
    nextCheckDate: '',
    notes: '',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [items, sum] = await Promise.all([
        listGovApps(user.id),
        getGovSummary(user.id),
      ]);
      setApps(Array.isArray(items) ? items : []);
      setSummary(sum ?? null);
    } catch {
      toast('Failed to load applications.', 'error');
    } finally {
      setLoading(false);
    }
  }, [user.id, toast]);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const [items, sum] = await Promise.all([
          listGovApps(user.id),
          getGovSummary(user.id),
        ]);
        if (!active) return;
        setApps(Array.isArray(items) ? items : []);
        setSummary(sum ?? null);
      } catch {
        if (active) toast('Failed to load applications.', 'error');
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => { active = false; };
  }, [user.id, toast]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        serviceType: form.serviceType,
        referenceNumber: form.referenceNumber,
        status: form.status,
        appliedDate: new Date(form.appliedDate).toISOString(),
        office: form.office || undefined,
        ...(form.nextCheckDate ? { nextCheckDate: new Date(form.nextCheckDate).toISOString() } : {}),
        notes: form.notes || undefined,
      };
      if (editingId) {
        await updateGovApp(user.id, editingId, payload);
        toast('Application updated.', 'success');
      } else {
        await createGovApp(user.id, payload);
        toast('Application created.', 'success');
      }
      setOpen(false);
      setEditingId(null);
      setForm({
        serviceType: 'nid', referenceNumber: '', status: 'pending',
        appliedDate: '', office: '', nextCheckDate: '', notes: '',
      });
      await loadData();
    } catch {
      toast('Failed to save application.', 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this application record?')) return;
    try {
      await deleteGovApp(user.id, id);
      toast('Application deleted.', 'success');
      await loadData();
    } catch {
      toast('Failed to delete application.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <p className="eyebrow">Civic &amp; Legal</p>
          <h1 className="section-title mt-2">Government Service Tracker</h1>
          <p className="muted mt-2">
            Track NID, passport, birth certificate and other government applications.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditingId(null);
            setForm({
              serviceType: 'nid', referenceNumber: '', status: 'pending',
              appliedDate: '', office: '', nextCheckDate: '', notes: '',
            });
            setOpen(true);
          }}
          className="lg:w-auto"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Application
        </Button>
      </div>

      {summary && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Total" value={summary.total} icon={<Building2 className="h-5 w-5" />} />
          <StatCard label="Pending" value={summary.pending} icon={<Clock className="h-5 w-5 text-amber-600" />} />
          <StatCard label="Needs Documents" value={summary.needsDocs} icon={<AlertTriangle className="h-5 w-5 text-blue-600" />} />
          <StatCard label="Approved" value={summary.byStatus.approved || 0} icon={<CheckCircle2 className="h-5 w-5 text-emerald-600" />} />
        </div>
      )}

      <div className="rounded-lg border border-border bg-card">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium">Your Applications</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="h-64 flex items-center justify-center">
              <RefreshCw className="h-6 w-6 animate-spin" aria-hidden="true" />
            </div>
          ) : apps.length === 0 ? (
            <div className="p-8 text-center">
              <Building2 className="h-10 w-10 mx-auto text-inkfaint mb-3" aria-hidden="true" />
              <h3 className="font-medium text-sm">No applications yet</h3>
              <p className="text-xs text-muted-foreground mt-1">
                Add your first government application to track.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-[10px] uppercase tracking-wider text-muted-foreground">
                    <th className="text-left pb-3">Service</th>
                    <th className="text-left pb-3">Reference No.</th>
                    <th className="text-left pb-3">Status</th>
                    <th className="text-left pb-3">Applied</th>
                    <th className="text-left pb-3">Next Check</th>
                    <th className="text-right pb-3 w-24">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {apps.map((app) => {
                    const status = STATUS_LABELS[app.status] || STATUS_LABELS.pending;
                    const portalUrl = GOV_PORTALS[app.serviceType] || '#';
                    return (
                      <tr key={app.id} className="border-b border-border/50 hover:bg-secondary/30 transition-colors">
                        <td className="py-3">
                          <div className="font-medium text-sm">{SERVICE_LABELS[app.serviceType] || app.serviceType}</div>
                          {app.office && <p className="text-[10px] text-inkfaint">{app.office}</p>}
                        </td>
                        <td className="py-3">
                          <a href={portalUrl} target="_blank" rel="noopener noreferrer" className="text-xs font-mono text-primary underline underline-offset-4">
                            {app.referenceNumber}
                          </a>
                        </td>
                        <td className="py-3">
                          <Badge variant="outline" className={`h-auto ${status.color}`}>
                            {status.label}
                          </Badge>
                        </td>
                        <td className="py-3">
                          <span className="text-xs font-mono">
                            {new Date(app.appliedDate).toISOString().slice(0, 10)}
                          </span>
                        </td>
                        <td className="py-3">
                          <span className="text-xs font-mono">
                            {app.nextCheckDate ? new Date(app.nextCheckDate).toISOString().slice(0, 10) : '—'}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setForm({
                                serviceType: app.serviceType,
                                referenceNumber: app.referenceNumber,
                                status: app.status,
                                appliedDate: new Date(app.appliedDate).toISOString().slice(0, 16),
                                office: app.office || '',
                                nextCheckDate: app.nextCheckDate ? new Date(app.nextCheckDate).toISOString().slice(0, 16) : '',
                                notes: app.notes || '',
                              });
                              setEditingId(app.id);
                              setOpen(true);
                            }}
                          >
                            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleDelete(app.id)}
                            className="h-7 px-2"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            )}
          </CardContent>
        </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingId ? 'Edit Application' : 'Add Application'}</DialogTitle>
            <DialogDescription>
              Track a government service application with reference number and status.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Service Type</label>
                <select
                  value={form.serviceType}
                  onChange={(e) => setForm({ ...form, serviceType: e.target.value })}
                  className="field w-full h-9 py-1.5 text-sm bg-background border border-border rounded-md"
                >
                  {Object.entries(SERVICE_LABELS).map(([key, label]) => (
                    <option key={key} value={key}>{label}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Reference Number</label>
                <Input
                  required
                  value={form.referenceNumber}
                  onChange={(e) => setForm({ ...form, referenceNumber: e.target.value })}
                  placeholder="e.g. NID-123456789"
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Status</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="field w-full h-9 py-1.5 text-sm bg-background border border-border rounded-md"
                >
                  {Object.entries(STATUS_LABELS).map(([key, val]) => (
                    <option key={key} value={key}>{val.label}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Applied Date</label>
                <Input
                  type="datetime-local"
                  required
                  value={form.appliedDate}
                  onChange={(e) => setForm({ ...form, appliedDate: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Next Check Date</label>
              <Input
                type="datetime-local"
                value={form.nextCheckDate}
                onChange={(e) => setForm({ ...form, nextCheckDate: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Office</label>
              <Input
                value={form.office}
                onChange={(e) => setForm({ ...form, office: e.target.value })}
                placeholder="e.g. Dhaka NID Office"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Notes</label>
              <textarea
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Additional notes…"
                className="field w-full h-24 py-1.5 text-sm bg-background border border-border rounded-md"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">{editingId ? 'Update' : 'Create'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <div className="mt-6 rounded-lg border border-border bg-card p-4">
        <h3 className="text-sm font-medium mb-3">Official Government Portals</h3>
        <div className="grid gap-2 sm:grid-cols-3">
          {Object.entries(GOV_PORTALS).map(([key, url]) => (
            <a
              key={key}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="block px-3 py-2 text-xs bg-secondary/40 rounded hover:bg-secondary/60 transition-colors"
            >
              {SERVICE_LABELS[key]} <Link2 className="h-3 w-3 ml-1 inline" aria-hidden="true" />
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, icon }) {
  return (
    <Card className="panel-hover">
      <CardHeader className="pb-1">
        <CardTitle className="font-mono text-3xl font-semibold tnum">{value}</CardTitle>
      </CardHeader>
      <CardContent className="flex items-center gap-2">
        {icon}
        <p className="muted text-xs">{label}</p>
      </CardContent>
    </Card>
  );
}
