'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Briefcase, Plus, Trash2, Edit3, RefreshCw, Clock,
  AlertCircle, CheckCircle2, Send,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { useApp } from '@/components/providers/AppProvider';
import {
  listJobs, createJob, updateJob, deleteJob, getJobsSummary,
} from '@/lib/service-client';

const STATUS_LABELS = {
  applied: { label: 'Applied', color: 'bg-blue-50 text-blue-700 border-blue-100' },
  interviewing: { label: 'Interviewing', color: 'bg-amber-50 text-amber-700 border-amber-100' },
  offer: { label: 'Offer', color: 'bg-emerald-50 text-emerald-700 border-emerald-100' },
  rejected: { label: 'Rejected', color: 'bg-destructive/10 text-destructive border-destructive/20' },
  withdrawn: { label: 'Withdrawn', color: 'bg-muted text-muted-foreground border-muted' },
};

export function JobTrackerClient({ user }) {
  const { toast } = useApp();
  const [jobs, setJobs] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    company: '',
    position: '',
    status: 'applied',
    appliedDate: '',
    followUpDate: '',
    contactPerson: '',
    contactEmail: '',
    notes: '',
    salary: '',
    location: '',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [items, sum] = await Promise.all([
        listJobs(user.id),
        getJobsSummary(user.id),
      ]);
      setJobs(Array.isArray(items) ? items : []);
      setSummary(sum ?? null);
    } catch {
      toast('Failed to load jobs.', 'error');
    } finally {
      setLoading(false);
    }
  }, [user.id, toast]);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const [items, sum] = await Promise.all([
          listJobs(user.id),
          getJobsSummary(user.id),
        ]);
        if (!active) return;
        setJobs(Array.isArray(items) ? items : []);
        setSummary(sum ?? null);
      } catch {
        if (active) toast('Failed to load jobs.', 'error');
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
        company: form.company,
        position: form.position,
        status: form.status,
        appliedDate: new Date(form.appliedDate).toISOString(),
        ...(form.followUpDate ? { followUpDate: new Date(form.followUpDate).toISOString() } : {}),
        contactPerson: form.contactPerson || undefined,
        contactEmail: form.contactEmail || undefined,
        notes: form.notes || undefined,
        salary: form.salary || undefined,
        location: form.location || undefined,
      };
      if (editingId) {
        await updateJob(user.id, editingId, payload);
        toast('Job updated.', 'success');
      } else {
        await createJob(user.id, payload);
        toast('Job created.', 'success');
      }
      setOpen(false);
      setEditingId(null);
      setForm({
        company: '', position: '', status: 'applied', appliedDate: '',
        followUpDate: '', contactPerson: '', contactEmail: '', notes: '',
        salary: '', location: '',
      });
      await loadData();
    } catch {
      toast('Failed to save job.', 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this application?')) return;
    try {
      await deleteJob(user.id, id);
      toast('Job deleted.', 'success');
      await loadData();
    } catch {
      toast('Failed to delete job.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <p className="eyebrow">Career &amp; Productivity</p>
          <h1 className="section-title mt-2">Job Application Tracker</h1>
          <p className="muted mt-2">
            Track job applications, follow-ups, and interview status in one place.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditingId(null);
            setForm({
              company: '', position: '', status: 'applied', appliedDate: '',
              followUpDate: '', contactPerson: '', contactEmail: '', notes: '',
              salary: '', location: '',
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
          <StatCard label="Total Applications" value={summary.total} icon={<Briefcase className="h-5 w-5" />} />
          <StatCard label="Applied" value={summary.byStatus.applied || 0} icon={<Clock className="h-5 w-5" />} />
          <StatCard label="Interviewing" value={summary.byStatus.interviewing || 0} icon={<Send className="h-5 w-5" />} />
          <StatCard label="Offers" value={summary.byStatus.offer || 0} icon={<CheckCircle2 className="h-5 w-5 text-emerald-600" />} />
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
          ) : jobs.length === 0 ? (
            <div className="p-8 text-center">
              <Briefcase className="h-10 w-10 mx-auto text-inkfaint mb-3" aria-hidden="true" />
              <h3 className="font-medium text-sm">No applications yet</h3>
              <p className="text-xs text-muted-foreground mt-1">
                Add your first job application to start tracking.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-[10px] uppercase tracking-wider text-muted-foreground">
                    <th className="text-left pb-3">Company</th>
                    <th className="text-left pb-3">Position</th>
                    <th className="text-left pb-3">Status</th>
                    <th className="text-left pb-3">Applied</th>
                    <th className="text-left pb-3">Follow-up</th>
                    <th className="text-right pb-3 w-24">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {jobs.map((job) => {
                    const status = STATUS_LABELS[job.status] || STATUS_LABELS.applied;
                    return (
                      <tr key={job.id} className="border-b border-border/50 hover:bg-secondary/30 transition-colors">
                        <td className="py-3">
                          <div className="font-medium text-sm">{job.company}</div>
                          {job.location && <p className="text-[10px] text-inkfaint">{job.location}</p>}
                        </td>
                        <td className="py-3 font-medium text-sm">{job.position}</td>
                        <td className="py-3">
                          <Badge variant="outline" className={`h-auto ${status.color}`}>
                            {status.label}
                          </Badge>
                        </td>
                        <td className="py-3">
                          <span className="text-xs font-mono">
                            {new Date(job.appliedDate).toISOString().slice(0, 10)}
                          </span>
                        </td>
                        <td className="py-3">
                          <span className="text-xs font-mono">
                            {job.followUpDate ? new Date(job.followUpDate).toISOString().slice(0, 10) : '—'}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setForm({
                                company: job.company,
                                position: job.position,
                                status: job.status,
                                appliedDate: new Date(job.appliedDate).toISOString().slice(0, 16),
                                followUpDate: job.followUpDate ? new Date(job.followUpDate).toISOString().slice(0, 16) : '',
                                contactPerson: job.contactPerson || '',
                                contactEmail: job.contactEmail || '',
                                notes: job.notes || '',
                                salary: job.salary || '',
                                location: job.location || '',
                              });
                              setEditingId(job.id);
                              setOpen(true);
                            }}
                          >
                            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleDelete(job.id)}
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
              Track a job application with company, position, and status.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Company</label>
                <Input
                  required
                  value={form.company}
                  onChange={(e) => setForm({ ...form, company: e.target.value })}
                  placeholder="e.g. Grameenphone"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Position</label>
                <Input
                  required
                  value={form.position}
                  onChange={(e) => setForm({ ...form, position: e.target.value })}
                  placeholder="e.g. Software Engineer"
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
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Follow-up Date</label>
                <Input
                  type="datetime-local"
                  value={form.followUpDate}
                  onChange={(e) => setForm({ ...form, followUpDate: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Salary</label>
                <Input
                  value={form.salary}
                  onChange={(e) => setForm({ ...form, salary: e.target.value })}
                  placeholder="e.g. 60000 BDT"
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Contact Person</label>
              <Input
                value={form.contactPerson}
                onChange={(e) => setForm({ ...form, contactPerson: e.target.value })}
                placeholder="e.g. HR Manager"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Contact Email</label>
              <Input
                type="email"
                value={form.contactEmail}
                onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                placeholder="hr@example.com"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Notes</label>
              <Textarea
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Interview notes, contacts, next steps…"
                className="min-h-24"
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
