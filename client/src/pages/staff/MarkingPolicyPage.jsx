import { useState } from 'react';
import { Lock } from 'lucide-react';
import { api, errorMessage } from '../../api/client.js';
import { useFetch } from '../../hooks/useFetch.js';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import Input from '../../components/ui/Input.jsx';
import Alert from '../../components/ui/Alert.jsx';
import { Spinner } from '../../components/ui/Spinner.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import { EVALUATORS, POLICY_MODES } from '../../config/marking.js';

// Bar showing how the 100 marks are split.
function Split({ policy }) {
  const parts = Object.entries(EVALUATORS)
    .map(([slot, e]) => ({ slot, label: e.label, value: policy[e.maxField] }))
    .filter((p) => p.value > 0);
  const tones = { committee: 'bg-gold', incharge: 'bg-accent', faculty: 'bg-teal-400', site: 'bg-sky-400' };
  return (
    <div>
      <div className="flex h-4 overflow-hidden rounded-full ring-1 ring-line">
        {parts.map((p) => (
          <div key={p.slot} className={`bar-stripes ${tones[p.slot]}`} style={{ width: `${p.value}%` }} title={`${p.label}: ${p.value}`} />
        ))}
      </div>
      <ul className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
        {parts.map((p) => (
          <li key={p.slot} className="flex items-center gap-2 text-slate-200">
            <span className={`h-3 w-3 rounded-full ${tones[p.slot]}`} /> {p.label}: <b className="font-mono text-white">{p.value}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}

// The form starts from the saved policy. It is keyed by version, so it resets after each save.
function PolicyForm({ policy, onSaved }) {
  const [mode, setMode] = useState(policy.mode);
  const [committeeMax, setCommitteeMax] = useState(policy.committeeMax || 10);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const locked = Boolean(policy.lockedAt);

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      await api.put('/marking-policy', { mode, ...(mode === 'shared' && { committeeMax: Number(committeeMax) }) });
      setMessage({ tone: 'success', text: 'Marking policy saved.' });
      onSaved();
    } catch (err) {
      setMessage({ tone: 'error', text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {locked && (
        <div className="mb-4">
          <Alert tone="warning">
            <span className="inline-flex items-center gap-2">
              <Lock className="h-4 w-4" /> Locked: marks have already been entered under this policy.
            </span>
          </Alert>
        </div>
      )}
      <form onSubmit={save} className="space-y-4">
        <fieldset disabled={locked} className="space-y-2">
          {POLICY_MODES.map((m) => (
            <label key={m.mode} className="flex cursor-pointer items-center gap-3 rounded-xl border border-line/60 px-3 py-2 text-sm text-slate-200 hover:bg-ink-850">
              <input type="radio" name="mode" value={m.mode} checked={mode === m.mode} onChange={() => setMode(m.mode)} className="accent-[var(--color-accent)]" />
              {m.label}
            </label>
          ))}
          {mode === 'shared' && (
            <Input
              label="Committee's share (the Incharge gets the rest of 20)"
              type="number"
              min="1"
              max="19"
              value={committeeMax}
              onChange={(e) => setCommitteeMax(e.target.value)}
              hint={`Incharge: ${20 - Number(committeeMax || 0)}`}
            />
          )}
        </fieldset>
        <Alert tone={message?.tone}>{message?.text}</Alert>
        <Button type="submit" loading={busy} disabled={locked}>
          Save policy
        </Button>
      </form>
    </>
  );
}

export default function MarkingPolicyPage() {
  const { data, error, reload } = useFetch('/marking-policy');
  const policy = data?.policy;
  if (!policy) return error ? <Alert tone="error">{error}</Alert> : <Spinner />;

  return (
    <>
      <PageHeader eyebrow="Internship Incharge" title="Marking policy" subtitle="Who gives the 20 office marks. The policy locks as soon as the first mark is entered." chip={`Version ${policy.version}`} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <h2 className="mb-4 font-semibold text-white">Current split</h2>
          <Split policy={policy} />
        </Card>
        <Card className="p-6">
          <h2 className="mb-4 font-semibold text-white">Change policy</h2>
          <PolicyForm key={policy.version} policy={policy} onSaved={reload} />
        </Card>
      </div>
    </>
  );
}
