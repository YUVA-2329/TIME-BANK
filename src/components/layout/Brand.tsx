import { Clock } from 'lucide-react';
import { Link } from 'react-router-dom';

export function Brand({ to = '/overview', compact = false }: { to?: string; compact?: boolean }) {
  return (
    <Link to={to} className="inline-flex items-center gap-2.5 focus:outline-none">
      <span className="flex size-8 items-center justify-center rounded-lg bg-accent-600 text-white shadow-card">
        <Clock className="size-4.5" aria-hidden />
      </span>
      <span className="leading-none">
        <span className="block text-[15px] font-semibold tracking-tight text-ink">TIME BANK</span>
        {!compact && <span className="mt-0.5 block text-[11px] font-medium text-ink-muted">Every Hour Has Value</span>}
      </span>
    </Link>
  );
}
