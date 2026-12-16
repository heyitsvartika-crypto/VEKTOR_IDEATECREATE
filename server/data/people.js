// DEMO DATA. Generates a deterministic, realistic-looking workforce for the fictional company.
// Same seed, same people, every run. Nothing here describes a real person.
import { CAPABILITIES } from '../../shared/capabilities.js';
import { DEPARTMENTS, TRANSFORMATIONS } from './org.js';

function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20261216);
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const chance = (p) => rand() < p;
const int = (a, b) => a + Math.floor(rand() * (b - a + 1));

const FIRST = ['Aarav', 'Ananya', 'Rohan', 'Priya', 'Kabir', 'Meera', 'Arjun', 'Diya', 'Vihaan', 'Isha', 'Aditya', 'Sneha', 'Rahul', 'Kavya', 'Siddharth', 'Neha', 'Varun', 'Pooja', 'Karthik', 'Divya', 'Nikhil', 'Shreya', 'Manish', 'Ritu', 'Harsh', 'Tanvi', 'Abhishek', 'Lakshmi', 'Gaurav', 'Swati', 'Imran', 'Farah', 'Joseph', 'Mary', 'Gurpreet', 'Simran', 'Suresh', 'Anjali', 'Vikram', 'Nandini', 'Deepak', 'Sana', 'Ravi', 'Aishwarya', 'Prakash', 'Zoya', 'Kiran', 'Bhavna', 'Arnav', 'Pallavi', 'Yusuf', 'Revathi', 'Sameer', 'Megha', 'Tushar', 'Nisha', 'Ashwin', 'Keerthi', 'Mohit', 'Fatima'];
const LAST = ['Sharma', 'Iyer', 'Reddy', 'Patel', 'Nair', 'Gupta', 'Kulkarni', 'Menon', 'Singh', 'Das', 'Rao', 'Joshi', 'Banerjee', 'Shetty', 'Khan', 'Fernandes', 'Pillai', 'Chatterjee', 'Deshpande', 'Verma', 'Hegde', 'Mishra', 'Bhat', 'Kapoor', 'Mehta', 'Sinha', 'Naidu', 'Qureshi', 'Dsouza', 'Ghosh', 'Agarwal', 'Pandey', 'Krishnan', 'Saxena', 'Thomas', 'Bose'];

const ROLES = {
  cs: [['Support Executive', 0.58, 'L1'], ['Senior Support Executive', 0.2, 'L2'], ['QA Associate', 0.07, 'L2'], ['Dispute Analyst', 0.06, 'L2'], ['Team Lead', 0.09, 'L3']],
  col: [['Collections Executive', 0.6, 'L1'], ['Senior Collections Executive', 0.2, 'L2'], ['Recovery Analyst', 0.1, 'L2'], ['Collections Team Lead', 0.1, 'L3']],
  fin: [['Accounts Payable Executive', 0.4, 'L1'], ['Reconciliation Analyst', 0.3, 'L2'], ['Senior Accountant', 0.2, 'L3'], ['Finance Ops Lead', 0.1, 'L4']],
  risk: [['Compliance Analyst', 0.45, 'L2'], ['Risk Analyst', 0.35, 'L2'], ['Senior Risk Manager', 0.2, 'L4']],
  eng: [['Software Engineer', 0.45, 'L2'], ['Senior Software Engineer', 0.25, 'L3'], ['QA Engineer', 0.12, 'L2'], ['DevOps Engineer', 0.08, 'L3'], ['Engineering Manager', 0.1, 'L4']],
  data: [['Data Analyst', 0.45, 'L2'], ['Senior Data Analyst', 0.25, 'L3'], ['Data Engineer', 0.2, 'L3'], ['Analytics Manager', 0.1, 'L4']],
  sales: [['Inside Sales Executive', 0.4, 'L1'], ['Relationship Manager', 0.35, 'L2'], ['Partnership Manager', 0.15, 'L3'], ['Sales Lead', 0.1, 'L4']],
};

// Probability a person in this department has any evidence for a capability.
const PROPENSITY = {
  cs: { conv_analysis: 0.5, kb_writing: 0.45, complaint_judgement: 0.6, product_knowledge: 0.5, consultative: 0.3, compliance_docs: 0.3, sql: 0.15, eval_sampling: 0.17, ai_failure: 0.28, prompt_design: 0.1, workflow_automation: 0.08, process_mapping: 0.15, coaching: 0.2 },
  col: { negotiation: 0.6, complaint_judgement: 0.5, compliance_docs: 0.45, risk_analytics: 0.15, sql: 0.15, product_knowledge: 0.4, data_storytelling: 0.12, conv_analysis: 0.25, prompt_design: 0.05, coaching: 0.15 },
  fin: { reconciliation: 0.7, process_mapping: 0.35, sql: 0.25, workflow_automation: 0.15, vendor_mgmt: 0.35, compliance_docs: 0.4, risk_analytics: 0.12, python: 0.08, stakeholder_mgmt: 0.2 },
  risk: { compliance_docs: 0.8, risk_analytics: 0.6, vendor_mgmt: 0.3, sql: 0.35, data_storytelling: 0.3, ai_failure: 0.15, stakeholder_mgmt: 0.3 },
  eng: { python: 0.7, workflow_automation: 0.4, prompt_design: 0.3, ai_failure: 0.25, eval_sampling: 0.22, sql: 0.45, process_mapping: 0.15, coaching: 0.15 },
  data: { sql: 0.9, python: 0.7, data_storytelling: 0.6, risk_analytics: 0.3, eval_sampling: 0.35, prompt_design: 0.15 },
  sales: { consultative: 0.7, product_knowledge: 0.6, negotiation: 0.5, stakeholder_mgmt: 0.5, data_storytelling: 0.12, complaint_judgement: 0.3 },
};

const NOTES = {
  conv_analysis: ['Ran monthly call-quality reviews for {n} agents', 'Scores {n0} conversations a month for QA', 'Peer reviewer on call samples {s} times'],
  eval_sampling: ['Designed the QA sampling plan used by the team', 'Built a weekly audit sample of {n0} cases', 'Used manual sampling in a pilot audit'],
  ai_failure: ['Flagged {n} assistant errors during the pilot', 'Logged bot failure patterns for the vendor', 'Tested the assistant informally on own time'],
  prompt_design: ['Rewrote {n} bot response templates now in production', 'Drafted intents for the reminder bot', 'Suggested prompt changes in the pilot channel'],
  workflow_automation: ['Built an automated escalation workflow saving {n} hours a week', 'Automated a weekly report with low-code tools', 'Completed an automation course'],
  kb_writing: ['Rewrote {n} macros adopted by the team', 'Maintains the team playbook', 'Edited {s} help articles'],
  process_mapping: ['Mapped the refund process end to end; adopted as the SOP', 'Documented the dispute flow for audit', 'Contributed to an SOP revision'],
  sql: ['Built a SQL dashboard tracking repeat contacts', 'Pulls case data with basic queries', 'Completed an internal SQL course'],
  python: ['Wrote a Python script that cut month-end checks by {n} hours', 'Uses notebooks for ad-hoc analysis', 'Self-taught Python basics'],
  data_storytelling: ['Presented the monthly operations insight pack to leadership', 'Built a team dashboard used in reviews', 'Shares weekly charts with the team'],
  risk_analytics: ['Built a roll-rate early warning segment', 'Supported delinquency segmentation work', 'Course on credit risk basics'],
  compliance_docs: ['Writes regulator-facing case summaries', 'Maintains audit-trail documentation', 'Annual compliance modules completed'],
  vendor_mgmt: ['Owns SLA reviews for {s} vendors', 'Supported a contract renewal', 'Tracks vendor tickets'],
  reconciliation: ['Clears {n0} reconciliation breaks a month', 'Owns month-end bank reconciliation', 'Supports reconciliation during close'],
  product_knowledge: ['Advanced loan and insurance certification', 'Full product certification', 'Basic product certification'],
  consultative: ['Highest conversion in the cross-sell pilot', 'Cross-sell pilot with measured conversion', 'Occasional advisory conversations'],
  complaint_judgement: ['Handles top-tier escalations', 'Named by {s} peers for de-escalation', 'Handles standard complaints'],
  negotiation: ['Highest restructuring acceptance rate in the team', 'Handles 30 to 90 days past due negotiations', 'Shadowed hardship calls'],
  stakeholder_mgmt: ['Led a cross-functional launch with {s} teams', 'Coordinates with partner teams weekly', 'Joined a cross-team working group'],
  coaching: ['Mentors new joiners on call handling', 'Ran onboarding for a cohort of {n} hires', 'Buddy for one new joiner'],
};
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'];

function fill(t) {
  return t.replace('{n0}', String(int(40, 180))).replace('{n}', String(int(8, 40))).replace('{s}', String(int(2, 6)));
}

function evidenceFor(capId, senior) {
  const demonstrated = chance(senior ? 0.55 : 0.42);
  const notes = NOTES[capId];
  const level = demonstrated ? 'demonstrated' : 'partial';
  const source = demonstrated
    ? pick(['work sample', 'work sample', 'project', 'manager note', 'certification', 'peer feedback'])
    : pick(['self-reported', 'certification', 'manager note', 'peer feedback', 'project', 'work sample']);
  const note = fill(demonstrated ? notes[int(0, 1)] : notes[int(1, 2)]);
  const month = demonstrated ? MONTHS[int(5, 10)] : MONTHS[int(0, 10)];
  return { level, source, date: `${month} 2026`, note };
}

function weighted(list) {
  const r = rand();
  let acc = 0;
  for (const item of list) { acc += item[1]; if (r <= acc) return item; }
  return list[list.length - 1];
}

const TRANSFORMING = new Set(TRANSFORMATIONS.map((t) => t.dept));
const usedNames = new Set();

function makeName() {
  for (let i = 0; i < 20; i++) {
    const n = `${pick(FIRST)} ${pick(LAST)}`;
    if (!usedNames.has(n)) { usedNames.add(n); return n; }
  }
  return `${pick(FIRST)} ${pick(LAST)} ${int(2, 9)}`;
}

export const PEOPLE = [];
let seq = 1001;
for (const d of DEPARTMENTS) {
  const deptPeople = [];
  for (let i = 0; i < d.headcount; i++) {
    const [role, , grade] = weighted(ROLES[d.id]);
    const senior = grade >= 'L3';
    const tenureYears = senior ? int(3, 11) : int(0, 6);
    const evidence = {};
    for (const [capId, p] of Object.entries(PROPENSITY[d.id])) {
      const boost = senior && (capId === 'coaching' || capId === 'stakeholder_mgmt') ? 0.25 : senior ? 0.08 : 0;
      if (chance(p + boost)) evidence[capId] = evidenceFor(capId, senior);
    }
    const person = {
      id: `E-${seq++}`,
      name: makeName(),
      dept: d.id,
      role,
      grade,
      tenure: tenureYears === 0 ? `${int(3, 11)} mo` : `${tenureYears} yr${tenureYears > 1 ? 's' : ''}`,
      tenureYears,
      location: chance(0.8) ? d.location : pick(['Bengaluru', 'Pune', 'Gurugram']),
      evidence,
      consent: chance(0.94),
      interest: 'not asked',
      manager: 'not asked',
      challenges: [],
    };
    if (TRANSFORMING.has(d.id)) {
      person.interest = weighted([['interested', 0.3], ['open', 0.35], ['not asked', 0.25], ['not interested', 0.1]])[0];
      person.manager = weighted([['supportive', 0.5], ['conflicted', 0.25], ['not asked', 0.25]])[0];
    }
    deptPeople.push(person);
  }
  // Leads manage everyone else in the department.
  const leads = deptPeople.filter((p) => p.grade >= 'L3');
  deptPeople.forEach((p, i) => {
    p.managerId = p.grade >= 'L3' || leads.length === 0 ? null : leads[i % leads.length].id;
  });
  PEOPLE.push(...deptPeople);
}

// A few spotlight profiles with richer, hand-written evidence, so the demo has clear stories.
const SPOTLIGHT = [
  {
    match: (p) => p.dept === 'cs' && p.role === 'QA Associate',
    patch: {
      interest: 'open', manager: 'conflicted', consent: true,
      evidence: {
        conv_analysis: { level: 'demonstrated', source: 'work sample', date: 'Oct 2026', note: 'Scores 150 conversations a month; calibration lead for QA' },
        eval_sampling: { level: 'demonstrated', source: 'work sample', date: 'Oct 2026', note: 'Designed the QA sampling plan the team uses today' },
        ai_failure: { level: 'partial', source: 'project', date: 'Nov 2026', note: 'Reviewed 300 bot transcripts in the assistant pilot' },
        compliance_docs: { level: 'demonstrated', source: 'work sample', date: 'Oct 2026', note: 'Audit-ready QA records accepted in the last internal audit' },
        sql: { level: 'partial', source: 'work sample', date: 'Aug 2026', note: 'Spreadsheet formulas and basic queries on the QA table' },
        kb_writing: { level: 'demonstrated', source: 'work sample', date: 'Sep 2026', note: 'Maintains the QA playbook' },
      },
    },
  },
  {
    match: (p) => p.dept === 'cs' && p.role === 'Senior Support Executive',
    patch: {
      interest: 'interested', manager: 'supportive', consent: true,
      evidence: {
        conv_analysis: { level: 'demonstrated', source: 'work sample', date: 'Oct 2026', note: 'Ran monthly call-quality reviews for 12 agents' },
        sql: { level: 'partial', source: 'self-reported', date: 'Sep 2026', note: 'Built personal dashboards; one internal course' },
        kb_writing: { level: 'demonstrated', source: 'work sample', date: 'Aug 2026', note: 'Rewrote 40 macros adopted by the team' },
        ai_failure: { level: 'demonstrated', source: 'project', date: 'Nov 2026', note: 'Flagged 25 assistant errors on refund policy during the pilot; fixes shipped' },
        eval_sampling: { level: 'partial', source: 'manager note', date: 'Oct 2026', note: 'Helped design the pilot review sample' },
        compliance_docs: { level: 'partial', source: 'certification', date: 'Jun 2026', note: 'KYC SOP refresher completed' },
        complaint_judgement: { level: 'demonstrated', source: 'manager note', date: 'Oct 2026', note: 'Handles top-tier escalations' },
      },
    },
  },
  {
    match: (p) => p.dept === 'cs' && p.role === 'Team Lead',
    patch: { interest: 'not interested', manager: 'supportive', consent: true },
  },
];
for (const s of SPOTLIGHT) {
  const p = PEOPLE.find((x) => s.match(x) && !x.spotlight);
  if (p) Object.assign(p, s.patch, { spotlight: true });
}

export const PEOPLE_BY_ID = Object.fromEntries(PEOPLE.map((p) => [p.id, p]));
export const levelOf = (p, cap) => p.evidence[cap]?.level ?? 'none';

export function supplyByCapability(people = PEOPLE) {
  const out = {};
  for (const c of CAPABILITIES) out[c.id] = { demonstrated: 0, partial: 0 };
  for (const p of people) for (const [cap, ev] of Object.entries(p.evidence)) out[cap][ev.level] += 1;
  return out;
}
