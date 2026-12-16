// Signal crawler. Pulls live, free signals for each capability cluster, saves them to
// server/data/cache/signals.json, then asks the free AI layer which capabilities the postings ask for.
//   Job postings  -> Adzuna (free key)            current count + sample postings
//   Research      -> OpenAlex (keyless, free key optional)  papers per quarter
//   Community     -> Hacker News via Algolia (keyless)       stories per quarter
// Patents and funding have no free source, so they stay synthetic and are labelled that way.
import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { CLUSTERS, QUARTERS } from './data/signals.js';
import { CAPABILITIES } from '../shared/capabilities.js';
import { run, isLive } from './ai.js';

import { CACHE, readCache } from './cache.js';

const env = (k) => (process.env[k] ?? '').trim();

// 'Q4 24' -> [start, end) as Date
function quarterRange(label) {
  const [q, yy] = label.slice(1).split(' ');
  const year = 2000 + Number(yy);
  const start = new Date(Date.UTC(year, (Number(q) - 1) * 3, 1));
  const end = new Date(Date.UTC(year, Number(q) * 3, 1));
  return [start, end];
}
const iso = (d) => d.toISOString().slice(0, 10);

async function getJson(url, headers = {}) {
  const res = await fetch(url, { headers: { 'user-agent': 'vektor-demo', ...headers }, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.json();
}

async function pool(items, size, fn) {
  const out = new Array(items.length);
  let i = 0;
  await Promise.all(Array.from({ length: size }, async () => {
    while (i < items.length) { const k = i++; out[k] = await fn(items[k], k); }
  }));
  return out;
}

// ---------- sources ----------
async function openalex(query) {
  const key = env('OPENALEX_API_KEY') ? `&api_key=${env('OPENALEX_API_KEY')}` : '';
  return pool(QUARTERS, 3, async (q) => {
    const [a, b] = quarterRange(q);
    const end = new Date(b - 86400000);
    const phrase = encodeURIComponent(`"${query}"`);
    const r = await getJson(`https://api.openalex.org/works?filter=title_and_abstract.search:${phrase},from_publication_date:${iso(a)},to_publication_date:${iso(end)}&per_page=1&select=id${key}`);
    return r.meta?.count ?? 0;
  });
}

async function hackerNews(query) {
  return pool(QUARTERS, 4, async (q) => {
    const [a, b] = quarterRange(q);
    const r = await getJson(`https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(`"${query}"`)}&tags=story&hitsPerPage=0&numericFilters=created_at_i>=${a / 1000},created_at_i<${b / 1000}`);
    return r.nbHits ?? 0;
  });
}

async function adzuna(phrases, country) {
  const samples = new Map();
  let total = 0;
  for (const phrase of phrases) {
    const r = await getJson(`https://api.adzuna.com/v1/api/jobs/${country}/search/1?app_id=${env('ADZUNA_APP_ID')}&app_key=${env('ADZUNA_APP_KEY')}&results_per_page=10&what_phrase=${encodeURIComponent(phrase)}&max_days_old=90&content-type=application/json`);
    total += r.count ?? 0;
    for (const j of r.results ?? []) {
      if (samples.size >= 12 || samples.has(j.id)) continue;
      samples.set(j.id, {
        title: j.title?.replace(/<[^>]+>/g, ''),
        company: j.company?.display_name ?? null,
        location: j.location?.display_name ?? null,
        created: j.created,
        salaryMin: j.salary_min ?? null,
        salaryMax: j.salary_max ?? null,
        description: (j.description ?? '').replace(/<[^>]+>/g, '').slice(0, 500),
        url: j.redirect_url,
        phrase,
      });
    }
  }
  return { count: total, samples: [...samples.values()] };
}

// ---------- AI: which capabilities do live postings ask for? ----------
const CAP_IDS = CAPABILITIES.map((c) => c.id);
const SkillsSchema = z.object({
  capabilities: z.array(z.object({ capability_id: z.enum(CAP_IDS), postings_mentioning: z.number() })),
  emerging_terms: z.array(z.string()),
  summary: z.string(),
});

function offlineSkills(samples) {
  const text = samples.map((s) => `${s.title} ${s.description}`.toLowerCase());
  const caps = CAPABILITIES.map((c) => ({ capability_id: c.id, postings_mentioning: text.filter((t) => c.keywords.some((k) => t.includes(k))).length }))
    .filter((c) => c.postings_mentioning > 0).sort((a, b) => b.postings_mentioning - a.postings_mentioning);
  return { capabilities: caps, emerging_terms: [], summary: 'Keyword match on posting text (offline). Add a free AI key for a model reading.' };
}

function extractSkills(cluster, samples) {
  return run({
    pipeline: 'Posting skill extraction',
    subject: `${cluster.name} · ${samples.length} postings`,
    system: `You read live job postings and report which capabilities employers are asking for.
- Map requirements to these capability ids only: ${CAPABILITIES.map((c) => `${c.id} (${c.label})`).join(', ')}.
- postings_mentioning: how many of the given postings ask for it. Omit capabilities with zero.
- emerging_terms: up to 6 specific skills or tools that recur in the postings but are not in the catalogue.
- summary: one sentence on what the market is hiring for in this cluster.`,
    prompt: `Cluster: ${cluster.name}\nPostings (JSON):\n${JSON.stringify(samples.map((s) => ({ title: s.title, description: s.description })))}`,
    schema: SkillsSchema,
    offline: () => offlineSkills(samples),
  });
}

// ---------- main ----------
let running = null;
export function crawlStatus() { return { running: Boolean(running) }; }

export async function crawl() {
  if (running) return running;
  running = (async () => {
    const started = Date.now();
    const country = env('ADZUNA_COUNTRY') || 'in';
    const hasAdzuna = Boolean(env('ADZUNA_APP_ID') && env('ADZUNA_APP_KEY'));
    const sources = {
      openalex: { label: 'OpenAlex research papers', ok: true, errors: 0 },
      hn: { label: 'Hacker News stories', ok: true, errors: 0 },
      adzuna: { label: `Adzuna job postings (${country.toUpperCase()}, last 90 days)`, ok: hasAdzuna, errors: 0, skipped: hasAdzuna ? null : 'No ADZUNA_APP_ID / ADZUNA_APP_KEY in .env' },
    };
    const clusters = {};
    const prev = readCache()?.clusters ?? {}; // a failed source keeps its last good value
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    for (const c of CLUSTERS) {
      const entry = { research: null, community: null, postings: null, skills: null };
      try { entry.research = await openalex(c.research); } catch (e) { sources.openalex.errors++; sources.openalex.lastError = e.message; }
      try { entry.community = await hackerNews(c.community); } catch (e) { sources.hn.errors++; sources.hn.lastError = e.message; }
      if (hasAdzuna) {
        try { entry.postings = await adzuna(c.jobs, country); } catch (e) { sources.adzuna.errors++; sources.adzuna.lastError = e.message; }
      }
      if (entry.postings?.samples.length) {
        let out = await extractSkills(c, entry.postings.samples);
        if (out.meta.mode !== 'live' && isLive()) { await wait(10000); out = await extractSkills(c, entry.postings.samples); } // free tiers limit tokens per minute
        entry.skills = { ...out.data, mode: out.meta.mode, provider: out.meta.provider };
      }
      const old = prev[c.id] ?? {};
      if (!entry.research && old.research) entry.research = old.research;
      if (!entry.community && old.community) entry.community = old.community;
      if (!entry.postings && old.postings) entry.postings = old.postings;
      if (entry.skills?.mode !== 'live' && old.skills?.mode === 'live') entry.skills = old.skills;
      clusters[c.id] = entry;
    }
    for (const s of Object.values(sources)) if (s.errors === CLUSTERS.length) s.ok = false;
    const result = { crawledAt: new Date().toISOString(), durationMs: Date.now() - started, partialQuarter: QUARTERS.at(-1), sources, clusters };
    fs.mkdirSync(path.dirname(CACHE), { recursive: true });
    fs.writeFileSync(CACHE, JSON.stringify(result, null, 1));
    return result;
  })();
  try { return await running; } finally { running = null; }
}
