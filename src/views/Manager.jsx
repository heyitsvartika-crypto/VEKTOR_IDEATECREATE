import { useState } from 'react';
import { Check, X, Users, Inbox, LifeBuoy, ArrowRightLeft } from 'lucide-react';
import { useApi, post, fmtDate } from '../lib/api.js';
import { useApp } from '../components/Shell.jsx';
import { PageHeader, Card, Badge, Avatar, INTEREST, PageSkeleton, ErrorState, Stat, Empty, Callout, cx } from '../lib/ui.jsx';
import { MOVE } from '../components/PersonDrawer.jsx';

function Request({ r, onDone }) {
  const [mode, setMode] = useState(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const decide = async (status) => {
    setBusy(true);
    await post('/moves', { personId: r.person.id, roleId: r.roleId, status, by: 'Line manager', note }).catch(() => {});
    setBusy(false); setMode(null); onDone();
  };
  const pending = r.status === 'proposed' || r.status === 'accepted-employee';
  return (
    <div className="rounded-xl border border-line p-4">
      <div className="flex flex-wrap items-center gap-3">
        <Avatar name={r.person.name} />
        <div className="min-w-0 flex-1">
          <div className="text-sm font-medium text-ink">{r.person.name} <span className="font-normal text-ink-2">→ {r.roleTitle}</span></div>
          <div className="text-xs text-ink-2">Supervised trial requested by {r.by} · {fmtDate(r.at)} · employee is {INTEREST[r.person.interest].label.toLowerCase()}</div>
        </div>
        <Badge tone={MOVE[r.status]?.tone}>{MOVE[r.status]?.label}</Badge>
      </div>
      {pending && !mode && (
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
          <span className="mr-auto text-xs text-ink-2">Trial is 2 weeks at 40% time. Backfill is funded from the transformation budget.</span>
          <button className="btn-secondary btn-sm" onClick={() => setMode('decline')}><X size={13} /> Not now</button>
          <button className="btn-primary btn-sm" disabled={busy} onClick={() => decide('released')}><Check size={13} /> Agree to release</button>
        </div>
      )}
      {mode === 'decline' && (
        <div className="mt-3 space-y-2 border-t border-line pt-3 fade-up">
          <label className="text-xs font-medium text-ink">What would need to be true for you to release them? (shared with HR)</label>
          <textarea className="input h-20 py-2" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. After the January peak, or once a backfill has joined." />
          <div className="flex justify-end gap-2"><button className="btn-ghost btn-sm" onClick={() => setMode(null)}>Cancel</button><button className="btn-primary btn-sm" disabled={busy || !note.trim()} onClick={() => decide('declined-manager')}>Send to HR</button></div>
        </div>
      )}
    </div>
  );
}

export default function Manager() {
  const { personas } = useApp();
  const id = personas?.manager?.id;
  const { data, error, loading, reload } = useApi(id ? `/manager/${id}` : null);
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!data) return <PageSkeleton />;
  const open = data.requests.filter((r) => r.status === 'proposed' || r.status === 'accepted-employee');
  return (
    <>
      <PageHeader eyebrow="Line manager view" title={`${data.manager.name.split(' ')[0]}'s team`} description={`${data.manager.role}, ${data.manager.deptName}. You see your own team only, and every request to move one of them.`} />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Stat label="Direct reports" value={data.reports.length} icon={Users} />
        <Stat label="Release requests" value={open.length} hint="Waiting for your answer" icon={Inbox} tone={open.length ? 'warn' : undefined} />
        <Stat label="Interested in a move" value={data.reports.filter((r) => r.interest === 'interested' || r.interest === 'open').length} hint="Interested or open" icon={ArrowRightLeft} />
      </div>
      <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-5">
        <Card className="xl:col-span-3" title="Release requests" subtitle="HR proposes; you and the employee both agree before anything starts">
          {data.requests.length === 0 ? <Empty icon={Inbox} title="No requests">When HR proposes a trial for someone in your team, it appears here.</Empty> : (
            <div className="space-y-3">{data.requests.map((r) => <Request key={r.person.id + r.roleId} r={r} onDone={reload} />)}</div>
          )}
          <div className="mt-4"><Callout tone="info" icon={LifeBuoy} title="Losing a strong performer?">If you agree, HR funds a backfill for the trial period from the transformation budget, and the person can return if the trial does not work out.</Callout></div>
        </Card>
        <Card className="xl:col-span-2" title="My team" pad={false}>
          <ul className="max-h-[560px] divide-y divide-line overflow-y-auto">
            {data.reports.map((p) => (
              <li key={p.id} className="flex items-center gap-3 px-5 py-2.5">
                <Avatar name={p.name} size="sm" />
                <div className="min-w-0 flex-1"><div className="truncate text-[13px] font-medium text-ink">{p.name}</div><div className="text-[11px] text-ink-2">{p.role} · {p.tenure}</div></div>
                <span className={cx('tnum text-xs', p.demonstratedCount ? 'text-ink' : 'text-zinc-400')}>{p.demonstratedCount} demonstrated</span>
                {p.moves.length > 0 && <span className="size-2 rounded-full bg-warn" title="Has a move request" />}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
