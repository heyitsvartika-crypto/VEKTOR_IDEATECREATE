import { CAPABILITIES } from '../../shared/capabilities.js';
import { ACTIONS, EMPLOYEES, ROLES } from '../data/scenario.js';
import { inr } from '../lib/cost.js';
import { levelOf } from './Evidence.jsx';

const capLabel = (id) => CAPABILITIES.find((c) => c.id === id)?.label ?? id;

export default function Plan({ roleId, setRoleId, empId, setEmpId }) {
  const role = ROLES.find((r) => r.id === roleId);
  const emp = EMPLOYEES.find((e) => e.id === empId);
  const gaps = role.needs.filter((c) => levelOf(emp, c) !== 'demonstrated');
  const steps = gaps.map((c) => ({ c, ...ACTIONS[c], partial: levelOf(emp, c) === 'partial' }));
  const weeks = steps.reduce((s, x) => s + x.weeks, 0);
  const cost = steps.reduce((s, x) => s + x.cost, 0);
  const blocked = emp.interest === 'not interested';

  return (
    <section>
      <h2>A transition plan a manager and an employee can both read</h2>
      <p className="lead">The plan is advisory. It shows the smallest credible path, the supervised trial, and the human decisions it depends on.</p>

      <div className="pickers">
        <label>Employee
          <select value={empId} onChange={(e) => setEmpId(e.target.value)}>
            {EMPLOYEES.map((e) => <option key={e.id} value={e.id}>{e.id} - {e.role}</option>)}
          </select>
        </label>
        <label>Target role
          <select value={roleId} onChange={(e) => setRoleId(e.target.value)}>
            {ROLES.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}
          </select>
        </label>
      </div>

      {blocked && (
        <div className="banner stop">
          {emp.id} has said they are not interested in this move. The plan stops here. A system should never push a transition the employee does not want.
        </div>
      )}
      {emp.manager === 'conflicted' && !blocked && (
        <div className="banner warn">
          The current manager is reluctant to release this person. See the release plan below before going further.
        </div>
      )}

      <div className="grid2">
        <div className="panel">
          <h3>Development path to {role.title}</h3>
          {steps.length === 0 ? <p>No evidence gaps. Move straight to the supervised trial.</p> : (
            <ol className="steps">
              {steps.map((s) => (
                <li key={s.c}>
                  <b>{capLabel(s.c)}</b> <span className="chip st-stable">{s.partial ? 'partial evidence' : 'no evidence yet'}</span>
                  <small>{s.action} - {s.weeks} weeks, about {inr(s.cost)}</small>
                </li>
              ))}
            </ol>
          )}
          <p className="note">Up to {weeks} weeks if run one after another, fewer if run in parallel. Direct cost about {inr(cost)}. Illustrative.</p>
        </div>

        <div className="panel">
          <h3>Supervised trial, then a decision</h3>
          <ol className="steps">
            <li><b>Weeks 1 to 2:</b> a short supervised assignment on real work from the target role.<small>Tests the role before anyone is moved permanently.</small></li>
            <li><b>Week 6 review:</b> employee, current manager and the new manager look at the work produced.<small>Go, extend the trial, or stop. The employee has an equal say.</small></li>
            <li><b>After the move:</b> track time to productive capability, performance and retention.<small>This is how the transition method improves over time.</small></li>
          </ol>
          <h4>Release plan for the current manager</h4>
          <p className="note">
            Design hypothesis to test in the pilot, not a proven fix: fund the backfill from the transformation budget,
            and credit managers whose people move into priority roles, so releasing talent does not cost them.
          </p>
        </div>
      </div>
    </section>
  );
}
