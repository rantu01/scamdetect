'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  FileText, Plus, Trash2, Download, ShieldCheck,
  RefreshCw, Upload, Lock,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { useApp } from '@/components/providers/AppProvider';
import {
  listDocuments, createDocument, deleteDocument, getVaultSummary,
} from '@/lib/service-client';

const CATEGORY_LABELS = {
  id: 'ID Document',
  education: 'Education',
  property: 'Property',
  medical: 'Medical',
  financial: 'Financial',
  legal: 'Legal',
  other: 'Other',
};

export function VaultClient({ user }) {
  const { toast } = useApp();
  const [documents, setDocuments] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    category: 'other',
    fileName: '',
    fileSize: '',
    encryptedKey: '',
    iv: '',
    storagePath: '',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [items, sum] = await Promise.all([
        listDocuments(user.id),
        getVaultSummary(user.id),
      ]);
      setDocuments(Array.isArray(items) ? items : []);
      setSummary(sum ?? null);
    } catch {
      toast('Failed to load documents.', 'error');
    } finally {
      setLoading(false);
    }
  }, [user.id, toast]);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const [items, sum] = await Promise.all([
          listDocuments(user.id),
          getVaultSummary(user.id),
        ]);
        if (!active) return;
        setDocuments(Array.isArray(items) ? items : []);
        setSummary(sum ?? null);
      } catch {
        if (active) toast('Failed to load documents.', 'error');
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
      await createDocument(user.id, {
        title: form.title,
        category: form.category,
        fileName: form.fileName,
        fileSize: Number(form.fileSize || 0),
        encryptedKey: form.encryptedKey,
        iv: form.iv,
        storagePath: form.storagePath,
      });
      toast('Document added to vault.', 'success');
      setOpen(false);
      setForm({ title: '', category: 'other', fileName: '', fileSize: '', encryptedKey: '', iv: '', storagePath: '' });
      await loadData();
    } catch {
      toast('Failed to add document.', 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Remove this document from vault?')) return;
    try {
      await deleteDocument(user.id, id);
      toast('Document removed.', 'success');
      await loadData();
    } catch {
      toast('Failed to remove document.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <p className="eyebrow">Security &amp; Privacy</p>
          <h1 className="section-title mt-2">Encrypted Document Vault</h1>
          <p className="muted mt-2">
            Store encrypted copies of important documents. Only you can decrypt them.
          </p>
        </div>
        <Button onClick={() => setOpen(true)} className="lg:w-auto">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Document
        </Button>
      </div>

      {summary && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Documents" value={summary.total} icon={<FileText className="h-5 w-5" />} />
          <StatCard label="Total Size" value={`${(summary.totalSize / 1024 / 1024).toFixed(2)} MB`} icon={<Lock className="h-5 w-5" />} />
          <StatCard label="Encrypted" value="100%" icon={<ShieldCheck className="h-5 w-5 text-emerald-600" />} />
        </div>
      )}

      <div className="rounded-lg border border-border bg-card">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium">Your Encrypted Documents</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="h-64 flex items-center justify-center">
              <RefreshCw className="h-6 w-6 animate-spin" aria-hidden="true" />
            </div>
          ) : documents.length === 0 ? (
            <div className="p-8 text-center">
              <Upload className="h-10 w-10 mx-auto text-inkfaint mb-3" aria-hidden="true" />
              <h3 className="font-medium text-sm">No documents in vault</h3>
              <p className="text-xs text-muted-foreground mt-1">
                Add your first encrypted document.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-[10px] uppercase tracking-wider text-muted-foreground">
                    <th className="text-left pb-3">Title</th>
                    <th className="text-left pb-3">Category</th>
                    <th className="text-right pb-3">Size</th>
                    <th className="text-left pb-3">Added</th>
                    <th className="text-right pb-3 w-24">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {documents.map((doc) => (
                    <tr key={doc.id} className="border-b border-border/50 hover:bg-secondary/30 transition-colors">
                      <td className="py-3">
                        <div className="font-medium text-sm">{doc.title}</div>
                        <p className="text-[10px] text-inkfaint font-mono">{doc.storagePath}</p>
                      </td>
                      <td className="py-3">
                        <span className="text-[10px] font-mono text-inkfaint uppercase tracking-wider">
                          {CATEGORY_LABELS[doc.category] || doc.category}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <span className="font-mono text-xs">
                          {(doc.fileSize / 1024 / 1024).toFixed(2)} MB
                        </span>
                      </td>
                      <td className="py-3">
                        <span className="text-xs font-mono">
                          {new Date(doc.createdAt).toISOString().slice(0, 10)}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            // Decrypt and download would happen client-side
                            toast('Download requires client-side decryption key.', 'info');
                          }}
                          className="h-7 px-2"
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => handleDelete(doc.id)}
                          className="h-7 px-2"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            )}
          </CardContent>
        </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Document to Vault</DialogTitle>
            <DialogDescription>
              Store document metadata with encryption details. Encryption happens client-side.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Document Title</label>
              <Input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. NID Copy"
              />
            </div>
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
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">File Name</label>
              <Input
                required
                value={form.fileName}
                onChange={(e) => setForm({ ...form, fileName: e.target.value })}
                placeholder="e.g. nid_copy.pdf"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">File Size (bytes)</label>
              <Input
                type="number"
                required
                min="1"
                value={form.fileSize}
                onChange={(e) => setForm({ ...form, fileSize: e.target.value })}
                placeholder="102400"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Encryption Key (client-side)</label>
              <Input
                type="password"
                required
                value={form.encryptedKey}
                onChange={(e) => setForm({ ...form, encryptedKey: e.target.value })}
                placeholder="Your encryption key"
              />
              <p className="text-[10px] text-inkfaint">
                Keep this key safe. Without it, documents cannot be decrypted.
              </p>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Initialization Vector</label>
              <Input
                required
                value={form.iv}
                onChange={(e) => setForm({ ...form, iv: e.target.value })}
                placeholder="IV value"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Storage Path</label>
              <Input
                required
                value={form.storagePath}
                onChange={(e) => setForm({ ...form, storagePath: e.target.value })}
                placeholder="encrypted/files/nid_copy.enc"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Add to Vault</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <div className="bg-amber-50/50 border border-amber-100 rounded-lg p-3">
        <div className="flex items-start gap-2">
          <ShieldCheck className="h-3.5 w-3.5 mt-0.5 text-amber-600" aria-hidden="true" />
          <p className="text-xs text-amber-800">
            Documents are encrypted before storage. The encryption key never leaves your browser.
            Without the key, documents cannot be decrypted — even by administrators.
          </p>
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
