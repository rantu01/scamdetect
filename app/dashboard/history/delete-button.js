'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useApp } from '@/components/providers/AppProvider';

export function DeleteAnalysisButton({ id }) {
  const router = useRouter();
  const { toast } = useApp();
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    if (!window.confirm('Delete this analysis? This cannot be undone.')) return;
    setDeleting(true);
    try {
      const response = await fetch(`/api/analyze/${encodeURIComponent(id)}`, { method: 'DELETE' });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        toast(payload?.error?.message || 'Unable to delete this analysis.', 'error');
        return;
      }
      toast('Analysis deleted.', 'success');
      router.refresh();
    } catch {
      toast('Unable to delete this analysis.', 'error');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Button
      variant="ghost"
      size="icon-sm"
      onClick={handleDelete}
      disabled={deleting}
      aria-label="Delete this analysis"
      title={deleting ? 'Deleting…' : 'Delete this analysis'}
      className="shrink-0 text-muted-foreground hover:text-destructive"
    >
      <Trash2 className={`h-4 w-4 ${deleting ? 'animate-spin' : ''}`} />
    </Button>
  );
}
