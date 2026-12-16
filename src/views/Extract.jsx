import { useEffect, useState } from 'react';
import { CAPABILITIES } from '../../shared/capabilities.js';

const SAMPLE = `Priya reviewed 60 chatbot transcripts last month and flagged 25 cases where the assistant gave a wrong refund policy. She rewrote 40 macros in the knowledge base and built a small SQL dashboard to track repeat contacts. She completed an internal KYC SOP refresher and handles escalated complaints from high-value customers.`;
const label = (id) => CAPABILITIES.find((c) => c.id === id)?.label ?? id;

export default function Extract() {
  const [text, setText] = useState(SAMPLE);
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [live, setLive] = useState(null);

  useEffect(() => {
    fetch('/api/health').then((r) => r.json()).then((j) => setLive(j.live)).catch(() => setLive(null));
  }, []);

  async function run() {
    setBusy(true); setErr(''); setRes(null);
    try {
      const r = await fetch('/api/extract', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || 'Request failed');
      setRes(j);
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  }

  return (
    <section>
      <h2>Turn a manager note into capability evidence</h2>
      <p className="lead">
        The one live AI step in this prototype. It reads free text and returns evidence by capability, with a verbatim
        quote. It never infers potential or personality.
      </p>
      <div className={`banner ${live ? 'ok' : 'warn'}`}>
        {live === null ? 'API not reachable. Start the server with npm run dev.' :
          live ? 'Live Claude call is ON (key found on the server).' : 'No API key set. Running the offline keyword matcher. Add ANTHROPIC_API_KEY to .env for the live call.'}
      </div>
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={6} maxLength={4000} />
      <button className="primary" onClick={run} disabled={busy || !text.trim()}>{busy ? 'Extracting...' : 'Extract evidence'}</button>
      {err && <div className="banner stop">{err}</div>}
      {res && (
        <div className="panel">
          <h3>Result <span className={`chip ${res.mode === 'live' ? 'st-new' : 'st-stable'}`}>{res.mode === 'live' ? 'Live (Claude)' : 'Offline matcher'}</span></h3>
          {res.warning && <div className="banner warn">{res.warning}</div>}
          {res.evidence.length === 0 ? <p>No capability evidence found in this note.</p> : (
            <ul className="evlist">
              {res.evidence.map((e, i) => (
                <li key={i}>
                  <span className={`cell ${e.level === 'demonstrated' ? 'lv-d' : e.level === 'partial' ? 'lv-p' : 'lv-n'}`}>{e.level}</span> <b>{label(e.capability_id)}</b>
                  <small>&ldquo;{e.quote}&rdquo;</small>
                  <small>{e.reasoning}</small>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
