import { useEffect, useState } from 'react';
import { api, errorMessage } from '../api/client.js';

// <img src="/api/..."> or <iframe src="/api/..."> cannot send our login token, so we download the
// file with axios (which adds the token) and use a temporary blob: URL instead.
// Gives { url, type, error, loading }.
export function useProtectedFile(path, version) {
  const [state, setState] = useState({ url: null, type: '', error: '', loading: Boolean(path) });
  useEffect(() => {
    if (!path) {
      setState({ url: null, type: '', error: '', loading: false });
      return undefined;
    }
    let alive = true;
    let objectUrl = null;
    setState({ url: null, type: '', error: '', loading: true });
    api
      .get(path, { responseType: 'blob' })
      .then(({ data }) => {
        if (!alive) return;
        objectUrl = URL.createObjectURL(data);
        setState({ url: objectUrl, type: data.type ?? '', error: '', loading: false });
      })
      .catch((err) => alive && setState({ url: null, type: '', error: errorMessage(err), loading: false }));
    return () => {
      alive = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [path, version]);
  return state;
}

// Just the URL (for pictures: profile photo, opportunity poster).
export function useBlobUrl(path, version) {
  return useProtectedFile(path, version).url;
}

// Opens a protected file (PDF etc.) in a new tab.
// The tab is opened FIRST, while the click is still fresh, so the browser's pop-up blocker allows it;
// then the file is downloaded and shown in it.
export async function openProtectedFile(path) {
  const tab = window.open('', '_blank');
  try {
    const { data } = await api.get(path, { responseType: 'blob' });
    const url = URL.createObjectURL(data);
    if (tab) tab.location.href = url;
    else window.location.assign(url); // pop-ups fully blocked: open it in this tab
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (err) {
    tab?.close();
    throw err;
  }
}

// Saves a protected file to the Downloads folder with its original name.
export async function downloadProtectedFile(path, fileName) {
  const { data } = await api.get(path, { responseType: 'blob' });
  const url = URL.createObjectURL(data);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName || 'document';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
