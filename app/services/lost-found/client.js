'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  AlertCircle, Plus, Trash2, Edit3, RefreshCw, Mail,
  Phone, CheckCircle2, Search, MapPin,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { useApp } from '@/components/providers/AppProvider';
import {
  listItems, listAllItems, createItem, updateItem, deleteItem, markResolved,
  getLostFoundSummary,
} from '@/lib/service-client';

const TYPE_LABELS = {
  lost: { label: 'Lost', color: 'bg-destructive/10 text-destructive border-destructive/20' },
  found: { label: 'Found', color: 'bg-emerald-50 text-emerald-700 border-emerald-100' },
};

export function LostFoundClient({ user }) {
  const { toast } = useApp();
  const [items, setItems] = useState([]);
  const [allItems, setAllItems] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('mine'); // 'mine' | 'all'
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    type: 'lost',
    category: 'other',
    title: '',
    description: '',
    location: '',
    date: '',
    contact: '',
    imageUrl: '',
    isResolved: false,
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [mine, all, sum] = await Promise.all([
        listItems(user.id),
        listAllItems(),
        getLostFoundSummary(user.id),
      ]);
      setItems(Array.isArray(mine) ? mine : []);
      setAllItems(Array.isArray(all) ? all : []);
      setSummary(sum ?? null);
    } catch {
      toast('Failed to load items.', 'error');
    } finally {
      setLoading(false);
    }
  }, [user.id, toast]);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const [mine, all, sum] = await Promise.all([
          listItems(user.id),
          listAllItems(),
          getLostFoundSummary(user.id),
        ]);
        if (!active) return;
        setItems(Array.isArray(mine) ? mine : []);
        setAllItems(Array.isArray(all) ? all : []);
        setSummary(sum ?? null);
      } catch {
        if (active) toast('Failed to load items.', 'error');
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => { active = false; };
  }, [user.id, toast]);

  const displayItems = view === 'all' ? allItems : items;

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        type: form.type,
        category: form.category,
        title: form.title,
        description: form.description,
        location: form.location,
        date: new Date(form.date).toISOString(),
        contact: form.contact,
        imageUrl: form.imageUrl || undefined,
        isResolved: editingId ? form.isResolved : false,
      };
      if (editingId) {
        await updateItem(user.id, editingId, payload);
        toast('Item updated.', 'success');
      } else {
        await createItem(user.id, payload);
        toast('Item posted.', 'success');
      }
      setOpen(false);
      setEditingId(null);
      setForm({
        type: 'lost', category: 'other', title: '', description: '',
        location: '', date: '', contact: '', imageUrl: '', isResolved: false,
      });
      await loadData();
    } catch {
      toast('Failed to save item.', 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this listing?')) return;
    try {
      await deleteItem(user.id, id);
      toast('Listing deleted.', 'success');
      await loadData();
    } catch {
      toast('Failed to delete listing.', 'error');
    }
  };

  const handleResolve = async (id) => {
    try {
      await markResolved(user.id, id);
      toast('Marked as resolved.', 'success');
      await loadData();
    } catch {
      toast('Failed to resolve item.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <p className="eyebrow">Community &amp; Daily Life</p>
          <h1 className="section-title mt-2">Lost &amp; Found Board</h1>
          <p className="muted mt-2">
            Post lost or found items and help reunite belongings with owners.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditingId(null);
            setForm({
              type: 'lost', category: 'other', title: '', description: '',
              location: '', date: '', contact: '', imageUrl: '', isResolved: false,
            });
            setOpen(true);
          }}
          className="lg:w-auto"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Post Item
        </Button>
      </div>

      {summary && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Your Posts" value={summary.total} icon={<AlertCircle className="h-5 w-5" />} />
          <StatCard label="Resolved" value={summary.resolved} icon={<CheckCircle2 className="h-5 w-5 text-emerald-600" />} />
          <StatCard label="Pending" value={summary.pending} icon={<AlertCircle className="h-5 w-5 text-amber-600" />} />
          <StatCard label="Community Listings" value={allItems.length} icon={<MapPin className="h-5 w-5" />} />
        </div>
      )}

      <div className="flex gap-2 mb-4">
        <Button
          variant={view === 'mine' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setView('mine')}
        >
          My Posts
        </Button>
        <Button
          variant={view === 'all' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setView('all')}
        >
          Community Board
        </Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {loading ? (
          <div className="lg:col-span-3 h-64 flex items-center justify-center">
            <RefreshCw className="h-6 w-6 animate-spin" aria-hidden="true" />
          </div>
        ) : displayItems.length === 0 ? (
          <div className="lg:col-span-3 p-8 text-center">
            <p className="text-xs text-muted-foreground">
              {view === 'all' ? 'No community listings yet.' : 'You have not posted any items.'}
            </p>
          </div>
        ) : (
          displayItems.map((item) => {
            const isOwner = item.userId === user.id;
            const type = TYPE_LABELS[item.type] || TYPE_LABELS.lost;
            return (
              <Card key={item.id} className="panel-hover h-full">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant={item.type === 'lost' ? 'destructive' : 'default'} className="h-auto text-[10px]">
                      {type.label}
                    </Badge>
                    {item.isResolved && (
                      <Badge variant="outline" className="h-auto text-[10px]">Resolved</Badge>
                    )}
                  </div>
                  <CardTitle className="text-sm font-semibold">{item.title}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <p className="text-[10px] font-mono text-inkfaint uppercase tracking-wider">
                    {item.category}
                  </p>
                  <p className="text-xs text-muted-foreground">{item.location}</p>
                  <p className="text-xs text-foreground line-clamp-2">{item.description}</p>
                  <p className="text-[10px] text-muted-foreground font-mono">
                    {new Date(item.date).toISOString().slice(0, 10)}
                  </p>
                </CardContent>
                <CardContent className="space-y-2 pt-2 border-t border-border/50">
                  {isOwner && !item.isResolved && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleResolve(item.id)}
                      className="w-full text-emerald-600"
                    >
                      Mark as Resolved
                    </Button>
                  )}
                  {!isOwner && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        window.location.href = `mailto:${item.contact}?subject=Regarding: ${item.title}`;
                      }}
                      className="w-full"
                    >
                      <Mail className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                      Contact Owner
                    </Button>
                  )}
                  {isOwner && (
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setForm({
                            type: item.type,
                            category: item.category,
                            title: item.title,
                            description: item.description,
                            location: item.location,
                            date: new Date(item.date).toISOString().slice(0, 16),
                            contact: item.contact,
                            imageUrl: item.imageUrl || '',
                            isResolved: item.isResolved,
                          });
                          setEditingId(item.id);
                          setOpen(true);
                        }}
                      >
                        <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleDelete(item.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          }))}
        </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingId ? 'Edit Item' : 'Post Item'}</DialogTitle>
            <DialogDescription>
              Post a lost or found item for the community to see.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Type</label>
                <select
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value })}
                  className="field w-full h-9 py-1.5 text-sm bg-background border border-border rounded-md"
                >
                  <option value="lost">Lost Item</option>
                  <option value="found">Found Item</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Category</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="field w-full h-9 py-1.5 text-sm bg-background border border-border rounded-md"
                >
                  <option value="other">Other</option>
                  <option value="phone">Phone</option>
                  <option value="wallet">Wallet</option>
                  <option value="documents">Documents</option>
                  <option value="keys">Keys</option>
                  <option value="bag">Bag</option>
                  <option value="electronics">Electronics</option>
                </select>
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Title</label>
              <Input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Lost Samsung phone"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Description</label>
              <Textarea
                required
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Describe the item, where it was lost/found, distinguishing features…"
                className="min-h-24"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Location</label>
                <Input
                  required
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  placeholder="e.g. Dhaka University area"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Date</label>
                <Input
                  type="datetime-local"
                  required
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Contact Info</label>
              <Input
                required
                value={form.contact}
                onChange={(e) => setForm({ ...form, contact: e.target.value })}
                placeholder="e.g. +880 1XXX XXXXXX"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">{editingId ? 'Update' : 'Post'}</Button>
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
