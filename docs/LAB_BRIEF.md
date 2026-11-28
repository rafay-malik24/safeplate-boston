# Phase 1C: effects lab brief

Rafay's lab prompt (2026-11-27) is kept verbatim at the end. It replaces the Phase 1B scope-cut pipeline
(work parked on branches `parked-phase1b` and `parked-scope-cut`). Answers given while planning: keep
**both** F1 screens (F1a map + photo list, F1b full-bleed map); the lab has **about 30** effects; lab
effects use measured timings + visual QA, and the full trace/compare loop (within ~10 %) runs only on the
effects Rafay picks, during the React build. Plan: research → one HTML lab (`design-lab/index.html`) →
Rafay picks → final site in the React app. Stop when the lab is ready.

## Project brief (read before building anything)
- **What:** SafePlate Boston shows Boston restaurant health-inspection results from the City's public
  data (Food Establishment Inspections + Active Food Establishment Licenses, Analyze Boston). CS 3200
  database project by Rafay Malik and Yaser Yusuf.
- **Who:** Boston diners and Northeastern students deciding where to eat, often on a phone, nearby.
- **Tone:** calm, factual, trustworthy; confident, never alarmist about a failed inspection. No hype, no
  exclamation marks. Every result shows its inspection date. Status = icon + label sticker, never colour
  alone; pass is never "just another lime".
- **Kept from /fx:** E01 gauge preloader, F1a + F1b nearby map screens, E14 story wheel. Palette D1 Night
  Market: #0D0E0B near-black + #CCF25C lime (status colours separate, scripts/status-colors.ts).
- **Light on text** (cut on purpose): one idea per section, headline ≤ 8 words, one line ≤ 20 words.

## Copy deck (the 7 ideas; use these, or tighter)
| # | Idea | Headline | Line |
|---|---|---|---|
| 1 | Behind the kitchen door | Know the kitchen before you order. | Every inspection the City of Boston publishes, in plain language. |
| 2 | Safe near you, on a map | What's safe to eat near you | Open the map and see the latest result for every kitchen around you. |
| 3 | Every restaurant's inspection story | Every kitchen has a story. | Each visit, each violation, each fix, in order, with its date. |
| 4 | What the risk score means | One number, read plainly. | A 0–100 estimate built from recent inspections. Lower is better. |
| 5 | Follow + alerts when a place fails | Know when something changes. | Follow the places you love. We tell you when a new result comes in. |
| 6 | Boston-wide insights | How Boston's kitchens are doing | Pass rates, common violations and neighborhoods, updated with every release. |
| 7 | Data from the City of Boston | Public data, read carefully. | Data: City of Boston, Analyze Boston. We show it; we never edit it. |
Numbers are mock until Phase 3 ("as of Nov 2026"); restaurant names are fictional; no faces near a result.

---

## Rafay's prompt (verbatim)

Look at the SafePlate Boston effects lab we built (/fx). I like the E01 gauge preloader, the F1 "What's safe to eat near you" map screen, and the E14 wheel, in the near-black + lime palette. Keep those. The typography and icons need work. I don't like anything else.

1. Research first
   - Start from the research we already have (docs/DESIGN_RESEARCH.md and research/). Only add new sites to fill gaps, so we have 10–20 Awwwards-level sites studied in depth: their effects, transitions, and how they're built (WebGL/shaders, scroll-driven animation, other techniques).
   - Understand our project first: what SafePlate Boston is, who it's for, and the key things the site has to get across.
   - The copy was cut down on purpose. Keep the site light on text.
   - Context: SafePlate Boston shows Boston restaurant health-inspection results from the City's public data. It's my CS 3200 database project with Yaser, for Boston diners and Northeastern students deciding where to eat. Each section covers one idea: know what's behind the kitchen door, check what's safe near you on a map, every restaurant's inspection story, what the risk score means, following places and getting alerts when they fail, Boston-wide insights, and that the data comes from the City of Boston. Tone: calm and trustworthy, never alarmist.

2. Build one effects lab
   - Make a single HTML page I can open in Chrome, recreating lots of different high-quality effects, transitions, and interactions from the research, each numbered (1, 2, 3 …) and using SafePlate content and the near-black + lime palette. Recreate how each effect moves, but never copy their code, images, or text.
   - Give it a preview index of all the effects so I can see each one from the index. Some effects only start on hover or scroll, so play their scroll animation on hover in the previews.
   - Each effect must work on its own: no effects stacking on top of each other, and no buttons or text overlapping an effect unintentionally. Check this visually yourself, on desktop and mobile, before showing me.
   - Show me the finished effects in Chrome as you go.
   - Add a typography section and an icons section with a few options each.

3. Then I choose
   - Give each effect a pick checkbox and a notes box, and add a "Copy my picks" button that copies my picks and notes so I can paste them into chat.
   - Then use my picks to build the final site in our React app, so the chosen effects work together on one site while each section talks about a different part of SafePlate.
   - I'll point out small fixes per effect afterwards when you open the built site for me.

Tell me when the lab is ready, and I'll tell you what to do next.
