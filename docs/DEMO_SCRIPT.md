# VEKTOR prototype walkthrough

Two cuts from one recording:

- **In-pitch cut (75–90 s)**, played between Slide 7 and Slide 8, with a 10 s forecast clip at Slide 10.
- **Standalone explainer (about 3 min)** for follow-up emails and the deck appendix.

## Where the demo goes in the 7-minute pitch

| Pitch moment | What to show | Length | Why here |
|---|---|---|---|
| Slide 4 (the 200-person customer team) | Nothing; say "I'll show you this team in a minute" | 0 s | Sets up the demo with the same example |
| **After Slide 7** (service + platform) | Main demo: scenes 1–6 below | 75–90 s | The audience has just heard what the platform does; now they see it |
| Slide 8 (technical foundations) | Hold on the "What this cannot tell you" box and the AI pipeline page | 5–10 s | Shows the "make uncertainty visible" idea in the product today |
| **Slide 10** (forecasting) | Forecast page with a live crawl | 10–15 s | Proves the signals are real, and labels forecasting as phase 2 |

To keep within 7 minutes, cut about 20 s from Slides 3 and 9 (both repeat ideas the demo shows).

Two things in the script that the prototype does not show yet: **PLAID** and the **Challenger agent**. Either describe them as directions (as the script already does), or add a Challenger view before recording.

## Scenes (in-pitch cut)

Spoken line, then what is on screen. Record at 1920×1080, browser zoom 110%, light mode, cursor highlight on.

1. **"This is a 200-person support team rolling out an AI assistant."**
   Overview → click *Open live diagnostic*. Hold 2 s on the four-week stepper.
2. **"First, how the work changes: which tasks disappear, change or appear."**
   *Work changes* tab → click *Re-analyse with AI*. Let the bars redraw; hover one emerging task.
3. **"Then, who already has evidence for the new work. Evidence, not a score."**
   *Roles and evidence* → *AI Conversation Quality Analyst*. Toggle *Interested or open only*.
4. **"For one person: what's proven, what's missing, and the smallest path to the role."**
   Click the first row → drawer → *Draft plan*. Scroll to the trial and "What this cannot tell you".
5. **"The manager and the employee both have to agree."**
   Switch persona to Line manager → *Agree to release*. Switch to Employee → the trial invitation.
6. **"And the decision: develop, hire, or both, with every assumption visible."**
   *Decision* tab → the two cost totals → *Write memo*.

Forecast clip for Slide 10: Forecast → *Crawl now* (pre-crawl so it is instant) → live research and Hacker News lines → "What employers are hiring for right now".

## Standalone explainer (about 3 min, premium style)

Look: white background, black type, one idea per shot, slow 1.05× push-in on each screen, 0.4 s cross-dissolves, no cursor wiggle, captions in Inter at 48 px, soft piano bed at −24 dB.

| # | Title card (large type) | Screen | Voiceover |
|---|---|---|---|
| 0 | **When work changes.** | Black → logo | "AI is changing the work inside every role." |
| 1 | **See the change.** | Work changes chart | "VEKTOR maps which tasks disappear, change and emerge." |
| 2 | **See your people.** | Evidence matrix | "It shows who already has evidence for the new work. No scores. Just proof." |
| 3 | **See the path.** | Person drawer + plan | "For each person: the gap, the plan and a supervised trial." |
| 4 | **Everyone agrees.** | Manager → Employee | "Managers release. Employees choose. Nobody is moved by an algorithm." |
| 5 | **Decide.** | Cost comparison + memo | "Develop, hire or both, with the cost and time side by side." |
| 6 | **See what's next.** | Forecast, live crawl | "Live signals show which capabilities are forming before you need them." |
| 7 | **Powered by AI. Decided by people.** | AI pipeline log | "Every AI step is logged and explained." |
| 8 | **VEKTOR** | Logo | "Start with the people you already have." |

## Before you record

1. AI keys loading (the top bar says *AI live*), so every AI output is a live model answer.
2. Run *Crawl now* once, 10 minutes before.
3. Do the full click path once as a rehearsal, then reload the server (`npm run dev`) so move requests reset.
4. Windows: `Win + Alt + R` (Xbox Game Bar) records the active window; OBS gives better quality and cursor zoom.
