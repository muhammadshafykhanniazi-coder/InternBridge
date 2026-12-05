export default function Card({ className = '', children, ...props }) {
  return (
    <div className={`rounded-2xl border border-line/70 bg-ink-900 shadow-xl shadow-black/20 ${className}`} {...props}>
      {children}
    </div>
  );
}
