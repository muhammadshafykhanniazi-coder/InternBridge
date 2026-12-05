import { useCallback, useEffect, useState } from 'react';
import { api, errorMessage } from '../api/client.js';

// Loads one API path and gives { data, error, loading, reload }.
// Pass null as the path to skip loading (for example, when the user lacks the permission).
export function useFetch(path, params) {
  const key = JSON.stringify(params ?? {});
  const [state, setState] = useState({ data: null, error: '', loading: Boolean(path) });

  const reload = useCallback(async () => {
    if (!path) return;
    setState((s) => ({ ...s, loading: true, error: '' }));
    try {
      const { data } = await api.get(path, { params: JSON.parse(key) });
      setState({ data, error: '', loading: false });
    } catch (err) {
      setState({ data: null, error: errorMessage(err), loading: false });
    }
  }, [path, key]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { ...state, reload };
}
