// Regenerates design-lab/ui/icons.js for app-ui.html:
//  - app glyphs the effects lab doesn't have (home, user, chevrons, sliders, …) for each lab icon set,
//  - filled twins "<concept>.fill" of the navigation glyphs (home, map, search, follow, chart, user, bell),
//    used by the active bottom tab / rail item (regular when idle, filled when active),
//  - a sixth set, I6 Fluent UI System Icons (regular + filled pairs), app-ui only (the effects lab keeps 5 sets),
//  - SafePlate's own 24 × 24 fallbacks.
// Fetched once from pinned npm packages on jsDelivr, same as qa/type-icons.mjs. Loaded only by app-ui.html,
// before lab.js: it merges into window.LAB_TYPE_ICONS so LAB.icon("home.fill") follows the Icons switcher.
//   node design-lab/qa/ui-icons.mjs
// Licenses: Phosphor, Tabler, Iconoir MIT; Material Symbols, MDI Apache-2.0; Fluent UI System Icons MIT
// (LICENSE in github.com/microsoft/fluentui-system-icons, "MIT License, Copyright (c) 2020 Microsoft
// Corporation", read 2026-12-01; the npm package ships no LICENSE file, its package.json says MIT). Lab only.
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, "..", "ui", "icons.js");
const NAV = ["home", "map", "search", "follow", "chart", "user", "bell"];
const FLUENT_VERSION = "1.1.346"; // newest release at least two weeks old on 2026-12-01

// app concept → [first choice, …alternates] per lab set (regular)
const SETS = {
  I1: { url: (n) => `@phosphor-icons/core@2.1.1/assets/regular/${n}.svg`, fill: (n) => `@phosphor-icons/core@2.1.1/assets/fill/${n}-fill.svg`, names: {
    home: ["house"], user: ["user"], "chevron-right": ["caret-right"], "chevron-left": ["caret-left"], "chevron-down": ["caret-down"],
    sliders: ["sliders-horizontal"], settings: ["gear"], logout: ["sign-out"], "trend-down": ["trend-down"], navigate: ["navigation-arrow"],
    mail: ["envelope-simple"], lock: ["lock-simple", "lock"], history: ["clock-counter-clockwise"], eye: ["eye"], sidebar: ["sidebar-simple", "sidebar"] },
    nav: { home: "house", map: "map-trifold", search: "magnifying-glass", follow: "bookmark-simple", chart: "chart-bar", user: "user", bell: "bell" } },
  I2: { url: (n) => `@tabler/icons@3.53.0/icons/outline/${n}.svg`, fill: (n) => `@tabler/icons@3.53.0/icons/filled/${n}.svg`, names: {
    home: ["home"], user: ["user"], "chevron-right": ["chevron-right"], "chevron-left": ["chevron-left"], "chevron-down": ["chevron-down"],
    sliders: ["adjustments-horizontal"], settings: ["settings"], logout: ["logout"], "trend-down": ["trending-down"], navigate: ["navigation"],
    mail: ["mail"], lock: ["lock"], history: ["history"], eye: ["eye"], sidebar: ["layout-sidebar"] },
    nav: { home: "home", map: "map", search: "zoom", follow: "bookmark", chart: "chart-bar", user: "user", bell: "bell" } },
  I3: { url: (n) => `iconoir@7.12.2/icons/regular/${n}.svg`, fill: (n) => `iconoir@7.12.2/icons/solid/${n}.svg`, names: {
    home: ["home-simple", "home"], user: ["user"], "chevron-right": ["nav-arrow-right"], "chevron-left": ["nav-arrow-left"], "chevron-down": ["nav-arrow-down"],
    sliders: ["filter-list-circle", "settings"], settings: ["settings"], logout: ["log-out"], "trend-down": ["graph-down"], navigate: ["navigator-alt", "navigator"],
    mail: ["mail"], lock: ["lock"], history: ["clock-rotate-right", "refresh-circle"], eye: ["eye"], sidebar: ["sidebar-collapse", "sidebar-expand"] },
    nav: { home: "home-simple", map: "map", search: "search", follow: "bookmark", chart: "stats-up-square", user: "user", bell: "bell" } },
  I4: { url: (n) => `@material-symbols/svg-400@0.49.0/outlined/${n}.svg`, fill: (n) => `@material-symbols/svg-400@0.49.0/outlined/${n}-fill.svg`, names: {
    home: ["home"], user: ["person"], "chevron-right": ["chevron_right"], "chevron-left": ["chevron_left"], "chevron-down": ["expand_more", "keyboard_arrow_down", "arrow_drop_down"],
    sliders: ["tune"], settings: ["settings"], logout: ["logout"], "trend-down": ["trending_down"], navigate: ["near_me"],
    mail: ["mail"], lock: ["lock"], history: ["history"], eye: ["visibility"], sidebar: ["left_panel_close", "side_navigation"] },
    nav: { home: "home", map: "map", search: "search", follow: "bookmark", chart: "insights", user: "person", bell: "notifications" } },
  I5: { url: (n) => `@mdi/svg@7.4.47/svg/${n}.svg`, fill: (n) => `@mdi/svg@7.4.47/svg/${n}.svg`, names: {
    home: ["home-outline"], user: ["account-outline"], "chevron-right": ["chevron-right"], "chevron-left": ["chevron-left"], "chevron-down": ["chevron-down"],
    sliders: ["tune-variant"], settings: ["cog-outline"], logout: ["logout"], "trend-down": ["trending-down"], navigate: ["navigation-variant-outline"],
    mail: ["email-outline"], lock: ["lock-outline"], history: ["history"], eye: ["eye-outline"], sidebar: ["dock-left"] },
    nav: { home: "home", map: "map", search: "magnify", follow: "bookmark", chart: "chart-bar", user: "account", bell: "bell" } },
};

// I6 Fluent UI System Icons: every lab concept + app concept, 24 px regular (filled for the nav twins)
const FLUENT = {
  pass: ["checkmark_circle"], conditional: ["warning"], fail: ["dismiss_circle", "prohibited"], pin: ["location"], locate: ["my_location", "location_target_square"],
  search: ["search"], filter: ["filter"], map: ["map"], list: ["list"], bell: ["alert"], follow: ["bookmark"], kitchen: ["food_chicken_leg", "oven", "food"],
  utensils: ["food"], calendar: ["calendar_ltr", "calendar"], clock: ["clock"], chart: ["data_trending", "chart_multiple", "data_line"] /* not data_bar_vertical: it reads as a battery meter */, shield: ["shield_checkmark"], info: ["info"],
  external: ["open"], "arrow-right": ["arrow_right"], menu: ["navigation"], close: ["dismiss"], check: ["checkmark"], plus: ["add"], minus: ["subtract"],
  play: ["play"], pause: ["pause"], replay: ["arrow_counterclockwise"], copy: ["copy"], store: ["building_shop"], database: ["database"],
  home: ["home"], user: ["person"], "chevron-right": ["chevron_right"], "chevron-left": ["chevron_left"], "chevron-down": ["chevron_down"],
  sliders: ["options"], settings: ["settings"], logout: ["sign_out"], "trend-down": ["arrow_trending_down"], navigate: ["location_arrow", "navigation"],
  mail: ["mail"], lock: ["lock_closed"], history: ["history"], eye: ["eye"], sidebar: ["panel_left"],
};
const fluentUrl = (n, kind) => `@fluentui/svg-icons@${FLUENT_VERSION}/icons/${n}_24_${kind}.svg`;

// SafePlate's own fallbacks (24 × 24 stroke; "*.fill" twins use filled shapes). Drawn for this page.
const BASE = {
  home: '<path d="M4 10.6 12 4l8 6.6"/><path d="M6 9.2V20h12V9.2"/><path d="M10 20v-5.2h4V20"/>',
  user: '<circle cx="12" cy="8.4" r="3.9"/><path d="M4.6 20.2c.9-3.7 3.8-5.9 7.4-5.9s6.5 2.2 7.4 5.9"/>',
  "chevron-right": '<path d="m9.5 5.5 6.5 6.5-6.5 6.5"/>',
  "chevron-left": '<path d="M14.5 5.5 8 12l6.5 6.5"/>',
  "chevron-down": '<path d="m5.5 9.5 6.5 6.5 6.5-6.5"/>',
  sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.1"/><circle cx="9" cy="17" r="2.1"/>',
  settings: '<circle cx="12" cy="12" r="3.1"/><path d="M12 3.5v2.3M12 18.2v2.3M3.5 12h2.3M18.2 12h2.3M6 6l1.6 1.6M16.4 16.4 18 18M6 18l1.6-1.6M16.4 7.6 18 6"/>',
  logout: '<path d="M14 4.5H6.5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2H14"/><path d="M10.5 12h10M17 8.5l3.5 3.5-3.5 3.5"/>',
  "trend-down": '<path d="m3.5 7 6 6 3.5-3.5 7.5 7.5"/><path d="M20.5 11.5V17H15"/>',
  navigate: '<path d="M20 4 4 10.8l7 2.2 2.2 7Z"/>',
  mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="m4 7 8 6 8-6"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
  history: '<path d="M4.6 12a7.4 7.4 0 1 0 2.2-5.2L4.6 9"/><path d="M4.6 4.6V9H9"/><path d="M12 8.2V12l2.6 1.6"/>',
  eye: '<path d="M2.8 12S6.2 5.8 12 5.8 21.2 12 21.2 12 17.8 18.2 12 18.2 2.8 12 2.8 12Z"/><circle cx="12" cy="12" r="2.8"/>',
  sidebar: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.2"/><path d="M9.5 4.5v15"/>',
  "home.fill": '<path fill="currentColor" d="M12 3.2 3.4 10.3c-.5.4-.2 1.2.4 1.2H6V20h4.4v-5.2h3.2V20H18v-8.5h2.2c.6 0 .9-.8.4-1.2Z"/>',
  "user.fill": '<circle fill="currentColor" cx="12" cy="8.4" r="4.2"/><path fill="currentColor" d="M4.2 20.6c.8-4 3.9-6.6 7.8-6.6s7 2.6 7.8 6.6Z"/>',
  "map.fill": '<path fill="currentColor" d="M3.5 6.6 8.6 4.4v12.9l-5.1 2.2ZM9.8 4.4l4.4 1.7v12.9l-4.4-1.7ZM15.4 6.1l5.1-2.2v13l-5.1 2.2Z"/>',
  "search.fill": '<circle cx="10.8" cy="10.8" r="6.3" fill="currentColor" fill-opacity=".22"/><circle cx="10.8" cy="10.8" r="6.3"/><path d="m15.6 15.6 4.9 4.9" stroke-width="2.6"/>',
  "follow.fill": '<path fill="currentColor" d="M6.5 3.5h11a1 1 0 0 1 1 1v16l-6.5-4.4-6.5 4.4v-16a1 1 0 0 1 1-1Z"/>',
  "chart.fill": '<path d="M3.8 20.2h16.4"/><rect fill="currentColor" x="5.6" y="10.8" width="3.2" height="6.6" rx=".8"/><rect fill="currentColor" x="10.4" y="5.4" width="3.2" height="12" rx=".8"/><rect fill="currentColor" x="15.2" y="8.6" width="3.2" height="8.8" rx=".8"/>',
  "bell.fill": '<path fill="currentColor" d="M12 3.4a5.9 5.9 0 0 0-5.9 5.9v5.1L4.3 17c-.4.6 0 1.4.7 1.4h14c.7 0 1.1-.8.7-1.4l-1.8-2.6V9.3A5.9 5.9 0 0 0 12 3.4Z"/><path d="M10 21.1h4"/>',
};
const VIEWBOX = { I1: "0 0 256 256", I2: "0 0 24 24", I3: "0 0 24 24", I4: "0 -960 960 960", I5: "0 0 24 24", I6: "0 0 24 24" };
const fillWrap = (inner) => '<g fill="currentColor" stroke="none">' + inner + "</g>";

async function getSvg(path) {
  const res = await fetch("https://cdn.jsdelivr.net/npm/" + path);
  if (!res.ok) throw new Error(res.status + " " + path);
  const text = await res.text();
  const open = text.match(/<svg\b[^>]*>/);
  const viewBox = (open[0].match(/viewBox="([^"]+)"/) || [])[1] || "0 0 24 24";
  let inner = text.slice(open.index + open[0].length, text.lastIndexOf("</svg>"));
  inner = inner.replace(/<path stroke="none" d="M0 0h24v24H0z" fill="none"\s*\/>/g, "").replace(/<!--[\s\S]*?-->/g, "").replace(/\s+/g, " ").replace(/>\s+</g, "><").trim();
  return { viewBox, inner };
}
async function first(id, urls) {
  for (const u of urls) {
    try { const svg = await getSvg(u); if (svg.viewBox === VIEWBOX[id]) return { svg, url: u }; } catch { /* next */ }
  }
  return null;
}

const sets = {};
const notes = [];
for (const [id, cfg] of Object.entries(SETS)) {
  sets[id] = {};
  await Promise.all(Object.entries(cfg.names).map(async ([concept, names]) => {
    const hit = await first(id, names.map(cfg.url));
    if (hit) { sets[id][concept] = hit.svg.inner; if (hit.url !== cfg.url(names[0])) notes.push(`${id} ${concept}: alternate ${hit.url.split("/").pop()}`); }
    else notes.push(`${id} ${concept}: not found (${names.join(", ")}); SafePlate fallback used`);
  }));
  await Promise.all(NAV.map(async (concept) => {
    const hit = await first(id, [cfg.fill(cfg.nav[concept])]);
    if (hit && !(id === "I5" && hit.svg.inner.length < 20)) sets[id][concept + ".fill"] = fillWrap(hit.svg.inner);
    else notes.push(`${id} ${concept}.fill: no filled twin; the regular glyph is used when active`);
  }));
}

const fluent = {};
await Promise.all(Object.entries(FLUENT).map(async ([concept, names]) => {
  const hit = await first("I6", names.map((n) => fluentUrl(n, "regular")));
  if (hit) fluent[concept] = hit.svg.inner; else notes.push(`I6 ${concept}: not found (${names.join(", ")}); SafePlate fallback used`);
  if (NAV.includes(concept)) {
    const f = await first("I6", names.map((n) => fluentUrl(n, "filled")));
    if (f) fluent[concept + ".fill"] = f.svg.inner; else notes.push(`I6 ${concept}.fill: no filled twin`);
  }
}));
const fluentSet = {
  id: "I6", slug: "fluent", name: "Fluent UI System Icons", note: "Microsoft's rounded 24 px system icons, regular/filled pairs (app UI page only).",
  license: "MIT", source: "@fluentui/svg-icons " + FLUENT_VERSION, viewBox: VIEWBOX.I6, style: "fill", icons: fluent,
};

const body = [
  "// Generated by design-lab/qa/ui-icons.mjs. Do not edit by hand; re-run it.",
  "// App-UI glyphs per icon set + filled nav twins (\"home.fill\") + I6 Fluent UI System Icons (MIT) + SafePlate fallbacks.",
  "// Phosphor, Tabler, Iconoir, Fluent: MIT; Material Symbols, MDI: Apache-2.0. Loaded only by app-ui.html, before lab.js.",
  "window.UI_ICONS = " + JSON.stringify({ base: BASE, sets, extraSets: [fluentSet] }, null, 1) + ";",
  "(function () {",
  "  var ti = window.LAB_TYPE_ICONS; if (!ti || !ti.icons) return;",
  "  var U = window.UI_ICONS, NAV = " + JSON.stringify(NAV) + ";",
  "  U.extraSets.forEach(function (s) { if (!ti.icons.some(function (x) { return x.id === s.id; })) ti.icons.push(s); });",
  "  ti.icons.forEach(function (s) {",
  "    var add = U.sets[s.id] || {}; s.icons = s.icons || {};",
  "    for (var k in add) if (!s.icons[k]) s.icons[k] = add[k];",
  "    // no filled twin in this set: the active item keeps the set's regular glyph",
  "    NAV.forEach(function (c) { if (!s.icons[c + '.fill'] && s.icons[c]) s.icons[c + '.fill'] = s.icons[c]; });",
  "  });",
  "})();",
  "",
].join("\n");
writeFileSync(out, body);
console.log(`ui/icons.js: ${Object.keys(BASE).length} fallbacks · ${Object.entries(sets).map(([k, v]) => k + " " + Object.keys(v).length).join(", ")} · I6 Fluent ${Object.keys(fluent).length}`);
if (notes.length) console.log("notes:\n  " + notes.join("\n  "));
