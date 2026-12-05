export function Spinner({ className = 'h-6 w-6' }) {
  return <span role="status" aria-label="Loading" className={`inline-block animate-spin rounded-full border-2 border-accent border-r-transparent ${className}`} />;
}

export function FullPageSpinner() {
  return (
    <div className="flex h-full min-h-screen items-center justify-center bg-ink-950">
      <Spinner className="h-8 w-8" />
    </div>
  );
}
