import { useCallback, useEffect, useRef, useState } from 'react';
import { onDataChange } from '@/services/api.js';

/**
 * Loads data and keeps it fresh. The first load shows `loading`; later refreshes
 * swap the data in place, so the screen never flashes back to a skeleton.
 */
export function useApi(fetcher, deps = []) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const ref = useRef(fetcher);
  const run = useRef(0);
  ref.current = fetcher;

  const load = useCallback(async () => {
    const id = ++run.current;
    try {
      const data = await ref.current();
      if (id === run.current) setState({ data, error: null, loading: false });
    } catch (error) {
      if (id === run.current) setState((s) => ({ ...s, error, loading: false }));
    }
  }, []);

  useEffect(() => {
    load();
    const off = onDataChange(load);
    return () => {
      run.current++;
      off();
    };
  }, [load, ...deps]);

  return { ...state, reload: load };
}
