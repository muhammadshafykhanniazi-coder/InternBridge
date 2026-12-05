import { useId } from 'react';

// A labelled <select> that matches the Input style.
export default function Select({ label, hint, className = '', children, ...props }) {
  const id = useId();
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="mb-2 block text-sm font-semibold text-slate-100">
          {label}
        </label>
      )}
      <select
        id={id}
        className="block w-full rounded-xl border border-line bg-ink-900/60 px-4 py-3 text-sm text-white outline-none transition focus:border-accent focus:ring-4 focus:ring-accent/15"
        {...props}
      >
        {children}
      </select>
      {hint && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
    </div>
  );
}
