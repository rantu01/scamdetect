'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  Signature, Plus, RefreshCw, Trash2, Download, Image as ImageIcon,
  ShieldCheck, Clock,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { useApp } from '@/components/providers/AppProvider';
import {
  listSignatures, createSignature, deleteSignature, verifySignature, getSignatureSummary,
} from '@/lib/service-client';

export function SignatureClient({ user }) {
  const { toast } = useApp();
  const [signatures, setSignatures] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    documentName: '',
    documentUrl: '',
    signatureType: 'typed',
    signatureData: '',
    signedByName: '',
  });
  const [canvasSig, setCanvasSig] = useState('');
  const canvasRef = useRef(null);
  const [drawing, setDrawing] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [items, sum] = await Promise.all([
        listSignatures(user.id),
        getSignatureSummary(user.id),
      ]);
      setSignatures(Array.isArray(items) ? items : []);
      setSummary(sum ?? null);
    } catch {
      toast('Failed to load signatures.', 'error');
    } finally {
      setLoading(false);
    }
  }, [user.id, toast]);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const [items, sum] = await Promise.all([
          listSignatures(user.id),
          getSignatureSummary(user.id),
        ]);
        if (!active) return;
        setSignatures(Array.isArray(items) ? items : []);
        setSummary(sum ?? null);
      } catch {
        if (active) toast('Failed to load signatures.', 'error');
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => { active = false; };
  }, [user.id, toast]);

  useEffect(() => {
    if (form.signatureType === 'drawn' && canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
    }
  }, [form.signatureType]);

  const startDrawing = (e) => {
    setDrawing(true);
    const rect = canvasRef.current.getBoundingClientRect();
    const ctx = canvasRef.current.getContext('2d');
    ctx.beginPath();
    ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
  };

  const draw = (e) => {
    if (!drawing) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const ctx = canvasRef.current.getContext('2d');
    ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setDrawing(false);
    setCanvasSig(canvasRef.current.toDataURL());
  };

  const clearCanvas = () => {
    const ctx = canvasRef.current.getContext('2d');
    ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    setCanvasSig('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        toast('Use delete and re-add to modify.', 'warning');
      } else {
        const signatureData = form.signatureType === 'drawn'
          ? canvasSig
          : (form.signatureData || form.signedByName);
        if (!form.documentName.trim() || !form.documentUrl.trim()) {
          toast('Document name and URL are required.', 'error');
          return;
        }
        if (!signatureData) {
          toast('Please provide signature data.', 'error');
          return;
        }
        await createSignature(user.id, {
          documentName: form.documentName,
          documentUrl: form.documentUrl,
          signatureType: form.signatureType,
          signatureData,
          signedByName: form.signedByName || signatureData,
        });
        toast('Document signed.', 'success');
      }
      setOpen(false);
      setEditingId(null);
      setForm({ documentName: '', documentUrl: '', signatureType: 'typed', signatureData: '', signedByName: '' });
      setCanvasSig('');
      await loadData();
    } catch {
      toast('Failed to save signature.', 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this signature record?')) return;
    try {
      await deleteSignature(user.id, id);
      toast('Signature deleted.', 'success');
      await loadData();
    } catch {
      toast('Failed to delete signature.', 'error');
    }
  };

  const handleVerify = async (id) => {
    try {
      const result = await verifySignature(id);
      toast(`Verified: ${result.documentName}`, 'success');
    } catch {
      toast('Verification failed.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <p className="eyebrow">Legal</p>
          <h1 className="section-title mt-2">Digital Signature</h1>
          <p className="muted mt-2">
            Sign documents digitally with timestamps and audit trail.
          </p>
        </div>
        <Button onClick={() => setOpen(true)} className="lg:w-auto">
          <Plus className="h-4 w-4" aria-hidden="true" />
          New Signature
        </Button>
      </div>

      {summary && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Signed Documents" value={summary.total} icon={<Signature className="h-5 w-5" />} />
          <StatCard label="Total" value={summary.total} icon={<Clock className="h-5 w-5" />} />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Signer Panel */}
        <Card className="panel-hover h-full">
          <CardHeader>
            <CardTitle className="text-sm font-medium">Create Digital Signature</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Document Name</label>
              <Input
                required
                value={form.documentName}
                onChange={(e) => setForm({ ...form, documentName: e.target.value })}
                placeholder="e.g. Rental Agreement"
              />
            </div>
            <div className="space-y-3">
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Document URL</label>
              <Input
                type="url"
                value={form.documentUrl}
                onChange={(e) => setForm({ ...form, documentUrl: e.target.value })}
                placeholder="https://example.com/document.pdf"
              />
            </div>
            <div className="space-y-3">
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Signature Type</label>
              <select
                value={form.signatureType}
                onChange={(e) => setForm({ ...form, signatureType: e.target.value })}
                className="field w-full h-9 py-1.5 text-sm bg-background border border-border rounded-md"
              >
                <option value="typed">Typed</option>
                <option value="drawn">Drawn</option>
                <option value="uploaded">Uploaded Image</option>
              </select>
            </div>
            {form.signatureType === 'typed' && (
              <div className="space-y-3">
                <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Your Name</label>
                <Input
                  required
                  value={form.signedByName}
                  onChange={(e) => setForm({ ...form, signedByName: e.target.value })}
                  placeholder="e.g. John Doe"
                />
              </div>
            )}
            {form.signatureType === 'drawn' && (
              <div className="space-y-3">
                <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Draw Signature</label>
                <div className="border border-border rounded-lg p-1 bg-background">
                  <canvas
                    ref={canvasRef}
                    width={400}
                    height={150}
                    onMouseDown={startDrawing}
                    onMouseMove={draw}
                    onMouseUp={stopDrawing}
                    onMouseLeave={stopDrawing}
                    className="cursor-crosshair w-full h-full"
                  />
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={clearCanvas}>
                    Clear
                  </Button>
                  {canvasSig && (
                    <Button variant="outline" size="sm" onClick={() => setForm({ ...form, signatureData: canvasSig, signedByName: form.signedByName || 'Signed' })}>
                      Use This Signature
                    </Button>
                  )}
                </div>
              </div>
            )}
            <Button onClick={handleSubmit} className="w-full">
              Sign Document
            </Button>
          </CardContent>
        </Card>

        {/* Signatures List */}
        <Card className="panel-hover h-full">
          <CardHeader>
            <CardTitle className="text-sm font-medium">Your Signatures</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="h-64 flex items-center justify-center">
                <RefreshCw className="h-6 w-6 animate-spin" aria-hidden="true" />
              </div>
            ) : signatures.length === 0 ? (
              <div className="p-8 text-center">
                <Signature className="h-10 w-10 mx-auto text-inkfaint mb-3" aria-hidden="true" />
                <h3 className="font-medium text-sm">No signatures yet</h3>
                <p className="text-xs text-muted-foreground mt-1">
                  Sign your first document.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {signatures.map((sig) => (
                  <div key={sig.id} className="p-3 rounded-lg border border-border/50 flex items-center justify-between">
                    <div>
                      <div className="font-medium text-sm">{sig.documentName}</div>
                      <div className="text-[10px] text-inkfaint">
                        {sig.signedByName} · {sig.signatureType}
                      </div>
                      <div className="text-[10px] text-muted-foreground font-mono mt-1">
                        {new Date(sig.signedAt).toISOString().slice(0, 16)}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleVerify(sig.id)}
                        className="h-7 px-2"
                      >
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleDelete(sig.id)}
                        className="h-7 px-2"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Sign Document</DialogTitle>
            <DialogDescription>
              Add your digital signature to a document with timestamp.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Document Name</label>
              <Input
                required
                value={form.documentName}
                onChange={(e) => setForm({ ...form, documentName: e.target.value })}
                placeholder="e.g. Rental Agreement"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Document URL</label>
              <Input
                type="url"
                value={form.documentUrl}
                onChange={(e) => setForm({ ...form, documentUrl: e.target.value })}
                placeholder="https://example.com/document.pdf"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Signature Type</label>
              <select
                value={form.signatureType}
                onChange={(e) => setForm({ ...form, signatureType: e.target.value })}
                className="field w-full h-9 py-1.5 text-sm bg-background border border-border rounded-md"
              >
                <option value="typed">Typed</option>
                <option value="drawn">Drawn</option>
                <option value="uploaded">Uploaded Image</option>
              </select>
            </div>
            {form.signatureType === 'typed' && (
              <div className="space-y-2">
                <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Signed By Name</label>
                <Input
                  required
                  value={form.signedByName}
                  onChange={(e) => setForm({ ...form, signedByName: e.target.value })}
                  placeholder="e.g. John Doe"
                />
              </div>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Sign Document</Button>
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
