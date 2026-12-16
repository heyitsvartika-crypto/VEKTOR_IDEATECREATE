// SYNTHETIC DEMO SIGNALS for the forecasting preview (phase 2).
// Shaped like the feeds the Concept Note names (job-posting language, research output, patent filings,
// venture funding) but invented. Replace with licensed feeds before any client use.

export const QUARTERS = ['Q4 24', 'Q1 25', 'Q2 25', 'Q3 25', 'Q4 25', 'Q1 26', 'Q2 26', 'Q3 26', 'Q4 26'];

export const SIGNAL_TYPES = {
  postings: 'Job-posting mentions (India, fintech and GCC)',
  research: 'Research papers on the topic',
  patents: 'Patent filings in related methods',
  funding: 'Venture funding into tooling (USD M)',
};

// Raw quarterly values. Indexed to 100 at Q4 24 in the UI so they share one axis.
export const CLUSTERS = [
  {
    id: 'k-aiqa',
    jobs: ['conversation quality analyst', 'AI quality analyst', 'LLM evaluation', 'chatbot quality'],
    research: 'LLM evaluation',
    community: 'LLM evals',
    name: 'AI conversation quality and evaluation',
    capabilities: ['conv_analysis', 'eval_sampling', 'ai_failure'],
    signals: {
      postings: [120, 140, 175, 230, 300, 390, 470, 560, 640],
      research: [210, 240, 290, 330, 400, 460, 520, 580, 610],
      patents: [14, 16, 19, 25, 31, 36, 44, 49, 55],
      funding: [40, 55, 70, 120, 160, 150, 210, 260, 240],
    },
  },
  {
    id: 'k-agents',
    jobs: ['automation specialist', 'AI agent', 'workflow automation', 'prompt engineer'],
    research: 'LLM agents',
    community: 'AI agents',
    name: 'Agent workflow orchestration',
    capabilities: ['workflow_automation', 'prompt_design', 'process_mapping'],
    signals: {
      postings: [60, 70, 90, 140, 210, 330, 470, 620, 790],
      research: [150, 190, 260, 340, 450, 580, 700, 820, 900],
      patents: [9, 11, 15, 21, 30, 41, 55, 66, 78],
      funding: [80, 110, 160, 260, 420, 510, 640, 700, 760],
    },
  },
  {
    id: 'k-govern',
    jobs: ['AI governance', 'model risk', 'responsible AI'],
    research: 'AI governance',
    community: 'AI regulation',
    name: 'AI governance and model risk documentation',
    capabilities: ['compliance_docs', 'risk_analytics', 'eval_sampling'],
    signals: {
      postings: [90, 95, 105, 120, 150, 185, 230, 270, 310],
      research: [120, 130, 150, 170, 200, 230, 260, 280, 300],
      patents: [5, 5, 6, 7, 8, 10, 12, 13, 15],
      funding: [20, 22, 30, 35, 50, 70, 85, 90, 110],
    },
  },
  {
    id: 'k-hardship',
    jobs: ['collections specialist', 'debt resolution', 'hardship specialist'],
    research: 'debt collection',
    community: 'debt collection',
    name: 'Hardship care and assisted collections',
    capabilities: ['negotiation', 'complaint_judgement', 'product_knowledge'],
    signals: {
      postings: [200, 205, 210, 220, 235, 250, 270, 290, 300],
      research: [40, 42, 44, 47, 50, 52, 55, 58, 60],
      patents: [3, 3, 4, 4, 5, 5, 6, 6, 7],
      funding: [15, 18, 20, 22, 25, 30, 32, 35, 38],
    },
  },
  {
    id: 'k-advisory',
    jobs: ['financial advisor', 'relationship manager', 'embedded finance'],
    research: 'embedded finance',
    community: 'fintech',
    name: 'Embedded finance product advisory',
    capabilities: ['product_knowledge', 'consultative', 'data_storytelling'],
    signals: {
      postings: [180, 190, 200, 205, 215, 230, 240, 255, 265],
      research: [30, 32, 35, 36, 38, 40, 43, 45, 46],
      patents: [10, 11, 11, 12, 13, 14, 14, 15, 16],
      funding: [120, 110, 130, 140, 150, 160, 155, 170, 175],
    },
  },
  {
    id: 'k-manual',
    jobs: ['data entry operator', 'accounts payable executive', 'invoice processing'],
    research: 'invoice processing',
    community: 'data entry',
    name: 'Manual data entry and status chasing',
    capabilities: ['reconciliation'],
    signals: {
      postings: [400, 390, 370, 340, 310, 280, 250, 220, 190],
      research: [20, 19, 18, 18, 17, 16, 15, 15, 14],
      patents: [6, 6, 5, 5, 5, 4, 4, 4, 3],
      funding: [10, 9, 9, 8, 8, 7, 7, 6, 6],
    },
  },
];

// What the pipeline returns when no API key is set: a pre-written forecast in the same shape as the live one.
export const OFFLINE_FORECAST = {
  clusters: [
    { cluster_id: 'k-agents', direction: 'rising', confidence: 78, horizon_months: 12, demand_note: 'Postings up about 13x in two years, with funding and patents rising in step. Strongest signal in the set.', recommended_action: 'Start building 3 to 4 automation specialists now from Finance Ops and Support; the current internal bench is thin.' },
    { cluster_id: 'k-aiqa', direction: 'rising', confidence: 74, horizon_months: 9, demand_note: 'Postings about 5x since Q4 24 and research output tripled. Demand follows every assistant rollout.', recommended_action: 'Fill from Customer Support QA first; the bench with demonstrated conversation analysis is the deepest in the company.' },
    { cluster_id: 'k-govern', direction: 'rising', confidence: 61, horizon_months: 15, demand_note: 'Steadier growth (about 3.4x) tied to regulation rather than tooling hype.', recommended_action: 'Pair Risk and Compliance analysts with the AI quality team; revisit when the next regulatory guidance lands.' },
    { cluster_id: 'k-hardship', direction: 'stable', confidence: 55, horizon_months: 18, demand_note: 'Slow, steady growth. Need rises inside the company as bots take simple reminders.', recommended_action: 'Covered by the Collections transformation; no separate action.' },
    { cluster_id: 'k-advisory', direction: 'stable', confidence: 52, horizon_months: 18, demand_note: 'Flat-to-modest growth outside; internal need depends on the product roadmap.', recommended_action: 'Watch. Confirm with the Chief Business Officer before investing.' },
    { cluster_id: 'k-manual', direction: 'declining', confidence: 80, horizon_months: 12, demand_note: 'Postings down by more than half; automation tooling is mature.', recommended_action: 'Plan transitions for people whose work is mostly manual entry before the work disappears.' },
  ],
  caveats: [
    'These signals are synthetic demo data, not market measurements.',
    'External signals show where demand is forming, not whether this company will need the capability. A business owner has to confirm the link to real work.',
  ],
};
