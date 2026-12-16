// Capability catalogue shared by the UI, the demo data and the AI pipelines.
// Keywords power the offline matcher only; the live Claude calls use ids and labels.
export const CAPABILITIES = [
  { id: 'conv_analysis', label: 'Conversation analysis', group: 'AI operations', keywords: ['call quality', 'conversation review', 'transcript', 'qa review', 'quality review', 'reviewed conversations', 'call samples'] },
  { id: 'eval_sampling', label: 'Sampling and evaluation', group: 'AI operations', keywords: ['sampling', 'sample', 'audit', 'evaluation', 'accuracy', 'test plan'] },
  { id: 'ai_failure', label: 'AI failure-mode awareness', group: 'AI operations', keywords: ['chatbot', 'bot error', 'hallucinat', 'ai assistant', 'llm', 'wrong answer', 'bot transcripts'] },
  { id: 'prompt_design', label: 'Prompt and response design', group: 'AI operations', keywords: ['prompt', 'response template', 'bot flow', 'intent'] },
  { id: 'workflow_automation', label: 'Workflow automation', group: 'AI operations', keywords: ['automation', 'automated', 'workflow', 'rpa', 'macro rules', 'zapier'] },
  { id: 'kb_writing', label: 'Knowledge-base writing', group: 'Knowledge', keywords: ['knowledge base', 'macro', 'faq', 'help article', 'playbook'] },
  { id: 'process_mapping', label: 'Process mapping', group: 'Knowledge', keywords: ['process map', 'sop', 'flowchart', 'process document', 'redesigned the process'] },
  { id: 'sql', label: 'Data querying (SQL)', group: 'Data', keywords: ['sql', 'query', 'queries', 'database'] },
  { id: 'python', label: 'Python scripting', group: 'Data', keywords: ['python', 'script', 'pandas', 'notebook'] },
  { id: 'data_storytelling', label: 'Data storytelling', group: 'Data', keywords: ['dashboard', 'insight', 'presented the data', 'report to leadership', 'chart'] },
  { id: 'risk_analytics', label: 'Risk analytics', group: 'Data', keywords: ['risk model', 'delinquency', 'segmentation', 'roll rate', 'early warning'] },
  { id: 'compliance_docs', label: 'Compliance documentation', group: 'Regulation', keywords: ['compliance', 'regulat', 'rbi', 'audit trail', 'policy document', 'kyc', 'dpdp'] },
  { id: 'vendor_mgmt', label: 'Vendor management', group: 'Regulation', keywords: ['vendor', 'supplier', 'contract renewal', 'sla'] },
  { id: 'reconciliation', label: 'Reconciliation', group: 'Finance', keywords: ['reconcil', 'ledger', 'month-end', 'mismatch', 'invoice'] },
  { id: 'product_knowledge', label: 'Financial product knowledge', group: 'Customer', keywords: ['loan', 'insurance', 'mutual fund', 'credit card', 'product certification', 'product knowledge', 'emi'] },
  { id: 'consultative', label: 'Consultative selling', group: 'Customer', keywords: ['upsell', 'cross-sell', 'advis', 'consultative', 'conversion'] },
  { id: 'complaint_judgement', label: 'Complaint judgement', group: 'Customer', keywords: ['complaint', 'escalat', 'dispute', 'de-escalat'] },
  { id: 'negotiation', label: 'Negotiation and hardship care', group: 'Customer', keywords: ['negotiat', 'settlement', 'restructur', 'hardship', 'repayment plan'] },
  { id: 'stakeholder_mgmt', label: 'Stakeholder management', group: 'People', keywords: ['stakeholder', 'cross-functional', 'aligned teams', 'stakeholders'] },
  { id: 'coaching', label: 'Coaching and mentoring', group: 'People', keywords: ['mentor', 'coach', 'trained new joiners', 'onboarded'] },
];

export const CAP_BY_ID = Object.fromEntries(CAPABILITIES.map((c) => [c.id, c]));
export const capLabel = (id) => CAP_BY_ID[id]?.label ?? id;
export const LEVELS = ['demonstrated', 'partial', 'none'];
export const SOURCES = ['work sample', 'project', 'certification', 'peer feedback', 'manager note', 'self-reported'];
