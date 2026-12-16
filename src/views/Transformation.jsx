import { TASKS, STATUS } from '../data/scenario.js';

export default function Transformation() {
  const sum = (arr, f) => arr.reduce((s, t) => s + f(t), 0);
  const automatedToday = sum(TASKS.filter((t) => t.status === 'automated'), (t) => t.today);
  const automatedLeft = sum(TASKS.filter((t) => t.status === 'automated'), (t) => t.future);
  const emerging = sum(TASKS.filter((t) => t.status === 'emerging'), (t) => t.future);
  const futureTotal = sum(TASKS, (t) => t.future);

  return (
    <section>
      <h2>What work is actually changing?</h2>
      <p className="lead">
        VEKTOR starts from the work, not from a trending skill. First map which tasks disappear, change or
        newly appear when the AI assistant goes live. The new work then defines which capabilities the team needs.
      </p>

      <div className="stats">
        <div className="stat"><b>{automatedToday - automatedLeft}%</b><span>of today&apos;s capacity freed by automation</span></div>
        <div className="stat"><b>{emerging}%</b><span>new work that has to be staffed</span></div>
        <div className="stat"><b>{futureTotal}%</b><span>of today&apos;s capacity still needed overall</span></div>
      </div>

      <div className="table">
        <div className="trow thead">
          <div>Task</div><div>Status</div><div>Share of capacity: today &rarr; after rollout</div>
        </div>
        {TASKS.map((t) => (
          <div className="trow" key={t.id}>
            <div>{t.name}</div>
            <div><span className={`chip ${STATUS[t.status].cls}`}>{STATUS[t.status].label}</span></div>
            <div className="bars">
              <div className="bar today" style={{ width: `${t.today * 2.4}px` }} />
              <span className="num">{t.today}%</span>
              <span className="arrow">&rarr;</span>
              <div className={`bar future ${STATUS[t.status].cls}`} style={{ width: `${t.future * 2.4}px` }} />
              <span className="num">{t.future}%</span>
            </div>
          </div>
        ))}
      </div>
      <p className="note">
        Illustrative assumptions. In a pilot, the business owner and the team validate these numbers in a workshop,
        not an algorithm.
      </p>
    </section>
  );
}
