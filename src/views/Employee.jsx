import { useState } from 'react';
import { MessageSquareWarning, Eye, Check, FlaskConical, Lock } from 'lucide-react';
import { useApi, post, fmtDate } from '../lib/api.js';
import { useApp } from '../components/Shell.jsx';
import { PageHeader, Card, Badge, Avatar, PageSkeleton, ErrorState, Callout, capLabel, cx } from '../lib/ui.jsx';
import { EvidenceList, RoleFit } from './Person.jsx';
import { MOVE } from '../components/PersonDrawer.jsx';

const CHOICES = [
  { id: 'interested', label: 'Yes, I am interested' },
  { id: 'open', label: 'Open to talking' },
  { id: 'not interested', label: 'Not right now' },
];

export default function Employee() {
  const { personas } = useApp();
  const id = personas?.employee?.id;
  const { data: p, error, loading, reload } = useApi(id ? `/people/${id}` : null);
  const [cap, setCap] = useState('');
  const [msg, setMsg] = useState('');
  const [sent, setSent] = useState(false);
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!p) return <PageSkeleton />;
  const offer = p.adjacentRoles.find((r) => r.move);
  const setInterest = async (interest) => { await post(`/people/${p.id}/interest`, { interest }); reload(); };
  const respond = async (status) => { await post('/moves', { personId: p.id, roleId: offer.id, status, by: 'Employee' }); reload(); };
  const challenge = async () => { await post(`/people/${p.id}/challenge`, { capabilityId: cap, message: msg }); setSent(true); setMsg(''); reload(); };

  return (
    <>
      <PageHeader eyebrow="Employee view" title={<span className="flex items-center gap-3"><Avatar name={p.name} size="lg" /><span>Hi {p.name.split(' ')[0]}<span className="block text-sm font-normal text-ink-2">{p.role} · {p.deptName} · {p.tenure}</span></span></span>} />
      <Callout tone="info" icon={Eye} title="You see exactly what HR sees about you">Every piece of evidence below is visible to you. If something is wrong or missing, challenge it. Nobody can be proposed for a move without your agreement.</Callout>

      {offer && (
        <div className="card mt-5 border-brand-200 bg-gradient-to-r from-brand-50/80 to-white p-5">
          <div className="flex flex-wrap items-start gap-4">
            <span className="grid size-10 place-items-center rounded-xl bg-brand-600 text-white"><FlaskConical size={18} /></span>
            <div className="min-w-0 flex-1">
              <div className="text-[15px] font-semibold text-ink">You have been invited to a supervised trial: {offer.title}</div>
              <div className="mt-0.5 text-[13px] text-ink-2">Part of “{offer.transformationTitle}”. Two weeks at 40% of your time, reviewed against the same checklist as current staff. You can return to your current role at any point.</div>
              <div className="mt-2 flex flex-wrap gap-2"><Badge tone={MOVE[offer.move.status].tone}>{MOVE[offer.move.status].label}</Badge><span className="text-xs text-ink-2">since {fmtDate(offer.move.at)}</span></div>
            </div>
            {offer.move.status === 'proposed' || offer.move.status === 'released' ? (
              <div className="flex gap-2">
                <button className="btn-secondary" onClick={() => respond('declined-employee')}>Decline</button>
                <button className="btn-primary" onClick={() => respond('accepted-employee')}><Check size={15} /> I would like to try</button>
              </div>
            ) : null}
          </div>
        </div>
      )}

      <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-5">
        <div className="space-y-5 xl:col-span-3">
          <Card title="My capability evidence" subtitle="Where each item came from, and when"><EvidenceList evidence={p.evidence} /></Card>
          <Card title="Challenge or add evidence" subtitle="Goes to HR for review. You will see the outcome here.">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-[220px_1fr]">
              <select className="input" value={cap} onChange={(e) => { setCap(e.target.value); setSent(false); }}>
                <option value="">Choose a capability…</option>
                {Object.keys(p.evidence).map((c) => <option key={c} value={c}>{capLabel(c)} (on record)</option>)}
                <option disabled>──────────</option>
                {['sql', 'eval_sampling', 'prompt_design', 'workflow_automation', 'data_storytelling'].filter((c) => !p.evidence[c]).map((c) => <option key={c} value={c}>{capLabel(c)} (add new)</option>)}
              </select>
              <textarea className="input h-20 py-2" placeholder="e.g. I built the weekly repeat-contact query the team uses; link to the dashboard attached." value={msg} onChange={(e) => { setMsg(e.target.value); setSent(false); }} />
            </div>
            <div className="mt-3 flex items-center justify-end gap-3">
              {sent && <span className="inline-flex items-center gap-1 text-xs text-good-ink"><Check size={13} /> Sent to HR</span>}
              <button className="btn-primary" disabled={!cap || !msg.trim()} onClick={challenge}><MessageSquareWarning size={15} /> Submit</button>
            </div>
            {p.challenges.length > 0 && (
              <ul className="mt-4 divide-y divide-line border-t border-line">
                {p.challenges.map((c) => <li key={c.id} className="flex items-start justify-between gap-3 py-2.5 text-[13px]"><span><b className="text-ink">{capLabel(c.capabilityId)}:</b> <span className="text-ink-2">{c.message}</span></span><Badge tone="warn">{c.status}</Badge></li>)}
              </ul>
            )}
          </Card>
        </div>
        <div className="space-y-5 xl:col-span-2">
          <Card title="Would you consider a new role?" subtitle="Your answer is shared with HR only, never with your manager without your consent">
            <div className="grid gap-2">
              {CHOICES.map((c) => (
                <button key={c.id} onClick={() => setInterest(c.id)} className={cx('flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-left text-sm', p.interest === c.id ? 'border-brand-500 bg-brand-50/60 font-medium text-ink' : 'border-line hover:bg-zinc-50 text-ink-2')}>
                  {c.label}{p.interest === c.id && <Check size={15} className="text-brand-600" />}
                </button>
              ))}
            </div>
          </Card>
          <Card title="Roles opening up" subtitle="How your evidence lines up with each new role"><RoleFit roles={p.adjacentRoles} /></Card>
          <div className="flex items-center gap-2 px-1 text-[11.5px] text-ink-2"><Lock size={12} /> No score, ranking or prediction about you exists in VEKTOR.</div>
        </div>
      </div>
    </>
  );
}
