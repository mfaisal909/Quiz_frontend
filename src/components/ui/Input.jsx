import { forwardRef, useId } from 'react';
import { AlertCircle } from 'lucide-react';
import { cn } from '../../utils/format.js';

const baseField =
  'w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-ink-900 placeholder:text-ink-400 transition focus:outline-none focus:ring-4 disabled:cursor-not-allowed disabled:bg-ink-50 disabled:text-ink-500';

function fieldClasses(hasError, className) {
  return cn(
    baseField,
    hasError
      ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/10'
      : 'border-ink-200 focus:border-brand-500 focus:ring-brand-500/10',
    className
  );
}

export const Input = forwardRef(function Input(
  { label, error, hint, icon: Icon, className, wrapperClassName, id, required, ...props },
  ref
) {
  const generatedId = useId();
  const fieldId = id || generatedId;

  return (
    <div className={cn('w-full', wrapperClassName)}>
      {label ? (
        <label htmlFor={fieldId} className="mb-1.5 block text-sm font-medium text-ink-700">
          {label}
          {required ? <span className="ml-0.5 text-rose-500">*</span> : null}
        </label>
      ) : null}
      <div className="relative">
        {Icon ? (
          <Icon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
        ) : null}
        <input
          id={fieldId}
          ref={ref}
          required={required}
          className={fieldClasses(Boolean(error), cn(Icon && 'pl-10', className))}
          aria-invalid={Boolean(error)}
          {...props}
        />
      </div>
      {error ? (
        <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-rose-600">
          <AlertCircle className="h-3.5 w-3.5" />
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-ink-500">{hint}</p>
      ) : null}
    </div>
  );
});

export const Textarea = forwardRef(function Textarea(
  { label, error, hint, className, wrapperClassName, id, required, rows = 4, ...props },
  ref
) {
  const generatedId = useId();
  const fieldId = id || generatedId;

  return (
    <div className={cn('w-full', wrapperClassName)}>
      {label ? (
        <label htmlFor={fieldId} className="mb-1.5 block text-sm font-medium text-ink-700">
          {label}
          {required ? <span className="ml-0.5 text-rose-500">*</span> : null}
        </label>
      ) : null}
      <textarea
        id={fieldId}
        ref={ref}
        rows={rows}
        required={required}
        className={fieldClasses(Boolean(error), cn('resize-y', className))}
        aria-invalid={Boolean(error)}
        {...props}
      />
      {error ? (
        <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-rose-600">
          <AlertCircle className="h-3.5 w-3.5" />
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-ink-500">{hint}</p>
      ) : null}
    </div>
  );
});

export const Select = forwardRef(function Select(
  { label, error, hint, className, wrapperClassName, id, required, children, ...props },
  ref
) {
  const generatedId = useId();
  const fieldId = id || generatedId;

  return (
    <div className={cn('w-full', wrapperClassName)}>
      {label ? (
        <label htmlFor={fieldId} className="mb-1.5 block text-sm font-medium text-ink-700">
          {label}
          {required ? <span className="ml-0.5 text-rose-500">*</span> : null}
        </label>
      ) : null}
      <select
        id={fieldId}
        ref={ref}
        required={required}
        className={fieldClasses(Boolean(error), cn('appearance-none pr-9', className))}
        aria-invalid={Boolean(error)}
        {...props}
      >
        {children}
      </select>
      {error ? (
        <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-rose-600">
          <AlertCircle className="h-3.5 w-3.5" />
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-ink-500">{hint}</p>
      ) : null}
    </div>
  );
});

export function Checkbox({ label, description, className, id, ...props }) {
  const generatedId = useId();
  const fieldId = id || generatedId;

  return (
    <label
      htmlFor={fieldId}
      className={cn(
        'flex cursor-pointer items-start gap-3 rounded-lg border border-ink-200 p-3 transition hover:border-ink-300 hover:bg-ink-50/60',
        className
      )}
    >
      <input
        id={fieldId}
        type="checkbox"
        className="mt-0.5 h-4 w-4 shrink-0 rounded border-ink-300 text-brand-600 focus:ring-brand-500"
        {...props}
      />
      <span>
        <span className="block text-sm font-medium text-ink-800">{label}</span>
        {description ? <span className="mt-0.5 block text-xs text-ink-500">{description}</span> : null}
      </span>
    </label>
  );
}
