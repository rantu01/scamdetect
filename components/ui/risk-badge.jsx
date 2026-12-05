import { AlertTriangle, Info, OctagonAlert, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const TONE_MAP = {
  low: {
    label: 'Low risk',
    Icon: ShieldCheck,
    classes: 'border-[var(--signal-safe-border)] bg-[var(--signal-safe-bg)] text-[var(--signal-safe)]',
  },
  safe: {
    label: 'Safe',
    Icon: ShieldCheck,
    classes: 'border-[var(--signal-safe-border)] bg-[var(--signal-safe-bg)] text-[var(--signal-safe)]',
  },
  medium: {
    label: 'Caution',
    Icon: AlertTriangle,
    classes: 'border-[var(--signal-caution-border)] bg-[var(--signal-caution-bg)] text-[var(--signal-caution)]',
  },
  mid: {
    label: 'Caution',
    Icon: AlertTriangle,
    classes: 'border-[var(--signal-caution-border)] bg-[var(--signal-caution-bg)] text-[var(--signal-caution)]',
  },
  high: {
    label: 'High danger',
    Icon: OctagonAlert,
    classes: 'border-[var(--signal-danger-border)] bg-[var(--signal-danger-bg)] text-[var(--signal-danger)]',
  },
  critical: {
    label: 'Critical danger',
    Icon: OctagonAlert,
    classes: 'border-[var(--signal-danger-border)] bg-[var(--signal-danger-bg)] text-[var(--signal-danger)]',
  },
  neutral: {
    label: 'Info',
    Icon: Info,
    classes: 'border-border bg-secondary text-secondary-foreground',
  },
};

export function riskTone(level) {
  const key = String(level || 'neutral').toLowerCase();
  return TONE_MAP[key] || TONE_MAP.neutral;
}

export function RiskBadge({ level = 'neutral', label, className }) {
  const cfg = riskTone(level);
  const Icon = cfg.Icon;
  const text = label || String(level || 'info');

  return (
    <Badge
      variant="outline"
      className={cn(
        'h-auto min-h-6 gap-1.5 rounded-md px-2.5 py-0.5 font-mono text-[11px] font-medium uppercase tracking-wider leading-relaxed',
        cfg.classes,
        className,
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{text}</span>
    </Badge>
  );
}
