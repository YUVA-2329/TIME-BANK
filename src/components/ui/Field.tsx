import { useId } from 'react';
import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';
import clsx from 'clsx';

interface FieldShellProps {
  label?: string;
  error?: string;
  hint?: string;
  optional?: boolean;
}

function Shell({ id, label, error, hint, optional, children }: FieldShellProps & { id: string; children: ReactNode }) {
  return (
    <div>
      {label && (
        <label htmlFor={id} className="field-label">
          {label}
          {optional && <span className="ml-1 font-normal text-ink-muted">(optional)</span>}
        </label>
      )}
      {children}
      {error ? (
        <p id={`${id}-error`} className="field-error" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1 text-xs text-ink-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export function Input({ label, error, hint, optional, className, id, ...rest }: FieldShellProps & InputHTMLAttributes<HTMLInputElement>) {
  const auto = useId();
  const fieldId = id ?? auto;
  return (
    <Shell id={fieldId} label={label} error={error} hint={hint} optional={optional}>
      <input
        id={fieldId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${fieldId}-error` : undefined}
        className={clsx('field-input', error && 'border-red-400', className)}
        {...rest}
      />
    </Shell>
  );
}

export function Textarea({ label, error, hint, optional, className, id, ...rest }: FieldShellProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const auto = useId();
  const fieldId = id ?? auto;
  return (
    <Shell id={fieldId} label={label} error={error} hint={hint} optional={optional}>
      <textarea
        id={fieldId}
        aria-invalid={error ? true : undefined}
        className={clsx('field-input resize-y leading-relaxed', error && 'border-red-400', className)}
        {...rest}
      />
    </Shell>
  );
}

export function Select({ label, error, hint, optional, className, id, children, ...rest }: FieldShellProps & SelectHTMLAttributes<HTMLSelectElement>) {
  const auto = useId();
  const fieldId = id ?? auto;
  return (
    <Shell id={fieldId} label={label} error={error} hint={hint} optional={optional}>
      <select
        id={fieldId}
        aria-invalid={error ? true : undefined}
        className={clsx('field-input pr-8', error && 'border-red-400', className)}
        {...rest}
      >
        {children}
      </select>
    </Shell>
  );
}
