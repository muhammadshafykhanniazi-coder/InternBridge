import { useState } from 'react';
import { useNavigate } from 'react-router';
import { CheckCircle2, Circle, KeyRound } from 'lucide-react';
import { useAuth } from '../auth/AuthContext.jsx';
import { errorMessage } from '../api/client.js';
import Button from '../components/ui/Button.jsx';
import Input from '../components/ui/Input.jsx';
import Alert from '../components/ui/Alert.jsx';
import Card from '../components/ui/Card.jsx';

// The same rule as the server (server/src/utils/password.js). The server checks again anyway.
export const PASSWORD_CHECKS = [
  { label: '8 or more characters', test: (p) => p.length >= 8 },
  { label: 'An uppercase letter', test: (p) => /[A-Z]/.test(p) },
  { label: 'A lowercase letter', test: (p) => /[a-z]/.test(p) },
  { label: 'A number', test: (p) => /\d/.test(p) },
  { label: 'A symbol (e.g. @ # !)', test: (p) => /[^A-Za-z0-9]/.test(p) },
];

export default function ChangePasswordPage() {
  const { user, changePassword, logout } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const allPass = PASSWORD_CHECKS.every((c) => c.test(form.newPassword));
  const matches = form.newPassword && form.newPassword === form.confirm;

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    if (!allPass) return setError('The new password does not meet every rule yet.');
    if (!matches) return setError('The two new passwords do not match.');
    setBusy(true);
    try {
      await changePassword(form.currentPassword, form.newPassword);
      navigate('/', { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md p-8">
        <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
          <KeyRound className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-bold text-slate-900">{user?.mustChangePassword ? 'Choose your own password' : 'Change password'}</h1>
        <p className="mt-1 text-sm text-slate-500">
          {user?.mustChangePassword
            ? 'You are using a temporary password. Pick a new one to continue.'
            : 'Other devices will be signed out after the change.'}
        </p>
        <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
          <Alert tone="error">{error}</Alert>
          <Input label="Current (temporary) password" type="password" autoComplete="current-password" value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} />
          <Input label="New password" type="password" autoComplete="new-password" value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} />
          <ul className="grid grid-cols-1 gap-1.5 text-xs sm:grid-cols-2" aria-label="Password rules">
            {PASSWORD_CHECKS.map((c) => {
              const ok = c.test(form.newPassword);
              const Icon = ok ? CheckCircle2 : Circle;
              return (
                <li key={c.label} className={`flex items-center gap-1.5 ${ok ? 'text-emerald-600' : 'text-slate-500'}`}>
                  <Icon className="h-3.5 w-3.5" aria-hidden /> {c.label}
                </li>
              );
            })}
          </ul>
          <Input
            label="Repeat new password"
            type="password"
            autoComplete="new-password"
            value={form.confirm}
            onChange={(e) => setForm({ ...form, confirm: e.target.value })}
            error={form.confirm && !matches ? 'Does not match.' : ''}
          />
          <Button type="submit" className="w-full" loading={busy}>
            Save new password
          </Button>
          <button type="button" onClick={logout} className="w-full text-center text-sm text-slate-500 hover:text-slate-700">
            Log out instead
          </button>
        </form>
      </Card>
    </div>
  );
}
