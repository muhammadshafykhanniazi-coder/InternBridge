import { Link } from 'react-router';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col bg-ink-950 items-center justify-center text-center">
      <p className="text-sm font-semibold text-accent">404</p>
      <h1 className="mt-2 text-2xl font-bold text-white">Page not found</h1>
      <Link to="/" className="mt-6 text-sm font-semibold text-accent hover:text-accent-strong">
        Go home
      </Link>
    </div>
  );
}
