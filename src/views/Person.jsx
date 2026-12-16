import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronLeft, MapPin, Clock, UserRound, Eye } from 'lucide-react';
import { useApi } from '../lib/api.js';
import { PageHeader, Card, Badge, LevelPill, INTEREST, MANAGER, capLabel, Avatar, PageSkeleton, ErrorState, Callout } from '../lib/ui.jsx';
import PersonDrawer, { MOVE } from '../components/PersonDrawer.jsx';
import { CAPABILITIES } from '../../shared/capabilities.js';

export function EvidenceList({ evidence }) {
  const entries = CAPABILITIES.filter((c) => evidence[c.id]).sort((a, b) => (evidence[a.id].level === 'demonstrated' ? -1 : 1) - (evidence[b.id].level === 'demonstrated' ? -1 : 1));
  if (!entries.length) return <div className="text-sm text-ink-2">No evidence on record yet.</div>;
  return (
    <div className="divide-y divide-line">
      {entries.map((c) => {
        const e = evidence[c.id];
        return (
          <div key={c.id} className="grid grid-cols-[200px_1fr_auto] items-start gap-4 py-3">
            <div><div className="text-[13px] font-medium text-ink">{c.label}</div><div className="text-[11px] text-ink-2">{c.group}</div></div>
            <div className="text-[13px] text-ink-2">{e.note}<div className="mt-0.5 text-[11px] text-zinc-500">{e.source} · {e.date}</div></div>
            <LevelPill level={e.level} />
          </div>
        );
      })}
    </div>
  );
}

export function RoleFit({ roles, onOpen }) {
  return (
    <div className="divide-y divide-line">
      {roles.map((r) => (
        <button key={r.id} onClick={() => onOpen?.(r)} className="flex w-full items-center gap-3 py-2.5 text-left hover:bg-zinc-50/70">
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] font-medium text-ink">{r.title}</div>
            <div className="truncate text-[11px] text-ink-2">{r.transformationTitle}{r.sameTeam ? ' · own department' : ''}</div>
          </div>
          <div className="flex gap-0.5" aria-label={`${r.demonstrated} demonstrated, ${r.partial} partial of ${r.needs.length}`}>
            {r.needs.map((c, i) => <span key={c} className={`h-4 w-1.5 rounded-sm ${i < r.demonstrated ? 'bg-seq-550' : i < r.demonstrated + r.partial ? 'bg-seq-250' : 'bg-zinc-200'}`} />)}
          </div>
          <span className="tnum w-10 text-right text-xs text-ink-2">{r.demonstrated}/{r.needs.length}</span>
          {r.move && <Badge tone={MOVE[r.move.status].tone}>{MOVE[r.move.status].label}</Badge>}
        </button>
      ))}
    </div>
  );
}

export default function Person() {
  const { id } = useParams();
  const { data: p, error, loading, reload } = useApi(`/people/${id}`);
  const [role, setRole] = useState(null);
  if (loading && !p) return <PageSkeleton />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  return (
    <>
      <Link to="/people" className="mb-3 inline-flex items-center gap-1 text-xs text-ink-2 hover:text-ink"><ChevronLeft size={14} /> People</Link>
      <PageHeader title={<span className="flex items-center gap-3"><Avatar name={p.name} size="lg" /><span>{p.name}<span className="block text-sm font-normal text-ink-2">{p.role} · {p.deptName}</span></span></span>}
        actions={<><Badge tone={INTEREST[p.interest].tone}>Move interest: {INTEREST[p.interest].label}</Badge><Badge tone={MANAGER[p.manager].tone}>Manager: {MANAGER[p.manager].label}</Badge></>} />
      <div className="mb-5 flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-ink-2">
        <span className="tnum">{p.id}</span><span className="tnum">Grade {p.grade}</span>
        <span className="inline-flex items-center gap-1"><Clock size={13} /> {p.tenure}</span>
        <span className="inline-flex items-center gap-1"><MapPin size={13} /> {p.location}</span>
        {p.managerName && <span className="inline-flex items-center gap-1"><UserRound size={13} /> Reports to <Link className="link" to={`/people/${p.managerId}`}>{p.managerName}</Link></span>}
        <span className="inline-flex items-center gap-1"><Eye size={13} /> {p.name.split(' ')[0]} can see this page</span>
      </div>
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-5">
        <Card className="xl:col-span-3" title="Capability evidence" subtitle={`${p.demonstratedCount} demonstrated · ${p.evidenceCount - p.demonstratedCount} partial`}>
          <EvidenceList evidence={p.evidence} />
          {p.challenges.length > 0 && <div className="mt-4"><Callout tone="warn" title={`${p.challenges.length} open challenge${p.challenges.length > 1 ? 's' : ''} from ${p.name.split(' ')[0]}`}>{p.challenges.map((c) => <div key={c.id}><b>{capLabel(c.capabilityId)}:</b> {c.message}</div>)}</Callout></div>}
        </Card>
        <div className="space-y-5 xl:col-span-2">
          <Card title="Fit with new roles" subtitle="Demonstrated capabilities out of those each role needs">
            <RoleFit roles={p.adjacentRoles} onOpen={setRole} />
          </Card>
          {p.reports.length > 0 && (
            <Card title="Direct reports" subtitle={`${p.reports.length} people`}>
              <div className="flex flex-wrap gap-1.5">{p.reports.slice(0, 18).map((r) => <Link key={r.id} to={`/people/${r.id}`} className="rounded-md bg-zinc-50 px-2 py-1 text-xs text-ink ring-1 ring-line hover:bg-zinc-100">{r.name}</Link>)}</div>
            </Card>
          )}
        </div>
      </div>
      <PersonDrawer personId={role ? p.id : null} role={role} onClose={() => setRole(null)} onChanged={reload} />
    </>
  );
}
