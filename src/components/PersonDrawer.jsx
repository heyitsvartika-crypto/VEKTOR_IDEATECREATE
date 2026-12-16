import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Route, FlaskConical, UserCheck, Ban, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { useApi, usePipeline, post } from '../lib/api.js';
import { Drawer, LevelPill, Badge, INTEREST, MANAGER, capLabel, AiButton, AiMeta, Callout, Avatar, Skeleton, cx } from '../lib/ui.jsx';

export const MOVE = {
  proposed: { label: 'Trial proposed', tone: 'blue' },
  trial: { label: 'Trial running', tone: 'good' },
  released: { label: 'Release agreed', tone: 'good' },
  'declined-employee': { label: 'Employee declined', tone: 'serious' },
  'declined-manager': { label: 'Manager declined', tone: 'warn' },
  withdrawn: { label: 'Withdrawn', tone: 'neutral' },
  'accepted-employee': { label: 'Employee accepted', tone: 'good' },
};

export function TransitionPlan({ result }) {
  if (!result) return null;
  return (
    <div className="space-y-4 fade-up">
      <div className="text-sm font-medium text-ink">{result.headline}</div>
      {result.steps.length > 0 && (
        <ol className="relative space-y-3 border-l border-line pl-5">
          {result.steps.map((s, i) => (
            <li key={i} className="relative">
              <span className="absolute -left-[27px] grid size-[14px] place-items-center rounded-full border-2 border-white bg-brand-500 ring-1 ring-brand-200" />
              <div className="flex items-center gap-2 text-[13px] font-medium text-ink">{capLabel(s.capability_id)} <span className="tnum text-[11px] font-normal text-ink-2">{s.weeks} wk</span></div>
              <div className="text-[13px] text-ink-2">{s.action}</div>
              <div className="mt-1 text-xs text-ink-2"><span className="font-medium text-ink">Evidence to collect:</span> {s.evidence_to_collect}</div>
            </li>
          ))}
        </ol>
      )}
      <div className="rounded-lg border border-line bg-zinc-50/60 p-3">
        <div className="flex items-center gap-1.5 text-[13px] font-medium text-ink"><FlaskConical size={14} className="text-brand-600" /> Supervised trial · {result.trial.duration_weeks} weeks</div>
        <div className="mt-1 text-[13px] text-ink-2">{result.trial.assignment}</div>
        <ul className="mt-2 space-y-1">{result.trial.success_criteria.map((c, i) => <li key={i} className="flex gap-1.5 text-xs text-ink-2"><CheckCircle2 size={13} className="mt-px shrink-0 text-good" />{c}</li>)}</ul>
      </div>
      <div>
        <div className="label mb-1.5">People must agree first</div>
        <ul className="space-y-1">{result.human_decisions.map((h, i) => <li key={i} className="flex gap-1.5 text-[13px] text-ink-2"><UserCheck size={14} className="mt-0.5 shrink-0 text-ink-2" />{h}</li>)}</ul>
      </div>
      <Callout tone="warn" title="What this cannot tell you">{result.cannot_conclude}</Callout>
    </div>
  );
}

export default function PersonDrawer({ personId, role, onClose, onChanged }) {
  const { data: p, loading, reload } = useApi(personId ? `/people/${personId}` : null);
  const plan = usePipeline('/ai/plan');
  const [saving, setSaving] = useState(false);
  useEffect(() => { plan.reset(); }, [personId, role?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const move = p?.adjacentRoles.find((r) => r.id === role?.id)?.move;
  const setMove = async (status) => {
    setSaving(true);
    await post('/moves', { personId, roleId: role.id, status, by: 'HR' }).catch(() => {});
    setSaving(false);
    reload();
    onChanged?.();
  };
  const blocked = p && (p.interest === 'not interested' || !p.consent);

  return (
    <Drawer open={Boolean(personId)} onOpenChange={(o) => !o && onClose()} title={p ? p.name : 'Loading…'}
      description={p ? `${p.id} · ${p.role} · ${p.deptName} · ${p.tenure}` : ''} width="max-w-2xl">
      {loading && !p ? <div className="space-y-3"><Skeleton className="h-16" /><Skeleton className="h-64" /></div> : p && (
        <div className="space-y-6">
          <div className="flex items-center gap-4">
            <Avatar name={p.name} size="lg" />
            <div className="flex flex-wrap gap-2">
              <Badge tone={INTEREST[p.interest].tone}>Move interest: {INTEREST[p.interest].label}</Badge>
              <Badge tone={MANAGER[p.manager].tone}>Manager: {MANAGER[p.manager].label}</Badge>
              <Badge tone={p.consent ? 'good' : 'critical'}>{p.consent ? 'Consented to evidence use' : 'No consent recorded'}</Badge>
              {move && <Badge tone={MOVE[move.status].tone}>{MOVE[move.status].label}</Badge>}
            </div>
          </div>

          {role && (
            <section>
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-ink">Evidence for {role.title}</h3>
                <Link to={`/people/${p.id}`} className="link inline-flex items-center gap-0.5 text-xs">Full profile <ArrowUpRight size={12} /></Link>
              </div>
              <div className="overflow-hidden rounded-xl border border-line">
                {role.needs.map((c) => {
                  const ev = p.evidence[c];
                  return (
                    <div key={c} className="grid grid-cols-[180px_1fr] gap-3 border-b border-line px-3.5 py-2.5 last:border-b-0">
                      <div className="flex flex-col gap-1"><span className="text-[13px] font-medium text-ink">{capLabel(c)}</span><LevelPill level={ev?.level ?? 'none'} /></div>
                      <div className="text-[13px] text-ink-2">{ev ? <>{ev.note}<div className="mt-0.5 text-[11px] text-zinc-500">{ev.source} · {ev.date}</div></> : <span className="text-zinc-400">Nothing on record. Absence of evidence is not evidence of absence.</span>}</div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {blocked ? (
            <Callout tone="critical" title="Not eligible for a move">{!p.consent ? 'No consent recorded for using evidence in transition decisions.' : 'This person has said they are not interested in moving. VEKTOR will not propose them.'}</Callout>
          ) : role && (
            <section className="rounded-xl border border-line p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="flex items-center gap-1.5 text-sm font-semibold text-ink"><Route size={15} className="text-brand-600" /> Transition plan</h3>
                  <p className="text-xs text-ink-2">Smallest credible path from current evidence to the role, plus a supervised trial.</p>
                </div>
                <AiButton running={plan.running} onClick={() => plan.run({ personId: p.id, roleId: role.id })}>{plan.result ? 'Regenerate' : 'Draft plan'}</AiButton>
              </div>
              {plan.running && <div className="mt-4 space-y-2"><Skeleton className="h-4 w-2/3" /><Skeleton className="h-20" /><Skeleton className="h-16" /></div>}
              {plan.error && <div className="mt-3 text-sm text-critical">{plan.error.message}</div>}
              {plan.result && !plan.running && <div className="mt-4 space-y-3"><AiMeta meta={plan.meta} /><TransitionPlan result={plan.result} /></div>}
            </section>
          )}

          {role && !blocked && (
            <section className="flex flex-wrap items-center gap-2 border-t border-line pt-4">
              <span className="mr-auto text-xs text-ink-2">Recorded in the audit trail. Nothing changes in the HRIS.</span>
              {move?.status === 'proposed' || move?.status === 'trial' ? (
                <button className="btn-secondary" disabled={saving} onClick={() => setMove('withdrawn')}><Ban size={15} /> Withdraw</button>
              ) : null}
              <button className={cx('btn-primary')} disabled={saving || move?.status === 'proposed' || move?.status === 'trial'} onClick={() => setMove('proposed')}>
                <FlaskConical size={15} /> {move?.status === 'proposed' ? 'Trial proposed' : 'Propose supervised trial'}
              </button>
            </section>
          )}
        </div>
      )}
    </Drawer>
  );
}
