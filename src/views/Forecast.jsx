import { useMemo, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { TrendingUp, TrendingDown, Minus, Table2, LineChart as LineIcon, Info, Radar, Loader2, CheckCircle2, XCircle, CircleSlash, Briefcase, ExternalLink } from 'lucide-react';
import { useApi, usePipeline, post, fmtDate, fmtTime, inrShort } from '../lib/api.js';
import { PageHeader, Card, Badge, PageSkeleton, ErrorState, AiButton, AiMeta, Callout, Tip, capLabel, cx } from '../lib/ui.jsx';

// Colour follows the signal, never its rank.
const SIGNALS = {
  postings: { color: 'var(--color-s1)', short: 'Job postings', long: 'Job-posting mentions' },
  research: { color: 'var(--color-s2)', short: 'Research', long: 'Research papers (OpenAlex)' },
  patents: { color: 'var(--color-s3)', short: 'Patents', long: 'Patent filings' },
  funding: { color: 'var(--color-s4)', short: 'Funding', long: 'Venture funding into tooling' },
  community: { color: '#ee7fac', short: 'Tech community', long: 'Hacker News stories' },
};
const LIVE_KEYS = ['research', 'community'];
const SYN_KEYS = ['postings', 'research', 'patents', 'funding'];
const DIR = {
  rising: { icon: TrendingUp, tone: 'brand', label: 'Rising' },
  declining: { icon: TrendingDown, tone: 'serious', label: 'Declining' },
  stable: { icon: Minus, tone: 'neutral', label: 'Stable' },
};
// Index to 100 = mean of the first four quarters, so a small first quarter cannot blow up the scale.
const index = (arr) => {
  const base = arr.slice(0, 4).reduce((s, v) => s + v, 0) / 4;
  return arr.map((v) => (base > 0 ? Math.round((v / base) * 100) : null));
};

function Spark({ values }) {
  const w = 96, h = 28, min = Math.min(...values), max = Math.max(...values);
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * w},${h - 3 - ((v - min) / (max - min || 1)) * (h - 6)}`).join(' ');
  return <svg width={w} height={h} aria-hidden><polyline points={pts} fill="none" stroke="var(--color-s1)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" /></svg>;
}

function ChartTip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-line bg-white px-3 py-2 text-xs shadow-lg">
      <div className="mb-1 font-medium text-ink">{label}</div>
      {payload.map((p) => (
        <div key={p.dataKey} className="flex items-center gap-2 text-ink-2">
          <span className="size-2 rounded-full" style={{ background: p.color }} />
          <span className="flex-1">{SIGNALS[p.dataKey].short}</span>
          <span className="tnum font-medium text-ink">{p.value ?? '–'}</span>
        </div>
      ))}
    </div>
  );
}

const SourceIcon = ({ s }) => (s.skipped ? <CircleSlash size={14} className="text-zinc-400" /> : s.ok ? <CheckCircle2 size={14} className="text-good" /> : <XCircle size={14} className="text-critical" />);

export default function Forecast() {
  const { data, error, loading, reload } = useApi('/forecast');
  const run = usePipeline('/ai/forecast');
  const [sel, setSel] = useState('k-aiqa');
  const [view, setView] = useState('chart');
  const [mode, setMode] = useState(null); // 'live' | 'synthetic'
  const [crawling, setCrawling] = useState(false);
  const [crawlErr, setCrawlErr] = useState(null);

  const live = data?.live;
  const dataMode = mode ?? (live ? 'live' : 'synthetic');
  const keys = dataMode === 'live' ? LIVE_KEYS : SYN_KEYS;
  const cluster = data?.clusters.find((c) => c.id === sel);
  const lc = live?.clusters?.[sel];
  const series = (c, k) => (dataMode === 'live' ? live?.clusters?.[c.id]?.[k] : c.signals[k]);

  const rows = useMemo(() => {
    if (!cluster) return [];
    const idx = Object.fromEntries(keys.map((k) => [k, series(cluster, k) ? index(series(cluster, k)) : []]));
    return data.quarters.map((q, i) => ({ q, ...Object.fromEntries(keys.map((k) => [k, idx[k][i] ?? null])) }));
  }, [cluster, data, dataMode, live]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading && !data) return <PageSkeleton />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const doCrawl = async () => {
    setCrawling(true); setCrawlErr(null);
    try { await post('/crawl'); setMode('live'); reload(); } catch (e) { setCrawlErr(e.message); }
    setCrawling(false);
  };
  const forecast = run.result ? { ...run.result, mode: run.meta.mode } : data.forecast;
  const fc = (id) => forecast?.clusters.find((c) => c.cluster_id === id);
  const cur = fc(sel);
  const benchMax = Math.max(...cluster.internal.map((c) => c.demonstrated + c.partial), 1);
  const raw = (k) => series(cluster, k) ?? [];

  return (
    <>
      <PageHeader eyebrow={<span className="inline-flex items-center gap-1.5">Phase 2 preview {dataMode === 'live' ? <Badge tone="good">Live crawl</Badge> : <Badge tone="warn">Synthetic signals</Badge>}</span>} title="Capability forecast"
        description="Crawls free public signals to see which capabilities are forming before they reach your job descriptions, then checks your internal bench for each."
        actions={<>
          <button className="btn-secondary" onClick={doCrawl} disabled={crawling}>{crawling ? <Loader2 size={15} className="animate-spin" /> : <Radar size={15} />}{crawling ? 'Crawling… (~30s)' : 'Crawl now'}</button>
          <AiButton running={run.running} onClick={() => run.run()}>Run forecast</AiButton>
        </>} />

      <div className="mb-5 grid grid-cols-1 gap-4 lg:grid-cols-[1fr_auto]">
        <div className="card flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3 text-xs">
          <span className="label !text-[10.5px]">Sources</span>
          {live ? Object.entries(live.sources).map(([k, s]) => (
            <Tip key={k} content={s.skipped ?? s.lastError ?? `${s.errors} errors`}><span className="inline-flex items-center gap-1.5 text-ink-2"><SourceIcon s={s} />{s.label}</span></Tip>
          )) : <span className="text-ink-2">Not crawled yet. Research and Hacker News need no key; job postings need a free Adzuna key.</span>}
          {live && <span className="ml-auto text-ink-2">Last crawl {fmtDate(live.crawledAt)}, {fmtTime(live.crawledAt)} · {(live.durationMs / 1000).toFixed(0)}s</span>}
        </div>
        <div className="flex items-center rounded-lg border border-line bg-white p-0.5 text-xs">
          {['live', 'synthetic'].map((m) => (
            <button key={m} disabled={m === 'live' && !live} onClick={() => setMode(m)} className={cx('btn-sm', dataMode === m ? 'bg-zinc-100 text-ink' : 'text-ink-2')}>{m === 'live' ? 'Live data' : 'Synthetic'}</button>
          ))}
        </div>
      </div>
      {crawlErr && <div className="mb-4"><Callout tone="critical" title="Crawl failed">{crawlErr}</Callout></div>}
      {run.meta && <div className="mb-4"><AiMeta meta={run.meta} /></div>}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <Card className="xl:col-span-2" title={cluster.name}
          subtitle={`Indexed to 100 = average of the first four quarters, so signals share one scale.${dataMode === 'live' ? ` ${data.quarters.at(-1)} is a partial quarter.` : ''}`}
          actions={<div className="flex rounded-lg border border-line p-0.5">
            <button className={cx('btn-sm', view === 'chart' ? 'bg-zinc-100 text-ink' : 'text-ink-2')} onClick={() => setView('chart')} aria-label="Chart view"><LineIcon size={13} /></button>
            <button className={cx('btn-sm', view === 'table' ? 'bg-zinc-100 text-ink' : 'text-ink-2')} onClick={() => setView('table')} aria-label="Table view"><Table2 size={13} /></button>
          </div>}>
          <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-ink-2">
            {keys.map((k) => <span key={k} className="inline-flex items-center gap-1.5"><span className="h-0.5 w-4 rounded" style={{ background: SIGNALS[k].color }} />{SIGNALS[k].long}</span>)}
          </div>
          {view === 'chart' ? (
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={rows} margin={{ top: 8, right: 128, bottom: 0, left: -12 }}>
                  <CartesianGrid stroke="#e7e7e7" vertical={false} />
                  <XAxis dataKey="q" tick={{ fontSize: 11, fill: '#666' }} axisLine={{ stroke: '#c2c2c2' }} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#666' }} axisLine={false} tickLine={false} />
                  <ReferenceLine y={100} stroke="#c2c2c2" strokeDasharray="3 3" />
                  <Tooltip content={<ChartTip />} cursor={{ stroke: '#c2c2c2' }} />
                  {keys.map((k) => (
                    <Line key={k} type="monotone" dataKey={k} stroke={SIGNALS[k].color} strokeWidth={2} dot={false} connectNulls activeDot={{ r: 4, strokeWidth: 2, stroke: '#fff' }} isAnimationActive={false}
                      label={({ x, y, index: i, value }) => (i === rows.length - 1 && value != null ? <text key={k} x={x + 8} y={y + 4} fontSize={11} fill="#191919">{SIGNALS[k].short} {value}</text> : null)} />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="table-head"><tr><th>Signal (raw)</th>{data.quarters.map((q) => <th key={q} className="!text-right">{q}</th>)}</tr></thead>
                <tbody>{keys.map((k) => <tr key={k} className="table-row"><td className="!text-xs">{SIGNALS[k].long}</td>{raw(k).map((v, i) => <td key={i} className="tnum !text-xs text-right">{v}</td>)}</tr>)}</tbody>
              </table>
            </div>
          )}
          {dataMode === 'live' && <p className="mt-3 text-[11.5px] text-ink-2">Patents and funding have no free source, so they appear only in synthetic mode.</p>}
        </Card>

        <div className="space-y-5">
          <Card title="Forecast" subtitle={forecast?.mode === 'live' ? 'Written by a live AI model from the signals' : 'Offline forecast (same shape as live)'}>
            {cur ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2"><Badge tone={DIR[cur.direction].tone} icon={DIR[cur.direction].icon}>{DIR[cur.direction].label}</Badge><span className="text-xs text-ink-2">within ~{cur.horizon_months} months</span></div>
                <div>
                  <div className="flex justify-between text-xs"><span className="text-ink-2">Confidence</span><span className="tnum font-medium text-ink">{cur.confidence}%</span></div>
                  <div className="mt-1 h-1.5 rounded-full bg-zinc-100"><div className="h-full rounded-full bg-seq-550" style={{ width: `${cur.confidence}%` }} /></div>
                </div>
                <p className="text-[13px] text-ink">{cur.demand_note}</p>
                <div className="rounded-lg bg-brand-50/60 px-3 py-2 text-[13px] text-ink"><span className="font-medium">Action: </span>{cur.recommended_action}</div>
              </div>
            ) : <div className="text-sm text-ink-2">Run the forecast.</div>}
          </Card>
          <Card title="Internal bench" subtitle="People anywhere in the company with evidence">
            <div className="space-y-2.5">
              {cluster.internal.map((c) => (
                <div key={c.id}>
                  <div className="flex justify-between text-[13px]"><span className="text-ink">{c.label}</span><span className="tnum text-xs text-ink-2">{c.demonstrated} demonstrated · {c.partial} partial</span></div>
                  <div className="mt-1 flex h-2 gap-0.5 overflow-hidden rounded-full bg-zinc-100">
                    <div className="h-full rounded-l-full bg-seq-550" style={{ width: `${(c.demonstrated / benchMax) * 100}%` }} />
                    <div className="h-full bg-seq-250" style={{ width: `${(c.partial / benchMax) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {dataMode === 'live' && (
        <Card className="mt-5" title="What employers are hiring for right now" subtitle={lc?.postings ? `${lc.postings.count.toLocaleString('en-IN')} matching postings in the last 90 days` : 'Live job postings'} pad={!lc?.postings}>
          {!lc?.postings ? (
            <div className="text-sm text-ink-2">{live.sources.adzuna.skipped ?? live.sources.adzuna.lastError ?? 'No postings found.'}</div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-5">
              <div className="border-line p-5 lg:col-span-2 lg:border-r">
                <div className="label mb-2">Capabilities asked for</div>
                {lc.skills ? (<>
                  <div className="space-y-1.5">{lc.skills.capabilities.slice(0, 8).map((s) => (
                    <div key={s.capability_id} className="flex items-center gap-2 text-[13px]"><span className="flex-1 text-ink">{capLabel(s.capability_id)}</span><span className="tnum text-xs text-ink-2">{s.postings_mentioning} of {lc.postings.samples.length}</span></div>
                  ))}</div>
                  {lc.skills.emerging_terms.length > 0 && <div className="mt-3 flex flex-wrap gap-1">{lc.skills.emerging_terms.map((t) => <Badge key={t} tone="brand">{t}</Badge>)}</div>}
                  <p className="mt-3 text-xs text-ink-2">{lc.skills.summary}</p>
                  <div className="mt-2 text-[11px] text-zinc-500">{lc.skills.mode === 'live' ? `Read by ${lc.skills.provider}` : 'Keyword match (offline)'}</div>
                </>) : <div className="text-xs text-ink-2">Not analysed.</div>}
              </div>
              <ul className="max-h-[360px] divide-y divide-line overflow-y-auto lg:col-span-3">
                {lc.postings.samples.map((p, i) => (
                  <li key={i} className="px-5 py-3">
                    <div className="flex items-start justify-between gap-3">
                      <a href={p.url} target="_blank" rel="noreferrer" className="link inline-flex items-center gap-1 text-[13px] font-medium">{p.title}<ExternalLink size={11} /></a>
                      {p.salaryMin && <span className="tnum whitespace-nowrap text-xs text-ink-2">{inrShort(p.salaryMin)}{p.salaryMax && p.salaryMax !== p.salaryMin ? `–${inrShort(p.salaryMax).replace('₹', '')}` : ''}</span>}
                    </div>
                    <div className="flex items-center gap-1 text-[11.5px] text-ink-2"><Briefcase size={11} />{[p.company, p.location, p.created && fmtDate(p.created)].filter(Boolean).join(' · ')}</div>
                    <p className="mt-1 line-clamp-2 text-xs text-ink-2">{p.description}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>
      )}

      <h2 className="mb-3 mt-8 text-sm font-semibold text-ink">All capability clusters</h2>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {data.clusters.map((c) => {
          const f = fc(c.id);
          const d = f ? DIR[f.direction] : null;
          const s = dataMode === 'live' ? live?.clusters?.[c.id]?.research : c.signals.postings;
          const idx = s ? index(s) : null;
          return (
            <button key={c.id} onClick={() => setSel(c.id)} className={cx('card p-4 text-left transition-shadow hover:shadow-md', sel === c.id && 'ring-2 ring-brand-500')}>
              <div className="flex items-start justify-between gap-2">
                <span className="text-[13px] font-medium leading-snug text-ink">{c.name}</span>
                {d && <Badge tone={d.tone} icon={d.icon}>{d.label}</Badge>}
              </div>
              {s && (
                <div className="mt-3 flex items-end justify-between">
                  <div>
                    <div className="tnum text-lg font-semibold text-ink">{(dataMode === 'live' ? idx.at(-2) : idx.at(-1)) ?? '–'}</div>
                    <div className="text-[10.5px] text-ink-2">{dataMode === 'live' ? `Research index, ${data.quarters.at(-2)}` : 'Job-posting index, latest'}</div>
                  </div>
                  <Spark values={s} />
                </div>
              )}
              <div className="mt-3 flex flex-wrap gap-1">{c.capabilityLabels.map((l) => <span key={l} className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10.5px] text-ink-2">{l}</span>)}</div>
              {f && <div className="mt-2 text-[11px] text-ink-2">Confidence {f.confidence}% · ~{f.horizon_months} months</div>}
            </button>
          );
        })}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        {(forecast?.caveats ?? []).map((c, i) => <Callout key={i} tone={i === 0 ? 'warn' : 'info'} icon={Info}>{c}</Callout>)}
      </div>
    </>
  );
}
