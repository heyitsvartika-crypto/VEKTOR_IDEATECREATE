// DEMO DATA. A fictional company shaped like a real mid-size Indian fintech.
// No real company, person or customer appears here. Replace with a client's own exports during a pilot.

export const COMPANY = {
  id: 'org-kaveri',
  name: 'Kaveri Finserv',
  legal: 'Kaveri Finserv Pvt Ltd (fictional)',
  sector: 'Consumer lending and payments',
  headcount: 842,
  locations: ['Bengaluru', 'Pune', 'Gurugram'],
  hris: 'HRIS export, 30 Nov 2026 (CSV)',
  plan: 'Diagnostic pilot',
};

export const DEPARTMENTS = [
  { id: 'cs', name: 'Customer Support', headcount: 212, head: 'Head of Customer Experience', location: 'Bengaluru' },
  { id: 'col', name: 'Collections Operations', headcount: 128, head: 'VP Collections', location: 'Pune' },
  { id: 'fin', name: 'Finance Operations', headcount: 76, head: 'Financial Controller', location: 'Pune' },
  { id: 'risk', name: 'Risk and Compliance', headcount: 64, head: 'Chief Risk Officer', location: 'Bengaluru' },
  { id: 'eng', name: 'Engineering', headcount: 176, head: 'CTO', location: 'Bengaluru' },
  { id: 'data', name: 'Data and Analytics', headcount: 48, head: 'Head of Data', location: 'Bengaluru' },
  { id: 'sales', name: 'Sales and Partnerships', headcount: 138, head: 'Chief Business Officer', location: 'Gurugram' },
];

export const DIAGNOSTIC_WEEKS = [
  { week: 1, name: 'Scope', detail: 'One team, 3 to 5 target roles, agreed with the business owner' },
  { week: 2, name: 'Work map', detail: 'Task and capability map, validated in a workshop' },
  { week: 3, name: 'Evidence review', detail: 'Read-only HR data plus manager and employee input' },
  { week: 4, name: 'Decision', detail: 'Transition plans, internal vs external comparison, decision workshop' },
];

// Share of today's team capacity (%). "future" = work still needed after the change (team estimate, to validate).
export const TRANSFORMATIONS = [
  {
    id: 'tr-cs',
    dept: 'cs',
    title: 'AI assistant for first-line customer queries',
    trigger: 'Rolling out an LLM assistant on app chat and email; human agents take escalations',
    owner: 'Head of Customer Experience',
    started: '2026-11-24',
    week: 3,
    status: 'Evidence review',
    budget: '₹1.8 Cr transformation budget, FY27',
    tasks: [
      { id: 't1', name: 'Order and account status queries', today: 30, future: 6, status: 'automated' },
      { id: 't2', name: 'KYC document follow-ups', today: 15, future: 4, status: 'automated' },
      { id: 't3', name: 'Access and password resets', today: 10, future: 2, status: 'automated' },
      { id: 't4', name: 'Complaint handling and escalations', today: 20, future: 14, status: 'changed' },
      { id: 't5', name: 'Dispute resolution', today: 15, future: 14, status: 'stable' },
      { id: 't6', name: 'Outbound callbacks', today: 10, future: 10, status: 'stable' },
      { id: 't7', name: 'Review and correct AI assistant conversations', today: 0, future: 14, status: 'emerging' },
      { id: 't8', name: 'Maintain knowledge base and response rules', today: 0, future: 12, status: 'emerging' },
      { id: 't9', name: 'Guide customers on financial products', today: 0, future: 10, status: 'emerging' },
    ],
    roles: [
      { id: 'r1', title: 'AI Conversation Quality Analyst', seats: 6, from: ['t7'], needs: ['conv_analysis', 'sql', 'eval_sampling', 'ai_failure', 'compliance_docs'], externalCtc: 900000 },
      { id: 'r2', title: 'Knowledge and Automation Specialist', seats: 4, from: ['t8'], needs: ['kb_writing', 'prompt_design', 'workflow_automation', 'process_mapping'], externalCtc: 1100000 },
      { id: 'r3', title: 'Customer Advisory Specialist', seats: 10, from: ['t9'], needs: ['product_knowledge', 'consultative', 'complaint_judgement', 'compliance_docs'], externalCtc: 750000 },
    ],
  },
  {
    id: 'tr-col',
    dept: 'col',
    title: 'Voice bot for early-stage repayment reminders',
    trigger: 'Automated voice and WhatsApp reminders for 1 to 30 days past due; agents move to complex cases',
    owner: 'VP Collections',
    started: '2026-12-08',
    week: 1,
    status: 'Scope',
    budget: '₹90 L transformation budget, FY27',
    tasks: [
      { id: 'c1', name: 'Reminder calls, 1 to 30 days past due', today: 40, future: 8, status: 'automated' },
      { id: 'c2', name: 'Payment link and receipt follow-ups', today: 15, future: 3, status: 'automated' },
      { id: 'c3', name: 'Negotiation on 30 to 90 days past due', today: 20, future: 22, status: 'changed' },
      { id: 'c4', name: 'Field visit coordination', today: 15, future: 12, status: 'stable' },
      { id: 'c5', name: 'Regulatory call logging and audit', today: 10, future: 10, status: 'stable' },
      { id: 'c6', name: 'Hardship assessment and restructuring', today: 0, future: 14, status: 'emerging' },
      { id: 'c7', name: 'Segment strategy and bot script tuning', today: 0, future: 9, status: 'emerging' },
    ],
    roles: [
      { id: 'r4', title: 'Collections Strategy Analyst', seats: 4, from: ['c7'], needs: ['risk_analytics', 'sql', 'data_storytelling', 'prompt_design'], externalCtc: 1200000 },
      { id: 'r5', title: 'Hardship and Resolution Specialist', seats: 8, from: ['c6'], needs: ['negotiation', 'complaint_judgement', 'compliance_docs', 'product_knowledge'], externalCtc: 650000 },
    ],
  },
  {
    id: 'tr-fin',
    dept: 'fin',
    title: 'Invoice capture and reconciliation automation',
    trigger: 'Document AI for vendor invoices and automated bank reconciliation',
    owner: 'Financial Controller',
    started: '2026-11-30',
    week: 2,
    status: 'Work map',
    budget: '₹45 L transformation budget, FY27',
    tasks: [
      { id: 'f1', name: 'Manual invoice data entry', today: 35, future: 5, status: 'automated' },
      { id: 'f2', name: 'Bank statement reconciliation', today: 25, future: 8, status: 'automated' },
      { id: 'f3', name: 'Vendor queries and payment status', today: 15, future: 10, status: 'changed' },
      { id: 'f4', name: 'Month-end close support', today: 15, future: 15, status: 'stable' },
      { id: 'f5', name: 'Audit preparation', today: 10, future: 10, status: 'stable' },
      { id: 'f6', name: 'Exception handling for automated matches', today: 0, future: 14, status: 'emerging' },
      { id: 'f7', name: 'Vendor risk and contract monitoring', today: 0, future: 8, status: 'emerging' },
    ],
    roles: [
      { id: 'r6', title: 'Finance Automation Analyst', seats: 3, from: ['f6'], needs: ['reconciliation', 'workflow_automation', 'sql', 'process_mapping'], externalCtc: 1000000 },
      { id: 'r7', title: 'Vendor Risk Analyst', seats: 2, from: ['f7'], needs: ['vendor_mgmt', 'risk_analytics', 'compliance_docs'], externalCtc: 1100000 },
    ],
  },
];

export const TASK_STATUS = {
  automated: 'Mostly automated',
  changed: 'Changing',
  stable: 'Stable',
  emerging: 'Newly emerging',
};

// Development actions per capability gap (illustrative durations and costs, INR).
export const ACTIONS = {
  conv_analysis: { action: 'Shadow a quality analyst on live reviews', weeks: 2, cost: 8000 },
  eval_sampling: { action: 'Applied evaluation project on assistant answers', weeks: 4, cost: 12000 },
  ai_failure: { action: 'Supervised sprint reviewing assistant failures', weeks: 3, cost: 9000 },
  prompt_design: { action: 'Prompt and response design lab with the bot team', weeks: 3, cost: 14000 },
  workflow_automation: { action: 'Low-code automation course plus one live workflow', weeks: 5, cost: 22000 },
  kb_writing: { action: 'Knowledge-base writing practice with a mentor', weeks: 2, cost: 6000 },
  process_mapping: { action: 'Process mapping workshop and one redesigned SOP', weeks: 2, cost: 7000 },
  sql: { action: 'SQL course plus guided queries on team data', weeks: 4, cost: 15000 },
  python: { action: 'Python for analysts, with a capstone on team data', weeks: 6, cost: 18000 },
  data_storytelling: { action: 'Dashboard and narrative coaching with the data team', weeks: 3, cost: 10000 },
  risk_analytics: { action: 'Risk segmentation project with a risk analyst', weeks: 6, cost: 20000 },
  compliance_docs: { action: 'Compliance documentation workshop', weeks: 2, cost: 8000 },
  vendor_mgmt: { action: 'Vendor governance rotation with procurement', weeks: 4, cost: 9000 },
  reconciliation: { action: 'Reconciliation casework with a senior accountant', weeks: 3, cost: 6000 },
  product_knowledge: { action: 'Product certification track', weeks: 6, cost: 20000 },
  consultative: { action: 'Consultative selling coaching with call practice', weeks: 4, cost: 15000 },
  complaint_judgement: { action: 'Escalation case coaching', weeks: 2, cost: 6000 },
  negotiation: { action: 'Hardship conversation simulations and shadowing', weeks: 3, cost: 9000 },
  stakeholder_mgmt: { action: 'Cross-team project with a named sponsor', weeks: 6, cost: 5000 },
  coaching: { action: 'Buddy programme lead for one cohort', weeks: 6, cost: 3000 },
};

// Where each target role's decision stands (demo state).
export const DECISIONS = [
  { roleId: 'r1', status: 'Awaiting decision', due: '2026-12-19', note: '4 people with strong evidence for 6 seats; SQL is the most common gap' },
  { roleId: 'r2', status: 'Hybrid proposed', due: '2026-12-19', note: 'Nobody in Support has 3 of 4 capabilities yet. Proposal: develop 3 near-fits, hire 1 for automation depth' },
  { roleId: 'r3', status: 'Trials running', due: '2027-01-09', note: '6 supervised trials started 8 Dec; week 6 review scheduled' },
  { roleId: 'r4', status: 'Not started', due: '2027-01-16', note: 'Scoping this week' },
  { roleId: 'r5', status: 'Not started', due: '2027-01-16', note: 'Scoping this week' },
  { roleId: 'r6', status: 'Evidence review', due: '2026-12-31', note: '2 strong candidates for 3 seats; work map validated on 12 Dec' },
  { roleId: 'r7', status: 'Leaning internal', due: '2026-12-31', note: '6 Finance Ops staff with vendor and compliance evidence for 2 seats' },
];
