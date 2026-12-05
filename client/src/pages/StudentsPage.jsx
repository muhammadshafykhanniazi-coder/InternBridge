import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { api, errorMessage } from '../api/client.js';
import Card from '../components/ui/Card.jsx';
import Badge from '../components/ui/Badge.jsx';
import Alert from '../components/ui/Alert.jsx';
import { Spinner } from '../components/ui/Spinner.jsx';
import PageHeader from '../components/PageHeader.jsx';
import { INTERNSHIP_STATUS, statusInfo } from '../config/internshipStatus.js';

const LIMIT = 20;
const STATUS_FILTERS = [{ value: '', label: 'All' }, ...Object.entries(INTERNSHIP_STATUS).map(([value, s]) => ({ value, label: s.label }))];

// The student list. The server's scope engine (Step 2) decides which rows come back:
// a Program Incharge gets their program, an HOD their department, and so on.
export default function StudentsPage() {
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    setError('');
    api
      .get('/students', { params: { search: query || undefined, internshipStatus: status || undefined, page, limit: LIMIT } })
      .then(({ data: d }) => alive && setData(d))
      .catch((err) => alive && setError(errorMessage(err)));
    return () => {
      alive = false;
    };
  }, [query, status, page]);

  const pages = data ? Math.max(1, Math.ceil(data.total / LIMIT)) : 1;

  return (
    <>
      <PageHeader eyebrow="Students" title="Students list" subtitle="Only the students inside your scope are listed." chip={data ? `${data.total} students` : undefined} />
      <Card>
        <form
          className="flex items-center gap-3 border-b border-line/60 p-4"
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setQuery(search.trim());
          }}
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted/70" />
            <input
              aria-label="Search students"
              placeholder="Search by name, email or registration number"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-line bg-ink-950/60 py-2 pl-9 pr-3 text-sm text-white placeholder:text-muted/60 outline-none focus:border-accent focus:ring-4 focus:ring-accent/15"
            />
          </div>
        </form>
        <div role="group" aria-label="Internship status" className="flex flex-wrap gap-2 border-b border-line/60 px-4 py-3">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.value || 'all'}
              type="button"
              aria-pressed={status === f.value}
              onClick={() => {
                setStatus(f.value);
                setPage(1);
              }}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${status === f.value ? 'bg-white text-accent-ink' : 'text-slate-200 hover:bg-ink-800'}`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="p-4">
            <Alert tone="error">{error}</Alert>
          </div>
        )}
        {!data && !error && (
          <div className="flex justify-center p-10">
            <Spinner />
          </div>
        )}
        {data && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line/60 text-[11px] font-bold uppercase tracking-wider text-slate-200">
                <tr>
                  <th className="px-4 py-3 font-medium">Student</th>
                  <th className="px-4 py-3 font-medium">Reg. no.</th>
                  <th className="px-4 py-3 font-medium">Program</th>
                  <th className="px-4 py-3 font-medium">Semester</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/50">
                {data.items.map((s) => (
                  <tr key={s._id} className="hover:bg-ink-800/60">
                    <td className="px-4 py-3">
                      <p className="font-medium text-white">{s.user?.name}</p>
                      <p className="text-xs text-muted">{s.user?.email}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">{s.regNo}</td>
                    <td className="px-4 py-3">{s.program?.code}</td>
                    <td className="px-4 py-3">
                      {s.semester}
                      {s.section}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={statusInfo(s.internshipStatus).tone}>{statusInfo(s.internshipStatus).label}</Badge>
                    </td>
                  </tr>
                ))}
                {data.items.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-muted">
                      No students found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
        {data && (
          <div className="flex items-center justify-between border-t border-line/60 px-4 py-3 text-sm text-muted">
            <span>{data.total} students</span>
            <div className="flex items-center gap-2">
              <button className="rounded-lg p-1.5 hover:bg-ink-800 disabled:opacity-40" disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="Previous page">
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span>
                Page {page} of {pages}
              </span>
              <button className="rounded-lg p-1.5 hover:bg-ink-800 disabled:opacity-40" disabled={page >= pages} onClick={() => setPage(page + 1)} aria-label="Next page">
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </Card>
    </>
  );
}
