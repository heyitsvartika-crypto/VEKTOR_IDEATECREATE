import { useEffect, useRef, useState } from 'react';
import { Radar, TrendingUp, Network, Route, ShieldAlert, MessageSquareText, Loader2, CheckCircle2, Circle, XCircle, AlertOctagon, AlertTriangle, Info, Check, X, ArrowRight, Sparkles, CloudOff, UserCheck, RotateCcw } from 'lucide-react';
import { api, post, fmtTime } from '../lib/api.js';
import { PageHeader, Card, Badge, Callout, AiButton, Empty, Stat, cx } from '../lib/ui.jsx';

const ICON = { scout: Radar, forecaster: TrendingUp, mapper: Network, planner: Route, challenger: ShieldAlert, communicator: MessageSquareText };
const SEV = {
  high: { tone: 'critical', icon: AlertOctagon, label: 'High' },
  medium: { tone: 'warn', icon: AlertTriangle, label: 'Medium' },
  low: { tone: 'neutral', icon: Info, label: 'Low' },
};
const REC = { internal: 'good', hybrid: 'brand', external: 'serious', 'not enough evidence': 'warn' };
const DIR = { rising: 'brand', stable: 'neutral', declining: 'serious' };
const AUD = { hr_leader: 'HR leader', manager: 'Line manager', employee: 'Employee' };

// Reads the newline-delimited JSON stream from POST /api/agents/run.
async function streamRun(transformationId, onEvent) {
  const res = await fetch('/api/agents/run', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ transformationId }) });
  if (!res.ok || !res.body) throw new Error(`Run failed (${res.status})`);
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim();
      buf = buf.slice(i + 1);
      if (line) onEvent(JSON.parse(line));
    }
  }
}

function CallMeta({ meta }) {
  if (!meta) return null;
  const live = meta.mode === 'live';
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-2">
      <Badge tone={live ? 'brand' : 'neutral'} icon={live ? Sparkles : CloudOff}>{live ? `Live · ${meta.providers.join(' + ')}` : 'Offline'}</Badge>
      <span className="tnum">{meta.liveCalls}/{meta.calls} AI call{meta.calls === 1 ? '' : 's'} live</span>
      {live && <span className="tnum">{(meta.inputTokens + meta.outputTokens).toLocaleString()} tokens</span>}
    </div>
  );
}

function StatusIcon({ status }) {
  if (status === 'running') return <Loader2 size={16} className="animate-spin text-brand-600" />;
  if (status === 'done') return <CheckCircle2 size={16} className="text-good" />;
  if (status === 'error') return <XCircle size={16} className="text-critical" />;
  return <Circle size={16} className="text-zinc-300" />;
}

// ---------- per-agent detail ----------
function ScoutDetail({ o }) {
  return (
    <div className="space-y-4">
      <p className="text-[13px] text-ink">{o.brief}</p>
      <ul className="divide-y divide-line rounded-lg border border-line">
        {o.signals.map((s) => (
          <li key={s.cluster_id} className="flex items-start gap-3 px-3 py-2.5">
            <Badge tone={s.relevance === 'high' ? 'brand' : s.relevance === 'medium' ? 'blue' : 'neutral'}>{s.relevance}</Badge>
            <span className="text-[13px] text-ink-2">{s.movement}</span>
          </li>
        ))}
      </ul>
      {o.watch_items?.length > 0 && <div><div className="label mb-1.5">Keep watching</div><ul className="list-disc space-y-1 pl-5 text-[13px] text-ink-2">{o.watch_items.map((w) => <li key={w}>{w}</li>)}</ul></div>}
      <p className="text-[11.5px] text-ink-2">Signals crawled {o.crawledAt ? o.crawledAt.slice(0, 10) : 'never'} from OpenAlex, Hacker News and Adzuna.</p>
    </div>
  );
}

function ForecasterDetail({ o, clusters }) {
  const name = (id) => clusters?.find((c) => c.id === id)?.name ?? id;
  return (
    <div className="space-y-2">
      {o.clusters.map((c) => (
        <div key={c.cluster_id} className={cx('rounded-lg border px-3 py-2.5', o.focus.includes(c.cluster_id) ? 'border-brand-200 bg-brand-50/40' : 'border-line')}>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[13px] font-medium text-ink">{name(c.cluster_id)}</span>
            <Badge tone={DIR[c.direction]}>{c.direction}</Badge>
            <span className="tnum text-[11.5px] text-ink-2">{c.confidence}% · ~{c.horizon_months} months</span>
            {o.focus.includes(c.cluster_id) && <Badge tone="brand">Matters here</Badge>}
          </div>
          <p className="mt-1 text-xs text-ink-2">{c.demand_note}</p>
        </div>
      ))}
    </div>
  );
}

function MapperDetail({ o }) {
  return (
    <div className="space-y-4">
      <p className="text-[13px] text-ink">{o.work.summary}</p>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="table-head"><tr><th>New role</th><th className="!text-right">Seats</th><th className="!text-right">Strong evidence</th><th className="!text-right">Willing</th></tr></thead>
          <tbody>{o.bench.map((b) => (
            <tr key={b.roleId} className="table-row"><td>{b.title}</td><td className="tnum text-right">{b.seats}</td><td className="tnum text-right">{b.strong}</td>
              <td className="text-right"><span className={cx('tnum font-medium', b.willing >= b.seats ? 'text-good' : b.willing === 0 ? 'text-critical' : 'text-ink')}>{b.willing}</span></td></tr>
          ))}</tbody>
        </table>
      </div>
      <div><div className="label mb-1.5">Emerging work</div>
        <div className="flex flex-wrap gap-1.5">{o.work.tasks.filter((t) => t.status === 'emerging').map((t) => <Badge key={t.name} tone="blue">{t.name} · {t.future}%</Badge>)}</div>
      </div>
    </div>
  );
}

function Memo({ m }) {
  return (
    <div className="rounded-lg border border-line p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[13px] font-medium text-ink">{m.title}</span>
        <Badge tone={REC[m.data.recommendation]}>{m.data.recommendation}</Badge>
        {m.revised && <Badge tone="warn" icon={RotateCcw}>Revised after challenge</Badge>}
      </div>
      <p className="mt-1 text-[13px] text-ink-2">{m.data.headline}</p>
      <ul className="mt-2 list-disc space-y-0.5 pl-5 text-xs text-ink-2">{m.data.reasoning.slice(0, 3).map((r) => <li key={r}>{r}</li>)}</ul>
    </div>
  );
}

function PlannerDetail({ o }) {
  return (
    <div className="space-y-4">
      <div className="space-y-2">{o.memos.map((m) => <Memo key={m.roleId} m={m} />)}</div>
      {o.plans.length > 0 && <div>
        <div className="label mb-1.5">Transition plans for the strongest willing candidate</div>
        <ul className="divide-y divide-line rounded-lg border border-line">{o.plans.map((p) => (
          <li key={p.roleId} className="px-3 py-2.5 text-[13px]">
            <div className="font-medium text-ink">{p.name}</div>
            <div className="text-ink-2">{p.data.headline}</div>
            <div className="mt-1 text-[11.5px] text-ink-2">{p.data.steps.length} development step{p.data.steps.length === 1 ? '' : 's'} · {p.data.trial.duration_weeks}-week supervised trial</div>
          </li>
        ))}</ul>
      </div>}
    </div>
  );
}

function ChallengerDetail({ o }) {
  const order = ['high', 'medium', 'low'];
  const list = [...o.challenges].sort((a, b) => order.indexOf(a.severity) - order.indexOf(b.severity));
  return (
    <div className="space-y-4">
      <Callout tone={list.some((c) => c.severity === 'high') ? 'warn' : 'good'} title="Verdict">{o.verdict}</Callout>
      {o.revisions.length > 0 && (
        <div><div className="label mb-1.5">Sent back to the planner</div>
          <ul className="space-y-1.5">{o.revisions.map((r) => (
            <li key={r.roleId} className="flex flex-wrap items-center gap-2 text-[13px]">
              <span className="text-ink">{r.title}</span>
              <Badge tone={REC[r.before]}>{r.before}</Badge><ArrowRight size={13} className="text-ink-2" /><Badge tone={REC[r.after]}>{r.after}</Badge>
              <span className="text-xs text-ink-2">{r.addressed} challenge{r.addressed === 1 ? '' : 's'} addressed</span>
            </li>
          ))}</ul>
        </div>
      )}
      <ul className="space-y-2">
        {list.map((c, i) => {
          const s = SEV[c.severity];
          return (
            <li key={i} className="rounded-lg border border-line p-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={s.tone} icon={s.icon}>{s.label}</Badge>
                <span className="text-xs font-medium text-ink">{c.target}</span>
                <Badge tone="neutral">{c.by === 'rule' ? 'Rule check' : 'AI review'}</Badge>
              </div>
              <p className="mt-1.5 text-[13px] text-ink">{c.issue}</p>
              <p className="mt-0.5 text-xs text-ink-2"><span className="font-medium">Check: </span>{c.ask}</p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function CommunicatorDetail({ o, onDecide }) {
  return (
    <div className="space-y-3">
      <Callout tone="info" icon={UserCheck} title="Nothing has been sent">Each message is a draft. Approving an employee invitation records a trial proposal; the employee still chooses.</Callout>
      {o.drafts.map((d) => (
        <div key={d.id} className="rounded-lg border border-line p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs"><Badge tone="blue">{AUD[d.audience]}</Badge><span className="text-ink-2">To {d.to}</span></div>
            {d.status === 'awaiting approval' ? (
              <div className="flex gap-1.5">
                <button className="btn-secondary btn-sm" onClick={() => onDecide(d.id, 'reject')}><X size={13} />Reject</button>
                <button className="btn-primary btn-sm" onClick={() => onDecide(d.id, 'approve')}><Check size={13} />Approve</button>
              </div>
            ) : <Badge tone={d.status === 'approved' ? 'good' : 'neutral'} icon={d.status === 'approved' ? Check : X}>{d.status}</Badge>}
          </div>
          <div className="mt-2 text-[13px] font-medium text-ink">{d.subject}</div>
          <p className="mt-1 whitespace-pre-line text-[13px] text-ink-2">{d.body}</p>
        </div>
      ))}
    </div>
  );
}

export default function Agents() {
  const [info, setInfo] = useState(null);
  const [tr, setTr] = useState('tr-cs');
  const [agents, setAgents] = useState([]);
  const [steps, setSteps] = useState({});
  const [runMeta, setRunMeta] = useState(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState(null);
  const [sel, setSel] = useState(null);
  const [clusters, setClusters] = useState(null);
  const pinned = useRef(false);

  useEffect(() => {
    api('/agents').then((d) => {
      setInfo(d); setAgents(d.agents);
      if (d.last) { setSteps(d.last.steps); setRunMeta(d.last); setTr(d.last.transformationId); setSel('challenger'); }
    }).catch((e) => setError(e.message));
    api('/forecast').then((d) => setClusters(d.clusters)).catch(() => {});
  }, []);

  const start = async () => {
    setRunning(true); setError(null); setSteps({}); setRunMeta(null); pinned.current = false; setSel('scout');
    try {
      await streamRun(tr, (e) => {
        if (e.type === 'start') setAgents(e.run.agents);
        if (e.type === 'step') {
          setSteps((s) => ({ ...s, [e.id]: { ...s[e.id], ...e } }));
          if (!pinned.current && e.status === 'running') setSel(e.id);
        }
        if (e.type === 'done') { setRunMeta(e.run); setSteps(e.run.steps); if (!pinned.current) setSel('challenger'); }
        if (e.type === 'error') setError(e.error);
      });
    } catch (e) { setError(e.message); }
    setRunning(false);
  };

  const decide = async (id, decision) => {
    try {
      const d = await post(`/agents/drafts/${id}`, { decision });
      setSteps((s) => ({ ...s, communicator: { ...s.communicator, output: { drafts: s.communicator.output.drafts.map((x) => (x.id === id ? d : x)) } } }));
    } catch (e) { setError(e.message); }
  };

  const doneCount = agents.filter((a) => steps[a.id]?.status === 'done').length;
  const cur = sel && steps[sel];
  const curAgent = agents.find((a) => a.id === sel);
  const challenges = steps.challenger?.output?.challenges ?? [];
  const drafts = steps.communicator?.output?.drafts ?? [];

  return (
    <>
      <PageHeader eyebrow="Agentic workflow" title="Agent workflow"
        description="Six AI agents work through one transformation end to end: read the market, forecast demand, map the work and the bench, plan each role, challenge the weak spots, and draft the messages. People approve every outcome."
        actions={<>
          <select className="input !w-auto" value={tr} onChange={(e) => setTr(e.target.value)} disabled={running} aria-label="Transformation">
            {(info?.transformations ?? []).map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
          </select>
          <AiButton running={running} onClick={start}>Run 6 agents</AiButton>
        </>} />

      {error && <div className="mb-4"><Callout tone="critical" title="The workflow stopped">{error}</Callout></div>}

      {runMeta?.meta && (
        <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Stat label="AI calls" value={`${runMeta.meta.liveCalls}/${runMeta.meta.calls}`} hint={runMeta.meta.liveCalls ? `live on ${runMeta.meta.providers.join(' + ')}` : 'offline pipelines'} />
          <Stat label="Time" value={`${Math.round((new Date(runMeta.finishedAt) - new Date(runMeta.startedAt)) / 1000)}s`} hint={`finished ${fmtTime(runMeta.finishedAt)}`} />
          <Stat label="Challenges" value={challenges.length} hint={`${challenges.filter((c) => c.severity === 'high').length} high severity`} />
          <Stat label="Waiting for you" value={drafts.filter((d) => d.status === 'awaiting approval').length} hint="drafts to approve or reject" />
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <Card title="Agents" subtitle={running ? `Running · ${doneCount} of ${agents.length} done` : runMeta ? `Last run: ${runMeta.title}` : 'Not run yet'} pad={false}>
          <ol className="relative">
            {agents.map((a, i) => {
              const s = steps[a.id];
              const Icon = ICON[a.id];
              return (
                <li key={a.id}>
                  <button onClick={() => { pinned.current = true; setSel(a.id); }}
                    className={cx('flex w-full gap-3 border-b border-line px-5 py-3.5 text-left transition-colors last:border-0 hover:bg-zinc-50', sel === a.id && 'bg-brand-50/50')}>
                    <div className="relative flex flex-col items-center">
                      <span className={cx('grid size-8 place-items-center rounded-lg ring-1 ring-inset', s?.status === 'running' ? 'bg-brand-50 text-brand-600 ring-brand-200' : s?.status === 'done' ? 'bg-white text-ink ring-line' : 'bg-zinc-50 text-zinc-400 ring-line')}><Icon size={16} /></span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] tnum text-ink-2">{i + 1}</span>
                        <span className="text-[13px] font-medium text-ink">{a.name}</span>
                        <span className="ml-auto flex items-center gap-1.5 text-[11px] text-ink-2">{s?.ms != null && <span className="tnum">{(s.ms / 1000).toFixed(1)}s</span>}<StatusIcon status={s?.status} /></span>
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-xs text-ink-2">{s?.summary ?? a.job}</p>
                    </div>
                  </button>
                </li>
              );
            })}
          </ol>
        </Card>

        <Card title={curAgent?.name ?? 'Output'} subtitle={curAgent?.job} actions={cur?.meta && <CallMeta meta={cur.meta} />}>
          {!cur ? (
            <Empty icon={Sparkles} title="Run the agents">Pick a transformation and press “Run 6 agents”. Each agent’s output appears here as it finishes, usually within a minute.</Empty>
          ) : cur.status === 'running' ? (
            <div className="flex items-center gap-2 py-10 text-sm text-ink-2"><Loader2 size={16} className="animate-spin" />{curAgent.name} is working…</div>
          ) : cur.status === 'error' ? (
            <Callout tone="critical">{cur.summary}</Callout>
          ) : (
            <div className="fade-up">
              {sel === 'scout' && <ScoutDetail o={cur.output} />}
              {sel === 'forecaster' && <ForecasterDetail o={cur.output} clusters={clusters} />}
              {sel === 'mapper' && <MapperDetail o={cur.output} />}
              {sel === 'planner' && <PlannerDetail o={cur.output} />}
              {sel === 'challenger' && <ChallengerDetail o={cur.output} />}
              {sel === 'communicator' && <CommunicatorDetail o={cur.output} onDecide={decide} />}
            </div>
          )}
        </Card>
      </div>

      <p className="mt-5 text-xs text-ink-2">Every agent call is logged on the AI pipeline page. Names never leave the server: agents see employee numbers, and the communicator fills names in after drafting.</p>
    </>
  );
}
