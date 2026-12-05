import { CheckCircle2, Circle } from 'lucide-react';

// Striped progress bar (SIS style) with the list of what is still missing.
export default function CompletenessBar({ completeness, showItems = true }) {
  if (!completeness) return null;
  const { percent, items } = completeness;
  const tone = percent === 100 ? 'bg-emerald-400' : percent >= 60 ? 'bg-accent' : 'bg-gold';
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <p className="text-sm font-semibold text-slate-100">Profile completeness</p>
        <p className="font-mono text-sm font-bold text-white">{percent}%</p>
      </div>
      <div
        className="mt-2 h-3 overflow-hidden rounded-full bg-ink-800 ring-1 ring-inset ring-line"
        role="progressbar"
        aria-label="Profile completeness"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className={`bar-stripes h-full rounded-full ${tone} transition-all duration-500`} style={{ width: `${percent}%` }} />
      </div>
      {showItems && (
        <ul className="mt-3 grid gap-1.5 text-sm sm:grid-cols-2">
          {items.map((item) => (
            <li key={item.key} className={`flex items-center gap-2 ${item.done ? 'text-muted line-through decoration-muted/40' : 'text-slate-200'}`}>
              {item.done ? <CheckCircle2 className="h-4 w-4 text-emerald-400" /> : <Circle className="h-4 w-4 text-muted" />}
              {item.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
