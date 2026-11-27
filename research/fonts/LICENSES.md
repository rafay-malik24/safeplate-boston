# R-F license notes (fonts, GSAP, photo libraries)

Agent R-F, 2026-11-26. Texts were read in full on the dates shown; quotes are verbatim. This is a
reading of the terms for a student project, not legal advice. Anything not read directly is
labelled "(via search index)" or "(inferred)".

**Conflict with the project rules (main session must decide and log in DECISIONS.md):** CLAUDE.md
says "SIL OFL fonts only", "No GSAP" and "No stock photos". The ITF FFL (Fontshare), the GSAP
Standard License and the Unsplash/Pexels licenses below are all outside that allowlist, and
`frontend/package.json` already lists `gsap` ^3.15.1 and `@gsap/react` ^2.1.2.

---

## 1. ITF Free Font License (FFL), used by Fontshare closed-source fonts

- Source: https://www.fontshare.com/licenses/itf-ffl ("ITF Free Font License (FFL) Version 2.0 - 17 Aug 2026").
  The page is a JS app, so it was rendered once in Playwright and its text read in full.
- Scope: the Fontshare API returns `license_type: "itf_ffl"` for Switzer and Zodiak. Some Fontshare fonts
  are `sil_ofl` (Archivo, Public Sans, etc.), so check each font.
- Fontshare's summary on the same page: "All Fontshare fonts are 100% free for personal and commercial use."

| Question | Answer | Operative clause (verbatim) |
|---|---|---|
| Commercial use? | **Yes** | §01: "You are hereby granted a non-exclusive, non-assignable, non-transferable and terminable license to access, download, install, store and use the Font Software for personal or commercial purposes, free of charge and for an unlimited period of time, subject to the terms of this License." |
| Web embedding? | **Yes** | §01: "You may use the Font Software in any media, including Print, Websites, Mobile or Desktop Applications, ..." |
| Self-hosting? | **Yes, for our own site** | §01: "You may self-host the Font Software on your own servers or infrastructure for use on your own websites and applications, including through standard webfont technologies such as CSS @font-face. Self-hosting by end users is permitted and recommended for greater control, reliability and performance. Use of the Fontshare API is optional and is not required for web use." |
| Redistribute the files (e.g. commit them to a public repo)? | **No** | §02: "The Font Software may not, beyond the permitted copies and uses defined herein, be distributed, duplicated, loaned, resold, sublicensed, transferred, donated, given away or otherwise made available to any other person or entity, whether for free or for a fee. This includes distributing the Font Software through another font website, font library, marketplace, repository, download service, application or platform, or by email, removable media, publicly accessible servers, file-sharing services, peer-to-peer networks or any other means." |
| Subset / convert (e.g. glyphhanger, ttf to woff2)? | **No** (without written consent) | §02: "You may not modify, edit, adapt, translate, reverse engineer, decompile, disassemble or otherwise alter the Font Software ... This includes modifying or replacing glyphs, subsetting, format conversion, or altering font names, copyright information, ownership information or other metadata." |
| Offer the font inside a tool to other people (relevant to the landing-page composer)? | **No** for third parties; internal use is fine | §02: "You may not host, serve, embed or otherwise make the Font Software available for use by third parties through any website, application, online service, SaaS platform, design tool, template editor or similar service. This includes making the Font Software available as a selectable font for third-party users to create, edit, customize or generate their own content, even where such users cannot download or extract the Font Software itself." and "nothing in this Section 02 restricts the self-hosting, embedding or other use of the Font Software by the Licensee for the Licensee's own websites, applications or other permitted uses under Section 01." |
| Sharing inside the team | Allowed for organizations | §01: "Where the Licensee is an organization, the Font Software may be installed, stored, copied and shared internally among its employees ... Such internal sharing does not constitute redistribution under this License." (Whether a two-student course team counts as an "organization" with "employees" is unclear. Treat it as not covered.) |
| API reliability | At our own risk | §06: "IF THE LICENSEE CHOOSES TO ACCESS OR SERVE THE FONT SOFTWARE THROUGH THE FONTSHARE API, THE LICENSEE DOES SO AT ITS OWN RISK." and ITF "MAY ... MODIFY, RESTRICT, SUSPEND OR DISCONTINUE ACCESS TO THE FONTSHARE API" without notice. |
| Credit | Optional | §01: "You may, but are not required to, identify or credit Indian Type Foundry or Fontshare in works created using the Font Software." |
| Law | India | §09: governed by the laws of the Republic of India; courts in Ahmedabad, Gujarat. |

**Verdict:** we can use Fontshare FFL fonts on the SafePlate site, but **we must not commit the font files to a
public repo** (that is distribution through a "repository" / "publicly accessible servers") and we must
not subset or convert them. Following the brief, nothing from Fontshare was downloaded. The plan is to
load them from the Fontshare CSS API (`api.fontshare.com` for CSS, `cdn.fontshare.com` for the woff2
files), keep a full fallback stack in case the API stops working, and keep the composer internal.

## 2. GSAP Standard "No Charge" License

- Source: https://gsap.com/standard-license, which redirects to https://gsap.com/community/standard-license/
  (rendered and read in full, 2026-11-26). "Effective date: April 30, 2025 / Last modified date: May 30, 2025 / Copyright (©) 2025, Webflow".
- Installed `gsap` 3.15.1 `package.json` license field: "Standard 'no charge' license: https://gsap.com/standard-license."
  The README says "Copyright (c) 2008-2026, GreenSock. All rights reserved."

Operative text (verbatim):
- **Permitted Uses:** "the implementation and/or use of GSAP Products on any website, web application, or digital interface by any person or entity (which may include, for clarity, those of companies that compete with Webflow in other areas of business)."
- **Prohibited Uses:** "any implementation and/or use of GSAP Products in tools that allow users to build visual animations without code that encourages, induces, or materially assists in creating a solution that competes with Webflow's visual animation building capabilities."
- **Competitive Products:** "any software, tool, or service that enables users to create, edit, or manage animations through a visual interface or builder similar to Webflow."
- **Grant:** "Webflow grants you a non-exclusive, worldwide license to use, reproduce, display, and implement GSAP Products solely for Permitted Uses."
- **Restrictions:** "You may not: Use any GSAP Products for any Prohibited Uses without prior written consent; Reverse engineer any GSAP Products for the purpose of creating Competitive Products; Remove or alter any proprietary notices or branding from GSAP Products."
- **Termination:** "Webflow may terminate this GSAP License and revoke your access in its discretion if you fail to comply with any of these terms and conditions."
- **Amendments:** Webflow may change the license by posting new terms. If we reject a revision, we may keep using "previous versions of GSAP Products under the applicable terms licensed to you prior to the effective date of the revised GSAP License".
- **FAQ, commercial use:** "Can I really use GSAP in commercial projects without paying anything? Yes, really! Commercial usage is covered under the standard license. All of GSAP including the plugins that were formerly "members-only" like SplitText and MorphSVG can be used in commercial projects at no charge."
- **FAQ, visual tools:** "What if a WordPress plugin or theme or other niche tool allows users to create GSAP-driven effects through a visual interface? Is that prohibited? We want to encourage developers to build on top of GSAP, including visual tools that don't directly compete with Webflow's rich animation-building capabilities. If you are not sure if your product might be considered a "Prohibited Use", feel free to contact us so we can talk through it!"

**Verdict on the internal "landing-page composer":** allowed with low risk, as scoped. A dev-only tool that
lets our team pick among pre-coded components is use "on any ... web application, or digital interface"
(Permitted Use). It doesn't let users "build visual animations without code" for a solution that
"competes with Webflow's visual animation building capabilities", so it isn't a Prohibited Use. That
holds only under these guardrails:
1. Keep it dev-only: excluded from the production build, never deployed publicly, never released as a product or template.
2. It selects prebuilt components and fixed presets. No visual timeline, keyframe, easing or ScrollTrigger editor that writes new GSAP animations.
3. No "export a page builder" or reuse by third parties.
4. If any of those change, ask Webflow first (the FAQ invites contact). Without that consent, the
   Prohibited-Use clause and "Competitive Products" ("create, edit, or manage animations through a visual
   interface or builder similar to Webflow") start to apply.

Also note that CLAUDE.md says "No GSAP" and only allows MIT/ISC/BSD/Apache packages. The GSAP license is
proprietary no-charge, so using it needs a logged decision.

## 3. Unsplash License (summary)

- unsplash.com is claimed by R-P in `research/catalog/claims.txt`, so R-F read the Internet Archive copy
  instead of the live site: https://web.archive.org/web/20261118014421/https://unsplash.com/license (snapshot 2026-11-18).
- Longform (verbatim): "Unsplash grants you an irrevocable, nonexclusive, worldwide copyright license to download, copy, modify, distribute, perform, and use images from Unsplash for free, including for commercial purposes, without permission from or attributing the photographer or Unsplash. This license does not include the right to compile images from Unsplash to replicate a similar or competing service."
- Not permitted: "Images cannot be sold without significant modification." and "Compiling images from Unsplash to replicate a similar or competing service."
- Attribution is not required, but Unsplash says it is appreciated.
- The license does not cover people's likeness, trademarks or property releases. (inferred; this page doesn't say either way.)

## 4. Pexels License (summary)

- pexels.com is claimed by R-P. Archive copy: https://web.archive.org/web/20261126182053/https://www.pexels.com/license/ (snapshot 2026-11-26).
- Allowed: "All photos and videos on Pexels are free to use." "Attribution is not required." "You can modify the photos and videos from Pexels."
- Not allowed (verbatim): "Identifiable people may not appear in a bad light or in a way that is offensive." / "Don't sell unaltered copies of a photo or video, e.g. as a poster, print or on a physical product without modifying it first." / "Don't imply endorsement of your product by people or brands on the imagery." / "Don't redistribute or sell the photos and videos on other stock photo or wallpaper platforms." / "Don't use the photos or videos as part of your trade-mark, design-mark, trade-name, business name or service mark."
- **SafePlate risk:** a restaurant photo next to an inspection grade could imply endorsement, or show identifiable people or businesses "in a bad light". Never put stock photos of real-looking restaurants or people next to grades. CLAUDE.md currently says "No stock photos".

## 5. Font licenses checked per source (summary; details in REPORT.md)

| Source | What was read | Result |
|---|---|---|
| SIL OFL 1.1 (Google Fonts families) | `OFL.txt` + `METADATA.pb` from https://github.com/google/fonts/tree/main/ofl/<family> for every OFL pick | All OFL 1.1. Reserved Font Names found only in Intel One Mono ("Intel"), Mona Sans ("Mona") and Source Sans 3 ("Source"). These were avoided because Fontsource serves subset (modified) files. |
| Collletttivo | https://www.collletttivo.it/typefaces: "Collletttivo typefaces are released under SIL Open Font License (OFL)." Sprat page: "Licensed under SIL Open Font License". Repo https://github.com/collletttivo/sprat `LICENSE.txt`: "Copyright © 2023, Collletttivo ... This Font Software is licensed under the SIL Open Font License, Version 1.1." (no RFN) | OK |
| Commit Mono | https://github.com/eigilnikolajsen/commit-mono README: "Font files ... Licensed under the SIL Open Font License"; "Website code ... Licensed under the MIT License". `LICENSE-FONT` = OFL 1.1, no RFN. (GitHub's API detects "MIT" because of the website-code LICENSE.) | OK |
| Public Sans | https://github.com/uswds/public-sans `LICENSE.md`: a modified Libre Franklin (OFL). "GSA waives copyright and related rights in its font software modifications worldwide through the CC0 1.0 Universal public domain dedication." | OK (OFL + CC0) |
| Science Gothic | https://github.com/googlefonts/science-gothic `OFL.txt`: "licensed under the SIL Open Font License, Version 1.1, with no Reserved Font Name." Non-font sources are Apache-2.0. | OK |
| Velvetyne | velvetyne.fr redirected every request to `/greve/` (a strike notice) on 2026-11-26. Repos are at https://gitlab.com/velvetyne (34 projects). `Happy-Times-at-the-IKOB/LICENSE.txt`: "This Font Software is licensed under the SIL Open Font License, Version 1.1." | OK where checked; nothing picked |
| UNCUT.wtf | The site lists a license per font ("License For Dummies"). Uncut Sans page: "SIL Open Font License 1.1 ... allows Commercial use, Modifying, Redistribution". | Check each font; nothing picked from Uncut-only sources |
| Use & Modify | usemodify.com: "Open source licenses make them free to use and modify." It links out per font. | Check each font; nothing picked |
| The League of Moveable Type | theleagueofmoveabletype.com: "The whole catalogue of carefully-picked fonts are free to use however and wherever you need, to build on and learn from." League Mono repo has `OFL.md`. | OK; nothing picked |
| Pangram Pangram (PP Pangaia, PP Neue Montreal, Migra, Monument Extended) | pangrampangram.com served a "Verifying your connection" bot wall (not bypassed). FAQ via search index: "all of our fonts are free to try for personal use as long as it is not used in a commercial project". | **Skip** (personal/trial only) |
| Fontshare ITF FFL | See section 1 | OK to use; no redistribution or subsetting; API hosting |
