# Phase 1D: app UI options (functional screens)

Rafay, 2026-12-01 (verbatim):
> ok given that you are pretty much done with the effects I have decided that we will create the landing and main page later and right now I want to create the UI for the actual functionality for the app which you have context for. Can you give me another HTML tab where I can look at a couple different options for UI. for the actual functionality like home page and stuff. I decided that the main theme color scheme should be close to door dash and the app should look similar to doordash in UI. Make both mobile and desktop version with different color palettes but for now preferred is Light A1 - Stainless.

## Calls made (log in DECISIONS.md)
- Page: `design-lab/app-ui.html`, a second tab next to the effects lab; opens from file:// like the lab.
- Look: DoorDash-like UI **patterns** (layout, navigation, cards, carousels, chips, store page structure,
  bottom tab bar, desktop left rail) as inspiration only. Our own name, copy, icons and photos; never
  DoorDash's logo, wordmark, brand name, assets or text. Default palette A1 Stainless light (hot-orange
  #FF5F1F on steel-white #E8EAE6, graphite ink); switcher for all 10 palettes × light/dark, type and icons.
- Screens: Home · Nearby (map) · Search + filters · Restaurant detail · Following + alerts · Insights ·
  Account / Sign in. Each at mobile (390) and desktop (1440).
- Options: 3 UI directions where structure matters most (Home and Restaurant detail): A "Feed"
  (DoorDash-style home with carousels and store cards), B "Map + list", C "Compact list" (filter-first,
  dense). The other screens get one design each in the shared visual language; more options once Rafay
  picks a direction.
- Content rules unchanged: SafePlate data honesty (status = icon + label sticker with inspection date;
  risk score = SafePlate's estimate, 0–100, lower is better; "Data: City of Boston, Analyze Boston";
  mock counts as of Nov 1, 2026; fictional names from the canonical roster); calm, never alarmist;
  WCAG 2.2 AA; location used per request only.
- Effects lab: effects are done (accent-ground pass on 09/11–15/23/25/29/32 finishes); lab App screens
  S1–S3 stay as reference; S4–S6 superseded by this page. critique-4 (26–32) recorded, fixes deferred.

## Rafay, 2026-12-01 (second request, verbatim)
> ok so you know how you click from one page to another. I dont like how it shifts instantly like you know insta has like a slide feature and stuff on the phone and like when u tap out of something the way instagram zooms out to make shifting around tabs and stuff fell more natural. instagram also has skeletons with gradient animations and also when you load to another page on desktop a little loading bar line shows up somewhat showin you that the button you pressed or the action you took is actually doing something. Can you implement something like that to the UI too? for mobile like the skeletons plus slide stuff and the little loader thing on the side bar we should also have that button that lets you put it away smoothly you know like a smooth slide to the left. also is there like an svg pack we can use with the icons similar to doordash?

Calls: navigation motion lives in the shell (every screen gets it): mobile push/pop slide (iOS-style),
card → detail zoom-in from the card and zoom-out back to it on close, soft cross-fade on tab switches;
shimmer skeletons during simulated loads; desktop top progress bar on every navigation/action; desktop
left rail collapses with a smooth slide left (toggle, remembered). Reduced motion = instant + static
skeletons. Icons: DoorDash's are proprietary; closest open sets = Phosphor (MIT, regular + fill; new
default, filled when active), Material Symbols Rounded (Apache-2.0), Fluent UI System Icons (MIT,
regular/filled pairs; added as an option after its license file is checked).

## Rafay, 2026-12-02 (third request, verbatim)
> can you differentiate it from doodash a little. Can you find other restaurant type apps and also like give me some UI options that they have or something similar to them? I will choose and then we will build the backend

Calls: research ~8 restaurant apps beyond DoorDash (public sites + App Store screenshots; patterns only, no
branding/assets/copy, no evasion); build 3 new, clearly different directions as Home + Restaurant options
D/E/F (mobile + desktop) in app-ui.html next to A/B/C; Rafay picks; then backend (Phase 3: database + ETL).
