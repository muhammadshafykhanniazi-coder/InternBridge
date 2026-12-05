import { Link } from 'react-router';
import { ShieldOff } from 'lucide-react';

export default function ForbiddenPage() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-400/15 text-rose-300">
        <ShieldOff className="h-7 w-7" />
      </div>
      <h1 className="text-xl font-bold text-white">No access</h1>
      <p className="mt-1 max-w-sm text-sm text-muted">Your role does not include this page. If you think it should, contact the Internship Incharge.</p>
      <Link to="/" className="mt-6 text-sm font-semibold text-accent hover:text-accent-strong">
        Back to dashboard
      </Link>
    </div>
  );
}
