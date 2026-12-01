// Regenerates design-lab/ui/icons.js: the app-UI glyphs the effects lab doesn't have (home, user,
// chevrons, sliders, settings, …), fetched per icon set from the same pinned npm packages as
// qa/type-icons.mjs, plus SafePlate's own 24 × 24 stroke fallbacks. Loaded only by app-ui.html, where it
// merges into window.LAB_TYPE_ICONS before lab.js reads it, so LAB.icon("home") follows the Icons switcher.
//   node design-lab/qa/ui-icons.mjs
// Licenses: Phosphor, Tabler, Iconoir MIT; Material Symbols, MDI Apache-2.0. Lab only, never shipped.
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, "..", "ui", "icons.js");

// concept → [first choice, …alternates] per set
const SETS = {
  I1: { url: (n) => `@phosphor-icons/core@2.1.1/assets/regular/${n}.svg`, names: {
    home: ["house"], user: ["user"], "chevron-right": ["caret-right"], "chevron-left": ["caret-left"], "chevron-down": ["caret-down"],
    sliders: ["sliders-horizontal"], settings: ["gear"], logout: ["sign-out"], "trend-down": ["trend-down"], navigate: ["navigation-arrow"],
    mail: ["envelope-simple"], lock: ["lock-simple", "lock"], history: ["clock-counter-clockwise"], eye: ["eye"] } },
  I2: { url: (n) => `@tabler/icons@3.53.0/icons/outline/${n}.svg`, names: {
    home: ["home"], user: ["user"], "chevron-right": ["chevron-right"], "chevron-left": ["chevron-left"], "chevron-down": ["chevron-down"],
    sliders: ["adjustments-horizontal"], settings: ["settings"], logout: ["logout"], "trend-down": ["trending-down"], navigate: ["navigation"],
    mail: ["mail"], lock: ["lock"], history: ["history"], eye: ["eye"] } },
  I3: { url: (n) => `iconoir@7.12.2/icons/regular/${n}.svg`, names: {
    home: ["home-simple", "home"], user: ["user"], "chevron-right": ["nav-arrow-right"], "chevron-left": ["nav-arrow-left"], "chevron-down": ["nav-arrow-down"],
    sliders: ["filter-list-circle", "settings"], settings: ["settings"], logout: ["log-out"], "trend-down": ["graph-down"], navigate: ["navigator-alt", "navigator"],
    mail: ["mail"], lock: ["lock"], history: ["clock-rotate-right", "refresh-circle"], eye: ["eye"] } },
  I4: { url: (n) => `@material-symbols/svg-400@0.49.0/outlined/${n}.svg`, names: {
    home: ["home"], user: ["person"], "chevron-right": ["chevron_right"], "chevron-left": ["chevron_left"], "chevron-down": ["expand_more", "keyboard_arrow_down", "arrow_drop_down"],
    sliders: ["tune"], settings: ["settings"], logout: ["logout"], "trend-down": ["trending_down"], navigate: ["near_me"],
    mail: ["mail"], lock: ["lock"], history: ["history"], eye: ["visibility"] } },
  I5: { url: (n) => `@mdi/svg@7.4.47/svg/${n}.svg`, names: {
    home: ["home-outline"], user: ["account-outline"], "chevron-right": ["chevron-right"], "chevron-left": ["chevron-left"], "chevron-down": ["chevron-down"],
    sliders: ["tune-variant"], settings: ["cog-outline"], logout: ["logout"], "trend-down": ["trending-down"], navigate: ["navigation-variant-outline"],
    mail: ["email-outline"], lock: ["lock-outline"], history: ["history"], eye: ["eye-outline"] } },
};

// SafePlate's own fallbacks (24 × 24, stroke; drawn for this page)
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
};
// viewBox of each set's existing glyphs (from type-icons.js); a fetched glyph must match it
const VIEWBOX = { I1: "0 0 256 256", I2: "0 0 24 24", I3: "0 0 24 24", I4: "0 -960 960 960", I5: "0 0 24 24" };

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

const sets = {};
const notes = [];
for (const [id, cfg] of Object.entries(SETS)) {
  sets[id] = {};
  await Promise.all(Object.entries(cfg.names).map(async ([concept, names]) => {
    for (const n of names) {
      try {
        const svg = await getSvg(cfg.url(n));
        if (svg.viewBox !== VIEWBOX[id]) { notes.push(`${id} ${concept}: ${n} viewBox ${svg.viewBox} ≠ ${VIEWBOX[id]}`); continue; }
        sets[id][concept] = svg.inner;
        if (n !== names[0]) notes.push(`${id} ${concept}: alternate ${n}`);
        return;
      } catch (e) { /* try the next name */ }
    }
    notes.push(`${id} ${concept}: not found (${names.join(", ")}); SafePlate fallback used`);
  }));
}

const body = [
  "// Generated by design-lab/qa/ui-icons.mjs. Do not edit by hand; re-run it.",
  "// App-UI glyphs per icon set (Phosphor, Tabler, Iconoir: MIT; Material Symbols, MDI: Apache-2.0) + SafePlate fallbacks.",
  "// Loaded only by app-ui.html, before lab.js: merges into window.LAB_TYPE_ICONS so LAB.icon() covers these concepts.",
  "window.UI_ICONS = " + JSON.stringify({ base: BASE, sets }, null, 1) + ";",
  "(function () {",
  "  var ti = window.LAB_TYPE_ICONS; if (!ti || !ti.icons) return;",
  "  ti.icons.forEach(function (s) { var add = window.UI_ICONS.sets[s.id]; if (!add) return; s.icons = s.icons || {}; for (var k in add) if (!s.icons[k]) s.icons[k] = add[k]; });",
  "})();",
  "",
].join("\n");
writeFileSync(out, body);
console.log(`ui/icons.js: ${Object.keys(BASE).length} concepts · ${Object.entries(sets).map(([k, v]) => k + " " + Object.keys(v).length).join(", ")}`);
if (notes.length) console.log("notes:\n  " + notes.join("\n  "));
