const TONES = {
  error: 'bg-rose-500/10 text-rose-200 ring-rose-400/40',
  success: 'bg-emerald-500/10 text-emerald-200 ring-emerald-400/40',
  info: 'bg-accent/10 text-accent-strong ring-accent/30',
  warning: 'bg-amber-500/10 text-amber-200 ring-amber-400/40',
};

export default function Alert({ tone = 'info', children }) {
  if (!children) return null;
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`rounded-xl px-4 py-3 text-sm ring-1 ring-inset ${TONES[tone]}`}>
      {children}
    </div>
  );
}
