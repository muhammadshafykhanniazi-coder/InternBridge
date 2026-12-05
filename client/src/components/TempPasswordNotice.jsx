import { useState } from 'react';
import { Copy, KeyRound } from 'lucide-react';

// Shown once after creating an account or resetting a password.
// The server never shows the temporary password again, so the Incharge must copy it now.
export default function TempPasswordNotice({ email, tempPassword, onClose }) {
  const [copied, setCopied] = useState(false);
  if (!tempPassword) return null;
  async function copy() {
    try {
      await navigator.clipboard.writeText(`${email}  ${tempPassword}`);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }
  return (
    <div role="status" className="rounded-2xl border border-gold/50 bg-gold/10 p-4 text-sm">
      <p className="flex items-center gap-2 font-semibold text-gold">
        <KeyRound className="h-4 w-4" /> Temporary password for {email}
      </p>
      <p className="mt-2 font-mono text-lg text-white">{tempPassword}</p>
      <p className="mt-1 text-xs text-muted">Give this to the user. They must change it at first login. It will not be shown again.</p>
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={copy} className="inline-flex items-center gap-1 rounded-lg bg-ink-800 px-3 py-1.5 text-xs font-semibold text-slate-100 ring-1 ring-line hover:bg-ink-700">
          <Copy className="h-3.5 w-3.5" /> {copied ? 'Copied' : 'Copy'}
        </button>
        {onClose && (
          <button type="button" onClick={onClose} className="rounded-lg px-3 py-1.5 text-xs font-semibold text-muted hover:text-white">
            Done
          </button>
        )}
      </div>
    </div>
  );
}
