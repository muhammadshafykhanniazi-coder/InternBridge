import { Link } from 'react-router';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center text-center">
      <p className="text-sm font-semibold text-brand-600">404</p>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">Page not found</h1>
      <Link to="/" className="mt-6 text-sm font-semibold text-brand-600 hover:text-brand-700">
        Go home
      </Link>
    </div>
  );
}
