import { useCallback, useEffect, useRef, useState } from 'react';

export async function api(path, options) {
  const res = await fetch(`/api${path}`, {
    ...options,
    headers: { 'content-type': 'application/json', ...(options?.headers ?? {}) },
    body: options?.body ? JSON.stringify(options.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export const post = (path, body) => api(path, { method: 'POST', body });

/** GET with loading/error state. Pass null to skip. */
export function useApi(path) {
  const [state, setState] = useState({ data: null, error: null, loading: Boolean(path), path });
  const tick = useRef(0);
  const load = useCallback(() => {
    if (!path) return;
    const id = ++tick.current;
    setState((s) => ({ ...s, loading: true, error: null, path }));
    api(path)
      .then((data) => id === tick.current && setState({ data, error: null, loading: false, path }))
      .catch((error) => id === tick.current && setState({ data: null, error, loading: false, path }));
  }, [path]);
  useEffect(load, [load]);
  // Until the effect for a new path has run, report loading so callers never see a stale "loaded, no data" state.
  const loading = state.loading || (Boolean(path) && state.path !== path);
  return { data: state.data, error: state.error, loading, reload: load };
}

/** POST runner for AI pipelines: { run, result, meta, running, error } */
export function usePipeline(path) {
  const [state, setState] = useState({ result: null, meta: null, running: false, error: null });
  const run = useCallback(async (body) => {
    setState((s) => ({ ...s, running: true, error: null }));
    try {
      const out = await post(path, body ?? {});
      setState({ result: out.data, meta: out.meta, running: false, error: null });
      return out;
    } catch (error) {
      setState((s) => ({ ...s, running: false, error }));
      return null;
    }
  }, [path]);
  const reset = useCallback(() => setState({ result: null, meta: null, running: false, error: null }), []);
  return { ...state, run, reset };
}

export const inr = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
export const inrShort = (n) => {
  const v = Math.round(n);
  if (Math.abs(v) >= 1e7) return `₹${(v / 1e7).toFixed(2)} Cr`;
  if (Math.abs(v) >= 1e5) return `₹${(v / 1e5).toFixed(1)} L`;
  return inr(v);
};
export const fmtDate = (iso) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
export const fmtTime = (iso) => new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
