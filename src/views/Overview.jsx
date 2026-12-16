import { Link } from 'react-router-dom';
import { Users, Workflow, Armchair, Scale, ArrowRight, TrendingUp, TrendingDown, Minus, CalendarClock, ShieldCheck } from 'lucide-react';
import { useApi, fmtDate } from '../lib/api.js';
import { PageHeader, Card, Stat, Badge, PageSkeleton, ErrorState, Tip, cx } from '../lib/ui.jsx';

export function WeekStepper({ week, weeks }) {
  return (
    <div className="flex items-start gap-1">
      {weeks.map((w) => (
        <Tip key={w.week} content={<><b>Week {w.week}: {w.name}</b><br />{w.detail}</>}>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className={cx('h-1.5 rounded-full', w.week < week ? 'bg-brand-500' : w.week === week ? 'bg-brand-500/50' : 'bg-zinc-200')} />
            <span className={cx('truncate text-[10.5px]', w.week === week ? 'font-medium text-ink' : 'text-ink-2')}>{w.name}</span>
          </div>
        </Tip>
      ))}
    </div>
  );
}

const DIRECTION = {
  rising: { icon: TrendingUp, tone: 'brand', label: 'Rising' },
  declining: { icon: TrendingDown, tone: 'serious', label: 'Declining' },
  stable: { icon: Minus, tone: 'neutral', label: 'Stable' },
};
export const decisionTone = (s) => (s.includes('Trials') || s.includes('internal') ? 'good' : s.includes('Awaiting') || s.includes('Hybrid') ? 'warn' : s.includes('external') ? 'serious' : s.includes('Evidence') ? 'blue' : 'neutral');

function BenchChart({ rows }) {
  const max = 3; // bench ratio is capped visually at 3 people per seat
  return (
    <div className="space-y-0">
      <div className="grid grid-cols-[minmax(150px,1.2fr)_64px_2fr_84px] items-center gap-3 border-b border-line pb-2 text-[11px] font-medium text-ink-2">
        <span>Capability</span><span className="text-right">Seats</span><span>People with demonstrated evidence, per seat</span><span>Bench</span>
      </div>
      {rows.map((r) => {
        const ratio = r.demonstrated / r.seats;
        const status = ratio < 1 ? { label: 'Thin', tone: 'critical' } : ratio < 2 ? { label: 'Narrow', tone: 'warn' } : { label: 'Deep', tone: 'good' };
        return (
          <Tip key={r.id} side="left" content={<><b>{r.label}</b><br />{r.seats} seats in target roles need it. {r.demonstrated} willing people in the transforming teams have demonstrated it; {r.partial} more have partial evidence.</>}>
            <div className="grid cursor-default grid-cols-[minmax(150px,1.2fr)_64px_2fr_84px] items-center gap-3 border-b border-line py-2 text-[13px] last:border-b-0 hover:bg-zinc-50/80">
              <span className="truncate text-ink">{r.label}</span>
              <span className="tnum text-right text-ink-2">{r.seats}</span>
              <div className="flex items-center gap-2">
                <div className="relative h-2.5 flex-1 rounded-full bg-zinc-100">
                  <div className="absolute inset-y-0 left-0 rounded-full bg-seq-550" style={{ width: `${Math.min(ratio / max, 1) * 100}%` }} />
                  <div className="absolute inset-y-[-3px] w-px bg-zinc-400" style={{ left: `${(1 / max) * 100}%` }} />
                </div>
                <span className="tnum w-10 text-right text-xs text-ink">{ratio.toFixed(1)}×</span>
              </div>
              <Badge tone={status.tone}>{status.label}</Badge>
            </div>
          </Tip>
        );
      })}
      <p className="pt-3 text-[11px] text-ink-2">The tick marks one person per seat. Counts only demonstrated evidence; partial evidence is in the tooltip. Bars stop at 3×.</p>
    </div>
  );
}

export default function Overview() {
  const { data, error, loading, reload } = useApi('/org');
  if (loading && !data) return <PageSkeleton />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  const { kpis, transformations, capabilityGap, decisions, alerts, weeks, company } = data;

  return (
    <>
      <PageHeader
        eyebrow={`${company.name} · ${company.hris}`}
        title="Workforce transitions"
        description="Where AI and automation are changing work, which new roles that creates, and whether your own people can fill them."
        actions={<><Link to="/decisions" className="btn-secondary"><Scale size={15} /> Decisions</Link><Link to="/transformations/tr-cs" className="btn-primary">Open live diagnostic <ArrowRight size={15} /></Link></>}
      />

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Stat label="People in scope" value={kpis.headcount.toLocaleString('en-IN')} hint={`${kpis.consentRate}% consented to evidence use`} icon={Users} />
        <Stat label="Teams in transition" value={kpis.teamsInTransition} hint="Support, Collections, Finance Ops" icon={Workflow} />
        <Stat label="New seats to fill" value={kpis.seatsToFill} hint={<><b className="text-ink">{kpis.seatsWithStrongInternal}</b> have a strong internal candidate</>} icon={Armchair} />
        <Stat label="Decisions open" value={kpis.decisionsPending} hint={`${kpis.newCapabilities} capabilities needed by new roles`} icon={Scale} tone="warn" />
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-3">
        <Card className="xl:col-span-2" title="Active transformations" subtitle="Each runs as a 4-week diagnostic before anyone is moved" pad={false}>
          <div className="divide-y divide-line">
            {transformations.map((t) => (
              <Link key={t.id} to={`/transformations/${t.id}`} className="group grid grid-cols-1 gap-4 px-5 py-4 hover:bg-zinc-50/70 md:grid-cols-[1.4fr_1fr]">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Badge tone="brand">{t.deptName}</Badge>
                    <span className="text-[11px] text-ink-2">{t.headcount} people · since {fmtDate(t.started)}</span>
                  </div>
                  <div className="mt-1.5 truncate text-sm font-medium text-ink group-hover:text-brand-700">{t.title}</div>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-2">
                    <span><b className="tnum text-ink">{t.freed}%</b> of capacity freed</span>
                    <span><b className="tnum text-ink">{t.emerging}%</b> new work</span>
                    <span><b className="tnum text-ink">{t.roles.reduce((s, r) => s + r.seats, 0)}</b> seats in {t.roles.length} new roles</span>
                  </div>
                </div>
                <div className="flex flex-col justify-center gap-2">
                  <WeekStepper week={t.week} weeks={weeks} />
                </div>
              </Link>
            ))}
          </div>
        </Card>

        <Card title="Decisions due" subtitle="Internal, external or hybrid, per role" pad={false} actions={<Link to="/decisions" className="link text-xs">All</Link>}>
          <ul className="divide-y divide-line">
            {decisions.slice(0, 5).map((d) => (
              <li key={d.roleId}>
                <Link to={`/transformations/${d.transformationId}?tab=decision&role=${d.roleId}`} className="flex items-start gap-3 px-5 py-3 hover:bg-zinc-50/70">
                  <CalendarClock size={15} className="mt-0.5 text-zinc-400" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13px] font-medium text-ink">{d.roleTitle}</div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[11.5px] text-ink-2"><Badge tone={decisionTone(d.status)}>{d.status}</Badge>{d.seats} seats · due {fmtDate(d.due)}</div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-3">
        <Card className="xl:col-span-2" title="Internal bench for the capabilities new roles need" subtitle={`Seats across all target roles vs. the ${data.benchSize} people in transforming teams who are interested in or open to a move. Thinnest first.`}>
          <BenchChart rows={[...capabilityGap].sort((a, b) => a.demonstrated / a.seats - b.demonstrated / b.seats)} />
        </Card>
        <Card title="Forecast signals" subtitle="External demand shifts, next 6–18 months" actions={<Badge tone="neutral">Synthetic</Badge>} pad={false}
          footer={<Link to="/forecast" className="link inline-flex items-center gap-1">Open forecast <ArrowRight size={12} /></Link>}>
          <ul className="divide-y divide-line">
            {alerts.map((a) => {
              const d = DIRECTION[a.direction];
              return (
                <li key={a.cluster_id} className="px-5 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-medium text-ink">{a.name}</span>
                    <Badge tone={d.tone} icon={d.icon}>{d.label}</Badge>
                  </div>
                  <div className="mt-1 text-[11.5px] text-ink-2">Confidence {a.confidence}% · about {a.horizon_months} months</div>
                  <div className="mt-1 line-clamp-2 text-xs text-ink-2">{a.recommended_action}</div>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>

      <div className="mt-5 flex items-center gap-2 text-[11.5px] text-ink-2">
        <ShieldCheck size={13} className="text-good" /> No individual is ranked or scored. Shortlists list evidence; managers and employees confirm every move.
      </div>
    </>
  );
}
