# VEKTOR

Helps companies find the people they already have who could become the people they will need next.

This repo holds the VEKTOR prototype, the pitch, and the evidence behind it. Everything is meant to be edited as the idea moves.

## Run it

Needs Node 18 or newer.

```bash
npm install
cp .env.example .env      # then paste your free keys (see below)
npm run dev               # UI on http://localhost:5173, API on http://localhost:8787
```

Production-style run (one server, one port):

```bash
npm run build && npm start   # http://localhost:8787
```

## Deploy to Vercel

1. vercel.com → Add New → Project → import this GitHub repo. Vercel reads `vercel.json`; keep the defaults.
2. Before deploying, open Environment Variables and add the same keys as your `.env` (at least `GROQ_API_KEY` and `GEMINI_API_KEY`; add the Adzuna keys for "Crawl now").
3. Deploy. The pages are served as a static site and `/api` runs as one serverless function (`api/index.js`).

Limits of the hosted demo:
- Changes made while clicking through (moves, approvals, the AI run log, a new crawl) live in memory and reset when Vercel restarts the function. Record a walkthrough in one sitting.
- The Forecast page starts from a saved crawl in `server/data/signals-snapshot.json`. Refresh it by running "Crawl now" locally and copying `.cache/signals.json` over it.

## AI and API keys (all free)

Every AI step runs on free models, tried in order: Groq (fastest), then Google Gemini, then OpenRouter's free models. With no key, each step returns a built-in offline result in the same shape, so the demo never breaks. The full plan is in [docs/AI_PLAN.md](docs/AI_PLAN.md).

| Key in `.env` | Where to get it | Needed for |
| --- | --- | --- |
| `GEMINI_API_KEY` | aistudio.google.com | Live AI (main model) |
| `GROQ_API_KEY` | console.groq.com | Live AI (fast backup) |
| `OPENROUTER_API_KEY` | openrouter.ai | Live AI (second backup, optional) |
| `ADZUNA_APP_ID`, `ADZUNA_APP_KEY` | developer.adzuna.com | Live job postings in the forecast crawl |
| `OPENALEX_API_KEY` | openalex.org/settings/api | Optional; research counts work without it |

Keys live only in `.env` on your machine and are read by the server; the browser never sees them. `.env` is gitignored. Never paste a key into code, an issue or a chat. The dev server restarts by itself when you save `.env`.

## Guided tour (for investors)

Click **Guided tour** in the top bar, or share the link with `?tour=1` on the end (for example `https://vektor-ideatecreate.vercel.app/?tour=1`), and the tour opens on its own. First-time visitors also see an invitation in the corner.

The tour has 21 steps in 8 chapters. It switches persona and page for you, highlights what to look at, and "Show me" does the click. Each step has three tabs:

- **What's happening**: the story, the user's move, and what they get.
- **Under the hood**: frontend component, backend endpoint and handler, AI rules and schema, data and guardrails.
- **Live backend**: every API call the browser makes, as it happens, with the AI provider, model, tokens and time. The agent run shows each agent's time and provider.

Steps live in `src/tour/steps.js` (edit text there); the panel is `src/components/Tour.jsx`; the call recorder is `src/lib/trace.js`.

## What is in the platform

| Area | What it shows |
| --- | --- |
| Overview | KPIs, active transformations, decisions due, internal bench per capability, forecast alerts |
| Transformations | Work changes (AI re-analysis), roles and evidence matrix, willingness, decision with cost model and AI memo |
| People / person | Directory, evidence profile, fit with new roles, AI transition plan |
| Decisions | Build, buy or hybrid per role |
| Forecast | Live crawl (OpenAlex research, Hacker News, Adzuna postings) plus AI forecast; synthetic mode for patents and funding |
| Agent workflow | Six agents run one transformation end to end: signal scout, forecaster, capability mapper, roadmap planner, Challenger (rule checks + AI review, sends weak memos back once), communicator (drafts only; a person approves each) |
| Evidence intake | Notes in, structured evidence out (AI) |
| AI pipeline | Every AI run with provider, model, latency and tokens |
| Manager / Employee views | Release requests; own evidence, challenges, interest |
| Investor pitch | Rendered from `src/pitch/slides.js` |

All people, companies and numbers in the demo are invented. Nothing is a real customer.

## Keep editing as you go

| To change | Edit |
| --- | --- |
| The pitch slides | `src/pitch/slides.js` |
| The demo scenario, people, tasks | `src/data/scenario.js` |
| Cost assumptions | `src/lib/cost.js` (or type into the tab) |
| What VEKTOR is | `docs/VEKTOR.md` |
| Spoken pitch and investor Q&A | `docs/PITCH.md` |
| Where every number comes from | `docs/EVIDENCE_LEDGER.md` |
| What was accepted from the outside assessment | `docs/ASSESSMENT_RESPONSE.md` |

Rule of thumb: if a number or claim appears in a slide, it should have a row in the evidence ledger.
