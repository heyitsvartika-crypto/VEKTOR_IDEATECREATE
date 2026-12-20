// Live trace of every call the browser makes to the VEKTOR API, for the guided tour's "Live backend" tab.
// It wraps window.fetch once, reads a copy of each response (the page still gets the original), and keeps the last 60.
import { useSyncExternalStore } from 'react';

const MAX = 60;
let entries = [];
const listeners = new Set();
const emit = () => { entries = [...entries]; listeners.forEach((l) => l()); };
const QUIET = ['/api/activity']; // polled every few seconds by the AI pipeline page; would drown the trace

function summarise(data) {
  if (!data || typeof data !== 'object') return null;
  if (Array.isArray(data)) return `${data.length} items`;
  const keys = Object.keys(data);
  return keys.slice(0, 8).join(', ') + (keys.length > 8 ? ` +${keys.length - 8}` : '');
}

export function installTrace() {
  if (typeof window === 'undefined' || window.__vkTrace) return;
  window.__vkTrace = true;
  const orig = window.fetch.bind(window);
  let seq = 0;
  window.fetch = async (input, init = {}) => {
    const url = typeof input === 'string' ? input : input.url;
    const path = url.replace(/^https?:\/\/[^/]+/, '');
    if (!path.startsWith('/api') || QUIET.some((q) => path.startsWith(q))) return orig(input, init);
    const method = (init.method ?? 'GET').toUpperCase();
    let body = null;
    try { body = init.body ? JSON.parse(init.body) : null; } catch { body = null; }
    const e = { id: ++seq, at: Date.now(), method, path, body, status: null, ms: null, state: 'pending' };
    entries = [e, ...entries].slice(0, MAX); emit();
    const t0 = performance.now();
    let res;
    try { res = await orig(input, init); } catch (err) {
      Object.assign(e, { state: 'error', error: err.message, ms: Math.round(performance.now() - t0) }); emit();
      throw err;
    }
    e.status = res.status;
    const type = res.headers.get('content-type') ?? '';
    if (type.includes('ndjson') && res.body) {
      // Streaming (agent workflow): read one branch of the stream, hand the other to the page.
      const [a, b] = res.body.tee();
      e.state = 'streaming'; e.events = []; emit();
      (async () => {
        const reader = b.getReader(); const dec = new TextDecoder(); let buf = '';
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          buf += dec.decode(value, { stream: true });
          let i;
          while ((i = buf.indexOf('\n')) >= 0) {
            const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
            if (!line) continue;
            try {
              const ev = JSON.parse(line);
              if (ev.type === 'step' && ev.status !== 'running') e.events.push({ id: ev.id, status: ev.status, ms: ev.ms, providers: ev.meta?.providers ?? [], calls: ev.meta?.calls ?? 0 });
              if (ev.type === 'done') e.meta = ev.run.meta;
              emit();
            } catch { /* ignore partial line */ }
          }
        }
        Object.assign(e, { state: 'done', ms: Math.round(performance.now() - t0) }); emit();
      })();
      return new Response(a, { status: res.status, statusText: res.statusText, headers: res.headers });
    }
    res.clone().json().then((data) => {
      Object.assign(e, { state: res.ok ? 'done' : 'error', ms: Math.round(performance.now() - t0), meta: data?.meta ?? null, summary: summarise(data?.data ?? data), preview: JSON.stringify(data?.data ?? data, null, 1)?.slice(0, 1400) });
      emit();
    }).catch(() => { Object.assign(e, { state: res.ok ? 'done' : 'error', ms: Math.round(performance.now() - t0) }); emit(); });
    return res;
  };
}

const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l); };
export const useTrace = () => useSyncExternalStore(subscribe, () => entries);
export const clearTrace = () => { entries = []; emit(); };
