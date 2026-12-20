# VEKTOR: end-to-end AI plan (free tools only)

Goal: show an investor that AI runs the platform at every stage. This is a demo, not production. No scaling or security work beyond keeping keys out of the browser and out of git.

Free tiers change often. The limits below come from third-party comparisons dated late 2026. Check each provider's own page when you sign up.

## 1. One AI layer, many free providers

All AI calls go through one server module (`server/llm.js`). Each pipeline asks for JSON that matches a zod schema. The module tries providers in order and validates every answer:

| Order | Provider | Why | Free limit (approx.) | Key |
|---|---|---|---|---|
| 1 | Google Gemini (Flash / Flash-Lite) | Best free quality; native JSON schema output; free embeddings | Per model, shown in AI Studio | `GEMINI_API_KEY` |
| 2 | Groq (open models, e.g. gpt-oss-120b, Llama) | Very fast, good for live demo moments | ~30 req/min, ~1,000 req/day | `GROQ_API_KEY` |
| 3 | OpenRouter `:free` models | Third backup | ~20 req/min, ~50 req/day | `OPENROUTER_API_KEY` |
| 4 | Offline result (already built) | Demo never breaks | Unlimited | none |

Note: Gemini's free tier may use prompts to improve Google products. Fine here, because all company and people data is fictional.

The existing Claude path stays as an optional provider. It runs only if a Claude key is present, because Claude is not free.

## 2. Every place AI is used, by stage

| Stage | Pipeline | Input | Output | Where it shows | Status |
|---|---|---|---|---|---|
| Sense | **Signal crawler** | Live job postings, research, patents, news | Raw counts per quarter + sample texts | Forecast | New |
| Sense | **Capability term extraction** | Posting texts | Skills/capabilities named in each posting, mapped to the catalogue | Forecast | New |
| Sense | **Capability clustering** | Extracted terms (embeddings) | Emerging capability clusters | Forecast | New |
| Sense | **Forecast** | Signal time series + internal bench | Direction, confidence, horizon, action | Forecast, Overview alerts | Built (needs free provider) |
| Scope | **Tool reader** | URL of the AI tool being rolled out (crawled) | What the tool automates | Transformation → Work changes | New |
| Work map | **Work change map** | Team tasks + tool summary | Task shares today/after, emerging work | Transformation → Work changes | Built |
| Work map | **Role builder** | Emerging tasks + crawled market job descriptions | Target role, required capabilities, market salary | Transformation → Roles | New |
| Evidence | **Evidence extraction** | Manager notes, self-assessments, write-ups | Capability, level, quote, source | Evidence intake | Built |
| Evidence | **Semantic people search** | "Who has fixed chatbot errors?" | People with matching evidence (embeddings) | Top search, People | New |
| Evidence | **Challenge triage** | Employee's challenge text | Summary + what proof HR should ask for | Person page, Employee view | New |
| Plan | **Transition plan** | Evidence + role needs | Steps, evidence to collect, trial | Person drawer | Built |
| Plan | **Learning finder** | Capability gap | Real free courses found on the web | Person drawer | New |
| Decide | **Decision memo** | Bench counts + cost model | Recommendation, risks, next steps | Decision tab | Built |
| Decide | **Market cost check** | Crawled postings for the role | Salary range to replace the cost default | Decision tab | New |
| Everywhere | **Ask VEKTOR copilot** | A question in plain English | Answer using the platform's own data (tool calls) | Side panel on every page | New |
| Everywhere | **AI activity log** | Every run | Provider, model, latency, tokens | AI pipeline page | Built |

Deliberately left out: the old Human Pipeline "Potential agent" that scored each person. VEKTOR does not score people; this is a product principle, not a gap.

## 3. How the web crawling works

A crawl job (button on the Forecast page, plus a "last crawled" time) does this:

1. **Job postings.** Adzuna API, searched per capability cluster ("AI quality analyst", "prompt engineer", "reconciliation"...). Gives counts and full posting texts. Free key. India coverage must be confirmed on sign-up; if India is not covered, use the UK/US/SG feeds and label them. Keyless backups: Arbeitnow and Remotive job feeds.
2. **Research.** OpenAlex: number of papers per quarter for each cluster's search terms. Works without a key; a free key raises the daily allowance.
3. **Patents.** PatentsView (USPTO) or Lens.org. Free access still needs confirming; if neither is self-serve, drop the patent line and say so.
4. **News and funding momentum.** GDELT news volume and Hacker News (Algolia) mentions, both keyless. A free funding API does not exist; this is a proxy and is labelled as one.
5. **Reading any web page.** Jina Reader turns a URL into clean text (keyless at low rate, free key for more). Used for the tool reader and for job descriptions.
6. **Web search.** Tavily (about 1,000 free credits a month) to find vendor pages, courses and salary pages.

Every crawl result is saved to `server/data/cache/` with a timestamp. The demo then loads instantly and still works with no internet, and the AI runs on real crawled data.

## 4. Build order

1. `server/llm.js`: Groq → Gemini → OpenRouter → offline chain, zod validation, run log with provider name. Switch the five built pipelines to it.
2. Crawlers + cache for postings, research, news; Forecast page reads real data with a "Live data / Synthetic" switch.
3. Capability extraction + clustering on crawled postings (Gemini embeddings).
4. Tool reader and role builder on the transformation page.
5. Semantic people search, challenge triage, learning finder, market cost check.
6. Ask VEKTOR copilot (tool calls over the existing API routes).
7. Demo script: one click-through that triggers each pipeline live, in order.

## 5. Keys to create (all free, you sign up yourself)

Put them in `.env` in the project root. Never paste a key into chat, code or git.

```
GEMINI_API_KEY=        # aistudio.google.com  -> Get API key
GROQ_API_KEY=          # console.groq.com     -> API Keys
OPENROUTER_API_KEY=    # openrouter.ai        -> Keys (optional backup)
ADZUNA_APP_ID=         # developer.adzuna.com -> register app
ADZUNA_APP_KEY=
OPENALEX_API_KEY=      # openalex.org/settings/api (optional)
JINA_API_KEY=          # jina.ai (optional; works without at low rate)
TAVILY_API_KEY=        # tavily.com (optional)
```

Minimum to start: `GEMINI_API_KEY` and `GROQ_API_KEY`. Everything else has a keyless fallback.


## Agent workflow (built)

`server/agents.js` runs the six-agent design from the pitch (MOX-SAF) on the free model layer. `POST /api/agents/run` streams one JSON event per line while it runs; the Agents page shows it live.

| # | Agent | What it does | AI calls |
|---|---|---|---|
| 1 | Signal scout | Reads the latest crawl (OpenAlex, Hacker News, Adzuna) and rates each cluster's relevance to this change | 1 |
| 2 | Forecaster | Runs the capability forecast; marks the clusters that matter here | 1 |
| 3 | Capability mapper | Work change map (AI) plus the internal bench per new role (computed: strong evidence, willing) | 1 |
| 4 | Roadmap planner | Decision memo per role, and a transition plan for the strongest willing candidate | up to 6 |
| 5 | Challenger | Rule checks (stale or self-reported evidence, consent, manager release, seat coverage) plus an AI review against the facts. Memos with a high-severity challenge go back to the planner once | 1 + revisions |
| 6 | Communicator | Drafts HR, manager and employee messages with name placeholders; names are filled in on the server after the AI call. A person approves or rejects each | 1 |

A full run is about 13 calls and 35–45 seconds. When a free tier rate-limits, the call moves to the next provider; if every provider asks for a short wait, the server waits once and retries.

Next steps: run the workflow on a schedule or after each crawl, keep runs in a small database instead of memory, and let the Challenger re-run plans as well as memos.
