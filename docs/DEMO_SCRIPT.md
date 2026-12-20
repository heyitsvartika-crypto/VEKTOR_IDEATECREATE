# VEKTOR product explainer

A recorded walkthrough of the live prototype, played straight after **Slide 6, Introducing Vektor**.

- Live site: https://vektor-ideatecreate.vercel.app (public link; the long `…-gr8qh1afb-…` link asks viewers to log in to Vercel, so never share that one)
- Length: **2 min 15 s**, 8 scenes
- Style: Apple-like. White title cards, one idea per shot, slow zooms, calm voiceover, no visible mouse hunting

## 1. Where it sits in the pitch

| Pitch moment | What happens |
|---|---|
| Slide 4 | Plant the example: "a 200-person customer operations team". The video uses the same team. |
| Slide 6 | End on: *"Let me show you what that looks like."* Play the video. |
| **Explainer video** | 2 min 15 s, below |
| Slide 7 | Open with: *"What you just saw is the platform layer. Behind it sits a service…"* Cut the platform paragraph (the video showed it). |
| Slide 8 | Say: *"You saw a small version of the Challenger idea: every plan says what it cannot tell you."* |
| Slide 10 | Optional 10 s still of the Forecast page, or just say "you saw the live signal crawl". |

**Keeping to 7 minutes.** The video takes about 2 minutes, so the spoken script has to lose roughly the same. Suggested cuts:
- Slide 1: keep the hackathon question; shorten the background to two sentences.
- Slide 3: name the four breakdowns in one line each. The video walks through them.
- Slide 7: drop the platform paragraph.
- Slide 9: keep the "unit of decision" sentence and the staged moat; drop the rest.

Read the script aloud with a timer after cutting.

## 2. The video, scene by scene

The story follows the four breakdowns from Slide 3, then the decision. Each scene has a **title card** (2 s, white, large black text), then the **screen**, with the **voiceover** over it.

| # | Title card | Time | What to click (live site) | Voiceover |
|---|---|---|---|---|
| 0 | **When work changes.** | 0:00–0:10 | Overview page, still. Slow zoom to "Active transformations". | "A 200-person support team is rolling out an AI assistant. Some work will disappear. New work will appear. The question is who does it." |
| 1 | **See the work.** | 0:10–0:28 | Click **Open live diagnostic** → tab **Work changes** → click **Re-analyse with AI**. Hold as the bars update. Hover *Review and correct AI assistant conversations*. | "VEKTOR maps which tasks shrink, which change, and which are new. Here, AI re-reads the team's workshop estimates in a few seconds. Routine queries fall; reviewing the AI's own conversations becomes real work." |
| 2 | **See your people.** | 0:28–0:50 | Tab **Roles and evidence** → role card **AI Conversation Quality Analyst** → toggle **Interested or open only**. Slow pan across the matrix. | "For each new role, VEKTOR shows who already has evidence for the work: demonstrated, partial, or none, with the source and date. People are listed, never scored. And only people who are open to a move are shown." |
| 3 | **See the path.** | 0:50–1:15 | Click **Zoya Pandey** → drawer opens → **Draft plan**. Scroll to the supervised trial, then stop on **What this cannot tell you**. | "For one person: what is proven, what is missing, and the smallest path to the role. Real work, not just courses, and a supervised trial. Every plan also says what it cannot tell you. Uncertainty stays visible." |
| 4 | **Everyone agrees.** | 1:15–1:38 | Top-right switcher → **Line manager** → **Agree to release**. Switcher → **Employee** → show the trial invitation and the line "You see exactly what HR sees about you". | "A move only happens when people agree. The manager sees the request and can release on a date. The employee sees exactly what HR sees, can challenge any evidence, and decides whether to try." |
| 5 | **Decide.** | 1:38–1:58 | Switcher → **HR leader** → Transformations → Customer Support → tab **Decision** → **Write memo**. Zoom on the two cost totals, then the memo. | "Finally, the decision: develop, hire, or both. Cost and time to a productive person, side by side, with every assumption editable. AI drafts the memo. People make the call." |
| 6 | **See what's next.** | 1:58–2:08 | Sidebar **Forecast**. Show the research line rising and **What employers are hiring for right now**. | "Live public signals show which capabilities are forming before they reach your job descriptions." |
| 7 | **Powered by AI. Decided by people.** | 2:08–2:15 | Sidebar **AI pipeline**: the run log. Fade to white, then the VEKTOR logo. | "Start with the people you already have." |

Notes for accuracy on stage:
- All people, the company and its numbers are invented. The research counts, Hacker News stories and job postings on the Forecast page are real, crawled on 16 Dec 2026.
- The AI is real (free models: Groq, with Gemini as backup). Names are never sent to the AI.
- PLAID and the six-agent design are not in the prototype. Keep describing them as directions, as Slide 8 already does.

## 3. How to make it look premium

**Record (Windows)**
1. Use OBS Studio (free): Display Capture, 1920×1080, 60 fps, MP4. Or `Win + Alt + R` for a quick take.
2. Chrome, full screen (F11), zoom 110%, light mode, bookmarks bar hidden, no other tabs.
3. Record **each scene as its own clip**. Easier to retake, and a server restart between clips does not matter.
4. Move the mouse slowly and pause one second before each click.
5. Before recording, click through everything once so AI answers are warm and fast.

**Edit** (CapCut desktop or DaVinci Resolve, both free)
- Title cards: white background, black text in Inter Semibold, about 90 px, centred, 2 s each.
- Zoom: 100% → 110% slow push on every screen; zoom to 140% on the thing being described (the cost totals, the "cannot tell you" box).
- Transitions: 0.4 s cross-dissolve only. No slides or spins.
- Captions: the voiceover lines as subtitles, white with a soft shadow, bottom centre.
- Music: soft piano or ambient, about −24 dB under the voice. CapCut and YouTube Audio Library have free tracks.
- Ending: white, then the VEKTOR wordmark for 2 s.

**Voiceover**
- Record it separately, after the edit, in a quiet room with your phone 20 cm away. Read slowly; leave a breath between scenes.
- Your own voice suits a founder pitch better than an AI voice.

## 4. Checklist on the day

- [ ] Open https://vektor-ideatecreate.vercel.app and check the top bar says **AI live**
- [ ] Play the video from your laptop, not from a website, so it does not depend on venue Wi-Fi
- [ ] Have the live site open in a second tab in case someone asks to see it
