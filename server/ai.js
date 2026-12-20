// AI pipelines. Each one asks a free model (Gemini -> Groq -> OpenRouter, see llm.js) for JSON matching a
// zod schema, and has an offline fallback in the same shape so the demo runs without any key.
import { z } from 'zod';
import { CAPABILITIES, capLabel } from '../shared/capabilities.js';
import { compute } from '../shared/cost.js';
import { OFFLINE_FORECAST, CLUSTERS, QUARTERS, SIGNAL_TYPES } from './data/signals.js';
import { supplyByCapability } from './data/people.js';
import { ACTIONS, PEOPLE_BY_ID, levelOf, TRANSFORMATIONS, findRole, costDefaultsFor, candidatesFor, STATE } from './domain.js';
import { PEOPLE } from './data/people.js';
import { DEPARTMENTS } from './data/org.js';
import { generate, isLive } from './llm.js';
import { readCache } from './cache.js';

export { isLive };
export const MODEL = 'free models';

// In-memory activity log, newest first. Shown on the AI pipeline page.
export const ACTIVITY = [];
function log(entry) {
  ACTIVITY.unshift({ id: `run_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, at: new Date().toISOString(), ...entry });
  ACTIVITY.length = Math.min(ACTIVITY.length, 200);
}

const CAP_IDS = CAPABILITIES.map((c) => c.id);
const capList = CAPABILITIES.map((c) => `- ${c.id}: ${c.label} (${c.group})`).join('\n');

const BASE_RULES = `You work inside VEKTOR, a workforce transition tool used by HR and business leaders.
Principles you must follow:
- Humans decide. You advise; never state that someone should or will be moved.
- Evidence, not predictions about people. Never infer personality, potential, motivation or likely success of a named person.
- Say what cannot be concluded from the data.
- Be concrete and brief. Plain business English, no jargon, no hype.`;

/**
 * Run one structured AI call. Returns { data, meta }.
 * With no key, or if every provider fails, returns the offline result with mode 'offline' and a warning.
 */
export async function run({ pipeline, system, prompt, schema, offline, subject }) {
  const started = Date.now();
  if (!isLive()) {
    const data = offline();
    const meta = { mode: 'offline', model: null, provider: null, latencyMs: Date.now() - started, warning: 'No AI key on the server. Showing the offline pipeline result.' };
    log({ pipeline, subject, ...meta, inputTokens: 0, outputTokens: 0 });
    return { data, meta };
  }
  try {
    const out = await generate({ system: `${BASE_RULES}\n\n${system}`, prompt, schema });
    const meta = { mode: 'live', provider: out.provider, model: out.model, latencyMs: Date.now() - started, inputTokens: out.inputTokens, outputTokens: out.outputTokens, fallbacks: out.attempts };
    log({ pipeline, subject, ...meta });
    return { data: out.data, meta };
  } catch (e) {
    const reason = e.message.slice(0, 300);
    console.error(`[ai:${pipeline}]`, reason);
    const meta = { mode: 'offline', model: null, provider: null, latencyMs: Date.now() - started, warning: `Live call failed (${reason}). Showing the offline pipeline result.` };
    log({ pipeline, subject, ...meta, inputTokens: 0, outputTokens: 0, error: reason });
    return { data: offline(), meta };
  }
}

// ---------- 1. Evidence extraction ----------
const EvidenceSchema = z.object({
  items: z.array(z.object({
    capability_id: z.enum(CAP_IDS),
    level: z.enum(['demonstrated', 'partial']),
    quote: z.string(),
    source_type: z.enum(['work sample', 'project', 'certification', 'peer feedback', 'manager note', 'self-reported']),
    reasoning: z.string(),
  })),
  cannot_conclude: z.string(),
});

function offlineExtract(text) {
  const sentences = text.split(/(?<=[.!?])\s+/);
  const items = [];
  for (const cap of CAPABILITIES) {
    const hit = sentences.find((s) => cap.keywords.some((k) => s.toLowerCase().includes(k)));
    if (hit) items.push({ capability_id: cap.id, level: 'partial', quote: hit.trim().slice(0, 160), source_type: 'manager note', reasoning: 'Keyword match only. A person must review the source before this counts as evidence.' });
  }
  return { items, cannot_conclude: 'A keyword match cannot tell demonstrated work from intent. Nothing here says how the person would perform in a new role.' };
}

export function extractEvidence(text) {
  return run({
    pipeline: 'Evidence extraction',
    subject: text.slice(0, 60),
    system: `You extract capability EVIDENCE from short workplace notes about one employee.
Rules:
- Use only these capability ids:
${capList}
- "demonstrated" requires concrete work actually done (a work sample, a shipped change, a measured result). Participation, intent, interest or a course alone is "partial".
- "quote" must be copied verbatim from the note, at most 20 words.
- source_type: the kind of evidence the note describes (a manager writing about observed work is "manager note" unless it cites a work sample or project).
- Omit capabilities the note gives no evidence for. Return an empty items list if nothing matches.
- cannot_conclude: one or two sentences on what this note does not show.`,
    prompt: `Workplace note:\n"""\n${text}\n"""`,
    schema: EvidenceSchema,
    offline: () => offlineExtract(text),
  });
}

// ---------- 2. Task impact (work change map) ----------
const TaskImpactSchema = z.object({
  summary: z.string(),
  tasks: z.array(z.object({
    name: z.string(),
    today: z.number(),
    future: z.number(),
    status: z.enum(['automated', 'changed', 'stable', 'emerging']),
    rationale: z.string(),
  })),
  new_capabilities: z.array(z.object({ capability_id: z.enum(CAP_IDS), why: z.string() })),
  validate_with_team: z.array(z.string()),
});

export function taskImpact(transformationId) {
  const t = TRANSFORMATIONS.find((x) => x.id === transformationId);
  const offline = () => ({
    summary: `About ${t.tasks.filter((x) => x.status === 'automated').reduce((s, x) => s + x.today - x.future, 0)}% of today's capacity is freed by automation and ${t.tasks.filter((x) => x.status === 'emerging').reduce((s, x) => s + x.future, 0)}% is new work that must be staffed. These are the team's own estimates, not an AI forecast.`,
    tasks: t.tasks.map((x) => ({ name: x.name, today: x.today, future: x.future, status: x.status, rationale: 'Team estimate from the week 2 workshop.' })),
    new_capabilities: [...new Set(t.roles.flatMap((r) => r.needs))].map((c) => ({ capability_id: c, why: `Needed by the new ${t.roles.find((r) => r.needs.includes(c)).title} work.` })),
    validate_with_team: ['Confirm the capacity shares with two team leads.', 'Check the automation rate against the vendor pilot data, not the vendor pitch.'],
  });
  return run({
    pipeline: 'Work change map',
    subject: t.title,
    system: `You map how a team's work changes when a technology is introduced. Work at task level, not job titles.
- "today" and "future" are shares of today's team capacity in percent. Today's shares must add up to 100. Future shares may add up to less than 100 (capacity freed) or more (new work).
- status: automated (mostly taken over), changed (still human but different), stable, emerging (new work that did not exist).
- Keep the team's existing tasks; you may refine estimates and add emerging tasks the rollout creates.
- new_capabilities: capabilities the changed and emerging work requires, using only these ids:
${capList}
- validate_with_team: the 2 to 4 numbers or assumptions a human must confirm before anyone acts.`,
    prompt: `Team: ${DEPARTMENTS.find((d) => d.id === t.dept)?.name} (${PEOPLE.filter((p) => p.dept === t.dept).length} people)
Change: ${t.title}. ${t.trigger}
Current task estimates from the team workshop (JSON):
${JSON.stringify(t.tasks.map(({ name, today, future, status }) => ({ name, today, future, status })), null, 1)}

Produce the work change map.`,
    schema: TaskImpactSchema,
    offline,
  });
}

// ---------- 3. Transition plan ----------
const PlanSchema = z.object({
  headline: z.string(),
  steps: z.array(z.object({
    capability_id: z.enum(CAP_IDS),
    action: z.string(),
    weeks: z.number(),
    evidence_to_collect: z.string(),
  })),
  trial: z.object({
    assignment: z.string(),
    duration_weeks: z.number(),
    success_criteria: z.array(z.string()),
  }),
  human_decisions: z.array(z.string()),
  cannot_conclude: z.string(),
});

export function transitionPlan(personId, roleId) {
  const p = PEOPLE_BY_ID[personId];
  const r = findRole(roleId);
  const gaps = r.needs.filter((c) => levelOf(p, c) !== 'demonstrated');
  const offline = () => ({
    headline: gaps.length ? `${gaps.length} of ${r.needs.length} required capabilities still need evidence before a move to ${r.title}.` : `Evidence exists for every capability ${r.title} needs. Go straight to a supervised trial.`,
    steps: gaps.map((c) => ({ capability_id: c, action: ACTIONS[c].action, weeks: ACTIONS[c].weeks, evidence_to_collect: `A dated work sample showing ${capLabel(c).toLowerCase()} on real team work.` })),
    trial: { assignment: `Two weeks of supervised work from the ${r.title} queue, reviewed by the receiving manager.`, duration_weeks: 2, success_criteria: ['Work reviewed against the same checklist used for current staff.', 'Receiving manager and employee both agree to continue.'] },
    human_decisions: ['The employee confirms they want this move.', p.manager === 'supportive' ? 'Current manager has agreed to release; confirm the backfill.' : 'Current manager has not agreed to release yet; agree backfill from the transformation budget first.'],
    cannot_conclude: 'Whether the person will succeed in the role or how fast they will learn. The trial exists to find out.',
  });
  const evidence = r.needs.map((c) => ({ capability: capLabel(c), id: c, ...(p.evidence[c] ?? { level: 'none' }) }));
  return run({
    pipeline: 'Transition plan',
    subject: `${p.id} → ${r.title}`,
    system: `You draft the smallest credible development path from an employee's current evidence to a target role, plus a supervised trial.
- One step per capability that is not yet "demonstrated". Skip demonstrated ones.
- Prefer on-the-job actions over courses. Use the action catalogue as a starting point; adapt the wording to the role.
- evidence_to_collect: the specific, checkable artefact that would move this capability to demonstrated.
- human_decisions: who must agree to what before anything happens (employee, current manager, receiving manager).
- Never comment on the person's character, potential or likely success.
- Call them "the employee" in all text; never write their ID. (Names are kept out of AI calls on purpose.)`,
    prompt: `Employee ${p.id}: ${p.role}, ${p.tenure} tenure, interest in a move: ${p.interest}, current manager stance on release: ${p.manager}.
Target role: ${r.title}.
Evidence for the role's required capabilities (JSON):
${JSON.stringify(evidence, null, 1)}
Action catalogue (JSON): ${JSON.stringify(Object.fromEntries(gaps.map((c) => [c, ACTIONS[c]])))}`,
    schema: PlanSchema,
    offline,
  });
}

// ---------- 4. Forecast (phase 2 preview) ----------
const ForecastSchema = z.object({
  clusters: z.array(z.object({
    cluster_id: z.enum(CLUSTERS.map((c) => c.id)),
    direction: z.enum(['rising', 'stable', 'declining']),
    confidence: z.number(),
    horizon_months: z.number(),
    demand_note: z.string(),
    recommended_action: z.string(),
  })),
  caveats: z.array(z.string()),
});

export async function forecast() {
  const supply = supplyByCapability();
  const live = readCache();
  const payload = CLUSTERS.map((c) => {
    const l = live?.clusters?.[c.id];
    return {
      cluster_id: c.id, name: c.name, capabilities: c.capabilities.map(capLabel),
      quarters: QUARTERS,
      live_signals: l ? {
        research_papers_per_quarter: l.research, community_stories_per_quarter: l.community,
        job_postings_last_90_days: l.postings?.count ?? null,
        skills_employers_ask_for: l.skills?.capabilities?.slice(0, 6).map((x) => `${capLabel(x.capability_id)} (${x.postings_mentioning})`) ?? null,
        emerging_terms: l.skills?.emerging_terms ?? null,
      } : null,
      synthetic_signals: live ? { patents: c.signals.patents, funding: c.signals.funding } : c.signals,
      internal_evidence: c.capabilities.map((id) => ({ capability: capLabel(id), ...supply[id] })),
    };
  });
  const out = await run({
    pipeline: 'Capability forecast',
    subject: `${CLUSTERS.length} clusters · ${live ? 'live crawl' : 'synthetic signals'}`,
    system: `You read external demand signals for capability clusters and write a short forecast for an HR leader at a ${PEOPLE.length}-person Indian fintech.
Signal types: ${Object.entries(SIGNAL_TYPES).map(([k, v]) => `${k} = ${v}`).join('; ')}.
- direction: rising, stable or declining over the next 6 to 18 months.
- confidence: 0 to 100. Lower it when signals disagree or growth is driven by one signal only. Never above 85.
- horizon_months: when the demand is likely to reach this company.
- demand_note: one or two sentences citing the specific signal movements.
- recommended_action: one sentence, using the internal evidence counts (people with demonstrated or partial evidence today).
- caveats: what this forecast cannot tell. live_signals were crawled ${live ? 'on ' + live.crawledAt.slice(0, 10) + ' (the last quarter is partial)' : '(none yet)'}; synthetic_signals are invented demo data. Say which you relied on.`,
    prompt: `Clusters with quarterly signals and internal evidence (JSON):\n${JSON.stringify(payload)}`,
    schema: ForecastSchema,
    offline: () => OFFLINE_FORECAST,
  });
  STATE.forecast = { ...out.data, mode: out.meta.mode, generatedAt: new Date().toISOString() };
  return out;
}

// ---------- 5. Decision memo ----------
const MemoSchema = z.object({
  recommendation: z.enum(['internal', 'external', 'hybrid', 'not enough evidence']),
  headline: z.string(),
  reasoning: z.array(z.string()),
  risks: z.array(z.string()),
  next_steps: z.array(z.string()),
  assumptions_to_check: z.array(z.string()),
});

export function decisionMemo(roleId, assumptions, feedback) {
  const r = findRole(roleId);
  const t = TRANSFORMATIONS.find((x) => x.id === r.transformationId);
  const a = { ...costDefaultsFor(roleId), ...(assumptions ?? {}) };
  const cost = compute(a);
  const pool = PEOPLE.filter((p) => p.dept === t.dept);
  const ranked = candidatesFor(r, pool);
  const strong = ranked.filter((c) => c.demonstrated >= Math.ceil(r.needs.length * 0.6));
  const willing = strong.filter((c) => c.interest === 'interested' || c.interest === 'open');
  const releasable = willing.filter((c) => c.manager === 'supportive');
  const offline = () => {
    const internalCheaper = cost.internal.total < cost.external.total;
    const rec = willing.length === 0 ? 'external' : willing.length >= r.seats ? 'internal' : 'hybrid';
    return {
      recommendation: rec,
      headline: rec === 'internal' ? `Enough willing internal candidates with evidence to fill all ${r.seats} seats through supervised trials.` : rec === 'hybrid' ? `${willing.length} willing internal candidates have strong evidence for ${r.seats} seats. Trial them and hire the rest.` : 'No willing internal candidate has strong evidence yet. Hire externally and keep developing the bench.',
      reasoning: [
        `${strong.length} people in ${DEPARTMENTS.find((d) => d.id === t.dept)?.name} have demonstrated at least ${Math.ceil(r.needs.length * 0.6)} of ${r.needs.length} required capabilities; ${willing.length} of them are interested or open to a move.`,
        `With the current assumptions an internal transition costs ${internalCheaper ? 'less' : 'more'} than an external hire per seat and reaches productive capability in ${cost.internal.timeToProductive} months versus ${cost.external.timeToProductive}.`,
        `${releasable.length} of the willing candidates have a manager who has agreed to release them.`,
      ],
      risks: ['Manager release is not agreed for every candidate.', 'The failure-rate assumption is a single-interview estimate, not measured here.'],
      next_steps: ['Start supervised trials with the top willing candidates.', 'Agree backfill from the transformation budget with each releasing manager.', 'Open external requisitions only for seats the trials do not cover.'],
      assumptions_to_check: ['Chance the transition fails', 'Cost of the role sitting empty per month', 'Ramp-up months for an external hire'],
    };
  };
  return run({
    pipeline: 'Decision memo',
    subject: r.title,
    system: `You write a one-page decision memo for an HR leader choosing between developing internal people and hiring externally for a role created by an AI-driven change.
- Base every statement on the numbers given. Do not invent figures.
- recommendation: internal, external, hybrid, or "not enough evidence". It is advisory; a person decides.
- reasoning: 3 to 4 bullets. risks: 2 to 3. next_steps: 3. assumptions_to_check: the 2 or 3 inputs that most change the answer.
- Refer to candidates by count, never by name.`,
    prompt: `Role: ${r.title} (${r.seats} seats) in ${t.title}.
Required capabilities: ${r.needs.map(capLabel).join(', ')}.
Internal bench: ${ranked.length} people in the team; ${strong.length} with strong evidence (at least ${Math.ceil(r.needs.length * 0.6)} demonstrated); of those ${willing.length} interested or open; ${releasable.length} with a supportive manager.
Cost model assumptions (INR, editable by the user): ${JSON.stringify(a)}
Cost model result: internal expected total ${Math.round(cost.internal.total)} INR, ${cost.internal.timeToProductive} months to productive; external expected total ${Math.round(cost.external.total)} INR, ${cost.external.timeToProductive} months to productive.${feedback?.length ? `\n\nAn independent reviewer challenged the previous draft. Address each point, or say plainly that the data cannot settle it:\n- ${feedback.join('\n- ')}` : ''}`,
    schema: MemoSchema,
    offline,
  });
}

export { compute, costDefaultsFor };
