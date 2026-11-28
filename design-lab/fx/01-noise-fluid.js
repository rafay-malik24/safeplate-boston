/* 01 · Noise fluid. After Amaterasu (Exo Ape, 2024): a full-bleed three-layer Perlin gradient that
   drifts slowly, a pointer flowmap that drags a soft trail through it, and a light "splash" that
   floods the frame and settles before the headline rises. Shaders and JS written from scratch for
   SafePlate; numbers are the uniform values traced on the live site (research/traces/REF-H03). */
(function () {
  "use strict";
  const h = LAB.h;

  /* Measured (REF-H03 hero-desktop analysis.json, uniform series on the real GPU). */
  const M = {
    timeRate: 0.2237,                 // uTime advance per second
    scale: 0.25, layerAmp: 0.587,
    // [freq, speed, noiseScale, intensity, noiseTime] per layer
    layers: [[0.554, 0.2, 0.272, 0.3, 0.5], [0.75, 0.15, 0.1, 0.538, 1.0], [1.0, 0.1, 0.5, 0.4, 0.8]],
    smoothLow: -0.283, smoothHigh: 1.478,
    curveA: 0.22, curveB: 0.82, curveScaleX: 1.37, curveMix: 0.37, verticalX: 0.11, verticalY: 2.17,
    colorWeight: 0.33, colorMax: 0.85, mouse: 0.05,
    // uVerticalY read 2.17, but the source shader wasn't saved and in ours it sets the band width, which
    // gave one narrow band; the filmstrip shows a wide lit sheet over most of the frame, so 1.5 here.
    sheet: 1.5,
    falloff: 0.15, dissipation: 0.98, smoothing: 1, maxVel: 1.14,
  };
  // uSplashTransition 0.98 -> 0: held ~290 ms after the click, then 1640 ms (fit rmse 0.005).
  // uTransition 0 -> 1: starts 1008 ms after the click, 1639 ms (fit rmse 0.016).
  CustomEase.create("fx01-splash", "M0,0 C0.45,0.05 0.35,1.05 1,1");
  CustomEase.create("fx01-reveal", "M0,0 C0.55,-0.05 0.45,1.05 1,1");

  const CSS = `
.fx01-screen { position: relative; height: var(--stage-h); overflow: hidden; container-type: size; background: var(--bg); touch-action: pan-y; }
.fx01-poster { position: absolute; inset: 0;
  background:
    radial-gradient(70% 55% at 30% 34%, color-mix(in srgb, var(--lime) 34%, transparent), transparent 70%),
    radial-gradient(60% 50% at 78% 70%, color-mix(in srgb, var(--muted) 40%, transparent), transparent 72%),
    linear-gradient(155deg, var(--surface-2) 0%, var(--bg) 62%); }
/* filter: an own render surface. Without it Chromium culls the top of a scrolled WebGL canvas
   when a fixed element (the picks bar) overlaps it, measuring the visible rect upside down. */
.fx01-canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; filter: opacity(1); }
.fx01-ui { position: absolute; inset: 0; display: flex; flex-direction: column; justify-content: space-between;
  padding: clamp(18px, 4.6cqh, 48px) var(--gutter); pointer-events: none; }
.fx01-top { display: flex; justify-content: flex-end; }
.fx01-meta { display: grid; gap: 8px; justify-items: end; text-align: right; }
.fx01-meta .lab-label { color: var(--ink); opacity: 0.72; }
.fx01-bottom { display: grid; gap: clamp(14px, 2.4cqh, 26px); justify-items: start; max-width: 100%; }
.fx01-title { margin: 0; color: var(--ink); font-size: min(clamp(2.5rem, 6.4cqw, 6.75rem), 13.5cqh); max-width: 11.5ch; }
.fx01-mask { display: inline-block; overflow: hidden; vertical-align: top; padding: 0 0.04em 0.12em; margin: 0 -0.04em -0.12em; }
.fx01-word { display: inline-block; }
.fx01-line { margin: 0; max-width: 30ch; text-wrap: balance; font-size: clamp(15px, 1.3cqw, 19px); line-height: 1.45; color: var(--ink); }
.fx01-hint { display: inline-flex; align-items: center; gap: 10px; }
.fx01-hint::before { content: ""; width: 26px; height: 1px; background: currentColor; }
@container (max-width: 560px) {
  .fx01-title { max-width: 9.5ch; }
  .fx01-top { justify-content: flex-start; }
  .fx01-meta { justify-items: start; text-align: left; }
}`;

  /* ---------------------------------------------------------------- shaders */
  const VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

  // Gradient noise on a fract-hash lattice (quintic fade). Range roughly -1..1.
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

  // Flowmap: rg = pointer velocity (px/ms), b = strength. Decays by uDissipation per 60 Hz frame.
  const FLOW_FRAG = /* glsl */ `
uniform sampler2D tPrev;
uniform vec2 uMouse, uVel, uTexel;
uniform float uFalloff, uStrength, uDissipation, uSmoothing, uAspect;
varying vec2 vUv;
void main() {
  vec4 c = texture2D(tPrev, vUv);
  vec4 nb = texture2D(tPrev, vUv + vec2(uTexel.x, 0.0)) + texture2D(tPrev, vUv - vec2(uTexel.x, 0.0))
          + texture2D(tPrev, vUv + vec2(0.0, uTexel.y)) + texture2D(tPrev, vUv - vec2(0.0, uTexel.y));
  c = mix(c, nb * 0.25, 0.12 * uSmoothing) * uDissipation;
  vec2 d = vUv - uMouse;
  d.x *= uAspect;
  float fall = smoothstep(uFalloff, 0.0, length(d));   // falloff = stamp radius
  fall *= fall * uStrength;                             // squared: a soft edge, no hard disc
  vec3 stamp = vec3(uVel, 1.0 - pow(1.0 - min(1.0, length(uVel) * 1.6), 3.0));   // a slow finger still leaves light
  c.rgb = mix(c.rgb, stamp, clamp(fall, 0.0, 1.0));
  c.a = 1.0;
  gl_FragColor = c;
}`;

  const GRAD_FRAG = /* glsl */ `
uniform sampler2D tFlow;
uniform float uTime, uAspect, uSplash, uScale, uLayerAmp, uSmoothLow, uSmoothHigh;
uniform float uCurveA, uCurveB, uCurveScaleX, uCurveMix, uVerticalX, uSheet, uWeight, uMax, uShift, uScrim;
uniform vec4 uL1, uL2, uL3, uBox1, uBox2;
uniform vec3 uNT, uC0, uC1, uC2, uCm, uC3;
uniform vec2 uMouse;
varying vec2 vUv;
${NOISE}
float layer(vec2 p, vec4 L, float nt, float seed) {
  float t = uTime * L.y;
  vec2 w = vec2(fxNoise(vec3(p * L.x * 1.7 + seed, t * nt)), fxNoise(vec3(p * L.x * 1.7 - seed, t * nt + 4.1)));
  return fxNoise(vec3((p + w * L.z) * L.x / (uScale * 2.0), t + seed));
}
float boxMask(vec2 uv, vec4 b, float soft) {
  vec2 c = (b.xy + b.zw) * 0.5, hs = (b.zw - b.xy) * 0.5;
  vec2 q = abs((uv - c) * vec2(uAspect, 1.0)) - hs * vec2(uAspect, 1.0);
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
  return 1.0 - smoothstep(-0.04, soft, d);
}
void main() {
  vec4 fl = texture2D(tFlow, vUv);
  vec2 fv = fl.rg * fl.b;
  // the trail drags the whole field along the stroke (sheet and noise alike)
  vec2 uv = vUv - fv * vec2(1.0 / uAspect, 1.0) * 0.42;
  vec2 p = (uv - 0.5) * vec2(uAspect, 1.0);
  p -= fv * 0.35;
  p += uMouse * 0.05;
  p *= mix(1.0, 0.62, uSplash);
  float n1 = layer(p, uL1, uNT.x, 1.3), n2 = layer(p, uL2, uNT.y, 7.9), n3 = layer(p, uL3, uNT.z, 3.7);
  float hgt = (n1 * uL1.w + n2 * uL2.w + n3 * uL3.w) * uLayerAmp;
  // a curved sheet of light, upper left to lower right (flatter on tall screens)
  float x = uv.x * min(1.0, uAspect);
  float straight = mix(uCurveB, uCurveA, x);
  float curved = mix(uCurveB, uCurveA, smoothstep(0.0, 1.0, x * uCurveScaleX - 0.18));
  float yc = mix(straight, curved, uCurveMix) + uShift;
  float d = (uv.y - yc) * uSheet + (uv.x - 0.5) * uVerticalX + hgt;
  float g = 1.0 - smoothstep(uSmoothLow, uSmoothHigh, abs(d));
  // the trail lights up as it drags: lit on its leading side, shaded behind
  float smoke = 0.5 + 0.5 * smoothstep(-0.5, 0.5, n1 + n3);   // the wake breaks up like lit steam, not a solid stroke
  g += fl.b * 0.28 * smoke + dot(fv, vec2(0.62, 0.78)) * 0.12;
  // splash: light pours in through the noise (not a flat flash) and tops out at the olive, never lime
  float flood = uSplash * (1.0 - 0.45 * length((vUv - vec2(0.3, 0.8)) * vec2(uAspect, 1.0)));
  flood *= 0.65 + 0.35 * smoothstep(-0.4, 0.6, hgt);
  g = max(g, min(flood, 0.78));
  g = clamp(g, 0.0, 1.0) * uMax;
  // three tonal fields: layer 2 slides the colour stops, layer 3 lifts a mottled mid-tone, the lime crest stays narrow
  float sh = n2 * 0.14;
  vec3 col = mix(uC0, uC1, smoothstep(0.0, uWeight + sh, g));
  col = mix(col, uC2, smoothstep(uWeight + sh, uWeight * 2.0 + sh, g));
  col = mix(col, uCm, smoothstep(0.42, 0.8, g) * smoothstep(-0.25, 0.45, n3) * 0.8);
  col = mix(col, uC3, smoothstep(uWeight * 2.0 + sh * 0.5, 1.0, g));
  col += uC3 * fl.b * 0.2 * smoke;
  // soft shade behind the DOM text so the lime type keeps its contrast
  float s = max(boxMask(vUv, uBox1, 0.26), boxMask(vUv, uBox2, 0.14));
  col = mix(col, uC0, s * 0.62 * uScrim);
  // fine grain against banding
  float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  col += (n - 0.5) * 0.014;
  gl_FragColor = vec4(col, 1.0);
}`;

  /* ---------------------------------------------------------------- helpers */
  function rgb(el, name) {
    let s = getComputedStyle(el).getPropertyValue(name).trim().replace("#", "");
    if (s.length === 3) s = s.split("").map((c) => c + c).join("");
    const n = parseInt(s || "000000", 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }
  function makeGL(canvas, alpha) {
    const attrs = { alpha: !!alpha, antialias: false, depth: false, stencil: false, premultipliedAlpha: true, powerPreference: "high-performance" };
    try { return canvas.getContext("webgl2", attrs); } catch (e) { return null; }
  }

  LAB.register({
    id: "01",
    slug: "noise-fluid",
    name: "Noise fluid",
    category: "hero",
    idea: 1,
    inspiredBy: {
      site: "Amaterasu", designer: "Exo Ape", award: "Awwwards Site of the Day + Developer Award", year: 2024, url: "https://amaterasu.ai/",
      effect: "full-bleed three-layer Perlin gradient drifting slowly, a pointer flowmap trail through it, and a light splash that settles before the headline rises",
      measured: "uTime +0.22/s; layers freq 0.554 / 0.75 / 1.0, speed 0.2 / 0.15 / 0.1, noise scale 0.272 / 0.1 / 0.5, intensity 0.3 / 0.538 / 0.4; scale 0.25, layer amp 0.587, band smoothstep −0.283…1.478, curve 0.22 / 0.82; flowmap falloff 0.15, dissipation 0.98 per frame, velocity ≤ 1.14; splash 0.98 → 0 over 1640 ms, headline 0 → 1 over 1640 ms (fitted cubic-beziers)",
    },
    scroll: false,
    frame: "page",
    height: 1,
    webgl: true,

    async mount(root, ctx) {
      const idea = LAB.copy.ideas[1];
      const preview = ctx.mode === "preview";
      const coarse = matchMedia("(hover: none), (pointer: coarse)").matches;

      /* DOM: real text over an aria-hidden canvas */
      const words = idea.headline.split(" ");
      const wordEls = words.map((w) => h("span", { class: "fx01-word" }, w));
      const titleKids = [];
      wordEls.forEach((el, i) => { titleKids.push(h("span", { class: "fx01-mask" }, el)); if (i < wordEls.length - 1) titleKids.push(" "); });
      const title = h("h3", { class: "fx01-title lab-display" }, titleKids);
      const line = h("p", { class: "fx01-line" }, idea.line);
      const hint = h("p", { class: "lab-label fx01-hint" }, coarse ? "Drag to stir the light" : "Move to stir the light");
      const label = h("p", { class: "lab-label" }, "Idea 1 · " + idea.name);
      const asof = h("p", { class: "lab-label" }, "City of Boston data · as of " + LAB.copy.asOf);
      const meta = h("div", { class: "fx01-meta" }, label, asof);
      // the hint only makes sense while something reacts to it
      const bottom = h("div", { class: "fx01-bottom" }, title, line, ctx.reducedMotion ? null : hint);
      const poster = h("div", { class: "fx01-poster", "aria-hidden": "true" });
      const canvas = h("canvas", { class: "fx01-canvas", "aria-hidden": "true" });
      const screen = h("div", { class: "fx01-screen" },
        h("style", null, CSS), poster, canvas,
        h("div", { class: "fx01-ui" }, h("div", { class: "fx01-top" }, meta), bottom));
      root.append(screen);

      /* intro: splash floods and recedes, then the headline rises out of its line masks */
      const U = { splash: 1, reveal: 0 };
      const quiet = [line, hint, meta];
      const intro = gsap.timeline({ paused: true })
        .fromTo(U, { splash: 1 }, { splash: 0.98, duration: 0.29, ease: "none" }, 0)
        .to(U, { splash: 0, duration: 1.64, ease: "fx01-splash" }, 0.29)
        .fromTo(wordEls, { yPercent: 115 }, { yPercent: 0, duration: 1.64, ease: "fx01-reveal", stagger: 0.045 }, 1.0)
        .fromTo(U, { reveal: 0 }, { reveal: 1, duration: 1.64, ease: "fx01-reveal" }, 1.0)
        .fromTo(quiet, { opacity: 0 }, { opacity: 1, duration: 1.2, ease: "fx01-reveal", stagger: 0.08 }, 1.45);
      if (ctx.reducedMotion) intro.progress(1);

      let started = false;
      let cycleCall = null, rampTween = null;
      const startIntro = () => { started = true; intro.restart(); };
      const rampThenIntro = () => {
        if (rampTween) rampTween.kill();
        rampTween = ctx.add(() => gsap.to(U, { splash: 1, duration: 0.32, ease: "power2.out", onComplete: startIntro }));
      };

      /* WebGL */
      const THREE = await LAB.three;
      if (ctx.signal.aborted) return { destroy() {} };
      const gl = makeGL(canvas, false);
      if (!gl) {
        canvas.remove();
        if (!ctx.reducedMotion) startIntro();
        return { play: startIntro, replay: startIntro, destroy() {} };
      }
      const renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: false });
      renderer.autoClear = false;
      const phone = coarse || root.clientWidth < 700;
      const dprCap = preview ? Math.max(0.5, Math.min(1, (ctx.scale || 1) * devicePixelRatio)) : Math.min(devicePixelRatio, phone ? 1 : 1.5);
      renderer.setPixelRatio(dprCap);

      const floatOK = renderer.extensions.has("EXT_color_buffer_float") || renderer.extensions.has("EXT_color_buffer_half_float");
      const FLOW = preview ? 96 : 128;
      const rtOpts = { type: floatOK ? THREE.HalfFloatType : THREE.UnsignedByteType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, stencilBuffer: false, wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping };
      let rtA = new THREE.WebGLRenderTarget(FLOW, FLOW, rtOpts);
      let rtB = new THREE.WebGLRenderTarget(FLOW, FLOW, rtOpts);

      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
      const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      const v3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);

      const flowMat = new THREE.ShaderMaterial({
        vertexShader: VERT, fragmentShader: FLOW_FRAG, depthTest: false, depthWrite: false,
        uniforms: {
          tPrev: { value: rtA.texture }, uMouse: { value: new THREE.Vector2(0.5, 0.5) }, uVel: { value: new THREE.Vector2() },
          uTexel: { value: new THREE.Vector2(1 / FLOW, 1 / FLOW) }, uFalloff: { value: M.falloff }, uStrength: { value: 0 },
          uDissipation: { value: M.dissipation }, uSmoothing: { value: M.smoothing }, uAspect: { value: 1 },
        },
      });
      const L = M.layers;
      const gradMat = new THREE.ShaderMaterial({
        vertexShader: VERT, fragmentShader: GRAD_FRAG, depthTest: false, depthWrite: false,
        uniforms: {
          tFlow: { value: rtA.texture }, uTime: { value: 6.3 }, uAspect: { value: 1 }, uSplash: { value: U.splash },
          uScale: { value: M.scale }, uLayerAmp: { value: M.layerAmp }, uSmoothLow: { value: M.smoothLow }, uSmoothHigh: { value: M.smoothHigh },
          uCurveA: { value: M.curveA }, uCurveB: { value: M.curveB }, uCurveScaleX: { value: M.curveScaleX }, uCurveMix: { value: M.curveMix },
          uVerticalX: { value: M.verticalX }, uSheet: { value: M.sheet }, uWeight: { value: M.colorWeight }, uMax: { value: M.colorMax },
          uShift: { value: 0 }, uScrim: { value: U.reveal },
          uL1: { value: new THREE.Vector4(L[0][0], L[0][1], L[0][2], L[0][3]) },
          uL2: { value: new THREE.Vector4(L[1][0], L[1][1], L[1][2], L[1][3]) },
          uL3: { value: new THREE.Vector4(L[2][0], L[2][1], L[2][2], L[2][3]) },
          uNT: { value: new THREE.Vector3(L[0][4], L[1][4], L[2][4]) },
          uBox1: { value: new THREE.Vector4(0, 0, 0, 0) }, uBox2: { value: new THREE.Vector4(0, 0, 0, 0) },
          uC0: { value: v3(rgb(root, "--bg")) }, uC1: { value: v3(rgb(root, "--surface-2")) },
          uC2: { value: v3(rgb(root, "--line-strong")) }, uCm: { value: v3(rgb(root, "--muted")) }, uC3: { value: v3(rgb(root, "--lime")) },
          uMouse: { value: new THREE.Vector2() },
        },
      });
      const quad = new THREE.Mesh(geo, flowMat);
      quad.frustumCulled = false;
      const scene = new THREE.Scene();
      scene.add(quad);

      /* sizing + text boxes (the shader shades softly behind them) */
      let W = 1, H = 1;
      const boxOf = (el) => {
        const s = screen.getBoundingClientRect(), r = el.getBoundingClientRect();
        if (!s.width || !s.height) return [0, 0, 0, 0];
        return [(r.left - s.left) / s.width, 1 - (r.bottom - s.top) / s.height, (r.right - s.left) / s.width, 1 - (r.top - s.top) / s.height];
      };
      function measure() {
        const b1 = boxOf(bottom), b2 = boxOf(meta);
        gradMat.uniforms.uBox1.value.set(b1[0], b1[1], b1[2], b1[3]);
        gradMat.uniforms.uBox2.value.set(b2[0], b2[1], b2[2], b2[3]);
      }
      function resize() {
        W = Math.max(1, screen.clientWidth); H = Math.max(1, screen.clientHeight);
        renderer.setSize(W, H, false);
        const aspect = W / H;
        gradMat.uniforms.uAspect.value = aspect;
        flowMat.uniforms.uAspect.value = aspect;
        gradMat.uniforms.uShift.value = aspect < 1 ? 0.2 * (1 - aspect) : 0;
        measure();
        if (!running) draw();
      }

      /* pointer: mouse moves, touch drags (touch events keep coming while the page scrolls), or an idle path */
      const P = { x: 0.5, y: 0.5, px: -1, py: -1, vx: 0, vy: 0, user: false, last: -1e9, ex: 0, ey: 0 };
      const setPointer = (cx, cy) => {
        const r = screen.getBoundingClientRect();
        if (!r.width) return;
        const now = performance.now();
        if (!P.user || now - P.last > 400) P.px = -1; // fresh contact: no streak from the old spot
        P.x = (cx - r.left) / r.width; P.y = 1 - (cy - r.top) / r.height;
        P.user = true; P.last = now;
      };
      const opts = { signal: ctx.signal, passive: true };
      screen.addEventListener("pointermove", (e) => { if (e.pointerType !== "touch") setPointer(e.clientX, e.clientY); }, opts);
      screen.addEventListener("touchstart", (e) => { const t = e.touches[0]; if (t) { setPointer(t.clientX, t.clientY); P.px = -1; } }, opts);
      screen.addEventListener("touchmove", (e) => { const t = e.touches[0]; if (t) setPointer(t.clientX, t.clientY); }, opts);

      let autoT = 0;
      const pathX = (t) => 0.5 + 0.3 * Math.sin(t * 0.83 + 0.6) + 0.07 * Math.sin(t * 2.1);
      const pathY = (t) => 0.56 + 0.2 * Math.sin(t * 1.21 + 1.9) + 0.05 * Math.cos(t * 1.7);
      P.x = P.px = pathX(0); P.y = P.py = pathY(0);   // start on the path: no opening stroke
      function autoPath(dt) {
        autoT += dt;
        const t = autoT * 0.8;
        const ax = pathX(t), ay = pathY(t);
        const k = 1 - Math.exp(-dt / 0.35); // glide onto the path instead of jumping to it
        P.x += (ax - P.x) * k; P.y += (ay - P.y) * k;
      }

      let src = rtA, dst = rtB;
      function stepFlow(dt) {
        const fu = flowMat.uniforms;
        if (P.px < 0) { P.px = P.x; P.py = P.y; }
        const ms = Math.max(1, dt * 1000);
        let vx = ((P.x - P.px) * W) / ms, vy = ((P.y - P.py) * H) / ms;
        const len = Math.hypot(vx, vy);
        if (len > M.maxVel) { vx *= M.maxVel / len; vy *= M.maxVel / len; }
        const k = 1 - Math.exp(-dt / 0.06);
        P.vx += (vx - P.vx) * k; P.vy += (vy - P.vy) * k;
        P.px = P.x; P.py = P.y;
        const speed = Math.hypot(P.vx, P.vy);
        fu.tPrev.value = src.texture;
        fu.uMouse.value.set(P.x, P.y);
        fu.uVel.value.set(P.vx, P.vy);
        fu.uStrength.value = Math.min(1, speed * 6);
        fu.uDissipation.value = Math.pow(M.dissipation, dt * 60);
        quad.material = flowMat;
        renderer.setRenderTarget(dst);
        renderer.render(scene, cam);
        renderer.setRenderTarget(null);
        const t = src; src = dst; dst = t;
      }
      function draw() {
        const gu = gradMat.uniforms;
        gu.tFlow.value = src.texture;
        gu.uSplash.value = U.splash;
        gu.uScrim.value = U.reveal;
        gu.uMouse.value.set(P.ex, P.ey);
        quad.material = gradMat;
        renderer.setRenderTarget(null);
        renderer.render(scene, cam);
      }

      /* loop: runs only while in view, not paused, motion allowed */
      let raf = 0, last = 0, running = false, visible = true, alive = true;
      function frame(now) {
        raf = 0;
        if (!running) return;
        const dt = Math.min(0.05, Math.max(0.001, (now - (last || now)) / 1000)) || 0.016;
        last = now;
        gradMat.uniforms.uTime.value += dt * M.timeRate;
        const idle = !P.user || now - P.last > (coarse ? 2600 : 4000);
        if (preview || idle) autoPath(dt);
        const k = 1 - Math.exp(-dt / 0.45);
        P.ex += ((P.x - 0.5) * 2 - P.ex) * k; P.ey += ((P.y - 0.5) * 2 - P.ey) * k;
        stepFlow(dt);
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

      /* reduced motion: one designed frame (a baked S-curve trail through the sheet) */
      function bakeStill() {
        gradMat.uniforms.uTime.value = 7.4;
        const steps = 64;
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          P.x = 0.08 + 0.97 * t;                 // run off the right edge: no bulb where the stroke stops
          P.y = 0.62 + 0.16 * Math.sin(t * Math.PI * 1.6);
          stepFlow(1 / 60);
        }
        P.vx = P.vy = 0;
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
      const onLost = (e) => { e.preventDefault(); alive = false; update(); canvas.style.visibility = "hidden"; };
      canvas.addEventListener("webglcontextlost", onLost, { signal: ctx.signal });
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (alive) measure(); });

      resize();
      if (ctx.reducedMotion) bakeStill();
      else { draw(); update(); }

      return {
        play() {
          // preview: replay the splash every few seconds while the idle path stirs the trail
          startIntro();
          const cycle = () => { rampThenIntro(); cycleCall = ctx.add(() => gsap.delayedCall(6.2, cycle)); };
          cycleCall = ctx.add(() => gsap.delayedCall(6.2, cycle));
        },
        replay() { if (ctx.reducedMotion) return; rampThenIntro(); },
        destroy() {
          alive = false;
          update();
          if (cycleCall) cycleCall.kill();
          if (rampTween) rampTween.kill();
          intro.kill();
          io.disconnect(); ro.disconnect(); offPause();
          rtA.dispose(); rtB.dispose();
          flowMat.dispose(); gradMat.dispose(); geo.dispose();
          renderer.dispose();
          renderer.forceContextLoss();
        },
      };
    },
  });
})();
