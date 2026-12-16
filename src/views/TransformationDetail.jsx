import { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ChevronLeft, Layers, Grid3x3, Scale, Wallet, UserRound, Sparkles, ClipboardCheck, Filter } from 'lucide-react';
import { useApi, usePipeline, fmtDate } from '../lib/api.js';
import { PageHeader, Card, Badge, Tabs, PageSkeleton, ErrorState, LevelPill, INTEREST, MANAGER, capLabel, AiButton, AiMeta, Callout, Tip, Avatar, Skeleton, cx } from '../lib/ui.jsx';
import { WeekStepper } from './Overview.jsx';
import PersonDrawer, { MOVE } from '../components/PersonDrawer.jsx';
import DecisionPanel from '../components/DecisionPanel.jsx';

export const TASK_COLOR = { automated: 'var(--color-s1)', changed: 'var(--color-s2)', emerging: 'var(--color-s3)', stable: '#a1a1aa' };
const TASK_LABEL = { automated: 'Mostly automated', changed: 'Changing', stable: 'Stable', emerging: 'Newly emerging' };

function TaskChart({ tasks, rationale }) {
  const max = Math.max(...tasks.map((t) => Math.max(t.today, t.future)));
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-ink-2">
        {Object.entries(TASK_LABEL).map(([k, v]) => <span key={k} className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm" style={{ background: TASK_COLOR[k] }} />{v}</span>)}
        <span className="ml-auto inline-flex items-center gap-1.5"><span className="h-2.5 w-4 rounded-sm border border-dashed border-zinc-400" /> Today</span>
      </div>
      <div className="grid grid-cols-[minmax(220px,1.7fr)_2fr_92px] gap-x-4 border-b border-line pb-2 text-[11px] font-medium text-ink-2"><span>Task</span><span>Share of today's team capacity</span><span className="text-right">Today → after</span></div>
      {tasks.map((t) => (
        <Tip key={t.name} side="left" content={<><b>{t.name}</b> · {TASK_LABEL[t.status]}<br />Today {t.today}% → after the change {t.future}%{rationale?.[t.name] ? <><br /><span className="opacity-80">{rationale[t.name]}</span></> : null}</>}>
          <div className="grid cursor-default grid-cols-[minmax(220px,1.7fr)_2fr_92px] items-center gap-x-4 border-b border-line py-2.5 last:border-b-0 hover:bg-zinc-50/70">
            <span className="truncate text-[13px] text-ink">{t.name}</span>
            <div className="relative h-5">
              <div className="absolute inset-y-0 left-0 rounded border border-dashed border-zinc-400 bg-zinc-50" style={{ width: `${(t.today / max) * 100}%` }} />
              <div className="absolute inset-y-[5px] left-0 rounded-[3px]" style={{ width: `${(t.future / max) * 100}%`, background: TASK_COLOR[t.status] }} />
            </div>
            <span className="tnum text-right text-[13px] text-ink-2">{t.today}% → <b className="text-ink">{t.future}%</b></span>
          </div>
        </Tip>
      ))}
    </div>
  );
}

function WorkTab({ t }) {
  const impact = usePipeline('/ai/task-impact');
  const tasks = impact.result?.tasks ?? t.tasks;
  const rationale = impact.result ? Object.fromEntries(impact.result.tasks.map((x) => [x.name, x.rationale])) : null;
  const freed = tasks.filter((x) => x.status === 'automated').reduce((s, x) => s + x.today - x.future, 0);
  const emerging = tasks.filter((x) => x.status === 'emerging').reduce((s, x) => s + x.future, 0);
  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
      <Card className="xl:col-span-2" title="How the team's work changes" subtitle={impact.result ? 'AI re-analysis of the workshop estimates. Validate before use.' : 'Team estimates from the week 2 workshop'}
        actions={<AiButton variant="secondary" running={impact.running} onClick={() => impact.run({ transformationId: t.id })}>{impact.result ? 'Re-run analysis' : 'Re-analyse with AI'}</AiButton>}>
        {impact.running ? <div className="space-y-2">{tasks.map((x) => <Skeleton key={x.name} className="h-7" />)}</div> : <TaskChart tasks={tasks} rationale={rationale} />}
        {impact.meta && !impact.running && <div className="mt-4 border-t border-line pt-3"><AiMeta meta={impact.meta} /></div>}
      </Card>
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-4">
          <div className="card card-pad"><div className="text-xs text-ink-2">Capacity freed</div><div className="tnum mt-1 text-2xl font-semibold">{freed}%</div><div className="text-[11px] text-ink-2">≈ {Math.round((freed / 100) * t.headcount)} FTE</div></div>
          <div className="card card-pad"><div className="text-xs text-ink-2">New work</div><div className="tnum mt-1 text-2xl font-semibold">{emerging}%</div><div className="text-[11px] text-ink-2">≈ {Math.round((emerging / 100) * t.headcount)} FTE</div></div>
        </div>
        {impact.result ? (
          <Card title="AI read-out" subtitle="From the latest analysis">
            <p className="text-[13px] text-ink">{impact.result.summary}</p>
            <div className="label mb-1.5 mt-4">Validate with the team</div>
            <ul className="space-y-1.5">{impact.result.validate_with_team.map((v, i) => <li key={i} className="flex gap-2 text-[13px] text-ink-2"><ClipboardCheck size={14} className="mt-0.5 shrink-0 text-brand-600" />{v}</li>)}</ul>
            <div className="label mb-1.5 mt-4">Capabilities the new work needs</div>
            <div className="flex flex-wrap gap-1.5">{impact.result.new_capabilities.map((c) => <Tip key={c.capability_id} content={c.why}><span><Badge tone="brand">{capLabel(c.capability_id)}</Badge></span></Tip>)}</div>
          </Card>
        ) : (
          <Callout tone="info" title="FTE is not headcount">Freed capacity does not mean fewer people. It is time the team can redirect to new work, which is why the roles on the next tab exist.</Callout>
        )}
        <Card title="Context">
          <dl className="space-y-2 text-[13px]">
            <div className="flex justify-between gap-4"><dt className="text-ink-2">Trigger</dt><dd className="text-right text-ink">{t.trigger}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-ink-2">Budget</dt><dd className="text-right text-ink">{t.budget}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-ink-2">Owner</dt><dd className="text-right text-ink">{t.owner}</dd></div>
          </dl>
        </Card>
      </div>
    </div>
  );
}

function RoleChips({ roles, value, onChange }) {
  return (
    <div className="mb-4 flex flex-wrap gap-2">
      {roles.map((r) => (
        <button key={r.id} onClick={() => onChange(r.id)} className={cx('rounded-lg border px-3 py-2 text-left transition-colors', value === r.id ? 'border-brand-500 bg-brand-50/60 ring-2 ring-brand-100' : 'border-line bg-white hover:bg-zinc-50')}>
          <div className="text-[13px] font-medium text-ink">{r.title}</div>
          <div className="text-[11px] text-ink-2">{r.seats} seats · {r.strong} with strong evidence</div>
        </button>
      ))}
    </div>
  );
}

function EvidenceTab({ t, roleId, setRoleId, reload }) {
  const role = t.roles.find((r) => r.id === roleId) ?? t.roles[0];
  const [open, setOpen] = useState(null);
  const [onlyWilling, setOnlyWilling] = useState(false);
  const rows = useMemo(() => role.candidates.filter((c) => !onlyWilling || c.interest === 'interested' || c.interest === 'open'), [role, onlyWilling]);
  return (
    <>
      <RoleChips roles={t.roles} value={role.id} onChange={setRoleId} />
      <Card pad={false} title={`Evidence matrix · ${role.title}`} subtitle={`Top ${role.candidates.length} people in ${t.deptName} by demonstrated evidence for the ${role.needs.length} required capabilities. Listed, not scored.`}
        actions={<button className={cx('btn-sm', onlyWilling ? 'btn-primary' : 'btn-secondary')} onClick={() => setOnlyWilling((x) => !x)}><Filter size={13} /> Interested or open only</button>}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px]">
            <thead className="table-head"><tr>
              <th>Person</th>
              {role.needs.map((c) => <th key={c} className="!text-center !normal-case !tracking-normal !text-[11px]"><span className="inline-block max-w-[92px] leading-tight">{capLabel(c)}</span></th>)}
              <th>Interest</th><th>Manager</th><th>Status</th>
            </tr></thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id} className="table-row cursor-pointer hover:bg-zinc-50/70" onClick={() => setOpen(c.id)}>
                  <td>
                    <div className="flex min-w-[230px] items-center gap-2.5">
                      <Avatar name={c.name} size="sm" />
                      <div className="leading-tight"><div className="whitespace-nowrap font-medium text-ink">{c.name}</div><div className="text-[11px] text-ink-2">{c.id} · {c.role} · {c.tenure}</div></div>
                    </div>
                  </td>
                  {role.needs.map((cap) => (
                    <td key={cap} className="text-center">
                      <Tip content={c.evidence[cap] ? <><b>{c.evidence[cap].level}</b> · {c.evidence[cap].source}<br />{c.evidence[cap].note}</> : 'No evidence on record'}>
                        <span><LevelPill level={c.evidence[cap]?.level ?? 'none'} compact /></span>
                      </Tip>
                    </td>
                  ))}
                  <td><Badge tone={INTEREST[c.interest].tone}>{INTEREST[c.interest].label}</Badge></td>
                  <td><Badge tone={MANAGER[c.manager].tone}>{MANAGER[c.manager].label}</Badge></td>
                  <td>{c.move ? <Badge tone={MOVE[c.move.status].tone}>{MOVE[c.move.status].label}</Badge> : <span className="text-xs text-zinc-400">–</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center gap-4 border-t border-line px-5 py-3 text-[11.5px] text-ink-2">
          <span className="inline-flex items-center gap-1.5"><LevelPill level="demonstrated" compact /> Demonstrated in real work</span>
          <span className="inline-flex items-center gap-1.5"><LevelPill level="partial" compact /> Partial: course, self-report or one-off</span>
          <span className="inline-flex items-center gap-1.5"><LevelPill level="none" compact /> Nothing on record</span>
          <span className="ml-auto">Click a row for evidence and a transition plan</span>
        </div>
      </Card>
      <PersonDrawer personId={open} role={role} onClose={() => setOpen(null)} onChanged={reload} />
    </>
  );
}

function PeopleTab({ t }) {
  const bar = (obj, map) => {
    const total = Object.values(obj).reduce((s, v) => s + v, 0);
    return Object.entries(map).map(([k, v]) => ({ key: k, label: v.label, n: obj[k] ?? 0, pct: ((obj[k] ?? 0) / total) * 100 }));
  };
  const Block = ({ title, rows, note }) => (
    <Card title={title} subtitle={note}>
      <div className="space-y-3">
        {rows.map((r) => (
          <div key={r.key}>
            <div className="flex justify-between text-[13px]"><span className="text-ink">{r.label}</span><span className="tnum text-ink-2">{r.n} · {r.pct.toFixed(0)}%</span></div>
            <div className="mt-1 h-2 rounded-full bg-zinc-100"><div className="h-full rounded-full bg-seq-550" style={{ width: `${r.pct}%` }} /></div>
          </div>
        ))}
      </div>
    </Card>
  );
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <Block title="Do people want to move?" note="Asked directly, in confidence, during week 3" rows={bar(t.interest, INTEREST)} />
      <Block title="Will managers release them?" note="Conflicted managers need a backfill plan first" rows={bar(t.managerStance, MANAGER)} />
      <div className="lg:col-span-2"><Callout tone="warn" title="Why this matters">Practitioners told us internal moves fail mostly because the employee did not want the role or the manager would not let them go, not because of skills. VEKTOR asks both before proposing anyone.</Callout></div>
    </div>
  );
}

export default function TransformationDetail() {
  const { id } = useParams();
  const [sp, setSp] = useSearchParams();
  const tab = sp.get('tab') ?? 'work';
  const { data: t, error, loading, reload } = useApi(`/transformations/${id}`);
  const setTab = (v) => setSp((p) => { p.set('tab', v); return p; }, { replace: true });
  const roleId = sp.get('role');
  const setRoleId = (v) => setSp((p) => { p.set('role', v); return p; }, { replace: true });
  if (loading && !t) return <PageSkeleton />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  const role = t.roles.find((r) => r.id === roleId) ?? t.roles[0];
  const seats = t.roles.reduce((s, r) => s + r.seats, 0);

  return (
    <>
      <Link to="/transformations" className="mb-3 inline-flex items-center gap-1 text-xs text-ink-2 hover:text-ink"><ChevronLeft size={14} /> Transformations</Link>
      <PageHeader eyebrow={`${t.deptName} · ${t.headcount} people · started ${fmtDate(t.started)}`} title={t.title}
        actions={<Badge tone="brand" icon={Sparkles}>Week {t.week}: {t.status}</Badge>}>
        <div className="mt-4 max-w-xl"><WeekStepper week={t.week} weeks={t.weeks} /></div>
      </PageHeader>
      <Tabs value={tab} onChange={setTab} tabs={[
        { id: 'work', label: 'Work changes', icon: Layers },
        { id: 'evidence', label: 'Roles and evidence', icon: Grid3x3, count: seats },
        { id: 'people', label: 'Willingness', icon: UserRound },
        { id: 'decision', label: 'Decision', icon: Scale },
      ]} />
      {tab === 'work' && <WorkTab t={t} />}
      {tab === 'evidence' && <EvidenceTab t={t} roleId={role.id} setRoleId={setRoleId} reload={reload} />}
      {tab === 'people' && <PeopleTab t={t} />}
      {tab === 'decision' && (<>
        <RoleChips roles={t.roles} value={role.id} onChange={setRoleId} />
        {role.decision && <div className="mb-4 flex items-center gap-2 text-[13px] text-ink-2"><Wallet size={14} /> Current status: <Badge tone="warn">{role.decision.status}</Badge> {role.decision.note}</div>}
        <DecisionPanel role={role} />
      </>)}
    </>
  );
}
