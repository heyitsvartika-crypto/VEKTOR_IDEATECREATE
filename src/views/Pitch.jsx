import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, MessageSquareText } from 'lucide-react';
import { SLIDES, STATUS_LABEL } from '../pitch/slides.js';
import { Badge, cx } from '../lib/ui.jsx';

const TONE = { evidenced: 'good', hypothesis: 'warn', 'needs-data': 'serious' };

export default function Pitch() {
  const [i, setI] = useState(0);
  const s = SLIDES[i];

  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest?.('input, textarea, select')) return;
      if (e.key === 'ArrowRight') setI((n) => Math.min(n + 1, SLIDES.length - 1));
      if (e.key === 'ArrowLeft') setI((n) => Math.max(n - 1, 0));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="mx-auto max-w-5xl">
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand-900 via-[#23286b] to-brand-700 p-10 text-white shadow-xl" style={{ minHeight: 440 }}>
        <div className="pointer-events-none absolute -right-24 -top-24 size-80 rounded-full bg-white/5" />
        <div className="pointer-events-none absolute -bottom-32 right-24 size-72 rounded-full bg-white/5" />
        <div className="relative flex items-center justify-between">
          <span className="text-xs font-semibold tracking-[0.18em] text-white/60">VEKTOR</span>
          <div className="flex items-center gap-3">
            <Badge tone={TONE[s.status]}>{STATUS_LABEL[s.status]}</Badge>
            <span className="tnum text-xs text-white/60">{i + 1} / {SLIDES.length}</span>
          </div>
        </div>
        <h2 className="relative mt-10 max-w-3xl text-[34px] font-semibold leading-tight tracking-tight">{s.title}</h2>
        <p className="relative mt-3 max-w-3xl text-lg text-white/75">{s.kicker}</p>
        <ul className="relative mt-8 max-w-3xl space-y-2.5">
          {s.points.map((p, k) => <li key={k} className="flex gap-3 text-[15px] leading-relaxed text-white/90"><span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-white/50" />{p}</li>)}
        </ul>
      </div>

      <div className="mt-4 flex items-center justify-between">
        <button className="btn-secondary" disabled={i === 0} onClick={() => setI(i - 1)}><ChevronLeft size={15} /> Back</button>
        <div className="flex gap-1.5">
          {SLIDES.map((x, k) => <button key={x.id} aria-label={x.title} onClick={() => setI(k)} className={cx('h-1.5 rounded-full transition-all', k === i ? 'w-6 bg-brand-600' : 'w-1.5 bg-zinc-300 hover:bg-zinc-400')} />)}
        </div>
        <button className="btn-primary" disabled={i === SLIDES.length - 1} onClick={() => setI(i + 1)}>Next <ChevronRight size={15} /></button>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="card card-pad md:col-span-2">
          <div className="label mb-1.5 flex items-center gap-1"><MessageSquareText size={11} /> Speaker note</div>
          <p className="text-[13.5px] leading-relaxed text-ink">{s.note}</p>
        </div>
        <div className="card card-pad">
          <div className="label mb-1.5">Sources</div>
          {s.sources.length ? (
            <ul className="space-y-1.5">{s.sources.map((x, k) => <li key={k}><a href={x.url} target="_blank" rel="noreferrer" className="link inline-flex items-start gap-1 text-[13px]">{x.label}<ExternalLink size={11} className="mt-1 shrink-0" /></a></li>)}</ul>
          ) : <p className="text-[13px] text-ink-2">No external source. See the status tag.</p>}
        </div>
      </div>
      <p className="mt-4 text-center text-[11.5px] text-ink-2">Arrow keys move between slides. Edit <code className="rounded bg-zinc-100 px-1">src/pitch/slides.js</code> to change the content.</p>
    </div>
  );
}
