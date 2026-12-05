import { useId } from 'react';

export default function Input({ label, hint, error, className = '', as = 'input', trailing, ...props }) {
  const id = useId();
  const Field = as;
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="mb-2 block text-sm font-semibold text-slate-100">
          {label}
        </label>
      )}
      <div className="relative">
        <Field
          id={id}
          aria-invalid={Boolean(error)}
          className={`block w-full rounded-xl border bg-ink-900/60 px-4 py-3 text-sm text-white outline-none transition placeholder:text-muted/60 focus:border-accent focus:ring-4 focus:ring-accent/15 ${error ? 'border-rose-400' : 'border-line'} ${trailing ? 'pr-16' : ''}`}
          {...props}
        />
        {trailing && <div className="absolute inset-y-0 right-3 flex items-center">{trailing}</div>}
      </div>
      {error ? <p className="mt-1.5 text-xs text-rose-300">{error}</p> : hint && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
    </div>
  );
}
