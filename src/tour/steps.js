// Guided tour content. Each step says where to go (persona + route), what to point at (target: CSS selector +
// text it must contain), the story for a viewer, the user's move, the output, and what happens under the hood.
// Keep it truthful: everything here describes code that exists in this repository.

export const CHAPTERS = [
  { id: 'intro', label: 'Welcome' },
  { id: 'overview', label: 'The HR leader’s view' },
  { id: 'diagnostic', label: 'One transformation' },
  { id: 'people', label: 'Manager and employee' },
  { id: 'intake', label: 'Evidence intake' },
  { id: 'forecast', label: 'Forecast' },
  { id: 'agents', label: 'Agent workflow' },
  { id: 'trust', label: 'How AI is used' },
];

const CHAIN = 'server/llm.js tries Groq (gpt-oss-120b) first, then Google Gemini (Flash-Lite), then OpenRouter free models. Every answer must match a zod schema or it is retried. If all fail, the step returns a built-in offline answer in the same shape.';

export const STEPS = [
  // ---------------- Welcome ----------------
  {
    id: 'welcome', chapter: 'intro', persona: 'hr', route: '/',
    title: 'Welcome to VEKTOR',
    story: [
      'When AI changes the work inside a team, a company has to decide who does the new work: develop its own people, redeploy them, redesign the work, or hire.',
      'VEKTOR makes that decision visible. It maps how the work changes, shows who already has evidence for the new work, plans the path, and compares developing with hiring.',
      'You are looking at Kaveri Finserv, a fictional 842-person Indian lending and payments company. Every person and number is generated. The AI calls and the market signals are real.',
    ],
    action: 'Use Next and Back (or the ← → keys). “Show me” does the click for you. Switch to “Under the hood” on any step to see the code and logic behind the screen, and “Live backend” to watch the real calls this screen makes.',
    output: 'A clickable tour of 21 steps in 8 chapters, roughly 10 minutes.',
    hood: {
      frontend: ['React 18 + Vite single-page app, Tailwind CSS, Radix UI, Recharts for charts (src/).', 'One shell (src/components/Shell.jsx) with a sidebar per persona: HR leader, line manager, employee.'],
      backend: [{ method: 'GET', path: '/api/health', handler: 'server/index.js', does: 'Reports which free AI providers have keys. Drives the “AI live” pill.' }],
      ai: [CHAIN],
      data: ['server/data/people.js generates the 842 people from a fixed random seed, so every visit sees the same company.', 'Hosted on Vercel: the pages are static files, and the whole API runs as one serverless function (api/index.js).'],
    },
  },
  {
    id: 'persona', chapter: 'intro', persona: 'hr', route: '/',
    target: { sel: 'header button', text: 'Head of HR' },
    title: 'You are the Head of HR',
    story: [
      'Most of this tour is seen through the Head of HR, the person who coordinates a workforce transition.',
      'A transition only happens if three people agree, so VEKTOR has three views: HR, the employee’s current line manager, and the employee. Later the tour switches persona for you.',
    ],
    action: 'Click the persona switcher (top right) to see the three views. Press Escape to close it.',
    show: true,
    output: 'A menu of three personas. Each one changes the sidebar and what data is shown.',
    hood: {
      frontend: ['The chosen persona is kept in React context (AppProvider) and in localStorage, so it survives a reload.', 'Managers and employees never see the company-wide pages.'],
      backend: [{ method: 'GET', path: '/api/personas', handler: 'server/index.js', does: 'Picks the demo employee (a Senior Support Executive) and their line manager from the generated people.' }],
      guardrails: ['The employee view shows exactly the evidence HR sees about that person. Nothing is hidden from them.'],
    },
  },

  // ---------------- Overview ----------------
  {
    id: 'kpis', chapter: 'overview', persona: 'hr', route: '/',
    target: { sel: '.card', text: 'People in scope', up: 1 },
    title: 'The company at a glance',
    story: [
      'Three teams are going through an AI-driven change: Customer Support (AI assistant), Collections (voice bot) and Finance Ops (invoice automation).',
      'The tiles answer four questions: how many people are in scope and consented, which teams are changing, how many new seats the changes create and how many have a strong internal candidate, and how many decisions are still open.',
    ],
    action: 'Read the four tiles.',
    output: 'Headline numbers computed live from the people data, not typed in.',
    hood: {
      frontend: ['src/views/Overview.jsx renders the tiles with the Stat component.'],
      backend: [{ method: 'GET', path: '/api/org', handler: 'server/domain.js → orgOverview()', does: 'Counts people, consent, seats across the new roles, and roles where at least one willing person has evidence for most of the required capabilities.' }],
      data: ['Source: a simulated HRIS export dated 30 Nov 2026 plus evidence records (work samples, projects, certifications, peer feedback, manager notes, self-reports), each with a date.'],
    },
  },
  {
    id: 'bench', chapter: 'overview', persona: 'hr', route: '/',
    target: { sel: '.card', text: 'Internal bench for the capabilities' },
    title: 'Where the internal bench is thin',
    story: [
      'For every capability the new roles need, this chart shows how many people have demonstrated it, or have partial evidence, compared with the seats that need it.',
      'Thin capabilities are shown first: that is where hiring or development has to start.',
    ],
    action: 'Hover a bar to see the counts. Use the table toggle for exact numbers.',
    output: 'A ranked view of capability supply against demand.',
    hood: {
      frontend: ['Recharts bar chart. Colours: dark blue = demonstrated, light blue = partial. Labels name each capability, so colour is never the only cue.'],
      backend: [{ method: 'GET', path: '/api/org', handler: 'server/domain.js → orgOverview()', does: 'Counts only the willing pool: people in transforming teams who consented and are interested or open to a move (263 people). Counting everyone would make every capability look “deep”.' }],
      data: ['Thin / Narrow / Deep compare supply with the seats that need the capability.'],
    },
  },
  {
    id: 'open-diagnostic', chapter: 'overview', persona: 'hr', route: '/',
    target: { sel: 'a', text: 'Open live diagnostic' },
    title: 'Open a live diagnostic',
    story: [
      'Each transformation runs as a fixed four-week diagnostic: scope the change, map the work, review the evidence, decide. No one is moved before it ends.',
      'Customer Support is in week 3, evidence review. That is the 200-person team from the pitch.',
    ],
    action: 'Click “Open live diagnostic”.',
    show: true,
    output: 'The Customer Support diagnostic opens.',
    hood: {
      frontend: ['The week stepper is a shared component (WeekStepper in Overview.jsx).'],
      backend: [{ method: 'GET', path: '/api/transformations/tr-cs', handler: 'server/domain.js → transformationDetail()', does: 'Returns the change, its tasks, its new roles with seat counts, and the ranked candidates for each role.' }],
      data: ['server/data/org.js holds the three transformations, their task estimates from a team workshop, and the new roles.'],
    },
  },

  // ---------------- One transformation ----------------
  {
    id: 'work', chapter: 'diagnostic', persona: 'hr', route: '/transformations/tr-cs?tab=work',
    target: { sel: 'button', text: 'Re-analyse with AI' },
    title: 'Step 1 · How the work changes',
    story: [
      'VEKTOR works at the level of tasks, not job titles. Each row is a task, with its share of the team’s capacity today and after the AI assistant.',
      'Routine queries shrink. Complaint handling changes. And new work appears: reviewing the AI’s conversations, maintaining its knowledge base, advising customers.',
    ],
    action: 'Click “Re-analyse with AI”. A live model re-reads the workshop estimates in a few seconds.',
    show: true,
    output: 'Updated task shares, a short summary, the capabilities the new work needs, and the 2–4 numbers a person must confirm before anyone acts.',
    hood: {
      frontend: ['src/views/TransformationDetail.jsx → WorkTab. The button calls usePipeline("/ai/task-impact") and redraws the bars with the result.'],
      backend: [{ method: 'POST', path: '/api/ai/task-impact', handler: 'server/ai.js → taskImpact()', does: 'Builds a prompt from the team, the change and the workshop estimates, then asks the model for a work change map.' }],
      ai: [
        'Rules given to the model: today’s shares add to 100; future shares may be lower (capacity freed) or higher (new work); status is automated, changed, stable or emerging; only known capability ids allowed.',
        'Output schema: summary, tasks[name, today, future, status, rationale], new_capabilities[], validate_with_team[].',
        CHAIN,
      ],
      guardrails: ['Offline fallback: the team’s own workshop numbers, labelled as such.', 'The model is told it advises; people decide.'],
    },
  },
  {
    id: 'evidence', chapter: 'diagnostic', persona: 'hr', route: '/transformations/tr-cs?tab=evidence',
    target: { sel: '.card', text: 'Evidence matrix' },
    title: 'Step 2 · Who already has evidence',
    story: [
      'Pick a new role, here AI Conversation Quality Analyst, and the matrix shows the people in Support with the most demonstrated evidence for its five capabilities.',
      'Each cell is demonstrated, partial or none, with the source and date behind it. People are listed, never scored. There is no “potential” number anywhere in VEKTOR.',
    ],
    action: 'Click “Interested or open only” to hide people who have not said they are open to a move.',
    show: true, showTarget: { sel: 'button', text: 'Interested or open only' },
    output: 'A shortlist that respects what people want, with their manager’s stance alongside.',
    hood: {
      frontend: ['EvidenceTab in TransformationDetail.jsx. Evidence levels use a sequential blue scale plus an icon and a label.'],
      backend: [{ method: 'GET', path: '/api/transformations/tr-cs', handler: 'server/domain.js → candidatesFor()', does: 'Sorts people by number of demonstrated capabilities, then partial, then ID. No weighting and no score.' }],
      data: ['Evidence is “demonstrated” only when a work sample, project or measured result exists. Courses, intent and self-reports count as partial.'],
    },
  },
  {
    id: 'drawer', chapter: 'diagnostic', persona: 'hr', route: '/transformations/tr-cs?tab=evidence',
    target: { sel: 'tr', text: 'Zoya Pandey' },
    title: 'Step 3 · One person’s evidence',
    story: [
      'Zoya Pandey is a Senior Support Executive with five years in the team. She is interested in the role, and her manager will release her.',
      'The drawer shows her evidence for each required capability, where it came from and when.',
    ],
    action: 'Click Zoya Pandey’s row.',
    show: true,
    output: 'A side drawer with her evidence for this role.',
    hood: {
      frontend: ['src/components/PersonDrawer.jsx, opened from the matrix row.'],
      backend: [{ method: 'GET', path: '/api/people/E-1002', handler: 'server/domain.js → personDetail()', does: 'Returns her profile, every evidence record, her fit with each new role, and any open moves.' }],
    },
  },
  {
    id: 'plan', chapter: 'diagnostic', persona: 'hr', route: '/transformations/tr-cs?tab=evidence',
    target: { sel: 'button', text: 'Draft plan' },
    title: 'Step 4 · The smallest path to the role',
    story: [
      'For each capability that is not yet demonstrated, the AI drafts one on-the-job step and the evidence that would prove it, then a short supervised trial.',
      'Every plan ends with what it cannot tell you, for example whether the person will succeed. The trial exists to find out.',
    ],
    action: 'Open Zoya’s drawer if it is closed, then click “Draft plan”.',
    show: true,
    output: 'Development steps with weeks and evidence to collect, a trial with success criteria, who must agree, and the limits of the plan.',
    hood: {
      frontend: ['PersonDrawer → TransitionPlan. “Propose supervised trial” records a move with status “proposed”.'],
      backend: [
        { method: 'POST', path: '/api/ai/plan', handler: 'server/ai.js → transitionPlan()', does: 'Sends her role, tenure, interest, manager stance and evidence levels, plus an action catalogue.' },
        { method: 'POST', path: '/api/moves', handler: 'server/index.js', does: 'Records a trial proposal in server memory (STATE.moves).' },
      ],
      ai: ['Rules: one step per non-demonstrated capability; prefer real work over courses; never comment on character, potential or likely success; refer to “the employee”.', CHAIN],
      guardrails: ['Privacy: the AI receives an employee number, never a name.'],
    },
  },
  {
    id: 'willing', chapter: 'diagnostic', persona: 'hr', route: '/transformations/tr-cs?tab=people',
    title: 'Step 5 · Willingness',
    story: [
      'Evidence is not enough. A move needs the employee to want it and the current manager to release them.',
      'This tab shows both, for everyone in the team, so HR sees where the conversations need to happen.',
    ],
    action: 'Scan the interest and manager columns.',
    output: 'Interest (interested, open, not interested, not asked) and manager stance (will release, conflicted, not asked) per person.',
    hood: {
      frontend: ['PeopleTab in TransformationDetail.jsx.'],
      backend: [{ method: 'GET', path: '/api/transformations/tr-cs', handler: 'server/domain.js', does: 'Same call as before; willingness is part of each person record.' }],
      data: ['Consent to use evidence is tracked per person; people who did not consent are left out of every count.'],
    },
  },
  {
    id: 'decision', chapter: 'diagnostic', persona: 'hr', route: '/transformations/tr-cs?tab=decision',
    target: { sel: 'button', text: 'Write memo' },
    title: 'Step 6 · Develop, hire, or both',
    story: [
      'For each role, VEKTOR compares an internal transition with an external hire: total expected cost and time until the person is productive.',
      'Every assumption is editable. The AI then writes a one-page memo. It recommends; the HR leader decides.',
    ],
    action: 'Click “Write memo”. Optionally open “Edit assumptions” first and change a number.',
    show: true,
    output: 'A recommendation (internal, external, hybrid or not enough evidence), its reasons, risks, next steps and the assumptions that change the answer most.',
    hood: {
      frontend: ['src/components/DecisionPanel.jsx. The cost model runs in the browser and on the server from the same file, shared/cost.js.'],
      backend: [{ method: 'POST', path: '/api/ai/decision-memo', handler: 'server/ai.js → decisionMemo()', does: 'Sends the role, seats, bench counts (strong, willing, releasable) and the cost model result.' }],
      ai: ['Rules: base every statement on the numbers given; refer to candidates by count, never by name.', CHAIN],
      data: [
        'Internal = training + mentoring + salary while learning + backfill + lost output during ramp-up + (chance it fails × cost of hiring anyway).',
        'External = recruiter fee + onboarding + months the role sits empty + lost output during ramp-up + (chance of a mis-hire × months lost).',
      ],
    },
  },

  // ---------------- Manager and employee ----------------
  {
    id: 'manager', chapter: 'people', persona: 'manager', route: '/manager',
    target: { sel: 'button', text: 'Agree to release' },
    title: 'The line manager’s view',
    story: [
      'You are now Divya Agarwal, Zoya’s team lead. Releasing a good person costs a manager capacity, so VEKTOR asks rather than tells.',
      'The request shows the role, the trial, and that backfill comes from the transformation budget.',
    ],
    action: 'Click “Agree to release” (or “Not now”).',
    show: true,
    output: 'The move’s status changes and HR sees it immediately.',
    hood: {
      frontend: ['src/views/Manager.jsx. The sidebar now only shows “My team”.'],
      backend: [
        { method: 'GET', path: '/api/manager/E-1027', handler: 'server/domain.js → managerView()', does: 'Returns the manager’s team and any release requests for them.' },
        { method: 'POST', path: '/api/moves', handler: 'server/index.js', does: 'Saves the decision with who made it and when.' },
      ],
    },
  },
  {
    id: 'employee', chapter: 'people', persona: 'employee', route: '/me',
    target: { sel: 'button', text: 'I would like to try' },
    title: 'The employee’s view',
    story: [
      'You are now Zoya. She sees exactly what HR sees about her: every piece of evidence, its source and date.',
      'She can challenge or add evidence, and she decides whether to try the role. Saying no has no consequences.',
    ],
    action: 'Click “I would like to try”, or scroll down to challenge a piece of evidence.',
    show: true,
    output: 'Her answer is recorded on the move; a challenge goes to HR for review.',
    hood: {
      frontend: ['src/views/Employee.jsx.'],
      backend: [
        { method: 'GET', path: '/api/people/E-1002', handler: 'server/domain.js → personDetail()', does: 'Same record HR sees.' },
        { method: 'POST', path: '/api/moves', handler: 'server/index.js', does: 'Records her answer.' },
        { method: 'POST', path: '/api/people/E-1002/challenge', handler: 'server/index.js', does: 'Stores a challenge for HR review.' },
      ],
      guardrails: ['Nobody can be proposed for a move without the employee’s agreement.'],
    },
  },

  // ---------------- Evidence intake ----------------
  {
    id: 'intake', chapter: 'intake', persona: 'hr', route: '/intake',
    target: { sel: 'button', text: 'Extract evidence' },
    title: 'Turning notes into evidence',
    story: [
      'Evidence usually sits in messy places: manager notes, project write-ups, review comments. Here a note goes in and structured evidence comes out.',
      'Each item names a capability, a level, the exact words it is based on, and the kind of source. A person accepts or edits each one.',
    ],
    action: 'Pick a sample note (or type your own) and click “Extract evidence”.',
    show: true,
    output: 'Evidence items with verbatim quotes, plus what the note cannot show.',
    hood: {
      frontend: ['src/views/Intake.jsx.'],
      backend: [{ method: 'POST', path: '/api/ai/extract', handler: 'server/ai.js → extractEvidence()', does: 'Sends the note and the list of 20 capabilities.' }],
      ai: ['Rules: “demonstrated” only for concrete work actually done; intent, interest or a course alone is “partial”; quotes copied verbatim, at most 20 words; skip capabilities with no evidence.', CHAIN],
      guardrails: ['Offline fallback: a keyword match, clearly labelled as needing human review.'],
    },
  },

  // ---------------- Forecast ----------------
  {
    id: 'forecast-sources', chapter: 'forecast', persona: 'hr', route: '/forecast',
    target: { sel: '.card', text: 'Sources' },
    title: 'Reading the market',
    story: [
      'The first version starts from a change a company already knows about. The forecast looks further out: which capabilities are forming before they reach job descriptions.',
      'It crawls three free public sources. These numbers are real, unlike the company data.',
    ],
    action: 'Optional: click “Crawl now” for a fresh crawl (about a minute). Otherwise the saved crawl is shown.',
    output: 'Per capability cluster: research papers per quarter, tech-community stories per quarter, and job postings from the last 90 days.',
    hood: {
      frontend: ['src/views/Forecast.jsx. The sources strip shows each source’s status and the last crawl time.'],
      backend: [{ method: 'POST', path: '/api/crawl', handler: 'server/crawl.js → crawl()', does: 'For six clusters: OpenAlex paper counts per quarter (exact phrase in title or abstract), Hacker News story counts per quarter, Adzuna India postings with up to 12 samples.' }],
      ai: ['After the crawl, an AI step reads the sample postings and lists which of the 20 capabilities employers ask for, plus emerging terms (e.g. “EU AI Act”, “RAG”).'],
      data: ['Results are cached. On Vercel a saved crawl ships with the code (server/data/signals-snapshot.json). Patents and funding have no free source, so they appear only in “Synthetic” mode.'],
    },
  },
  {
    id: 'forecast-run', chapter: 'forecast', persona: 'hr', route: '/forecast',
    target: { sel: 'button', text: 'Run forecast' },
    title: 'The forecast and the bench',
    story: [
      'Signals are indexed to 100 (the average of the first four quarters) so very different counts share one scale.',
      'The forecast combines the external signals with the internal bench: if demand is rising and few people have evidence, start developing now.',
    ],
    action: 'Click “Run forecast”, then click a cluster card to see its chart.',
    show: true,
    output: 'Per cluster: rising, stable or declining, confidence, horizon in months, the signal movements behind it, and one recommended action.',
    hood: {
      backend: [{ method: 'POST', path: '/api/ai/forecast', handler: 'server/ai.js → forecast()', does: 'Sends each cluster’s live signals, any synthetic signals, and internal evidence counts.' }],
      ai: ['Rules: lower confidence when signals disagree; never above 85%; cite the specific movements; say which data was live and which synthetic.', CHAIN],
      guardrails: ['The newest quarter is partial and labelled as such.'],
    },
  },

  // ---------------- Agents ----------------
  {
    id: 'agents', chapter: 'agents', persona: 'hr', route: '/agents',
    target: { sel: 'button', text: 'Run 6 agents' },
    title: 'Six agents, one transformation',
    story: [
      'Everything so far was one AI step at a time. Here six agents work through a whole transformation in sequence, about 13 AI calls in under a minute.',
      'Signal scout → Forecaster → Capability mapper → Roadmap planner → Challenger → Communicator.',
    ],
    action: 'Click “Run 6 agents” and watch each one light up. Click any agent to see its output.',
    show: true,
    output: 'Each agent’s output, the number of live AI calls, the time taken, the challenges raised, and drafts waiting for approval.',
    hood: {
      frontend: ['src/views/Agents.jsx reads a stream: one JSON line per event, so each agent appears the moment it finishes.'],
      backend: [{ method: 'POST', path: '/api/agents/run', handler: 'server/agents.js → runWorkflow()', does: 'Runs the six agents in order, passing each one’s output to the next, and streams progress.' }],
      ai: [
        'Scout: rates each signal cluster’s relevance to this change. Forecaster: the forecast above. Mapper: work change map + bench per role (computed, not AI).',
        'Planner: one decision memo per role and one transition plan for the strongest willing candidate.',
        CHAIN,
      ],
    },
  },
  {
    id: 'challenger', chapter: 'agents', persona: 'hr', route: '/agents',
    target: { sel: 'button', text: 'Challenger' },
    title: 'The Challenger',
    story: [
      'The Challenger is an independent reviewer. It looks for weak evidence and claims the data does not support, and makes uncertainty visible instead of filling gaps.',
      'Memos with a serious issue go back to the planner once, with the challenges attached. You can see the recommendation before and after.',
    ],
    action: 'Click “Challenger” in the agent list (after a run).',
    show: true,
    output: 'A verdict, each challenge with its severity and what to check, and any memo revisions.',
    hood: {
      backend: [{ method: 'POST', path: '/api/agents/run', handler: 'server/agents.js → challenger()', does: 'Rule checks first, then an AI review against the ground-truth numbers.' }],
      ai: [
        'Rule checks (no AI): evidence older than 12 months; “demonstrated” resting on a self-report; candidate not “interested”; manager not supportive; fewer willing candidates than seats.',
        'AI review: compares each memo with the facts (bench counts, cost model) and flags invented figures or over-confident wording.',
      ],
      guardrails: ['High-severity challenges must be mentioned in the HR summary the Communicator drafts.'],
    },
  },
  {
    id: 'communicator', chapter: 'agents', persona: 'hr', route: '/agents',
    target: { sel: 'button', text: 'Communicator' },
    title: 'Drafts, not decisions',
    story: [
      'The last agent drafts messages: a summary for the HR leader, a release request for each manager, an invitation for each employee.',
      'Nothing is sent. A person approves or rejects every draft. Approving an employee invitation records a trial proposal; the employee still chooses.',
    ],
    action: 'Click “Communicator”, then approve or reject a draft.',
    show: true,
    output: 'Each draft’s status changes to approved or rejected.',
    hood: {
      backend: [{ method: 'POST', path: '/api/agents/drafts/:id', handler: 'server/agents.js → decideDraft()', does: 'Records the decision; an approved employee invitation creates a “proposed” move.' }],
      guardrails: ['The AI writes {employee_first_name} placeholders. Names are filled in on the server after the AI call, so they never leave it.'],
    },
  },

  // ---------------- Trust ----------------
  {
    id: 'pipeline', chapter: 'trust', persona: 'hr', route: '/pipeline',
    title: 'Every AI call, logged',
    story: [
      'Every AI step in the product is listed here: which model answered, how long it took, how many tokens it used, and whether it fell back to another provider.',
      'This is how a customer’s HR or IT team can audit what the AI did.',
    ],
    action: 'Look at the run log from your tour so far.',
    output: 'One row per AI call, newest first.',
    hood: {
      backend: [{ method: 'GET', path: '/api/activity', handler: 'server/ai.js → ACTIVITY', does: 'The last 200 AI runs, kept in server memory.' }],
      ai: [CHAIN, 'Free-tier limits: when a provider says “try again in a few seconds”, the server waits once and retries the chain.'],
    },
  },
  {
    id: 'close', chapter: 'trust', persona: 'hr', route: '/',
    title: 'What is real, and what is next',
    story: [
      'Real: the AI calls, the market signals, the cost model, and the logic of every screen. Fictional: the company, its people and their evidence.',
      'VEKTOR advises and drafts. People decide, and the employee always has a say.',
      'Next: run one or two pilots on a real transition, test the method against real evidence, and learn what organisations will pay for.',
    ],
    action: 'Explore freely. The tour can be reopened from “Guided tour” in the top bar.',
    output: '',
    hood: {
      data: ['Code: github.com/heyitsvartika-crypto/VEKTOR_IDEATECREATE. Architecture notes: docs/AI_PLAN.md.'],
      guardrails: ['No potential scores, no predictions about named people, names kept out of AI calls, every plan states what it cannot conclude.'],
    },
  },
];

// Explains a traced API call in plain words (Live backend tab).
export const ENDPOINTS = [
  [/^GET \/api\/health/, 'Checks which free AI providers are configured'],
  [/^GET \/api\/personas/, 'Picks the demo employee and their manager'],
  [/^GET \/api\/org/, 'Company overview: headcount, seats, bench (domain.js → orgOverview)'],
  [/^GET \/api\/transformations\/[^/?]+/, 'One transformation with tasks, roles and ranked candidates'],
  [/^GET \/api\/transformations/, 'List of transformations'],
  [/^GET \/api\/people\/[^/?]+/, 'One person’s profile and evidence (domain.js → personDetail)'],
  [/^GET \/api\/people/, 'People directory search'],
  [/^GET \/api\/manager\//, 'A manager’s team and release requests'],
  [/^GET \/api\/decisions/, 'Build, buy or hybrid status per role'],
  [/^GET \/api\/forecast/, 'Forecast data plus the latest crawl'],
  [/^GET \/api\/agents/, 'Agent list and the last agent run'],
  [/^GET \/api\/cost\//, 'Default cost assumptions for a role'],
  [/^POST \/api\/ai\/task-impact/, 'AI · work change map (ai.js → taskImpact)'],
  [/^POST \/api\/ai\/plan/, 'AI · transition plan (ai.js → transitionPlan)'],
  [/^POST \/api\/ai\/decision-memo/, 'AI · decision memo (ai.js → decisionMemo)'],
  [/^POST \/api\/ai\/extract/, 'AI · evidence extraction (ai.js → extractEvidence)'],
  [/^POST \/api\/ai\/forecast/, 'AI · capability forecast (ai.js → forecast)'],
  [/^POST \/api\/crawl/, 'Crawls OpenAlex, Hacker News and Adzuna, then AI reads the postings'],
  [/^POST \/api\/agents\/run/, 'Six-agent workflow, streamed (agents.js → runWorkflow)'],
  [/^POST \/api\/agents\/drafts\//, 'Approve or reject an agent draft'],
  [/^POST \/api\/moves/, 'Records a move decision (proposed, released, accepted…)'],
  [/^POST \/api\/people\/[^/]+\/challenge/, 'Employee challenges a piece of evidence'],
  [/^POST \/api\/people\/[^/]+\/interest/, 'Employee updates their interest in a move'],
];
export const explain = (method, path) => ENDPOINTS.find(([re]) => re.test(`${method} ${path}`))?.[1] ?? '';
