'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  CreditCard, Plus, Trash2, Edit3, RefreshCw, AlertCircle,
  Clock, CheckCircle2, DollarSign,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { useApp } from '@/components/providers/AppProvider';
import {
  listBills, createBill, updateBill, deleteBill, markBillPaid, getBillsSummary,
} from '@/lib/service-client';

const CATEGORY_LABELS = {
  utilities: 'Utilities',
  internet: 'Internet',
  mobile: 'Mobile',
  rent: 'Rent',
  insurance: 'Insurance',
  loan: 'Loan',
  subscription: 'Subscription',
  other: 'Other',
};

export function BillTrackerClient({ user }) {
  const { toast } = useApp();
  const [bills, setBills] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    name: '',
    amount: '',
    category: 'utilities',
    dueDate: '',
    provider: '',
    isRecurring: true,
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [items, sum] = await Promise.all([
        listBills(user.id),
        getBillsSummary(user.id),
      ]);
      setBills(Array.isArray(items) ? items : []);
      setSummary(sum ?? null);
    } catch {
      toast('Failed to load bills.', 'error');
    } finally {
      setLoading(false);
    }
  }, [user.id, toast]);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const [items, sum] = await Promise.all([
          listBills(user.id),
          getBillsSummary(user.id),
        ]);
        if (!active) return;
        setBills(Array.isArray(items) ? items : []);
        setSummary(sum ?? null);
      } catch {
        if (active) toast('Failed to load bills.', 'error');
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
        name: form.name,
        amount: Number(form.amount),
        category: form.category,
        dueDate: new Date(form.dueDate).toISOString(),
        provider: form.provider || undefined,
        isRecurring: form.isRecurring,
      };
      if (editingId) {
        await updateBill(user.id, editingId, payload);
        toast('Bill updated.', 'success');
      } else {
        await createBill(user.id, payload);
        toast('Bill created.', 'success');
      }
      setOpen(false);
      setEditingId(null);
      setForm({ name: '', amount: '', category: 'utilities', dueDate: '', provider: '', isRecurring: true });
      await loadData();
    } catch {
      toast('Failed to save bill.', 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this bill?')) return;
    try {
      await deleteBill(user.id, id);
      toast('Bill deleted.', 'success');
      await loadData();
    } catch {
      toast('Failed to delete bill.', 'error');
    }
  };

  const handlePay = async (id) => {
    try {
      await markBillPaid(user.id, id);
      toast('Marked as paid.', 'success');
      await loadData();
    } catch {
      toast('Failed to mark as paid.', 'error');
    }
  };

  const STATUS_BADGE = {
    paid: 'bg-emerald-50 text-emerald-700 border-emerald-100',
    unpaid: 'bg-amber-50 text-amber-700 border-amber-100',
    overdue: 'bg-destructive/10 text-destructive border-destructive/20',
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <p className="eyebrow">Finance &amp; Commerce</p>
          <h1 className="section-title mt-2">Bill &amp; Expense Tracker</h1>
          <p className="muted mt-2">
            Track bills, due dates, and monthly spending. Get alerts before payments are due.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditingId(null);
            setForm({ name: '', amount: '', category: 'utilities', dueDate: '', provider: '', isRecurring: true });
            setOpen(true);
          }}
          className="lg:w-auto"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Bill
        </Button>
      </div>

      {summary && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Total Bills" value={summary.billCount} icon={<DollarSign className="h-5 w-5" />} />
          <StatCard label="Total Amount" value={`৳${summary.total.toLocaleString()}`} icon={<CreditCard className="h-5 w-5" />} />
          <StatCard label="Paid" value={`৳${summary.paid.toLocaleString()}`} icon={<CheckCircle2 className="h-5 w-5 text-emerald-600" />} />
          <StatCard label="Pending" value={`৳${summary.pending.toLocaleString()}`} icon={<Clock className="h-5 w-5 text-amber-600" />} />
        </div>
      )}

      <div className="rounded-lg border border-border bg-card">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-medium">Your Bills</CardTitle>
            {summary && summary.overdue > 0 && (
              <Badge variant="destructive" className="h-auto">
                {summary.overdue} Overdue
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="h-64 flex items-center justify-center">
              <RefreshCw className="h-6 w-6 animate-spin" aria-hidden="true" />
            </div>
          ) : bills.length === 0 ? (
            <div className="p-8 text-center">
              <CreditCard className="h-10 w-10 mx-auto text-inkfaint mb-3" aria-hidden="true" />
              <h3 className="font-medium text-sm">No bills yet</h3>
              <p className="text-xs text-muted-foreground mt-1">
                Add your first bill to start tracking.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-[10px] uppercase tracking-wider text-muted-foreground">
                    <th className="text-left pb-3">Bill</th>
                    <th className="text-left pb-3">Category</th>
                    <th className="text-right pb-3">Amount</th>
                    <th className="text-left pb-3">Due Date</th>
                    <th className="text-left pb-3">Status</th>
                    <th className="text-right pb-3 w-24">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {bills.map((bill) => {
                    const isOverdue = !bill.isPaid && new Date(bill.dueDate) < new Date();
                    const status = bill.isPaid ? 'paid' : isOverdue ? 'overdue' : 'unpaid';
                    return (
                      <tr key={bill.id} className="border-b border-border/50 hover:bg-secondary/30 transition-colors">
                        <td className="py-3">
                          <div className="font-medium text-sm">{bill.name}</div>
                          {bill.provider && <p className="text-[10px] text-inkfaint">{bill.provider}</p>}
                        </td>
                        <td className="py-3">
                          <span className="text-[10px] font-mono text-inkfaint uppercase tracking-wider">
                            {CATEGORY_LABELS[bill.category] || bill.category}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <span className="font-mono font-medium">৳{Number(bill.amount).toLocaleString()}</span>
                        </td>
                        <td className="py-3">
                          <span className="text-xs font-mono">
                            {new Date(bill.dueDate).toISOString().slice(0, 10)}
                          </span>
                        </td>
                        <td className="py-3">
                          <Badge variant={status === 'paid' ? 'default' : status === 'overdue' ? 'destructive' : 'secondary'} className="h-auto">
                            {status.charAt(0).toUpperCase() + status.slice(1)}
                          </Badge>
                        </td>
                        <td className="py-3 text-right">
                          {!bill.isPaid && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handlePay(bill.id)}
                              className="h-7 px-2 text-[var(--signal-safe)] hover:bg-emerald-50"
                            >
                              Mark Paid
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setForm({
                                name: bill.name,
                                amount: String(bill.amount),
                                category: bill.category,
                                dueDate: new Date(bill.dueDate).toISOString().slice(0, 16),
                                provider: bill.provider || '',
                                isRecurring: bill.isRecurring,
                              });
                              setEditingId(bill.id);
                              setOpen(true);
                            }}
                          >
                            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleDelete(bill.id)}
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
            <DialogTitle>{editingId ? 'Edit Bill' : 'Add Bill'}</DialogTitle>
            <DialogDescription>
              Track a recurring or one-time bill with due date alerts.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Bill Name</label>
                <Input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Electricity Bill"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Amount (৳)</label>
                <Input
                  type="number"
                  required
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  placeholder="0"
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Category</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="field w-full h-9 py-1.5 text-sm bg-background border border-border rounded-md"
                >
                  {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                    <option key={key} value={key}>{label}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Provider</label>
                <Input
                  value={form.provider}
                  onChange={(e) => setForm({ ...form, provider: e.target.value })}
                  placeholder="e.g. BPDB"
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Due Date</label>
              <Input
                type="datetime-local"
                required
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
              />
            </div>
            <div className="flex items-center gap-2">
              <input
                id="isRecurring"
                type="checkbox"
                checked={form.isRecurring}
                onChange={(e) => setForm({ ...form, isRecurring: e.target.checked })}
                className="accent-primary"
              />
              <label htmlFor="isRecurring" className="text-sm">Recurring bill</label>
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
