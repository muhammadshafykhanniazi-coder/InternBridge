import { useState } from 'react';
import { Eye, EyeOff, ImagePlus, Megaphone } from 'lucide-react';
import { api, errorMessage } from '../../api/client.js';
import { useFetch } from '../../hooks/useFetch.js';
import Card from '../../components/ui/Card.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Input from '../../components/ui/Input.jsx';
import Alert from '../../components/ui/Alert.jsx';
import DataTable from '../../components/DataTable.jsx';

const EMPTY = { title: '', company: '', link: '', description: '', closesAt: '' };

// Internship Incharge: post a company link with an optional poster, and hide old posts.
export default function ManageOpportunities({ onChanged }) {
  const list = useFetch('/opportunities', { includeClosed: 'true' });
  const programs = useFetch('/academics/programs').data?.items ?? [];
  const [form, setForm] = useState(EMPTY);
  const [chosen, setChosen] = useState([]);
  const [poster, setPoster] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function post(e) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    const body = new FormData();
    Object.entries(form).forEach(([k, v]) => v.trim() && body.append(k, k === 'closesAt' ? new Date(v).toISOString() : v.trim()));
    body.append('programs', JSON.stringify(chosen));
    if (poster) body.append('file', poster);
    try {
      await api.post('/opportunities', body);
      setForm(EMPTY);
      setChosen([]);
      setPoster(null);
      setMessage({ tone: 'success', text: 'Posted. Students can see it now.' });
      list.reload();
      onChanged?.();
    } catch (err) {
      setMessage({ tone: 'error', text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  async function toggle(o) {
    try {
      await api.patch(`/opportunities/${o._id}`, { isActive: !o.isActive });
      list.reload();
      onChanged?.();
    } catch (err) {
      setMessage({ tone: 'error', text: errorMessage(err) });
    }
  }

  const columns = [
    { key: 'title', label: 'Post', render: (o) => <span className="font-medium text-white">{o.title}</span> },
    { key: 'company', label: 'Company' },
    { key: 'programs', label: 'For', render: (o) => (o.programs?.length ? o.programs.map((p) => p.code).join(', ') : 'All') },
    { key: 'closesAt', label: 'Closes', render: (o) => (o.closesAt ? new Date(o.closesAt).toLocaleDateString() : '–') },
    { key: 'state', label: 'State', render: (o) => <Badge tone={o.isActive ? 'green' : 'slate'}>{o.isActive ? 'Visible' : 'Hidden'}</Badge> },
    {
      key: 'actions',
      label: '',
      className: 'text-right',
      render: (o) => (
        <Button variant="ghost" className="px-2 py-1 text-xs" onClick={() => toggle(o)}>
          {o.isActive ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />} {o.isActive ? 'Hide' : 'Show'}
        </Button>
      ),
    },
  ];

  return (
    <div className="mb-10 space-y-4">
      <Card className="p-6">
        <h2 className="mb-4 flex items-center gap-2 font-semibold text-white">
          <Megaphone className="h-5 w-5 text-gold" /> Post an opportunity
        </h2>
        <form onSubmit={post} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Title" placeholder="Backend Intern (Summer)" value={form.title} onChange={set('title')} required />
            <Input label="Company" value={form.company} onChange={set('company')} required />
            <Input className="sm:col-span-2" label="Job page link" type="url" placeholder="https://company.com/careers/123" value={form.link} onChange={set('link')} required />
            <Input className="sm:col-span-2" as="textarea" rows={3} label="Description (optional)" value={form.description} onChange={set('description')} />
            <Input label="Closes on (optional)" type="date" value={form.closesAt} onChange={set('closesAt')} />
            <div>
              <p className="mb-2 text-sm font-semibold text-slate-100">For programs (none = all)</p>
              <div className="flex flex-wrap gap-2">
                {programs.map((p) => (
                  <label key={p._id} className="inline-flex items-center gap-1.5 rounded-full bg-ink-800 px-3 py-1 text-xs text-slate-200 ring-1 ring-line">
                    <input type="checkbox" checked={chosen.includes(p._id)} onChange={() => setChosen(chosen.includes(p._id) ? chosen.filter((x) => x !== p._id) : [...chosen, p._id])} />
                    {p.code}
                  </label>
                ))}
              </div>
            </div>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-ink-800 px-4 py-2.5 text-sm font-semibold text-slate-100 ring-1 ring-inset ring-line hover:bg-ink-700">
            <ImagePlus className="h-4 w-4" /> {poster ? poster.name : 'Poster image (PNG or JPG, optional)'}
            <input type="file" accept="image/png,image/jpeg" className="hidden" aria-label="Poster image" onChange={(e) => setPoster(e.target.files[0] ?? null)} />
          </label>
          <Alert tone={message?.tone}>{message?.text}</Alert>
          <Button type="submit" loading={busy}>
            Post
          </Button>
        </form>
      </Card>
      <DataTable columns={columns} rows={list.data?.opportunities ?? []} empty="Nothing posted yet." />
      <h2 className="pt-4 font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-muted">What students see</h2>
    </div>
  );
}
