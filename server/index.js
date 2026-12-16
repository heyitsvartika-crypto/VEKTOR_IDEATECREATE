import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CAPABILITIES, LEVELS } from '../shared/capabilities.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(express.json({ limit: '50kb' }));

const IDS = new Set(CAPABILITIES.map((c) => c.id));
const LEVEL_SET = new Set(LEVELS);

// Offline matcher: keyword hits only. It can never say "demonstrated"; a human must review.
function offlineExtract(text) {
  const sentences = text.split(/(?<=[.!?])\s+/);
  const out = [];
  for (const cap of CAPABILITIES) {
    const hit = sentences.find((s) => cap.keywords.some((k) => s.toLowerCase().includes(k)));
    if (hit) {
      out.push({
        capability_id: cap.id,
        level: 'partial',
        quote: hit.trim().slice(0, 160),
        reasoning: 'Keyword match only. A person must review the source before this counts as evidence.',
      });
    }
  }
  return out;
}

const SYSTEM = `You extract capability EVIDENCE from short workplace notes about an employee.
Rules:
- Use only the capability ids provided. Return ONLY a JSON array, no prose, no code fences.
- Each item: {"capability_id": string, "level": "demonstrated"|"partial"|"none", "quote": string, "reasoning": string}.
- "demonstrated" requires concrete evidence of work actually done (a work sample, a project, a measured result). Participation, intent or a course alone is "partial".
- "quote" must be copied verbatim from the note and be at most 20 words.
- Never infer potential, personality, motivation or future success. Only describe what the note shows.
- If the note gives no evidence for a capability, omit it. If nothing matches, return [].
Capabilities:
${CAPABILITIES.map((c) => `- ${c.id}: ${c.label}`).join('\n')}`;

async function liveExtract(text, key) {
  const model = process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5';
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': key,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model,
      max_tokens: 1200,
      system: SYSTEM,
      messages: [{ role: 'user', content: text }],
    }),
  });
  if (!r.ok) throw new Error(`Anthropic API returned ${r.status}`);
  const data = await r.json();
  const raw = data?.content?.find((b) => b.type === 'text')?.text ?? '';
  const match = raw.match(/\[[\s\S]*\]/);
  if (!match) throw new Error('Model did not return a JSON array');
  const parsed = JSON.parse(match[0]);
  return parsed
    .filter((e) => e && IDS.has(e.capability_id) && LEVEL_SET.has(e.level))
    .map((e) => ({
      capability_id: e.capability_id,
      level: e.level,
      quote: String(e.quote ?? '').slice(0, 200),
      reasoning: String(e.reasoning ?? '').slice(0, 300),
    }));
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, live: Boolean(process.env.ANTHROPIC_API_KEY) });
});

app.post('/api/extract', async (req, res) => {
  const text = String(req.body?.text ?? '').slice(0, 4000).trim();
  if (!text) return res.status(400).json({ error: 'text is required' });
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return res.json({ mode: 'offline', evidence: offlineExtract(text) });
  try {
    const evidence = await liveExtract(text, key);
    return res.json({ mode: 'live', evidence });
  } catch (e) {
    console.error('live extract failed:', e.message);
    return res.json({
      mode: 'offline',
      warning: `Live call failed (${e.message}). Showing the offline matcher instead.`,
      evidence: offlineExtract(text),
    });
  }
});

const dist = path.join(__dirname, '..', 'dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

const port = Number(process.env.PORT) || 8787;
app.listen(port, () => {
  console.log(`VEKTOR API on http://localhost:${port}  (live Claude call: ${process.env.ANTHROPIC_API_KEY ? 'ON' : 'OFF - offline matcher'})`);
});
