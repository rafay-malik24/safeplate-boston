/* 32 Camera scroll · after La boîte à slides (REF-G3, Sparkk + Evan Fasquelle; Awwwards SOTD + Developer
   Award 2026). Idea 6: how Boston's kitchens are doing. A sticky three.js stage: a low-poly city grid of
   extruded tiles whose heights are the mock roster's inspections binned by block (one InstancedMesh), a
   faint street plane and a full-screen ground shader (3 draw calls). The camera is a pure
   function of scroll through the 9 measured stations, (0, 80, 1) straight down → (0, 38.9, 58.9) →
   (0, 35, 55) → (−20, 22, 33) → a late dive to street level (−5, −3, −20), with the measured hold-then-
   dive in the 7th leg (12,079 → 12,600 px of 14,400). Three full-screen colour wipes run linear in
   scroll at the measured spans (0–2,150, 5,670–6,800, 9,900–10,800 px) with a curved front,
   curve = 0.2986 × (1 − t); the city is shaded in the ground's own ink, so each wipe re-inks the city as
   it passes. Grounds: accent ground (--lime-ground, never a wall of bright lime) → page → ink (inverted;
   in a duotone such as D1 the ink is the accent itself, so this one is the accent ground again) → page. Smoothing: the lab's Lenis (lerp 0.1 ≈ τ 165 ms, as measured); without Lenis the camera
   eases itself with τ = 165 ms. Four short captions arrive at stations. Phones (as the reference): no
   scene, one full-screen quad (1 draw call) with the same wipes over a plan view of the same tiles.
   Reduced motion / no WebGL / Save-Data: one designed still. Written from scratch; no code, models,
   shader source or copy from the reference. */
(function () {
  "use strict";
  const h = LAB.h;

  /* measured (REF-G3) */
  const STATIONS = [[0, 80, 1], [0, 63.3, 25.1], [0, 38.9, 58.9], [0, 35, 55], [-4.2, 24.4, 34.6], [-12.8, 23.1, 33.7], [-20, 22, 33], [-7.6, 1.4, -10.8], [-5, -3, -20]];
  // look-at points (inferred): straight down at first, then ~33° down (clipping-plane normal (0,1,0) → (0,0.548,−0.837)), then along the avenue
  const TARGETS = [[0, -6, 0], [0, -6, -10], [0, -6, -10], [0, -6, -8], [-3, -6, -12], [-8, -6, -12], [-10, -6, -12], [-7, -2, -45], [-6, 4, -60]];
  const WIPES = [[0, 2150 / 14400], [5670 / 14400, 6800 / 14400], [9900 / 14400, 10800 / 14400]];
  const CURVE = 0.2986;
  const DIVE = { seg: 6, hold: (12079 - 10800) / 1800 };   // the 7th leg holds, then dives in ~520 px
  const TAU = 0.165;                                         // s
  const GROUND = -6, PITCH = 3, TILE = 2.6, NX = 29, NZ = 28, X0 = -42, Z0 = -45;
  const AVENUE = [-13.5, -1.5];                              // the street the camera dives into
  const NARROW = 700;

  const S = LAB.copy.stats;
  const fmt = (n) => Number(n).toLocaleString("en-US");
  const IDEA = LAB.copy.ideas[6];
  // caption windows in progress units (in, out); D stays
  const CAP = { a: [0, 0.055], b: [0.17, 0.335], c: [0.49, 0.635], d: [0.78, 2] };

  /* ---------- camera path: monotone cubic per axis through the stations (no overshoot) ---------- */
  function monotone(ys) {
    const n = ys.length - 1, hh = 1 / n;
    const d = [], m = new Array(n + 1);
    for (let k = 0; k < n; k++) d.push((ys[k + 1] - ys[k]) / hh);
    m[0] = d[0]; m[n] = d[n - 1];
    for (let k = 1; k < n; k++) m[k] = d[k - 1] * d[k] <= 0 ? 0 : (d[k - 1] + d[k]) / 2;
    for (let k = 0; k < n; k++) {
      if (d[k] === 0) { m[k] = m[k + 1] = 0; continue; }
      const a = m[k] / d[k], b = m[k + 1] / d[k], s = a * a + b * b;
      if (s > 9) { const t = 3 / Math.sqrt(s); m[k] = t * a * d[k]; m[k + 1] = t * b * d[k]; }
    }
    return (u) => {
      const x = Math.max(0, Math.min(1, u)) * n;
      const k = Math.min(n - 1, Math.floor(x));
      const s = x - k, s2 = s * s, s3 = s2 * s;
      return (2 * s3 - 3 * s2 + 1) * ys[k] + (s3 - 2 * s2 + s) * hh * m[k] + (-2 * s3 + 3 * s2) * ys[k + 1] + (s3 - s2) * hh * m[k + 1];
    };
  }
  const axis = (list, i) => monotone(list.map((p) => p[i]));
  const PX = [0, 1, 2].map((i) => axis(STATIONS, i)), TX = [0, 1, 2].map((i) => axis(TARGETS, i));
  function pathU(p) {
    // progress → path parameter, with the measured hold-then-dive inside leg 7
    const n = STATIONS.length - 1, x = Math.max(0, Math.min(1, p)) * n, k = Math.floor(x), s = x - k;
    if (k !== DIVE.seg) return p;
    const s2 = s < DIVE.hold ? 0 : (s - DIVE.hold) / (1 - DIVE.hold);
    return (k + s2) / n;
  }
  function camAt(p, pos, tgt) {
    const u = pathU(p);
    for (let i = 0; i < 3; i++) { pos[i] = PX[i](u); tgt[i] = TX[i](u); }
  }
  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const wipeT = (p) => WIPES.map(([a, b]) => clamp01((p - a) / (b - a)));
  /* which ground (0–3) covers a point (x, y in 0–1, y up), same front as the shader (without its ripple) */
  function groundIndex(x, y, ts) {
    let g = 0;
    ts.forEach((t, i) => {
      if (t <= 0) return;
      const c = CURVE * (1 - t), b = 1 - (2 * x - 1) * (2 * x - 1);
      if (t >= 1 || y < t * (1 + c) + c * (b - 1)) g = i + 1;
    });
    return g;
  }

  /* ---------- GLSL ---------- */
  const GROUND_GLSL = `
uniform vec2 uRes;
uniform float uTime;
uniform vec3 uT;
uniform vec3 uG[4];
uniform vec3 uK[4];
uniform vec4 uHoles[4];
uniform float uHoleW[4];
float wipeFront(float x, float t) {
  float c = ${CURVE.toFixed(4)} * (1.0 - t);
  float b = 1.0 - (2.0 * x - 1.0) * (2.0 * x - 1.0);
  return t * (1.0 + c) + c * (b - 1.0) + c * 0.035 * sin(x * 7.0 + uTime * 0.9);
}
float covered(vec2 uv, float t) {
  float aa = 1.2 / uRes.y;
  float m = 1.0 - smoothstep(-aa, aa, uv.y - wipeFront(uv.x, t));
  return mix(m, 1.0, step(0.9999, t)) * step(0.0001, t);
}
void groundAt(vec2 uv, out vec3 g, out vec3 k) {
  g = uG[0]; k = uK[0];
  float m = covered(uv, uT.x); g = mix(g, uG[1], m); k = mix(k, uK[1], m);
  m = covered(uv, uT.y); g = mix(g, uG[2], m); k = mix(k, uK[2], m);
  m = covered(uv, uT.z); g = mix(g, uG[3], m); k = mix(k, uK[3], m);
}
float holes(vec2 fc) {
  float v = 1.0;
  for (int i = 0; i < 4; i++) {
    vec4 hb = uHoles[i];
    vec2 q = abs(fc - hb.xy) - hb.zw;
    float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
    v *= mix(1.0 - 0.82 * uHoleW[i], 1.0, smoothstep(0.0, 110.0 * uRes.y / 900.0, d));
  }
  return v;
}`;

  const BG_VERT = `void main() { gl_Position = vec4(position.xy, 0.9999, 1.0); }`;
  const BG_FRAG = GROUND_GLSL + `
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec3 g, k; groundAt(uv, g, k);
  float wave = 0.5 + 0.5 * sin(uv.x * 2.6 + uv.y * 1.7 + uTime * 0.35);
  vec3 col = mix(g, k, 0.028 * (1.0 - uv.y) + 0.018 * wave);
  gl_FragColor = vec4(col, 1.0);
}`;

  const TILE_VERT = `
attribute float aH;
varying float vH; varying vec3 vN; varying float vDist; varying float vY; varying vec2 vUv;
void main() {
  vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
  vN = normal; vH = aH; vY = position.y; vUv = uv;
  vec4 mv = viewMatrix * wp; vDist = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;
  const TILE_FRAG = GROUND_GLSL + `
uniform vec2 uFog;
varying float vH; varying vec3 vN; varying float vDist; varying float vY; varying vec2 vUv;
void main() {
  float face = vN.y > 0.5 ? 1.0 : (abs(vN.x) > 0.5 ? (vN.x > 0.0 ? 0.62 : 0.42) : (vN.z > 0.0 ? 0.8 : 0.5));
  float k = mix(0.2, 1.0, pow(vH, 0.75)) * face;
  k *= mix(0.42, 1.0, vY);
  if (vN.y > 0.5) { vec2 e = min(vUv, 1.0 - vUv); k *= mix(0.6, 1.0, smoothstep(0.03, 0.09, min(e.x, e.y))); }
  k *= 1.0 - 0.9 * smoothstep(uFog.x, uFog.y, vDist);
  k *= holes(gl_FragCoord.xy);
  vec3 g, ink; groundAt(gl_FragCoord.xy / uRes, g, ink);
  gl_FragColor = vec4(mix(g, ink, k), 1.0);
}`;

  const STREET_VERT = `
varying vec3 vW; varying float vDist;
void main() { vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xyz; vec4 mv = viewMatrix * wp; vDist = -mv.z; gl_Position = projectionMatrix * mv; }`;
  const STREET_FRAG = GROUND_GLSL + `
uniform vec2 uFog;
varying vec3 vW; varying float vDist;
void main() {
  vec2 a = abs(fract(vW.xz / ${PITCH.toFixed(1)}) - 0.5);
  vec2 w = fwidth(vW.xz / ${PITCH.toFixed(1)}) * 1.2;
  vec2 l = 1.0 - smoothstep(vec2(0.0), w + 0.012, a);
  float k = 0.05 + 0.09 * max(l.x, l.y);
  k *= 1.0 - smoothstep(46.0, 66.0, max(abs(vW.x), abs(vW.z + 4.5)));
  k *= 1.0 - 0.9 * smoothstep(uFog.x, uFog.y, vDist);
  k *= holes(gl_FragCoord.xy);
  vec3 g, ink; groundAt(gl_FragCoord.xy / uRes, g, ink);
  gl_FragColor = vec4(mix(g, ink, k), 1.0);
}`;

  /* phones: one quad, the same wipes over a plan view of the tiles */
  const PLAN_FRAG = GROUND_GLSL + `
uniform sampler2D uTiles;
uniform vec2 uCenter;
uniform float uHalf;
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec3 g, ink; groundAt(uv, g, ink);
  vec2 w = uCenter + (uv - 0.5) * vec2(uRes.x / uRes.y, -1.0) * 2.0 * uHalf;
  vec2 c = (w - vec2(${X0.toFixed(1)}, ${Z0.toFixed(1)})) / ${PITCH.toFixed(1)};
  vec2 cell = floor(c + 0.5), loc = c - cell;
  float inGrid = step(0.0, cell.x) * step(cell.x, ${(NX - 1).toFixed(1)}) * step(0.0, cell.y) * step(cell.y, ${(NZ - 1).toFixed(1)});
  float hgt = texture2D(uTiles, (cell + 0.5) / vec2(${NX.toFixed(1)}, ${NZ.toFixed(1)})).r * inGrid;
  float aa = 2.0 * uHalf / uRes.y / ${PITCH.toFixed(1)};
  float sq = 1.0 - smoothstep(${(TILE / PITCH / 2).toFixed(3)} - aa, ${(TILE / PITCH / 2).toFixed(3)}, max(abs(loc.x), abs(loc.y)));
  float k = sq * step(0.001, hgt) * (0.12 + 0.62 * pow(hgt, 0.75));
  float wave = 0.5 + 0.5 * sin(uv.x * 2.6 + uv.y * 1.7 + uTime * 0.35);
  k = k * holes(gl_FragCoord.xy) + 0.028 * (1.0 - uv.y) + 0.018 * wave;
  gl_FragColor = vec4(mix(g, ink, k), 1.0);
}`;

  const CSS = `
.fx32{position:relative;height:100%;color:var(--ink)}
.fx32-screen{position:sticky;top:0;height:var(--stage-h);overflow:hidden;background:var(--bg);container-type:size}
.fx32-canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.fx32-top{position:absolute;z-index:3;top:clamp(16px,2.4cqw,34px);left:var(--gutter);right:var(--gutter);display:flex;justify-content:space-between;align-items:baseline;gap:4px 24px;pointer-events:none}
.fx32-top .lab-label{color:inherit}
.fx32-top p:last-child{opacity:.78}
.fx32-caps{position:absolute;inset:0;z-index:2;pointer-events:none}
.fx32-cap{position:absolute;display:grid;gap:clamp(8px,1cqw,14px);will-change:transform,opacity}
.fx32-cap--a{left:var(--gutter);bottom:clamp(28px,6cqh,64px);max-width:min(70%,1000px)}
.fx32-cap--b,.fx32-cap--d{left:var(--gutter)}
.fx32-cap--b{top:50%;translate:0 -45%}
.fx32-cap--c{right:var(--gutter);top:50%;translate:0 -45%;text-align:right;justify-items:end}
.fx32-cap--d{bottom:clamp(28px,6cqh,64px)}
.fx32-mask{display:block;overflow:clip;padding-bottom:.1em;margin-bottom:-.1em}
.fx32-mask>span{display:block}
.fx32-h{margin:0;font-size:clamp(3rem,7.2cqw,8rem);max-width:12ch;text-wrap:balance}
.fx32-big{margin:0;font-size:clamp(4.5rem,11.5cqw,12rem);line-height:.86;font-variant-numeric:lining-nums}
.fx32-lbl{margin:0;font-size:clamp(19px,1.9cqw,28px);line-height:1.15}
.fx32-note{margin:0;max-width:32ch;color:inherit;opacity:.82}
.fx32 .is-g0,.fx32.is-duo .is-g2{color:var(--on-lime-ground)}
.fx32 .is-g1,.fx32 .is-g3{color:var(--ink)}
.fx32 .is-g2{color:var(--bg)}
.fx32.is-static .fx32-screen{background:var(--bg)}
.fx32.is-static .fx32-caps{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-template-rows:1fr auto;gap:28px clamp(24px,3cqw,48px);padding:calc(clamp(16px,2.4cqw,34px) + 44px) var(--gutter) clamp(24px,4.5cqh,52px);align-items:end}
.fx32.is-static .fx32-cap{position:relative;inset:auto;translate:none;text-align:left;justify-items:start;color:var(--ink)}
.fx32.is-static .fx32-cap--a{grid-column:1/-1;align-self:start;max-width:none}
.fx32.is-static .fx32-big{font-size:clamp(3.2rem,6.4cqw,6.4rem)}
.fx32.is-static .fx32-lbl{font-size:clamp(17px,1.5cqw,22px)}
@container (max-width: 699px){
  .fx32-top{flex-direction:column;gap:4px}
  .fx32-cap{left:var(--gutter) !important;right:var(--gutter);top:auto !important;bottom:clamp(22px,4.5cqh,44px) !important;translate:none !important;text-align:left !important;justify-items:start !important}
  .fx32-h{font-size:clamp(2.5rem,12cqw,3.6rem)}
  .fx32-big{font-size:clamp(4.2rem,25cqw,7rem)}
  .fx32-lbl{font-size:20px}
  .fx32.is-static .fx32-caps{grid-template-columns:1fr;grid-template-rows:1fr repeat(3,auto);gap:18px;padding-top:96px}
  .fx32.is-static .fx32-cap{bottom:auto !important}
  .fx32.is-static .fx32-big{font-size:clamp(2.6rem,13cqw,3.6rem)}
  .fx32.is-static .fx32-note{display:none}
}`;

  const hex = (s) => { s = String(s).trim().replace("#", ""); if (s.length === 3) s = s.replace(/./g, "$&$&"); const v = parseInt(s, 16) || 0; return [(v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255]; };

  /* tiles: every block on a 29 × 28 grid minus the avenue and cross streets; height = the mock
     roster's inspections binned by position (each place: its visits, a little spill to its neighbours) */
  function cityData() {
    const tiles = [];
    const idx = new Int32Array(NX * NZ).fill(-1);
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const x = X0 + i * PITCH, z = Z0 + j * PITCH;
      if (x > AVENUE[0] && x < AVENUE[1]) continue;
      if (j % 5 === 4 && Math.abs(x) > 2) continue;           // cross streets
      if (i % 6 === 5 && i > 8) continue;
      idx[j * NX + i] = tiles.length;
      tiles.push({ i, j, x, z, v: 0 });
    }
    const near = (x, z) => {
      let best = -1, bd = 1e9;
      const ci = Math.round((x - X0) / PITCH), cj = Math.round((z - Z0) / PITCH);
      for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) {
        const ii = ci + di, jj = cj + dj;
        if (ii < 0 || jj < 0 || ii >= NX || jj >= NZ) continue;
        const t = idx[jj * NX + ii];
        if (t < 0) continue;
        const d = (tiles[t].x - x) ** 2 + (tiles[t].z - z) ** 2;
        if (d < bd) { bd = d; best = t; }
      }
      return best;
    };
    const lng0 = -71.172, lng1 = -71.028, lat0 = 42.288, lat1 = 42.386;
    for (const p of LAB.mock.places(360)) {
      // east–west across, north up; then the map turns a quarter (north → west) so the dense core
      // (Downtown, Back Bay, North End) lines the avenue the camera ends in
      const ex = X0 + ((p.lng - lng0) / (lng1 - lng0)) * (NX - 1) * PITCH;
      const ez = Z0 + (1 - (p.lat - lat0) / (lat1 - lat0)) * (NZ - 1) * PITCH;
      const x = ez + 10.4, z = -ex - 13.4;
      const visits = 1 + (p.result === "pass" ? 0 : p.result === "conditional" ? 1 : 2) + (p.violations > 3 ? 1 : 0);
      const t = near(x, z);
      if (t < 0) continue;
      tiles[t].v += visits;
      const T = tiles[t];
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const ii = T.i + di, jj = T.j + dj;
        if (ii < 0 || jj < 0 || ii >= NX || jj >= NZ) continue;
        const n = idx[jj * NX + ii];
        if (n >= 0) tiles[n].v += visits * 0.3;
      }
    }
    const vmax = Math.max(...tiles.map((t) => t.v)) || 1;
    const r = LAB.mock.rng(3206);
    for (const t of tiles) {
      t.n = t.v > 0 ? Math.pow(t.v / vmax, 0.8) : 0;
      t.h = t.v > 0 ? 0.45 + 13.5 * t.n : 0.22 + 0.45 * r();
    }
    return { tiles, idx };
  }

  LAB.register({
    id: "32",
    slug: "camera-scroll",
    name: "Camera scroll",
    category: "scroll",
    idea: 6,
    inspiredBy: {
      site: "La boîte à slides", designer: "Sparkk + Evan Fasquelle", award: "Awwwards SOTD + Developer Award", year: 2026, url: "https://laboiteaslides.fr/",
      effect: "a three.js camera flies through scroll-mapped stations while full-screen colour wipes with a curved edge run linear in scroll; phones get a single gradient quad",
      measured: "camera stations every 1,800 of 14,400 px: (0, 80, 1) → (0, 63.3, 25.1) → (0, 38.9, 58.9) → (0, 35, 55) → (−4.2, 24.4, 34.6) → (−12.8, 23.1, 33.7) → (−20, 22, 33) → (−7.6, 1.4, −10.8) → (−5, −3, −20), hold until 12,079 px then dive (~0.096 units/px); wipes linear at 0–2,150, 5,670–6,800, 9,900–10,800 px, curve = 0.2986 × (1 − t); Lenis smoothing τ ≈ 165 ms; 18 draw calls desktop, 1 on phones (DPR ≤ 1.5)",
    },
    scroll: true,
    frame: "page",
    height: 7,
    reducedHeight: 1,
    reducedProgress: false,
    previewDuration: 6,
    webgl: true,
    async mount(root, ctx) {
      const reduced = ctx.reducedMotion;
      const preview = ctx.mode === "preview";
      const saveData = !!(navigator.connection && navigator.connection.saveData);

      /* ---------- DOM ---------- */
      const canvas = h("canvas", { class: "fx32-canvas", "aria-hidden": "true" });
      const line = (cls, text, tag) => h(tag || "p", { class: cls }, h("span", { class: "fx32-mask" }, h("span", null, text)));
      const capA = h("div", { class: "fx32-cap fx32-cap--a is-g0" },
        h("h3", { class: "fx32-h lab-display" }, h("span", { class: "fx32-mask" }, h("span", null, IDEA.headline))));
      const capB = h("div", { class: "fx32-cap fx32-cap--b is-g1" },
        line("fx32-big lab-display", fmt(S.inspectionsLastYear)), line("fx32-lbl", "inspections this year"),
        line("fx32-note lab-label", "Each tile is a few blocks; its height is how many visits it had."));
      const capC = h("div", { class: "fx32-cap fx32-cap--c is-g2" },
        line("fx32-big lab-display", Math.round(S.passRate * 100) + "%"), line("fx32-lbl", "passed on the day"),
        line("fx32-note lab-label", "Routine inspections with a pass result, January to November."));
      const capD = h("div", { class: "fx32-cap fx32-cap--d is-g3" },
        line("fx32-big lab-display", String(S.neighborhoods)), line("fx32-lbl", "neighborhoods, block by block"),
        line("fx32-note lab-label", LAB.copy.credit));
      const caps = { a: capA, b: capB, c: capC, d: capD };
      const topL = h("p", { class: "lab-label is-g0" }, "Idea 6 · " + IDEA.short);
      const topR = h("p", { class: "lab-label is-g0" }, "Mock counts · as of " + LAB.copy.asOf);
      const screen = h("div", { class: "fx32-screen" },
        canvas,
        h("p", { class: "sr-only" }, "A 3D map of Boston's blocks, flown over as you scroll. Each block's height is its mock number of inspections this year."),
        h("div", { class: "fx32-top" }, topL, topR),
        h("div", { class: "fx32-caps" }, capA, capB, capC, capD));
      const wrap = h("div", { class: "fx32" }, h("style", null, CSS), screen);
      root.append(wrap);
      // duotone palettes (ink = accent, e.g. D1): the inverted ground would be a wall of accent, so it
      // takes the accent ground instead (read at mount; the palette switcher remounts)
      const tok0 = (n) => getComputedStyle(wrap).getPropertyValue(n).trim().toLowerCase();
      const duo = tok0("--ink") === tok0("--lime");
      wrap.classList.toggle("is-duo", duo);

      const narrow = (screen.clientWidth || root.clientWidth || 1440) < NARROW;
      let staticMode = reduced || saveData;

      function setStatic() {
        staticMode = true;
        wrap.classList.add("is-static");
        [topL, topR].forEach((el) => { el.className = "lab-label"; });
        topL.style.color = "var(--ink)";
        Object.values(caps).forEach((c) => c.classList.remove("is-g0", "is-g2", "is-g3"));
      }
      if (staticMode) setStatic();

      /* ---------- scroll timeline: captions arrive at stations; onUpdate feeds the camera ---------- */
      let Pt = staticMode ? 0.31 : 0, P = Pt;
      let tl = null, st = null;
      const lines = (c) => Array.from(c.querySelectorAll(".fx32-mask > span"));
      if (!staticMode) {
        tl = gsap.timeline({ paused: true, defaults: { ease: "none" }, onUpdate: () => { Pt = tl.progress(); if (gl) gl.kick(); paintLabels(); } });
        tl.to({}, { duration: 1 }, 0);
        tl.to(capA, { autoAlpha: 0, y: -48, duration: 0.045, ease: "power1.in" }, CAP.a[1]);
        for (const k of ["b", "c", "d"]) {
          const c = caps[k], [pin, pout] = CAP[k];
          tl.fromTo(c, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.004 }, pin);
          tl.fromTo(lines(c), { yPercent: 110 }, { yPercent: 0, duration: 0.05, stagger: 0.008, ease: "power3.out" }, pin);
          if (pout < 1) tl.to(c, { autoAlpha: 0, y: -48, duration: 0.04, ease: "power1.in" }, pout);
        }
        st = ctx.scrub(tl);
      }

      /* the top labels take the ink of whatever ground sits under them */
      let lastG = [-1, -1];
      function paintLabels() {
        if (staticMode) return;
        const ts = wipeT(P);
        [topL, topR].forEach((el, i) => {
          const g = groundIndex(i ? 0.92 : 0.08, 0.96, ts);
          if (g !== lastG[i]) { el.className = "lab-label is-g" + g; lastG[i] = g; }
        });
      }

      /* caption visibility per progress (for the dimmed hole under each caption) */
      function capW(p) {
        const ramp = (a, b) => clamp01((p - a) / (b - a));
        return [
          staticMode ? 1 : 1 - ramp(CAP.a[1], CAP.a[1] + 0.045),
          staticMode ? 1 : ramp(CAP.b[0], CAP.b[0] + 0.03) * (1 - ramp(CAP.b[1], CAP.b[1] + 0.04)),
          staticMode ? 1 : ramp(CAP.c[0], CAP.c[0] + 0.03) * (1 - ramp(CAP.c[1], CAP.c[1] + 0.04)),
          staticMode ? 1 : ramp(CAP.d[0], CAP.d[0] + 0.03),
        ];
      }

      /* ---------- WebGL ---------- */
      let gl = null;
      const api = { progress(p) { if (tl) tl.progress(p); }, destroy() {} };
      if (saveData) { canvas.remove(); return api; }

      let renderer = null;
      const disposables = [];
      try {
        const THREE = await LAB.three;
        if (ctx.signal.aborted) return { destroy() {} };
        const css = getComputedStyle(wrap);
        const tok = (n) => css.getPropertyValue(n).trim();
        const v3 = (n) => new THREE.Vector3().fromArray(hex(tok(n)));
        // grounds and their inks: accent ground → page → ink (inverted; accent ground in a duotone) → page
        const G = [v3("--lime-ground"), v3("--bg"), duo ? v3("--lime-ground") : v3("--ink"), v3("--bg")];
        const K = [v3("--on-lime-ground"), v3("--ink"), duo ? v3("--on-lime-ground") : v3("--bg"), v3("--ink")];
        if (staticMode) { G.fill(G[1]); K.fill(K[1]); }

        let W = screen.clientWidth || 1, H = screen.clientHeight || 1;
        const PR = preview ? Math.max(0.5, Math.min(1.5, (window.devicePixelRatio || 1) * (ctx.scale || 1))) : Math.min(window.devicePixelRatio || 1, narrow ? 1 : 1.5);
        renderer = new THREE.WebGLRenderer({ canvas, antialias: !narrow, alpha: false, powerPreference: "high-performance" });
        renderer.setPixelRatio(PR);
        renderer.setSize(W, H, false);
        renderer.setClearColor(0x000000, 1);

        const holes = [0, 1, 2, 3].map(() => new THREE.Vector4(-1e4, -1e4, 0, 0));
        const common = {
          uRes: { value: new THREE.Vector2(W * PR, H * PR) }, uTime: { value: 0 }, uT: { value: new THREE.Vector3() },
          uG: { value: G }, uK: { value: K }, uHoles: { value: holes }, uHoleW: { value: [0, 0, 0, 0] },
        };
        const mat = (vs, fs, extra, opts) => {
          const m = new THREE.ShaderMaterial(Object.assign({ vertexShader: vs, fragmentShader: fs, uniforms: Object.assign({}, common, extra || {}) }, opts || {}));
          disposables.push(m);
          return m;
        };
        const geo = (g) => { disposables.push(g); return g; };

        const scene = new THREE.Scene();
        const cam = new THREE.PerspectiveCamera(40, W / H, 0.4, 420);
        const city = cityData();
        const fog = { value: new THREE.Vector2(55, 190) };

        // background (ground + wipes): drawn first, never depth-tested
        const bgQuad = new THREE.Mesh(geo(new THREE.PlaneGeometry(2, 2)), mat(BG_VERT, narrow ? PLAN_FRAG : BG_FRAG, narrow ? { uTiles: { value: null }, uCenter: { value: new THREE.Vector2() }, uHalf: { value: 40 } } : null, { depthTest: false, depthWrite: false }));
        bgQuad.frustumCulled = false;
        bgQuad.renderOrder = -1;
        scene.add(bgQuad);

        if (narrow) {
          // plan view data: tile heights in a 29 × 28 texture (0 = street)
          const data = new Uint8Array(NX * NZ * 4);
          for (const t of city.tiles) { const o = (t.j * NX + t.i) * 4; data[o] = Math.max(1, Math.round((t.v > 0 ? 0.25 + 0.75 * t.n : 0.08) * 255)); data[o + 3] = 255; }
          const tex = new THREE.DataTexture(data, NX, NZ, THREE.RGBAFormat);
          tex.magFilter = tex.minFilter = THREE.NearestFilter;
          tex.needsUpdate = true;
          disposables.push(tex);
          bgQuad.material.uniforms.uTiles.value = tex;
        } else {
          // tiles: one instanced draw
          const box = geo(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0));
          const n = city.tiles.length;
          const aH = new Float32Array(n);
          const tiles = new THREE.InstancedMesh(box, mat(TILE_VERT, TILE_FRAG, { uFog: fog }), n);
          const m4 = new THREE.Matrix4();
          city.tiles.forEach((t, k) => {
            m4.makeScale(TILE, t.h, TILE).setPosition(t.x, GROUND, t.z);
            tiles.setMatrixAt(k, m4);
            aH[k] = t.v > 0 ? 0.25 + 0.75 * t.n : 0.06;
          });
          box.setAttribute("aH", new THREE.InstancedBufferAttribute(aH, 1));
          tiles.computeBoundingSphere();
          scene.add(tiles);
          // the street plane
          const street = new THREE.Mesh(geo(new THREE.PlaneGeometry(220, 220).rotateX(-Math.PI / 2)), mat(STREET_VERT, STREET_FRAG, { uFog: fog }));
          street.position.set(0, GROUND - 0.01, -4.5);
          scene.add(street);
        }

        /* holes: a dimmed patch of the city under each caption, so the words always read */
        const capEls = [capA, capB, capC, capD];
        function measureHoles() {
          const r = screen.getBoundingClientRect();
          const kx = (W * PR) / (r.width || 1), ky = (H * PR) / (r.height || 1);
          capEls.forEach((el, i) => {
            const b = el.getBoundingClientRect();
            if (!b.width) { holes[i].set(-1e4, -1e4, 0, 0); return; }
            const cx = (b.left + b.width / 2 - r.left) * kx, cy = (r.bottom - (b.top + b.height / 2)) * ky;
            holes[i].set(cx, cy, (b.width / 2) * kx, (b.height / 2) * ky);
          });
        }

        const pos = [0, 0, 0], tgt = [0, 0, 0];
        function frameState(dt) {
          if (!staticMode) {
            const smooth = !preview && !LAB.lenis;
            P = smooth && dt > 0 ? P + (Pt - P) * (1 - Math.exp(-dt / TAU)) : Pt;
            if (Math.abs(Pt - P) < 1e-5) P = Pt;
          }
          const ts = staticMode ? [1, 0, 0] : wipeT(P);
          common.uT.value.set(ts[0], ts[1], ts[2]);
          const hw = capW(P), hv = common.uHoleW.value;
          for (let i = 0; i < 4; i++) hv[i] = hw[i];
          camAt(P, pos, tgt);
          if (narrow) {
            const u = bgQuad.material.uniforms;
            const cx = (pos[0] + tgt[0]) / 2, cz = (pos[2] + tgt[2]) / 2;
            u.uCenter.value.set(Math.max(-40, Math.min(40, cx)), Math.max(-44, Math.min(34, cz)));
            u.uHalf.value = Math.max(17, (pos[1] - GROUND) * 0.55);
          } else {
            cam.position.set(pos[0], pos[1], pos[2]);
            cam.lookAt(tgt[0], tgt[1], tgt[2]);
          }
          paintLabels();
        }

        let raf = 0, last = 0, visible = false, frames = 0;
        const draw = () => {
          renderer.render(scene, cam);
          if (++frames % 30 === 1) canvas.dataset.drawCalls = String(renderer.info.render.calls);
        };
        const frame = (t) => {
          raf = 0;
          if (ctx.signal.aborted) return;
          const dt = last ? Math.min(0.1, (t - last) / 1000) : 0;
          last = t;
          common.uTime.value += dt;
          frameState(dt);
          draw();
          schedule();
        };
        const schedule = () => { if (!raf && !staticMode && visible && !ctx.paused && !ctx.signal.aborted) raf = requestAnimationFrame(frame); };
        gl = { kick() { if (staticMode) return; last = 0; schedule(); } };
        const offPause = ctx.onPause((p) => { if (p) { cancelAnimationFrame(raf); raf = 0; } else gl.kick(); });
        const io = new IntersectionObserver((en) => {
          visible = en[en.length - 1].isIntersecting;
          if (!visible) { cancelAnimationFrame(raf); raf = 0; } else gl.kick();
        });
        io.observe(screen);
        const still = () => { measureHoles(); frameState(0); draw(); };
        const ro = new ResizeObserver(() => {
          W = screen.clientWidth || 1; H = screen.clientHeight || 1;
          renderer.setSize(W, H, false);
          common.uRes.value.set(W * PR, H * PR);
          cam.aspect = W / H; cam.updateProjectionMatrix();
          still();
        });
        ro.observe(screen);
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!ctx.signal.aborted) still(); });
        still();

        return {
          progress(p) { if (tl) tl.progress(p); },
          destroy() {
            cancelAnimationFrame(raf);
            io.disconnect(); ro.disconnect(); offPause();
            disposables.forEach((d) => d.dispose());
            renderer.dispose(); renderer.forceContextLoss();
          },
        };
      } catch (err) {
        console.warn("[32] WebGL unavailable, showing the still:", err && err.message);
        disposables.forEach((d) => { try { d.dispose(); } catch (e) { /* gone */ } });
        if (renderer) { renderer.dispose(); renderer.forceContextLoss(); }
        canvas.remove();
        if (st) st.kill();
        if (tl) { tl.kill(); tl = null; }
        gsap.set([capA, capB, capC, capD, ...Object.values(caps).flatMap(lines)], { clearProps: "transform,opacity,visibility" });
        setStatic();
        return api;
      }
    },
  });
})();
