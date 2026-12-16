// ALL DATA HERE IS INVENTED FOR DEMONSTRATION. Replace with real customer data during a pilot.
export const SCENARIO = {
  company: 'Demo Fintech Pvt Ltd (fictional)',
  team: 'Customer Support',
  headcount: 200,
  trigger: 'Rolling out an AI assistant for first-line customer queries',
};

// Share of today's team capacity (%). "future" = work still needed after the AI rollout (illustrative).
export const TASKS = [
  { id: 't1', name: 'Order and account status queries', today: 30, future: 6, status: 'automated' },
  { id: 't2', name: 'KYC document follow-ups', today: 15, future: 4, status: 'automated' },
  { id: 't3', name: 'Access and password resets', today: 10, future: 2, status: 'automated' },
  { id: 't4', name: 'Complaint handling and escalations', today: 20, future: 14, status: 'changed' },
  { id: 't5', name: 'Dispute resolution', today: 15, future: 14, status: 'stable' },
  { id: 't6', name: 'Outbound callbacks', today: 10, future: 10, status: 'stable' },
  { id: 't7', name: 'Review and correct AI assistant conversations', today: 0, future: 14, status: 'emerging' },
  { id: 't8', name: 'Maintain knowledge base and response rules', today: 0, future: 12, status: 'emerging' },
  { id: 't9', name: 'Guide customers on financial products', today: 0, future: 10, status: 'emerging' },
];

export const STATUS = {
  automated: { label: 'Mostly automated', cls: 'st-auto' },
  changed: { label: 'Changing', cls: 'st-changed' },
  stable: { label: 'Stable', cls: 'st-stable' },
  emerging: { label: 'Newly emerging', cls: 'st-new' },
};

// Required evidence level for every listed capability is "demonstrated".
export const ROLES = [
  {
    id: 'r1',
    title: 'AI Conversation Quality Analyst',
    from: ['t7', 't8'],
    needs: ['conv_analysis', 'sql', 'kb_writing', 'eval_sampling', 'ai_failure', 'compliance_docs'],
  },
  {
    id: 'r2',
    title: 'Customer Advisory Specialist',
    from: ['t9'],
    needs: ['product_knowledge', 'consultative', 'complaint_judgement', 'compliance_docs'],
  },
];

const e = (level, source, date, note) => ({ level, source, date, note });

// source: work sample | project | certification | peer feedback | manager note | self-reported
export const EMPLOYEES = [
  {
    id: 'E-1042', role: 'Senior Support Executive', tenure: '4 yrs', interest: 'interested', manager: 'supportive', consent: true,
    evidence: {
      conv_analysis: e('demonstrated', 'work sample', 'Oct 2026', 'Ran monthly call-quality reviews for 12 agents'),
      sql: e('partial', 'self-reported', 'Sep 2026', 'Built personal dashboards; one internal course'),
      kb_writing: e('demonstrated', 'work sample', 'Aug 2026', 'Rewrote 40 macros adopted by the team'),
      ai_failure: e('partial', 'project', 'Nov 2026', 'Flagged 25 assistant errors during the pilot'),
      compliance_docs: e('partial', 'certification', 'Jun 2026', 'KYC SOP refresher completed'),
      complaint_judgement: e('demonstrated', 'manager note', 'Oct 2026', 'Handles top-tier escalations'),
      product_knowledge: e('partial', 'certification', 'Jul 2026', 'Basic product certification'),
    },
  },
  {
    id: 'E-1107', role: 'Support Executive', tenure: '2 yrs', interest: 'open', manager: 'conflicted', consent: true,
    evidence: {
      conv_analysis: e('partial', 'peer feedback', 'Sep 2026', 'Peer reviewer on call samples twice'),
      kb_writing: e('partial', 'work sample', 'Jul 2026', 'Edited 8 help articles'),
      product_knowledge: e('demonstrated', 'certification', 'Aug 2026', 'Full loan and insurance certification'),
      consultative: e('demonstrated', 'project', 'Oct 2026', 'Cross-sell pilot with measured conversion'),
      complaint_judgement: e('demonstrated', 'peer feedback', 'Oct 2026', 'Named by 3 peers for de-escalation'),
    },
  },
  {
    id: 'E-1180', role: 'Team Lead', tenure: '6 yrs', interest: 'not interested', manager: 'supportive', consent: true,
    evidence: {
      conv_analysis: e('demonstrated', 'work sample', 'Sep 2026', 'Owns weekly quality calibration'),
      kb_writing: e('partial', 'work sample', 'May 2026', 'Approves macros, writes few'),
      eval_sampling: e('partial', 'manager note', 'Aug 2026', 'Uses manual QA sampling'),
      compliance_docs: e('demonstrated', 'work sample', 'Oct 2026', 'Maintains audit-trail documentation'),
      product_knowledge: e('partial', 'certification', 'Jan 2026', 'Basic'),
      consultative: e('partial', 'manager note', 'Aug 2026', 'Occasional'),
      complaint_judgement: e('demonstrated', 'manager note', 'Oct 2026', 'Escalation owner'),
    },
  },
  {
    id: 'E-1213', role: 'Support Executive', tenure: '1 yr', interest: 'interested', manager: 'not asked', consent: true,
    evidence: {
      conv_analysis: e('partial', 'self-reported', 'Nov 2026', 'Interest in conversation data'),
      sql: e('demonstrated', 'project', 'Mar 2026', 'Prior internship: SQL reporting project'),
      eval_sampling: e('partial', 'project', 'Mar 2026', 'Basic sampling in the internship project'),
      ai_failure: e('partial', 'self-reported', 'Nov 2026', 'Tested the assistant on own time'),
      complaint_judgement: e('partial', 'manager note', 'Sep 2026', 'Handles standard complaints'),
    },
  },
  {
    id: 'E-1256', role: 'QA Associate', tenure: '3 yrs', interest: 'open', manager: 'conflicted', consent: true,
    evidence: {
      conv_analysis: e('demonstrated', 'work sample', 'Oct 2026', 'Scores 150 conversations a month'),
      sql: e('partial', 'work sample', 'Aug 2026', 'Spreadsheet formulas; basic queries'),
      kb_writing: e('demonstrated', 'work sample', 'Sep 2026', 'Maintains QA playbook'),
      eval_sampling: e('demonstrated', 'work sample', 'Oct 2026', 'Designed the QA sampling plan'),
      ai_failure: e('partial', 'project', 'Nov 2026', 'Reviewed bot transcripts in the pilot'),
      compliance_docs: e('demonstrated', 'work sample', 'Oct 2026', 'Audit-ready QA records'),
      product_knowledge: e('partial', 'certification', 'Feb 2026', 'Basic'),
      complaint_judgement: e('partial', 'manager note', 'Aug 2026', 'Limited exposure'),
    },
  },
  {
    id: 'E-1301', role: 'Support Executive', tenure: '5 yrs', interest: 'interested', manager: 'supportive', consent: true,
    evidence: {
      conv_analysis: e('partial', 'peer feedback', 'Aug 2026', 'Mentors new joiners on call handling'),
      kb_writing: e('partial', 'work sample', 'Jun 2026', 'Contributes FAQ edits'),
      compliance_docs: e('partial', 'certification', 'Apr 2026', 'Annual compliance modules'),
      product_knowledge: e('demonstrated', 'certification', 'Sep 2026', 'Advanced product certification'),
      consultative: e('demonstrated', 'work sample', 'Oct 2026', 'Highest conversion in the cross-sell pilot'),
      complaint_judgement: e('demonstrated', 'manager note', 'Oct 2026', 'Trusted with sensitive cases'),
    },
  },
  {
    id: 'E-1344', role: 'Dispute Analyst', tenure: '2 yrs', interest: 'not asked', manager: 'not asked', consent: true,
    evidence: {
      conv_analysis: e('partial', 'work sample', 'Jul 2026', 'Reviews dispute call recordings'),
      sql: e('partial', 'work sample', 'Aug 2026', 'Pulls case data with basic queries'),
      eval_sampling: e('partial', 'work sample', 'Sep 2026', 'Samples cases for audit'),
      compliance_docs: e('demonstrated', 'work sample', 'Oct 2026', 'Writes regulator-facing case summaries'),
      product_knowledge: e('partial', 'certification', 'Mar 2026', 'Basic'),
      complaint_judgement: e('demonstrated', 'work sample', 'Oct 2026', 'Resolves complex disputes'),
    },
  },
  {
    id: 'E-1390', role: 'Support Executive', tenure: '3 yrs', interest: 'open', manager: 'supportive', consent: true,
    evidence: {
      kb_writing: e('partial', 'work sample', 'Jul 2026', 'Occasional article edits'),
      complaint_judgement: e('partial', 'manager note', 'Sep 2026', 'Handles standard complaints'),
      product_knowledge: e('partial', 'certification', 'May 2026', 'Basic'),
    },
  },
];

// Development actions per capability gap (illustrative durations and costs, in INR).
export const ACTIONS = {
  conv_analysis: { action: 'Shadow a quality analyst on live reviews', weeks: 2, cost: 8000 },
  sql: { action: 'SQL course plus guided queries on support data', weeks: 4, cost: 15000 },
  kb_writing: { action: 'Knowledge-base writing practice with a mentor', weeks: 2, cost: 6000 },
  eval_sampling: { action: 'Applied evaluation project on assistant answers', weeks: 4, cost: 12000 },
  ai_failure: { action: 'Supervised sprint reviewing assistant failures', weeks: 3, cost: 9000 },
  compliance_docs: { action: 'Compliance documentation workshop', weeks: 2, cost: 8000 },
  product_knowledge: { action: 'Product certification track', weeks: 6, cost: 20000 },
  consultative: { action: 'Consultative selling coaching with call practice', weeks: 4, cost: 15000 },
  complaint_judgement: { action: 'Escalation case coaching', weeks: 2, cost: 6000 },
};
