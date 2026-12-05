// Page title block: small uppercase "eyebrow", big title, subtitle, and an optional count chip on the right.
export default function PageHeader({ eyebrow, title, subtitle, chip, actions }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-line/60 bg-gradient-to-br from-ink-850 to-ink-900 px-6 py-5">
      <div>
        {eyebrow && <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-muted">{eyebrow}</p>}
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-white">{title}</h1>
        {subtitle && <div className="mt-1 text-sm text-muted">{subtitle}</div>}
      </div>
      <div className="flex items-center gap-3">
        {actions}
        {chip !== undefined && chip !== null && <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-accent-ink">{chip}</span>}
      </div>
    </div>
  );
}
