import { useState } from 'react';
import clsx from 'clsx';
import { Star } from 'lucide-react';

export function Stars({ rating, size = 14 }: { rating: number | null; size?: number }) {
  if (rating == null) return <span className="text-xs text-ink-muted">No ratings yet</span>;
  const rounded = Math.round(rating);
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          width={size}
          height={size}
          className={n <= rounded ? 'fill-amber-400 text-amber-400' : 'fill-gray-200 text-gray-200'}
          aria-hidden
        />
      ))}
    </span>
  );
}

const LABELS = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent'];

interface StarInputProps {
  value: number;
  onChange: (value: number) => void;
  error?: string;
}

export function StarInput({ value, onChange, error }: StarInputProps) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  return (
    <div>
      <div role="radiogroup" aria-label="Star rating" className="flex items-center gap-1" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n} star${n === 1 ? '' : 's'}: ${LABELS[n]}`}
            onMouseEnter={() => setHover(n)}
            onFocus={() => setHover(n)}
            onBlur={() => setHover(0)}
            onClick={() => onChange(n)}
            className="rounded-md p-0.5 transition-transform active:scale-95"
          >
            <Star
              width={26}
              height={26}
              className={clsx('transition-colors', n <= shown ? 'fill-amber-400 text-amber-400' : 'fill-gray-100 text-gray-300')}
              aria-hidden
            />
          </button>
        ))}
        {shown > 0 && <span className="ml-2 text-[13px] text-ink-muted">{LABELS[shown]}</span>}
      </div>
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
