# Animation credits

Four free LottieFiles animations, on trial (branch `lottie-trial`). Each file's LottieFiles page shows
"Free to use under the Lottie Simple License" (checked 2026-12-04; none is Premium or under a creator licence).
The licence text sits beside the files in `frontend/public/lottie/LICENSE.txt`, as its same-terms clause asks.
Attribution is optional under that licence; we credit every creator anyway.

| File (`frontend/public/lottie/`) | Animation | Creator | Page | Licence on the page | Date | Changes |
|---|---|---|---|---|---|---|
| `locating.json` | Map pin | Aravinth | https://lottiefiles.com/free-animation/map-pin-RhCNpg88BI | Lottie Simple License | 2026-12-04 | recoloured; pulse ring scaled to 60 %; canvas cropped to the pin |
| `no-results.json` | no search result | Tom | https://lottiefiles.com/free-animation/no-search-result-XLAWAmjwtw | Lottie Simple License | 2026-12-04 | recoloured (gradients made flat); background disc removed (CSS draws it) |
| `all-caught-up.json` | Success Mark | Yusuf Adekunbi | https://lottiefiles.com/free-animation/success-mark-NdqNGSoMhv | Lottie Simple License | 2026-12-04 | recoloured; still tail trimmed |
| `offline.json` | Cloud Icon Animation | Shubham Bhamare | https://lottiefiles.com/76002-cloud-icon-animation | Lottie Simple License | 2026-12-04 | recoloured; still tail trimmed |

Date = the day the page was read and the JSON downloaded (the pages give no publish date). Every file was
downloaded as the public Lottie JSON the page links (assets-v2.lottiefiles.com), with no sign-in.

## How they are made
`node scripts/lottie-recolor.mjs` rebuilds all four from the untouched originals in `scripts/lottie-src/` (same
licence). Colours are A1 Stainless roles from `frontend/src/design/palettes.ts`: accent `#FF5F1F`, accent shade
`#9A401C`, mid neutral `#757776` (control border) and paper `#F5F6F4`, chosen to read on both the light and dark
grounds. The script refuses text layers, images, fonts and expressions, and fails on any colour it has no mapping
for. Output is minified JSON (1.3 to 10 KB each).

## Where they appear
Played by `frontend/src/ui/Lottie.tsx` (lottie-web 5.13.0, MIT, light SVG build, loaded on first use). Always
decorative (`aria-hidden`), next to visible text; a still frame under reduced motion (OS or the in-app switch).

| File | Where | Plays |
|---|---|---|
| `locating.json` | Not wired yet: the location chip and picker are being rebuilt, and Nearby has no "finding your location" state of its own. Meant for that state: `<Lottie src={LOTTIE.locating} size={36} loop />` | loop, stops when the position or an error arrives, 10 s at most |
| `no-results.json` | Search, when a query or filters return nothing | once (2 s), rests on the last frame |
| `all-caught-up.json` | Following → Alerts header, "All caught up" when every alert is read | once (1.3 s), rests |
| `offline.json` | Full-page ErrorState (not the compact inline one) | once (1.1 s), rests |

Candidates looked at and not used: location: Andrew Mckay "Location pin icon" (squash bounce), Sumeet Kalindi
"Filled ripples" (no pin), Abhishek dewangan "Map Location Pin" (skeuomorphic red pushpin); no results: LottieFiles
"Search" (scale pop), Manda Batkhishig "Search empty" (very small in frame), Fernando Ron Pedrique "Search" (5 s,
red X), several with sad faces; check: Looply "checkmark" (white background solid), BGU Marketing "Simple Check
Mark"; offline: Guilherme Cruz "No Internet Connection" (arcs droop with a small rebound), Dual Art "Disconnect"
(sparks, ends reconnected), Eric Kosasih "Disconnected" (red plug, zaps).
