/* 17 Particle number · after mesh3d "The state of the gallery" (REF-BF4a, Majo Puterka, Awwwards SOTD
   2026). A WebGL point field drifts like low terrain; on each chapter the figure (9,412 · 71% · 3,184 · 23)
   assembles out of it in ≈ 1.7 s while the label rises letter by letter inside word masks (translateY
   100 % → 0, 700 ms cubic-bezier(0.22, 1, 0.36, 1), 35 ms stagger, opacity 700 ms ease), the exact count
   sits as a superscript, and a small-caps line follows (320 ms transform + 280 ms opacity, 18 ms
   stagger). Moving on disperses the figure back into the field. Chapters change on click, buttons or
   ← → keys; scroll is never hijacked. The figure is also real DOM text (transparent over the canvas;
   stippled in the poster). Reduced motion / no WebGL / Save-Data: a static stippled poster. */
(function () {
  "use strict";
  const h = LAB.h;

  const RISE = CustomEase.get("fx17-rise") || CustomEase.create("fx17-rise", "M0,0 C0.22,1 0.36,1 1,1");
  const CSSEASE = CustomEase.get("fx17-css") || CustomEase.create("fx17-css", "M0,0 C0.25,0.1 0.25,1 1,1");
  const LETTER = 0.7, STAGGER = 0.035;          // authored label transition + per-letter delay
  const LINE_T = 0.32, LINE_O = 0.28, LINE_S = 0.018;
  const FORM = 1.7, SCATTER = 0.55;             // s: particles converge / disperse
  const FOV = 40, CZ = 10;

  const fmt = (n) => Number(n).toLocaleString("en-US");
  const S = LAB.copy.stats;
  // canonical definitions, shared by every effect (data as of Nov 1, 2026)
  const CH = [
    { big: fmt(S.inspectionsLastYear), label: "Inspections, last 12 months", sup: fmt(S.inspectionsLastYear), line: "November 2025 to October 2026, visits and re-checks." },
    { big: Math.round(S.passRate * 100) + "%", label: "Passed inspection", sup: "of " + fmt(S.inspectionsLastYear), line: "Share of those inspections with a Pass result." },
    { big: fmt(S.establishments), label: "Food establishments", sup: fmt(S.establishments), line: "Active and licensed, as of November 1, 2026." },
    { big: String(S.neighborhoods), label: "Neighborhoods", sup: String(S.neighborhoods), line: "From East Boston to West Roxbury." },
  ];

  const VERT = `
uniform float uTime, uMix, uSize, uNumSize, uPR, uTan, uAspect, uJit, uSwirl;
uniform vec4 uHole, uHole2;  // label + line boxes in NDC: centre xy, half size zw
attribute vec3 aField;   // u (-1..1), depth (0..1), seed
attribute vec3 aTarget;  // numeral target (world xy) + on flag
attribute vec4 aRand;    // delay, kind (0 field, 1 numeral, 2 dust), r1, r2
varying float vA;
varying float vP;
varying float vTone;
vec3 field(vec3 f, float t, float kind) {
  float z = mix(5.2, -22.0, pow(f.y, 1.35));
  float dist = ${CZ.toFixed(1)} - z;
  float halfW = uTan * uAspect * dist * 1.25;
  float halfH = uTan * dist;
  float x = f.x * halfW + sin(t * 0.07 + f.z * 6.2831) * 0.35;
  float swell = sin(x * 0.21 + t * 0.30 + z * 0.10) * cos(z * 0.20 - t * 0.19)
              + 0.3 * sin(x * 0.63 - t * 0.43 + f.z * 2.0);
  float y = -1.55 + swell * (0.3 + 1.4 * f.y);
  if (kind > 1.5) y = mix(-1.2, halfH * 0.95, fract(f.z * 7.13 + t * 0.004)) + sin(t * 0.2 + f.z * 30.0) * 0.08;
  return vec3(x, y, z);
}
void main() {
  float kind = aRand.y;
  vec3 a = field(aField, uTime, kind);
  float on = step(0.5, kind) * step(kind, 1.5) * aTarget.z;
  float p = clamp(uMix * 1.6 - aRand.x * 0.6, 0.0, 1.0);
  p = p < 0.5 ? 4.0 * p * p * p : 1.0 - pow(-2.0 * p + 2.0, 3.0) * 0.5;
  p *= on;
  vec2 jit = vec2(sin(uTime * 1.7 + aRand.z * 40.0), cos(uTime * 1.3 + aRand.w * 40.0)) * uJit;
  vec3 pos = mix(a, vec3(aTarget.xy + jit, 0.0), p);
  pos += vec3(aRand.z - 0.5, aRand.w - 0.5, aRand.z + aRand.w - 1.0) * sin(p * 3.14159) * uSwirl;
  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mv;
  float depth = -mv.z;
  float fs = uSize * (${CZ.toFixed(1)} / depth) * (0.55 + aRand.z * 0.9);
  gl_PointSize = clamp(mix(fs, uNumSize * (0.75 + aRand.w * 0.55), p) * uPR, 1.0, 7.0 * uPR + 1.0);
  float fog = 1.0 - smoothstep(9.0, 32.0, depth);
  float base = (0.24 + 0.62 * fog) * (0.45 + 0.55 * aRand.w);
  if (kind > 1.5) base *= 0.55;
  vA = mix(base, 0.92, p);
  // points behind the label stay quiet so the words read (instead of a dark text halo)
  vec2 ndc = gl_Position.xy / gl_Position.w;
  vec2 o = max(abs(ndc - uHole.xy) - uHole.zw, 0.0) * vec2(uAspect, 1.0);
  vA *= mix(0.3, 1.0, smoothstep(0.0, 0.07, length(o)));
  vec2 o2 = max(abs(ndc - uHole2.xy) - uHole2.zw, 0.0) * vec2(uAspect, 1.0);
  vA *= mix(0.3, 1.0, smoothstep(0.0, 0.05, length(o2)));
  vA *= mix(0.35, 1.0, smoothstep(-0.98, -0.7, ndc.y));   // quieter under the controls
  vP = p;
  vTone = aRand.w;
}`;
  const FRAG = `
uniform vec3 uColA, uColB;
varying float vA;
varying float vP;
varying float vTone;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.12, d) * vA;
  vec3 col = mix(mix(uColA, uColB, vTone * 0.75), uColB, vP);
  gl_FragColor = vec4(col, a);
}`;

  const CSS = `
.fx17{position:relative;height:var(--stage-h);min-height:520px;overflow:hidden;background:var(--bg);color:var(--ink);container-type:size;cursor:pointer;outline:none;-webkit-user-select:none;user-select:none}
.fx17::after{content:"";position:absolute;inset:6px;border-radius:calc(var(--radius) - 4px);box-shadow:0 0 0 3px var(--focus);opacity:0;pointer-events:none;z-index:5}
.fx17:focus-visible::after{opacity:1}
.fx17-canvas{position:absolute;inset:0;width:100%;height:100%}
.fx17-field{display:none;position:absolute;left:0;right:0;bottom:0;height:52%;background:radial-gradient(circle,var(--line-strong) 0 1px,transparent 1.6px) 0 0/9px 9px;-webkit-mask-image:linear-gradient(transparent,#000 70%);mask-image:linear-gradient(transparent,#000 70%);opacity:.7}
.fx17-top{position:absolute;z-index:2;left:var(--gutter);right:var(--gutter);top:clamp(18px,2.6cqw,40px);display:flex;justify-content:space-between;align-items:flex-start;gap:10px 24px;pointer-events:none}
.fx17-top>div{display:grid;gap:10px}
.fx17-top .lab-label:first-child{color:var(--ink)}
.fx17-head{margin:0;font-size:clamp(1.5rem,2.5cqw,2.6rem);max-width:13ch}
.fx17-asof{text-align:right}
.fx17-layers{position:absolute;inset:0;z-index:1;pointer-events:none}
.fx17-slot{position:absolute;inset:0}
.fx17-big{position:absolute;left:50%;top:55%;margin:0;translate:-50% -50%;white-space:nowrap;line-height:1;font-family:var(--font-display);font-weight:var(--display-weight);letter-spacing:var(--display-tracking);font-stretch:100%;font-variant-numeric:lining-nums;color:transparent}
.fx17.is-poster .fx17-field{display:block}
.fx17.is-poster .fx17-big{background:radial-gradient(circle,var(--accent-text) 0 1.15px,transparent 1.75px) 0 0/5px 5px;-webkit-background-clip:text;background-clip:text;opacity:.62}
.fx17-stat{position:absolute;left:var(--gutter);right:var(--gutter);top:46%;margin:0;translate:0 -50%;text-align:center;font-size:clamp(40px,6.3cqw,104px);line-height:1.08;color:var(--ink)}
.fx17.is-poster .fx17-stat{text-shadow:0 0 .3em var(--bg),0 0 .8em var(--bg)}
.fx17-w{display:inline-block;overflow-x:visible;overflow-y:clip;padding-bottom:.14em;margin-bottom:-.14em;vertical-align:top}
.fx17-c{display:inline-block;will-change:transform,opacity}
.fx17-tail{white-space:nowrap}
.fx17-sup{display:inline-block;margin-left:.18em;vertical-align:top;font-family:var(--font-body);font-weight:400;font-size:.3em;letter-spacing:0;line-height:1;color:var(--ink);opacity:.82;translate:0 .1em}
.fx17-line{position:absolute;left:var(--gutter);right:var(--gutter);top:75%;margin:0;text-align:center;font-size:clamp(12px,1cqw,14px);color:var(--ink)}
.fx17-line .fx17-w{padding-bottom:.2em;margin-bottom:-.2em}
.fx17-foot{position:absolute;z-index:3;left:var(--gutter);right:var(--gutter);bottom:clamp(16px,2.4cqw,34px);display:flex;justify-content:space-between;align-items:center;gap:10px 24px;flex-wrap:wrap;cursor:auto}
.fx17-nav{display:flex;align-items:center;gap:4px}
.fx17-arrow{display:grid;place-items:center;width:44px;height:44px;padding:0;border-radius:50%;border:1px solid var(--line-strong);background:var(--bg);color:var(--ink);cursor:pointer}
.fx17-arrow:hover{border-color:var(--accent-text)}
.fx17 button{-webkit-tap-highlight-color:transparent}
.fx17-arrow .lab-icon{width:18px;height:18px}
.fx17-ticks{display:flex;align-items:flex-end;height:44px;margin:0 2px}
.fx17-tick{position:relative;width:44px;height:44px;padding:0;border:0;background:none;cursor:pointer;color:var(--line-strong)}
.fx17-tick i{position:absolute;left:50%;bottom:9px;width:2px;height:14px;margin-left:-1px;background:currentColor;transform-origin:50% 100%;transition:transform .5s cubic-bezier(.22,1,.36,1),background-color .3s}
.fx17-tick:hover{color:var(--muted)}
.fx17-tick[aria-current="true"]{color:var(--accent-text)}
.fx17-tick[aria-current="true"] i{transform:scaleY(1.85)}
.fx17-count{min-width:5.6ch;font-size:13px;color:var(--ink);font-variant-numeric:tabular-nums}
.fx17-hint{margin-left:14px}
.fx17-credit{text-align:right}
@container (max-width: 699px){
  .fx17-top{flex-direction:column;gap:8px}
  .fx17-asof{text-align:left}
  .fx17-head{font-size:clamp(1.45rem,7cqw,1.9rem)}
  /* phones: label, figure and line stack in flow between the header and the controls, so a wrapped
     label (T3/T4) can never sit on the figure */
  .fx17-slot{display:flex;flex-direction:column;justify-content:center;align-items:center;gap:clamp(10px,2.4cqh,22px);padding:var(--padT,150px) var(--gutter) var(--padB,130px)}
  .fx17-stat,.fx17-big,.fx17-line{position:relative;left:auto;right:auto;top:auto;translate:none}
  .fx17-stat{font-size:clamp(30px,9.2cqw,44px);width:100%;order:-1;text-wrap:balance}
  .fx17-line{font-size:11.5px;width:100%}
  .fx17-hint{display:none}
  .fx17-credit{text-align:left;width:100%;order:2}
}
.fx17.is-preview .fx17-hint{display:none}
@container (max-width: 380px){.fx17-count{display:none}.fx17-ticks{margin:0}}
`;

  const hex = (s) => { s = String(s).trim().replace("#", ""); if (s.length === 3) s = s.replace(/./g, "$&$&"); const v = parseInt(s, 16); return [(v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255]; };

  /* words in clip masks, letters inside; real text for readers sits alongside (sr-only) */
  function splitWords(el, text, maskCls, charCls) {
    const chars = [];
    const vis = h("span", { "aria-hidden": "true" });
    text.split(" ").forEach((w, i) => {
      if (i) vis.append(" ");
      const m = h("span", { class: maskCls });
      for (const c of w) { const s = h("span", { class: charCls }, c); chars.push(s); m.append(s); }
      vis.append(m);
    });
    el.append(vis);
    return chars;
  }

  LAB.register({
    id: "17",
    slug: "particle-number",
    name: "Particle number",
    category: "data",
    idea: 6,
    inspiredBy: {
      site: "mesh3d: The state of the gallery", designer: "Majo Puterka", award: "Awwwards SOTD + Developer Award", year: 2026,
      url: "https://mesh3d.gallery/the-state-of-the-gallery",
      effect: "a big figure assembles out of a drifting WebGL point field while its label rises letter by letter inside a mask; the exact count sits as a superscript",
      measured: "label letters translateY 100 % → 0 in 700 ms cubic-bezier(0.22, 1, 0.36, 1) + opacity 700 ms ease, 35 ms per-letter delay (authored); small-caps line 320 ms transform + 280 ms opacity, 18 ms stagger; numeral converges from the ambient field in ≈ 1.7 s (filmstrip 6.97 → 8.71 s) and disperses on the next chapter",
    },
    scroll: false,
    frame: "page",
    height: 1,
    webgl: true,
    async mount(root, ctx) {
      const reduced = ctx.reducedMotion;
      const preview = ctx.mode === "preview";
      const saveData = !!(navigator.connection && navigator.connection.saveData);
      const idea = LAB.copy.ideas[6];

      /* ---------- DOM ---------- */
      const canvas = h("canvas", { class: "fx17-canvas", "aria-hidden": "true" });
      const fieldPoster = h("div", { class: "fx17-field", "aria-hidden": "true" });
      const layers = h("div", { class: "fx17-layers" });
      const live = h("p", { class: "sr-only", "aria-live": "polite" });
      const arrowL = LAB.icon("arrow-right");
      arrowL.style.transform = "rotate(180deg)";
      const prevB = h("button", { type: "button", class: "fx17-arrow", "aria-label": "Previous figure" }, arrowL);
      const nextB = h("button", { type: "button", class: "fx17-arrow", "aria-label": "Next figure" }, LAB.icon("arrow-right"));
      const ticks = CH.map((c, i) => h("button", { type: "button", class: "fx17-tick", "aria-label": "Figure " + (i + 1) + " of " + CH.length + ": " + c.label, "aria-current": "false" }, h("i")));
      const count = h("span", { class: "fx17-count lab-mono", "aria-hidden": "true" });
      const stage = h("div", {
        class: "fx17" + (preview ? " is-preview" : ""), role: "region", tabindex: "0",
        "aria-roledescription": "figures", "aria-label": "Boston-wide figures. Left and right arrow keys change the figure.",
      },
        h("style", null, CSS),
        fieldPoster,
        canvas,
        h("div", { class: "fx17-top" },
          h("div", null, h("p", { class: "lab-label" }, "Idea 6 · " + idea.short), h("h3", { class: "fx17-head lab-display" }, idea.headline)),
          h("p", { class: "fx17-asof lab-label" }, "Mock counts · data as of Nov 1, 2026")),
        layers,
        h("div", { class: "fx17-foot" },
          h("div", { class: "fx17-nav" }, prevB, h("div", { class: "fx17-ticks" }, ticks), nextB, count, h("span", { class: "fx17-hint lab-label" }, "Click or use arrow keys")),
          h("p", { class: "fx17-credit lab-label" }, LAB.copy.credit)),
        live);
      root.append(stage);

      let cur = -1, slot = null, gl = null;
      const sampler = document.createElement("canvas");
      const sg = sampler.getContext("2d", { willReadFrequently: true });

      function buildSlot(c) {
        const big = h("p", { class: "fx17-big" }, c.big);
        const stat = h("h4", { class: "fx17-stat lab-display" }, h("span", { class: "sr-only" }, c.label + ": " + c.big + (c.sup !== c.big ? " (" + c.sup + ")" : "")));
        const chars = splitWords(stat, c.label, "fx17-w", "fx17-c");
        const sup = h("sup", { class: "fx17-sup", "aria-hidden": "true" }, "(" + c.sup + ")");
        const vis = stat.lastChild, last = vis.lastChild;   // keep the superscript with the last word
        vis.replaceChild(h("span", { class: "fx17-tail" }, last.cloneNode(false)), last);
        vis.lastChild.firstChild.append(...last.childNodes);
        vis.lastChild.append(sup);
        const line = h("p", { class: "fx17-line lab-label" }, h("span", { class: "sr-only" }, c.line));
        const lineChars = splitWords(line, c.line, "fx17-w", "fx17-c");
        const el = h("div", { class: "fx17-slot" }, big, stat, line);
        return { el, big, stat, chars, sup, line, lineChars, c };
      }
      function fit(s) {
        const W = stage.clientWidth || 1, H = stage.clientHeight || 1;
        const cs = getComputedStyle(s.big);
        sg.font = cs.fontWeight + " 100px " + cs.fontFamily;
        if ("letterSpacing" in sg) sg.letterSpacing = "0px";
        const em = Math.max(0.5, sg.measureText(s.c.big).width / 100);
        const narrow = W < 700;
        let fs = Math.min(H * (narrow ? 0.3 : 0.47), (W * (narrow ? 0.9 : 0.8)) / em);
        if (narrow) {
          // the stack sits between the header and the controls; the figure takes what the words leave
          const top = stage.querySelector(".fx17-top"), foot = stage.querySelector(".fx17-foot");
          const padT = top.offsetTop + top.offsetHeight + 16, padB = H - foot.offsetTop + 12;
          stage.style.setProperty("--padT", padT + "px");
          stage.style.setProperty("--padB", padB + "px");
          const words = s.stat.offsetHeight + s.line.offsetHeight + 40;
          fs = Math.max(56, Math.min(fs, (H - padT - padB - words) / 1.02));
        }
        s.big.style.fontSize = Math.round(fs) + "px";
      }
      function marks() {
        ticks.forEach((t, i) => t.setAttribute("aria-current", String(i === cur)));
        count.textContent = String(cur + 1).padStart(2, "0") + " / " + String(CH.length).padStart(2, "0");
      }
      function hidden(s) {
        gsap.set(s.chars, { yPercent: 100, opacity: 0 });
        gsap.set(s.lineChars, { yPercent: 100, opacity: 0 });
        gsap.set(s.sup, { opacity: 0, yPercent: 40 });
      }
      function enter(s, delay) {
        gsap.fromTo(s.chars, { yPercent: 100 }, { yPercent: 0, duration: LETTER, ease: RISE, stagger: STAGGER, delay, overwrite: true });
        gsap.fromTo(s.chars, { opacity: 0 }, { opacity: 1, duration: LETTER, ease: CSSEASE, stagger: STAGGER, delay });
        gsap.fromTo(s.sup, { opacity: 0, yPercent: 40 }, { opacity: 0.82, yPercent: 0, duration: LETTER, ease: RISE, delay: delay + STAGGER * s.chars.length });
        const d2 = delay + 0.24;
        gsap.fromTo(s.lineChars, { yPercent: 100 }, { yPercent: 0, duration: LINE_T, ease: RISE, stagger: LINE_S, delay: d2, overwrite: true });
        gsap.fromTo(s.lineChars, { opacity: 0 }, { opacity: 1, duration: LINE_O, ease: CSSEASE, stagger: LINE_S, delay: d2 });
      }

      /* chapter change: old label fades, new letters rise, particles scatter then re-form */
      function goTo(i, user, force) {
        i = (i + CH.length) % CH.length;
        if (i === cur && !force) return;
        const old = slot;
        cur = i;
        slot = buildSlot(CH[i]);
        layers.append(slot.el);
        fit(slot);
        marks();
        if (user) live.textContent = CH[i].label + ": " + CH[i].big + (CH[i].sup !== CH[i].big ? ", " + CH[i].sup + " in total" : "") + ".";
        if (reduced || !gl) { if (old) old.el.remove(); return; }
        hidden(slot);
        const s = slot;
        ctx.add(() => {
          if (old) gsap.to(old.el, { autoAlpha: 0, duration: 0.3, ease: "power1.out", onComplete: () => old.el.remove() });
          enter(s, old ? 0.12 : 0.05);
          gl.form(s);
        });
      }

      const onKey = (e) => {
        if (e.target !== stage) return;
        if (e.key === "ArrowRight") { e.preventDefault(); goTo(cur + 1, true); }
        else if (e.key === "ArrowLeft") { e.preventDefault(); goTo(cur - 1, true); }
        else if (e.key === "Home") { e.preventDefault(); goTo(0, true); }
        else if (e.key === "End") { e.preventDefault(); goTo(CH.length - 1, true); }
      };
      stage.addEventListener("keydown", onKey);
      stage.addEventListener("click", (e) => { if (!e.target.closest(".fx17-foot")) goTo(cur + 1, true); });
      prevB.addEventListener("click", () => goTo(cur - 1, true));
      nextB.addEventListener("click", () => goTo(cur + 1, true));
      ticks.forEach((t, i) => t.addEventListener("click", () => goTo(i, true)));

      let ro = null;
      const posterMode = () => {
        stage.classList.add("is-poster");
        canvas.remove();
        if (cur < 0) goTo(0, false);
        ro = new ResizeObserver(() => { if (slot) fit(slot); });
        ro.observe(stage);
        return { destroy() { ro.disconnect(); stage.removeEventListener("keydown", onKey); } };
      };
      if (reduced || saveData) return posterMode();

      /* ---------- WebGL ---------- */
      let renderer = null, geo = null, mat = null;
      try {
        const THREE = await LAB.three;
        if (ctx.signal.aborted) return { destroy() {} };
        // the figure is sampled from the display face: wait for it (bounded)
        const fam = getComputedStyle(root).getPropertyValue("--font-display").trim();
        const wt = getComputedStyle(root).getPropertyValue("--display-weight").trim() || "700";
        if (document.fonts) await Promise.race([document.fonts.load(wt + " 100px " + fam, "0123456789%,"), new Promise((r) => setTimeout(r, 1500))]).catch(() => {});
        if (ctx.signal.aborted) return { destroy() {} };

        const css = getComputedStyle(root);
        const tok = (n) => css.getPropertyValue(n).trim();
        let W = stage.clientWidth || 1, H = stage.clientHeight || 1;
        const narrow = W < 700;
        const phone = narrow || matchMedia("(pointer: coarse)").matches;
        const NF = preview ? 3600 : phone ? 5200 : 12000;     // terrain points
        const NN = preview ? 4200 : phone ? 3800 : 10000;     // points that can form a figure
        const ND = preview ? 250 : phone ? 300 : 700;         // dust above the terrain
        const N = NF + NN + ND;

        renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: "high-performance" });
        const PR = preview ? Math.max(0.35, Math.min(1, ctx.scale || 1)) : Math.min(window.devicePixelRatio || 1, phone ? 1 : 1.5);
        renderer.setPixelRatio(PR);
        renderer.setClearColor(0x000000, 0);
        renderer.setSize(W, H, false);

        const rand = LAB.mock.rng(1706);
        const aField = new Float32Array(N * 3), aTarget = new Float32Array(N * 3), aRand = new Float32Array(N * 4);
        for (let i = 0; i < N; i++) {
          const kind = i < NF ? 0 : i < NF + NN ? 1 : 2;
          // figure points start mid-depth, under the figure, so they rise out of the terrain
          aField[i * 3] = kind === 1 ? (rand() * 2 - 1) * 0.62 : rand() * 2 - 1;
          aField[i * 3 + 1] = kind === 1 ? 0.12 + rand() * 0.45 : rand();
          aField[i * 3 + 2] = rand();
          aRand[i * 4] = rand();
          aRand[i * 4 + 1] = kind;
          aRand[i * 4 + 2] = rand();
          aRand[i * 4 + 3] = rand();
        }
        geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3));
        geo.setAttribute("aField", new THREE.BufferAttribute(aField, 3));
        const tAttr = new THREE.BufferAttribute(aTarget, 3);
        tAttr.setUsage(THREE.DynamicDrawUsage);
        geo.setAttribute("aTarget", tAttr);
        const rAttr = new THREE.BufferAttribute(aRand, 4);
        rAttr.setUsage(THREE.DynamicDrawUsage);
        geo.setAttribute("aRand", rAttr);

        const v3 = (n) => new THREE.Vector3().fromArray(hex(tok(n)));
        const lum = (c) => { const l = c.map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2]; };
        const darkGround = lum(hex(tok("--bg"))) <= lum(hex(tok("--ink")));
        const tanH = Math.tan((FOV * Math.PI) / 360);
        mat = new THREE.ShaderMaterial({
          vertexShader: VERT, fragmentShader: FRAG,
          // light grounds: additive points would vanish into the page, so they blend normally there
          transparent: true, depthWrite: false, depthTest: false, blending: darkGround ? THREE.AdditiveBlending : THREE.NormalBlending,
          uniforms: {
            uTime: { value: rand() * 20 }, uMix: { value: 0 },
            uSize: { value: phone ? 2.3 : 2.6 }, uNumSize: { value: phone ? 2.1 : 2.5 },
            uHole: { value: new THREE.Vector4(0, 0, 0, 0) }, uHole2: { value: new THREE.Vector4(0, 0, 0, 0) },
            uPR: { value: PR * (preview ? 1.7 : 1) }, uTan: { value: tanH }, uAspect: { value: W / H },
            uJit: { value: 0.012 }, uSwirl: { value: 0.9 },
            uColA: { value: v3("--line-strong") }, uColB: { value: v3("--accent-text") },
          },
        });
        const U = mat.uniforms;
        const points = new THREE.Points(geo, mat);
        points.frustumCulled = false;
        const scene = new THREE.Scene();
        scene.add(points);
        const cam = new THREE.PerspectiveCamera(FOV, W / H, 0.1, 100);
        cam.position.set(0, 0, CZ);

        /* sample the figure's glyphs (same face, size and centre as the DOM figure) into targets */
        function setTargets(s) {
          const cs = getComputedStyle(s.big);
          const px = parseFloat(cs.fontSize) || 100;
          const sc = Math.min(1, 360 / px);
          const font = cs.fontWeight + " " + (px * sc).toFixed(2) + "px " + cs.fontFamily;
          const track = (parseFloat(cs.letterSpacing) || 0) * sc;
          const prep = () => { sg.font = font; if ("letterSpacing" in sg) sg.letterSpacing = track + "px"; sg.textBaseline = "alphabetic"; sg.textAlign = "left"; };
          prep();
          const m = sg.measureText(s.c.big);
          const L = m.actualBoundingBoxLeft, R = m.actualBoundingBoxRight, A = m.actualBoundingBoxAscent, D = m.actualBoundingBoxDescent;
          const pad = 4, sw = Math.ceil(L + R) + pad * 2, sh = Math.ceil(A + D) + pad * 2;
          sampler.width = sw; sampler.height = sh;
          prep();
          sg.fillStyle = "#fff";
          sg.fillText(s.c.big, pad + L, pad + A);
          const data = sg.getImageData(0, 0, sw, sh).data;
          const inside = [];
          for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) if (data[(y * sw + x) * 4 + 3] > 140) inside.push(x, y);
          const cnt = inside.length / 2;
          // centre of the DOM figure's box, in stage px (rects are scaled inside previews: use ratios)
          const br = s.big.getBoundingClientRect(), cr = stage.getBoundingClientRect();
          const cx = ((br.left + br.width / 2 - cr.left) / cr.width) * W;
          const cy = ((br.top + br.height / 2 - cr.top) / cr.height) * H;
          const icx = pad + (R - L) / 2, icy = pad + (A + D) / 2;
          const wpp = (2 * tanH * CZ) / H;               // world units per css px on the z = 0 plane
          const area = cnt / (sc * sc);
          const want = cnt ? Math.max(600, Math.min(NN, Math.round(area / (W < 700 ? 6.5 : 9)))) : 0;
          for (let k = 0; k < NN; k++) {
            const i = NF + k;
            if (k >= want) { aTarget[i * 3 + 2] = 0; continue; }
            const j = Math.floor(rand() * cnt) * 2;
            const sx = inside[j] + rand(), sy = inside[j + 1] + rand();
            const X = cx + (sx - icx) / sc, Y = cy + (sy - icy) / sc;
            aTarget[i * 3] = (X - W / 2) * wpp;
            aTarget[i * 3 + 1] = -(Y - H / 2) * wpp;
            aTarget[i * 3 + 2] = 1;
            // rises from the terrain: lower parts of the figure arrive first
            aRand[i * 4] = Math.min(1, 0.6 * rand() + 0.4 * (1 - sy / sh));
          }
          tAttr.needsUpdate = true;
          rAttr.needsUpdate = true;
        }

        function hole(s) {
          const cr = stage.getBoundingClientRect();
          const box = (el, v, k) => {
            const r = el.getBoundingClientRect();
            if (!r.width || !cr.width) return;
            v.set(((r.left + r.width / 2 - cr.left) / cr.width) * 2 - 1, 1 - ((r.top + r.height / 2 - cr.top) / cr.height) * 2, r.width / cr.width, (r.height / cr.height) * k);
          };
          box(s.stat.lastChild, U.uHole.value, 0.86);
          box(s.line.lastChild, U.uHole2.value, 1.2);
        }
        let mixTl = null;
        gl = {
          form(s) {
            if (mixTl) mixTl.kill();
            const formed = U.uMix.value;
            mixTl = gsap.timeline();
            if (formed > 0.001) mixTl.to(U.uMix, { value: 0, duration: SCATTER * Math.min(1, formed), ease: "power2.in" });
            mixTl.call(() => { setTargets(s); hole(s); }).to(U.uMix, { value: 1, duration: FORM, ease: "none" });
            kick();
          },
          retarget() { if (slot && U.uMix.value > 0) { setTargets(slot); hole(slot); } },
        };

        /* frame loop: runs only on screen and while the lab isn't paused */
        let raf = 0, last = 0, visible = false;
        const frame = (t) => {
          raf = 0;
          const dt = last ? Math.min(0.05, (t - last) / 1000) : 1 / 60;
          last = t;
          U.uTime.value += dt;
          renderer.render(scene, cam);
          schedule();
        };
        const schedule = () => { if (!raf && visible && !ctx.paused && !ctx.signal.aborted) raf = requestAnimationFrame(frame); };
        const kick = () => { last = 0; schedule(); };
        const offPause = ctx.onPause((p) => { if (p) { cancelAnimationFrame(raf); raf = 0; } else kick(); });
        const io = new IntersectionObserver((en) => {
          visible = en.some((e) => e.isIntersecting);
          if (!visible) { cancelAnimationFrame(raf); raf = 0; return; }
          kick();
          if (cur < 0 && !preview && en.some((e) => e.intersectionRatio >= 0.3)) goTo(0, false);
        }, { threshold: [0, 0.3] });
        io.observe(stage);
        ro = new ResizeObserver(() => {
          W = stage.clientWidth || 1; H = stage.clientHeight || 1;
          renderer.setSize(W, H, false);
          cam.aspect = W / H; cam.updateProjectionMatrix();
          U.uAspect.value = W / H;
          if (slot) { fit(slot); gl.retarget(); }
          if (ctx.paused || !visible) renderer.render(scene, cam);
        });
        ro.observe(stage);

        // before the reveal: the first chapter's slot, letters waiting below their masks
        renderer.render(scene, cam);
        let auto = null;
        return {
          play() {
            // preview: reveal, then step through the chapters
            ctx.add(() => {
              goTo(0, false, true);
              auto = gsap.delayedCall(3.4, function step() { goTo(cur + 1, false); auto = gsap.delayedCall(3.4, step); });
            });
          },
          replay() { goTo(cur < 0 ? 0 : cur, false, true); },
          destroy() {
            if (auto) auto.kill();
            if (mixTl) mixTl.kill();
            cancelAnimationFrame(raf);
            io.disconnect(); ro.disconnect(); offPause();
            stage.removeEventListener("keydown", onKey);
            geo.dispose(); mat.dispose();
            renderer.dispose(); renderer.forceContextLoss();
          },
        };
      } catch (err) {
        console.warn("[17] WebGL unavailable, showing the poster:", err && err.message);
        if (renderer) { renderer.dispose(); renderer.forceContextLoss(); }
        if (geo) geo.dispose();
        if (mat) mat.dispose();
        gl = null;
        return posterMode();
      }
    },
  });
})();
