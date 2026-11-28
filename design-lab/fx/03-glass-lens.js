/* 03 · Glass lens. After Lando Norris (OFF+BRAND, Site of the Year 2025): a glass and wireframe
   object over a topographic ground; a soft round lens, eased far behind the pointer, reveals the
   "full" version underneath; past a scroll threshold the object fades in ~224 ms and the hero frame
   insets into a card over outline marquee type. For SafePlate the object is a procedural cloche
   (three.js lathe geometry, no model) and the lens looks under the lid: a full plate of chowder.
   Shaders and JS written from scratch; numbers from research/traces/REF-H04. */
(function () {
  "use strict";
  const h = LAB.h;

  /* Measured (REF-H04 hero-desktop/mobile analysis.json + catalog). */
  const M = {
    follow: 0.45,          // pointer lerp ~0.04 per frame at 60 Hz: time constant ~450 ms
    paceDecay: 0.6,        // uMousePace falls to ~0 within ~2 s of stopping
    lensPx: 200,           // lens radius at 1440 (observed)
    fade: 0.224,           // uOpacity + uCursorIntensity 1 -> 0, linear, threshold-triggered
    filter: 1.945,         // uFilter 0 -> 1
    speed: 0.1, detail: 3, distort: 0.5,   // background contour noise (SPEED, NOISE_DETAIL, DISTORT_INTENSITY)
  };
  CustomEase.create("fx03-filter", "M0,0 C0.55,0.25 0.35,1 1,1");   // uFilter series, fit rmse 0.014
  CustomEase.create("fx03-ui", "M0,0 C0.65,0.05 0,1 1,1");          // site UI: 750 ms cubic-bezier(0.65, 0.05, 0, 1)

  const TH = 0.1; // scroll threshold for the fade (not scrubbed)

  const CSS = `
.fx03-screen { position: sticky; top: 0; height: var(--stage-h); overflow: hidden; container-type: size; background: var(--surface-2); touch-action: pan-y; }
.fx03-poster { position: absolute; inset: 0;
  background: radial-gradient(28% 38% at 66% 52%, color-mix(in srgb, var(--lime) 22%, transparent), transparent 70%),
    repeating-radial-gradient(circle at 30% 70%, transparent 0 22px, color-mix(in srgb, var(--line) 80%, transparent) 22px 23px), var(--bg); }
/* filter: an own render surface. Without it Chromium culls the top of a scrolled WebGL canvas
   when a fixed element (the picks bar) overlaps it, measuring the visible rect upside down. */
.fx03-canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; filter: opacity(1); }
.fx03-marquee { position: absolute; inset: 0; display: grid; align-content: center; gap: 2cqh; opacity: 0; pointer-events: none; }
.fx03-row { overflow: hidden; }
.fx03-track { display: flex; width: max-content; white-space: nowrap; font-size: min(15cqh, 13cqw); line-height: 1.02; }
.fx03-track::before, .fx03-track::after { content: attr(data-text); padding-right: 0.35em; }
.fx03-row--outline .fx03-track { color: transparent; -webkit-text-stroke: 1.5px var(--lime); }
.fx03-row--solid .fx03-track { color: var(--line-strong); }
.fx03-ui { position: absolute; inset: 0; display: flex; flex-direction: column; justify-content: space-between;
  padding: clamp(18px, 4.6cqh, 48px) var(--gutter); pointer-events: none; }
.fx03-top { display: flex; justify-content: space-between; gap: 8px 24px; flex-wrap: wrap; }
.fx03-top .lab-label { color: var(--ink); opacity: 0.72; }
.fx03-bottom { display: grid; gap: clamp(12px, 2.2cqh, 24px); justify-items: start; }
.fx03-title { margin: 0; color: var(--ink); font-size: min(clamp(2.4rem, 5.6cqw, 6rem), 12cqh); max-width: 10.5ch; }
.fx03-line { margin: 0; max-width: 32ch; text-wrap: balance; font-size: clamp(15px, 1.25cqw, 19px); line-height: 1.45; color: var(--ink); }
.fx03-hint { display: inline-flex; align-items: center; gap: 10px; }
.fx03-hint::before { content: ""; width: 14px; height: 14px; border-radius: 50%; border: 1px solid currentColor; }
.fx03-caption { position: absolute; left: 0; top: 0; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
  gap: 10px 16px; opacity: 0; pointer-events: none; }
.fx03-place { display: grid; gap: 4px; min-width: 0; }
.fx03-name { margin: 0; font-weight: 600; font-size: 17px; line-height: 1.2; color: var(--ink); }
.fx03-result { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 18px; padding-top: 4px; }
.fx03-radius { position: absolute; width: 1px; height: 1px; border-radius: var(--radius); visibility: hidden; }
@container (max-aspect-ratio: 9 / 10) {
  .fx03-marquee { align-content: space-between; padding-block: 7cqh 8cqh; }
}
@container (max-width: 560px) {
  .fx03-title { max-width: 9ch; }
  .fx03-top { flex-direction: column; }
}`;

  /* ---------------------------------------------------------------- shaders */
  const NOISE = /* glsl */ `
vec3 fxHash(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.xxy + p.yxx) * p.zyx) * 2.0 - 1.0;
}
float fxNoise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  vec3 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = dot(fxHash(i), f);
  float b = dot(fxHash(i + vec3(1.0, 0.0, 0.0)), f - vec3(1.0, 0.0, 0.0));
  float c = dot(fxHash(i + vec3(0.0, 1.0, 0.0)), f - vec3(0.0, 1.0, 0.0));
  float d = dot(fxHash(i + vec3(1.0, 1.0, 0.0)), f - vec3(1.0, 1.0, 0.0));
  float e = dot(fxHash(i + vec3(0.0, 0.0, 1.0)), f - vec3(0.0, 0.0, 1.0));
  float g = dot(fxHash(i + vec3(1.0, 0.0, 1.0)), f - vec3(1.0, 0.0, 1.0));
  float k = dot(fxHash(i + vec3(0.0, 1.0, 1.0)), f - vec3(0.0, 1.0, 1.0));
  float l = dot(fxHash(i + vec3(1.0, 1.0, 1.0)), f - vec3(1.0, 1.0, 1.0));
  return mix(mix(mix(a, b, u.x), mix(c, d, u.x), u.y), mix(mix(e, g, u.x), mix(k, l, u.x), u.y), u.z);
}`;

  const SCREEN_VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.9999, 1.0); }`;

  // topographic contours: three octaves of warped noise, drawn as anti-aliased iso-lines
  const TOPO_FRAG = /* glsl */ `
uniform float uTime, uAspect, uSpeed, uDistort, uLineAmt;
uniform vec3 uBg, uLine;
varying vec2 vUv;
${NOISE}
void main() {
  vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0) * 1.5;
  float t = uTime * uSpeed;
  vec2 w = vec2(fxNoise(vec3(p * 0.8, t)), fxNoise(vec3(p * 0.8 + 7.0, t))) * uDistort;
  float n = 0.0, amp = 0.55, fr = 1.0;
  for (int i = 0; i < 3; i++) { n += amp * fxNoise(vec3((p + w) * fr, t + float(i) * 3.1)); fr *= 2.0; amp *= 0.5; }
  float lv = n * 7.0;
  float d = abs(fract(lv + 0.5) - 0.5);
  float line = 1.0 - smoothstep(0.0, fwidth(lv) * 1.3, d);
  gl_FragColor = vec4(mix(uBg, uLine, line * uLineAmt), 0.0);   // alpha 0: rtB's alpha marks the food only
}`;

  const MESH_VERT = /* glsl */ `
uniform float uCenterZ;
varying vec3 vN, vWP, vLP;
varying float vDepth;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWP = wp.xyz; vLP = position;
  vN = normalize(mat3(modelMatrix) * normal);
  vec4 vp = viewMatrix * wp;
  vDepth = vp.z - uCenterZ;
  gl_Position = projectionMatrix * vp;
}`;
  const LINE_VERT = /* glsl */ `
uniform float uCenterZ;
varying vec3 vLP;
varying float vDepth;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vLP = position;
  vec4 vp = viewMatrix * wp;
  vDepth = vp.z - uCenterZ;
  gl_Position = projectionMatrix * vp;
}`;
  // frosted glass: fresnel rim + a soft studio strip, added on top (additive)
  const GLASS_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity, uStrength;
varying vec3 vN, vWP, vLP;
varying float vDepth;
void main() {
  vec3 v = normalize(cameraPosition - vWP);
  vec3 n = normalize(vN);
  n *= sign(dot(n, v) + 1e-4);
  float ndv = max(dot(n, v), 0.0);
  float fres = pow(1.0 - ndv, 2.4);
  vec3 r = reflect(-v, n);
  float strip = smoothstep(0.78, 0.97, r.y * 0.62 - r.x * 0.5) + 0.45 * smoothstep(0.86, 0.99, r.x * 0.8 + r.y * 0.35);
  float a = (0.03 + fres * 0.5 + strip * 0.32) * uStrength * uOpacity;
  gl_FragColor = vec4(uColor * a, 1.0);
}`;
  // wireframe: brighter on the near side, a slow scan band climbing the dome
  const WIRE_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity, uScanY;
varying vec3 vLP;
varying float vDepth;
void main() {
  float front = smoothstep(-1.4, 1.1, vDepth);
  float scan = exp(-pow((vLP.y - uScanY) * 6.0, 2.0));
  float a = (0.1 + 0.5 * front) + scan * (0.25 + 0.75 * front);
  gl_FragColor = vec4(uColor * a * uOpacity, 1.0);
}`;
  // revealed plate: dark satin stoneware; lime only where the rolled rim and grazing edges catch the light
  const GLAZE_FRAG = /* glsl */ `
uniform vec3 uLo, uMid, uSheen, uLime, uHi;
varying vec3 vN, vWP, vLP;
varying float vDepth;
void main() {
  vec3 n = normalize(vN);
  vec3 v = normalize(cameraPosition - vWP);
  vec3 L = normalize(vec3(-0.45, 1.0, 0.55));
  vec3 hv = normalize(L + v);
  float dif = max(dot(n, L), 0.0);
  float nh = max(dot(n, hv), 0.0);
  float spec = pow(nh, 70.0), sheen = pow(nh, 9.0);
  float fres = pow(1.0 - max(dot(n, v), 0.0), 3.0);
  float r = length(vLP.xz);
  float lip = smoothstep(1.49, 1.575, r) * smoothstep(0.115, 0.152, vLP.y);
  vec3 col = mix(uLo, uMid, 0.3 + 0.7 * dif);
  col = mix(col, uSheen, sheen * 0.6);
  col += uLime * (lip * (0.35 + 0.6 * dif) + fres * 0.12);
  col += uHi * spec * 0.6;
  col *= mix(0.72, 1.0, smoothstep(0.96, 1.14, r));        // the well shades toward the food
  gl_FragColor = vec4(col, 0.0);
}`;
  const DISH_FRAG = /* glsl */ `
uniform sampler2D tDish;
uniform vec4 uCrop;
uniform float uR;
uniform vec3 uShade;
varying vec3 vN, vWP, vLP;
varying float vDepth;
void main() {
  vec2 q = vLP.xz / uR;
  vec2 uv = vec2(uCrop.x + q.x * uCrop.z, uCrop.y - q.y * uCrop.w);
  vec3 c = texture2D(tDish, uv).rgb;
  float rr = length(q);
  c = mix(c, uShade, smoothstep(0.82, 1.0, rr) * 0.6);   // the rim of the well shades the soup's edge
  gl_FragColor = vec4(c, 1.0);                           // alpha 1: food (kept out of the colour filter)
}`;
  const SHADOW_FRAG = /* glsl */ `
uniform float uR;
uniform vec3 uInk;
varying vec3 vN, vWP, vLP;
varying float vDepth;
void main() {
  float r = length(vLP.xz) / uR;
  gl_FragColor = vec4(uInk, (1.0 - smoothstep(0.55, 1.0, r)) * 0.75);
}`;

  // final pass: lens (metaball wake around the eased pointer), loupe, card inset, filter
  const COMPOSITE_FRAG = /* glsl */ `
uniform sampler2D tA, tB;
uniform vec2 uRes, uFocus;
uniform vec3 uTrail[8];
uniform float uLens, uReveal, uFilter, uRadius, uScale;
uniform vec4 uCard;
uniform vec3 uDuoLo, uDuoHi, uGlint, uEdge;
varying vec2 vUv;
float sdBox(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
void main() {
  vec2 frag = vUv * uRes;
  vec2 cc = (uCard.xy + uCard.zw) * 0.5, hb = (uCard.zw - uCard.xy) * 0.5;
  float sd = sdBox(frag - cc, hb, uRadius);
  float a = 1.0 - smoothstep(-0.6, 0.6, sd);
  if (a <= 0.0) { gl_FragColor = vec4(0.0); return; }
  vec2 sUv = uFocus + (vUv - cc / uRes) / uScale;
  vec2 sp = sUv * uRes;
  float f = 0.0;
  for (int i = 0; i < 8; i++) { vec2 d = sp - uTrail[i].xy; float r = uTrail[i].z; f += (r * r) / (dot(d, d) + 1.0); }
  float lens = smoothstep(0.75, 1.12, f) * uLens;
  vec2 dm = sp - uTrail[0].xy;
  float r0 = max(uTrail[0].z, 1.0);
  float k = clamp(1.0 - dot(dm, dm) / (r0 * r0), 0.0, 1.0);
  vec2 bUv = sUv - (dm / uRes) * 0.16 * k * uLens;
  vec3 ca = texture2D(tA, sUv).rgb;
  vec4 tb = texture2D(tB, bUv);
  vec3 cb = tb.rgb;
  float mB = max(lens, uReveal);
  vec3 col = mix(ca, cb, mB);
  float rim = smoothstep(0.62, 0.92, f) * (1.0 - smoothstep(0.92, 1.25, f)) * uLens;
  col += uGlint * rim * 0.08;
  float lum = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(col, mix(uDuoLo, uDuoHi, lum), uFilter * 0.6 * (1.0 - tb.a * mB));   // the food keeps its natural colour
  // once the frame insets, a hairline edge so the card reads against the backdrop
  float edge = (1.0 - smoothstep(0.0, 1.0, abs(sd + 0.9))) * smoothstep(0.5, 6.0, uRadius);
  col = mix(col, uEdge, edge * 0.85);
  gl_FragColor = vec4(col * a, a);
}`;

  /* ---------------------------------------------------------------- helpers */
  function rgb(el, name) {
    let s = getComputedStyle(el).getPropertyValue(name).trim().replace("#", "");
    if (s.length === 3) s = s.split("").map((c) => c + c).join("");
    const n = parseInt(s || "000000", 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }
  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const seg = (p, a, b) => clamp01((p - a) / (b - a));

  /* procedural geometry: lathe profiles (radius, height) for a plate and a cloche with its knob */
  function plateProfile() {
    return [[0, 0], [0.98, 0], [1.06, 0.012], [1.2, 0.05], [1.4, 0.112], [1.52, 0.148], [1.58, 0.158], [1.615, 0.15],
      [1.605, 0.13], [1.5, 0.1], [1.2, 0.02], [1.0, -0.02], [0.96, -0.05], [0.9, -0.06], [0.001, -0.06]];
  }
  function domeProfile() {
    const pts = [[1.43, 0.05], [1.45, 0.07], [1.44, 0.1], [1.37, 0.118]];
    const N = 22;
    for (let i = 0; i <= N; i++) {
      const t = (i / N) * (Math.PI / 2) * 0.965;
      pts.push([1.35 * Math.pow(Math.cos(t), 0.78), 0.118 + 1.1 * Math.sin(t)]);
    }
    const top = pts[pts.length - 1][1];
    pts.push([0.07, top + 0.02], [0.05, top + 0.07]);
    const yb = top + 0.17, rb = 0.11;
    for (let i = 0; i <= 8; i++) { const a = -Math.PI / 3 + (i / 8) * (Math.PI / 2 + Math.PI / 3); pts.push([Math.max(0.001, rb * Math.cos(a)), yb + rb * Math.sin(a)]); }
    return pts;
  }
  function wireGeometry(THREE, profile, meridians, ringIdx, segs) {
    const v = [];
    for (let m = 0; m < meridians; m++) {
      const a = (m / meridians) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      for (let i = 0; i < profile.length - 1; i++) {
        const p = profile[i], q = profile[i + 1];
        v.push(p[0] * c, p[1], p[0] * s, q[0] * c, q[1], q[0] * s);
      }
    }
    for (const i of ringIdx) {
      const r = profile[i][0], y = profile[i][1];
      for (let k = 0; k < segs; k++) {
        const a0 = (k / segs) * Math.PI * 2, a1 = ((k + 1) / segs) * Math.PI * 2;
        v.push(r * Math.cos(a0), y, r * Math.sin(a0), r * Math.cos(a1), y, r * Math.sin(a1));
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    return g;
  }

  LAB.register({
    id: "03",
    slug: "glass-lens",
    name: "Glass lens",
    category: "hero",
    idea: 1,
    inspiredBy: {
      site: "Lando Norris", designer: "OFF+BRAND.", award: "Awwwards Site of the Year 2025 + Developer Award", year: 2025, url: "https://landonorris.com/",
      effect: "glass and wireframe object over a contour ground; a soft lens, eased far behind the pointer, reveals the full version beneath; past a scroll threshold the object fades and the frame insets into a card over outline marquee type",
      measured: "pointer lerp ~0.04 per frame (τ ≈ 450 ms), pace decays within ~2 s; lens ~200 px at 1440; fade 224 ms linear (uOpacity + uCursorIntensity), threshold-triggered; uFilter 0 → 1 over 1945 ms (fitted cubic-bezier 0.55, 0.25, 0.35, 1); contour noise speed 0.1, detail 3, distort 0.5; UI ease cubic-bezier(0.65, 0.05, 0, 1)",
    },
    scroll: true,
    frame: "page",
    height: 2.6,
    reducedProgress: 0,
    webgl: true,
    previewDuration: 3.4,

    async mount(root, ctx) {
      const idea = LAB.copy.ideas[1];
      const preview = ctx.mode === "preview";
      const coarse = matchMedia("(hover: none), (pointer: coarse)").matches;
      // the place comes from the shared mock set (LAB.mock.places(), seed 7) so its facts match every other effect;
      // a pass, and a name that occurs only once in that set
      const all = LAB.mock.places();
      const unique = (p) => all.filter((q) => q.name === p.name).length === 1;
      const place = all.find((p) => p.result === "pass" && /Chowder Hall/.test(p.name) && unique(p)) || all.find((p) => p.result === "pass" && unique(p));
      const placeBlock = () => h("div", { class: "fx03-place" }, h("p", { class: "fx03-name" }, place.name), h("p", { class: "lab-label" }, place.neighborhood + " · latest inspection"));

      /* DOM: sticky screen; marquee behind, canvas, hero text and the card caption above */
      const text = idea.headline + " ";
      const rowA = h("div", { class: "fx03-row fx03-row--outline" }, h("div", { class: "fx03-track lab-display", "data-text": text }));
      const rowB = h("div", { class: "fx03-row fx03-row--solid" }, h("div", { class: "fx03-track lab-display", "data-text": idea.line + " " }));
      const marquee = h("div", { class: "fx03-marquee", "aria-hidden": "true" }, rowA, rowB);
      const canvas = h("canvas", { class: "fx03-canvas", "aria-hidden": "true" });
      const title = h("h3", { class: "fx03-title lab-display" }, idea.headline);
      const line = h("p", { class: "fx03-line" }, idea.line);
      const hint = h("p", { class: "lab-label fx03-hint" }, coarse ? "Drag to look under the lid" : "Move to look under the lid");
      const ui = h("div", { class: "fx03-ui" },
        h("div", { class: "fx03-top" }, h("p", { class: "lab-label" }, "Idea 1 · " + idea.name), h("p", { class: "lab-label" }, "City of Boston data · as of " + LAB.copy.asOf)),
        // reduced motion holds the hero, so the inspection result sits under the line instead of under the card
        h("div", { class: "fx03-bottom" }, title, line, ctx.reducedMotion ? h("div", { class: "fx03-result" }, placeBlock(), LAB.status(place.result, place.inspected, { size: "sm" })) : hint));
      const caption = ctx.reducedMotion ? null : h("div", { class: "fx03-caption" }, placeBlock(), LAB.status(place.result, place.inspected, { size: "sm" }));
      const radiusProbe = h("div", { class: "fx03-radius", "aria-hidden": "true" });
      const screen = h("div", { class: "fx03-screen" }, h("style", null, CSS), radiusProbe, marquee, canvas, ui, caption);
      root.append(screen);

      /* state shared by DOM and GL */
      const G = { opacity: 1, lens: 1, filter: 0 };
      const objCenterPx = { x: 0, y: 0, r: 100 };
      const S = { p: 0, faded: false, card: [0, 0, 1, 1], radius: 0, scale: 1, focus: [0.5, 0.5], obj: [0.66, 0.47] };
      let W = Math.max(1, screen.clientWidth), H = Math.max(1, screen.clientHeight);
      let fadeTweens = [];

      // continuous marquee drift (the global pause stops it with everything else)
      const drift = ctx.reducedMotion ? [] : [
        gsap.fromTo(rowA.firstChild, { xPercent: 0 }, { xPercent: -50, duration: 46, ease: "none", repeat: -1 }),
        gsap.fromTo(rowB.firstChild, { xPercent: -50 }, { xPercent: 0, duration: 58, ease: "none", repeat: -1 }),
      ];

      function cardTarget() {
        const portrait = W / H < 0.9;
        // phones: a smaller card so the marquee rows run clear above and below it
        const cw = portrait ? W * 0.64 : Math.min(W * 0.34, 560), ch = portrait ? H * 0.34 : H * 0.58;
        const cx = W / 2, cy = portrait ? H * 0.4 : H * 0.45;
        return [cx - cw / 2, cy - ch / 2, cx + cw / 2, cy + ch / 2];
      }
      function setFade(on) {
        if (on === S.faded) return;
        S.faded = on;
        fadeTweens.forEach((t) => t.kill());
        fadeTweens = ctx.add(() => [
          gsap.to(G, { opacity: on ? 0 : 1, lens: on ? 0 : 1, duration: M.fade, ease: "none" }),
          gsap.to(G, { filter: on ? 1 : 0, duration: M.filter, ease: "fx03-filter" }),
        ]);
      }
      /* scroll choreography (scrubbed): hero text leaves, frame insets to a card, marquee + caption arrive */
      function apply(p) {
        S.p = p;
        if (!ctx.reducedMotion) setFade(p > TH);
        const t = CustomEase.get("fx03-ui")(seg(p, 0.1, 0.86));
        const T = cardTarget();
        S.card = [lerp(0, T[0], t), lerp(0, T[1], t), lerp(W, T[2], t), lerp(H, T[3], t)];
        S.radius = lerp(0, S.radiusPx || 18, t);
        const ch = T[3] - T[1], cw = T[2] - T[0];
        // the plate fills ~70 % of the card width, the scene always covers the card, never magnified
        S.scale = lerp(1, Math.min(1, Math.max(ch / H, cw / W, (0.7 * cw) / Math.max(1, objCenterPx.r * 2))), t);
        S.focus = [lerp(0.5, S.obj[0], t), lerp(0.5, 1 - S.obj[1], t)];
        const out = seg(p, 0.05, 0.28);
        ui.style.opacity = String(1 - out);
        ui.style.transform = "translateY(" + (-28 * out).toFixed(2) + "px)";
        marquee.style.opacity = String(seg(p, 0.22, 0.55));
        const cin = seg(p, 0.8, 0.94);
        if (caption) {
          caption.style.opacity = String(cin);
          caption.style.width = Math.max(240, cw) + "px";
          caption.style.transform = "translate(" + ((W - Math.max(240, cw)) / 2).toFixed(1) + "px," + (T[3] + 18 + 14 * (1 - cin)).toFixed(1) + "px)";
        }
        if (renderOnce) renderOnce();
      }
      let renderOnce = null;
      const tl = gsap.timeline({ paused: true, onUpdate: () => apply(tl.progress()) }).to({}, { duration: 1, ease: "none" });
      ctx.scrub(tl);
      apply(0);

      /* WebGL */
      const THREE = await LAB.three;
      if (ctx.signal.aborted) return { destroy() {} };
      const phone = coarse || root.clientWidth < 700;
      const gl = (() => { try { return canvas.getContext("webgl2", { alpha: true, antialias: false, depth: true, stencil: false, premultipliedAlpha: true, powerPreference: "high-performance" }); } catch (e) { return null; } })();
      if (!gl) {
        canvas.replaceWith(h("div", { class: "fx03-poster", "aria-hidden": "true" }));
        return { progress: (p) => { tl.progress(p); apply(p); }, destroy() { drift.forEach((d) => d.kill()); } };
      }
      let img = null;
      try { img = await LAB.media.texture("clam-chowder", preview ? 480 : 960); } catch (e) { img = null; }
      if (ctx.signal.aborted) return { destroy() {} };

      const renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: false });
      renderer.setClearColor(0, 0); // transparent: outside the inset card the DOM backdrop shows
      const dpr = preview ? Math.max(0.5, Math.min(1, (ctx.scale || 1) * devicePixelRatio)) : Math.min(devicePixelRatio, phone ? 1 : 1.5);
      renderer.setPixelRatio(dpr);
      const samples = phone || preview ? 0 : 4;
      const rtOpts = { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true, stencilBuffer: false, samples };
      const rtA = new THREE.WebGLRenderTarget(4, 4, rtOpts);
      const rtB = new THREE.WebGLRenderTarget(4, 4, rtOpts);

      const C = (n) => { const a = rgb(root, n); return new THREE.Vector3(a[0], a[1], a[2]); };
      const col = { bg: C("--bg"), surface: C("--surface"), surface2: C("--surface-2"), lime: C("--lime"), line: C("--line"), lineStrong: C("--line-strong"), muted: C("--muted") };
      const disposables = [rtA, rtB];
      const own = (x) => { disposables.push(x); return x; };

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(30, W / H, 0.1, 80);
      const centerZ = { value: -10 };

      // background contour ground (one material, lifted inside the lens pass)
      const screenTri = own(new THREE.BufferGeometry());
      screenTri.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
      const topo = own(new THREE.ShaderMaterial({
        vertexShader: SCREEN_VERT, fragmentShader: TOPO_FRAG, depthTest: false, depthWrite: false,
        uniforms: { uTime: { value: 3 }, uAspect: { value: W / H }, uSpeed: { value: M.speed }, uDistort: { value: M.distort }, uLineAmt: { value: 1 }, uBg: { value: col.bg.clone() }, uLine: { value: col.line.clone() } },
      }));
      const ground = new THREE.Mesh(screenTri, topo);
      ground.frustumCulled = false;
      ground.renderOrder = -10;
      scene.add(ground);

      const obj = new THREE.Group();
      scene.add(obj);
      const lid = new THREE.Group();   // the dome spins slowly; the plate stays put
      const A = new THREE.Group(), B = new THREE.Group();
      const lidA = new THREE.Group(), lidB = new THREE.Group();
      lid.add(lidA, lidB);
      obj.add(A, B, lid);

      const plateProf = plateProfile(), domeProf = domeProfile();
      const plateGeo = own(new THREE.LatheGeometry(plateProf.map((p) => new THREE.Vector2(p[0], p[1])), 96));
      const domeGeo = own(new THREE.LatheGeometry(domeProf.map((p) => new THREE.Vector2(p[0], p[1])), 96));
      const plateWire = own(wireGeometry(THREE, plateProf, 36, [1, 3, 6, 7, 11], 128));
      const domeWire = own(wireGeometry(THREE, domeProf, 28, [1, 3, 6, 10, 14, 18, 22, 26], 128));
      const R_WELL = 0.99;
      const dishGeo = own(new THREE.CircleGeometry(R_WELL, 96));
      dishGeo.rotateX(-Math.PI / 2);
      dishGeo.translate(0, 0.006, 0);
      const shadowGeo = own(new THREE.CircleGeometry(2.0, 64));
      shadowGeo.rotateX(-Math.PI / 2);
      shadowGeo.translate(0, -0.07, 0);

      const common = { uCenterZ: centerZ };
      const glassMat = own(new THREE.ShaderMaterial({ vertexShader: MESH_VERT, fragmentShader: GLASS_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
        uniforms: { ...common, uColor: { value: col.lime }, uOpacity: { value: 1 }, uStrength: { value: 1 } } }));
      const plateGlassMat = own(new THREE.ShaderMaterial({ vertexShader: MESH_VERT, fragmentShader: GLASS_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
        uniforms: { ...common, uColor: { value: col.lime }, uOpacity: { value: 1 }, uStrength: { value: 0.55 } } }));
      const wireMat = own(new THREE.ShaderMaterial({ vertexShader: LINE_VERT, fragmentShader: WIRE_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        uniforms: { ...common, uColor: { value: col.lime }, uOpacity: { value: 0.62 }, uScanY: { value: 0 } } }));
      const plateWireMat = own(new THREE.ShaderMaterial({ vertexShader: LINE_VERT, fragmentShader: WIRE_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        uniforms: { ...common, uColor: { value: col.lime }, uOpacity: { value: 0.42 }, uScanY: { value: -9 } } }));
      const glazeMat = own(new THREE.ShaderMaterial({ vertexShader: MESH_VERT, fragmentShader: GLAZE_FRAG,
        uniforms: { ...common, uLo: { value: col.surface }, uMid: { value: col.surface2 }, uSheen: { value: col.lineStrong }, uLime: { value: col.lime },
          uHi: { value: col.lime.clone().multiplyScalar(1.16).addScalar(0.07).min(new THREE.Vector3(1, 1, 1)) } } }));
      let dishTex = null;
      if (img) {
        dishTex = own(new THREE.Texture(img));
        dishTex.colorSpace = THREE.NoColorSpace;
        dishTex.generateMipmaps = true;
        dishTex.minFilter = THREE.LinearMipmapLinearFilter;
        dishTex.anisotropy = 4;
        dishTex.needsUpdate = true;
      }
      const dishMat = own(new THREE.ShaderMaterial({ vertexShader: MESH_VERT, fragmentShader: DISH_FRAG, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
        uniforms: { ...common, tDish: { value: dishTex }, uCrop: { value: new THREE.Vector4(0.5, 0.52, 0.3, 0.273) }, uR: { value: R_WELL }, uShade: { value: col.surface } } }));
      const keepAlpha = { blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }; // these passes leave rtB's food mask alone
      const clearMat = own(new THREE.ShaderMaterial({ vertexShader: MESH_VERT, fragmentShader: GLASS_FRAG, transparent: true, depthWrite: false, side: THREE.FrontSide,
        blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, ...keepAlpha,
        uniforms: { ...common, uColor: { value: col.lime }, uOpacity: { value: 1 }, uStrength: { value: 0.3 } } }));
      const shadowMat = own(new THREE.ShaderMaterial({ vertexShader: MESH_VERT, fragmentShader: SHADOW_FRAG, transparent: true, depthWrite: false,
        blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, ...keepAlpha,
        uniforms: { ...common, uR: { value: 2.0 }, uInk: { value: col.bg } } }));

      A.add(new THREE.Mesh(plateGeo, plateGlassMat), new THREE.LineSegments(plateWire, plateWireMat));
      lidA.add(new THREE.Mesh(domeGeo, glassMat), new THREE.LineSegments(domeWire, wireMat));
      B.add(new THREE.Mesh(shadowGeo, shadowMat), new THREE.Mesh(plateGeo, glazeMat));
      if (dishTex) B.add(new THREE.Mesh(dishGeo, dishMat));
      lidB.add(new THREE.Mesh(domeGeo, clearMat));
      obj.traverse((o) => { o.frustumCulled = false; });
      lidA.children[1].renderOrder = 2;

      const composite = own(new THREE.ShaderMaterial({
        vertexShader: SCREEN_VERT.replace("0.9999", "0.0"), fragmentShader: COMPOSITE_FRAG, depthTest: false, depthWrite: false, blending: THREE.NoBlending,
        uniforms: {
          tA: { value: rtA.texture }, tB: { value: rtB.texture }, uRes: { value: new THREE.Vector2(W, H) }, uFocus: { value: new THREE.Vector2(0.5, 0.5) },
          uTrail: { value: Array.from({ length: 8 }, () => new THREE.Vector3(-9999, -9999, 0)) },
          uLens: { value: 1 }, uReveal: { value: 0 }, uFilter: { value: 0 }, uRadius: { value: 0 }, uScale: { value: 1 },
          uCard: { value: new THREE.Vector4(0, 0, W, H) },
          uDuoLo: { value: col.surface2 }, uDuoHi: { value: col.lime }, uGlint: { value: col.lime }, uEdge: { value: col.lineStrong },
        },
      }));
      const compScene = new THREE.Scene();
      const compQuad = new THREE.Mesh(screenTri, composite);
      compQuad.frustumCulled = false;
      compScene.add(compQuad);
      const orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

      /* framing: the cloche sits right of centre on wide screens, upper middle on phones */
      const tmpV = new THREE.Vector3();
      function frame() {
        const aspect = W / H;
        camera.aspect = aspect;
        const portrait = aspect < 0.9;
        const frac = portrait ? 0.8 : Math.min(0.46, 0.4 * Math.max(1, 1.6 / aspect));
        const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
        const D = 3.3 / (frac * 2 * tanH * aspect);
        const elev = THREE.MathUtils.degToRad(27);
        const target = new THREE.Vector3(0, 0.62, 0);
        camera.position.set(0, target.y + D * Math.sin(elev), D * Math.cos(elev));
        camera.lookAt(target);
        camera.updateProjectionMatrix();
        camera.updateMatrixWorld();
        S.obj = portrait ? [0.5, 0.34] : [0.66, 0.47];
        const vh = 2 * D * tanH, vw = vh * aspect;
        const right = tmpV.set(1, 0, 0).applyQuaternion(camera.quaternion).clone();
        const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
        obj.position.copy(right.multiplyScalar((S.obj[0] - 0.5) * vw)).add(up.multiplyScalar((0.5 - S.obj[1]) * vh));
        obj.updateMatrixWorld(true);
        centerZ.value = tmpV.set(0, 0.6, 0).applyMatrix4(obj.matrixWorld).applyMatrix4(camera.matrixWorldInverse).z;
        objCenterPx.x = S.obj[0] * W; objCenterPx.y = S.obj[1] * H;
        objCenterPx.r = (3.3 / vw) * W * 0.5;
      }
      function resize() {
        W = Math.max(1, screen.clientWidth); H = Math.max(1, screen.clientHeight);
        renderer.setSize(W, H, false);
        rtA.setSize(Math.round(W * dpr), Math.round(H * dpr));
        rtB.setSize(Math.round(W * dpr), Math.round(H * dpr));
        topo.uniforms.uAspect.value = W / H;
        composite.uniforms.uRes.value.set(W, H);
        S.radiusPx = parseFloat(getComputedStyle(radiusProbe).borderTopLeftRadius) || 18;
        lensR = Math.max(96, Math.min(M.lensPx, W * 0.139));
        frame();
        apply(S.p);
        if (!running) draw();
      }

      /* pointer → eased lens (τ ≈ 450 ms) with a pace-driven wake */
      const P = { x: 0, y: 0, ex: 0, ey: 0, user: false, inside: false, last: -1e9, pace: 0 };
      let lensR = M.lensPx;
      const hist = [];
      const setPointer = (cx, cy) => {
        const r = screen.getBoundingClientRect();
        if (!r.width) return;
        P.x = cx - r.left; P.y = cy - r.top; P.user = true; P.last = performance.now();
      };
      const opts = { signal: ctx.signal, passive: true };
      screen.addEventListener("pointermove", (e) => { if (e.pointerType !== "touch") { P.inside = true; setPointer(e.clientX, e.clientY); } }, opts);
      screen.addEventListener("pointerleave", (e) => { if (e.pointerType !== "touch") { P.inside = false; P.last = performance.now(); } }, opts);
      screen.addEventListener("touchstart", (e) => { const t = e.touches[0]; if (t) setPointer(t.clientX, t.clientY); }, opts);
      screen.addEventListener("touchmove", (e) => { const t = e.touches[0]; if (t) setPointer(t.clientX, t.clientY); }, opts);

      let autoT = 0, time = 0, histT = 0;
      function updatePointer(dt, now) {
        const idle = !P.user || (!P.inside && now - P.last > (coarse ? 2600 : 3200));
        if (preview || idle) {
          autoT += dt;
          const t = autoT * 0.7, R = objCenterPx.r;
          P.x = objCenterPx.x + R * (0.62 * Math.sin(t * 0.9) + 0.12 * Math.sin(t * 2.3));
          P.y = objCenterPx.y + R * (0.18 * Math.sin(t * 1.3 + 0.8) - 0.12);
        }
        const k = 1 - Math.exp(-dt / M.follow);
        const ox = P.ex, oy = P.ey;
        P.ex += (P.x - P.ex) * k; P.ey += (P.y - P.ey) * k;
        const speed = Math.hypot(P.ex - ox, P.ey - oy) / Math.max(dt, 1e-3);
        P.pace = Math.max(P.pace * Math.exp(-dt / M.paceDecay), Math.min(1, speed / 900));
        histT += dt;
        if (histT > 0.045 || !hist.length) { histT = 0; hist.unshift([P.ex, P.ey]); if (hist.length > 8) hist.pop(); }
      }
      function pushTrail() {
        const tr = composite.uniforms.uTrail.value;
        const R = lensR * (1 + 0.18 * P.pace);
        tr[0].set(P.ex, H - P.ey, R);
        for (let i = 1; i < 8; i++) {
          const hp = hist[Math.min(i, hist.length - 1)] || [P.ex, P.ey];
          tr[i].set(hp[0], H - hp[1], R * Math.pow(0.8, i) * P.pace * 0.9);
        }
      }

      function draw() {
        const u = composite.uniforms;
        glassMat.uniforms.uOpacity.value = G.opacity;
        plateGlassMat.uniforms.uOpacity.value = G.opacity;
        wireMat.uniforms.uOpacity.value = 0.62 * G.opacity;
        plateWireMat.uniforms.uOpacity.value = 0.42 * G.opacity;
        clearMat.uniforms.uOpacity.value = G.opacity;
        u.uLens.value = G.lens;
        u.uReveal.value = 1 - G.opacity;
        u.uFilter.value = G.filter;
        u.uCard.value.set(S.card[0], H - S.card[3], S.card[2], H - S.card[1]);
        u.uRadius.value = S.radius;
        u.uScale.value = S.scale;
        u.uFocus.value.set(S.focus[0], S.focus[1]);
        pushTrail();
        // pass A: glass + wire over the plain ground
        A.visible = true; lidA.visible = true; B.visible = false; lidB.visible = false;
        topo.uniforms.uBg.value.copy(col.bg); topo.uniforms.uLine.value.copy(col.line); topo.uniforms.uLineAmt.value = 0.9;
        if (G.opacity > 0.001 || G.lens > 0.001) { renderer.setRenderTarget(rtA); renderer.clear(); renderer.render(scene, camera); } // hidden once faded
        // pass B: the full version (stoneware plate, the dish, a clear lid) over brighter contours
        A.visible = false; lidA.visible = false; B.visible = true; lidB.visible = true;
        topo.uniforms.uBg.value.copy(col.bg); topo.uniforms.uLine.value.copy(col.lineStrong); topo.uniforms.uLineAmt.value = 0.8;
        renderer.setRenderTarget(rtB); renderer.clear(); renderer.render(scene, camera);
        renderer.setRenderTarget(null); renderer.clear(); renderer.render(compScene, orthoCam);
      }

      let raf = 0, last = 0, running = false, visible = true, alive = true;
      function loop(now) {
        raf = 0;
        if (!running) return;
        const dt = Math.min(0.05, Math.max(0.001, (now - (last || now)) / 1000)) || 0.016;
        last = now;
        time += dt;
        topo.uniforms.uTime.value = 3 + time;
        lid.rotation.y += dt * 0.12;
        obj.rotation.x = (P.ey / H - 0.5) * 0.06;
        obj.rotation.z = -(P.ex / W - 0.5) * 0.04;
        wireMat.uniforms.uScanY.value = -0.2 + ((time / 4.5) % 1) * 1.9;
        updatePointer(dt, now);
        draw();
        raf = requestAnimationFrame(loop);
      }
      function update() {
        const want = alive && visible && !ctx.paused && !ctx.reducedMotion;
        if (want === running) return;
        running = want;
        if (running) { last = 0; raf = requestAnimationFrame(loop); }
        else if (raf) { cancelAnimationFrame(raf); raf = 0; }
      }
      renderOnce = () => { if (!running && alive) draw(); };

      const ro = new ResizeObserver(resize);
      ro.observe(screen);
      const io = new IntersectionObserver((entries) => { visible = entries[entries.length - 1].isIntersecting; update(); });
      io.observe(screen);
      const offPause = ctx.onPause(update);
      canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); alive = false; update(); }, { signal: ctx.signal });

      resize();
      // start with the lens resting over the dish (also the reduced-motion frame)
      P.x = P.ex = objCenterPx.x - objCenterPx.r * 0.22;
      P.y = P.ey = objCenterPx.y - objCenterPx.r * 0.05;
      hist.length = 0;
      lid.rotation.y = 0.35;
      wireMat.uniforms.uScanY.value = 0.75;
      draw();
      update();

      return {
        progress(p) { tl.progress(p); apply(p); },
        destroy() {
          alive = false;
          update();
          renderOnce = null;
          fadeTweens.forEach((t) => t.kill());
          drift.forEach((d) => d.kill());
          io.disconnect(); ro.disconnect(); offPause();
          disposables.forEach((d) => d.dispose());
          renderer.dispose();
          renderer.forceContextLoss();
        },
      };
    },
  });
})();
