import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { Building2, CheckCircle2, Download, Clock } from 'lucide-react';
import { api, errorMessage } from '../../api/client.js';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import Input from '../../components/ui/Input.jsx';
import Alert from '../../components/ui/Alert.jsx';
import Logo from '../../components/Logo.jsx';
import { FullPageSpinner } from '../../components/ui/Spinner.jsx';

const fmt = (d) => (d ? new Date(d).toLocaleDateString() : '–');

// Public page for the Site Supervisor (no account). The token in the URL is the key.
export default function SiteEvaluationPage() {
  const { token } = useParams();
  const [info, setInfo] = useState(null);
  const [loadError, setLoadError] = useState(null); // { status, message }
  const [form, setForm] = useState({ marks: '', remarks: '' });
  const [message, setMessage] = useState({ tone: 'info', text: '' });
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    api
      .get(`/site-eval/${token}`)
      .then(({ data }) => {
        setInfo(data);
        if (data.evaluation) setForm({ marks: String(data.evaluation.marks), remarks: data.evaluation.remarks || '' });
      })
      .catch((err) => setLoadError({ status: err.response?.status, message: errorMessage(err, 'This link could not be opened.') }));
  }, [token]);

  async function save() {
    setBusy(true);
    setMessage({ text: '' });
    try {
      await api.post(`/site-eval/${token}`, { marks: Number(form.marks), remarks: form.remarks || undefined });
      setMessage({ tone: 'success', text: 'Saved as a draft. You can change it until you submit.' });
      return true;
    } catch (err) {
      setMessage({ tone: 'error', text: errorMessage(err) });
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function submitFinal() {
    if (!(await save())) return;
    setBusy(true);
    try {
      await api.post(`/site-eval/${token}/finalize`);
      setDone(true);
    } catch (err) {
      setMessage({ tone: 'error', text: errorMessage(err) });
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  }

  if (!info && !loadError) return <FullPageSpinner />;

  return (
    <div className="min-h-screen bg-gradient-to-b from-brand-50 to-slate-50 px-4 py-10">
      <div className="mx-auto max-w-2xl">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>

        {loadError && (
          <Card className="p-8 text-center">
            <h1 className="text-lg font-semibold text-slate-900">{loadError.status === 410 ? 'This link can no longer be used' : 'Link not valid'}</h1>
            <p className="mt-2 text-sm text-slate-500">{loadError.message}</p>
          </Card>
        )}

        {done && (
          <Card className="p-10 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
            <h1 className="mt-4 text-xl font-bold text-slate-900">Thank you</h1>
            <p className="mt-2 text-sm text-slate-500">Your evaluation has been submitted to the university. You can close this page.</p>
          </Card>
        )}

        {info && !done && (
          <Card className="overflow-hidden">
            <div className="border-b border-slate-100 bg-white p-6">
              <p className="text-sm text-slate-500">Dear {info.supervisor.name},</p>
              <h1 className="mt-1 text-xl font-bold text-slate-900">Internship evaluation for {info.student.name}</h1>
              <p className="mt-1 text-sm text-slate-500">
                {info.student.regNo} · {info.student.program}
              </p>
            </div>
            <div className="grid gap-4 bg-slate-50/60 p-6 text-sm sm:grid-cols-2">
              <p className="flex items-center gap-2 text-slate-700">
                <Building2 className="h-4 w-4 text-slate-400" /> {info.internship.companyName} · {info.internship.jobTitle}
              </p>
              <p className="flex items-center gap-2 text-slate-700">
                <Clock className="h-4 w-4 text-slate-400" /> {fmt(info.internship.startDate)} to {fmt(info.internship.endDate)}
              </p>
              {info.finalReportAvailable && (
                <a href={`/api/v1/site-eval/${token}/final-report`} className="flex items-center gap-2 font-medium text-brand-600 hover:text-brand-700">
                  <Download className="h-4 w-4" /> Read the student's final report
                </a>
              )}
              <p className="text-slate-500">Link valid until {fmt(info.linkExpiresAt)}</p>
            </div>
            <div className="space-y-4 p-6">
              <Alert tone={message.tone}>{message.text}</Alert>
              <Input
                label={`Marks (0 to ${info.maxMarks})`}
                type="number"
                min="0"
                max={info.maxMarks}
                step="0.5"
                value={form.marks}
                onChange={(e) => setForm({ ...form, marks: e.target.value })}
              />
              <Input as="textarea" rows={4} label="Remarks (optional)" value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} />
              {!confirming ? (
                <div className="flex flex-wrap gap-3">
                  <Button variant="secondary" onClick={save} loading={busy} disabled={form.marks === ''}>
                    Save draft
                  </Button>
                  <Button onClick={() => setConfirming(true)} disabled={form.marks === ''}>
                    Submit evaluation
                  </Button>
                </div>
              ) : (
                <div className="rounded-xl bg-amber-50 p-4 ring-1 ring-amber-200">
                  <p className="text-sm text-amber-900">
                    Submit <strong>{form.marks}</strong> out of {info.maxMarks}? After submitting, the marks cannot be changed and this link stops working.
                  </p>
                  <div className="mt-3 flex gap-3">
                    <Button onClick={submitFinal} loading={busy}>
                      Yes, submit
                    </Button>
                    <Button variant="ghost" onClick={() => setConfirming(false)}>
                      Go back
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
