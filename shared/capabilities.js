// Capability catalogue shared by the UI and the extraction API.
// Keywords power the offline matcher only; the live Claude call uses ids and labels.
export const CAPABILITIES = [
  { id: 'conv_analysis', label: 'Conversation analysis', keywords: ['call quality', 'conversation review', 'transcript', 'qa review', 'quality review', 'reviewed conversations'] },
  { id: 'sql', label: 'Data querying (SQL)', keywords: ['sql', 'query', 'queries', 'dashboard', 'database', 'python'] },
  { id: 'kb_writing', label: 'Knowledge-base writing', keywords: ['knowledge base', 'macro', 'faq', 'help article', 'playbook'] },
  { id: 'eval_sampling', label: 'Sampling and evaluation', keywords: ['sampling', 'sample', 'audit', 'evaluation', 'accuracy', 'test plan'] },
  { id: 'ai_failure', label: 'AI failure-mode awareness', keywords: ['chatbot', 'bot error', 'hallucinat', 'ai assistant', 'prompt', 'llm', 'wrong answer'] },
  { id: 'compliance_docs', label: 'Compliance documentation', keywords: ['compliance', 'regulat', 'rbi', 'audit trail', 'policy document', 'kyc', 'sop'] },
  { id: 'product_knowledge', label: 'Financial product knowledge', keywords: ['loan', 'insurance', 'mutual fund', 'credit card', 'product certification', 'product knowledge'] },
  { id: 'consultative', label: 'Consultative selling', keywords: ['upsell', 'cross-sell', 'advis', 'consultative', 'conversion'] },
  { id: 'complaint_judgement', label: 'Complaint judgement', keywords: ['complaint', 'escalat', 'dispute', 'de-escalat'] },
];

export const LEVELS = ['demonstrated', 'partial', 'none'];
