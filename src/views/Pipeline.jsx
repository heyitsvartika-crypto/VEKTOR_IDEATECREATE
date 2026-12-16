import { useEffect } from 'react';
import { Activity, FileSearch, Layers, Route, TrendingUp, FileText, Sparkles, CloudOff, KeyRound, ShieldCheck, Braces } from 'lucide-react';
import { useApi, fmtTime } from '../lib/api.js';
import { PageHeader, Card, Badge, Empty, Stat, Callout } from '../lib/ui.jsx';

const PIPES = [
  { name: 'Evidence extraction', icon: FileSearch, where: 'Evidence intake', what: 'Free text → capability, level, verbatim quote, source type, what cannot be concluded', effort: 'low' },
  { name: 'Work change map', icon: Layers, where: 'Transformation → Work changes', what: 'Task estimates + rollout → refined task shares, emerging work, capabilities, what to validate', effort: 'medium' },
  { name: 'Transition plan', icon: Route, where: 'Evidence matrix → person', what: 'Evidence + role needs → steps, evidence to collect, supervised trial, human sign-offs', effort: 'medium' },
  { name: 'Posting skill extraction', icon: FileSearch, where: 'Forecast → Crawl now', what: 'Live job postings → capabilities employers ask for, emerging terms, one-line market read', effort: 'low' },
  { name: 'Capability forecast', icon: TrendingUp, where: 'Forecast', what: '4 signal types × 9 quarters per cluster + internal bench → direction, confidence, horizon, action', effort: 'medium' },
  { name: 'Decision memo', icon: FileText, where: 'Decision tab', what: 'Bench counts + cost model → recommendation, reasoning, risks, next steps', effort: 'medium' },
];

export default function Pipeline() {
  const { data, reload } = useApi('/activity');
  useEffect(() => { const t = setInterval(reload, 4000); return () => clearInterval(t); }, [reload]);
  const runs = data?.runs ?? [];
  const live = runs.filter((r) => r.mode === 'live');
  const tokens = live.reduce((s, r) => s + r.inputTokens + r.outputTokens, 0);
  const avg = runs.length ? runs.reduce((s, r) => s + r.latencyMs, 0) / runs.length / 1000 : 0;
  return (
    <>
      <PageHeader title="AI pipeline" description="Every AI step asks a free model (Groq, then Gemini, then OpenRouter) for JSON that must match a strict schema, on the server. Each has an offline fallback in the same shape so the demo never blocks on a model." />
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Stat label="Mode" value={data?.live ? 'Live' : 'Offline'} hint={data?.live ? data.providers.filter((p) => p.enabled).map((p) => p.label).join(' → ') : 'Add GEMINI_API_KEY or GROQ_API_KEY to .env'} icon={data?.live ? Sparkles : CloudOff} />
        <Stat label="Runs this session" value={runs.length} hint={`${live.length} live · ${runs.length - live.length} offline`} icon={Activity} />
        <Stat label="Tokens used" value={tokens.toLocaleString()} hint="Input + output, live runs" icon={Braces} />
        <Stat label="Average latency" value={`${avg.toFixed(1)}s`} hint="Across all runs" icon={Activity} />
      </div>
      <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-5">
        <Card className="xl:col-span-3" title="Run log" subtitle="Newest first. Refreshes every 4 seconds. Kept in server memory only." pad={false}>
          {runs.length === 0 ? <div className="p-5"><Empty icon={Activity} title="No runs yet">Use any “AI” button in the product: extract evidence, re-analyse work, draft a plan, run the forecast or write a memo.</Empty></div> : (
            <div className="overflow-x-auto"><table className="w-full min-w-[640px]">
              <thead className="table-head"><tr><th>Time</th><th>Pipeline</th><th>Subject</th><th>Mode</th><th className="!text-right">Latency</th><th className="!text-right">Tokens</th></tr></thead>
              <tbody>
                {runs.map((r) => (
                  <tr key={r.id} className="table-row">
                    <td className="tnum whitespace-nowrap text-xs text-ink-2">{fmtTime(r.at)}</td>
                    <td className="whitespace-nowrap font-medium text-ink">{r.pipeline}</td>
                    <td className="max-w-[220px] truncate text-xs text-ink-2">{r.subject}</td>
                    <td>{r.mode === 'live' ? <Badge tone="brand" icon={Sparkles}>{r.provider} · {r.model}</Badge> : <Badge tone={r.error ? 'warn' : 'neutral'} icon={CloudOff}>{r.error ? 'Fallback' : 'Offline'}</Badge>}</td>
                    <td className="tnum text-right text-xs">{(r.latencyMs / 1000).toFixed(2)}s</td>
                    <td className="tnum text-right text-xs text-ink-2">{r.mode === 'live' ? `${r.inputTokens} / ${r.outputTokens}` : '–'}</td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          )}
        </Card>
        <div className="space-y-5 xl:col-span-2">
          <Card title="Pipelines" pad={false}>
            <ul className="divide-y divide-line">
              {PIPES.map((p) => (
                <li key={p.name} className="flex gap-3 px-5 py-3">
                  <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600"><p.icon size={14} /></span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-[13px] font-medium text-ink">{p.name}</div>
                    <div className="text-[11.5px] text-ink-2">{p.what}</div>
                    <div className="mt-0.5 text-[11px] text-zinc-500">Used in: {p.where}</div>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
          <Callout tone="good" icon={ShieldCheck} title="Guardrails in every prompt">Advise, never decide. No predictions about a named person's potential, personality or success. Always state what the data cannot show. Candidates go to the model as evidence, not as names, wherever a name is not needed.</Callout>
          <Callout tone="info" icon={KeyRound} title="Keys stay on the server">The browser talks only to this app's API. AI keys live in the server's .env and are never sent to the client.</Callout>
        </div>
      </div>
    </>
  );
}
