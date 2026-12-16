import { useState } from 'react';
import { DEFAULTS, FIELDS, compute, inr } from '../lib/cost.js';

export default function Decision() {
  const [a, setA] = useState(DEFAULTS);
  const r = compute(a);
  const groups = [...new Set(FIELDS.map((f) => f.group))];
  const cheaper = r.internal.total < r.external.total ? 'Internal transition' : 'External hire';
  const faster = r.internal.timeToProductive < r.external.timeToProductive ? 'Internal transition' : 'External hire';

  return (
    <section>
      <h2>Is it actually better to redeploy than to hire?</h2>
      <p className="lead">
        A total cost of capability comparison with every assumption visible. Internal is not automatically cheaper,
        and external is not automatically faster. Change any number to see the answer change.
      </p>
      <div className="banner warn">Every default below is an assumption, not a market statistic. Replace with the customer&apos;s own figures.</div>

      <div className="cmp">
        {[['Internal transition', r.internal], ['External hire', r.external]].map(([name, d]) => (
          <div className="panel" key={name}>
            <h3>{name}</h3>
            <div className="big">{inr(d.total)}</div>
            <div className="sub">expected total cost of capability</div>
            <div className="big small">{d.timeToProductive} months</div>
            <div className="sub">time to productive capability</div>
            <ul className="lines">
              {d.lines.map((l) => <li key={l.label}><span>{l.label}</span><b>{inr(l.value)}</b></li>)}
            </ul>
          </div>
        ))}
      </div>
      <p className="verdict">With these assumptions: <b>{cheaper}</b> costs less, and <b>{faster}</b> reaches productive capability sooner.</p>

      <div className="inputs">
        {groups.map((g) => (
          <fieldset key={g}>
            <legend>{g}</legend>
            {FIELDS.filter((f) => f.group === g).map((f) => (
              <label key={f.key}>
                <span>{f.label}</span>
                <input type="number" value={a[f.key]} min="0" step="any"
                  onChange={(e) => setA({ ...a, [f.key]: Number(e.target.value) || 0 })} />
              </label>
            ))}
          </fieldset>
        ))}
      </div>
      <button className="ghost" onClick={() => setA(DEFAULTS)}>Reset to defaults</button>
    </section>
  );
}
