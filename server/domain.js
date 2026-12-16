// Read models the API serves. Pure functions over the demo data and in-memory state.
import { CAPABILITIES, capLabel } from '../shared/capabilities.js';
import { DEFAULTS, compute } from '../shared/cost.js';
import { COMPANY, DEPARTMENTS, TRANSFORMATIONS, DECISIONS, ACTIONS, DIAGNOSTIC_WEEKS, TASK_STATUS } from './data/org.js';
import { PEOPLE, PEOPLE_BY_ID, levelOf, supplyByCapability } from './data/people.js';
import { CLUSTERS, QUARTERS, SIGNAL_TYPES, OFFLINE_FORECAST } from './data/signals.js';

export const STATE = {
  moves: {}, // `${personId}:${roleId}` -> { status, by, at, note }
  forecast: null, // last live forecast
};

// Demo seed: two trial proposals already waiting on a line manager.
for (const p of PEOPLE.filter((x) => x.spotlight && x.role !== 'Team Lead')) {
  STATE.moves[`${p.id}:r1`] = { status: 'proposed', by: 'HR', note: 'Shortlisted from the evidence review', at: '2026-12-14T10:30:00.000Z' };
}

const deptName = (id) => DEPARTMENTS.find((d) => d.id === id)?.name ?? id;
export const findRole = (roleId) => {
  for (const t of TRANSFORMATIONS) {
    const r = t.roles.find((x) => x.id === roleId);
    if (r) return { ...r, transformationId: t.id, dept: t.dept };
  }
  return null;
};

export function personSummary(p) {
  return {
    id: p.id, name: p.name, dept: p.dept, deptName: deptName(p.dept), role: p.role, grade: p.grade,
    tenure: p.tenure, location: p.location, interest: p.interest, manager: p.manager, consent: p.consent,
    evidenceCount: Object.keys(p.evidence).length,
    demonstratedCount: Object.values(p.evidence).filter((e) => e.level === 'demonstrated').length,
    spotlight: Boolean(p.spotlight),
  };
}

export function candidatesFor(role, pool) {
  return pool
    .map((p) => {
      const d = role.needs.filter((c) => levelOf(p, c) === 'demonstrated').length;
      const pa = role.needs.filter((c) => levelOf(p, c) === 'partial').length;
      const move = STATE.moves[`${p.id}:${role.id}`] ?? null;
      return { ...personSummary(p), evidence: p.evidence, demonstrated: d, partial: pa, move };
    })
    .sort((a, b) => b.demonstrated - a.demonstrated || b.partial - a.partial || a.id.localeCompare(b.id));
}

function coverage(role, pool) {
  const ranked = candidatesFor(role, pool);
  const strong = ranked.filter((c) => c.demonstrated >= Math.ceil(role.needs.length * 0.6)).length;
  const viable = ranked.filter((c) => c.demonstrated + c.partial >= role.needs.length - 1 && c.demonstrated >= 1).length;
  return { strong, viable, seats: role.seats };
}

export function orgOverview() {
  const transforming = TRANSFORMATIONS.map((t) => {
    const pool = PEOPLE.filter((p) => p.dept === t.dept);
    const roles = t.roles.map((r) => ({ id: r.id, title: r.title, seats: r.seats, ...coverage(r, pool) }));
    const freed = t.tasks.filter((x) => x.status === 'automated').reduce((s, x) => s + (x.today - x.future), 0);
    const emerging = t.tasks.filter((x) => x.status === 'emerging').reduce((s, x) => s + x.future, 0);
    return { id: t.id, title: t.title, dept: t.dept, deptName: deptName(t.dept), owner: t.owner, week: t.week, status: t.status, started: t.started, headcount: pool.length, freed, emerging, roles };
  });
  const seats = transforming.flatMap((t) => t.roles).reduce((s, r) => s + r.seats, 0);
  const strong = transforming.flatMap((t) => t.roles).reduce((s, r) => s + Math.min(r.strong, r.seats), 0);
  const pending = DECISIONS.filter((d) => !['Trials running'].includes(d.status)).length;

  // Demand vs internal evidence for every capability the target roles need.
  const demand = {};
  for (const t of TRANSFORMATIONS) for (const r of t.roles) for (const c of r.needs) demand[c] = (demand[c] ?? 0) + r.seats;
  // Bench = people in the transforming teams who consented and said they are interested in or open to a move.
  const depts = new Set(TRANSFORMATIONS.map((t) => t.dept));
  const willing = PEOPLE.filter((p) => depts.has(p.dept) && p.consent && (p.interest === 'interested' || p.interest === 'open'));
  const supply = supplyByCapability(willing);
  const capabilityGap = Object.entries(demand)
    .map(([id, seats]) => ({ id, label: capLabel(id), seats, demonstrated: supply[id].demonstrated, partial: supply[id].partial }))
    .sort((a, b) => b.seats - a.seats);

  return {
    company: COMPANY,
    departments: DEPARTMENTS.map((d) => ({ ...d, transforming: TRANSFORMATIONS.some((t) => t.dept === d.id) })),
    kpis: {
      headcount: PEOPLE.length,
      teamsInTransition: TRANSFORMATIONS.length,
      seatsToFill: seats,
      seatsWithStrongInternal: strong,
      decisionsPending: pending,
      newCapabilities: Object.keys(demand).length,
      consentRate: Math.round((PEOPLE.filter((p) => p.consent).length / PEOPLE.length) * 100),
    },
    transformations: transforming,
    capabilityGap,
    decisions: decisionsList(),
    alerts: forecastAlerts(),
    benchSize: willing.length,
    weeks: DIAGNOSTIC_WEEKS,
  };
}

export function transformationDetail(id) {
  const t = TRANSFORMATIONS.find((x) => x.id === id);
  if (!t) return null;
  const pool = PEOPLE.filter((p) => p.dept === t.dept);
  return {
    ...t,
    deptName: deptName(t.dept),
    headcount: pool.length,
    taskStatus: TASK_STATUS,
    weeks: DIAGNOSTIC_WEEKS,
    roles: t.roles.map((r) => {
      const ranked = candidatesFor(r, pool);
      return { ...r, ...coverage(r, pool), candidates: ranked.slice(0, 25), decision: DECISIONS.find((d) => d.roleId === r.id) };
    }),
    interest: countBy(pool, 'interest'),
    managerStance: countBy(pool, 'manager'),
  };
}

function countBy(arr, key) {
  const o = {};
  for (const x of arr) o[x[key]] = (o[x[key]] ?? 0) + 1;
  return o;
}

export function decisionsList() {
  return DECISIONS.map((d) => {
    const r = findRole(d.roleId);
    const t = TRANSFORMATIONS.find((x) => x.id === r.transformationId);
    return { ...d, roleTitle: r.title, seats: r.seats, transformationId: t.id, transformationTitle: t.title, deptName: deptName(t.dept) };
  });
}

export function personDetail(id) {
  const p = PEOPLE_BY_ID[id];
  if (!p) return null;
  const roles = TRANSFORMATIONS.flatMap((t) => t.roles.map((r) => ({ ...r, transformationId: t.id, transformationTitle: t.title, dept: t.dept })))
    .map((r) => ({
      id: r.id, title: r.title, transformationId: r.transformationId, transformationTitle: r.transformationTitle, sameTeam: r.dept === p.dept,
      needs: r.needs,
      demonstrated: r.needs.filter((c) => levelOf(p, c) === 'demonstrated').length,
      partial: r.needs.filter((c) => levelOf(p, c) === 'partial').length,
      move: STATE.moves[`${p.id}:${r.id}`] ?? null,
    }))
    .sort((a, b) => b.demonstrated - a.demonstrated || b.partial - a.partial);
  const mgr = p.managerId ? PEOPLE_BY_ID[p.managerId] : null;
  const reports = PEOPLE.filter((x) => x.managerId === p.id).map(personSummary);
  return { ...personSummary(p), evidence: p.evidence, challenges: p.challenges, managerName: mgr?.name ?? null, managerRole: mgr?.role ?? null, managerId: p.managerId, adjacentRoles: roles, reports };
}

export function managerView(id) {
  const m = PEOPLE_BY_ID[id];
  if (!m) return null;
  const reports = PEOPLE.filter((p) => p.managerId === id).map((p) => {
    const moves = Object.entries(STATE.moves)
      .filter(([k]) => k.startsWith(`${p.id}:`))
      .map(([k, v]) => ({ roleId: k.split(':')[1], roleTitle: findRole(k.split(':')[1])?.title, ...v }));
    return { ...personSummary(p), moves };
  });
  const requests = reports.flatMap((r) => r.moves.map((mv) => ({ person: { id: r.id, name: r.name, role: r.role, interest: r.interest }, ...mv })));
  return { manager: personSummary(m), reports, requests };
}

export function listPeople({ q = '', dept = '', page = 1, size = 25, sort = 'name' }) {
  let rows = PEOPLE;
  if (dept) rows = rows.filter((p) => p.dept === dept);
  if (q) {
    const s = q.toLowerCase();
    rows = rows.filter((p) => p.name.toLowerCase().includes(s) || p.id.toLowerCase().includes(s) || p.role.toLowerCase().includes(s) || Object.keys(p.evidence).some((c) => capLabel(c).toLowerCase().includes(s)));
  }
  rows = [...rows].sort((a, b) => (sort === 'evidence'
    ? Object.values(b.evidence).filter((e) => e.level === 'demonstrated').length - Object.values(a.evidence).filter((e) => e.level === 'demonstrated').length
    : a.name.localeCompare(b.name)));
  const total = rows.length;
  const start = (Math.max(1, Number(page)) - 1) * size;
  return { total, page: Number(page), size, rows: rows.slice(start, start + size).map(personSummary) };
}

export function forecastData() {
  const supply = supplyByCapability();
  return {
    quarters: QUARTERS,
    signalTypes: SIGNAL_TYPES,
    clusters: CLUSTERS.map((c) => ({
      ...c,
      capabilityLabels: c.capabilities.map(capLabel),
      internal: c.capabilities.map((id) => ({ id, label: capLabel(id), ...supply[id] })),
    })),
    forecast: STATE.forecast ?? { ...OFFLINE_FORECAST, mode: 'offline' },
  };
}

function forecastAlerts() {
  const f = STATE.forecast ?? OFFLINE_FORECAST;
  return f.clusters
    .filter((c) => c.direction !== 'stable')
    .slice(0, 4)
    .map((c) => ({ ...c, name: CLUSTERS.find((k) => k.id === c.cluster_id)?.name ?? c.cluster_id }));
}

export function costDefaultsFor(roleId, personId) {
  const r = findRole(roleId);
  const p = personId ? PEOPLE_BY_ID[personId] : null;
  const gaps = p ? r.needs.filter((c) => levelOf(p, c) !== 'demonstrated') : r.needs;
  const training = gaps.reduce((s, c) => s + (ACTIONS[c]?.cost ?? 0), 0);
  const weeks = gaps.reduce((s, c) => s + (ACTIONS[c]?.weeks ?? 0), 0);
  return {
    ...DEFAULTS,
    externalAnnualCtc: r.externalCtc,
    directTraining: training || DEFAULTS.directTraining,
    devMonths: Math.max(1, Math.round((weeks / 4.3) * 0.6 * 10) / 10),
  };
}

export { compute, CAPABILITIES, ACTIONS, PEOPLE_BY_ID, levelOf, TRANSFORMATIONS };
