const VARIANTS = {
  primary: 'bg-accent text-accent-ink hover:bg-accent-strong shadow-lg shadow-accent/20',
  secondary: 'bg-ink-800 text-slate-100 ring-1 ring-inset ring-line hover:bg-ink-700',
  ghost: 'text-muted hover:bg-ink-800 hover:text-white',
  danger: 'bg-rose-500 text-white hover:bg-rose-400',
};

export default function Button({ variant = 'primary', loading = false, className = '', children, disabled, ...props }) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-ink-900 disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden />}
      {children}
    </button>
  );
}
