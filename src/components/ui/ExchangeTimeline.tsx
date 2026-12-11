import clsx from 'clsx';
import { Check } from 'lucide-react';
import type { ExchangeStatus } from '@/types/domain';

const STEPS: { key: ExchangeStatus; label: string }[] = [
  { key: 'REQUESTED', label: 'Requested' },
  { key: 'SCHEDULED', label: 'Scheduled' },
  { key: 'IN_PROGRESS', label: 'In Progress' },
  { key: 'AWAITING_CONFIRMATION', label: 'Confirming' },
  { key: 'COMPLETED', label: 'Completed' },
];

function getStepIndex(status: ExchangeStatus): number {
  if (status === 'ACCEPTED') return 1;
  return STEPS.findIndex((s) => s.key === status);
}

export function ExchangeTimeline({ status }: { status: ExchangeStatus }) {
  if (status === 'REJECTED' || status === 'CANCELLED' || status === 'DISPUTED') {
    return null;
  }

  const currentIdx = getStepIndex(status);

  return (
    <div className="mt-3.5 rounded-lg border border-line bg-canvas/70 px-3.5 py-2.5" aria-label="Exchange progress">
      <div className="flex items-center justify-between gap-1">
        {STEPS.map((step, idx) => {
          const isDone = idx < currentIdx || status === 'COMPLETED';
          const isCurrent = idx === currentIdx && status !== 'COMPLETED';
          return (
            <div key={step.key} className="flex flex-1 items-center last:flex-none">
              <div className="flex items-center gap-1.5">
                <span
                  className={clsx(
                    'flex size-5 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold transition-colors',
                    isDone && 'bg-emerald-600 text-white',
                    isCurrent && 'bg-accent-600 text-white ring-3 ring-accent-100',
                    !isDone && !isCurrent && 'border border-gray-300 bg-white text-ink-muted',
                  )}
                >
                  {isDone ? <Check className="size-3" aria-hidden /> : idx + 1}
                </span>
                <span
                  className={clsx(
                    'hidden text-[11px] font-medium sm:inline',
                    isDone && 'text-emerald-700',
                    isCurrent && 'text-accent-700',
                    !isDone && !isCurrent && 'text-ink-muted',
                  )}
                >
                  {step.label}
                </span>
              </div>
              {idx < STEPS.length - 1 && (
                <div
                  className={clsx(
                    'mx-1.5 h-0.5 flex-1 rounded-full transition-colors',
                    idx < currentIdx || status === 'COMPLETED' ? 'bg-emerald-500' : 'bg-gray-200',
                  )}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
