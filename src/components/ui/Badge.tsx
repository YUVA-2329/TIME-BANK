import type { ReactNode } from 'react';
import clsx from 'clsx';

export type Tone = 'neutral' | 'blue' | 'green' | 'amber' | 'red';

const tones: Record<Tone, string> = {
  neutral: 'bg-gray-100 text-gray-700',
  blue: 'bg-accent-50 text-accent-700',
  green: 'bg-emerald-50 text-emerald-700',
  amber: 'bg-amber-50 text-amber-800',
  red: 'bg-red-50 text-red-700',
};
const dots: Record<Tone, string> = {
  neutral: 'bg-gray-400',
  blue: 'bg-accent-500',
  green: 'bg-emerald-500',
  amber: 'bg-amber-500',
  red: 'bg-red-500',
};

export function Badge({ tone = 'neutral', dot = false, children }: { tone?: Tone; dot?: boolean; children: ReactNode }) {
  return (
    <span className={clsx('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium', tones[tone])}>
      {dot && <span className={clsx('size-1.5 rounded-full', dots[tone])} aria-hidden />}
      {children}
    </span>
  );
}
