import { useMemo } from 'react';
import { CAPABILITIES } from '../../shared/capabilities.js';
import { EMPLOYEES, ROLES } from '../data/scenario.js';

const LV = {
  demonstrated: { label: 'Demonstrated', cls: 'lv-d' },
  partial: { label: 'Partial', cls: 'lv-p' },
  none: { label: 'No evidence yet', cls: 'lv-n' },
};
const capLabel = (id) => CAPABILITIES.find((c) => c.id === id)?.label ?? id;
export const levelOf = (emp, cap) => emp.evidence[cap]?.level ?? 'none';

export default function Evidence({ roleId, setRoleId, empId, setEmpId, goPlan }) {
  const role = ROLES.find((r) => r.id === roleId);
  const rows = useMemo(() => {
    return EMPLOYEES.map((e) => {
      const d = role.needs.filter((c) => levelOf(e, c) === 'demonstrated').length;
      const p = role.needs.filter((c) => levelOf(e, c) === 'partial').length;
      return { e, d, p };
    }).sort((a, b) => b.d - a.d || b.p - a.p);
  }, [role]);
  const sel = EMPLOYEES.find((e) => e.id === empId);
  const gaps = role.needs.filter((c) => levelOf(sel, c) !== 'demonstrated');
  const dem = role.needs.filter((c) => levelOf(sel, c) === 'demonstrated');

  return (
    <section>
      <h2>Who has evidence for the new work?</h2>
      <p className="lead">
        VEKTOR does not score potential. For each required capability it shows what is demonstrated, what is
        partial, and what has no evidence yet, with the source and date. Rows are ordered by evidence coverage
        only, which is not a ranking of people.
      </p>

      <div className="rolepick">
        {ROLES.map((r) => (
          <button key={r.id} className={r.id === roleId ? 'on' : ''} onClick={() => setRoleId(r.id)}>{r.title}</button>
        ))}
      </div>

      <div className="grid2 stack">
        <div className="matrix-wrap">
          <table className="matrix">
            <thead>
              <tr>
                <th>Employee</th>
                {role.needs.map((c) => <th key={c}>{capLabel(c)}</th>)}
                <th>Flags</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ e, d }) => (
                <tr key={e.id} className={e.id === empId ? 'sel' : ''} onClick={() => setEmpId(e.id)}>
                  <td><b>{e.id}</b><small>{e.role}, {e.tenure}</small><small>{d} of {role.needs.length} demonstrated</small></td>
                  {role.needs.map((c) => {
                    const l = levelOf(e, c);
                    return <td key={c}><span className={`cell ${LV[l].cls}`} title={e.evidence[c]?.note ?? 'No evidence recorded'}>{LV[l].label}</span></td>;
                  })}
                  <td className="flags">
                    <span className={`tag int-${e.interest.replace(' ', '-')}`}>Interest: {e.interest}</span>
                    <span className={`tag mgr-${e.manager.replace(' ', '-')}`}>Manager: {e.manager}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <aside className="panel">
          <h3>{sel.id} <small>{sel.role}</small></h3>
          <h4>Evidence behind each capability</h4>
          <ul className="evlist">
            {role.needs.map((c) => {
              const ev = sel.evidence[c];
              const l = levelOf(sel, c);
              return (
                <li key={c}>
                  <span className={`cell ${LV[l].cls}`}>{LV[l].label}</span> <b>{capLabel(c)}</b>
                  <small>{ev ? `${ev.note} (${ev.source}, ${ev.date})` : 'Nothing recorded yet'}</small>
                </li>
              );
            })}
          </ul>

          <div className="can">
            <h4>What we can reasonably conclude</h4>
            <p>
              {sel.id} has demonstrated {dem.length} of {role.needs.length} required capabilities
              {dem.length ? ` (${dem.map(capLabel).join(', ')})` : ''}. {gaps.length ? `${gaps.length} still need development or assessment.` : 'No evidence gaps remain.'}
            </p>
          </div>
          <div className="cannot">
            <h4>What we cannot conclude</h4>
            <p>That they will succeed in the role, how quickly they will learn, or that they are a better fit than anyone else without a human assessment and a supervised trial.</p>
          </div>

          <h4>Before any move</h4>
          <ul className="checks">
            <li className={sel.interest === 'interested' || sel.interest === 'open' ? 'ok' : 'stop'}>Employee interest: {sel.interest}</li>
            <li className={sel.manager === 'supportive' ? 'ok' : 'stop'}>Manager release: {sel.manager}</li>
            <li className="ok">Employee can see and challenge this profile (consent on file)</li>
            <li className="todo">A person reviews every source above</li>
          </ul>
          <button className="primary" onClick={goPlan}>Build transition plan</button>
        </aside>
      </div>
    </section>
  );
}
