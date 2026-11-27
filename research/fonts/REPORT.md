# Phase 1B font research (agent R-F, 2026-11-27)

**Method.** Award-winner fonts read from `research/raw/*.json` (PP Pangaia + Switzer on Grail; Switzer +
protoMono on Lidar; DieGrotesk + ABC Diatype on Butter; Diatype + Migra on Milledollars; psTimes + Basel
Grotesk on Odyssee; Google Sans + Roslindale Display + Monument Extended on Realevate; GT Standard on twks;
Aeonik on LPAS; FK Screamer on La boîte; NB Architekt on Huxley; Sequel + Mixta on Bulletproof; PP Neue
Montreal + IBM Plex Mono on Emotion; Geist Mono on ZIRKA). Availability from api.fontsource.org, npm, and
jsDelivr file sizes. Licenses: the actual file for every pick (google/fonts OFL.txt + METADATA.pb, upstream
repos, Fontshare license page and API `license_type`). Features inspected with fontTools; tabular figures
measured in Chromium on the shipped files. Fonts In Use pages visited 12 s apart (10 s crawl delay).

## Candidates
- **Picked:** Newsreader, Radio Canada, Big Shoulders, Public Sans, Science Gothic, Schibsted Grotesk,
  Zodiak, Switzer, Sprat, Host Grotesk, Commissioner, Literata, Atkinson Hyperlegible Mono, Martian Mono,
  Fragment Mono, Commit Mono.
- **Alternates:** Kalnia (glam), Gloock (single weight), Anybody (wdth 50–150), Google Sans Flex (reads
  as Google), Mona/Hubot Sans (read as GitHub; RFN), Hanken Grotesk (tabular by default).
- **Rejected:** Satoshi, General Sans, Clash, Cabinet (SaaS defaults); Erode, Gambetta, Boska, Sentient,
  Recia (Zodiak closer); Imbue, Bodoni Moda, Playfair 2, Noto Serif Display (fashion tone); Inclusive Sans
  (no tabular figures, measured); Intel One Mono, Source Sans 3 (Reserved Font Names, grey zone with
  subset files); JetBrains Mono, Google Sans Code (defaults); Redaction (degraded cuts hurt legibility);
  Velvetyne faces (too experimental; velvetyne.fr redirects to a strike notice, read via GitLab); other
  Collletttivo faces (Mazius, Ortica, Ronzino, Necto Mono: OFL, Sprat fit best); Uncut / Use & Modify /
  League entries (licenses vary per font; none beat the picks); Pangram Pangram (personal/trial only).

## Pairings
| # | Name | Display | Body | Mono | License | Hosting |
|---|---|---|---|---|---|---|
| 1 | Public Record | Newsreader (opsz 6–72, wght 200–800) | Radio Canada (wdth 75–100, wght 300–700) | Commit Mono | OFL | Fontsource |
| 2 | City Signal | Big Shoulders (opsz 10–72, wght 100–900) | Public Sans | Atkinson Hyperlegible Mono | OFL (Public Sans also CC0) | Fontsource |
| 3 | Kinetic Gothic | Science Gothic (wdth 50–200, wght 100–900, slnt, CTRS 0–85) | Schibsted Grotesk | Martian Mono (wdth 75–112.5) | OFL | Fontsource |
| 4 | Swiss Grail | Zodiak (wght 100–900, italic) | Switzer (wght 100–900; tabular by default) | Fragment Mono | ITF FFL 2.0 + OFL | Fontshare CSS API (not committed) + Fontsource |
| 5 | Sharp Plate | Sprat (wght 10–200, wdth 100–200) | Host Grotesk | Commit Mono | OFL | Sprat self-hosted, rest Fontsource |
| 6 | Long Read | Commissioner (wght, slnt, FLAR 0–100, VOLM 0–100) | Literata (opsz 7–72) | Atkinson Hyperlegible Mono | OFL | Fontsource |

Seen in use: Newsreader (10 uses, fontsinuse.com/typefaces/152858), Radio-Canada (1), Big Shoulders (2),
Public Sans, Schibsted Grotesk, Martian Mono (NYBG by Wolff Olins), Switzer (9 uses; Typewolf SOTD
2025-09-28), Zodiak (2), Sprat (7 incl. a Staff Pick), Commissioner, Literata. Science Gothic: added to
Google Fonts 2025-08, no uses yet.

Stand-ins (judgment from side-by-side specimens; Typewolf's alternatives list is paywalled):
1 → psTimes + Basel, Pangaia + Switzer structure, Mixta · 2 → FK Screamer, Trade Gothic · 3 → Monument
Extended, NB Architekt, GT Standard widths, Diatype/DieGrotesk, protoMono · 4 → Grail's and Lidar's exact
Switzer, Pangaia · 5 → Migra, Pangaia, Ivy Mode, Roslindale Display · 6 → Aeonik with a book-serif body.

## Builder notes
- Apply `tabular-nums` only to numeric cells and counters (on a whole Schibsted paragraph it widened
  punctuation). No tabular figures: Big Shoulders, Zodiak, Sprat, Commissioner (as shipped), so set data
  in the body face or mono.
- Sprat axes are non-standard: weight 10–200 (Thin 10, Light 40, Regular 100, Medium 120, Bold 175,
  Black 200), width 100–200 (Condensed 100, Normal 122, Extended 200). Set both explicitly; CSS 400/700
  clamp to Black. File: SpratVF.woff2 at Collletttivo commit bdf9c502…, 75,780 B,
  sha256 a2a92a7a806656ae3bdb7c74a70e2b59b935f8f73d3194682e7eb2032e1d36fb.
- Clamp Science Gothic width to 110–130 below 768 px for long headlines.
- Host Grotesk's I and l look alike: never use it for IDs.
- None of the picks has a Reserved Font Name. Budget ≈ 100–230 KB of fonts per pairing.
- Fontshare API: one family per `<link>` (combining two families returned only the first).

## License verdicts (quotes in LICENSES.md)
- ITF FFL 2.0: self-hosting for our own site is allowed, but files may not be made available "through
  another font website, font library, marketplace, repository, download service … publicly accessible
  servers"; no subsetting or conversion. → load from Fontshare.
- GSAP Standard License: allowed on "any website, web application, or digital interface"; prohibited "in
  tools that allow users to build visual animations without code" that compete with Webflow. → composer
  builder UI dev-only; no timeline/keyframe/easing editor.

## Licenses table rows (docs/THIRD_PARTY_LICENSES.md)
Newsreader · Production Type · OFL-1.1 · github.com/productiontype/Newsreader · @fontsource-variable/newsreader
Radio Canada · Charles Daoud, Coppers and Brasses (CBC/Radio-Canada) · OFL-1.1 · github.com/cbcrc/radiocanadafonts · @fontsource-variable/radio-canada
Commit Mono · Eigil Nikolajsen · OFL-1.1 · github.com/eigilnikolajsen/commit-mono · @fontsource/commit-mono
Big Shoulders · Patric King (XO Type) · OFL-1.1 · github.com/xotypeco/big_shoulders · @fontsource-variable/big-shoulders
Public Sans · USWDS/GSA · OFL-1.1 + CC0 · github.com/uswds/public-sans · @fontsource-variable/public-sans
Atkinson Hyperlegible Mono · Braille Institute, Applied Design Works · OFL-1.1 · github.com/googlefonts/atkinson-hyperlegible-next-mono · @fontsource-variable/atkinson-hyperlegible-mono
Science Gothic · Phinney, Kateliev, Buerkle · OFL-1.1 · github.com/googlefonts/science-gothic · @fontsource-variable/science-gothic
Schibsted Grotesk · Bakken & Bæck, Henrik Kongsvoll · OFL-1.1 · github.com/schibsted/schibsted-grotesk · @fontsource-variable/schibsted-grotesk
Martian Mono · Roman Shamin, Evil Martians · OFL-1.1 · github.com/evilmartians/mono · @fontsource-variable/martian-mono
Fragment Mono · Wei Huang, URW · OFL-1.1 · github.com/weiweihuanghuang/fragment-mono · @fontsource/fragment-mono
Sprat · Ethan Nakache / Collletttivo · OFL-1.1 · github.com/collletttivo/sprat @bdf9c50 · self-hosted frontend/public/fonts/sprat/
Host Grotesk · Element Type · OFL-1.1 · github.com/Element-Type/HostGrotesk · @fontsource-variable/host-grotesk
Commissioner · Kostas Bartsokas · OFL-1.1 · github.com/kosbarts/Commissioner · @fontsource-variable/commissioner
Literata · TypeTogether · OFL-1.1 · github.com/googlefonts/literata · @fontsource-variable/literata
Switzer · Jérémie Hornus / ITF · ITF FFL 2.0 · fontshare.com/fonts/switzer · Fontshare API, not in repo
Zodiak · Hornus, Baehr, Morizot, Nowak, Guillard / ITF · ITF FFL 2.0 · fontshare.com/fonts/zodiak · Fontshare API, not in repo
