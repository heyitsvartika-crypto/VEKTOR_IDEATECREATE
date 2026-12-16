import { Link } from 'react-router-dom';
import { ArrowRight, Plus } from 'lucide-react';
import { useApi, fmtDate } from '../lib/api.js';
import { PageHeader, Badge, PageSkeleton, ErrorState, Tip } from '../lib/ui.jsx';
import { WeekStepper } from './Overview.jsx';

export default function Transformations() {
  const { data, error, loading, reload } = useApi('/org');
  if (loading && !data) return <PageSkeleton />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  return (
    <>
      <PageHeader title="Transformations" description="A transformation is one change to how a team works. Each one gets a work map, an evidence review and a decision before anyone moves."
        actions={<Tip content="New transformations are scoped with the business owner in week 1 of a pilot."><button className="btn-primary"><Plus size={15} /> New transformation</button></Tip>} />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {data.transformations.map((t) => {
          const seats = t.roles.reduce((s, r) => s + r.seats, 0);
          const strong = t.roles.reduce((s, r) => s + Math.min(r.strong, r.seats), 0);
          return (
            <Link key={t.id} to={`/transformations/${t.id}`} className="card group flex flex-col p-5 transition-shadow hover:shadow-md">
              <div className="flex items-center justify-between">
                <Badge tone="brand">{t.deptName}</Badge>
                <span className="text-[11px] text-ink-2">Week {t.week} of 4</span>
              </div>
              <h2 className="mt-3 text-[15px] font-semibold leading-snug text-ink group-hover:text-brand-700">{t.title}</h2>
              <p className="mt-1 text-xs text-ink-2">Owner: {t.owner} · since {fmtDate(t.started)}</p>
              <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg bg-zinc-50 p-3 text-center">
                <div><div className="tnum text-lg font-semibold text-ink">{t.headcount}</div><div className="text-[10.5px] text-ink-2">people</div></div>
                <div><div className="tnum text-lg font-semibold text-ink">{t.freed}%</div><div className="text-[10.5px] text-ink-2">capacity freed</div></div>
                <div><div className="tnum text-lg font-semibold text-ink">{strong}/{seats}</div><div className="text-[10.5px] text-ink-2">seats with bench</div></div>
              </div>
              <div className="mt-4 space-y-1.5">
                {t.roles.map((r) => (
                  <div key={r.id} className="flex items-center justify-between text-xs">
                    <span className="truncate text-ink">{r.title}</span>
                    <span className="tnum text-ink-2">{r.seats} seats</span>
                  </div>
                ))}
              </div>
              <div className="mt-5"><WeekStepper week={t.week} weeks={data.weeks} /></div>
              <div className="mt-4 flex items-center gap-1 text-xs font-medium text-brand-600">Open <ArrowRight size={13} /></div>
            </Link>
          );
        })}
      </div>
    </>
  );
}
