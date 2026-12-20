// Free model layer. Each call asks for JSON matching a zod schema and tries providers in order:
// Gemini -> Groq -> OpenRouter (:free) -> Claude (only if a paid key is set). The caller supplies the
// offline result used when every provider is missing or fails.
import { z } from 'zod';
import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';

const env = (k) => (process.env[k] ?? '').trim();
const TIMEOUT_MS = 45000;

async function http(url, opts = {}) {
  const res = await fetch(url, { ...opts, signal: AbortSignal.timeout(opts.timeout ?? TIMEOUT_MS) });
  const text = await res.text();
  let body;
  try { body = JSON.parse(text); } catch { body = text; }
  if (!res.ok) {
    const msg = body?.error?.message ?? body?.error ?? (typeof body === 'string' ? body.slice(0, 200) : res.statusText);
    const err = new Error(`${res.status} ${typeof msg === 'string' ? msg : JSON.stringify(msg).slice(0, 200)}`);
    err.status = res.status;
    throw err;
  }
  return body;
}

// Pull the first JSON object out of model text (handles ```json fences and stray prose).
function parseJson(text) {
  const t = String(text ?? '').replace(/```(?:json)?/g, '').trim();
  try { return JSON.parse(t); } catch { /* fall through */ }
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a >= 0 && b > a) return JSON.parse(t.slice(a, b + 1));
  throw new Error('Model did not return JSON');
}

const schemaText = (schema) => JSON.stringify(z.toJSONSchema(schema));

// ---------- model discovery (cached) ----------
const picked = {};
async function pick(name, list, prefer) {
  if (picked[name]) return picked[name];
  try {
    const ids = await list();
    for (const p of prefer) {
      const hit = ids.find((id) => p.test(id));
      if (hit) return (picked[name] = hit);
    }
    if (ids[0]) return (picked[name] = ids[0]);
  } catch (e) {
    console.warn(`[llm] could not list ${name} models: ${e.message}`);
  }
  return null;
}

// ---------- providers ----------
const gemini = {
  id: 'gemini',
  label: 'Google Gemini',
  enabled: () => Boolean(env('GEMINI_API_KEY')),
  async model() {
    if (env('GEMINI_MODEL')) return env('GEMINI_MODEL');
    const m = await pick('gemini', async () => {
      const r = await http(`https://generativelanguage.googleapis.com/v1beta/models?pageSize=200&key=${env('GEMINI_API_KEY')}`, { timeout: 10000 });
      return (r.models ?? [])
        .filter((x) => x.supportedGenerationMethods?.includes('generateContent'))
        .map((x) => x.name.replace('models/', ''))
        .filter((id) => id.startsWith('gemini') && !/(tts|image|audio|live|embedding|exp|preview|thinking)/.test(id))
        .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
    }, [/^gemini-[\d.]+-flash-lite$/, /flash-lite/, /^gemini-[\d.]+-flash$/]); // lite: answers in seconds; full Flash models think for 25s+
    return m ?? 'gemini-3.5-flash-lite';
  },
  async call({ system, prompt, schema }) {
    const model = await this.model();
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${env('GEMINI_API_KEY')}`;
    const body = (withSchema) => JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts: [{ text: withSchema ? prompt : `${prompt}\n\nReturn only JSON matching this JSON Schema:\n${schemaText(schema)}` }] }],
      generationConfig: { responseMimeType: 'application/json', temperature: 0.3, ...(withSchema ? { responseJsonSchema: z.toJSONSchema(schema) } : {}) },
    });
    let r;
    try {
      r = await http(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: body(true), timeout: 20000 });
    } catch (e) {
      if (e.status !== 400) throw e;
      r = await http(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: body(false) }); // schema rejected: ask in the prompt
    }
    const text = r.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '';
    return { text, model, inputTokens: r.usageMetadata?.promptTokenCount ?? 0, outputTokens: r.usageMetadata?.candidatesTokenCount ?? 0 };
  },
};

function openAiCompatible({ id, label, keyVar, modelVar, base, prefer, filter, headers = {} }) {
  return {
    id, label,
    enabled: () => Boolean(env(keyVar)),
    async model() {
      if (env(modelVar)) return env(modelVar);
      return pick(id, async () => {
        const r = await http(`${base}/models`, { headers: { authorization: `Bearer ${env(keyVar)}` }, timeout: 10000 });
        return (r.data ?? []).map((x) => x.id).filter(filter);
      }, prefer);
    },
    async call({ system, prompt, schema }) {
      const model = await this.model();
      if (!model) throw new Error('no model available');
      const r = await http(`${base}/chat/completions`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${env(keyVar)}`, ...headers },
        body: JSON.stringify({
          model,
          temperature: 0.3,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: `${system}\n\nAlways answer with one JSON object matching this JSON Schema, and nothing else:\n${schemaText(schema)}` },
            { role: 'user', content: prompt },
          ],
        }),
      });
      return { text: r.choices?.[0]?.message?.content ?? '', model, inputTokens: r.usage?.prompt_tokens ?? 0, outputTokens: r.usage?.completion_tokens ?? 0 };
    },
  };
}

const groq = openAiCompatible({
  id: 'groq', label: 'Groq', keyVar: 'GROQ_API_KEY', modelVar: 'GROQ_MODEL', base: 'https://api.groq.com/openai/v1',
  filter: (m) => !/(whisper|tts|guard|embed|vision|compound|prompt)/i.test(m),
  prefer: [/gpt-oss-120b/, /llama-3\.3-70b/, /llama-4/, /qwen/, /gpt-oss/],
});

const openrouter = openAiCompatible({
  id: 'openrouter', label: 'OpenRouter (free)', keyVar: 'OPENROUTER_API_KEY', modelVar: 'OPENROUTER_MODEL', base: 'https://openrouter.ai/api/v1',
  filter: (m) => m.endsWith(':free'),
  prefer: [/gpt-oss-120b:free/, /deepseek.*:free/, /llama-3\.3-70b.*:free/, /qwen.*:free/, /gemini.*:free/],
  headers: { 'x-title': 'VEKTOR demo' },
});

let anthropic = null;
const claude = {
  id: 'claude', label: 'Claude (paid)',
  enabled: () => Boolean(env('ANTHROPIC_API_KEY')),
  async call({ system, prompt, schema }) {
    anthropic ??= new Anthropic();
    const model = env('ANTHROPIC_MODEL') || 'claude-opus-5-5';
    const res = await anthropic.messages.parse({
      model, max_tokens: 16000, system,
      output_config: { effort: 'low', format: zodOutputFormat(schema) },
      messages: [{ role: 'user', content: prompt }],
    });
    if (res.stop_reason === 'refusal') throw new Error('declined');
    return { parsed: res.parsed_output, text: '', model: res.model ?? model, inputTokens: res.usage?.input_tokens ?? 0, outputTokens: res.usage?.output_tokens ?? 0 };
  },
};

export const PROVIDERS = [groq, gemini, openrouter, claude]; // Groq first: ~1-2s per answer; Gemini free tier often returns 503 at peak
export const activeProviders = () => PROVIDERS.filter((p) => p.enabled());
export const isLive = () => activeProviders().length > 0;

/**
 * Ask for JSON matching `schema`. Returns { data, provider, model, inputTokens, outputTokens, attempts }.
 * Throws only if every configured provider fails.
 */
export async function generate({ system, prompt, schema }, pass = 0) {
  const attempts = [];
  let retryAfter = null; // seconds a rate-limited provider asked us to wait
  for (const p of activeProviders()) {
    for (let tryNo = 0; tryNo < 2; tryNo++) {
      try {
        const out = await p.call({ system, prompt: tryNo ? `${prompt}\n\nYour previous answer did not match the schema. Return valid JSON only.` : prompt, schema });
        const data = schema.parse(out.parsed ?? parseJson(out.text));
        return { data, provider: p.label, model: out.model, inputTokens: out.inputTokens, outputTokens: out.outputTokens, attempts };
      } catch (e) {
        const msg = e instanceof z.ZodError ? 'output did not match the schema' : e.message;
        attempts.push(`${p.label}: ${msg}`);
        const wait = /429|rate limit/i.test(msg) && Number(msg.match(/try again in ([\d.]+)s/i)?.[1] ?? 6);
        if (wait && wait <= 12) retryAfter = Math.max(retryAfter ?? 0, wait);
        console.warn(`[llm] ${p.label} failed: ${msg}`);
        if (!(e instanceof z.ZodError) && !(e instanceof SyntaxError) && !/JSON/.test(msg)) break; // network/limit errors: next provider
      }
    }
  }
  // Free tiers limit tokens per minute. If a provider asked for a short wait, wait once and try the chain again.
  if (pass === 0 && retryAfter) {
    await new Promise((r) => setTimeout(r, (retryAfter + 0.5) * 1000));
    try {
      const out = await generate({ system, prompt, schema }, 1);
      return { ...out, attempts: [...attempts, `waited ${Math.ceil(retryAfter)}s for a rate limit`, ...out.attempts] };
    } catch (e) { attempts.push(...(e.attempts ?? [e.message])); }
  }
  const err = new Error(attempts.join(' | ') || 'No AI provider configured');
  err.attempts = attempts;
  throw err;
}

// ---------- embeddings (Gemini, free) ----------
export async function embed(texts) {
  if (!env('GEMINI_API_KEY')) return null;
  const model = env('GEMINI_EMBED_MODEL') || 'gemini-embedding-001';
  const out = [];
  for (let i = 0; i < texts.length; i += 100) {
    const batch = texts.slice(i, i + 100);
    const r = await http(`https://generativelanguage.googleapis.com/v1beta/models/${model}:batchEmbedContents?key=${env('GEMINI_API_KEY')}`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ requests: batch.map((t) => ({ model: `models/${model}`, content: { parts: [{ text: t }] } })) }),
    });
    out.push(...r.embeddings.map((e) => e.values));
  }
  return out;
}

export const providerStatus = () => PROVIDERS.map((p) => ({ id: p.id, label: p.label, enabled: p.enabled(), model: picked[p.id] ?? (p.id === 'claude' && p.enabled() ? env('ANTHROPIC_MODEL') || 'claude-opus-5-5' : null) }));
