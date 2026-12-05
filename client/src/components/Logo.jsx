export default function Logo({ light = false }) {
  return (
    <div className="flex items-center gap-2.5">
      <img src="/favicon.svg" alt="" className="h-8 w-8" />
      <span className={`text-lg font-bold tracking-tight ${light ? 'text-white' : 'text-slate-900'}`}>
        Intern<span className={light ? 'text-brand-100' : 'text-brand-600'}>Bridge</span>
      </span>
    </div>
  );
}
