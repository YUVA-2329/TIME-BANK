import type { ExchangeStatus, ListingStatus } from '@/types/domain';
import { Badge } from './Badge';
import type { Tone } from './Badge';

const EXCHANGE_META: Record<ExchangeStatus, { label: string; tone: Tone }> = {
  REQUESTED: { label: 'Requested', tone: 'blue' },
  ACCEPTED: { label: 'Accepted', tone: 'blue' },
  SCHEDULED: { label: 'Scheduled', tone: 'blue' },
  IN_PROGRESS: { label: 'In Progress', tone: 'amber' },
  AWAITING_CONFIRMATION: { label: 'Awaiting Confirmation', tone: 'amber' },
  COMPLETED: { label: 'Completed', tone: 'green' },
  REJECTED: { label: 'Declined', tone: 'neutral' },
  CANCELLED: { label: 'Cancelled', tone: 'neutral' },
  DISPUTED: { label: 'Disputed', tone: 'red' },
};

export function ExchangeStatusBadge({ status }: { status: ExchangeStatus }) {
  const meta = EXCHANGE_META[status];
  return (
    <Badge tone={meta.tone} dot>
      {meta.label}
    </Badge>
  );
}

export function ListingStatusBadge({ status }: { status: ListingStatus }) {
  return (
    <Badge tone={status === 'active' ? 'green' : 'neutral'} dot>
      {status === 'active' ? 'Active' : 'Paused'}
    </Badge>
  );
}
