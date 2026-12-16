import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, ChevronLeft, ChevronRight, Download } from 'lucide-react';
import { useApi } from '../lib/api.js';
import { PageHeader, Card, Badge, INTEREST, Avatar, ErrorState, Skeleton, Tip, cx } from '../lib/ui.jsx';

export default function People() {
  const [sp, setSp] = useSearchParams();
  const q = sp.get('q') ?? '';
  const dept = sp.get('dept') ?? '';
  const page = Number(sp.get('page') ?? 1);
  const sort = sp.get('sort') ?? 'name';
  const [text, setText] = useState(q);
  useEffect(() => setText(q), [q]);
  const { data: org } = useApi('/org');
  const { data, error, loading, reload } = useApi(`/people?q=${encodeURIComponent(q)}&dept=${dept}&page=${page}&size=20&sort=${sort}`);
  const set = (k, v) => setSp((p) => { v ? p.set(k, v) : p.delete(k); if (k !== 'page') p.delete('page'); return p; });
  const pages = data ? Math.ceil(data.total / data.size) : 1;

  return (
    <>
      <PageHeader title="People" description="Everyone in the HRIS export, with the capability evidence on record. Evidence is visible to the person it describes."
        actions={<Tip content="Exports go through the HR data owner during a pilot."><button className="btn-secondary"><Download size={15} /> Export</button></Tip>} />
      <Card pad={false}>
        <div className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-3">
          <form className="relative w-full max-w-sm" onSubmit={(e) => { e.preventDefault(); set('q', text); }}>
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input className="input pl-9" placeholder="Name, ID, role or capability (e.g. SQL)" value={text} onChange={(e) => setText(e.target.value)} />
          </form>
          <div className="flex flex-wrap gap-1.5">
            <button className={cx('btn-sm', !dept ? 'btn-primary' : 'btn-secondary')} onClick={() => set('dept', '')}>All</button>
            {org?.departments.map((d) => (
              <button key={d.id} className={cx('btn-sm', dept === d.id ? 'btn-primary' : 'btn-secondary')} onClick={() => set('dept', d.id)}>{d.name}</button>
            ))}
          </div>
          <select className="input ml-auto h-8 w-auto text-xs" value={sort} onChange={(e) => set('sort', e.target.value)}>
            <option value="name">Sort: name</option>
            <option value="evidence">Sort: most demonstrated evidence</option>
          </select>
        </div>
        {error ? <div className="p-5"><ErrorState error={error} onRetry={reload} /></div> : (
          <table className="w-full">
            <thead className="table-head"><tr><th>Person</th><th>Department</th><th>Grade</th><th>Tenure</th><th>Location</th><th>Evidence</th><th>Move interest</th></tr></thead>
            <tbody>
              {loading && !data ? [...Array(8)].map((_, i) => <tr key={i}><td colSpan={7} className="px-4 py-2"><Skeleton className="h-8" /></td></tr>) : data.rows.map((p) => (
                <tr key={p.id} className="table-row hover:bg-zinc-50/70">
                  <td>
                    <Link to={`/people/${p.id}`} className="flex items-center gap-2.5">
                      <Avatar name={p.name} size="sm" />
                      <div className="leading-tight"><div className="font-medium text-ink hover:text-brand-700">{p.name}</div><div className="text-[11px] text-ink-2">{p.id} · {p.role}</div></div>
                    </Link>
                  </td>
                  <td className="text-ink-2">{p.deptName}</td>
                  <td className="tnum text-ink-2">{p.grade}</td>
                  <td className="text-ink-2">{p.tenure}</td>
                  <td className="text-ink-2">{p.location}</td>
                  <td><span className="tnum text-ink">{p.demonstratedCount}</span><span className="text-ink-2"> demonstrated · {p.evidenceCount - p.demonstratedCount} partial</span></td>
                  <td><Badge tone={INTEREST[p.interest].tone}>{INTEREST[p.interest].label}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {data && (
          <div className="flex items-center justify-between border-t border-line px-5 py-3 text-xs text-ink-2">
            <span className="tnum">{data.total.toLocaleString('en-IN')} people{q && <> matching “{q}”</>}</span>
            <div className="flex items-center gap-2">
              <button className="btn-secondary btn-sm" disabled={page <= 1} onClick={() => set('page', String(page - 1))}><ChevronLeft size={13} /></button>
              <span className="tnum">Page {page} of {pages}</span>
              <button className="btn-secondary btn-sm" disabled={page >= pages} onClick={() => set('page', String(page + 1))}><ChevronRight size={13} /></button>
            </div>
          </div>
        )}
      </Card>
    </>
  );
}
