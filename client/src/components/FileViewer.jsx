import { useState } from 'react';
import { Download, ExternalLink, FileText } from 'lucide-react';
import { errorMessage } from '../api/client.js';
import { downloadProtectedFile, openProtectedFile, useProtectedFile } from '../hooks/useBlobUrl.js';
import Button from './ui/Button.jsx';
import Alert from './ui/Alert.jsx';
import { Spinner } from './ui/Spinner.jsx';

// Shows a student's uploaded file right inside the page (PDF or picture),
// with buttons to open it in a new tab or download it.
// The server only sends the file to people allowed to see it (login, permission, scope).
export default function FileViewer({ path, file, title = 'Attached file' }) {
  const { url, type, error, loading } = useProtectedFile(path, file?.key);
  const [actionError, setActionError] = useState('');
  const isPdf = (type || file?.mimeType) === 'application/pdf';
  const isImage = (type || file?.mimeType || '').startsWith('image/');

  async function run(action) {
    setActionError('');
    try {
      await action();
    } catch (err) {
      setActionError(errorMessage(err));
    }
  }

  return (
    <section aria-label={title} className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-100">
          <FileText className="h-4 w-4 text-accent" /> {title}: <span className="font-normal text-muted">{file.originalName}</span>
        </h3>
        <div className="flex gap-2">
          <Button variant="secondary" className="px-3 py-1.5 text-xs" onClick={() => run(() => openProtectedFile(path))}>
            <ExternalLink className="h-3.5 w-3.5" /> Open in new tab
          </Button>
          <Button variant="secondary" className="px-3 py-1.5 text-xs" onClick={() => run(() => downloadProtectedFile(path, file.originalName))}>
            <Download className="h-3.5 w-3.5" /> Download
          </Button>
        </div>
      </div>
      {loading && (
        <div className="flex justify-center rounded-xl border border-line/60 p-8">
          <Spinner />
        </div>
      )}
      {error && <Alert tone="error">Could not load the file: {error}</Alert>}
      {actionError && <Alert tone="error">{actionError}</Alert>}
      {url && isPdf && <iframe title={`${title} preview`} src={url} className="h-[28rem] w-full rounded-xl border border-line/60 bg-white" />}
      {url && isImage && <img src={url} alt={`${title} preview`} className="max-h-[28rem] w-full rounded-xl border border-line/60 object-contain" />}
      {url && !isPdf && !isImage && <p className="text-sm text-muted">This file type cannot be shown here. Use Open or Download.</p>}
    </section>
  );
}
