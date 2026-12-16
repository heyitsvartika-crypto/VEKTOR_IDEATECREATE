import { useEffect, useMemo, useState } from 'react';
import { RotateCcw, Clock, FileText, AlertTriangle, ListChecks, SlidersHorizontal } from 'lucide-react';
import { FIELDS, compute } from '../../shared/cost.js';
import { api, usePipeline, inr, inrShort } from '../lib/api.js';
import { Card, AiButton, AiMeta, Badge, Skeleton, Callout, Tip, cx } from '../lib/ui.jsx';

const REC = {
  internal: { label: 'Develop internally', tone: 'good' },
  external: { label: 'Hire externally', tone: 'serious' },
  hybrid: { label: 'Hybrid', tone: 'blue' },
  'not enough evidence': { label: 'Not enough evidence', tone: 'warn' },
};

function Side({ title, color, data, max, better }) {
  return (
    <div className="rounded-xl border border-line p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-medium text-ink"><span className="size-2.5 rounded-sm" style={{ background: color }} />{title}</div>
        {better && <Badge tone="good">Lower expected cost</Badge>}
      </div>
      <div className="mt-2 text-[28px] font-semibold tracking-tight text-ink">{inrShort(data.total)}</div>
      <div className="flex items-center gap-1 text-xs text-ink-2"><Clock size={12} /> <span className="tnum">{data.timeToProductive.toFixed(1)}</span> months to productive</div>
      <div className="mt-4 space-y-2">
        {data.lines.map((l) => (
          <div key={l.label}>
            <div className="flex justify-between text-xs"><span className="text-ink-2">{l.label}</span><span className="tnum text-ink">{inr(l.value)}</span></div>
            <div className="mt-1 h-1.5 rounded-full bg-zinc-100"><div className="h-full rounded-full" style={{ width: `${(l.value / max) * 100}%`, background: color }} /></div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function DecisionPanel({ role }) {
  const [defaults, setDefaults] = useState(null);
  const [a, setA] = useState(null);
  const [showInputs, setShowInputs] = useState(false);
  const memo = usePipeline('/ai/decision-memo');
  useEffect(() => {
    setDefaults(null); memo.reset();
    api(`/cost/${role.id}`).then((r) => { setDefaults(r.defaults); setA(r.defaults); });
  }, [role.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const res = useMemo(() => (a ? compute(a) : null), [a]);
  if (!a || !res) return <Skeleton className="h-96" />;

  const max = Math.max(...res.internal.lines.map((l) => l.value), ...res.external.lines.map((l) => l.value));
  const perSeatSaving = res.external.total - res.internal.total;
  const changed = defaults && FIELDS.some((f) => a[f.key] !== defaults[f.key]);
  const groups = [...new Set(FIELDS.map((f) => f.group))];

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-5">
      <div className="space-y-5 xl:col-span-3">
        <Card title={`Cost per seat: ${role.title}`} subtitle="Expected cost to reach productive capability. Every input is an assumption you can change."
          actions={<><button className="btn-secondary btn-sm" onClick={() => setShowInputs((s) => !s)}><SlidersHorizontal size={13} /> {showInputs ? 'Hide' : 'Edit'} assumptions</button>{changed && <button className="btn-ghost btn-sm" onClick={() => setA(defaults)}><RotateCcw size={13} /> Reset</button>}</>}>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Side title="Internal transition" color="var(--color-s1)" data={res.internal} max={max} better={res.internal.total < res.external.total} />
            <Side title="External hire" color="var(--color-s2)" data={res.external} max={max} better={res.external.total <= res.internal.total} />
          </div>
          <div className={cx('mt-4 rounded-lg px-4 py-3 text-sm', perSeatSaving > 0 ? 'bg-emerald-50 text-good-ink' : 'bg-orange-50 text-orange-900')}>
            {perSeatSaving > 0
              ? <>Internal is <b>{inrShort(perSeatSaving)}</b> cheaper per seat, <b>{inrShort(perSeatSaving * role.seats)}</b> across {role.seats} seats, and <b>{(res.external.timeToProductive - res.internal.timeToProductive).toFixed(1)} months</b> {res.external.timeToProductive > res.internal.timeToProductive ? 'faster' : 'slower'}.</>
              : <>External is <b>{inrShort(-perSeatSaving)}</b> cheaper per seat under these assumptions.</>}
            <span className="ml-1 text-xs opacity-80">Internal total includes the expected cost of hiring externally if the transition fails.</span>
          </div>
          {showInputs && (
            <div className="mt-5 grid grid-cols-1 gap-x-6 gap-y-4 border-t border-line pt-5 md:grid-cols-2 fade-up">
              {groups.map((g) => (
                <div key={g} className={g === 'Shared' ? 'md:col-span-2' : ''}>
                  <div className="label mb-2">{g}</div>
                  <div className="space-y-2">
                    {FIELDS.filter((f) => f.group === g).map((f) => (
                      <label key={f.key} className="grid grid-cols-[1fr_120px] items-center gap-3 text-xs text-ink-2">
                        <span>{f.label}</span>
                        <input type="number" className={cx('input h-8 text-right tnum', a[f.key] !== defaults[f.key] && 'border-brand-500 bg-brand-50/40')} value={a[f.key]}
                          onChange={(e) => setA({ ...a, [f.key]: e.target.value === '' ? 0 : Number(e.target.value) })} />
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
        <Callout tone="info" title="Where the defaults come from">Training cost and development time are built from this role's actual capability gaps. The 25% failure rate and 20% mis-hire rate are practitioner estimates from interviews, not measurements. Replace them with your own numbers.</Callout>
      </div>

      <div className="xl:col-span-2">
        <Card title="Decision memo" subtitle="A one-page brief for the decision workshop. Advisory: a person decides."
          actions={<AiButton running={memo.running} onClick={() => memo.run({ roleId: role.id, assumptions: a })}>{memo.result ? 'Rewrite' : 'Write memo'}</AiButton>}>
          {!memo.result && !memo.running && (
            <div className="grid place-items-center py-10 text-center">
              <FileText size={22} className="text-zinc-300" />
              <p className="mt-2 max-w-xs text-xs text-ink-2">Uses the evidence counts, willingness, manager stance and the cost model above. Candidates are referred to by count, never by name.</p>
            </div>
          )}
          {memo.running && <div className="space-y-2.5"><Skeleton className="h-6 w-40" /><Skeleton className="h-4" /><Skeleton className="h-4 w-5/6" /><Skeleton className="h-24" /><Skeleton className="h-16" /></div>}
          {memo.error && <div className="text-sm text-critical">{memo.error.message}</div>}
          {memo.result && !memo.running && (
            <div className="space-y-4 fade-up">
              <AiMeta meta={memo.meta} />
              <div><Badge tone={REC[memo.result.recommendation].tone} className="text-xs">Recommendation: {REC[memo.result.recommendation].label}</Badge></div>
              <p className="text-[15px] font-medium leading-snug text-ink">{memo.result.headline}</p>
              <ul className="space-y-1.5">{memo.result.reasoning.map((r, i) => <li key={i} className="flex gap-2 text-[13px] text-ink-2"><span className="mt-2 size-1 shrink-0 rounded-full bg-zinc-400" />{r}</li>)}</ul>
              <div>
                <div className="label mb-1.5 flex items-center gap-1"><AlertTriangle size={11} /> Risks</div>
                <ul className="space-y-1">{memo.result.risks.map((r, i) => <li key={i} className="text-[13px] text-ink-2">{r}</li>)}</ul>
              </div>
              <div>
                <div className="label mb-1.5 flex items-center gap-1"><ListChecks size={11} /> Next steps</div>
                <ol className="list-decimal space-y-1 pl-4">{memo.result.next_steps.map((r, i) => <li key={i} className="text-[13px] text-ink-2">{r}</li>)}</ol>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <span className="text-[11px] text-ink-2">Check first:</span>
                {memo.result.assumptions_to_check.map((x, i) => <Tip key={i} content="Change it under Edit assumptions, then rewrite the memo."><span><Badge tone="warn">{x}</Badge></span></Tip>)}
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
