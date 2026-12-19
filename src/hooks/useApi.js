import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api/client';

// Loads `path` (with `query`) on mount and whenever they change.
// Returns { data, error, loading, reload }. Pass path = null to skip.
export default function useApi(path, query) {
  const [state, setState] = useState({ data: null, error: null, loading: Boolean(path) });
  const key = path ? `${path}?${JSON.stringify(query ?? {})}` : null;
  const latest = useRef(0);

  const load = useCallback(async () => {
    if (!path) return;
    const id = ++latest.current;
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await api(path, { query });
      if (id === latest.current) setState({ data, error: null, loading: false });
    } catch (error) {
      if (id === latest.current) setState((s) => ({ ...s, error, loading: false }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    load();
  }, [load]);

  return { ...state, reload: load };
}

// Like useApi, but for lists: the API returns at most 100 rows per request, so this keeps
// requesting the next pages and joins them. Tables then show (and paginate / filter) every row.
export function useApiAll(path, query) {
  const [state, setState] = useState({ data: null, error: null, loading: Boolean(path) });
  const key = path ? `${path}?${JSON.stringify(query ?? {})}` : null;
  const latest = useRef(0);

  const load = useCallback(async () => {
    if (!path) return;
    const id = ++latest.current;
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const first = await api(path, { query: { ...query, limit: 100, page: 1 } });
      const listKey = Object.keys(first).find((k) => Array.isArray(first[k]));
      const totalPages = first.pagination?.totalPages ?? 1;
      let data = first;
      if (listKey && totalPages > 1) {
        const rest = await Promise.all(
          Array.from({ length: totalPages - 1 }, (_, i) => api(path, { query: { ...query, limit: 100, page: i + 2 } }))
        );
        data = { ...first, [listKey]: [...first[listKey], ...rest.flatMap((r) => r[listKey] ?? [])] };
      }
      if (id === latest.current) setState({ data, error: null, loading: false });
    } catch (error) {
      if (id === latest.current) setState((s) => ({ ...s, error, loading: false }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    load();
  }, [load]);

  return { ...state, reload: load };
}
