import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, ClipboardCheck, RotateCcw, XCircle } from 'lucide-react';
import { api, errorMessage } from '../../api/client.js';
import { useFetch } from '../../hooks/useFetch.js';
import Card from '../../components/ui/Card.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Input from '../../components/ui/Input.jsx';
import Alert from '../../components/ui/Alert.jsx';
import { Spinner } from '../../components/ui/Spinner.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import DataTable from '../../components/DataTable.jsx';
import FileViewer from '../../components/FileViewer.jsx';
import { docByType } from '../../config/documents.js';

const FORM_LABELS = {
  companyName: 'Company',
  jobTitle: 'Job title',
  companyAddress: 'Address',
  mode: 'Mode',
  startDate: 'Start',
  endDate: 'End',
  siteSupervisorName: 'Site supervisor',
  siteSupervisorEmail: 'Supervisor email',
  siteSupervisorPhone: 'Supervisor phone',
  siteSupervisorDesignation: 'Designation',
};

const docLabel = (s) => `${docByType[s.docType]?.label ?? s.docType}${s.weekNo ? ` (week ${s.weekNo})` : ''}`;
const showValue = (k, v) => (k.endsWith('Date') ? new Date(v).toLocaleDateString() : String(v));

// The decision panel for one document.
export function ReviewPanel({ submission, onDone }) {
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  async function decide(decision) {
    if (decision !== 'approve' && comment.trim().length < 3) {
      setError('Write a short comment so the student knows what to fix.');
      return;
    }
    setBusy(decision);
    setError('');
    try {
      await api.post(`/submissions/${submission._id}/review`, { decision, ...(comment.trim() && { comment: comment.trim() }) });
      setComment('');
      onDone();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy('');
    }
  }

  const student = submission.student;
  return (
    <Card className="space-y-5 p-6">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted">{student?.regNo}</p>
        <h2 className="text-lg font-bold text-white">{student?.user?.name}</h2>
        <p className="text-sm text-muted">{docLabel(submission)}</p>
        {submission.awaiting === 'office' && <Badge tone="brand">Approved by the Faculty Supervisor, now with the office</Badge>}
        {submission.awaiting === 'incharge' && <Badge tone="brand">Internship registration: after you approve, assign a Faculty Supervisor</Badge>}
      </div>

      {submission.form && (
        <h3 className="text-sm font-semibold text-slate-100">{submission.docType === 'intake' ? 'Registration details filled in by the student' : 'Form details'}</h3>
      )}
      {submission.form && (
        <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
          {Object.entries(submission.form).map(([k, v]) => (
            <div key={k}>
              <dt className="text-xs text-muted">{FORM_LABELS[k] ?? k}</dt>
              <dd className="text-slate-100">{showValue(k, v)}</dd>
            </div>
          ))}
        </dl>
      )}
      {submission.file ? (
        <FileViewer path={`/submissions/${submission._id}/file`} file={submission.file} title={submission.docType === 'intake' ? 'Signed registration form' : 'Uploaded file'} />
      ) : (
        submission.docType === 'intake' && (
          <Alert tone="info">The student did not attach a signed registration form. Decide from the details above, or press Request changes and ask them to upload it.</Alert>
        )
      )}

      {submission.reviews?.length > 0 && (
        <ul className="space-y-1 text-sm">
          {submission.reviews.map((r) => (
            <li key={r._id} className="text-muted">
              <span className="text-slate-200">{r.reviewer?.name ?? r.stage}</span>: {r.decision.replace('_', ' ')}
              {r.comment ? `, "${r.comment}"` : ''}
            </li>
          ))}
        </ul>
      )}

      <Input as="textarea" rows={3} label="Comment for the student" hint="Required when you request changes or reject." value={comment} onChange={(e) => setComment(e.target.value)} />
      <Alert tone="error">{error}</Alert>
      <div className="flex flex-wrap gap-2">
        <Button loading={busy === 'approve'} disabled={Boolean(busy)} onClick={() => decide('approve')}>
          <CheckCircle2 className="h-4 w-4" /> Approve
        </Button>
        <Button variant="secondary" loading={busy === 'request_changes'} disabled={Boolean(busy)} onClick={() => decide('request_changes')}>
          <RotateCcw className="h-4 w-4" /> Request changes
        </Button>
        <Button variant="danger" loading={busy === 'reject'} disabled={Boolean(busy)} onClick={() => decide('reject')}>
          <XCircle className="h-4 w-4" /> Reject
        </Button>
      </div>
    </Card>
  );
}

export default function ReviewQueuePage() {
  const { data, error, loading, reload } = useFetch('/submissions', { awaiting: 'me', limit: 100 });
  const [selectedId, setSelectedId] = useState(null);
  const items = data?.items ?? [];
  const selected = items.find((s) => s._id === selectedId);
  const panel = useRef(null);
  // On a narrow screen the decision panel is below the table, so bring it into view.
  useEffect(() => {
    if (selectedId) panel.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  }, [selectedId]);

  const columns = [
    { key: 'student', label: 'Student', render: (s) => <span className="font-medium text-white">{s.student?.user?.name}</span> },
    { key: 'regNo', label: 'Reg. no.', render: (s) => <span className="font-mono text-xs">{s.student?.regNo}</span> },
    { key: 'doc', label: 'Document', render: (s) => (s.form?.companyName ? `${docLabel(s)}: ${s.form.companyName}` : docLabel(s)) },
    { key: 'submittedAt', label: 'Submitted', render: (s) => (s.submittedAt ? new Date(s.submittedAt).toLocaleDateString() : '–') },
    {
      key: 'open',
      label: '',
      className: 'text-right',
      render: (s) => (
        <Button className="px-3 py-1.5 text-xs" onClick={() => setSelectedId(s._id)}>
          <ClipboardCheck className="h-3.5 w-3.5" /> Review
        </Button>
      ),
    },
  ];

  return (
    <>
      <PageHeader eyebrow="Reviews" title="Review queue" subtitle="Documents waiting for your decision, oldest first. Press Review to open one and Approve, Request changes or Reject." chip={data ? items.length : null} />
      <Alert tone="error">{error}</Alert>
      {loading && !data ? (
        <Spinner />
      ) : (
        <div className="grid gap-6 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <DataTable
              columns={columns}
              rows={items}
              empty="Nothing is waiting for you. A student's document comes here only after they press Submit for review; registration forms come straight to the Internship Incharge, and agreements reach the office after the Faculty Supervisor approves them."
              onRowClick={(s) => setSelectedId(s._id)}
              selectedKey={selectedId}
            />
          </div>
          <div className="lg:col-span-3" ref={panel}>
            {selected ? (
              <ReviewPanel
                key={selected._id}
                submission={selected}
                onDone={() => {
                  setSelectedId(null);
                  reload();
                }}
              />
            ) : (
              <Card className="p-6 text-sm text-muted">Press Review on a document to see it here with the Approve, Request changes and Reject buttons.</Card>
            )}
          </div>
        </div>
      )}
    </>
  );
}
