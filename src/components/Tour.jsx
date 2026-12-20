import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Compass, X, ChevronLeft, ChevronRight, MousePointerClick, BookOpen, Cpu, Activity, Server, Monitor, Sparkles, Database, ShieldCheck, Loader2, CheckCircle2, XCircle, Radio, PlayCircle, UserRound } from 'lucide-react';
import { STEPS, CHAPTERS, explain } from '../tour/steps.js';
import { useTrace } from '../lib/trace.js';
import { useApp } from './Shell.jsx';
import { cx } from '../lib/ui.jsx';

const TourCtx = createContext(null);
const NO_TOUR = { open: false, i: 0, setI: () => {}, start: () => {}, close: () => {} };
export const useTour = () => useContext(TourCtx) ?? NO_TOUR; // safe outside the provider (e.g. during hot reload)
const KEY = 'vk-tour';
const PERSONA = { hr: 'Head of HR', manager: 'Line manager', employee: 'Employee' };

function findTarget(t) {
  if (!t) return null;
  const els = Array.from(document.querySelectorAll(t.sel)).filter((el) =>
    !el.closest('[data-tour-panel]') && el.getClientRects().length > 0 && el.textContent.includes(t.text));
  if (!els.length) return null;
  let el = els.reduce((a, b) => (b.textContent.length < a.textContent.length ? b : a)); // innermost match
  for (let k = 0; k < (t.up ?? 0) && el.parentElement; k++) el = el.parentElement; // widen to a container
  return el;
}

export function TourProvider({ children }) {
  const saved = (() => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } })();
  const [open, setOpen] = useState(Boolean(saved.open));
  const [i, setI] = useState(Math.min(saved.i ?? 0, STEPS.length - 1));
  const { search } = useLocation();
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify({ open, i })); }, [open, i]);
  useEffect(() => { if (new URLSearchParams(search).get('tour') === '1') { setI(0); setOpen(true); } }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const start = useCallback((at = 0) => { setI(at); setOpen(true); localStorage.setItem('vk-tour-seen', '1'); }, []);
  const value = useMemo(() => ({ open, i, setI, start, close: () => setOpen(false) }), [open, i, start]);
  return <TourCtx.Provider value={value}>{children}</TourCtx.Provider>;
}

// Dims the page around the element the step is about, without blocking clicks.
function Spotlight({ target }) {
  const [rect, setRect] = useState(null);
  useEffect(() => {
    if (!target) { setRect(null); return undefined; }
    let alive = true;
    const tick = () => {
      if (!alive) return;
      const el = findTarget(target);
      const r = el?.getBoundingClientRect();
      setRect((old) => (r && (!old || Math.abs(old.top - r.top) + Math.abs(old.left - r.left) + Math.abs(old.width - r.width) + Math.abs(old.height - r.height) > 1) ? { top: r.top, left: r.left, width: r.width, height: r.height } : r ? old : null));
    };
    tick();
    const id = setInterval(tick, 200);
    return () => { alive = false; clearInterval(id); };
  }, [target]);
  if (!rect) return null;
  const pad = 6;
  return (
    <div aria-hidden className="pointer-events-none fixed z-[60] rounded-xl ring-2 ring-brand-500 transition-all duration-300 ease-out"
      style={{ top: rect.top - pad, left: rect.left - pad, width: rect.width + pad * 2, height: rect.height + pad * 2, boxShadow: '0 0 0 9999px rgba(15, 23, 42, 0.28)' }}>
      <span className="absolute -inset-1.5 animate-pulse rounded-2xl ring-4 ring-brand-400/40" />
    </div>
  );
}

const Code = ({ children }) => <code className="rounded bg-zinc-100 px-1 py-px font-mono text-[11px] text-ink">{children}</code>;
const METHOD = { GET: 'bg-sky-50 text-sky-800 ring-sky-200', POST: 'bg-violet-50 text-violet-800 ring-violet-200' };

function Section({ icon: Icon, title, children }) {
  return (
    <section className="space-y-1.5">
      <h4 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-ink-2"><Icon size={12} />{title}</h4>
      {children}
    </section>
  );
}
const Bullets = ({ items }) => <ul className="space-y-1.5 text-[12.5px] leading-relaxed text-ink">{items.map((x, k) => <li key={k} className="flex gap-2"><span className="mt-[7px] size-1 shrink-0 rounded-full bg-zinc-400" /><span>{x}</span></li>)}</ul>;

function Hood({ hood }) {
  if (!hood) return <p className="text-[12.5px] text-ink-2">Nothing extra runs on this step.</p>;
  return (
    <div className="space-y-5">
      {hood.frontend && <Section icon={Monitor} title="Frontend"><Bullets items={hood.frontend} /></Section>}
      {hood.backend && (
        <Section icon={Server} title="Backend">
          <div className="space-y-2">{hood.backend.map((b) => (
            <div key={b.method + b.path} className="rounded-lg border border-line p-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className={cx('rounded px-1.5 py-px font-mono text-[10.5px] font-semibold ring-1 ring-inset', METHOD[b.method])}>{b.method}</span>
                <Code>{b.path}</Code>
              </div>
              <div className="mt-1 font-mono text-[10.5px] text-ink-2">{b.handler}</div>
              <p className="mt-1 text-[12.5px] leading-relaxed text-ink">{b.does}</p>
            </div>
          ))}</div>
        </Section>
      )}
      {hood.ai && <Section icon={Sparkles} title="AI"><Bullets items={hood.ai} /></Section>}
      {hood.data && <Section icon={Database} title="Data and logic"><Bullets items={hood.data} /></Section>}
      {hood.guardrails && <Section icon={ShieldCheck} title="Guardrails"><Bullets items={hood.guardrails} /></Section>}
    </div>
  );
}

function TraceRow({ e, fresh }) {
  const meta = e.meta;
  const live = meta?.mode === 'live';
  return (
    <li className={cx('rounded-lg border p-2.5 transition-colors', fresh ? 'border-brand-200 bg-brand-50/40' : 'border-line')}>
      <div className="flex items-center gap-1.5">
        <span className={cx('rounded px-1.5 py-px font-mono text-[10px] font-semibold ring-1 ring-inset', METHOD[e.method] ?? METHOD.GET)}>{e.method}</span>
        <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-ink">{e.path}</span>
        {e.state === 'pending' || e.state === 'streaming' ? <Loader2 size={13} className="animate-spin text-brand-600" /> : e.state === 'error' ? <XCircle size={13} className="text-critical" /> : <CheckCircle2 size={13} className="text-good" />}
        <span className="tnum text-[10.5px] text-ink-2">{e.status ?? ''}{e.ms != null ? ` · ${e.ms < 1000 ? `${e.ms}ms` : `${(e.ms / 1000).toFixed(1)}s`}` : ''}</span>
      </div>
      {explain(e.method, e.path) && <p className="mt-1 text-[11.5px] text-ink-2">{explain(e.method, e.path)}</p>}
      {meta && (
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10.5px]">
          <span className={cx('inline-flex items-center gap-1 rounded px-1.5 py-px font-medium ring-1 ring-inset', live ? 'bg-brand-50 text-brand-700 ring-brand-200' : 'bg-zinc-100 text-zinc-700 ring-zinc-200')}>
            <Sparkles size={10} />{live ? `Live · ${meta.provider ?? meta.providers?.join(' + ')}` : 'Offline fallback'}</span>
          {meta.model && <span className="font-mono text-ink-2">{meta.model}</span>}
          {meta.calls != null && <span className="tnum text-ink-2">{meta.liveCalls}/{meta.calls} AI calls</span>}
          {(meta.inputTokens ?? 0) > 0 && <span className="tnum text-ink-2">{(meta.inputTokens + meta.outputTokens).toLocaleString()} tokens</span>}
          {meta.fallbacks?.length > 0 && <span className="text-amber-700">{meta.fallbacks.length} fallback{meta.fallbacks.length > 1 ? 's' : ''}</span>}
        </div>
      )}
      {e.events?.length > 0 && (
        <ol className="mt-1.5 space-y-0.5 text-[11px] text-ink-2">{e.events.map((ev) => (
          <li key={ev.id} className="flex items-center gap-1.5"><CheckCircle2 size={11} className={ev.status === 'done' ? 'text-good' : 'text-critical'} /><span className="text-ink">{ev.id}</span><span className="tnum">{(ev.ms / 1000).toFixed(1)}s</span><span>{ev.providers.join(' + ')}</span></li>
        ))}</ol>
      )}
      {(e.body || e.preview) && (
        <details className="mt-1.5 text-[11px]">
          <summary className="cursor-pointer text-ink-2 hover:text-ink">{e.summary ? `Response: ${e.summary}` : 'Request and response'}</summary>
          {e.body && <><div className="mt-1.5 text-[10px] font-semibold uppercase tracking-wide text-ink-2">Sent</div><pre className="mt-0.5 max-h-32 overflow-auto rounded bg-zinc-50 p-2 font-mono text-[10.5px] text-ink">{JSON.stringify(e.body, null, 1).slice(0, 600)}</pre></>}
          {e.preview && <><div className="mt-1.5 text-[10px] font-semibold uppercase tracking-wide text-ink-2">Received</div><pre className="mt-0.5 max-h-48 overflow-auto rounded bg-zinc-50 p-2 font-mono text-[10.5px] text-ink">{e.preview}</pre></>}
        </details>
      )}
    </li>
  );
}

export function TourPanel() {
  const tour = useTour();
  const { setPersona, persona, personas } = useApp();
  const navigate = useNavigate();
  const loc = useLocation();
  const trace = useTrace();
  const [tab, setTab] = useState('story');
  const [clicked, setClicked] = useState(false);
  const stepStart = useRef(Date.now());
  const step = STEPS[tour.i];

  // Entering a step: switch persona, go to its page, scroll the target into view.
  useEffect(() => {
    if (!tour.open) return undefined;
    stepStart.current = Date.now();
    setClicked(false);
    if (step.persona && step.persona !== persona) setPersona(step.persona);
    if (step.route && `${loc.pathname}${loc.search}` !== step.route) navigate(step.route);
    const t = setTimeout(() => findTarget(step.target)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 450);
    return () => clearTimeout(t);
  }, [tour.i, tour.open]); // eslint-disable-line react-hooks/exhaustive-deps

  const go = useCallback((d) => tour.setI((x) => Math.max(0, Math.min(STEPS.length - 1, x + d))), [tour]);
  useEffect(() => {
    if (!tour.open) return undefined;
    const onKey = (e) => {
      if (/input|textarea|select/i.test(e.target.tagName) || e.target.isContentEditable) return;
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tour.open, go]);

  if (!tour.open) return null;
  const chapter = CHAPTERS.find((c) => c.id === step.chapter);
  const clickTarget = step.showTarget ?? step.target;
  const showMe = () => {
    const el = findTarget(clickTarget);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => { el.click(); setClicked(true); }, 350);
  };
  const fresh = trace.filter((e) => e.at >= stepStart.current);
  const who = step.persona === 'employee' ? personas?.employee?.name : step.persona === 'manager' ? personas?.manager?.name : null;

  return (
    <>
      <Spotlight target={step.target} />
      <aside data-tour-panel className="fixed inset-x-0 bottom-0 z-[70] flex h-[52vh] flex-col border-t border-line bg-white shadow-2xl lg:inset-x-auto lg:right-0 lg:top-0 lg:h-screen lg:w-[400px] lg:border-l lg:border-t-0">
        <header className="border-b border-line px-5 pb-3 pt-4">
          <div className="flex items-center gap-2">
            <span className="grid size-7 place-items-center rounded-lg bg-brand-600 text-white"><Compass size={15} /></span>
            <div className="min-w-0 flex-1 leading-tight">
              <div className="text-[11px] font-medium uppercase tracking-wide text-brand-700">Guided tour · {chapter?.label}</div>
              <div className="tnum text-[11px] text-ink-2">Step {tour.i + 1} of {STEPS.length}</div>
            </div>
            <select aria-label="Jump to chapter" className="h-7 rounded-md border border-line bg-white px-1.5 text-[11.5px] text-ink-2" value={step.chapter}
              onChange={(e) => tour.setI(STEPS.findIndex((s) => s.chapter === e.target.value))}>
              {CHAPTERS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
            <button className="btn-ghost size-7 p-0" onClick={tour.close} aria-label="Close tour"><X size={15} /></button>
          </div>
          <div className="mt-3 flex gap-0.5">{STEPS.map((s, k) => (
            <button key={s.id} onClick={() => tour.setI(k)} aria-label={`Step ${k + 1}: ${s.title}`}
              className={cx('h-1 flex-1 rounded-full transition-colors', k < tour.i ? 'bg-brand-300' : k === tour.i ? 'bg-brand-600' : 'bg-zinc-200 hover:bg-zinc-300')} />
          ))}</div>
          <h3 className="mt-3 text-[17px] font-semibold tracking-tight text-ink">{step.title}</h3>
          <div className="mt-1 inline-flex items-center gap-1.5 text-[11.5px] text-ink-2"><UserRound size={12} />You are: <span className="font-medium text-ink">{PERSONA[step.persona]}{who ? ` (${who})` : ''}</span></div>
          <div className="mt-3 flex rounded-lg bg-zinc-100 p-0.5 text-[12px] font-medium">
            {[['story', 'What’s happening', BookOpen], ['hood', 'Under the hood', Cpu], ['trace', 'Live backend', Activity]].map(([id, label, Icon]) => (
              <button key={id} onClick={() => setTab(id)} className={cx('flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-1.5 transition-colors', tab === id ? 'bg-white text-ink shadow-sm' : 'text-ink-2 hover:text-ink')}>
                <Icon size={13} />{label}{id === 'trace' && fresh.length > 0 && <span className="tnum rounded-full bg-brand-600 px-1.5 text-[10px] text-white">{fresh.length}</span>}
              </button>
            ))}
          </div>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-4" key={`${tour.i}-${tab}`}>
          <div className="fade-up">
            {tab === 'story' && (
              <div className="space-y-4">
                <div className="space-y-2.5 text-[13.5px] leading-relaxed text-ink">{step.story.map((p, k) => <p key={k}>{p}</p>)}</div>
                <div className="rounded-xl border border-brand-200 bg-brand-50/50 p-3.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-brand-700"><MousePointerClick size={13} />Your move</div>
                  <p className="mt-1 text-[13px] leading-relaxed text-ink">{step.action}</p>
                  {step.show && clickTarget && (
                    <button className="btn-primary btn-sm mt-2.5" onClick={showMe}>
                      {clicked ? <CheckCircle2 size={13} /> : <PlayCircle size={13} />}{clicked ? 'Done. Look at the page' : 'Show me (do the click)'}
                    </button>
                  )}
                </div>
                {step.output && (
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-ink-2">What you get</div>
                    <p className="mt-1 text-[13px] leading-relaxed text-ink">{step.output}</p>
                  </div>
                )}
                {fresh.length > 0 && (
                  <button onClick={() => setTab('trace')} className="flex w-full items-center gap-2 rounded-lg border border-line px-3 py-2 text-left text-[12px] text-ink-2 hover:bg-zinc-50">
                    <Radio size={13} className="text-brand-600" />{fresh.length} backend call{fresh.length > 1 ? 's' : ''} on this step. See them live<ChevronRight size={13} className="ml-auto" />
                  </button>
                )}
              </div>
            )}
            {tab === 'hood' && <Hood hood={step.hood} />}
            {tab === 'trace' && (
              <div className="space-y-3">
                <p className="text-[12px] leading-relaxed text-ink-2">Every request this browser sends to the VEKTOR server, as it happens. Calls from this step are highlighted. Open one to see what was sent and what came back.</p>
                {trace.length === 0 ? <p className="text-[12.5px] text-ink-2">No calls yet. Use the page and they appear here.</p> : (
                  <ul className="space-y-2">{trace.slice(0, 25).map((e) => <TraceRow key={e.id} e={e} fresh={e.at >= stepStart.current} />)}</ul>
                )}
              </div>
            )}
          </div>
        </div>

        <footer className="flex items-center gap-2 border-t border-line px-5 py-3">
          <button className="btn-secondary btn-sm" onClick={() => go(-1)} disabled={tour.i === 0}><ChevronLeft size={14} />Back</button>
          <div className="flex flex-1 justify-center">
            {step.show && clickTarget ? (
              <button className="btn-secondary btn-sm border-brand-200 text-brand-700" onClick={showMe}>
                {clicked ? <CheckCircle2 size={13} /> : <PlayCircle size={13} />}{clicked ? 'Done' : 'Show me'}
              </button>
            ) : <span className="hidden text-[11px] text-ink-2 sm:block">← → keys work too</span>}
          </div>
          {tour.i < STEPS.length - 1
            ? <button className="btn-primary btn-sm ml-auto" onClick={() => go(1)}>Next<ChevronRight size={14} /></button>
            : <button className="btn-primary btn-sm ml-auto" onClick={tour.close}>Finish tour</button>}
        </footer>
      </aside>
    </>
  );
}

export function TourButton() {
  const tour = useTour();
  return (
    <button className={cx('btn-sm h-8', tour.open ? 'btn-primary' : 'btn-secondary')} onClick={() => (tour.open ? tour.close() : tour.start(tour.i))}>
      <Compass size={14} /><span className="hidden md:inline">Guided tour</span>
    </button>
  );
}

// First visit: a small invitation to take the tour.
export function TourNudge() {
  const tour = useTour();
  const [seen, setSeen] = useState(() => Boolean(localStorage.getItem('vk-tour-seen')));
  if (seen || tour.open) return null;
  const dismiss = () => { localStorage.setItem('vk-tour-seen', '1'); setSeen(true); };
  return (
    <div className="fade-up fixed bottom-5 right-5 z-[65] w-[320px] rounded-2xl border border-line bg-white p-4 shadow-2xl">
      <div className="flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-600 text-white"><Compass size={18} /></span>
        <div className="min-w-0">
          <div className="text-[14px] font-semibold text-ink">New here? Take the guided tour</div>
          <p className="mt-0.5 text-[12.5px] leading-relaxed text-ink-2">About 10 minutes. It walks you through each screen and shows what the frontend, backend and AI are doing.</p>
          <div className="mt-3 flex gap-2">
            <button className="btn-primary btn-sm" onClick={() => tour.start(0)}><PlayCircle size={13} />Start tour</button>
            <button className="btn-ghost btn-sm" onClick={dismiss}>Not now</button>
          </div>
        </div>
      </div>
    </div>
  );
}
