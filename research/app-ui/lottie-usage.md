# Lottie and SVG animation in food-delivery apps, and what SafePlate can borrow (R-LOTTIE, 2026-12-03)

Purpose: find where DoorDash, Uber Eats, Grubhub and similar apps use Lottie-type animation, so we can add a few from
LottieFiles later. Web search and public pages only; no screenshots or animation files saved; no code changed.

**Confidence key.** *confirmed* = a first-party source or a named designer/engineer says it ships in the app (and
names the tech or the moment). *likely* = a credible secondary source: vendor case study, designer portfolio, or
search-listing text where I could not open the page. *guess* = unofficial or inferred. "Vendor" = a LottieFiles/Jitter
page, so it is promotional and not independently measured.

**Biggest gap:** I found no first-party DoorDash or Uber Eats engineering/design post that says where they use Lottie.
Most evidence comes from LottieFiles case studies, designer portfolios and a DoorDash job posting. Absence of a source
is not proof that an app does not animate something.

## 1. What they do

| App | Screen or moment | Tech | What it is for | Source | Confidence |
|---|---|---|---|---|---|
| Uber Eats | App launch / initial loading animation: simple shapes with trim paths (a fork in a circle per one summary) | Lottie | Brand loader while the app starts | [Airbnb Lottie community showcase](https://github.com/airbnb/lottie/blob/master/community-showcase.md) (entry dated Aug 2017 per [moonb](https://www.moonb.io/blog/what-is-lottie-animation)) | confirmed (2017; current state not verified) |
| Uber Eats | Courier "compliments" sent during delivery (animated thank-you stickers) | Lottie (Behance tag "lottie") | Delight, thanking the courier | [Behance project](https://www.behance.net/gallery/100550915/Uber-Eats-Courier-compliments) and [Dribbble shot](https://dribbble.com/shots/14281255-Uber-Eats-Compliments), seen as search-listing text only (Behance robots disallows AI bots, so I did not open it) | likely |
| Uber Eats | "Order near you" cityscape: animated background showing what neighbours are ordering | unknown | Ambient discovery visual | [designer portfolio](https://boomeryang.com/Order-near-you) (says she prototyped the motion with engineers; no tech, screen or duration given) | confirmed it exists; tech unknown |
| Uber Eats | Order stage 1, "food preparation": animated cooking icon | unknown | Shows the order is being made, builds trust | [Creattie article](https://creattie.com/blog/how-popular-apps-use-animated-icons) (author's own observation, no source) | likely |
| Uber (rides, same Base design system) | Celebration when a woman rider is matched with a woman driver (flower), EV order celebration, takeover animations for the autonomous-vehicle launch, small icon animations (rocket) | Lottie (After Effects authoring; format JSON vs .lottie not stated) | Event-triggered delight and feature launches | [LottieFiles Uber case study](https://lottiefiles.com/case-studies/uber) (vendor; interview with two Uber motion designers; no sizes, durations, accessibility or metrics given) | confirmed |
| Uber | Shared enterprise Lottie workspace after "rogue confetti" appeared in the wrong places | Lottie | Consistency across the product | same case study | confirmed |
| Uber Base design system | Motion principles "Accessible" and "Purposeful"; non-essential animation such as animated brand illustration is replaced with a static version under reduced motion; 100 ms crossfade replaces a drill transition | n/a (rules) | Accessibility policy | [Base Motion page](https://base.uber.com/6d2425e9f/v/0/p/116184-motion). The page is client-rendered, so I only have a search-engine summary of it, not the text | likely |
| Grubhub | Confetti when a diner reaches an order milestone, in the app and on the web | Lottie | One-shot celebration; Grubhub reports "early signals" of higher reorder rates (correlation, no numbers) | [LottieFiles Grubhub case study](https://lottiefiles.com/case-studies/grubhub) (vendor) | confirmed |
| Grubhub | Onboarding for diners, drivers, merchants: motion to reinforce instructions ("people don't read") | Lottie | Exploration only, not shipped | same case study | confirmed (as an exploration) |
| Grubhub | Post-order status icons (pickup, delivery, rest of the post-order flow) | After Effects, Lottie listed as a tool | Show where the order stands | [freelance designer portfolio](https://khanart.com/animated-icons-grubhub) | likely |
| Grubhub / Seamless | "Super Drivers" tip screen: animated driver in each brand's style, weather variants | unknown | Build empathy so diners tip | [designer portfolio](https://khanart.com/grubhub-super-drivers) (search summary only; page not opened) | likely |
| DoorDash | Lottie/dotLottie named as the "production-ready, code-shippable" format for brand-in-product motion across customer, Dasher and merchant experiences; "today there's no single owner" for that motion | Lottie / dotLottie | Hiring for a motion team (Studio Central) covering DoorDash, Wolt, Deliveroo | [job posting](https://job-boards.greenhouse.io/deliveroo/jobs/8394368) (undated; no screens named) | confirmed that Lottie is in their toolchain; specific screens unknown |
| DoorDash | Cuisine filter icon plays an animation when tapped | unknown | Immediate tap feedback | [Pratt IxD critique, 2023](https://ixd.prattsi.org/2023/09/design-critique-doordash-ios-app/) (student critique; says nothing about loading or tracking) | confirmed observed; tech unknown |
| DoorDash | Order placed (checkmark + summary), live tracking (map + progress indicator), no spring/overshoot | unknown, probably native | Reliability over playfulness | [unofficial design-system write-up](https://oh-my-design.kr/design-systems/doordash) (not DoorDash; reconstructs values) | guess |
| Deliveroo (DoorDash-owned) | Order tracker animation showing a delivery in progress, rebuilt to replace GIFs; animations for new delivery vehicles; partner-hub tutorials | Lottie | Progress; faster loads, light/dark transparency | [Jitter customer story](https://jitter.video/customers/deliveroo/) (vendor; "improved both performance and scalability", no numbers) | confirmed (vendor claim) |
| Deliveroo | Launch-screen animations | After Effects, Bodymovin, Lottie on Android and iOS | Branded app start | [Dribbble shot](https://dribbble.com/shots/9837175-Launch-Screen-Animations) (search-listing text; page returned an empty shell) | likely |
| Wolt (DoorDash-owned) | Animated illustrations for messages and errors across consumer, merchant and courier apps; simple loader to create "the illusion of a faster experience"; cart count that jumps when you add | Lottie used in ProtoPie prototypes; production tech not stated | Communication and perceived speed | [ProtoPie article](https://www.protopie.io/blog/how-wolt-uses-protopie-for-product-motion-design) | confirmed motion exists; Lottie in production unknown |
| Instacart | Educational animations in the shopper app (mark an item found, choose replacement or refund) | Lottie | Teaching shoppers | [Airbnb showcase](https://github.com/airbnb/lottie/blob/master/community-showcase.md) (2017) | confirmed (2017) |
| Instacart | Motion across consumer app and web; Lottie integration led by a motion designer | Lottie | Guide next step, show the app is responding | [LottieFiles case study](https://lottiefiles.com/case-studies/instacart) (names no screens) and [designer portfolio](https://www.vlad.us.com/project/instacart-app) (search summary) | likely |
| Instacart | Cart icon scales 1.0, 1.15, 1.0 over 400 ms on Add to Cart | unknown | Add-to-cart feedback | [third-party DESIGN.md](https://www.webdesignhot.com/design.md/instacart/) (not Instacart) | guess |
| Domino's | Track-order redesign (MVP Jan 2025): animation used to highlight a state transition; LottieFiles listed in the toolset | Lottie (tool listed) | Order tracking | [Muzli/Medium case study](https://medium.muz.li/revamping-the-track-order-experience-at-dominos-8e4e801a6f12) (fetch returned 403, not retried; search-snippet only) | likely |
| Starbucks | No Lottie evidence. One designer's concept suggests Lottie for an order-ready timeline | n/a | n/a | [designer concept](https://www.jasminejones.design/work/starbucks-order-confirmation) | guess (not shipped) |
| Postmates / Seamless | Nothing for Postmates; Seamless shares Grubhub's illustration work | n/a | n/a | search only | none found |

Useful non-food analogues (same kinds of moments we need):

| App | Moment | Tech | Source | Confidence |
|---|---|---|---|---|
| Zomato (food delivery) | Year-in-review stories, micro-interactions, loading spinners, coupon reveals, festive campaigns; live text kept outside the animation; most files under 100 KB (about 70-80 KB); videos and GIFs dropped because they slowed the app | Lottie, dotLottie | [LottieFiles Zomato case study](https://lottiefiles.com/case-studies/zomato) (vendor) | confirmed |
| Google Home | "Looking for devices" and "Connecting" setup screens, intros, loaders, errors (over 40 animations) | Lottie | [Airbnb showcase](https://github.com/airbnb/lottie/blob/master/community-showcase.md), via [moonb](https://www.moonb.io/blog/what-is-lottie-animation) | confirmed (Dec 2017) |
| Robinhood | Animated loader replaced a "dead" support waiting screen; onboarding and transfers | Lottie | [LottieFiles case study](https://lottiefiles.com/case-studies/robinhood), via moonb | confirmed (vendor) |
| OneSignal | Confirmations, empty dashboard pages; files 45-85 KB | Lottie | [LottieFiles case study](https://lottiefiles.com/case-studies/onesignal), via moonb | confirmed (vendor) |

## 2. Patterns

**Where they use it (all sources agree on these five):**
1. Brand moments at app start: loader or launch screen (Uber Eats, Deliveroo).
2. One-shot celebrations tied to a real event: Grubhub milestone, Uber match and EV order, Zomato coupon reveal.
3. Order progress and status icons (Uber Eats prep stage, Grubhub post-order, Deliveroo tracker, Domino's). The map itself is not a Lottie.
4. Teaching and onboarding: Instacart shopper tutorials, Deliveroo partner hub, Grubhub onboarding (exploring).
5. Illustrated message/error/empty states and small tap-feedback icons (Wolt, OneSignal, DoorDash filter icon).

**Where they are not seen, or are restrained.** Evidence here is thin and mostly indirect:
- No source shows Lottie on core restaurant lists, prices or search results. Our earlier notes (`restaurant-apps.md`) saw a plain skeleton shimmer on Resy's list, and DoorDash could not be measured (`doordash-patterns.md`). Treat as "not evidenced", not "proven absent".
- Celebration is rare: Grubhub gates confetti to one milestone; LottieFiles' own confetti page (seen as a search summary) advises using it sparingly, because fired on every minor action it becomes noise.
- Copy stays out of the animation: Zomato fetches text from the backend and layers it over the animation.
- Motion should not cost clarity: Wolt frames motion as communication, navigation and personality, and says motion should make the app easier to understand, not harder (paraphrase of the article). An unofficial DoorDash write-up says its motion is functional with no overshoot (guess).
- Uber Base: static replacement of non-essential animation under reduced motion (likely, summary only). None of the Uber, Grubhub, Instacart or Zomato case studies mentions accessibility, so no first-party evidence that these apps do more than that.

**Durations and looping.** No source gives durations or loop behaviour for DoorDash, Uber Eats or Grubhub. Usable numbers from elsewhere:
- NN/g: most UI animation 100-500 ms; feedback about 100 ms; modals 200-300 ms; 500 ms starts to drag ([article](https://www.nngroup.com/articles/animation-duration/)).
- Telegram's Lottie-based stickers: 3 s, 64 KB caps, looping (via moonb; a sticker rule, not app UI).
- Event celebrations are one-shot (Uber, Grubhub, inferred from "triggered when"); loaders loop until data arrives (inferred).

**File size and performance practice (from sources):**
- Zomato: most files under 100 KB; dotLottie 60-70% smaller than JSON (no baseline stated). OneSignal: 45-85 KB. Telegram: 20-30 KB. Washington Post turned a 2 MB GIF into 385 KB of JSON (so 385 KB is not small).
- Instacart: PNG sequences "can get so long that there's no way those can be under 2MB"; Lottie is one asset for web, iOS and Android. Deliveroo and Zomato dropped GIF/video for Lottie (vendor claims).
- Authoring: After Effects, then Bodymovin or the LottieFiles plugin, handed off as one file; a shared library avoids stray assets (Uber).
- LottieFiles format spec: minimise keyframes, simplify paths, limit layers, effects are expensive, avoid large raster images, a higher frame rate means a bigger file ([spec](https://docs.lottiefiles.com/en/format/lottie-json/specification)). Third-party guides add: avoid masks and mattes, lazy-load with IntersectionObserver, do not run many at once.
- Smashing Magazine's 2026 Lottie build: load animations in pairs, destroy heavy ones after use, lower quality when many run together, one-shot by default and return to idle in `onComplete` ([article](https://www.smashingmagazine.com/2026/08/building-tactile-ux-honoring-intentional-design-lottie/)).
- Canva (via moonb): moving iOS from rLottie to ThorVG gave about 80% faster rendering and 70% lower peak memory.
- Blur is not well supported in Lottie (Uber designers say they "cheat" it); gradients and blending need workarounds (Robinhood).

## 3. SafePlate opportunities

Rule of thumb from the evidence: animate transitions around the data (waiting, empty, confirmation), never the data.
All items: decorative, `aria-hidden`, a text equivalent always visible, static final frame under reduced motion.
Durations are my proposals, anchored to NN/g and the sources above, not measured from any app.

| # | Moment (screen) | Purpose | Loop or one-shot | Duration | Notes |
|---|---|---|---|---|---|
| 1 | "Check where I am" while locating (Nearby) | Shows the app is working while the browser asks for and gets a position | Loop, stops when position or error arrives | cycle 1.5-2 s; stop at the geolocation timeout | Pair with visible "Finding your location" text (aria-live). Calm pin-with-ring, not a radar sweep. A loader that runs alone while the user must wait is treated as essential under WCAG 2.2.2 note 4, but still stop it on timeout |
| 2 | Empty search / no results (Search, filters) | Softens the dead end and points to "clear filters" or "widen area" | One-shot, rests on last frame | 1.2-1.8 s | Wolt/OneSignal analogue. Use over `EmptyState`. Neutral (empty plate or magnifier), no sad face |
| 3 | Follow succeeded (FollowToggle, restaurant detail) | Confirms the action took effect | One-shot | 0.5-0.8 s | Tiny bell or check inside the button; Toast still carries the message. Same animation whatever the restaurant's score |
| 4 | "All caught up" in the alerts inbox (Following) | Reassurance that nothing needs attention | One-shot | 1-1.5 s | Check mark that draws in; settles static. No sparkles or confetti |
| 5 | Offline or request error | Tells the user the app is fine and the connection is not | One-shot, then static | 1.5 s | Cloud/plug metaphor, muted colour, Retry button. No shaking, no red flash |
| 6 | "Help me choose" thinking (Choose) | Perceived speed while results are computed (Wolt's loader point) | Loop while waiting; skip if result arrives under about 400 ms | 1.5-2 s cycle | Plain dots or plates sliding. Avoid sparkle/magic imagery that implies AI certainty |
| 7 | First-run onboarding, 2-3 steps | Explain "what the result mark and score mean" visually (Grubhub: "people don't read") | One-shot per step, user advances | 1.5-2.5 s each | Never auto-advance; skippable; settles static. Optional, lowest priority |
| 8 | Alerts turned on (bell) | Confirms alerts are active | One-shot | 0.6-0.8 s | Only after the user's own action. Do not ring on incoming alerts |
| opt. | Initial app load / splash | Uber Eats / Deliveroo-style brand moment | Loop until ready | under 2 s total, skip when cached | Skip if Lighthouse mobile budget (ADR-012) gets tight. Skeletons stay for all lists and cards |

**Do not animate (avoid):**
- Anything beside or on a Fail result, a closure, an unresolved violation or an alert about one: no confetti, bounce, wiggle, pulse, shake or celebratory colour. A playful fail looks like we are making light of it; a pass with confetti reads as endorsement.
- The result mark, risk score, violation lists, dates and the "data as of" label (their state changes can use the existing quiet transitions, not Lottie).
- Alarm effects on alert badges: no repeating bell ring, flashing red, or countdown; nothing that flashes more than 3 times in a second (WCAG 2.3.1).
- Milestone confetti à la Grubhub (follows, searches, streaks); it fits an order, not a safety record.
- Mascots, faces, brand logos, insects/pests or food that suggests clean or dirty (CLAUDE.md: no logos, brand names or identifiable faces near a food-safety judgment).
- Lists and cards while loading: keep skeletons (we already have them); a Lottie spinner there would be slower to perceive.
- Anything with text baked into the animation (not translatable, not readable by assistive tech).
- Sound, autoplaying loops longer than 5 s next to content without a pause control.

## 4. Licensing and tech

### 4.1 LottieFiles free animations: Lottie Simple License (FL 9.13.21, (c) 2021 Design Barn Inc.)
Source: [lottiefiles.com/page/license](https://lottiefiles.com/page/license) (read in full). Not legal advice.
- **Grant:** anyone may "download, reproduce, modify, publish, distribute, publicly display, and publicly digitally perform" the "public animation files available for download at the LottieFiles site", "including for commercial purposes".
- **Same-terms condition:** any display, publication, performance or distribution "must contain (and be subject to) the same terms and conditions of this license". Modified files are derivative works and "must also be expressly distributed under the same terms". You may not add different terms or apply technical measures that restrict those rights. (Shipping a Lottie JSON to users' browsers is distribution, so keep the licence text with the files.)
- **No library scraping:** no right "to collect or compile Files from LottieFiles to replicate or develop a similar or competing service".
- **Attribution:** not required ("though attribution is strongly encouraged"); if given, it should be "visible to the end user".
- **Warranty:** "AS IS", creators and Design Barn not liable. No termination clause and no effective date other than the "FL 9.13.21" label.
- **Not addressed by the text:** trademarks or logos inside an animation (the grant does not clear them), reselling, AI training. The grant says nothing about which files count as "public"; check the licence shown on each animation's page.
- **Not covered:** Premium/marketplace animations carry a separate licence whose terms I did not read ([commercial-use guide](https://help.lottiefiles.com/commercial-use-guide), [community FAQ](https://www.lottie.community/c/faqs/can-i-use-free-animations-commercially)).
- **Plan rule:** LottieFiles' help page says Starter and Individual plans may not be used for commercial work "you create, edit, or customize using LottieFiles services" (editing a free file in Lottie Creator and exporting is plausibly covered; the page does not say). Downloading and using a free file unedited is a different case, and editing in another tool is outside that rule. This course project is probably non-commercial, but that is Rafay's call.

### 4.2 Web players (checked with `npm view` and by unpacking the tarballs in a scratch folder; nothing installed)
| Package | Version | Licence | Size (measured) | Notes |
|---|---|---|---|---|
| [lottie-web](https://www.npmjs.com/package/lottie-web) | 5.13.0 (May 2025) | MIT | `lottie.min.js` 306 KB / 76 KB gzip; `lottie_light.min.js` 168 / 46; `lottie_light_canvas.min.js` 203 / 54; `lottie_canvas.min.js` 266 / 68 | Reads `.json` only. Full build contains one `eval(` (expressions); `lottie_light.min.js` has none (the other light builds not checked). SVG renderer can add `<title>`/`<desc>`; canvas renderer has no accessibility attributes of its own |
| [@lottiefiles/dotlottie-web](https://www.npmjs.com/package/@lottiefiles/dotlottie-web) | 0.83.2 (Nov 2026, pre-1.0) | MIT | JS 161 KB / 31 KB gzip, plus WASM 1.23 MB / 492 KB gzip | Reads `.lottie` and `.json`; renders to a canvas; has `freeze`/`pause`, `freezeOnOffscreen`, `devicePixelRatio`. WASM is fetched from jsDelivr/unpkg by default. Our CSP has `script-src 'self'` and `connect-src 'self'`, so we would have to self-host it with `setWasmUrl()`, avoid `DotLottieWorker` (it starts from a `blob:` URL) and almost certainly add `'wasm-unsafe-eval'` to `script-src` (my inference about browser CSP behaviour, untested) |
| [@lottiefiles/dotlottie-react](https://www.npmjs.com/package/@lottiefiles/dotlottie-react) | 0.22.3 (Nov 2026) | MIT | wrapper about 3 KB (1.3 KB gzip) over dotlottie-web, which it pins exactly; peer React 17-19 | Props `autoplay`, `loop`, `speed`, `segment`, `renderConfig`; no reduced-motion prop |

Neither player reads `prefers-reduced-motion` (I searched both builds); we would need our own wrapper that checks
`matchMedia`, shows a still frame and stops playback. The embedded Rust/WASM core's own dependencies are not covered by
`npm run licenses`; I did not audit them (the dotLottie site footer says MIT).

Size read-out: for 6-8 tiny animations, lottie-web light + canvas (about 54 KB gzip, lazy-loaded) is roughly a tenth of
dotLottie's first-use download (about 520 KB gzip). That matters against the Lighthouse mobile >= 80 budget. dotLottie
earns its weight only if we want theming (dark-mode colour swap) or state machines. This is a recommendation, not a
decision.

### 4.3 `.lottie` vs `.json`
- `.json` is the plain Lottie JSON text. `.lottie` (dotLottie) is a compressed archive (Deflate) that can bundle several
  animations, images and fonts, plus themes ("motion tokens") and state machines; spec v1.0 and v2.0 exist
  ([dotlottie.io](https://dotlottie.io/), [LottieFiles blog](https://lottiefiles.com/blog/dotlottie/the-evolution-of-lottie-why-dotlottie-is-the-new-baseline)).
- Size: LottieFiles claims "up to 10x" smaller (a ceiling from one anonymous customer, vendor claim); Zomato reports 60-70%.
  If the server already gzips/brotlis JSON, the real saving over the wire is probably smaller (my inference). For
  animations of 5-30 KB the difference is a few KB.
- Players: `lottie-web` needs JSON; `dotlottie-web` takes both. Choosing `.lottie` therefore forces dotLottie's WASM runtime.
- A `.lottie` is a zip, so inspect it before use (embedded images, fonts, external references).

### 4.4 Accessibility needs (for any approved animation)
- `prefers-reduced-motion: reduce`: no autoplay; show the final or a representative still frame; no loops.
  Our rule is already stated in CLAUDE.md and `docs/ACCESSIBILITY.md` (2.3.3 row).
- Decorative only: wrapper `aria-hidden="true"`, no focusable content; the meaning is carried by visible text and
  `aria-live` status. If the SVG renderer is used, do not rely on its `<title>`.
- WCAG 2.2.2 (Level A): moving content that starts automatically, lasts more than 5 s and is shown alongside other
  content needs a pause/stop/hide control. A preloader shown alone while interaction is blocked can be treated as
  essential; a loop beside usable content cannot ([Understanding 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html)).
  Simplest rule for us: one-shot, or loops capped at 5 s, or a visible pause button.
- WCAG 2.3.1 (Level A): nothing flashes more than three times in any one-second period ([Understanding 2.3.1](https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html)).
  Check any downloaded file for strobing or full-screen colour flips.
- CLAUDE.md: DOM animation is limited to transform/opacity; canvas may animate anything if it is `aria-hidden` with a text
  equivalent and a poster fallback. lottie-web's SVG renderer animates path data, so I read the canvas renderer (or
  dotLottie, which is canvas) as the compliant route; confirm that reading before building.
- Stop playback when off-screen or when the tab is hidden (`freezeOnOffscreen` in dotLottie; manual `pause()` for lottie-web).

### 4.5 What needs Rafay's approval
1. **Using Lottie Simple License assets at all.** Not on the approved lists (packages: MIT/ISC/BSD/Apache-2.0/Unlicense;
   photos: Unsplash/Pexels only; fonts: OFL/ITF FFL). It is a custom, non-OSI licence with a same-terms clause. If approved:
   log it in `docs/DECISIONS.md`, keep the licence text beside the files, and track each asset (name, creator, URL, licence
   shown on its page, date) in a credits file like `docs/IMAGE_CREDITS.md`. Attribution is optional but cheap.
2. **Each individual asset**: licence on its LottieFiles page must say Lottie Simple License (not Premium, not a custom
   creator licence); no brand logos, faces, text layers or embedded raster images.
3. **Plan terms** if we edit anything in Lottie Creator (see 4.1).
4. **A CSP change** (`'wasm-unsafe-eval'`) if dotLottie is chosen; it is a security decision for `docs/SECURITY.md` H1.
5. **No approval needed for the packages themselves** (all three are MIT), only the usual entry in
   `docs/THIRD_PARTY_LICENSES.md` and an ADR.
6. **Approval-free alternative:** animations we draw ourselves (inline SVG with transform/opacity via Motion, or our own
   Lottie authored in a tool we control) stay inside the existing rules.

## 5. Access log and gaps
- robots.txt checked: lottiefiles.com (Allow /), base.uber.com (no rules), creattie.com (/blog allowed), boomeryang.com
  (Allow /, crawl-delay 2 honoured), uber.com (not fetched). Behance: robots disallows AI bots, so no Behance page was
  opened. doordash.com not touched (earlier 403 respected). Medium returned 403 once and was not retried. Dribbble shot
  returned an empty shell. Pages loaded one at a time, 2 s or more apart per host. Nothing downloaded except npm tarballs
  of the three players in a scratch folder; no screenshots, no animation files. Domains were added to
  `research/catalog/claims.txt` after the fact.
- Could not verify: DoorDash or Uber Eats first-party statements; durations, loop behaviour or file sizes for any of the three;
  whether Uber Eats still uses the 2017 loader; the Uber Base text (page is client-rendered); the Domino's and Khanart
  "Super Drivers" claims beyond search-listing text; Premium licence terms; whether LottieFiles downloads need a login;
  the dotLottie WASM's embedded dependency licences; and the CSP/WASM and canvas-renderer readings in 4.2 and 4.4.
