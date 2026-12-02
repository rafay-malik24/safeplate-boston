# Restaurant app references for SafePlate (Phase 1D) - R-UI2, 2026-12-02

Goal: differentiate the app UI from DoorDash. Patterns only; no branding, copy, photos or code reused (BRIEF-1B).
Tags: **[M]** measured by me (Playwright computed style / element box, 1440x900 or 390x844), **[O]** observed in a
screenshot I viewed (App Store marketing screenshots are curated and may be staged; sizes are eyeballed, not sampled),
**[S]** secondary source (search summary), **[I]** inferred, **[P]** SafePlate proposal. Screens are local only:
`research/app-ui/shots/apps/` (gitignored).

## 1. Access log (sequential, >= 3 s apart; claims.txt updated)
| App | Website | App Store listing (apps.apple.com robots: `/us/app/` allowed) |
|---|---|---|
| Resy | robots.txt returns the SPA shell (no rules). Studied home, `/cities/bos` (list + map) and one venue page, desktop + mobile. No bot wall. Home was reloaded 6x (not 2) while I found how to close a privacy-notice modal; 10 loads total | viewed (7 screenshots) |
| Google Maps | `/maps/search/` and `/maps/@` are Allow in robots; `/maps/place/` is not, so no place page was opened. One search load at 1440 + 390 | viewed (8) |
| Beli | Squarespace robots (generic rules). Marketing home only (it has no public listings), 1440 + 390 | viewed (6) |
| OpenTable | robots.txt unreachable (curl and Chromium both die with a network/HTTP2 error). Treated as blocked, no retry | viewed (9) |
| Michelin Guide | robots.txt answers 202 with an empty body; guide.michelin.com home returned HTTP 202 with an "ERROR: The request could not be satisfied" page at both sizes. Blocked, no retry | viewed (9) |
| Uber Eats (contrast) | Cloudflare "Just a moment" 403 at both sizes. Blocked, no retry | viewed (7) |
| Yelp | robots catch-all group (`User-Agent: *`) = `Disallow: /`. Skipped | viewed (10) |
| The Infatuation | robots disallows ClaudeBot / anthropic-ai (same rule used earlier for designedbywomen.org). Skipped | viewed (6) |
| HappyCow | robots.txt URL serves an Incapsula challenge page. Skipped | viewed (8) |
App Store: one page load per app (9 pages, 4.5 s apart), no sub-pages; I screenshotted the screenshot shelf, saved nothing but local PNGs.
Not studied: Eater, Tock, Grubhub (not needed once the above were covered).

## 2. Resy (web [M] + app [O])
| Aspect | Finding |
|---|---|
| Nav | Web: 70 px sticky white header [M]: red wordmark block, city select, about 350 px search [O], party/date/time controls, "Log in" outline button (4 px radius, 34 px tall). Mobile: 51 px header (logo, city, search icon, burger) + fixed 50 px bottom bar with party / date / time [M]. App [O]: dark UI, icon tab bar |
| Home | Web home = huge red 48/56 weight-700 headline (letter-spacing -1.5 px) + city list; promo "Spotlight" band; carousel row that is still a **skeleton**: 5 portrait cards 258x357, gap 20, grey blocks with a moving shimmer, a title bar and two pill blocks underneath [M/O]. App [O]: "The Hit List" editorial card, "Recommended for You" list |
| List page | `/cities/bos`: split view, left list 720 px, right sticky map 720x830 [M]. H1 28/34 "Restaurants near Boston" + "400+ venues" muted; row of 8 circular icon shortcuts (Events, Book Tonight, Top Rated, New, Cozy...) [O]; pill filters 42 px tall, radius 113, 16/700 [M] |
| Row | 212 px tall [M]: 180 px square image left [O], name 18/24 bold, "★ 4.6 (274) reviews . Thai . $$" in one line, pin + neighbourhood, 2-line editorial blurb, then **time-slot buttons** (40 px tall, radius 4, fill #336DDE, white 16/700, with a 12 px room label), heart to save [M/O]. Mobile: same row at 390 (3 slots + a more button), floating "Map" pill above the bottom bar |
| Detail | Desktop [M]: left column 799 px (H1 44/50, rating line, neighbourhood, tag icons, "Why We Like It" blurb, guest/date/time pickers, slot grid 4-wide, Notify outline button), right column square photo carousel 476x476 + map + address. Mobile [M/O]: 390x390 square hero with dots, name 28/34, Share / Save outline pills (32 px, radius 15), then stacked sections with 14/20 bold headings (Why We Like It, slots, Need to Know, About, address card with Get Directions / phone / website rows) |
| Type / colour | Display "Beatrice" 700, body "GT America" (both commercial) [M]; ink #2A2A2A on white; coral-red #FF462D for headline [M], deeper red #EB1700 for small controls [M]; blue #336DDE reserved for booking actions [M]. Ground is plain white; the app marketing ground is orange-red [O] |
| Signature | Minimal text list with a row of tappable time chips per restaurant; "Notify me" alert; user lists via an "Add to List" sheet with thumbnail rows [O]; editorial "Why We Like It" paragraph above the booking module |

## 3. Google Maps (web [M], app [O])
| Aspect | Finding |
|---|---|
| Nav | Web: left rail about 80 px (Saved, Recents, Get app; 64 px buttons, 12/500 labels) + 408 px floating results panel over a full-bleed map [M/O]; filter chips float on the map. App [O]: search pill with chips (Ask Maps, Home, Restaurants), results and place pages in a bottom sheet with a drag handle |
| Home | None: the map is home. Saved lists ("NYC Restaurants", shared, collaborators) are a sheet [O] |
| Row | Panel row about 210 px tall [M]: name, "4.5 ★★★★½", "type . accessibility icon . address", one-line blurb, status line "Closed . Opens 5 PM" (Closed in red), thumbnail 84 px high at right with rounded corners [M/O], light-teal pill buttons (Reserve a table, Order online) [O] |
| List vs map | Map 100% of the page; list is an overlay panel; checkbox "Update results when map moves" [O] |
| Detail [O] | Sheet: name about 20, rating row + a visit-duration tag, "Coffee shop . $10-20", green "Open . Closes 11 PM", chip row (Directions filled, Start, Ask), photo mosaic (1 large + 2 stacked), **sticky text tabs Overview / Menu / Reviews / Photos / Updates**, AI "Know before you go" bullets |
| Filters | Chips Price, Rating, Cuisine, Hours, All filters (48 px high targets) [M]; Sort By sheet [O] |
| Type / colour | Roboto body, "Google Sans" headings 20/24 weight 400, ink #1F1F1F [M]; action teal rgb(0,123,139) = #007B8B [M]; map ground #F2EFE9 [M]; panel white |
| Signature | Map-first place sheet with snap heights; open/closed line in colour + time; 4-up action chips |

## 4. Michelin Guide (App Store only; site blocked)
| Aspect | Finding |
|---|---|
| Nav | **Floating pill tab bar** with 4 icons (restaurants, hotels, profile, favourites), active icon in a filled pill [O]; city dropdown top-right; list/map icon toggle in the top bar |
| Home | Two-weight heading "Restaurants / Home" (bold + light grey), "Near You ->" 3:1 map card with red pins, "Your lists ->" 2-column collage tiles (4-photo mosaics: Favorites, Visited, NYC), then "MICHELIN Stars ->" photo cards [O] |
| Row | Rows on warm-grey cards: name, "New York, USA / $$$$ . French", 76 px photo right, small **distinction mark** top-left of the name, an action row (reservation provider link + notes / visited / save / favourite icons) [O] |
| List vs map | Header icon swaps list and full map; map pins are red with a fork glyph [O] |
| Detail [O] | Full-bleed photo hero with round back / map / share buttons, distinction mark, name, location, cuisine, 4 outlined action tiles (Favorite, Save, Visited, Notes), "2240 people love this place" with 3 avatars, description, sticky "Reserve" button |
| Filters | Chip row: All, New, Distinctions, Good For [O] |
| Type / colour | Neutral sans; red wordmark and pins; warm off-white ground [O] (not sampled) |
| Signature | Guide **distinctions** (stars, Bib Gourmand, Green Star, Selected) as small marks; Michelin says stars rate cooking only, Bib = value, Green Star = sustainability [S] |

## 5. Beli (App Store [O] + marketing home [M/O])
| Aspect | Finding |
|---|---|
| Nav | Top segmented tabs under a "Restaurants v" title: Been . Want to Try . Recs . Guides . More; List / Map segmented toggle; profile page with counts [O] |
| Home | "Discover": city selector, tabs Featured Lists / My Challenges, grey search field, list rows with a 52 px square photo, title, subtitle and "You've been to 2 of 10" progress [O] |
| Row | Name bold, "$$$$ . Caribbean", neighbourhood, **circular score badge at the right** (9.1 with a ring), time chips from a booking partner, add + bookmark icons [O] |
| List vs map | Map with **numeric score pins** coloured green / yellow / red by score and a floating "View Map" pill [O]. Scores come from the user's own pairwise comparisons, 0-10, not stars [S] |
| Detail / social | Feed card "X ranked Y" with score circle, 2 photos, note, likes, bookmarks; profile: avatar, followers, "Been 1336 / Want to Try 1075 / Places you both want to try 43" rows, rank, streak [O] |
| Filters | Chips: filter icon, City v, Reserve, Open now, Cuisine v [O] |
| Type / colour | Serif lowercase wordmark in deep teal; app UI plain sans, white ground, green score discs [O]. Marketing site body "proxima-nova" [M] |
| Signature | Personal ranked lists as the home; score disc; map pins that carry the score |

## 6. The Infatuation (App Store only; site skipped)
| Aspect | Finding |
|---|---|
| Nav | Top bar with back + save + share + close (guides open like modals); map-first landing with a search pill and a "LIST VIEW" toggle bottom-left; bottom card with thumbnail, score badge, name, cuisine [O] |
| Home | Editorial: "Hit List / New Openings / Top 25" text toggle; guide tiles (dark gradient over a photo, bold white title, about 4:5) in "Just Published" and "Summer Guides" rows with "SEE ALL" [O] |
| Detail [O] | **Green circular score** (7.6) beside a heavy all-caps name; tiny caps meta "$$ . AMERICAN . DINER . LONG ISLAND CITY" + address; 4:3 photo with a credit line; Website / Directions / Save buttons; "PERFECT FOR: BREAKFAST LATE NIGHTS LUNCH" tags; author avatar + byline + date; review prose |
| Other | "Where You've Been" list with the score overlaid on the thumbnail; chat helper with pastel prompt cards (salmon, green) [O] |
| Type / colour | Heavy grotesque in capitals for headlines, light serif for dek lines; saturated cobalt marketing ground, white in-app, green score badges [O] |
| Signature | Editorial rating tag + byline + "Perfect for" tags; guides as the main content unit |

## 7. OpenTable, Yelp, HappyCow, Uber Eats (App Store only)
| App | Observed [O] |
|---|---|
| OpenTable | White UI; red used for **time-slot buttons on every card** and for CTAs. Home: "Good morning, name" header with party / time chips, "Book for dinner tonight" photo cards (16:10) with 3 slot buttons, "Top restaurants this week" with underline tabs Top booked / Top viewed / Top saved. Map + bottom sheet "124 restaurants nearby", rows text-left + 84 px photo right. Detail: hero with save / share, name, stars + review count, price, cuisine, address, "Book a table" slot module (selected slot enlarged), "Notify me" sheet (party size, date, time rows, red button). Marketing ground black with light serif display |
| Yelp | Numbered results with a 3-photo strip, red star squares, tag line "Noodles . Thai . $ . Nob Hill, 0.2 mi", a highlight line ("141 orders last week", delivery ticks), outlined "Order now"; chips with Sort / Price / Offers delivery (selected = teal outline). Business page: photo hero with name + stars overlaid, 4-up Call / View map / Website / Save, "Start a review" stars, photo tabs All / Food / Menu / Outside |
| HappyCow | Purple header + wordmark, 5 bottom tabs (Explore, Social, Feed, Notifications, Me). Rows: thumbnail left, name, green star row, distance, price, "OPEN" in green, blurb; green circular "V" veg badges; chips with coloured dots (Vegan, Vegetarian, Options, Open); caption chip "Results sorted by Highest rating"; map pins are category glyphs; full-screen filter sheet with toggles. Paid app (listing price $4.99) [S] |
| Uber Eats (contrast) | Green marketing ground; "Current location v" top, icon chip row (All, Grocery, Rides, Convenience), brand-logo row, promo banners, "Special Offers" cards with sale labels, "Your favorites" rails, black full-width "Go to checkout"; commerce-first like DoorDash |

## 8. Cross-app takeaways (what is NOT DoorDash)
| Pattern | Seen in | Versus DoorDash (feed of image-led carousels, left rail) |
|---|---|---|
| Split list + map, list rows 1-column | Resy [M], Google [M], OpenTable [O], Beli [O] | DoorDash leads with carousels of photo cards |
| Time-slot chips on each row | Resy [M], OpenTable [O], Beli [O] | none; maps to inspection-date chips |
| Bottom-sheet over full-bleed map | Google [O], OpenTable [O], Infatuation [O], HappyCow [O] | map is secondary in DoorDash |
| Guide marks / editorial tags / lists as content | Michelin, Infatuation, Resy lists, Beli lists [O] | no editorial layer |
| Numeric score disc, higher = better | Beli, Infatuation [O] | stars; both are ratings, SafePlate risk is lower-is-better so do NOT reuse the disc as is |
| Floating pill tab bar | Michelin [O] | full-width bottom bar |
| Skeleton rows that mirror the final layout | Resy [M/O] | matches Rafay's skeleton request |
| Photo-free listing works | Resy (180 px thumb), Google (84 px), Michelin [O] | we have no real photos, so image-light rows suit us |

## 8b. Measured values worth reusing as seeds (only Resy and Google could be measured; everything else is [O])
| Item | Resy [M] | Google Maps [M] | Use for |
|---|---|---|---|
| Header | 70 px sticky (mobile 51) | none (floating 48 px search + chips) | top bar 64 desktop / 56 mobile |
| List pane | 720 px list + 720 px sticky map at 1440 | 408 px panel over full-bleed map | Dir-1 split / Dir-2 panel |
| Row | 212 px tall, 180 px thumb [O] | about 210 px tall, 84 px thumb | row 96-120 px mobile, 180-210 px desktop |
| Name | 18/24 bold desktop, 14/17 mobile | about 16 | 18/24 bold |
| Detail H1 | 44/50 desktop, 28/34 mobile, weight 700, tracking -1 px | panel title 20/24 weight 400 | 44/50 and 28/34 |
| Pill filter | 42 px tall, radius 113 (full), 16/700 | 48 px text buttons | 40-42 px, radius 999 |
| Action chips | slot 40 px tall, radius 4, 16/700, #336DDE; Share / Save 32 px, radius 15 | light-teal pills, #007B8B text | inspection-date chips 40 px, radius 8 |
| Hero | 476 x 476 desktop, 390 x 390 mobile (square photo) | photo mosaic in sheet | we use a map tile or illustration, not a photo |
| Skeleton | 5 cards 258 x 357, gap 20, shimmer sweep, title bar + 2 pill blocks | n/a | mirror the final row, not generic blocks |

## 9. Directions for SafePlate (each clearly not DoorDash; all keep: status = icon + label + date, risk 0-100 lower is better)
Result display rule for every direction: sticker = icon + word + date ("Pass . Nov 12, 2026"); risk is a labelled number with a thin bar
("Risk 18 / 100, lower is better"); never a star, never a higher-is-better disc, never colour alone.

**Dir-1 "Timeline rows"** - Resy list + OpenTable slot chips + Google result row. [P]
- Home mobile: 56 px top bar (location chip + search icon), H1 28/34 "Kitchens near Boston" + count, circle shortcut row (Recently inspected, Changed, Most improved, New licences), 42 px pill filters, 1-column rows: 88 px own-illustration tile (cuisine glyph, radius 12), name 18/24 bold, one-line meta, one plain sentence, then **chips of the last 3 inspections** ("Pass . Nov 12", "Conditional . Jun 3"), heart = Follow; floating "Map" pill; 3 bottom tabs (Explore, Following, Insights), Account in the top bar. Desktop: 70 px top header (no left rail), list 720 + sticky map 720, row about 212 px.
- Detail mobile: 390 x 200 map tile hero (not a photo), name 28/34, result sticker + date + risk bar, Follow / Share pills, stacked sections with small bold headings (Latest inspection, History timeline, Violations, About this data) and a sticky Follow + Alerts bar. Desktop: 800 px content column + 476 px right column (map, address, data credit).
- Type: confident grotesk, bold names, tight tracking; white ground; one brand colour for actions only. Avoid: carousels, photos beside a verdict, "Top rated", ranking order numbers.

**Dir-2 "Map sheet"** - Google Maps place sheet + Beli score pins + Infatuation list toggle. [P]
- Home mobile: full-bleed map, 48 px search pill + filter chips on top, 3-snap bottom sheet (peek / half / full) with the same rows as Dir-1, "List view" button; pins use shape + glyph per status with the date in the callout. Desktop: 80 px icon rail + 408 px floating results panel over a full-bleed map (Google [M]); chips float on the map.
- Detail: opens inside the sheet / panel (back arrow, no page change): name 20/24, status line "Pass . Nov 12, 2026" in the Google "Open . Closes" style, 4-up action row (Follow, Alerts, Directions, Share), sticky text tabs Overview / Inspections / Violations / Compare. Full page only on deep links.
- Type: neutral humanist sans, 20/24 weight 400-500 headings; the map is the ground. Avoid: red-cluster heatmaps, "worst near you" lists, anything that shames a neighbourhood. Overlaps existing option B.

**Dir-3 "Guide"** - Michelin Guide app (+ Infatuation tags). [P]
- Home mobile: warm paper ground, two-weight heading "Boston / Kitchens" (bold + light), neighbourhood dropdown, "Near you ->" 3:1 map card, "Your places ->" 2-column collage tiles, "Recently inspected" rows (name, area . cuisine, 76 px tile at right, **result mark** above the name), chips All / Recently changed / Re-inspected, floating pill tab bar (4 icons, 16 px bottom inset). Desktop: top bar with wordmark + search (no rail), centred 1040 px column, 2-up row grid + a "Near you" map band.
- Detail: round-button overlay hero (tinted illustration, not a photo), mark + date line, name 28/34, 4 outlined tiles (Follow, Alerts, Notes, Share), "412 follow this place", then sections. Desktop: centred 880 px column + sticky 320 px facts card.
- Marks (our "distinctions"): Pass, Pass with notes, Follow-up needed as small emblems with the date; they describe one inspection, never rank restaurants. Avoid: stars, "Bib"-style praise tiers, awards language. Calmest and most premium feel.

**Dir-4 "My Places"** - Beli lists + Resy "Add to List" + Michelin "My Lists". [P]
- Home: segmented tabs Following / Nearby / Boston (Beli's Been / Want to Try), summary strip "14 followed . 2 changed since Oct 30", List | Map toggle, rows with a right-aligned thin risk bar (not a disc), list collage tiles (Lunch, Near campus). Signed-out: Following shows an empty state and defaults to Nearby. Desktop: 280 px lists panel + 520 px list + sticky map.
- Detail: header sticker + date, "Changes since you followed" mini timeline ("Risk 31 -> 18"), private notes field, "Add to list" sheet with checkbox rows.
- Avoid: public rankings, "Rank #", friend comparisons, social feed, streaks. Most structurally new, weakest signed-out.

**Dir-5 "Bulletin"** - The Infatuation editorial tags + Yelp highlight lines. [P]
- Home: heavy uppercase headline, text toggle This week / Changed / New licences, dark-gradient guide tiles (4:5) for Insights stories, rows with the sticker left of the name, tiny caps meta line.
- Detail: article layout: caps title + sticker, 4:3 tinted hero with credit "Data: City of Boston", meta line, "What the inspector found" prose, "Good to know" tags (Re-inspected, Fixed on site).
- Avoid: shouting caps near a fail, hit-list language. Least calm; use only for the Insights screen.

## 10. Ranking (distinctness from DoorDash and existing A/B/C, then fit for calm food-safety)
| Rank | Direction | Distinct | Fit | Why |
|---|---|---|---|---|
| 1 | Dir-1 Timeline rows | high | high | Inspection history becomes the signature (slot chips); works without photos; rows lighter than DoorDash cards. Shares the list family with existing C but the chips and split layout differ |
| 2 | Dir-3 Guide | high | high | Result marks + floating pill bar + warm paper read as a trusted reference book, the calmest tone |
| 3 | Dir-4 My Places | high | medium | Structurally new (lists, changes since follow) and serves follow + alerts; weaker when signed out |
| 4 | Dir-2 Map sheet | medium | high | Best "safe near you" story and the F1 map Rafay liked, but overlaps existing B |
| 5 | Dir-5 Bulletin | high | low | Most unlike DoorDash but loud for a food-safety verdict |
Recommended D / E / F to build: Dir-1, Dir-3, Dir-4 (Dir-2 if Rafay wants map-first; Dir-5 only as the Insights screen style).
Every direction must also avoid: ratings or stars, price tiers, delivery or booking language, sponsored slots, ranked "best" lists, and photos of real places.
