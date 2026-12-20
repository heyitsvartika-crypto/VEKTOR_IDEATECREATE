// The six-agent workflow from the pitch (MOX-SAF): scout -> forecaster -> mapper -> planner -> challenger -> communicator.
// Each agent is a small, inspectable step that calls the free model layer through run() (ai.js), so every call
// shows up on the AI pipeline page. Agents advise and draft; nothing is sent or decided without a person.
import { z } from 'zod';
import { CAPABILITIES, capLabel } from '../shared/capabilities.js';
import { CLUSTERS, QUARTERS } from './data/signals.js';
import { DEPARTMENTS } from './data/org.js';
import { PEOPLE } from './data/people.js';
import { TRANSFORMATIONS, PEOPLE_BY_ID, STATE, candidatesFor, levelOf } from './domain.js';
import { run, taskImpact, forecast, decisionMemo, transitionPlan, compute, costDefaultsFor } from './ai.js';
import { readCache } from './cache.js';

export const AGENTS = [
  { id: 'scout', name: 'Signal scout', job: 'Reads the latest crawl of public signals and picks out what matters for this change.' },
  { id: 'forecaster', name: 'Forecaster', job: 'Turns the signals and the internal bench into a demand forecast per capability cluster.' },
  { id: 'mapper', name: 'Capability mapper', job: 'Maps how the work changes and which capabilities the new roles need, against who has evidence.' },
  { id: 'planner', name: 'Roadmap planner', job: 'Drafts a build, buy or hybrid memo per role and a transition plan for the strongest willing candidate.' },
  { id: 'challenger', name: 'Challenger', job: 'Questions weak evidence and unsupported claims, and sends weak memos back for one revision.' },
  { id: 'communicator', name: 'Communicator', job: 'Drafts messages for HR, managers and employees. Drafts only: a person approves each one.' },
];

const TODAY = new Date('2026-12-01'); // the demo company's "now" (HRIS export, 30 Nov 2026)
const monthsOld = (d) => { const t = new Date(`1 ${d}`); return Number.isNaN(+t) ? null : (TODAY - t) / (30.4 * 864e5); };
const deptName = (id) => DEPARTMENTS.find((d) => d.id === id)?.name ?? id;
const growth = (arr) => {
  if (!arr?.length) return null;
  const a = arr.slice(0, 4).reduce((s, v) => s + v, 0) / 4, b = arr.at(-2); // last full quarter vs first-year average
  return a > 0 ? Math.round((b / a) * 10) / 10 : null;
};
const firstName = (p) => p.name.split(' ')[0];

// ---------- 1. Signal scout ----------
const ScoutSchema = z.object({
  brief: z.string(),
  signals: z.array(z.object({ cluster_id: z.enum(CLUSTERS.map((c) => c.id)), movement: z.string(), relevance: z.enum(['high', 'medium', 'low']) })),
  watch_items: z.array(z.string()),
});

async function scout(t) {
  const live = readCache();
  const needs = new Set(t.roles.flatMap((r) => r.needs));
  const rows = CLUSTERS.map((c) => {
    const l = live?.clusters?.[c.id];
    return {
      cluster_id: c.id, name: c.name, overlap_with_new_roles: c.capabilities.filter((x) => needs.has(x)).map(capLabel),
      research_growth_x: growth(l?.research), community_growth_x: growth(l?.community),
      job_postings_90d: l?.postings?.count ?? null, emerging_terms: l?.skills?.emerging_terms?.slice(0, 5) ?? [],
    };
  });
  const offline = () => {
    const ranked = [...rows].sort((a, b) => b.overlap_with_new_roles.length - a.overlap_with_new_roles.length);
    return {
      brief: `${ranked.filter((r) => r.overlap_with_new_roles.length).length} of ${rows.length} signal clusters overlap with the capabilities this change needs.`,
      signals: ranked.map((r) => ({ cluster_id: r.cluster_id, movement: r.research_growth_x ? `Research ${r.research_growth_x}x the first-year average; ${r.job_postings_90d ?? 'no'} postings in 90 days.` : 'No live signal yet.', relevance: r.overlap_with_new_roles.length >= 2 ? 'high' : r.overlap_with_new_roles.length ? 'medium' : 'low' })),
      watch_items: ['Re-crawl monthly; one quarter of growth is not a trend.'],
    };
  };
  const out = await run({
    pipeline: 'Agent · Signal scout', subject: t.title,
    system: `You are the signal scout. From crawled public signals, pick out what matters for one specific business change.
- relevance: high when the cluster's capabilities overlap with the new roles AND signals are growing; low when there is no overlap.
- movement: one sentence quoting the numbers (growth multiples, posting counts, emerging terms).
- brief: two sentences for an HR leader. watch_items: 2 or 3 things to keep checking.
- Growth multiples compare the last full quarter with the average of the first four quarters. The newest quarter is partial and excluded.`,
    prompt: `Change: ${t.title} in ${deptName(t.dept)}.\nCapabilities the new roles need: ${[...needs].map(capLabel).join(', ')}.\nSignals (crawled ${live?.crawledAt?.slice(0, 10) ?? 'never'}; JSON):\n${JSON.stringify(rows)}`,
    schema: ScoutSchema, offline,
  });
  return { ...out, data: { ...out.data, crawledAt: live?.crawledAt ?? null } };
}

// ---------- 3. Capability mapper (deterministic supply + AI work map) ----------
function benchFor(t) {
  const pool = PEOPLE.filter((p) => p.dept === t.dept);
  return t.roles.map((r) => {
    const ranked = candidatesFor(r, pool);
    const bar = Math.ceil(r.needs.length * 0.6);
    const strong = ranked.filter((c) => c.demonstrated >= bar);
    const willing = strong.filter((c) => c.interest === 'interested' || c.interest === 'open');
    const gaps = r.needs.map((c) => ({ capability_id: c, demonstrated: pool.filter((p) => levelOf(p, c) === 'demonstrated').length, partial: pool.filter((p) => levelOf(p, c) === 'partial').length }));
    return { roleId: r.id, title: r.title, seats: r.seats, needs: r.needs, strong: strong.length, willing: willing.length, top: willing.slice(0, 3).map((c) => c.id), gaps };
  });
}

// ---------- 5. Challenger ----------
const ChallengeSchema = z.object({
  challenges: z.array(z.object({
    severity: z.enum(['high', 'medium', 'low']),
    target: z.string(),
    claim: z.string(),
    issue: z.string(),
    ask: z.string(),
  })),
  verdict: z.string(),
});

function ruleChecks(bench, plans) {
  const out = [];
  for (const pl of plans) {
    const p = PEOPLE_BY_ID[pl.personId];
    const role = bench.find((b) => b.roleId === pl.roleId);
    for (const c of role.needs) {
      const e = p.evidence[c];
      if (!e || e.level !== 'demonstrated') continue;
      const age = monthsOld(e.date);
      if (age != null && age > 12) out.push({ severity: 'medium', target: `Plan · ${role.title}`, claim: `${capLabel(c)} counted as demonstrated`, issue: `The only evidence is ${Math.round(age)} months old (${e.date}).`, ask: 'Collect a recent work sample before the trial starts.', rule: 'stale' });
      if (e.source === 'self-reported') out.push({ severity: 'high', target: `Plan · ${role.title}`, claim: `${capLabel(c)} counted as demonstrated`, issue: 'The evidence is self-reported only.', ask: 'Ask the manager or a peer to confirm with a work sample.', rule: 'self-reported' });
    }
    if (p.interest !== 'interested') out.push({ severity: 'medium', target: `Plan · ${role.title}`, claim: 'Candidate shortlisted', issue: `The employee is "${p.interest}", not "interested".`, ask: 'Ask the employee before any plan is shared with their manager.', rule: 'consent' });
    if (p.manager !== 'supportive') out.push({ severity: 'medium', target: `Plan · ${role.title}`, claim: 'Release assumed in the plan', issue: `Current manager stance is "${p.manager}".`, ask: 'Agree backfill with the manager first.', rule: 'release' });
  }
  for (const b of bench) {
    if (b.willing < b.seats) out.push({ severity: b.willing === 0 ? 'high' : 'low', target: `Memo · ${b.title}`, claim: `${b.seats} seats`, issue: `Only ${b.willing} willing candidate${b.willing === 1 ? '' : 's'} with strong evidence.`, ask: b.willing === 0 ? 'Do not recommend an internal fill without new evidence.' : 'Plan the remaining seats explicitly.', rule: 'coverage' });
  }
  return out;
}

async function challenger(t, bench, memos, plans) {
  const rules = ruleChecks(bench, plans);
  const facts = bench.map((b) => {
    const a = costDefaultsFor(b.roleId), c = compute(a);
    return { role: b.title, seats: b.seats, strong_candidates: b.strong, willing_strong_candidates: b.willing,
      cost_model_assumptions_inr: a, internal_total_inr: Math.round(c.internal.total), internal_months_to_productive: c.internal.timeToProductive,
      external_total_inr: Math.round(c.external.total), external_months_to_productive: c.external.timeToProductive };
  });
  const out = await run({
    pipeline: 'Agent · Challenger', subject: t.title,
    system: `You are the Challenger: an independent reviewer of other agents' work. Your job is to find weak evidence and claims the data does not support, and to make uncertainty visible.
- Check every memo against the facts given. The cost model assumptions (including failure chances) are user-editable inputs, not predictions; flag them only if a memo presents them as measured. Flag any figure or claim not in the facts, any recommendation that ignores willingness or manager release, and any over-confident wording.
- severity: high = the recommendation could be wrong; medium = needs checking before acting; low = wording.
- target: which output, e.g. "Memo · <role title>". claim: the exact claim. issue: what is wrong or missing. ask: the one thing a person should check.
- Do not repeat the rule-based findings you are given; add what they miss. Return an empty list if you find nothing.
- verdict: one sentence on whether the outputs are fit for a human decision.`,
    prompt: `Facts (ground truth, JSON): ${JSON.stringify(facts)}
Rule-based findings already raised (JSON): ${JSON.stringify(rules.map(({ rule, ...r }) => r))}
Memos to review (JSON): ${JSON.stringify(memos.map((m) => ({ role: m.title, memo: m.data })))}
Plans to review (JSON): ${JSON.stringify(plans.map((p) => ({ role: bench.find((b) => b.roleId === p.roleId).title, headline: p.data.headline, steps: p.data.steps.length, trial_weeks: p.data.trial.duration_weeks })))}`,
    schema: ChallengeSchema,
    offline: () => ({ challenges: [], verdict: `${rules.filter((r) => r.severity === 'high').length} high-severity issue(s) from the rule checks. AI review unavailable offline.` }),
  });
  const all = [...rules.map((r) => ({ ...r, by: 'rule' })), ...out.data.challenges.map((c) => ({ ...c, by: 'ai' }))];
  return { ...out, data: { challenges: all, verdict: out.data.verdict } };
}

// ---------- 6. Communicator ----------
const DraftsSchema = z.object({
  drafts: z.array(z.object({
    audience: z.enum(['hr_leader', 'manager', 'employee']),
    role_id: z.string(),
    subject: z.string(),
    body: z.string(),
  })),
});

async function communicator(t, bench, memos, plans, challenges) {
  const items = plans.map((pl) => ({ role_id: pl.roleId, role: bench.find((b) => b.roleId === pl.roleId).title, plan_headline: pl.data.headline, trial_weeks: pl.data.trial.duration_weeks }));
  const offline = () => ({
    drafts: [
      { audience: 'hr_leader', role_id: 'all', subject: `Agent review: ${t.title}`, body: `${memos.map((m) => `${m.title}: ${m.data.recommendation}`).join('. ')}. ${challenges.filter((c) => c.severity === 'high').length} high-severity challenge(s) need a decision before anything is shared.` },
      ...items.flatMap((i) => [
        { audience: 'manager', role_id: i.role_id, subject: `Request: supervised trial for {employee_first_name}`, body: `Hi {manager_first_name}, as part of the ${t.title.toLowerCase()} we would like {employee_first_name} to try a ${i.trial_weeks}-week supervised trial as ${i.role}. Nothing moves without your agreement and theirs. Can we talk about timing and backfill this week?` },
        { audience: 'employee', role_id: i.role_id, subject: `An opportunity to try ${i.role}`, body: `Hi {employee_first_name}, your recent work shows evidence for several capabilities the new ${i.role} role needs. Would you like to try it in a ${i.trial_weeks}-week supervised trial? You can see all the evidence we used in your profile, and saying no has no consequences.` },
      ]),
    ],
  });
  const out = await run({
    pipeline: 'Agent · Communicator', subject: t.title,
    system: `You are the communicator. Draft short, warm, plain messages. They are drafts: a person reviews and sends them.
- One hr_leader summary (role_id "all"), then for each item one manager message and one employee message.
- Use the placeholders {employee_first_name} and {manager_first_name}. Never invent names.
- Employee messages must say saying no has no consequences, and that they can see the evidence used.
- Manager messages must ask, not tell, and mention backfill.
- The hr_leader summary must mention the open high-severity challenges. Under 90 words per message.`,
    prompt: `Change: ${t.title} in ${deptName(t.dept)}.
Memo recommendations: ${JSON.stringify(memos.map((m) => ({ role: m.title, recommendation: m.data.recommendation, headline: m.data.headline })))}
High-severity challenges still open: ${JSON.stringify(challenges.filter((c) => c.severity === 'high').map((c) => `${c.target}: ${c.issue}`))}
Items needing messages (JSON): ${JSON.stringify(items)}`,
    schema: DraftsSchema, offline,
  });
  // Names are filled in here, after the AI call, so they never leave the server.
  const drafts = out.data.drafts.map((d, i) => {
    const pl = plans.find((p) => p.roleId === d.role_id);
    const p = pl && PEOPLE_BY_ID[pl.personId];
    const m = p && PEOPLE_BY_ID[p.managerId];
    const fill = (s) => s.replaceAll('{employee_first_name}', p ? firstName(p) : 'there').replaceAll('{manager_first_name}', m ? firstName(m) : 'there');
    return { id: `d${i + 1}`, ...d, subject: fill(d.subject), body: fill(d.body), to: d.audience === 'hr_leader' ? 'Head of HR' : d.audience === 'manager' ? m?.name ?? 'Line manager' : p?.name ?? 'Employee', personId: p?.id ?? null, status: 'awaiting approval' };
  });
  return { ...out, data: { drafts } };
}

// ---------- Orchestrator ----------
const pickMeta = (m) => (m ? { mode: m.mode, provider: m.provider, model: m.model, latencyMs: m.latencyMs, inputTokens: m.inputTokens ?? 0, outputTokens: m.outputTokens ?? 0, fallbacks: m.fallbacks, warning: m.warning } : null);
const sumMeta = (metas) => {
  const live = metas.filter((m) => m?.mode === 'live');
  return { mode: live.length ? 'live' : 'offline', calls: metas.length, liveCalls: live.length, providers: [...new Set(live.map((m) => m.provider))], latencyMs: metas.reduce((s, m) => s + (m?.latencyMs ?? 0), 0), inputTokens: metas.reduce((s, m) => s + (m?.inputTokens ?? 0), 0), outputTokens: metas.reduce((s, m) => s + (m?.outputTokens ?? 0), 0) };
};

/** Runs the whole workflow for one transformation. emit(event) streams progress; returns the finished run. */
export async function runWorkflow(transformationId, emit = () => {}) {
  const t = TRANSFORMATIONS.find((x) => x.id === transformationId);
  if (!t) throw Object.assign(new Error('Transformation not found'), { status: 404 });
  const runRec = { id: `ar_${Date.now().toString(36)}`, transformationId, title: t.title, dept: deptName(t.dept), startedAt: new Date().toISOString(), steps: {} };
  const step = async (id, fn) => {
    const started = Date.now();
    emit({ type: 'step', id, status: 'running' });
    try {
      const { output, metas, summary } = await fn();
      const rec = { status: 'done', summary, output, meta: sumMeta(metas), calls: metas.map(pickMeta), ms: Date.now() - started };
      runRec.steps[id] = rec;
      emit({ type: 'step', id, ...rec });
      return output;
    } catch (e) {
      const rec = { status: 'error', summary: e.message, ms: Date.now() - started };
      runRec.steps[id] = rec;
      emit({ type: 'step', id, ...rec });
      throw e;
    }
  };
  emit({ type: 'start', run: { id: runRec.id, transformationId, title: t.title, dept: runRec.dept, agents: AGENTS } });

  const sc = await step('scout', async () => {
    const o = await scout(t);
    return { output: o.data, metas: [o.meta], summary: o.data.brief };
  });

  await step('forecaster', async () => {
    const o = await forecast();
    const rel = sc.signals.filter((s) => s.relevance === 'high').map((s) => s.cluster_id);
    const focus = o.data.clusters.filter((c) => rel.includes(c.cluster_id));
    return { output: { clusters: o.data.clusters, focus: focus.map((c) => c.cluster_id), caveats: o.data.caveats }, metas: [o.meta], summary: `${o.data.clusters.filter((c) => c.direction === 'rising').length} of ${o.data.clusters.length} clusters rising; ${focus.length} of them matter for this change.` };
  });

  const bench = await step('mapper', async () => {
    const o = await taskImpact(t.id);
    const b = benchFor(t);
    return { output: { work: o.data, bench: b }, metas: [o.meta], summary: `${o.data.tasks.filter((x) => x.status === 'emerging').length} emerging tasks; ${b.map((r) => `${r.title}: ${r.willing} willing of ${r.seats} seats`).join(' · ')}.` };
  }).then((o) => o.bench);

  let memos = [], plans = [];
  await step('planner', async () => {
    const metas = [];
    for (const b of bench) {
      const m = await decisionMemo(b.roleId);
      metas.push(m.meta);
      memos.push({ roleId: b.roleId, title: b.title, data: m.data, revised: false });
      const top = b.top[0];
      if (top) {
        const p = await transitionPlan(top, b.roleId);
        metas.push(p.meta);
        plans.push({ roleId: b.roleId, personId: top, data: p.data });
      }
    }
    return { output: { memos, plans: plans.map((p) => ({ ...p, name: PEOPLE_BY_ID[p.personId].name })) }, metas, summary: memos.map((m) => `${m.title}: ${m.data.recommendation}`).join(' · ') };
  });

  const ch = await step('challenger', async () => {
    const metas = [];
    const o = await challenger(t, bench, memos, plans);
    metas.push(o.meta);
    // One revision round: memos with a high-severity challenge go back to the planner with the challenges attached.
    const revisions = [];
    for (const m of memos) {
      const hits = o.data.challenges.filter((c) => c.severity === 'high' && c.target.includes(m.title));
      if (!hits.length) continue;
      const r = await decisionMemo(m.roleId, undefined, hits.map((h) => `${h.issue} ${h.ask}`));
      metas.push(r.meta);
      revisions.push({ roleId: m.roleId, title: m.title, before: m.data.recommendation, after: r.data.recommendation, headline: r.data.headline, addressed: hits.length });
      Object.assign(m, { data: r.data, revised: true });
    }
    const high = o.data.challenges.filter((c) => c.severity === 'high').length;
    return { output: { ...o.data, revisions, memos }, metas, summary: `${o.data.challenges.length} challenges (${high} high). ${revisions.length ? `Sent ${revisions.length} memo${revisions.length > 1 ? 's' : ''} back for revision.` : 'No memo needed revision.'} ${o.data.verdict}` };
  });

  await step('communicator', async () => {
    const o = await communicator(t, bench, memos, plans, ch.challenges);
    return { output: o.data, metas: [o.meta], summary: `${o.data.drafts.length} drafts waiting for your approval. Nothing has been sent.` };
  });

  runRec.finishedAt = new Date().toISOString();
  runRec.meta = sumMeta(Object.values(runRec.steps).flatMap((s) => s.calls ?? []));
  STATE.agentRun = runRec;
  emit({ type: 'done', run: runRec });
  return runRec;
}

/** A person approves or rejects a draft. Approving an employee invitation records a trial proposal. */
export function decideDraft(draftId, decision) {
  const d = STATE.agentRun?.steps?.communicator?.output?.drafts?.find((x) => x.id === draftId);
  if (!d) return null;
  d.status = decision === 'approve' ? 'approved' : 'rejected';
  d.decidedAt = new Date().toISOString();
  if (decision === 'approve' && d.audience === 'employee' && d.personId) {
    const key = `${d.personId}:${d.role_id}`;
    if (!STATE.moves[key]) STATE.moves[key] = { status: 'proposed', by: 'HR (agent draft approved)', note: 'Invitation approved from the agent workflow', at: d.decidedAt };
  }
  return d;
}
