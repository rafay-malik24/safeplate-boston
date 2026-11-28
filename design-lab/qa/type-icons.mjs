// Regenerates design-lab/type-icons.js (window.LAB_TYPE_ICONS) from R3's research/lab/type-icons.json.
//   node design-lab/qa/type-icons.mjs
// Type: R3's five pairings; numbers from each pairing's "recommended" note are transcribed in TUNE below.
// Icons: each concept's SVG is fetched once from the pinned npm package on jsDelivr and inlined (lab
// only, never shipped). Licenses: Phosphor MIT, Tabler MIT, Iconoir MIT, Lucide ISC (one borrowed
// glyph), Material Symbols Apache-2.0, MDI Apache-2.0.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, "..", "..");
const r3 = JSON.parse(readFileSync(join(repo, "research/lab/type-icons.json"), "utf8"));

// display tuning transcribed from each pairing's `recommended` text
const TUNE = {
  "plain-speech": { weight: 500, stretch: "90%", tracking: "-0.035em", leading: 0.98 },
  "night-counter": { weight: 600, stretch: "95%", tracking: "-0.01em", leading: 0.95 },
  "ledger-gothic": { weight: 750, tracking: "-0.035em", leading: 0.98 },
  "menu-board": { weight: 600, tracking: "-0.02em", leading: 1.0 },
  "open-gauge": { weight: 500, tracking: "-0.035em", leading: 1.0, variation: '"SHRP" 100' },
};

const type = r3.type.map((t, i) => {
  const tune = TUNE[t.id] || {};
  return {
    id: "T" + (t.n || i + 1), slug: t.id, name: t.name, note: t.why || t.mood || "", license: t.license, css: t.cssUrls || [],
    display: { family: t.display.family, stack: t.display.css, weight: tune.weight ?? 600, tracking: tune.tracking ?? "-0.02em", leading: tune.leading ?? 0.95, stretch: tune.stretch, variation: tune.variation },
    accent: t.accent ? { family: t.accent.family, stack: t.accent.css } : null,
    body: { family: t.body.family, stack: t.body.css, weight: 400 },
    mono: { family: t.mono.family, stack: t.mono.css },
  };
});

// lab concept → R3 map key (R3 names the SafePlate concepts; UI concepts are mapped per set in EXTRA)
const CONCEPTS = ["pass", "conditional", "fail", "pin", "locate", "search", "filter", "map", "list", "bell", "follow", "kitchen", "utensils", "calendar", "clock", "chart", "shield", "info", "external", "arrow-right", "menu", "close"];
const R3KEY = { "arrow-right": "arrowRight" };
const SETS = {
  phosphor: { url: (n) => `@phosphor-icons/core@2.1.1/assets/regular/${n}.svg`, style: "fill", extra: { check: "check", plus: "plus", minus: "minus", play: "play", pause: "pause", replay: "arrow-counter-clockwise", copy: "copy", store: "storefront", database: "database" } },
  tabler: { url: (n) => `@tabler/icons@3.53.0/icons/outline/${n}.svg`, style: "stroke", strokeWidth: 2, extra: { check: "check", plus: "plus", minus: "minus", play: "player-play", pause: "player-pause", replay: "refresh", copy: "copy", store: "building-store", database: "database" } },
  iconoir: { url: (n) => `iconoir@7.12.2/icons/regular/${n}.svg`, style: "stroke", strokeWidth: 1.5, extra: { check: "check", plus: "plus", minus: "minus", play: "play", pause: "pause", replay: "refresh", copy: "copy", store: "shop", database: "database" }, borrow: { kitchen: "lucide-static@1.82.0/icons/chef-hat.svg" } },
  "material-symbols": { url: (n) => `@material-symbols/svg-400@0.49.0/outlined/${n}.svg`, style: "fill", extra: { check: "check", plus: "add", minus: "remove", play: "play_arrow", pause: "pause", replay: "replay", copy: "content_copy", store: "storefront", database: "database" } },
  mdi: { url: (n) => `@mdi/svg@7.4.47/svg/${n}.svg`, style: "fill", extra: { check: "check", plus: "plus", minus: "minus", play: "play", pause: "pause", replay: "replay", copy: "content-copy", store: "storefront-outline", database: "database-outline" } },
};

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

const icons = [];
const problems = [];
for (const [i, s] of r3.icons.entries()) {
  const cfg = SETS[s.id];
  if (!cfg) { problems.push("no fetch config for icon set " + s.id); continue; }
  const want = Object.fromEntries([...CONCEPTS.map((c) => [c, s.map[R3KEY[c] || c]]), ...Object.entries(cfg.extra)]);
  const out = {};
  let viewBox = null;
  const borrowed = [];
  await Promise.all(Object.entries(want).map(async ([concept, name]) => {
    try {
      let svg;
      if (name) {
        // R3's first choice, then its listed alternates
        const alts = (s.alt && s.alt[R3KEY[concept] || concept]) || [];
        for (const n of [name, ...alts.map((a) => String(a).split(" ")[0])]) {
          try { svg = await getSvg(cfg.url(n)); if (n !== name) problems.push(`${s.id}: ${concept} uses alternate ${n} (${name} not in the SVG package)`); break; } catch (e) { if (n === alts.at(-1) || !alts.length) throw e; }
        }
      } else if (cfg.borrow && cfg.borrow[concept]) { svg = await getSvg(cfg.borrow[concept]); borrowed.push(concept); }
      else { problems.push(`${s.id}: no ${concept} (lab base glyph used)`); return; }
      if (!viewBox) viewBox = svg.viewBox;
      if (svg.viewBox !== viewBox) { problems.push(`${s.id}: ${concept} viewBox ${svg.viewBox} differs (skipped)`); return; }
      out[concept] = svg.inner;
    } catch (e) { problems.push(`${s.id}: ${concept} (${name}) ${e.message}`); }
  }));
  const firstSentence = String(s.style || s.why || "").split(/(?<=\.)\s/)[0];
  icons.push({
    id: "I" + (i + 1), slug: s.id, name: s.name, note: firstSentence + (borrowed.length ? ` (${borrowed.join(", ")} borrowed from Lucide, ISC)` : ""),
    license: s.license, source: s.version, viewBox, style: cfg.style, strokeWidth: cfg.strokeWidth, map: s.map, icons: out,
  });
}

const data = { status: "ready", source: "research/lab/type-icons.json (" + (r3.meta?.agent || "R3") + ", " + (r3.meta?.date || "") + ")", type, icons };
const header = [
  "// Generated by design-lab/qa/type-icons.mjs from research/lab/type-icons.json. Do not edit by hand; re-run it.",
  "// Type: R3's five pairings (fonts load from Google Fonts / Fontshare CSS at view time; nothing committed).",
  "// Icons: SVG inner markup from pinned npm packages on jsDelivr. Phosphor, Tabler, Iconoir: MIT;",
  "// Material Symbols, MDI: Apache-2.0; one Lucide glyph (ISC) where Iconoir has none. Lab only, never shipped.",
].join("\n");
writeFileSync(join(repo, "design-lab/type-icons.js"), header + "\nwindow.LAB_TYPE_ICONS = " + JSON.stringify(data, null, 1) + ";\n");
console.log(`type-icons.js: ${type.length} type options, ${icons.length} icon sets (${icons.map((s) => s.id + " " + Object.keys(s.icons).length).join(", ")})`);
if (problems.length) console.log("notes:\n  " + problems.join("\n  "));
