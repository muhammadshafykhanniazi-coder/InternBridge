import { useEffect, useState } from 'react';
import { api } from '../api/client.js';

// <img src="/api/..."> cannot send our login token, so we download the picture
// with axios (which adds the token) and give the <img> a temporary blob: URL.
export function useBlobUrl(path, version) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    if (!path) {
      setUrl(null);
      return undefined;
    }
    let alive = true;
    let objectUrl = null;
    api
      .get(path, { responseType: 'blob' })
      .then(({ data }) => {
        if (!alive) return;
        objectUrl = URL.createObjectURL(data);
        setUrl(objectUrl);
      })
      .catch(() => alive && setUrl(null));
    return () => {
      alive = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [path, version]);
  return url;
}

// Opens a protected file (PDF etc.) in a new tab.
export async function openProtectedFile(path) {
  const { data } = await api.get(path, { responseType: 'blob' });
  const url = URL.createObjectURL(data);
  window.open(url, '_blank', 'noopener');
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
