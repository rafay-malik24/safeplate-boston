#!/usr/bin/env node
/**
 * Recolours a free LottieFiles animation to the A1 Stainless palette and writes it minified for the app
 * (frontend/public/lottie/). Colours come from frontend/src/design/palettes.ts by role name, so the files follow
 * the palette. Licences and sources: docs/ANIMATION_CREDITS.md.
 *
 *   node scripts/lottie-recolor.mjs                     rebuild the four app animations (JOBS below)
 *   node scripts/lottie-recolor.mjs in.json out.json --map "#252C3E=accent,#FFFFFF=paper" [--drop 9]
 *        [--scale 6:60] [--crop x,y,w,h] [--trim]
 *
 * --map    from=to pairs; "from" is #RRGGBB anywhere, L<ind>#RRGGBB only inside top-level layer <ind> (wins), or
 *          "gradient" (every gradient becomes that flat colour); "to" is a role below or #RRGGBB.
 * --drop   remove top-level layers by index (a background disc the CSS draws instead, a white solid).
 * --scale  multiply one top-level layer's scale by a percentage (fit a pulse ring inside a smaller crop).
 * --crop   new canvas x,y,w,h in the source's units (the source is wrapped in a precomp and moved).
 * --trim   end the file at its last keyframe (drops a still tail from a one-shot).
 * The run fails on a colour with no mapping (nothing off-palette ships) and on text layers, images, fonts or
 * expressions (the light player has no expression support, and the CSP is script-src 'self').
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const { paletteById } = await import(new URL("../frontend/src/design/palettes.ts", import.meta.url).href);
const A1 = paletteById("A1");

/** Mid-tones that read on both the light (#E8EAE6) and dark (#141618) grounds. */
const ROLES = {
  accent: A1.light.accent, //        #FF5F1F primary
  accentDeep: A1.light.accentText, // #9A401C (a shade of the primary, small parts only)
  mid: A1.light.borderStrong, //     #757776 control border, >= 3:1 on both grounds
  soft: A1.dark.muted, //            #909290
  paper: A1.light.surface, //        #F5F6F4
};

const JOBS = [
  { out: "locating", map: { "#252C3E": "accent", "#FFFFFF": "paper" }, scale: [6, 60], crop: [365, 433, 470, 470] },
  {
    out: "no-results", drop: [9], trim: true,
    map: { gradient: "accent", "#0F61B1": "accentDeep", "#2782DA": "accent", "#FEFEFE": "paper", "#FFFFFF": "paper", "#0096C6": "mid", "#000000": "mid" },
  },
  { out: "all-caught-up", map: { "L1#2BCE24": "accent", "L2#2BCE24": "mid" }, trim: true },
  { out: "offline", map: { "#08E3D4": "mid" }, trim: true },
];

/* ------------------------------------------------------------------ colour helpers */
const toHex = (c) => "#" + c.slice(0, 3).map((x) => Math.round(Math.max(0, Math.min(1, x)) * 255).toString(16).padStart(2, "0")).join("").toUpperCase();
const toRgb = (hex) => [1, 3, 5].map((i) => Math.round((parseInt(hex.slice(i, i + 2), 16) / 255) * 1000) / 1000);
const target = (to) => {
  const hex = ROLES[to] ?? to;
  if (!/^#[0-9A-F]{6}$/i.test(hex)) throw new Error(`unknown colour or role: ${to}`);
  return toRgb(hex.toUpperCase());
};

function recolour(anim, map) {
  const global = new Map(), scoped = new Map();
  let gradient = null;
  for (const [from, to] of Object.entries(map)) {
    if (from === "gradient") gradient = target(to);
    else if (/^L\d+#/.test(from)) scoped.set(from.toUpperCase(), target(to));
    else global.set(from.toUpperCase(), target(to));
  }
  const pick = (rgb, layer) => {
    const hex = toHex(rgb);
    const hit = (layer != null && scoped.get(`L${layer}${hex}`)) || global.get(hex);
    if (!hit) throw new Error(`no mapping for ${hex}${layer != null ? ` (layer ${layer})` : ""}`);
    return rgb.length > 3 ? [...hit, ...rgb.slice(3)] : hit;
  };
  const colour = (prop, layer) => {
    if (prop.a) for (const kf of prop.k) { if (kf.s) kf.s = pick(kf.s, layer); if (kf.e) kf.e = pick(kf.e, layer); }
    else prop.k = pick(prop.k, layer);
  };
  const stops = (arr, n) => {
    if (!gradient) throw new Error("gradient found but no gradient mapping");
    for (let i = 0; i < n; i++) arr.splice(i * 4 + 1, 3, ...gradient);
  };
  const walk = (node, layer) => {
    if (Array.isArray(node)) return node.forEach((x) => walk(x, layer));
    if (!node || typeof node !== "object") return;
    if ((node.ty === "fl" || node.ty === "st") && node.c) colour(node.c, layer);
    if ((node.ty === "gf" || node.ty === "gs") && node.g) {
      const n = node.g.p;
      if (node.g.k.a) for (const kf of node.g.k.k) { if (kf.s) stops(kf.s, n); if (kf.e) stops(kf.e, n); }
      else stops(node.g.k.k, n);
    }
    for (const v of Object.values(node)) walk(v, layer);
  };
  for (const l of anim.layers) {
    if (l.ty === 1) l.sc = toHex(pick(toRgb(l.sc), l.ind)).toLowerCase(); // solid layer
    walk(l.shapes, l.ind);
  }
  for (const a of anim.assets ?? []) if (a.layers) for (const l of a.layers) {
    if (l.ty === 1) l.sc = toHex(pick(toRgb(l.sc), null)).toLowerCase();
    walk(l.shapes, null);
  }
}

/* ------------------------------------------------------------------ structure helpers */
function check(anim) {
  const all = [...anim.layers, ...(anim.assets ?? []).flatMap((a) => a.layers ?? [])];
  const bad = [];
  if (all.some((l) => l.ty === 5) || anim.chars?.length || anim.fonts?.list?.length) bad.push("text/fonts");
  if (all.some((l) => l.ty === 2) || (anim.assets ?? []).some((a) => a.p && !a.layers)) bad.push("images");
  let expr = false;
  (function walk(n) {
    if (Array.isArray(n)) return n.forEach(walk);
    if (!n || typeof n !== "object") return;
    if (typeof n.x === "string" && ("k" in n || "a" in n)) expr = true;
    for (const v of Object.values(n)) walk(v);
  })(anim);
  if (expr) bad.push("expressions");
  if (bad.length) throw new Error(`refused: ${bad.join(", ")}`);
}

function scaleLayer(anim, ind, pct) {
  const l = anim.layers.find((x) => x.ind === ind);
  if (!l) throw new Error(`no layer ${ind}`);
  const f = (v) => (v ? [v[0] * pct / 100, v[1] * pct / 100, ...v.slice(2)] : v);
  const s = l.ks.s;
  if (s.a) for (const kf of s.k) { kf.s = f(kf.s); if (kf.e) kf.e = f(kf.e); }
  else s.k = f(s.k);
}

function crop(anim, [x, y, w, h]) {
  const id = "crop";
  anim.assets = [...(anim.assets ?? []), { id, layers: anim.layers }];
  const still = (k) => ({ a: 0, k });
  anim.layers = [{
    ddd: 0, ind: 1, ty: 0, nm: "crop", refId: id, sr: 1, ao: 0, bm: 0, st: 0, ip: anim.ip, op: anim.op, w: anim.w, h: anim.h,
    ks: { o: still(100), r: still(0), p: still([-x, -y, 0]), a: still([0, 0, 0]), s: still([100, 100, 100]) },
  }];
  anim.w = w;
  anim.h = h;
}

function lastKeyframe(anim) {
  let max = anim.ip;
  (function walk(n) {
    if (Array.isArray(n)) return n.forEach(walk);
    if (!n || typeof n !== "object") return;
    if (typeof n.t === "number" && ("s" in n || "e" in n || "i" in n)) max = Math.max(max, n.t);
    for (const v of Object.values(n)) walk(v);
  })(anim.layers);
  return Math.ceil(max) + 1;
}

const round = (_k, v) => (typeof v === "number" && !Number.isInteger(v) ? Math.round(v * 1000) / 1000 : v);

function build(input, output, job) {
  const anim = JSON.parse(readFileSync(input, "utf8"));
  check(anim);
  if (job.drop?.length) anim.layers = anim.layers.filter((l) => !job.drop.includes(l.ind));
  recolour(anim, job.map);
  if (job.scale) scaleLayer(anim, ...job.scale);
  if (job.trim) anim.op = Math.min(anim.op, lastKeyframe(anim));
  if (job.crop) crop(anim, job.crop);
  delete anim.meta;
  const text = JSON.stringify(anim, round);
  writeFileSync(output, text + "\n");
  const secs = ((anim.op - anim.ip) / anim.fr).toFixed(2);
  console.log(`${output.replace(ROOT, ".")}: ${(text.length / 1024).toFixed(1)} KB, ${anim.w}x${anim.h}, ${secs} s`);
}

/* ------------------------------------------------------------------ CLI */
const argv = process.argv.slice(2);
if (!argv.length) {
  for (const job of JOBS) build(resolve(ROOT, `scripts/lottie-src/${job.out}.src.json`), resolve(ROOT, `frontend/public/lottie/${job.out}.json`), job);
} else {
  const [input, output, ...rest] = argv;
  const opt = (name) => { const i = rest.indexOf(`--${name}`); return i < 0 ? undefined : rest[i + 1] ?? ""; };
  if (!input || !output || !opt("map")) {
    console.error('usage: node scripts/lottie-recolor.mjs in.json out.json --map "#RRGGBB=accent,..." [--drop 9] [--scale 6:60] [--crop x,y,w,h] [--trim]');
    process.exit(1);
  }
  const map = Object.fromEntries(opt("map").split(",").map((p) => p.split("=").map((s) => s.trim())));
  build(resolve(input), resolve(output), {
    map,
    drop: opt("drop")?.split(",").map(Number),
    scale: opt("scale")?.split(":").map(Number),
    crop: opt("crop")?.split(",").map(Number),
    trim: rest.includes("--trim"),
  });
}
