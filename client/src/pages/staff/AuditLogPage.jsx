import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useFetch } from '../../hooks/useFetch.js';
import Button from '../../components/ui/Button.jsx';
import Input from '../../components/ui/Input.jsx';
import Select from '../../components/ui/Select.jsx';
import Alert from '../../components/ui/Alert.jsx';
import Badge from '../../components/ui/Badge.jsx';
import PageHeader from '../../components/PageHeader.jsx';

// "submission.submitted" -> tone by the first word, so similar actions share a colour.
const TONES = { auth: 'slate', user: 'brand', submission: 'amber', evaluation: 'green', marks: 'green', policy: 'gold', assignment: 'brand', deadline: 'amber', sitelink: 'rose', opportunity: 'gold' };
const toneOf = (action) => TONES[action.split('.')[0]] ?? 'slate';
const who = (e) => e.actor?.name ?? e.actorLabel ?? 'system';

// Shows a before/after object as short "field: value" text.
function Changes({ value }) {
  if (value === undefined || value === null) return <span className="text-muted">–</span>;
  return <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-all rounded-lg bg-ink-950 p-2 font-mono text-[11px] text-slate-300">{JSON.stringify(value, null, 2)}</pre>;
}

function Row({ entry }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <tr className="cursor-pointer hover:bg-ink-850" onClick={() => setOpen(!open)}>
        <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-muted">{new Date(entry.at).toLocaleString()}</td>
        <td className="px-4 py-3 text-slate-100">{who(entry)}</td>
        <td className="px-4 py-3">
          <Badge tone={toneOf(entry.action)}>{entry.action}</Badge>
        </td>
        <td className="px-4 py-3 text-slate-300">{entry.entityType}</td>
        <td className="px-4 py-3 text-slate-300">{entry.reason ?? ''}</td>
        <td className="px-4 py-3 text-right">{open ? <ChevronUp className="inline h-4 w-4 text-muted" /> : <ChevronDown className="inline h-4 w-4 text-muted" />}</td>
      </tr>
      {open && (
        <tr className="bg-ink-850/60">
          <td colSpan={6} className="px-4 py-3">
            <div className="grid gap-4 text-xs sm:grid-cols-2">
              <div>
                <p className="mb-1 font-semibold text-muted">Before</p>
                <Changes value={entry.before} />
              </div>
              <div>
                <p className="mb-1 font-semibold text-muted">After</p>
                <Changes value={entry.after} />
              </div>
              <p className="text-muted sm:col-span-2">
                {entry.actor?.email ?? entry.actorLabel} {entry.actorRole ? `· ${entry.actorRole}` : ''} {entry.ip ? `· IP ${entry.ip}` : ''} · record {entry.entityId ?? '–'}
              </p>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

const EMPTY = { action: '', actor: '', from: '', to: '' };

export default function AuditLogPage() {
  const [form, setForm] = useState(EMPTY);
  const [filters, setFilters] = useState({ ...EMPTY, page: 1 });
  const actions = useFetch('/audit/actions').data?.actions ?? [];
  const params = Object.fromEntries(Object.entries({ ...filters, limit: 25 }).filter(([, v]) => v !== ''));
  if (params.to) params.to = `${params.to}T23:59:59`;
  const { data, error } = useFetch('/audit', params);
  const pages = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1;

  return (
    <>
      <PageHeader eyebrow="Accountability" title="Audit log" subtitle="Every important action, who did it and when. Entries cannot be edited or deleted. Click a row for details." chip={data ? data.total : null} />
      <form
        className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5 lg:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          setFilters({ ...form, page: 1 });
        }}
      >
        <Select label="Action" value={form.action} onChange={(e) => setForm({ ...form, action: e.target.value })}>
          <option value="">All actions</option>
          {actions.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </Select>
        <Input label="Who (name or email)" value={form.actor} onChange={(e) => setForm({ ...form, actor: e.target.value })} />
        <Input label="From" type="date" value={form.from} onChange={(e) => setForm({ ...form, from: e.target.value })} />
        <Input label="To" type="date" value={form.to} onChange={(e) => setForm({ ...form, to: e.target.value })} />
        <div className="flex gap-2">
          <Button type="submit">Filter</Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setForm(EMPTY);
              setFilters({ ...EMPTY, page: 1 });
            }}
          >
            Clear
          </Button>
        </div>
      </form>
      <Alert tone="error">{error}</Alert>
      <div className="overflow-x-auto rounded-2xl border border-line/70 bg-ink-900">
        <table className="w-full text-left text-sm">
          <thead className="bg-ink-850 font-mono text-[11px] uppercase tracking-[0.15em] text-muted">
            <tr>
              <th className="px-4 py-3">When</th>
              <th className="px-4 py-3">Who</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Record</th>
              <th className="px-4 py-3">Reason</th>
              <th className="px-4 py-3" aria-label="Details" />
            </tr>
          </thead>
          <tbody className="divide-y divide-line/50">
            {(data?.items ?? []).map((e) => (
              <Row key={e._id} entry={e} />
            ))}
            {data && data.items.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-muted">
                  No entries match.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {data && pages > 1 && (
        <div className="mt-4 flex items-center justify-end gap-3 text-sm text-muted">
          Page {data.page} of {pages}
          <Button variant="secondary" disabled={data.page <= 1} onClick={() => setFilters({ ...filters, page: data.page - 1 })}>
            Previous
          </Button>
          <Button variant="secondary" disabled={data.page >= pages} onClick={() => setFilters({ ...filters, page: data.page + 1 })}>
            Next
          </Button>
        </div>
      )}
    </>
  );
}
