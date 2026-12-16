# VEKTOR

Helps companies find the people they already have who could become the people they will need next.

This repo holds the VEKTOR prototype, the pitch, and the evidence behind it. Everything is meant to be edited as the idea moves.

## Run it

Needs Node 18 or newer.

```bash
npm install
cp .env.example .env      # optional: add your own ANTHROPIC_API_KEY for the live Claude call
npm run dev               # UI on http://localhost:5173, API on http://localhost:8787
```

Production-style run (one server, one port):

```bash
npm run build && npm start   # http://localhost:8787
```

## API keys

Keys live only in `.env` on your machine and are read by the server. The browser never sees them. `.env` is gitignored. Never paste a key into code, an issue or a chat.

With no key the "Live evidence extract" tab runs an offline keyword matcher, so the demo works anywhere. With a key it calls Claude and returns evidence with verbatim quotes.

## What is in the prototype

| Tab | What it shows |
| --- | --- |
| 1 Work changes | Which tasks disappear, change or appear when AI arrives in one team |
| 2 Talent evidence | Demonstrated / partial / no evidence per capability, with source and date. No potential score |
| 3 Transition plan | Development path, supervised trial, release plan, and stop conditions |
| 4 Internal vs external | Total cost of capability and time to productive capability, every assumption editable |
| Live evidence extract | The one live AI step: manager note in, evidence out |
| Pitch | The pitch deck, rendered from `src/pitch/slides.js` |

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
