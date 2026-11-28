/* 02 · Sun sphere. After Casa di Solare (Unseen Studio, 2024): one enormous light source fills the
   lower frame, its surface a slow noise of "sunspots" with a fresnel limb, and a real grid fluid
   simulation smears that surface wherever the pointer stirs it. For SafePlate the sun becomes a
   lime-lit dome, the kitchen's light coming up over the counter. Shaders, solver and JS written from
   scratch; numbers are the uniforms traced on the live site (research/traces/REF-H03b). */
(function () {
  "use strict";
  const h = LAB.h;

  /* Measured (REF-H03b hero-swgl-desktop analysis.json + catalog). */
  const M = {
    timeRate: 1.0271,          // uTime per second
    fresnelThickness: 1.53, fresnelStrength: 0.78,
    spotScale: 15.5, spotSpeed: 0.69, matcap: 1.7,
    cell: 1 / 256,             // uCellSize: a 256 x 256 grid
    viscosity: 0.9999,         // velocity kept per step
    alpha: -1, beta: 0.25,     // Jacobi pressure constants
    radius: 0.07,              // pointer splat radius (dips to 0.024, settles at 0.049 while the scene moves)
  };
  // uProgress 0.139 -> 0.587: t50 ~ 26 % of 1879 ms, fitted cubic-bezier (rmse 0.002).
  CustomEase.create("fx02-rise", "M0,0 C0.45,0.55 0.4,1.05 1,1");
  // UI transitions on the site: 750 ms cubic-bezier(0.19, 1, 0.22, 1).
  CustomEase.create("fx02-ui", "M0,0 C0.19,1 0.22,1 1,1");

  const CSS = `
.fx02-screen { position: relative; height: var(--stage-h); overflow: hidden; container-type: size; background: var(--bg); touch-action: pan-y; }
.fx02-poster { position: absolute; inset: 0;
  background:
    radial-gradient(circle at 50% 168%, var(--lime) 0 62%, color-mix(in srgb, var(--lime) 20%, transparent) 62.4%, transparent 74%),
    linear-gradient(180deg, var(--bg) 0%, var(--surface) 70%); }
/* filter: an own render surface. Without it Chromium culls the top of a scrolled WebGL canvas
   when a fixed element (the picks bar) overlaps it, measuring the visible rect upside down. */
.fx02-canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; filter: opacity(1); }
.fx02-ui { position: absolute; inset: 0; pointer-events: none; padding: clamp(18px, 4.6cqh, 48px) var(--gutter); }
.fx02-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px 40px; }
.fx02-title { margin: 0; color: var(--ink); font-size: min(clamp(2.5rem, 6cqw, 6.5rem), 12cqh); max-width: 11ch; }
.fx02-mask { display: inline-block; overflow: hidden; vertical-align: top; padding: 0 0.04em 0.12em; margin: 0 -0.04em -0.12em; }
.fx02-word { display: inline-block; }
.fx02-stack { display: grid; gap: clamp(12px, 2.2cqh, 22px); }
.fx02-meta { display: grid; gap: 8px; justify-items: end; text-align: right; padding-top: 0.4em; }
.fx02-meta .lab-label { color: var(--ink); opacity: 0.72; }
.fx02-dome { position: absolute; left: 50%; bottom: clamp(20px, 7cqh, 64px); transform: translateX(-50%);
  width: min(92%, 34rem); display: grid; justify-items: center; gap: 12px; text-align: center; color: var(--on-lime); }
.fx02-line { margin: 0; font-size: clamp(15px, 1.35cqw, 20px); line-height: 1.4; font-weight: 600; text-wrap: balance; }
.fx02-hint { color: var(--on-lime); opacity: 0.78; display: inline-flex; gap: 10px; align-items: center; }
.fx02-hint::before, .fx02-hint::after { content: ""; width: 22px; height: 1px; background: currentColor; }
@container (max-width: 560px) {
  .fx02-head { flex-direction: column; }
  .fx02-meta { justify-items: start; text-align: left; padding-top: 0; order: -1; }
  .fx02-title { max-width: 9.5ch; }
}`;

  /* ---------------------------------------------------------------- shaders */
  const VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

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

  /* grid fluid: semi-Lagrangian advection, divergence, Jacobi pressure, gradient subtraction */
  const ADVECT = /* glsl */ `
uniform sampler2D tVel, tSrc;
uniform float uDt, uKeep;
varying vec2 vUv;
void main() {
  vec2 back = vUv - uDt * texture2D(tVel, vUv).xy;
  gl_FragColor = uKeep * texture2D(tSrc, back);
}`;
  const SPLAT = /* glsl */ `
uniform sampler2D tSrc;
uniform vec2 uPoint;
uniform vec3 uValue;
uniform float uRadius, uAspect;
varying vec2 vUv;
void main() {
  vec2 d = vUv - uPoint;
  d.x *= uAspect;
  float g = exp(-dot(d, d) / (uRadius * uRadius));
  gl_FragColor = texture2D(tSrc, vUv) + vec4(uValue * g, 0.0);
}`;
  const DIVERGENCE = /* glsl */ `
uniform sampler2D tVel;
uniform vec2 uTexel;
varying vec2 vUv;
void main() {
  float l = texture2D(tVel, vUv - vec2(uTexel.x, 0.0)).x;
  float r = texture2D(tVel, vUv + vec2(uTexel.x, 0.0)).x;
  float b = texture2D(tVel, vUv - vec2(0.0, uTexel.y)).y;
  float t = texture2D(tVel, vUv + vec2(0.0, uTexel.y)).y;
  vec2 c = texture2D(tVel, vUv).xy;
  if (vUv.x - uTexel.x < 0.0) l = -c.x;
  if (vUv.x + uTexel.x > 1.0) r = -c.x;
  if (vUv.y - uTexel.y < 0.0) b = -c.y;
  if (vUv.y + uTexel.y > 1.0) t = -c.y;
  gl_FragColor = vec4(0.5 * (r - l + t - b), 0.0, 0.0, 1.0);
}`;
  const PRESSURE = /* glsl */ `
uniform sampler2D tPrs, tDiv;
uniform vec2 uTexel;
uniform float uAlpha, uBeta;
varying vec2 vUv;
void main() {
  float l = texture2D(tPrs, vUv - vec2(uTexel.x, 0.0)).x;
  float r = texture2D(tPrs, vUv + vec2(uTexel.x, 0.0)).x;
  float b = texture2D(tPrs, vUv - vec2(0.0, uTexel.y)).x;
  float t = texture2D(tPrs, vUv + vec2(0.0, uTexel.y)).x;
  float dv = texture2D(tDiv, vUv).x;
  gl_FragColor = vec4((l + r + b + t + uAlpha * dv) * uBeta, 0.0, 0.0, 1.0);
}`;
  const GRADIENT = /* glsl */ `
uniform sampler2D tPrs, tVel;
uniform vec2 uTexel;
varying vec2 vUv;
void main() {
  float l = texture2D(tPrs, vUv - vec2(uTexel.x, 0.0)).x;
  float r = texture2D(tPrs, vUv + vec2(uTexel.x, 0.0)).x;
  float b = texture2D(tPrs, vUv - vec2(0.0, uTexel.y)).x;
  float t = texture2D(tPrs, vUv + vec2(0.0, uTexel.y)).x;
  vec2 v = texture2D(tVel, vUv).xy - 0.5 * vec2(r - l, t - b);
  gl_FragColor = vec4(v, 0.0, 1.0);
}`;
  const SCALE = /* glsl */ `
uniform sampler2D tSrc;
uniform float uKeep;
varying vec2 vUv;
void main() { gl_FragColor = texture2D(tSrc, vUv) * uKeep; }`;

  const SUN = /* glsl */ `
uniform sampler2D tVel, tDye;
uniform float uTime, uAspect, uPx, uFluid, uFresThick, uFresStr, uSpotScale, uSpotSpeed, uMatcap;
uniform vec3 uSphere, uBg, uSurf, uLime, uMuted;
varying vec2 vUv;
${NOISE}
void main() {
  vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
  vec2 vel = uFluid * texture2D(tVel, vUv).xy;
  float dye = uFluid * texture2D(tDye, vUv).x;
  // night sky over the counter: near-black at the top, surface tone toward the horizon
  vec3 sky = mix(uSurf, uBg, smoothstep(0.05, 0.95, vUv.y));
  vec2 d = (p - uSphere.xy) / uSphere.z;
  float r = length(d);
  float out1 = max(r - 1.0, 0.0) * uSphere.z;
  float halo = exp(-out1 * 7.0) * 0.06 + exp(-out1 * 40.0) * 0.12;   // a thin warm edge, no glow cloud
  sky = mix(sky, uLime, halo);
  // sphere surface
  float aa = uPx * 1.5 / uSphere.z;
  float inside = 1.0 - smoothstep(1.0 - aa, 1.0, r);
  vec3 n = vec3(d, sqrt(max(0.0, 1.0 - r * r)));
  float a = uTime * 0.028;
  vec3 q = vec3(n.x * cos(a) - n.z * sin(a), n.y, n.x * sin(a) + n.z * cos(a));
  q.xy -= vel * 0.9;                                   // the fluid smears the surface
  float t = uTime * uSpotSpeed * 0.2;
  vec3 sp = q * uSpotScale * 0.13;
  float s1 = fxNoise(sp + vec3(0.0, 0.0, t));
  float s2 = fxNoise(sp * 2.2 + vec3(5.2, 1.3, -t * 1.3));
  float s3 = fxNoise(sp * 5.3 + vec3(-2.1, 7.7, t * 1.9));
  float spots = s1 * 0.62 + s2 * 0.28 + s3 * 0.1;
  float patchy = smoothstep(-0.2, 0.38, spots);
  vec3 L = normalize(vec3(-0.32, 0.6, 0.73));
  float lam = max(dot(n, L), 0.0);
  float fres = clamp(pow(1.0 - n.z, uFresThick) * uFresStr, 0.0, 1.0);
  vec3 hi = min(uLime * 1.16 + 0.07, vec3(1.0));       // the lime, lifted toward white
  vec3 lo = mix(uLime, uMuted, 0.58);                  // only for the limb
  // sunspots are hotter than the body (lighter, like Casa's), never darker
  vec3 sun = mix(uLime, hi, patchy * 0.55);
  sun = mix(sun, hi, pow(lam, 3.0) * 0.3 * (uMatcap / 1.7));
  sun = mix(sun, lo, fres * 0.8);
  // heat streaks where the pointer stirred: bright core, a darker skin where the flow shears
  float dd = clamp(dye, 0.0, 1.0);
  sun = mix(sun, hi, smoothstep(0.04, 0.5, dd) * 0.75);
  sun = mix(sun, lo, clamp(length(vel) * 0.35, 0.0, 0.15) * (1.0 - smoothstep(0.04, 0.5, dd)));
  vec3 col = mix(sky, sun, inside);
  float g = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  col += (g - 0.5) * 0.012;
  gl_FragColor = vec4(col, 1.0);
}`;

  /* ---------------------------------------------------------------- helpers */
  function rgb(el, name) {
    let s = getComputedStyle(el).getPropertyValue(name).trim().replace("#", "");
    if (s.length === 3) s = s.split("").map((c) => c + c).join("");
    const n = parseInt(s || "000000", 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }
  function makeGL(canvas) {
    const attrs = { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: true, powerPreference: "high-performance" };
    try { return canvas.getContext("webgl2", attrs); } catch (e) { return null; }
  }

  LAB.register({
    id: "02",
    slug: "sun-sphere",
    name: "Sun sphere",
    category: "hero",
    idea: 1,
    inspiredBy: {
      site: "Casa di Solare", designer: "Unseen Studio", award: "Awwwards Site of the Day + Developer Award", year: 2024, url: "https://www.casadisolare.com/",
      effect: "a giant shader sphere with drifting sunspots and a fresnel limb, smeared by a real grid fluid simulation wherever the pointer stirs it",
      measured: "uTime +1.03/s; fresnel thickness 1.53, strength 0.78; sunspot scale 15.5, speed 0.69; matcap strength 1.7; fluid cell 1/256, viscosity 0.9999, Jacobi α −1 / β 0.25, splat radius 0.07 (dips to 0.024, settles 0.049); rise follows uProgress 0.139 → 0.587 over 1879 ms (fitted cubic-bezier 0.45, 0.55, 0.4, 1.05); UI 750 ms cubic-bezier(0.19, 1, 0.22, 1)",
    },
    scroll: false,
    frame: "page",
    height: 1,
    webgl: true,

    async mount(root, ctx) {
      const idea = LAB.copy.ideas[1];
      const preview = ctx.mode === "preview";
      const coarse = matchMedia("(hover: none), (pointer: coarse)").matches;

      /* DOM */
      const wordEls = idea.headline.split(" ").map((w) => h("span", { class: "fx02-word" }, w));
      const titleKids = [];
      wordEls.forEach((el, i) => { titleKids.push(h("span", { class: "fx02-mask" }, el)); if (i < wordEls.length - 1) titleKids.push(" "); });
      const label = h("p", { class: "lab-label" }, "Idea 1 · " + idea.name);
      const asof = h("p", { class: "lab-label" }, "City of Boston data · as of " + LAB.copy.asOf);
      const title = h("h3", { class: "fx02-title lab-display" }, titleKids);
      const meta = h("div", { class: "fx02-meta" }, label, asof);
      const line = h("p", { class: "fx02-line" }, idea.line);
      const hint = h("p", { class: "lab-label fx02-hint" }, coarse ? "Drag across the light" : "Move across the light");
      const dome = h("div", { class: "fx02-dome" }, line, ctx.reducedMotion ? null : hint); // no hint when nothing reacts
      const poster = h("div", { class: "fx02-poster", "aria-hidden": "true" });
      const canvas = h("canvas", { class: "fx02-canvas", "aria-hidden": "true" });
      const screen = h("div", { class: "fx02-screen" },
        h("style", null, CSS), poster, canvas,
        h("div", { class: "fx02-ui" }, h("div", { class: "fx02-head" }, h("div", { class: "fx02-stack" }, title), meta), dome));
      root.append(screen);

      /* intro: the sphere rises on the traced uProgress curve, the headline follows on the site's UI ease */
      const U = { rise: 0, radius: M.radius };
      const intro = gsap.timeline({ paused: true })
        .fromTo(U, { rise: 0 }, { rise: 1, duration: 1.879, ease: "fx02-rise" }, 0)
        .fromTo(U, { radius: M.radius }, { radius: 0.024, duration: 0.45, ease: "power1.out" }, 0)
        .to(U, { radius: 0.049, duration: 1.43, ease: "power1.inOut" }, 0.45)
        .fromTo(wordEls, { yPercent: 115 }, { yPercent: 0, duration: 0.75, ease: "fx02-ui", stagger: 0.06 }, 0.55)
        .fromTo(meta, { opacity: 0 }, { opacity: 1, duration: 0.75, ease: "fx02-ui" }, 0.8)
        .fromTo(dome, { opacity: 0 }, { opacity: 1, duration: 0.75, ease: "fx02-ui" }, 1.35);
      if (ctx.reducedMotion) intro.progress(1);

      let started = false, sinkTween = null, cycleCall = null;
      const startIntro = () => { started = true; intro.restart(); };
      const sinkThenRise = () => {
        if (sinkTween) sinkTween.kill();
        gsap.set(dome, { opacity: 0 });
        sinkTween = ctx.add(() => gsap.to(U, { rise: 0, duration: 0.45, ease: "power2.in", onComplete: startIntro }));
      };

      const THREE = await LAB.three;
      if (ctx.signal.aborted) return { destroy() {} };
      const gl = makeGL(canvas);
      if (!gl) {
        canvas.remove();
        if (!ctx.reducedMotion) startIntro();
        return { play: startIntro, replay: startIntro, destroy() {} };
      }
      const renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: false });
      renderer.autoClear = false;
      const phone = coarse || root.clientWidth < 700;
      const dpr = preview ? Math.max(0.5, Math.min(1, (ctx.scale || 1) * devicePixelRatio)) : Math.min(devicePixelRatio, phone ? 1 : 1.5);
      renderer.setPixelRatio(dpr);

      const floatOK = renderer.extensions.has("EXT_color_buffer_float") || renderer.extensions.has("EXT_color_buffer_half_float");
      const SIM = preview ? 96 : phone ? 128 : Math.round(1 / M.cell);
      const ITER = preview || phone ? 10 : 18;
      const texel = new THREE.Vector2(1 / SIM, 1 / SIM);
      const rtOpts = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, stencilBuffer: false, wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping };
      const targets = [];
      const rt = () => { const t = new THREE.WebGLRenderTarget(SIM, SIM, rtOpts); targets.push(t); return t; };
      const pair = () => { const p = { read: rt(), write: rt(), swap() { const t = p.read; p.read = p.write; p.write = t; } }; return p; };
      const vel = floatOK ? pair() : null, dye = floatOK ? pair() : null, prs = floatOK ? pair() : null, div = floatOK ? rt() : null;

      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
      const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      const mats = [];
      const mat = (frag, uniforms) => { const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false }); mats.push(m); return m; };
      const v3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);

      const advect = mat(ADVECT, { tVel: { value: null }, tSrc: { value: null }, uDt: { value: 0.016 }, uKeep: { value: 1 } });
      const splat = mat(SPLAT, { tSrc: { value: null }, uPoint: { value: new THREE.Vector2() }, uValue: { value: new THREE.Vector3() }, uRadius: { value: M.radius }, uAspect: { value: 1 } });
      const divergence = mat(DIVERGENCE, { tVel: { value: null }, uTexel: { value: texel } });
      const pressure = mat(PRESSURE, { tPrs: { value: null }, tDiv: { value: null }, uTexel: { value: texel }, uAlpha: { value: M.alpha }, uBeta: { value: M.beta } });
      const gradient = mat(GRADIENT, { tPrs: { value: null }, tVel: { value: null }, uTexel: { value: texel } });
      const scale = mat(SCALE, { tSrc: { value: null }, uKeep: { value: 0.8 } });
      const sun = mat(SUN, {
        tVel: { value: vel ? vel.read.texture : null }, tDye: { value: dye ? dye.read.texture : null },
        uTime: { value: 4.2 }, uAspect: { value: 1 }, uPx: { value: 0.001 }, uFluid: { value: floatOK ? 1 : 0 },
        uFresThick: { value: M.fresnelThickness }, uFresStr: { value: M.fresnelStrength },
        uSpotScale: { value: M.spotScale }, uSpotSpeed: { value: M.spotSpeed }, uMatcap: { value: M.matcap },
        uSphere: { value: new THREE.Vector3(0, -1.5, 1) },
        uBg: { value: v3(rgb(root, "--bg")) }, uSurf: { value: v3(rgb(root, "--surface")) },
        uLime: { value: v3(rgb(root, "--lime")) }, uMuted: { value: v3(rgb(root, "--muted")) },
      });
      if (!floatOK) { const blank = new THREE.DataTexture(new Uint8Array(4), 1, 1); blank.needsUpdate = true; targets.push({ dispose: () => blank.dispose() }); sun.uniforms.tVel.value = blank; sun.uniforms.tDye.value = blank; }
      const quad = new THREE.Mesh(geo, sun);
      quad.frustumCulled = false;
      const scene = new THREE.Scene();
      scene.add(quad);
      const pass = (m, target) => { quad.material = m; renderer.setRenderTarget(target); renderer.render(scene, cam); };

      /* sphere layout: a dome over the lower frame (Casa: the sun's crown at ~30-40 % from the top) */
      let W = 1, H = 1, aspect = 1;
      const rest = { y: 0, r: 1 };
      function layout() {
        aspect = W / H;
        if (aspect >= 1) { rest.r = 0.95; rest.y = 0.1 - rest.r; }       // crown 40 % from the top
        else { rest.r = Math.max(0.36, 0.42 * Math.min(1, aspect / 0.46)); rest.y = -0.03 - rest.r; }
      }
      function resize() {
        W = Math.max(1, screen.clientWidth); H = Math.max(1, screen.clientHeight);
        renderer.setSize(W, H, false);
        layout();
        sun.uniforms.uAspect.value = aspect;
        sun.uniforms.uPx.value = 1 / H;
        splat.uniforms.uAspect.value = aspect;
        if (!running) draw();
      }

      /* pointer */
      const P = { x: 0.5, y: 0.25, px: -1, py: -1, user: false, last: -1e9 };
      const setPointer = (cx, cy) => {
        const r = screen.getBoundingClientRect();
        if (!r.width) return;
        const now = performance.now();
        if (!P.user || now - P.last > 400) P.px = -1;
        P.x = (cx - r.left) / r.width; P.y = 1 - (cy - r.top) / r.height;
        P.user = true; P.last = now;
      };
      const opts = { signal: ctx.signal, passive: true };
      screen.addEventListener("pointermove", (e) => { if (e.pointerType !== "touch") setPointer(e.clientX, e.clientY); }, opts);
      screen.addEventListener("touchstart", (e) => { const t = e.touches[0]; if (t) setPointer(t.clientX, t.clientY); }, opts);
      screen.addEventListener("touchmove", (e) => { const t = e.touches[0]; if (t) setPointer(t.clientX, t.clientY); }, opts);

      let autoT = 0;
      function autoPath(dt) {
        autoT += dt;
        const t = autoT * 0.6;
        const crown = 0.5 + rest.y + rest.r;            // dome top in uv
        const ax = 0.5 + 0.34 * Math.sin(t * 0.9) + 0.06 * Math.sin(t * 2.3 + 1.0);
        const ay = Math.max(0.08, crown * (0.45 + 0.3 * Math.sin(t * 1.37 + 0.4)));
        const k = 1 - Math.exp(-dt / 0.3);
        P.x += (ax - P.x) * k; P.y += (ay - P.y) * k;
      }

      function step(dt) {
        if (!floatOK) return;
        if (P.px < 0) { P.px = P.x; P.py = P.y; }
        let fx = (P.x - P.px) / dt, fy = (P.y - P.py) / dt;   // uv per second
        P.px = P.x; P.py = P.y;
        const sp = Math.hypot(fx, fy);
        if (sp > 3) { fx *= 3 / sp; fy *= 3 / sp; }
        // advect velocity (viscosity 0.9999 per step) and dye
        advect.uniforms.uDt.value = dt;
        advect.uniforms.tVel.value = vel.read.texture; advect.uniforms.tSrc.value = vel.read.texture;
        advect.uniforms.uKeep.value = Math.pow(M.viscosity, dt * 60) * Math.pow(0.992, dt * 60);
        pass(advect, vel.write); vel.swap();
        advect.uniforms.tVel.value = vel.read.texture; advect.uniforms.tSrc.value = dye.read.texture;
        advect.uniforms.uKeep.value = Math.pow(0.982, dt * 60);
        pass(advect, dye.write); dye.swap();
        if (sp > 0.02) {
          splat.uniforms.uRadius.value = U.radius;
          splat.uniforms.uPoint.value.set(P.x, P.y);
          splat.uniforms.uValue.value.set(fx * 0.9, fy * 0.9, 0);
          splat.uniforms.tSrc.value = vel.read.texture;
          pass(splat, vel.write); vel.swap();
          splat.uniforms.uValue.value.set(Math.min(0.35, sp * dt * 7), 0, 0); // heat follows distance moved, so a slow hand never saturates
          splat.uniforms.tSrc.value = dye.read.texture;
          pass(splat, dye.write); dye.swap();
        }
        divergence.uniforms.tVel.value = vel.read.texture;
        pass(divergence, div);
        scale.uniforms.tSrc.value = prs.read.texture;
        pass(scale, prs.write); prs.swap();
        pressure.uniforms.tDiv.value = div.texture;
        for (let i = 0; i < ITER; i++) { pressure.uniforms.tPrs.value = prs.read.texture; pass(pressure, prs.write); prs.swap(); }
        gradient.uniforms.tPrs.value = prs.read.texture; gradient.uniforms.tVel.value = vel.read.texture;
        pass(gradient, vel.write); vel.swap();
      }
      function draw() {
        const u = sun.uniforms;
        const lift = (1 - U.rise) * (0.55 + rest.r * 0.35);
        u.uSphere.value.set(0, rest.y - lift, rest.r * (0.94 + 0.06 * U.rise));
        if (floatOK) { u.tVel.value = vel.read.texture; u.tDye.value = dye.read.texture; }
        pass(sun, null);
      }

      let raf = 0, last = 0, running = false, visible = true, alive = true;
      function frame(now) {
        raf = 0;
        if (!running) return;
        const dt = Math.min(0.05, Math.max(0.001, (now - (last || now)) / 1000)) || 0.016;
        last = now;
        sun.uniforms.uTime.value += dt * M.timeRate;
        const idle = !P.user || now - P.last > (coarse ? 2600 : 4000);
        if (preview || idle) autoPath(dt);
        step(dt);
        draw();
        raf = requestAnimationFrame(frame);
      }
      function update() {
        const want = alive && visible && !ctx.paused && !ctx.reducedMotion;
        if (want === running) return;
        running = want;
        if (running) { last = 0; raf = requestAnimationFrame(frame); }
        else if (raf) { cancelAnimationFrame(raf); raf = 0; }
      }

      /* reduced motion: one designed frame with a baked stir across the dome */
      function bakeStill() {
        sun.uniforms.uTime.value = 9.3;
        const crown = 0.5 + rest.y + rest.r;
        for (let i = 0; i <= 50; i++) {
          const t = i / 50;
          P.x = 0.22 + 0.56 * t;
          P.y = crown * (0.62 + 0.18 * Math.sin(t * Math.PI * 2));
          step(1 / 60);
        }
        for (let i = 0; i < 18; i++) step(1 / 60); // let the stir relax into a soft smear
        draw();
      }

      const ro = new ResizeObserver(resize);
      ro.observe(screen);
      const io = new IntersectionObserver((entries) => {
        const e = entries[entries.length - 1];
        visible = e.isIntersecting;
        if (visible && !started && !preview && !ctx.reducedMotion && e.intersectionRatio > 0.3) startIntro();
        update();
      }, { threshold: [0, 0.3, 0.6] });
      io.observe(screen);
      const offPause = ctx.onPause(update);
      canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); alive = false; update(); canvas.style.visibility = "hidden"; }, { signal: ctx.signal });

      resize();
      if (ctx.reducedMotion) bakeStill();
      else { draw(); update(); }

      return {
        play() {
          // preview: the rise is the signature, so it comes round again every ~6 s
          startIntro();
          const cycle = () => { sinkThenRise(); cycleCall = ctx.add(() => gsap.delayedCall(6.2, cycle)); };
          cycleCall = ctx.add(() => gsap.delayedCall(6.2, cycle));
        },
        replay() { if (!ctx.reducedMotion) sinkThenRise(); },
        destroy() {
          alive = false;
          update();
          if (sinkTween) sinkTween.kill();
          if (cycleCall) cycleCall.kill();
          intro.kill();
          io.disconnect(); ro.disconnect(); offPause();
          targets.forEach((t) => t.dispose());
          mats.forEach((m) => m.dispose());
          geo.dispose();
          renderer.dispose();
          renderer.forceContextLoss();
        },
      };
    },
  });
})();
