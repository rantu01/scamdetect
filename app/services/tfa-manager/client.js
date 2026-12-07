'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Key, ShieldCheck, Plus, RefreshCw, Copy,
  Phone, Mail, AlertTriangle, Clock,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { useApp } from '@/components/providers/AppProvider';

const SERVICE_GUIDES = [
  {
    name: 'Gmail / Google',
    icon: 'G',
    steps: [
      'Go to myaccount.google.com',
      'Select Security > 2-Step Verification',
      'Follow the setup wizard',
      'Save backup codes',
    ],
  },
  {
    name: 'Facebook',
    icon: 'f',
    steps: [
      'Go to Settings & Privacy > Settings',
      'Select Accounts Center > Password and security',
      'Choose Two-factor authentication',
      'Select authentication app method',
    ],
  },
  {
    name: 'bKash',
    icon: 'b',
    steps: [
      'Open bKash app',
      'Go to My bKash > Settings',
      'Enable PIN and transaction alerts',
      'Use official app only',
    ],
  },
  {
    name: 'Nagad',
    icon: 'N',
    steps: [
      'Open Nagad app',
      'Go to Profile > Security',
      'Enable PIN protection',
      'Set up transaction notifications',
    ],
  },
];

export function TFAClient({ user }) {
  const { toast } = useApp();
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    serviceName: '',
    secretKey: '',
    backupCodes: '',
  });
  const [showQr, setShowQr] = useState(false);
  const [qrData, setQrData] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/services/tfa?userId=${user.id}`);
      if (!res.ok) throw new Error('Failed to load 2FA accounts.');
      const payload = await res.json();
      const accountsData = payload.data?.data ?? payload.data;
      setAccounts(Array.isArray(accountsData) ? accountsData : []);
    } catch {
      toast('Failed to load 2FA accounts.', 'error');
    } finally {
      setLoading(false);
    }
  }, [user.id]);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const res = await fetch(`/api/services/tfa?userId=${user.id}`);
        if (!res.ok) throw new Error('Failed to load 2FA accounts.');
        const payload = await res.json();
        const accountsData = payload.data?.data ?? payload.data;
        if (active) setAccounts(Array.isArray(accountsData) ? accountsData : []);
      } catch {
        if (active) toast('Failed to load 2FA accounts.', 'error');
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => { active = false; };
  }, [user.id]);

  const generateTOTPUri = (serviceName, secretKey) => {
    const encodedService = encodeURIComponent(serviceName);
    const encodedUser = encodeURIComponent(user.email || user.id);
    return `otpauth://totp/ScamShield:${encodedService}?secret=${secretKey}&issuer=ScamShield`;
  };

  const handleGenerate = () => {
    // Generate a random secret key (base32)
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    let secret = '';
    for (let i = 0; i < 32; i++) {
      secret += chars[Math.floor(Math.random() * chars.length)];
    }
    setForm({ ...form, secretKey: secret });
    setShowQr(true);
    setQrData(generateTOTPUri(form.serviceName || 'My Account', secret));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/services/tfa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          ...form,
        }),
      });
      if (!res.ok) throw new Error('Failed to save');
      toast('2FA account saved.', 'success');
      setOpen(false);
      setForm({ serviceName: '', secretKey: '', backupCodes: '' });
      setShowQr(false);
      await loadData();
    } catch {
      toast('Failed to save 2FA account.', 'error');
    }
  };

  const handleCopy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      toast('Copied to clipboard.', 'success');
    } catch {}
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <p className="eyebrow">Security &amp; Privacy</p>
          <h1 className="section-title mt-2">Two-Factor Authentication Manager</h1>
          <p className="muted mt-2">
            Generate TOTP QR codes and manage 2FA for your important accounts.
          </p>
        </div>
        <Button onClick={() => setOpen(true)} className="lg:w-auto">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Account
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Setup Panel */}
        <Card className="panel-hover h-full">
          <CardHeader>
            <CardTitle className="text-sm font-medium">Set Up 2FA for an Account</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Service Name</label>
              <Input
                required
                value={form.serviceName}
                onChange={(e) => setForm({ ...form, serviceName: e.target.value })}
                placeholder="e.g. Gmail, bKash, Facebook"
              />
            </div>

            <div className="space-y-3">
              <Button onClick={handleGenerate} className="w-full">
                <Key className="h-4 w-4" aria-hidden="true" />
                Generate Secret Key & QR Code
              </Button>
            </div>

            {showQr && qrData && (
              <div className="space-y-3 pt-4 border-t border-border">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-inkfaint">Secret Key</span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleCopy(form.secretKey)}
                  >
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-inkfaint break-all">{form.secretKey}</span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-inkfaint">QR Code (otpauth://)</span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleCopy(qrData)}
                  >
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </div>
                <div className="bg-secondary/40 rounded-lg p-3 font-mono text-[10px] break-all text-foreground">
                  {qrData}
                </div>
                <p className="text-[10px] text-inkfaint">
                  Scan this QR code with Google Authenticator, Authy, or your password manager.
                </p>
              </div>
            )}

            <Separator />

            <form onSubmit={handleSave} className="space-y-3">
              <div className="space-y-2">
                <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Backup Codes</label>
                <textarea
                  value={form.backupCodes}
                  onChange={(e) => setForm({ ...form, backupCodes: e.target.value })}
                  placeholder="Save your backup codes here…"
                  className="field w-full h-32 py-1.5 text-sm bg-background border border-border rounded-md font-mono"
                />
                <p className="text-[10px] text-inkfaint">
                  Store backup codes securely. They let you access accounts if you lose your phone.
                </p>
              </div>
              <Button type="submit" className="w-full">Save Account</Button>
            </form>
          </CardContent>
        </Card>

        {/* Accounts List */}
        <Card className="panel-hover h-full">
          <CardHeader>
            <CardTitle className="text-sm font-medium">Managed Accounts</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="h-64 flex items-center justify-center">
                <RefreshCw className="h-6 w-6 animate-spin" aria-hidden="true" />
              </div>
            ) : accounts.length === 0 ? (
              <div className="p-8 text-center">
                <Key className="h-10 w-10 mx-auto text-inkfaint mb-3" aria-hidden="true" />
                <h3 className="font-medium text-sm">No accounts yet</h3>
                <p className="text-xs text-muted-foreground mt-1">
                  Add your first 2FA account.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {accounts.map((acc) => (
                  <div key={acc.id || acc.serviceName} className="p-3 rounded-lg border border-border/50">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium text-sm">{acc.serviceName}</div>
                        <div className="text-[10px] text-inkfaint">
                          Secret: {acc.secretKey?.slice(0, 8)}...
                        </div>
                      </div>
                      <Badge variant="default" className="h-auto">
                        TOTP
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Service Guides */}
      <Card className="panel-hover">
        <CardHeader>
          <CardTitle className="text-sm font-medium">Setup Guides for Popular Services</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-xs text-muted-foreground mb-3">
            Step-by-step instructions for enabling 2FA on common services:
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            {SERVICE_GUIDES.map((guide) => (
              <Card key={guide.name} className="p-3 bg-secondary/40">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono text-xs font-bold">{guide.icon}</span>
                  <span className="text-xs font-medium">{guide.name}</span>
                </div>
                <ol className="text-[10px] text-muted-foreground list-decimal list-inside space-y-1">
                  {guide.steps.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ol>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add 2FA Account</DialogTitle>
            <DialogDescription>
              Save a service secret key and backup codes for two-factor authentication.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-2">
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Service Name</label>
              <Input
                required
                value={form.serviceName}
                onChange={(e) => setForm({ ...form, serviceName: e.target.value })}
                placeholder="e.g. Gmail, bKash, Facebook"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Secret Key</label>
              <div className="flex gap-2">
                <Input
                  required
                  value={form.secretKey}
                  onChange={(e) => setForm({ ...form, secretKey: e.target.value })}
                  placeholder="Base32 secret key"
                  className="font-mono"
                />
                <Button type="button" variant="outline" onClick={handleGenerate}>
                  Generate
                </Button>
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Backup Codes</label>
              <textarea
                value={form.backupCodes}
                onChange={(e) => setForm({ ...form, backupCodes: e.target.value })}
                placeholder="Save your backup codes here…"
                className="field w-full h-24 py-1.5 text-sm bg-background border border-border rounded-md font-mono"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Save Account</Button>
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
