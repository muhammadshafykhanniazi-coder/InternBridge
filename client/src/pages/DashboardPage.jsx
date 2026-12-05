import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight, CalendarClock, Lock } from 'lucide-react';
import { useAuth } from '../auth/AuthContext.jsx';
import { api } from '../api/client.js';
import { visibleNavItems } from '../config/navigation.js';
import Card from '../components/ui/Card.jsx';
import Badge from '../components/ui/Badge.jsx';
import PageHeader from '../components/PageHeader.jsx';

// Fetches a "total" from a list endpoint. Shows "–" if the call fails (for example, no permission).
function useTotal(path, enabled) {
  const [total, setTotal] = useState(null);
  useEffect(() => {
    if (!enabled) return undefined;
    let alive = true;
    api
      .get(path, { params: { limit: 1 } })
      .then(({ data }) => alive && setTotal(data.total))
      .catch(() => alive && setTotal(undefined));
    return () => {
      alive = false;
    };
  }, [path, enabled]);
  return total;
}

function StatCard({ label, value, to }) {
  const body = (
    <Card className="p-5 transition hover:shadow-md">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">{value === null ? '…' : value ?? '–'}</p>
    </Card>
  );
  return to ? <Link to={to}>{body}</Link> : body;
}

function StudentDeadlines() {
  const [deadlines, setDeadlines] = useState(null);
  useEffect(() => {
    api
      .get('/me/deadlines')
      .then(({ data }) => setDeadlines(data.deadlines))
      .catch(() => setDeadlines([]));
  }, []);
  if (!deadlines) return null;
  return (
    <Card className="p-6">
      <h2 className="flex items-center gap-2 font-semibold text-slate-900">
        <CalendarClock className="h-5 w-5 text-brand-600" /> Upcoming deadlines
      </h2>
      {deadlines.length === 0 ? (
        <p className="mt-3 text-sm text-slate-500">No deadlines have been set yet.</p>
      ) : (
        <ul className="mt-4 divide-y divide-slate-100">
          {deadlines.map((d) => (
            <li key={d.id} className="flex items-center justify-between py-3 text-sm">
              <span className="text-slate-700">
                {d.label}
                {d.weekNo ? ` (week ${d.weekNo})` : ''}
              </span>
              <span className="flex items-center gap-2">
                {d.extended && <Badge tone="brand">Extended</Badge>}
                {d.locked ? (
                  <Badge tone="rose">
                    <Lock className="mr-1 h-3 w-3" /> View only
                  </Badge>
                ) : (
                  <span className="text-slate-500">{new Date(d.yourDueAt).toLocaleString()}</span>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export default function DashboardPage() {
  const { user, me, can } = useAuth();
  const isStudent = user.role === 'student';
  const students = useTotal('/students', can('profile:read'));
  const waiting = useTotal('/submissions?awaiting=me', can('documents:review'));
  const unassigned = useTotal('/assignments/unassigned', can('assignments:read'));
  const shortcuts = visibleNavItems(can).filter((i) => i.path !== '/');

  return (
    <>
      <PageHeader
        title={`Welcome back, ${user.name}`}
        subtitle={
          <span className="flex items-center gap-2">
            <Badge tone="brand">{user.roleName}</Badge>
            {isStudent && me.profile && (
              <Badge tone={me.profile.internshipStatus === 'interning' ? 'green' : 'amber'}>
                {me.profile.internshipStatus === 'interning' ? 'Doing an internship' : 'Looking for an internship'}
              </Badge>
            )}
          </span>
        }
      />

      {!isStudent && (
        <div className="mb-8 grid gap-4 sm:grid-cols-3">
          {can('profile:read') && <StatCard label="Students you can see" value={students} to="/students" />}
          {can('documents:review') && <StatCard label="Documents waiting for you" value={waiting} to="/reviews" />}
          {can('assignments:read') && <StatCard label="Students without a supervisor" value={unassigned} to="/assignments" />}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {isStudent && (
          <div className="lg:col-span-2">
            <StudentDeadlines />
          </div>
        )}
        <Card className={`p-6 ${isStudent ? '' : 'lg:col-span-3'}`}>
          <h2 className="font-semibold text-slate-900">Your shortcuts</h2>
          <div className={`mt-4 grid gap-3 ${isStudent ? '' : 'sm:grid-cols-2 lg:grid-cols-4'}`}>
            {shortcuts.map(({ path, label, icon: Icon }) => (
              <Link key={path} to={path} className="group flex items-center gap-3 rounded-xl border border-slate-200 p-3 text-sm font-medium text-slate-700 transition hover:border-brand-200 hover:bg-brand-50/50">
                <Icon className="h-5 w-5 text-brand-600" />
                <span className="flex-1">{label}</span>
                <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-brand-600" />
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </>
  );
}
