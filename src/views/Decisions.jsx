import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { useApi, fmtDate } from '../lib/api.js';
import { PageHeader, Card, Badge, PageSkeleton, ErrorState, cx } from '../lib/ui.jsx';
import { decisionTone } from './Overview.jsx';
import DecisionPanel from '../components/DecisionPanel.jsx';

export default function Decisions() {
  const { data, error, loading, reload } = useApi('/decisions');
  const [sel, setSel] = useState('r1');
  if (loading && !data) return <PageSkeleton />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  const d = data.decisions.find((x) => x.roleId === sel) ?? data.decisions[0];
  return (
    <>
      <PageHeader title="Decisions" description="Build, buy or both, for every role a transformation creates. Each decision is taken by people in a workshop; VEKTOR prepares the evidence and the numbers." />
      <Card pad={false}>
        <table className="w-full">
          <thead className="table-head"><tr><th>Role</th><th>Transformation</th><th className="!text-right">Seats</th><th>Status</th><th>Due</th><th>Note</th><th /></tr></thead>
          <tbody>
            {data.decisions.map((x) => (
              <tr key={x.roleId} onClick={() => setSel(x.roleId)} className={cx('table-row cursor-pointer', sel === x.roleId ? 'bg-brand-50/50' : 'hover:bg-zinc-50/70')}>
                <td className="font-medium text-ink">{x.roleTitle}</td>
                <td className="text-ink-2">{x.deptName}</td>
                <td className="tnum text-right">{x.seats}</td>
                <td><Badge tone={decisionTone(x.status)}>{x.status}</Badge></td>
                <td className="whitespace-nowrap text-ink-2">{fmtDate(x.due)}</td>
                <td className="max-w-sm text-xs text-ink-2">{x.note}</td>
                <td><Link onClick={(e) => e.stopPropagation()} to={`/transformations/${x.transformationId}?tab=evidence&role=${x.roleId}`} className="link inline-flex items-center gap-0.5 text-xs">Evidence <ArrowUpRight size={12} /></Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <h2 className="mb-3 mt-8 text-base font-semibold text-ink">{d.roleTitle} <span className="font-normal text-ink-2">· {d.seats} seats</span></h2>
      <DecisionPanel role={{ id: d.roleId, title: d.roleTitle, seats: d.seats }} />
    </>
  );
}
