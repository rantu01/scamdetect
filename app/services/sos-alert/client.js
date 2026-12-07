'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  LifeBuoy, Phone, UserPlus, MapPin, RefreshCw, Plus,
  Trash2, Edit3, AlertCircle, Clock, Send,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { useApp } from '@/components/providers/AppProvider';
import {
  listContacts, createContact, deleteContact, logSOS, getSOSLogs,
  EMERGENCY_SERVICES,
} from '@/lib/service-client';

export function SOSClient({ user }) {
  const { toast } = useApp();
  const [contacts, setContacts] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', relationship: '', isPrimary: false });
  const [sosMessage, setSosMessage] = useState('Emergency SOS alert from ScamShield');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [items, logItems] = await Promise.all([
        listContacts(user.id),
        getSOSLogs(user.id),
      ]);
      setContacts(Array.isArray(items) ? items : []);
      setLogs(Array.isArray(logItems) ? logItems : []);
    } catch {
      toast('Failed to load contacts.', 'error');
    } finally {
      setLoading(false);
    }
  }, [user.id, toast]);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const [items, logItems] = await Promise.all([
          listContacts(user.id),
          getSOSLogs(user.id),
        ]);
        if (!active) return;
        setContacts(Array.isArray(items) ? items : []);
        setLogs(Array.isArray(logItems) ? logItems : []);
      } catch {
        if (active) toast('Failed to load contacts.', 'error');
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => { active = false; };
  }, [user.id, toast]);

  const handleAddContact = async (e) => {
    e.preventDefault();
    try {
      await createContact(user.id, form);
      setForm({ name: '', phone: '', relationship: '', isPrimary: false });
      setOpen(false);
      toast('Emergency contact added.', 'success');
      await loadData();
    } catch {
      toast('Failed to add contact.', 'error');
    }
  };

  const handleDeleteContact = async (id) => {
    if (!window.confirm('Remove this emergency contact?')) return;
    try {
      await deleteContact(user.id, id);
      toast('Contact removed.', 'success');
      await loadData();
    } catch {
      toast('Failed to remove contact.', 'error');
    }
  };

  const handleTriggerSOS = async () => {
    if (contacts.length === 0) {
      toast('Add at least one emergency contact first.', 'warning');
      return;
    }
    if (!navigator.geolocation) {
      toast('Geolocation not available.', 'error');
      return;
    }
    try {
      const position = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 10000 });
      });
      const { latitude, longitude } = position.coords;
      await logSOS(user.id, {
        location: `https://maps.google.com/?q=${latitude},${longitude}`,
        latitude,
        longitude,
        message: sosMessage,
        sentTo: contacts.map((c) => c.phone),
      });
      toast('SOS alert logged with location.', 'success');
      await loadData();
    } catch {
      toast('Could not get location. SOS logged without location.', 'warning');
      try {
        await logSOS(user.id, { location: null, message: sosMessage, sentTo: contacts.map((c) => c.phone) });
        await loadData();
      } catch {
        toast('Failed to log SOS.', 'error');
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <p className="eyebrow">Health &amp; Safety</p>
          <h1 className="section-title mt-2">Emergency SOS Alert</h1>
          <p className="muted mt-2">
            Set up emergency contacts and send SOS alerts with your location.
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* SOS Button Panel */}
        <Card className="panel-hover h-full">
          <CardHeader>
            <div className="flex items-center gap-2">
              <LifeBuoy className="h-6 w-6 text-destructive" aria-hidden="true" />
              <CardTitle>Emergency SOS</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button
              onClick={handleTriggerSOS}
              className="w-full h-16 bg-destructive text-white rounded-xl font-bold hover:bg-destructive/90 transition-colors"
              disabled={contacts.length === 0}
            >
              <AlertCircle className="h-5 w-5 mr-2" aria-hidden="true" />
              {contacts.length === 0 ? 'Add a contact first' : 'TRIGGER SOS ALERT'}
            </Button>
            <p className="text-xs text-muted-foreground">
              {contacts.length === 0
                ? 'Add emergency contacts before using SOS.'
                : `SOS will be sent to ${contacts.length} contact(s) with your location.`}
            </p>

            <Separator />

            <div className="space-y-2">
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">SOS Message</label>
              <Input
                value={sosMessage}
                onChange={(e) => setSosMessage(e.target.value)}
                placeholder="Emergency SOS alert from ScamShield"
              />
            </div>
            <p className="text-[10px] text-inkfaint">
              Your location (latitude/longitude) and message will be logged with the alert.
            </p>
          </CardContent>
        </Card>

        {/* Emergency Services Directory */}
        <Card className="panel-hover h-full">
          <CardHeader>
            <div className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-[var(--signal-safe)]" aria-hidden="true" />
              <CardTitle>Emergency Services (Bangladesh)</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {EMERGENCY_SERVICES.map((svc) => (
              <div key={svc.name} className="flex items-center justify-between p-2 bg-secondary/30 rounded-lg">
                <div>
                  <span className="font-medium text-sm">{svc.name}</span>
                  <p className="text-[10px] text-inkfaint">{svc.description}</p>
                </div>
                <span className="font-mono font-semibold">{svc.phone}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Contacts Panel */}
      <div className="lg:col-span-2">
        <Card className="panel-hover h-full">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium">Emergency Contacts</CardTitle>
              <Button onClick={() => setOpen(true)} size="sm">
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add Contact
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="h-48 flex items-center justify-center">
                <RefreshCw className="h-6 w-6 animate-spin" aria-hidden="true" />
              </div>
            ) : contacts.length === 0 ? (
              <div className="p-8 text-center">
                <UserPlus className="h-10 w-10 mx-auto text-inkfaint mb-3" aria-hidden="true" />
                <h3 className="font-medium text-sm">No emergency contacts</h3>
                <p className="text-xs text-muted-foreground mt-1">
                  Add contacts who will be notified in an emergency.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {contacts.map((contact) => (
                  <div key={contact.id} className="flex items-center justify-between p-3 rounded-lg border border-border/50">
                    <div className="flex items-center gap-3">
                      <Phone className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                      <div>
                        <div className="font-medium text-sm">{contact.name}</div>
                        <div className="text-[10px] text-inkfaint">
                          {contact.relationship || 'Contact'} · {contact.phone}
                        </div>
                        {contact.isPrimary && (
                          <span className="mt-0.5 text-[10px] bg-emerald-50 text-emerald-700 border-emerald-100 border rounded px-1.5 py-0.5">
                            Primary
                          </span>
                        )}
                      </div>
                    </div>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleDeleteContact(contact.id)}
                      className="h-7 px-2"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* SOS Logs */}
      <div className="lg:col-span-2">
        <Card className="panel-hover h-full">
          <CardHeader>
            <CardTitle className="text-sm font-medium">SOS Alert History</CardTitle>
          </CardHeader>
          <CardContent>
            {logs.length === 0 ? (
              <div className="p-8 text-center">
                <Clock className="h-10 w-10 mx-auto text-inkfaint mb-3" aria-hidden="true" />
                <p className="text-xs text-muted-foreground">No SOS alerts logged yet.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {logs.slice(0, 10).map((log) => (
                  <div key={log.id} className="p-3 rounded-lg border border-border/50 bg-secondary/30">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium text-sm text-destructive">SOS Alert</span>
                      <span className="text-[10px] font-mono text-inkfaint">
                        {new Date(log.createdAt).toISOString().slice(0, 16)}
                      </span>
                    </div>
                    {log.location && (
                      <p className="text-xs text-muted-foreground truncate max-w-xs">
                        {log.location}
                      </p>
                    )}
                    <p className="text-[10px] text-inkfaint font-mono">
                      {log.message} · Sent to {log.sentTo?.length || 0} contact(s)
                    </p>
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
            <DialogTitle>Add Emergency Contact</DialogTitle>
            <DialogDescription>
              Add a trusted contact who will be notified in an emergency.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddContact} className="space-y-4">
            <div className="space-y-2">
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Name</label>
              <Input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Father"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Phone</label>
              <Input
                required
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+880 1XXX XXXXXX"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Relationship</label>
              <Input
                value={form.relationship}
                onChange={(e) => setForm({ ...form, relationship: e.target.value })}
                placeholder="e.g. Father"
              />
            </div>
            <div className="flex items-center gap-2">
              <input
                id="isPrimary"
                type="checkbox"
                checked={form.isPrimary}
                onChange={(e) => setForm({ ...form, isPrimary: e.target.checked })}
                className="accent-primary"
              />
              <label htmlFor="isPrimary" className="text-sm">Primary contact</label>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Add Contact</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
