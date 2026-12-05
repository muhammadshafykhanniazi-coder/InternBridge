import { Link } from 'react-router';
import { ShieldOff } from 'lucide-react';

export default function ForbiddenPage() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
        <ShieldOff className="h-7 w-7" />
      </div>
      <h1 className="text-xl font-bold text-slate-900">No access</h1>
      <p className="mt-1 max-w-sm text-sm text-slate-500">Your role does not include this page. If you think it should, contact the Internship Incharge.</p>
      <Link to="/" className="mt-6 text-sm font-semibold text-brand-600 hover:text-brand-700">
        Back to dashboard
      </Link>
    </div>
  );
}
