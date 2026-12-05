'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export function DeleteAnalysisButton({ id }) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  async function handleDelete() {
    if (!window.confirm('Delete this analysis? This cannot be undone.')) return;
    setDeleting(true);
    setError('');
    try {
      const response = await fetch(`/api/analyze/${encodeURIComponent(id)}`, { method: 'DELETE' });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        setError(payload?.error?.message || 'Unable to delete this analysis.');
        return;
      }
      router.refresh();
    } catch {
      setError('Unable to delete this analysis.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Button
      variant="quiet"
      onClick={handleDelete}
      disabled={deleting}
      aria-label="Delete this analysis"
      title={deleting ? 'Deleting…' : 'Delete this analysis'}
      className="text-xs shrink-0"
    >
      {deleting ? <Trash2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
    </Button>
  );
}
