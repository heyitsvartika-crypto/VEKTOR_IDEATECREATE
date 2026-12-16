import { useState } from 'react';
import { SCENARIO, ROLES, EMPLOYEES } from './data/scenario.js';
import Transformation from './views/Transformation.jsx';
import Evidence from './views/Evidence.jsx';
import Plan from './views/Plan.jsx';
import Decision from './views/Decision.jsx';
import Extract from './views/Extract.jsx';
import Pitch from './views/Pitch.jsx';

const TABS = [
  ['transform', '1  Work changes'],
  ['evidence', '2  Talent evidence'],
  ['plan', '3  Transition plan'],
  ['decision', '4  Internal vs external'],
  ['extract', 'Live evidence extract'],
  ['pitch', 'Pitch'],
];

export default function App() {
  const [tab, setTab] = useState('transform');
  const [roleId, setRoleId] = useState(ROLES[0].id);
  const [empId, setEmpId] = useState(EMPLOYEES[0].id);
  const shared = { roleId, setRoleId, empId, setEmpId };

  return (
    <div className="app">
      <header className="top">
        <div className="brand">
          <span className="logo">V</span>
          <div>
            <h1>VEKTOR</h1>
            <p>Helps companies find the people they already have who could become the people they will need next.</p>
          </div>
        </div>
        <div className="scenario">
          <b>{SCENARIO.company}</b>
          <span>{SCENARIO.team} &middot; {SCENARIO.headcount} people &middot; {SCENARIO.trigger}</span>
          <em>Demo data. Nothing here is a real person or customer.</em>
        </div>
      </header>
      <nav className="tabs">
        {TABS.map(([id, label]) => (
          <button key={id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{label}</button>
        ))}
      </nav>
      <main>
        {tab === 'transform' && <Transformation />}
        {tab === 'evidence' && <Evidence {...shared} goPlan={() => setTab('plan')} />}
        {tab === 'plan' && <Plan {...shared} />}
        {tab === 'decision' && <Decision />}
        {tab === 'extract' && <Extract />}
        {tab === 'pitch' && <Pitch />}
      </main>
    </div>
  );
}
