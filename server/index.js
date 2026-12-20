import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CAPABILITIES } from '../shared/capabilities.js';
import { managerView, orgOverview, transformationDetail, decisionsList, personDetail, listPeople, forecastData, findRole, costDefaultsFor, STATE, PEOPLE_BY_ID } from './domain.js';
import { extractEvidence, taskImpact, transitionPlan, forecast, decisionMemo, ACTIVITY, isLive, compute } from './ai.js';
import { providerStatus, activeProviders } from './llm.js';
import { crawl, crawlStatus } from './crawl.js';
import { readCache } from './cache.js';
import { AGENTS, runWorkflow, decideDraft } from './agents.js';
import { TRANSFORMATIONS, ACTIONS } from './data/org.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(express.json({ limit: '100kb' }));

const wrap = (fn) => (req, res) => Promise.resolve(fn(req, res)).catch((e) => {
  console.error(e);
  res.status(500).json({ error: 'Something went wrong on the server.' });
});
const notFound = (res, what) => res.status(404).json({ error: `${what} not found` });

// ---------- Read API ----------
app.get('/api/health', (_req, res) => res.json({ ok: true, live: isLive(), providers: providerStatus() }));
app.get('/api/personas', (_req, res) => {
  const all = Object.values(PEOPLE_BY_ID);
  const employee = all.find((p) => p.spotlight && p.role === 'Senior Support Executive') ?? all[0];
  const manager = PEOPLE_BY_ID[employee.managerId] ?? all.find((p) => p.grade >= 'L3');
  res.json({ employee: { id: employee.id, name: employee.name, role: employee.role }, manager: { id: manager.id, name: manager.name, role: manager.role } });
});
app.get('/api/capabilities', (_req, res) => res.json({ capabilities: CAPABILITIES, actions: ACTIONS }));
app.get('/api/org', (_req, res) => res.json(orgOverview()));
app.get('/api/transformations', (_req, res) => res.json({ transformations: orgOverview().transformations }));
app.get('/api/transformations/:id', (req, res) => {
  const t = transformationDetail(req.params.id);
  return t ? res.json(t) : notFound(res, 'Transformation');
});
app.get('/api/decisions', (_req, res) => res.json({ decisions: decisionsList() }));
app.get('/api/people', (req, res) => res.json(listPeople(req.query)));
app.get('/api/people/:id', (req, res) => {
  const p = personDetail(req.params.id);
  return p ? res.json(p) : notFound(res, 'Person');
});
app.get('/api/manager/:id', (req, res) => {
  const v = managerView(req.params.id);
  return v ? res.json(v) : notFound(res, 'Manager');
});
app.get('/api/forecast', (_req, res) => res.json({ ...forecastData(), live: readCache(), crawl: crawlStatus() }));
app.post('/api/crawl', wrap(async (_req, res) => res.json(await crawl())));
app.get('/api/activity', (_req, res) => res.json({ live: isLive(), providers: providerStatus(), runs: ACTIVITY }));
app.get('/api/cost/:roleId', (req, res) => {
  if (!findRole(req.params.roleId)) return notFound(res, 'Role');
  const defaults = costDefaultsFor(req.params.roleId, req.query.person);
  res.json({ defaults, result: compute(defaults) });
});

// ---------- Actions (in-memory demo state) ----------
app.post('/api/moves', (req, res) => {
  const { personId, roleId, status, by, note } = req.body ?? {};
  const allowed = ['proposed', 'trial', 'released', 'declined-employee', 'declined-manager', 'withdrawn', 'accepted-employee'];
  if (!PEOPLE_BY_ID[personId] || !findRole(roleId) || !allowed.includes(status)) return res.status(400).json({ error: 'personId, roleId and a valid status are required' });
  STATE.moves[`${personId}:${roleId}`] = { status, by: by ?? 'HR', note: String(note ?? '').slice(0, 300), at: new Date().toISOString() };
  res.json({ ok: true, move: STATE.moves[`${personId}:${roleId}`] });
});

app.post('/api/people/:id/interest', (req, res) => {
  const p = PEOPLE_BY_ID[req.params.id];
  if (!p) return notFound(res, 'Person');
  const { interest } = req.body ?? {};
  if (!['interested', 'open', 'not interested'].includes(interest)) return res.status(400).json({ error: 'invalid interest' });
  p.interest = interest;
  res.json({ ok: true, interest });
});

app.post('/api/people/:id/challenge', (req, res) => {
  const p = PEOPLE_BY_ID[req.params.id];
  if (!p) return notFound(res, 'Person');
  const { capabilityId, message } = req.body ?? {};
  const text = String(message ?? '').trim().slice(0, 600);
  if (!CAPABILITIES.some((c) => c.id === capabilityId) || !text) return res.status(400).json({ error: 'capabilityId and message are required' });
  const c = { id: `ch_${Date.now().toString(36)}`, capabilityId, message: text, status: 'Open, awaiting HR review', at: new Date().toISOString() };
  p.challenges.unshift(c);
  res.json({ ok: true, challenge: c });
});

// ---------- AI pipelines ----------
app.post('/api/ai/extract', wrap(async (req, res) => {
  const text = String(req.body?.text ?? '').slice(0, 4000).trim();
  if (!text) return res.status(400).json({ error: 'text is required' });
  res.json(await extractEvidence(text));
}));

app.post('/api/ai/task-impact', wrap(async (req, res) => {
  if (!TRANSFORMATIONS.some((t) => t.id === req.body?.transformationId)) return notFound(res, 'Transformation');
  res.json(await taskImpact(req.body.transformationId));
}));

app.post('/api/ai/plan', wrap(async (req, res) => {
  const { personId, roleId } = req.body ?? {};
  if (!PEOPLE_BY_ID[personId] || !findRole(roleId)) return res.status(400).json({ error: 'personId and roleId are required' });
  res.json(await transitionPlan(personId, roleId));
}));

app.post('/api/ai/forecast', wrap(async (_req, res) => res.json(await forecast())));

app.post('/api/ai/decision-memo', wrap(async (req, res) => {
  const { roleId, assumptions } = req.body ?? {};
  if (!findRole(roleId)) return notFound(res, 'Role');
  const clean = assumptions && typeof assumptions === 'object'
    ? Object.fromEntries(Object.entries(assumptions).filter(([, v]) => Number.isFinite(Number(v))).map(([k, v]) => [k, Number(v)]))
    : undefined;
  res.json(await decisionMemo(roleId, clean));
}));

// ---------- Agent workflow ----------
app.get('/api/agents', (_req, res) => res.json({ agents: AGENTS, last: STATE.agentRun ?? null, transformations: TRANSFORMATIONS.map((t) => ({ id: t.id, title: t.title })) }));
// Streams one JSON event per line while the six agents run, so progress shows live (and works on serverless hosts).
app.post('/api/agents/run', async (req, res) => {
  const { transformationId = 'tr-cs' } = req.body ?? {};
  if (!TRANSFORMATIONS.some((t) => t.id === transformationId)) return notFound(res, 'Transformation');
  res.setHeader('content-type', 'application/x-ndjson; charset=utf-8');
  res.setHeader('cache-control', 'no-cache, no-transform');
  res.setHeader('x-accel-buffering', 'no');
  res.flushHeaders?.();
  const emit = (e) => res.write(JSON.stringify(e) + '\n');
  try { await runWorkflow(transformationId, emit); } catch (e) { console.error(e); emit({ type: 'error', error: e.message }); }
  res.end();
});
app.post('/api/agents/drafts/:id', (req, res) => {
  const { decision } = req.body ?? {};
  if (!['approve', 'reject'].includes(decision)) return res.status(400).json({ error: 'decision must be approve or reject' });
  const d = decideDraft(req.params.id, decision);
  if (!d) return notFound(res, 'Draft (run the agents again: drafts live in server memory)');
  res.json(d);
});

app.use('/api', (_req, res) => res.status(404).json({ error: 'Unknown API route' }));

const dist = path.join(__dirname, '..', 'dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

export default app; // Vercel runs this app as a serverless function (api/index.js)

if (!process.env.VERCEL) {
  // In dev (--api) the API always uses API_PORT or 8787, so a PORT meant for the web server cannot collide with it.
  const port = Number(process.env.API_PORT) || (process.argv.includes('--api') ? 8787 : Number(process.env.PORT) || 8787);
  app.listen(port, () => {
    console.log(`VEKTOR API on http://localhost:${port}  (live AI: ${isLive() ? activeProviders().map((p) => p.label).join(' -> ') : 'OFF, offline pipelines'})`);
  });
}
