/* 30 Cursor dent · after Jesper Landberg (REF-G1, Awwwards SOTD + Developer Award 2026). A ribbon of
   kitchen cards on a gently curved drum (WebGL sheets, 48 × 30 segments each) that a fast cursor dents:
   a screen-space trail texture (ping-pong height field, ~256 × 150) is stepped at 143 Hz like the trace
   (decay 0.972 and diffusion 0.25 per step, gaussian radius 0.04), so the dent clears in ~0.7 s at any
   frame rate. Injection follows pointer speed: nothing at ≤ 200 px/s, full strength from ~600 px/s
   (500 px/s ≈ 0.75, as traced). The vertex shader samples the trail where each vertex lands on screen,
   pushes the sheet back and slides it into the dent; the fragment shader lights it from screen-space
   derivatives, so the dent catches light and a neighbouring card's edge gets pulled in.
   Click a card: 77 ms press pulse, a crater at the click point, the photo dims (τ ≈ 105 ms) while the
   ink wash follows the traced S-curve (0.29 / 0.67 / 0.89 / 0.99 at 77 / 153 / 230 / 307 ms), and the
   card's rect expands into a full sheet (corner 23 → 41.6 px mid-move → 23) with the place, its
   LAB.status sticker and date; DOM content fades in from +0.7 s, all settled by 1.25 s. Close runs the
   traced curve (0.16 / 0.50 / 0.77 / 0.95 at 112 / 185 / 261 / 407 ms). The ribbon follows drag ×2.0
   and horizontal wheel ×1.96 with τ ≈ 160 ms (time-compensated); arrows / Enter / Escape and buttons.
   Phones (as the reference): no dent pass, a vertical stack of flat cards; a tap washes the card and
   grows it into the same sheet (clip-path, same timings). Reduced motion / no WebGL: a static row and an
   instant sheet. Written from scratch; no code, shaders, assets or copy from the reference. */
(function () {
  "use strict";
  const h = LAB.h;

  const PHOTOS = ["ladles-steel-rack", "teal-banquette", "thermometer-in-pot", "gloved-hands-prep", "canisters-labeled", "handwash-steel-sink", "bistro-tables-plants"];
  const N = PHOTOS.length, N_PHONE = 5;
  const ASPECT = 1.42;
  // measured (REF-G1)
  const DECAY = 0.972, DIFF = 0.25, RAD = 0.04, SIM_HZ = 143, GAIN = 0.09;
  const V0 = 200, V1 = 600;
  const FOLLOW = 0.16, WHEEL = 1.96, DRAG = 2.0;
  const PRESS = 0.077, HOVER_PRESSED = 0.09;
  const WASH = [[0, 0.01], [0.077, 0.29], [0.153, 0.67], [0.23, 0.89], [0.307, 0.99], [0.4, 1]];
  const CLOSE = [[0, 0.005], [0.112, 0.16], [0.185, 0.5], [0.261, 0.77], [0.337, 0.89], [0.407, 0.95], [0.56, 0.985], [0.9, 1]];
  const OPEN_AT = 0.077, OPEN_DUR = 0.85, CONTENT_AT = 0.7, SETTLED = 1.25, CLOSE_AT = 0.12;
  const R0 = 23.13, RPEAK = 41.6;
  const SHEET = [1272 / 1440, 708 / 900];
  const OPEN_EASE = CustomEase.get("fx30-open") || CustomEase.create("fx30-open", "0.5,0,0.15,1");
  const NARROW = 700;

  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const interp = (tab, t) => {
    if (t <= tab[0][0]) return tab[0][1];
    for (let i = 1; i < tab.length; i++) if (t <= tab[i][0]) { const a = tab[i - 1], b = tab[i]; return a[1] + ((b[1] - a[1]) * (t - a[0])) / (b[0] - a[0]); }
    return tab[tab.length - 1][1];
  };
  const shadeAt = (t) => (t < 0.044 ? 1 : Math.exp(-(t - 0.044) / 0.105));   // 0.73 at 77 ms, 0.17 at 230 ms (traced)
  const rgb = (css) => { const c = document.createElement("canvas").getContext("2d"); c.fillStyle = "#000"; c.fillStyle = css || "#000"; const s = c.fillStyle; if (s[0] === "#") { const v = parseInt(s.slice(1), 16); return [(v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255]; } const m = s.match(/[\d.]+/g) || [0, 0, 0]; return [m[0] / 255, m[1] / 255, m[2] / 255]; };
  const rgba = (c, a) => "rgba(" + Math.round(c[0] * 255) + "," + Math.round(c[1] * 255) + "," + Math.round(c[2] * 255) + "," + a + ")";

  /* ---------------------------------------------------------------- shaders */
  const QUAD_V = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
  const SIM_F = `
uniform sampler2D uPrev;
uniform vec2 uTexel, uA, uB;
uniform float uDecay, uDiff, uAmp, uRad, uAspect;
uniform vec4 uClick;
varying vec2 vUv;
void main() {
  float c = texture2D(uPrev, vUv).r;
  float b = 0.25 * (texture2D(uPrev, vUv + vec2(uTexel.x, 0.0)).r + texture2D(uPrev, vUv - vec2(uTexel.x, 0.0)).r
                  + texture2D(uPrev, vUv + vec2(0.0, uTexel.y)).r + texture2D(uPrev, vUv - vec2(0.0, uTexel.y)).r);
  float hgt = mix(c, b, uDiff) * uDecay;
  vec2 asp = vec2(uAspect, 1.0);
  vec2 p = vUv * asp, a = uA * asp, ab = uB * asp - a;
  float t = clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-8), 0.0, 1.0);
  float d = length(p - a - ab * t);
  hgt += uAmp * exp(-d * d / (uRad * uRad));
  vec2 q = (vUv - uClick.xy) * asp;
  hgt += uClick.z * exp(-dot(q, q) / (uClick.w * uClick.w));
  gl_FragColor = vec4(clamp(hgt, 0.0, 1.0), 0.0, 0.0, 1.0);
}`;
  const CARD_V = `
uniform sampler2D uTrail;
uniform vec2 uTexel, uSize, uView;
uniform vec4 uSheet;
uniform float uR, uX, uY, uOpen, uDent, uPull, uLift;
varying vec2 vUv;
varying vec3 vView, vN, vN0;
varying float vH;
void main() {
  vUv = uv;
  vec2 l = position.xy;
  float x = uX + l.x * uSize.x;
  float th = x / uR;
  vec3 pr = vec3(uR * sin(th), uY + l.y * uSize.y, uR * cos(th) - uR);
  vec3 ps = vec3(uSheet.x + l.x * uSheet.z, uSheet.y + l.y * uSheet.w, 0.0);
  vec3 n = normalize(mix(vec3(sin(th), 0.0, cos(th)), vec3(0.0, 0.0, 1.0), uOpen));
  vec3 tx = normalize(mix(vec3(cos(th), 0.0, -sin(th)), vec3(1.0, 0.0, 0.0), uOpen));
  vec3 p = mix(pr, ps, uOpen) + n * uLift;
  // the trail lives in screen space: read it where this vertex lands
  vec4 c = projectionMatrix * viewMatrix * vec4(p, 1.0);
  vec2 s = clamp(c.xy / c.w * 0.5 + 0.5, 0.0, 1.0);
  float hgt = texture2D(uTrail, s).r;
  vec2 e = uTexel * 2.0;
  vec2 g = vec2(texture2D(uTrail, s + vec2(e.x, 0.0)).r - texture2D(uTrail, s - vec2(e.x, 0.0)).r,
                texture2D(uTrail, s + vec2(0.0, e.y)).r - texture2D(uTrail, s - vec2(0.0, e.y)).r);
  p -= n * hgt * uDent;          // pushed back
  p.xy += g * uPull;             // and the sheet slides a little into the dent
  // smooth normal of the dented surface (height slope in px → tilt)
  vec2 slope = uDent * g / (2.0 * e * uView);
  vN = normalize(mat3(viewMatrix) * normalize(n + tx * slope.x + vec3(0.0, 1.0, 0.0) * slope.y));
  vN0 = normalize(mat3(viewMatrix) * n);
  vH = hgt;
  vec4 mv = viewMatrix * vec4(p, 1.0);
  vView = mv.xyz;
  gl_Position = projectionMatrix * mv;
}`;
  const CARD_F = `
uniform sampler2D uMap;
uniform vec3 uInk, uBg, uRingC;
uniform vec2 uPx;
uniform float uShade, uWash, uScrim, uRadius, uHover, uRing, uAlpha;
varying vec2 vUv;
varying vec3 vView, vN, vN0;
varying float vH;
void main() {
  vec2 q = (vUv - 0.5) * uPx;
  vec2 k = abs(q) - (uPx * 0.5 - vec2(uRadius));
  float d = length(max(k, 0.0)) + min(max(k.x, k.y), 0.0) - uRadius;
  float aa = max(fwidth(d), 0.001);
  float a = 1.0 - smoothstep(-aa, aa, d);
  if (a < 0.003) discard;
  vec3 img = texture2D(uMap, vUv).rgb;
  vec3 col = mix(img * uShade, uInk, uWash);
  col = mix(col, col * 1.07 + 0.015, uHover * (1.0 - uWash));
  // light the dent; an undented sheet keeps its colour exactly
  vec3 N = normalize(vN);
  vec3 L = normalize(vec3(-0.45, 0.62, 0.64));
  vec3 V = normalize(-vView);
  vec3 Hh = normalize(L + V);
  float dl = dot(N, L) - dot(vN0, L);
  float sp = max(pow(max(dot(N, Hh), 0.0), 48.0) - pow(max(dot(vN0, Hh), 0.0), 48.0), 0.0);
  col = col * (1.0 + clamp(1.4 * dl, -0.5, 0.5)) + sp * 0.55 * smoothstep(0.02, 0.25, vH);
  float ring = smoothstep(-7.0, -6.0, d) * (1.0 - smoothstep(-3.0, -2.0, d));
  col = mix(col, uRingC, ring * uRing);
  col = mix(col, uBg, uScrim);
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), a * uAlpha);
}`;
  const FLOOR_V = `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
  const FLOOR_F = `
uniform vec3 uLine, uBg;
uniform float uCell, uFar, uCamZ, uAlpha;
varying vec3 vW;
void main() {
  vec2 g = vW.xz / uCell;
  vec2 fw = max(fwidth(g), vec2(1e-4));
  vec2 gr = abs(fract(g - 0.5) - 0.5) / fw;
  float line = 1.0 - min(min(gr.x, gr.y), 1.0);
  float dist = uCamZ - vW.z;
  float fade = (1.0 - smoothstep(uCamZ * 0.9, uFar, dist)) * smoothstep(uCamZ * 0.35, uCamZ * 0.8, dist);
  gl_FragColor = vec4(mix(uBg, uLine, line * fade * uAlpha), 1.0);
}`;

  /* ---------------------------------------------------------------- styles */
  const CSS = `
.fx30{position:relative;min-height:var(--stage-h);background:var(--bg);color:var(--ink);container-type:inline-size;overflow:clip}
.fx30--gl,.fx30--row{height:var(--stage-h)}
.fx30-stage{position:absolute;inset:0;outline:none;touch-action:pan-y;user-select:none;-webkit-user-select:none}
.fx30-stage canvas{position:absolute;inset:0;width:100%;height:100%}
.fx30-stage.is-hover{cursor:pointer}
.fx30-stage.is-drag{cursor:grabbing}
.fx30-stage::after{content:"";position:absolute;inset:6px;border-radius:calc(var(--radius) - 4px);box-shadow:inset 0 0 0 2px var(--focus);opacity:0;pointer-events:none}
.fx30-stage:focus-visible::after{opacity:1}
.fx30-head{position:absolute;z-index:2;left:var(--gutter);top:clamp(20px,3cqw,44px);display:grid;gap:12px;justify-items:start;margin:0;pointer-events:none;max-width:min(34rem,calc(100% - 2 * var(--gutter)))}
.fx30-head .lab-label{color:var(--ink);display:flex;align-items:center;gap:8px}
.fx30-head .lab-icon{width:16px;height:16px}
.fx30-h{margin:0;font-size:clamp(34px,4.3cqw,66px);text-wrap:balance}
.fx30-line{margin:0;color:var(--muted);font-size:clamp(15px,1.15cqw,17px);line-height:1.45;max-width:27ch}
.fx30--gl .fx30-line,.fx30--row .fx30-line{position:absolute;z-index:2;right:var(--gutter);top:clamp(26px,3.3cqw,50px);text-align:right;pointer-events:none}
.fx30-hud{position:absolute;z-index:3;left:50%;bottom:clamp(14px,2.2cqw,28px);translate:-50% 0;display:flex;align-items:center;gap:6px;padding:5px;border-radius:999px;background:var(--bg);border:1px solid var(--line-strong);max-width:calc(100% - 2 * var(--gutter))}
.fx30-hud .btn{width:44px;padding:0;flex:none}
.fx30-cur{display:flex;align-items:center;gap:12px;min-width:0;min-height:44px;padding:0 10px 0 18px;border:0;border-radius:999px;background:var(--surface-2);color:var(--ink);cursor:pointer;text-align:left}
.fx30-cur b{font-weight:650;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fx30-cur .lab-label{white-space:nowrap}
.fx30-cur .lab-icon{width:18px;height:18px;flex:none}
.fx30-hint{position:absolute;z-index:2;right:var(--gutter);bottom:clamp(28px,3.2cqw,42px);margin:0;pointer-events:none}
.fx30-head,.fx30-line,.fx30-hint,.fx30-hud{transition:opacity .25s linear}
.fx30.is-open .fx30-head,.fx30.is-open .fx30-line,.fx30.is-open .fx30-hint,.fx30.is-open .fx30-hud{opacity:0}
.fx30.is-open .fx30-hud{visibility:hidden}
.fx30 .btn:focus-visible,.fx30-cur:focus-visible{outline:3px solid var(--focus);outline-offset:3px}
.fx30-sheet{position:absolute;z-index:6;left:0;top:0;visibility:hidden;color:var(--bg)}
.fx30-sheet.is-on{visibility:visible}
.fx30-sheet-bg{position:absolute;inset:0;border-radius:${R0}px;background:var(--ink);opacity:0}
.fx30-sheet-in{position:relative;height:100%;display:grid;grid-template-columns:minmax(0,5fr) minmax(0,6fr);gap:clamp(20px,3cqw,48px);padding:clamp(26px,3cqw,44px)}
.fx30-sheet-txt{display:flex;flex-direction:column;align-items:flex-start;gap:clamp(14px,1.4cqw,20px);min-width:0}
.fx30-sheet .lab-label{color:var(--bg)}
.fx30-sheet-name{margin:0;font-size:clamp(40px,5.2cqw,84px);color:var(--bg);text-wrap:balance;overflow-wrap:anywhere}
.fx30-facts{display:flex;flex-wrap:wrap;gap:14px clamp(22px,2.4cqw,40px);margin:auto 0 0;padding-top:18px;border-top:1px solid var(--bg);width:100%}
.fx30-facts div{display:grid;gap:6px}
.fx30-facts dt{font:500 12px/1.3 var(--font-mono);letter-spacing:.08em;text-transform:uppercase}
.fx30-facts dd{margin:0;font-family:var(--font-display);font-weight:var(--display-weight);letter-spacing:var(--display-tracking);font-stretch:var(--display-stretch);font-size:clamp(28px,2.7cqw,44px);line-height:1}
.fx30-facts dd small{font:500 13px/1 var(--font-mono);letter-spacing:.04em;margin-left:4px}
.fx30-sheet-line{margin:0;font-size:15px;line-height:1.45;max-width:34ch}
.fx30-photo{margin:52px 0 0;min-height:0;border-radius:14px;overflow:hidden;background:var(--bg)}
.fx30-photo img{width:100%;height:100%;object-fit:cover}
.fx30-close{position:absolute;z-index:2;top:12px;right:12px;width:44px;height:44px;padding:0;border:0;border-radius:50%;background:var(--bg);color:var(--ink);display:grid;place-items:center;cursor:pointer}
.fx30-close .lab-icon{width:20px;height:20px}
.fx30-sheet :focus-visible{outline:3px solid var(--bg);outline-offset:3px}
.fx30-ph{display:grid;gap:12px;justify-items:start;padding:clamp(26px,7cqw,40px) var(--gutter) 24px}
.fx30-ph .lab-label{color:var(--ink);display:flex;align-items:center;gap:8px}
.fx30-ph .lab-icon{width:16px;height:16px}
.fx30-list{list-style:none;margin:0;padding:0 var(--gutter) 32px;display:grid;gap:12px}
.fx30-card{position:relative;display:block;width:100%;aspect-ratio:3/2;padding:0;border:0;border-radius:var(--radius);overflow:hidden;background:var(--surface);color:var(--ink);text-align:left;cursor:pointer;transform-origin:50% 50%}
.fx30-card img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.fx30-card::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,transparent 40%,color-mix(in srgb,var(--bg) 90%,transparent) 100%)}
.fx30-card-txt{position:absolute;z-index:1;left:16px;right:64px;bottom:14px;display:grid;gap:5px}
.fx30-card-name{font-size:clamp(22px,6cqw,34px);line-height:1}
.fx30-card .lab-label{color:var(--ink)}
.fx30-card-go{position:absolute;z-index:1;right:14px;bottom:14px;width:40px;height:40px;border-radius:50%;background:var(--ink);color:var(--bg);display:grid;place-items:center}
.fx30-card-go .lab-icon{width:18px;height:18px}
.fx30-card:focus-visible{outline:3px solid var(--focus);outline-offset:3px}
.fx30-row{position:absolute;left:0;right:0;top:52%;translate:0 -50%;display:flex;justify-content:center;align-items:center;gap:clamp(16px,2.4cqw,36px)}
.fx30-row .fx30-card{flex:none;width:36cqw;aspect-ratio:${ASPECT}}
.fx30-row .fx30-card.is-side{width:21cqw;opacity:.55}
@container (max-width: ${NARROW - 1}px){
  .fx30-sheet-in{grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr);padding:12px 12px 22px;gap:18px}
  .fx30-photo{order:-1;margin:0;aspect-ratio:16/10}
  .fx30-sheet-txt{padding:0 8px}
  .fx30-sheet-name{font-size:clamp(32px,10cqw,44px)}
  .fx30-facts dd{font-size:28px}
  .fx30-close{top:20px;right:20px}
}`;

  /* draw a LAB.icon into a 2D canvas (paths re-read from the active icon set, so it follows the switcher) */
  function drawIcon(g, concept, x, y, size, color) {
    const svg = LAB.icon(concept);
    const vb = (svg.getAttribute("viewBox") || "0 0 24 24").split(/[\s,]+/).map(Number);
    const fill = svg.getAttribute("fill") === "currentColor";
    g.save();
    g.translate(x, y);
    g.scale(size / vb[2], size / vb[3]);
    g.translate(-vb[0], -vb[1]);
    g.lineWidth = parseFloat(svg.getAttribute("stroke-width") || "1.75");
    g.lineCap = "round"; g.lineJoin = "round";
    g.strokeStyle = color; g.fillStyle = color;
    for (const el of svg.children) {
      const t = el.tagName.toLowerCase(), A = (n) => parseFloat(el.getAttribute(n) || "0");
      let p = null;
      if (t === "path") p = new Path2D(el.getAttribute("d"));
      else if (t === "circle") { p = new Path2D(); p.arc(A("cx"), A("cy"), A("r"), 0, Math.PI * 2); }
      else if (t === "ellipse") { p = new Path2D(); p.ellipse(A("cx"), A("cy"), A("rx"), A("ry"), 0, 0, Math.PI * 2); }
      else if (t === "rect") { p = new Path2D(); p.roundRect(A("x"), A("y"), A("width"), A("height"), A("rx")); }
      else if (t === "line") { p = new Path2D(); p.moveTo(A("x1"), A("y1")); p.lineTo(A("x2"), A("y2")); }
      else if (t === "polyline" || t === "polygon") { const pts = (el.getAttribute("points") || "").trim().split(/[\s,]+/).map(Number); p = new Path2D(); for (let i = 0; i < pts.length; i += 2) i ? p.lineTo(pts[i], pts[i + 1]) : p.moveTo(pts[i], pts[i + 1]); if (t === "polygon") p.closePath(); }
      if (!p) continue;
      if (fill) g.fill(p); else g.stroke(p);
    }
    g.restore();
  }

  /* the seven kitchens: one canonical roster; both non-pass results go to neutral names */
  function pickPlaces() {
    const all = LAB.mock.places(360);
    const neutral = /(Kitchen|Bakery|Diner|Café|Grill|Market)$/;
    const used = new Set();
    const first = (p) => p.name.split(" ")[0];
    const take = (pred) => { const p = all.find((q) => pred(q) && !used.has(first(q))) || all.find(pred); used.add(first(p)); return p; };
    const pass = () => take((q) => q.result === "pass");
    const p0 = pass(), cond = take((q) => q.result === "conditional" && neutral.test(q.name)), p1 = pass(), p2 = pass();
    const fail = take((q) => q.result === "fail" && neutral.test(q.name)), p3 = pass(), p4 = pass();
    return [p0, cond, p1, p2, fail, p3, p4].map((p, i) => Object.assign({}, p, { photo: PHOTOS[i] }));
  }

  LAB.register({
    id: "30",
    slug: "cursor-dent",
    name: "Cursor dent",
    category: "cursor",
    idea: 3,
    inspiredBy: {
      site: "Jesper Landberg", designer: "Jesper Landberg", award: "Awwwards SOTD + Developer Award", year: 2026, url: "https://jesperlandberg.com/",
      effect: "WebGL card sheets dented by a fast cursor through a decaying trail texture; a click washes the card and expands it into a full sheet; the ribbon follows drag and wheel",
      measured: "trail decay 0.972 + diffusion 0.25 per step (143 Hz), radius 0.04, amplitude 0 at ≤ 200 px/s rising with speed (0.75–0.95 at 500 px/s), dent gone ~0.7 s after the pointer stops; click: press pulse 0.59 → 0.09 in 77 ms, wash 0.29/0.67/0.89/0.99 at 77/153/230/307 ms, shade τ ≈ 96–105 ms, sheet 1272 × 708 at 1440 × 900, corner 23 → 41.6 px mid-move, content from +0.7 s, settled by 1.25 s; close 0.16/0.50/0.77/0.95 at 112/185/261/407 ms; ribbon wheel ×1.96, drag ×2.0, follow τ ≈ 160 ms; phones: flat vertical stack, no trail pass",
    },
    scroll: false,
    frame: "page",
    height: 1,
    webgl: true,
    async mount(root, ctx) {
      const reduced = ctx.reducedMotion;
      const preview = ctx.mode === "preview";
      const idea = LAB.copy.ideas[3];
      const PLACES = pickPlaces();
      const aborted = () => ctx.signal.aborted;

      /* ---------- shared DOM: heading, text equivalent, sheet ---------- */
      const wrap = h("div", { class: "fx30" }, h("style", null, CSS));
      root.append(wrap);
      const live = h("p", { class: "sr-only", "aria-live": "polite" });
      const list = h("ul", { class: "sr-only", "aria-label": "Kitchens in this ribbon" },
        PLACES.map((p) => h("li", null, p.name + ", " + p.neighborhood + ": ", LAB.status(p.result, p.inspected))));
      wrap.append(live, list);

      const sheetHood = h("p", { class: "lab-label" });
      const sheetName = h("h4", { class: "fx30-sheet-name lab-display", id: "fx30-sheet-name-" + Math.random().toString(36).slice(2, 7) });
      const sheetStatus = h("div");
      const fV = h("dd"), fC = h("dd"), fR = h("dd");
      const sheetPhoto = h("figure", { class: "fx30-photo" });
      const closeBtn = h("button", { type: "button", class: "fx30-close", "aria-label": "Close story" }, LAB.icon("close"));
      const sheetIn = h("div", { class: "fx30-sheet-in" },
        h("div", { class: "fx30-sheet-txt" }, sheetHood, sheetName, sheetStatus,
          h("p", { class: "fx30-sheet-line" }, idea.line),
          h("dl", { class: "fx30-facts" },
            h("div", null, h("dt", null, "Violations"), fV),
            h("div", null, h("dt", null, "Critical"), fC),
            h("div", null, h("dt", null, "Risk estimate"), fR))),
        sheetPhoto);
      const sheetBg = h("div", { class: "fx30-sheet-bg", "aria-hidden": "true" });
      const sheet = h("div", { class: "fx30-sheet", role: "dialog", "aria-modal": "false", "aria-labelledby": sheetName.id }, sheetBg, sheetIn, closeBtn);
      sheet.inert = true;
      function fillSheet(p) {
        sheetHood.textContent = p.neighborhood + " · latest inspection";
        sheetName.textContent = p.name;
        sheetStatus.replaceChildren(LAB.status(p.result, p.inspected, { size: "lg" }));
        fV.textContent = String(p.violations);
        fC.textContent = String(p.critical);
        fR.replaceChildren(String(p.risk), h("small", null, "/ 100"));
        sheetPhoto.replaceChildren(LAB.media.img(p.photo, { sizes: "(max-width: 699px) 92vw, 46vw", alt: "" }));
      }
      function placeSheet(r) {
        Object.assign(sheet.style, { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px" });
      }
      function showSheet(on) { sheet.classList.toggle("is-on", on); sheet.inert = !on; }

      const heading = () => h("div", { class: "fx30-head" },
        h("p", { class: "lab-label" }, LAB.icon("calendar"), idea.short),
        h("h3", { class: "fx30-h lab-display" }, idea.headline));

      /* ---------------------------------------------------------------- controllers */
      let ctl = null, kind = "", glFailed = false;
      const wantKind = () => (wrap.clientWidth < NARROW ? "stack" : reduced || glFailed ? "row" : "gl");

      /* ---------- DOM sheet transition (phone stack, row, no-WebGL) ---------- */
      function domTransition(getCard, placeOf) {
        let state = "idle", tw = [], idx = -1;
        const rel = (el) => { const a = el.getBoundingClientRect(), b = wrap.getBoundingClientRect(), s = (ctx.scale || 1); return { left: (a.left - b.left) / s, top: (a.top - b.top) / s, width: a.width / s, height: a.height / s }; };
        const visible = () => {
          const W = wrap.clientWidth, m = 8;
          let top = 0, bottom = wrap.offsetHeight;
          if (ctx.mode === "full") { const b = wrap.getBoundingClientRect(); top = Math.max(0, -b.top); bottom = Math.min(bottom, ctx.screenHeight() - b.top); }
          else if (ctx.scroller) { top = ctx.scroller.scrollTop; bottom = Math.min(bottom, top + ctx.scroller.clientHeight); }
          if (kind === "row") { const w = W * SHEET[0], hh = wrap.offsetHeight * SHEET[1]; return { left: (W - w) / 2, top: (wrap.offsetHeight - hh) / 2, width: w, height: hh }; }
          return { left: m, top: top + m, width: W - 2 * m, height: Math.max(200, bottom - top - 2 * m) };
        };
        const kill = () => { tw.forEach((t) => t.kill()); tw = []; };
        const clip = (r, c, k, rc) => {
          const ins = [Math.max(0, c.top - r.top), Math.max(0, r.left + r.width - c.left - c.width), Math.max(0, r.top + r.height - c.top - c.height), Math.max(0, c.left - r.left)];
          const rad = rc + (R0 - rc) * k + (RPEAK - R0) * Math.sin(Math.PI * k);
          sheet.style.clipPath = "inset(" + ins.map((v) => (v * (1 - k)).toFixed(1) + "px").join(" ") + " round " + rad.toFixed(1) + "px)";
        };
        function open(i) {
          if (state !== "idle") return;
          const card = getCard(i);
          if (!card) return;
          idx = i; state = "opening";
          fillSheet(placeOf(i));
          wrap.classList.add("is-open");
          const r = visible();
          placeSheet(r);
          showSheet(true);
          closeBtn.focus({ preventScroll: true });
          if (reduced) {
            sheet.style.clipPath = "none";
            sheetBg.style.opacity = "1";
            gsap.set(closeBtn, { opacity: 1, y: 0 });
            tw.push(ctx.add(() => gsap.fromTo(sheetIn, { opacity: 0, y: 0 }, { opacity: 1, duration: 0.2, ease: "none" })));
            state = "open";
            return;
          }
          const c = rel(card), rc = parseFloat(getComputedStyle(card).borderTopLeftRadius) || 16;
          const S = { t: 0 };
          sheetBg.style.opacity = "0";
          clip(r, c, 0, rc);
          ctx.add(() => {
            tw.push(gsap.to(card, { scale: 0.975, duration: PRESS, ease: "power1.out" }));
            tw.push(gsap.to(S, {
              t: SETTLED, duration: SETTLED, ease: "none",
              onUpdate() { sheetBg.style.opacity = String(interp(WASH, S.t)); clip(r, c, OPEN_EASE(clamp01((S.t - OPEN_AT) / OPEN_DUR)), rc); },
              onComplete() { state = "open"; },
            }));
            tw.push(gsap.fromTo([sheetIn, closeBtn], { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.4, delay: CONTENT_AT, ease: "power2.out" }));
          });
        }
        function close() {
          if (state !== "open" && state !== "opening") return;
          const card = getCard(idx);
          kill();
          state = "closing";
          wrap.classList.remove("is-open");
          const done = () => { showSheet(false); sheet.style.clipPath = ""; state = "idle"; if (card) gsap.set(card, { clearProps: "transform" }); };
          if (reduced || !card) { done(); if (card) card.focus({ preventScroll: true }); return; }
          card.focus({ preventScroll: true });
          const r = visible(), c = rel(card), rc = parseFloat(getComputedStyle(card).borderTopLeftRadius) || 16;
          const S = { c: 0 };
          ctx.add(() => {
            tw.push(gsap.to([sheetIn, closeBtn], { opacity: 0, duration: CLOSE_AT, ease: "power1.in" }));
            tw.push(gsap.to(S, {
              c: CLOSE_AT + 0.9, duration: CLOSE_AT + 0.9, ease: "none",
              onUpdate() { const p = interp(CLOSE, Math.max(0, S.c - CLOSE_AT)); sheetBg.style.opacity = String(1 - smooth(0.45, 1, p)); clip(r, c, 1 - p, rc); },
              onComplete: done,
            }));
            tw.push(gsap.to(card, { scale: 1, duration: 0.5, delay: 0.5, ease: "power2.out" }));
          });
        }
        return { open, close, get state() { return state; }, kill() { kill(); showSheet(false); wrap.classList.remove("is-open"); state = "idle"; } };
      }

      /* ---------- phones: the reference's vertical stack ---------- */
      function buildStack() {
        wrap.classList.add("fx30--stack");
        const cards = PLACES.slice(0, N_PHONE).map((p, i) => h("li", null, h("button", { type: "button", class: "fx30-card", "aria-label": p.name + ", " + p.neighborhood + ". Open its inspection story", "aria-haspopup": "dialog" },
          LAB.media.img(p.photo, { sizes: "92vw", alt: "" }),
          h("span", { class: "fx30-card-txt", "aria-hidden": "true" }, h("span", { class: "lab-label" }, p.neighborhood), h("span", { class: "fx30-card-name lab-display" }, p.name)),
          h("span", { class: "fx30-card-go", "aria-hidden": "true" }, LAB.icon("arrow-right")))));
        const btns = cards.map((li) => li.firstChild);
        const head = h("div", { class: "fx30-ph" }, h("p", { class: "lab-label" }, LAB.icon("calendar"), idea.short), h("h3", { class: "fx30-h lab-display" }, idea.headline), h("p", { class: "fx30-line" }, idea.line));
        const ul = h("ul", { class: "fx30-list" }, cards);
        wrap.append(head, ul, sheet);
        const T = domTransition((i) => btns[i], (i) => PLACES[i]);
        btns.forEach((b, i) => b.addEventListener("click", () => T.open(i)));
        closeBtn.onclick = () => T.close();
        const onKey = (e) => { if (e.key === "Escape") T.close(); };
        wrap.addEventListener("keydown", onKey);
        let loop = null;
        return {
          play() {
            loop = ctx.add(() => gsap.timeline({ repeat: -1, delay: 0.7 })
              .call(() => T.open(0)).to({}, { duration: SETTLED + 1.6 })
              .call(() => T.close()).to({}, { duration: 1.6 }));
          },
          replay() { T.close(); },
          destroy() { if (loop) loop.kill(); T.kill(); wrap.removeEventListener("keydown", onKey); head.remove(); ul.remove(); wrap.classList.remove("fx30--stack"); },
        };
      }

      /* ---------- reduced motion / no WebGL: a still row ---------- */
      function buildRow() {
        wrap.classList.add("fx30--row");
        let at = 0;
        const row = h("div", { class: "fx30-row" });
        const curName = h("b"), curHood = h("span", { class: "lab-label" });
        const cur = h("button", { type: "button", class: "fx30-cur", "aria-haspopup": "dialog" }, curName, curHood, LAB.icon("arrow-right"));
        const prev = h("button", { type: "button", class: "btn", "aria-label": "Previous kitchen" }, LAB.icon("arrow-right", { class: "fx30-flip" }));
        prev.firstChild.style.transform = "rotate(180deg)";
        const next = h("button", { type: "button", class: "btn", "aria-label": "Next kitchen" }, LAB.icon("arrow-right"));
        const hud = h("div", { class: "fx30-hud", role: "group", "aria-label": "Browse kitchens" }, prev, cur, next);
        const line = h("p", { class: "fx30-line" }, idea.line);
        wrap.append(heading(), line, row, hud, sheet);
        let cards = [];
        const T = domTransition(() => cards[1], () => PLACES[at]);
        function paint() {
          const ids = [-1, 0, 1].map((d) => (((at + d) % N) + N) % N);
          cards = ids.map((k, j) => {
            const p = PLACES[k];
            const b = h("button", { type: "button", class: "fx30-card" + (j === 1 ? "" : " is-side"), tabindex: j === 1 ? "0" : "-1", "aria-label": p.name + ", " + p.neighborhood + ". Open its inspection story", "aria-haspopup": "dialog" },
              LAB.media.img(p.photo, { sizes: j === 1 ? "36vw" : "21vw", alt: "" }),
              h("span", { class: "fx30-card-txt", "aria-hidden": "true" }, h("span", { class: "lab-label" }, p.neighborhood), h("span", { class: "fx30-card-name lab-display" }, p.name)),
              j === 1 ? h("span", { class: "fx30-card-go", "aria-hidden": "true" }, LAB.icon("arrow-right")) : null);
            b.addEventListener("click", () => { if (j === 1) T.open(1); else step(j === 0 ? -1 : 1); });
            return b;
          });
          row.replaceChildren(...cards);
          curName.textContent = PLACES[at].name;
          curHood.textContent = PLACES[at].neighborhood;
        }
        function step(d) { if (T.state !== "idle") return; at = (((at + d) % N) + N) % N; paint(); live.textContent = PLACES[at].name + ", " + PLACES[at].neighborhood; }
        prev.onclick = () => step(-1);
        next.onclick = () => step(1);
        cur.onclick = () => T.open(1);
        closeBtn.onclick = () => T.close();
        const onKey = (e) => {
          if (e.key === "Escape") T.close();
          else if (T.state === "idle" && e.target.closest && !e.target.closest(".fx30-sheet") && (e.key === "ArrowLeft" || e.key === "ArrowRight")) { e.preventDefault(); step(e.key === "ArrowLeft" ? -1 : 1); }
        };
        wrap.addEventListener("keydown", onKey);
        wrap.addEventListener("click", (e) => { if (T.state === "open" && !e.target.closest(".fx30-sheet") && !e.target.closest(".fx30-card")) T.close(); });
        paint();
        return { replay() { T.close(); }, destroy() { T.kill(); wrap.removeEventListener("keydown", onKey); } };
      }

      /* ---------- desktop: the WebGL ribbon ---------- */
      async function buildGL() {
        const THREE = await LAB.three;
        if (aborted()) return null;
        const imgs = await Promise.all(PLACES.map((p) => LAB.media.texture(p.photo, 960)));
        if (aborted()) return null;
        const css = getComputedStyle(wrap);
        const tok = (n) => css.getPropertyValue(n).trim();
        const C = { bg: rgb(tok("--bg")), ink: rgb(tok("--ink")), line: rgb(tok("--line")), focus: rgb(tok("--focus")) };
        const fDisp = tok("--font-display") || "sans-serif", fMono = tok("--font-mono") || "monospace";
        const wDisp = tok("--display-weight") || "700", upper = tok("--display-case") === "uppercase";
        const track = parseFloat(tok("--display-tracking")) || 0;
        if (document.fonts) await Promise.race([Promise.all([document.fonts.load(wDisp + " 48px " + fDisp), document.fonts.load("500 18px " + fMono)]), new Promise((r) => setTimeout(r, 1500))]).catch(() => {});
        if (aborted()) return null;

        /* card faces: photo + shade toward the ground + place labels, drawn once */
        function face(p, img) {
          const CW = 896, CH = Math.round(CW / ASPECT), pad = 40;
          const c = document.createElement("canvas"); c.width = CW; c.height = CH;
          const g = c.getContext("2d");
          const s = Math.max(CW / img.naturalWidth, CH / img.naturalHeight), sw = CW / s, sh = CH / s;
          g.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, 0, 0, CW, CH);
          const gr = g.createLinearGradient(0, CH * 0.38, 0, CH);
          gr.addColorStop(0, rgba(C.bg, 0)); gr.addColorStop(0.62, rgba(C.bg, 0.62)); gr.addColorStop(1, rgba(C.bg, 0.94));
          g.fillStyle = gr; g.fillRect(0, 0, CW, CH);
          const inkCss = rgba(C.ink, 1);
          let fs = 58;
          const name = upper ? p.name.toUpperCase() : p.name;
          const setName = () => { g.font = wDisp + " " + fs + "px " + fDisp; if ("letterSpacing" in g) g.letterSpacing = (track * fs).toFixed(2) + "px"; };
          setName();
          while (g.measureText(name).width > CW - pad * 2 - 96 && fs > 30) { fs -= 2; setName(); }
          g.fillStyle = inkCss; g.textBaseline = "alphabetic";
          g.fillText(name, pad, CH - pad - 4);
          g.font = "500 19px " + fMono; if ("letterSpacing" in g) g.letterSpacing = "1.8px";
          g.fillText(p.neighborhood.toUpperCase(), pad, CH - pad - 4 - fs - 12);
          const r = 31, cx = CW - pad - r, cy = CH - pad - r + 6;
          g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fillStyle = inkCss; g.fill();
          drawIcon(g, "arrow-right", cx - 15, cy - 15, 30, rgba(C.bg, 1));
          return c;
        }

        const canvas = h("canvas", { "aria-hidden": "true" });
        let renderer;
        try {
          renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
        } catch (err) {
          console.warn("[30] WebGL unavailable, showing the still row:", err && err.message);
          return null;
        }
        wrap.classList.add("fx30--gl");
        const stage = h("div", { class: "fx30-stage", tabindex: "0", role: "group", "aria-roledescription": "kitchen ribbon", "aria-label": "Kitchens. Left and right arrows move between them, Enter opens a kitchen's inspection story." }, canvas);
        const curName = h("b"), curHood = h("span", { class: "lab-label" });
        const cur = h("button", { type: "button", class: "fx30-cur", "aria-haspopup": "dialog" }, curName, curHood, LAB.icon("arrow-right"));
        const prev = h("button", { type: "button", class: "btn", "aria-label": "Previous kitchen" }, LAB.icon("arrow-right"));
        prev.firstChild.style.transform = "rotate(180deg)";
        const next = h("button", { type: "button", class: "btn", "aria-label": "Next kitchen" }, LAB.icon("arrow-right"));
        const hud = h("div", { class: "fx30-hud", role: "group", "aria-label": "Browse kitchens" }, prev, cur, next);
        const hint = h("p", { class: "fx30-hint lab-label", "aria-hidden": "true" }, "Drag or ← →");
        const line = h("p", { class: "fx30-line" }, idea.line);
        const head = heading();
        wrap.append(stage, head, line, hud, hint, sheet);

        renderer.setPixelRatio(preview ? Math.max(0.35, Math.min(1, ctx.scale || 1)) : Math.min(window.devicePixelRatio || 1, 1.5));
        const clearCol = new THREE.Color(tok("--bg") || "#000");
        renderer.setClearColor(clearCol, 1);
        const camera = new THREE.PerspectiveCamera(32, 1, 10, 30000);
        const scene = new THREE.Scene();
        const simScene = new THREE.Scene(), simCam = new THREE.Camera();
        const quad = new THREE.PlaneGeometry(2, 2);
        const rtOpts = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping, depthBuffer: false, stencilBuffer: false };
        let rtA = new THREE.WebGLRenderTarget(4, 4, rtOpts), rtB = new THREE.WebGLRenderTarget(4, 4, rtOpts);
        const simMat = new THREE.ShaderMaterial({
          vertexShader: QUAD_V, fragmentShader: SIM_F, depthTest: false, depthWrite: false,
          uniforms: { uPrev: { value: null }, uTexel: { value: new THREE.Vector2() }, uA: { value: new THREE.Vector2() }, uB: { value: new THREE.Vector2() }, uDecay: { value: DECAY }, uDiff: { value: DIFF }, uAmp: { value: 0 }, uRad: { value: RAD }, uAspect: { value: 1 }, uClick: { value: new THREE.Vector4() } },
        });
        simScene.add(new THREE.Mesh(quad, simMat));

        const shared = {
          uTrail: { value: rtA.texture }, uTexel: { value: new THREE.Vector2() }, uView: { value: new THREE.Vector2(1, 1) }, uSize: { value: new THREE.Vector2() }, uSheet: { value: new THREE.Vector4() },
          uR: { value: 1000 }, uY: { value: 0 }, uDent: { value: 70 }, uPull: { value: 34 },
          uInk: { value: new THREE.Vector3(...C.ink) }, uBg: { value: new THREE.Vector3(...C.bg) }, uRingC: { value: new THREE.Vector3(...C.focus) },
        };
        const geo = new THREE.PlaneGeometry(1, 1, 96, 64);
        const maxAniso = renderer.capabilities.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 1;
        const cards = PLACES.map((p, i) => {
          const tex = new THREE.CanvasTexture(face(p, imgs[i]));
          tex.anisotropy = Math.min(4, maxAniso);
          const mat = new THREE.ShaderMaterial({
            vertexShader: CARD_V, fragmentShader: CARD_F, transparent: true, side: THREE.DoubleSide,
            uniforms: Object.assign({}, shared, {
              uMap: { value: tex }, uX: { value: 0 }, uOpen: { value: 0 }, uLift: { value: 0 }, uPx: { value: new THREE.Vector2(1, 1) },
              uShade: { value: 1 }, uWash: { value: 0 }, uScrim: { value: 0 }, uRadius: { value: R0 }, uHover: { value: 0 }, uRing: { value: 0 }, uAlpha: { value: 0 },
            }),
          });
          const mesh = new THREE.Mesh(geo, mat);
          mesh.frustumCulled = false;
          mesh.renderOrder = 1;
          scene.add(mesh);
          return { p, tex, mat, mesh, U: mat.uniforms, hover: 0, ring: 0 };
        });
        const floorMat = new THREE.ShaderMaterial({
          vertexShader: FLOOR_V, fragmentShader: FLOOR_F, depthWrite: false,
          uniforms: { uLine: { value: new THREE.Vector3(...C.line) }, uBg: { value: new THREE.Vector3(...C.bg) }, uCell: { value: 96 }, uFar: { value: 6000 }, uCamZ: { value: 1000 }, uAlpha: { value: 0 } },
        });
        const floorGeo = new THREE.PlaneGeometry(1, 1);
        const floor = new THREE.Mesh(floorGeo, floorMat);
        floor.rotation.x = -Math.PI / 2;
        floor.renderOrder = 0;
        floor.frustumCulled = false;
        scene.add(floor);

        /* ---------- layout ---------- */
        let W = 1, H = 1, D = 1000, R = 1000, cardW = 1, cardH = 1, P = 1, T = 1, sheetW = 1, sheetH = 1;
        function layout() {
          W = stage.clientWidth || 1; H = stage.clientHeight || 1;
          D = (H / 2) / Math.tan((16 * Math.PI) / 180);
          camera.aspect = W / H; camera.position.set(0, 0, D); camera.lookAt(0, 0, 0); camera.updateProjectionMatrix();
          renderer.setSize(W, H, false);
          cardW = Math.max(280, Math.min(0.34 * W, 0.62 * H * ASPECT, 600)); cardH = cardW / ASPECT;
          P = cardW + 0.028 * W; T = N * P; R = 1.15 * W;
          sheetW = Math.min(W * SHEET[0], W - 32); sheetH = Math.min(H * SHEET[1], H - 32);
          shared.uR.value = R; shared.uY.value = H * 0.025; shared.uSize.value.set(cardW, cardH);
          shared.uSheet.value.set(0, 0, sheetW, sheetH);
          shared.uDent.value = Math.max(40, Math.min(84, H * 0.09)) * (preview ? 1.35 : 1); shared.uPull.value = preview ? 20 : 16;
          shared.uView.value.set(W, H);
          floor.scale.set(30000, 30000, 1);
          floor.position.set(0, shared.uY.value - cardH / 2 - H * 0.11, -5000);
          floorMat.uniforms.uCamZ.value = D;
          placeSheet({ left: (W - sheetW) / 2, top: (H - sheetH) / 2, width: sheetW, height: sheetH });
          // trail texture keeps the measured texel (~0.004 × 0.006): 256 wide, height by aspect
          const sw = 256, sh = Math.max(96, Math.round(256 * H / W));
          if (rtA.width !== sw || rtA.height !== sh) {
            rtA.setSize(sw, sh); rtB.setSize(sw, sh);
            const prevC = new THREE.Color(); renderer.getClearColor(prevC); const prevA = renderer.getClearAlpha();
            renderer.setClearColor(0x000000, 1);
            for (const rt of [rtA, rtB]) { renderer.setRenderTarget(rt); renderer.clear(true, false, false); }
            renderer.setRenderTarget(null);
            renderer.setClearColor(prevC, prevA);
          }
          simMat.uniforms.uTexel.value.set(1 / sw, 1 / sh);
          shared.uTexel.value.set(1 / sw, 1 / sh);
          simMat.uniforms.uAspect.value = W / H;
        }

        /* ---------- state ---------- */
        let off = 0, target = 0, hovered = -1, active = 0, shownActive = -1;
        let state = "ribbon", openIdx = -1, tOpen = 0, tClose = 0, hover0 = 0;
        let intro = preview ? 1 : 0, introT = 0, simAcc = 0, trailLife = 0, focusVis = false;
        const ptr = { x: -1, y: -1, t: 0, v: 0, has: false }, inj = { x: -1, y: -1 };
        let click = null;
        const wrapX = (i, o) => { let x = (((i * P + o) % T) + T) % T; if (x > T / 2) x -= T; return x; };
        const idxAt = (o) => ((Math.round(-o / P) % N) + N) % N;

        const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
        function pick(px, py) {
          ndc.set((px / W) * 2 - 1, -((py / H) * 2 - 1));
          ray.setFromCamera(ndc, camera);
          const o = ray.ray.origin, d = ray.ray.direction;
          const ox = o.x, oz = o.z + R;
          const A = d.x * d.x + d.z * d.z, B = 2 * (ox * d.x + oz * d.z), Cc = ox * ox + oz * oz - R * R;
          const disc = B * B - 4 * A * Cc;
          if (disc < 0) return -1;
          const t = (-B - Math.sqrt(disc)) / (2 * A);
          const hx = ox + t * d.x, hz = oz + t * d.z, hy = o.y + t * d.y;
          const rx = Math.atan2(hx, hz) * R;
          if (Math.abs(hy - shared.uY.value) > cardH / 2) return -1;
          for (let i = 0; i < N; i++) if (Math.abs(rx - wrapX(i, off)) <= cardW / 2) return i;
          return -1;
        }

        function announce(i) { live.textContent = PLACES[i].name + ", " + PLACES[i].neighborhood + ". Enter opens its inspection story."; }
        function setCur(i) {
          if (i === shownActive) return;
          shownActive = i;
          curName.textContent = PLACES[i].name;
          curHood.textContent = PLACES[i].neighborhood;
          cur.setAttribute("aria-label", "Open the inspection story for " + PLACES[i].name + ", " + PLACES[i].neighborhood);
        }
        function go(d) {
          if (state !== "ribbon") return;
          const k = Math.round(-target / P) + d;
          target = -k * P;
          active = ((k % N) + N) % N;
          setCur(active);
          announce(active);
          kick();
        }

        function movePointer(x, y, now) {
          if (ptr.has) {
            const dt = Math.max(1, now - ptr.t) / 1000;
            const v = Math.hypot(x - ptr.x, y - ptr.y) / dt;
            ptr.v = ptr.v + (Math.min(v, 4000) - ptr.v) * 0.45;
          } else { inj.x = x; inj.y = y; }
          ptr.x = x; ptr.y = y; ptr.t = now; ptr.has = true;
          kick();
        }

        function openCard(i, at) {
          if (state !== "ribbon" || i < 0) return;
          state = "opening"; openIdx = i; tOpen = 0; hover0 = cards[i].hover * 0.59;   // traced u_hover scale
          active = i; setCur(i);
          const pt = at || { x: W / 2, y: H / 2 };
          click = { x: pt.x / W, y: 1 - pt.y / H };
          cards.forEach((c) => { c.mesh.renderOrder = c === cards[i] ? 3 : 1; });
          fillSheet(PLACES[i]);
          sheetBg.style.opacity = "0";
          sheet.style.clipPath = "none";
          showSheet(true);
          wrap.classList.add("is-open"); hud.inert = true;
          closeBtn.focus({ preventScroll: true });
          ctx.add(() => gsap.fromTo([sheetIn, closeBtn], { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.4, delay: CONTENT_AT, ease: "power2.out", overwrite: true }));
          stage.classList.remove("is-hover");
          kick();
        }
        function closeCard() {
          if (state !== "open" && state !== "opening") return;
          // closing mid-open starts the close curve where the sheet already is
          if (state === "opening") { const o = OPEN_EASE(clamp01((tOpen - OPEN_AT) / OPEN_DUR)); let t = 0; while (t < 0.9 && interp(CLOSE, t) < 1 - o) t += 0.005; tClose = CLOSE_AT + t; } else tClose = 0;
          state = "closing";
          wrap.classList.remove("is-open"); hud.inert = false;
          ctx.add(() => gsap.to([sheetIn, closeBtn], { opacity: 0, duration: CLOSE_AT, ease: "power1.in", overwrite: true }));
          stage.focus({ preventScroll: true });
          kick();
        }

        /* ---------- input ---------- */
        let drag = null;
        const local = (e) => { const r = stage.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
        stage.addEventListener("pointerdown", (e) => {
          if (e.button !== 0 || state !== "ribbon") return;
          const p = local(e);
          drag = { id: e.pointerId, x0: p.x, t0: target, moved: false };
          try { stage.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        });
        stage.addEventListener("pointermove", (e) => {
          const p = local(e);
          if (e.pointerType === "mouse" || e.pointerType === "pen") movePointer(p.x, p.y, e.timeStamp || performance.now());
          if (drag && drag.id === e.pointerId) {
            const dx = p.x - drag.x0;
            if (!drag.moved && Math.abs(dx) > 6) { drag.moved = true; stage.classList.add("is-drag"); }
            if (drag.moved) { target = drag.t0 + dx * DRAG; kick(); }
          }
          if (state === "ribbon" && !(drag && drag.moved)) {
            const i = pick(p.x, p.y);
            if (i !== hovered) { hovered = i; stage.classList.toggle("is-hover", i >= 0); kick(); }
          }
        });
        const endDrag = (e, cancel) => {
          if (!drag || drag.id !== e.pointerId) return;
          const moved = drag.moved;
          drag = null;
          stage.classList.remove("is-drag");
          if (moved) { active = idxAt(target); setCur(active); return; }
          if (cancel) return;
          const p = local(e);
          if (state === "ribbon") { const i = pick(p.x, p.y); if (i >= 0) openCard(i, p); }
        };
        stage.addEventListener("pointerup", (e) => endDrag(e, false));
        stage.addEventListener("pointercancel", (e) => endDrag(e, true));
        stage.addEventListener("pointerleave", () => { hovered = -1; stage.classList.remove("is-hover"); kick(); });
        stage.addEventListener("click", () => { if (state === "open") closeCard(); });
        stage.addEventListener("wheel", (e) => {
          if (state !== "ribbon" || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;   // vertical wheel keeps scrolling the page
          e.preventDefault();
          target -= e.deltaX * (e.deltaMode === 1 ? 16 : 1) * WHEEL;
          active = idxAt(target); setCur(active);
          kick();
        }, { passive: false });
        stage.addEventListener("keydown", (e) => {
          if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); go(e.key === "ArrowRight" ? 1 : -1); }
          else if ((e.key === "Enter" || e.key === " ") && state === "ribbon") { e.preventDefault(); openCard(active, null); }
        });
        stage.addEventListener("focus", () => { focusVis = stage.matches(":focus-visible"); if (focusVis) announce(active); kick(); });
        stage.addEventListener("blur", () => { focusVis = false; kick(); });
        const onKey = (e) => { if (e.key === "Escape" && (state === "open" || state === "opening")) { e.preventDefault(); closeCard(); } };
        wrap.addEventListener("keydown", onKey);
        prev.onclick = () => go(-1);
        next.onclick = () => go(1);
        cur.onclick = () => { if (state === "ribbon") openCard(active, null); };
        closeBtn.onclick = () => closeCard();

        /* ---------- the loop ---------- */
        let raf = 0, last = 0, visible = false;
        const kick = () => { if (!raf && (visible || preview) && !ctx.paused && !aborted()) { raf = requestAnimationFrame(frame); } };
        function simStep(ax, ay, bx, by, amp, clickNow) {
          const U = simMat.uniforms;
          U.uPrev.value = rtA.texture;
          U.uA.value.set(ax / W, 1 - ay / H); U.uB.value.set(bx / W, 1 - by / H);
          U.uAmp.value = amp;
          if (clickNow) U.uClick.value.set(clickNow.x, clickNow.y, 1.0, 0.055); else U.uClick.value.set(0, 0, 0, 1);
          renderer.setRenderTarget(rtB);
          renderer.render(simScene, simCam);
          const t = rtA; rtA = rtB; rtB = t;
        }
        function frame(now) {
          raf = 0;
          const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
          last = now;
          let busy = false;
          const ease = (tau) => 1 - Math.exp(-dt / tau);

          if (intro < 1) { introT += dt; intro = Math.min(1, introT / 0.9); busy = true; }
          if (state === "ribbon" || state === "closing") {
            off += (target - off) * ease(FOLLOW);
            if (Math.abs(target - off) > 0.05) busy = true; else off = target;
          }
          if (state === "ribbon") { const a = idxAt(off); if (a !== shownActive && !drag) { active = a; setCur(a); } }

          // pointer speed → injection strength (the pointer stopping means speed 0)
          if (performance.now() - ptr.t > 60) ptr.v *= Math.exp(-dt / 0.05);
          const amp = state === "ribbon" ? clamp01((ptr.v - V0) / (V1 - V0)) : 0;
          if (amp > 0.001 || click) trailLife = 1.3;
          if (trailLife > 0) {
            trailLife -= dt; busy = true;
            simAcc += dt * SIM_HZ;
            let n = Math.floor(simAcc); simAcc -= n; n = Math.min(n, 6);
            const fx = inj.x < 0 ? ptr.x : inj.x, fy = inj.y < 0 ? ptr.y : inj.y;
            for (let k = 0; k < n; k++) {
              const a0 = k / n, a1 = (k + 1) / n;
              simStep(fx + (ptr.x - fx) * a0, fy + (ptr.y - fy) * a0, fx + (ptr.x - fx) * a1, fy + (ptr.y - fy) * a1, amp * GAIN, k === 0 ? click : null);
              if (k === 0) click = null;
            }
            if (n > 0) { inj.x = ptr.x; inj.y = ptr.y; }
            shared.uTrail.value = rtA.texture;
          } else { inj.x = ptr.x; inj.y = ptr.y; }

          // open / close clocks
          let O = 0, wash = 0, shade = 1, press = -1;
          if (state === "opening" || state === "open") {
            if (state === "opening") { tOpen += dt; busy = true; if (tOpen >= SETTLED) state = "open"; }
            const t = state === "open" ? SETTLED : tOpen;
            O = OPEN_EASE(clamp01((t - OPEN_AT) / OPEN_DUR));
            wash = interp(WASH, t); shade = shadeAt(t);
            press = hover0 + (HOVER_PRESSED - hover0) * clamp01(t / PRESS);
          } else if (state === "closing") {
            tClose += dt; busy = true;
            const p = interp(CLOSE, Math.max(0, tClose - CLOSE_AT));
            O = 1 - p; wash = 1 - smooth(0.45, 1, p); shade = smooth(0.45, 1, p); press = HOVER_PRESSED * (1 - p);
            if (tClose >= CLOSE_AT + 0.9) { state = "ribbon"; showSheet(false); cards.forEach((c) => { c.mesh.renderOrder = 1; }); openIdx = -1; }
          }

          // cards
          const scrim = state === "ribbon" ? 0 : 0.62 * O;
          for (let i = 0; i < N; i++) {
            const c = cards[i], U = c.U, mine = i === openIdx && state !== "ribbon";
            const x = wrapX(i, off);
            const th = x / R, scale = D / (D + R * (1 - Math.cos(th)));
            const hv = state === "ribbon" && i === hovered && !drag ? 1 : 0;
            c.hover += (hv - c.hover) * ease(0.08);
            const rv = state === "ribbon" && focusVis && i === active ? 1 : 0;
            c.ring += (rv - c.ring) * ease(0.08);
            if (Math.abs(c.hover - hv) > 0.002 || Math.abs(c.ring - rv) > 0.002) busy = true;
            const o = mine ? O : 0;
            U.uX.value = x;
            U.uOpen.value = o;
            U.uPx.value.set(cardW * scale + (sheetW - cardW * scale) * o, cardH * scale + (sheetH - cardH * scale) * o);
            U.uRadius.value = R0 * scale + (R0 - R0 * scale) * o + (RPEAK - R0) * Math.sin(Math.PI * o);
            const hov = mine ? press : c.hover * 0.59;
            U.uHover.value = Math.max(0, hov) / 0.59;
            U.uLift.value = Math.max(0, hov) * 22 * (1 - o);
            U.uShade.value = mine ? shade : 1;
            U.uWash.value = mine ? wash : 0;
            U.uScrim.value = mine ? 0 : scrim;
            U.uRing.value = c.ring;
            U.uAlpha.value = smooth(0, 1, intro * 1.4 - Math.abs(th) * 0.25);
          }
          floorMat.uniforms.uAlpha.value = (0.55 + 0.45 * (1 - O)) * smooth(0, 1, intro);
          renderer.setRenderTarget(null);
          renderer.render(scene, camera);
          if (busy || drag || Math.abs(target - off) > 0.05) kick();
          else last = 0;
        }

        const ro = new ResizeObserver(() => { layout(); if (!raf) { last = 0; frame(performance.now()); } });
        ro.observe(stage);
        const io = new IntersectionObserver((en) => {
          visible = en.some((x) => x.isIntersecting);
          if (visible) { last = 0; kick(); } else if (raf) { cancelAnimationFrame(raf); raf = 0; }
        }, { threshold: 0.05 });
        io.observe(stage);
        const offPause = ctx.onPause((p) => { if (p) { if (raf) cancelAnimationFrame(raf); raf = 0; } else { last = 0; kick(); } });

        layout();
        setCur(0);
        off = target = 0;
        if (!preview) { off = P * 0.9; }
        frame(performance.now());

        let tour = null;
        return {
          play() {
            // preview: fast sweeps dent the sheets, a slow glide doesn't, the ribbon steps, one card opens and closes
            const vp = { x: W * 0.12, y: H * 0.52 };
            const feed = () => movePointer(vp.x, vp.y, performance.now());
            tour = ctx.add(() => gsap.timeline({ repeat: -1, repeatDelay: 0.5, delay: 0.3 })
              .set(vp, { x: W * 0.1, y: H * 0.56 })
              .to(vp, { x: W * 0.9, y: H * 0.42, duration: 0.85, ease: "sine.inOut", onUpdate: feed })
              .to(vp, { x: W * 0.28, y: H * 0.6, duration: 0.7, ease: "sine.inOut", onUpdate: feed })
              .to(vp, { x: W * 0.5, y: H * 0.47, duration: 1.5, ease: "sine.out", onUpdate: feed }, "+=0.15")
              .call(() => go(1))
              .to({}, { duration: 1.0 })
              .call(() => openCard(active, { x: vp.x, y: vp.y }))
              .to({}, { duration: SETTLED + 1.4 })
              .call(() => closeCard())
              .to({}, { duration: 1.4 }));
          },
          replay() {
            if (state !== "ribbon") { state = "ribbon"; showSheet(false); wrap.classList.remove("is-open"); hud.inert = false; cards.forEach((c) => { c.mesh.renderOrder = 1; }); openIdx = -1; }
            intro = 0; introT = 0; target = Math.round(target / P) * P; off = target + P * 0.9;
            last = 0; kick();
          },
          destroy() {
            if (tour) tour.kill();
            if (raf) cancelAnimationFrame(raf);
            ro.disconnect(); io.disconnect(); offPause();
            wrap.removeEventListener("keydown", onKey);
            cards.forEach((c) => { c.tex.dispose(); c.mat.dispose(); });
            geo.dispose(); floorGeo.dispose(); floorMat.dispose(); quad.dispose(); simMat.dispose();
            rtA.dispose(); rtB.dispose();
            renderer.dispose(); renderer.forceContextLoss();
            stage.remove(); head.remove(); line.remove(); hud.remove(); hint.remove();
            wrap.classList.remove("fx30--gl", "is-open");
          },
        };
      }

      /* ---------------------------------------------------------------- start + switch at the breakpoint */
      let seq = 0, playing = false;
      async function start() {
        const my = ++seq;
        if (ctl) { try { ctl.destroy(); } catch (e) { console.error(e); } ctl = null; }
        sheet.remove(); showSheet(false);
        wrap.classList.remove("fx30--row", "fx30--stack", "fx30--gl");
        kind = wantKind();
        let c = null;
        if (kind === "gl") {
          try { c = await buildGL(); } catch (err) { console.warn("[30] WebGL setup failed, showing the still row:", err && err.message); c = null; }
          if (my !== seq || aborted()) { if (c) c.destroy(); return; }
          if (!c) { glFailed = true; kind = "row"; c = buildRow(); }
        } else c = kind === "row" ? buildRow() : buildStack();
        ctl = c;
        if (playing && ctl.play) ctl.play();
      }
      await start();
      if (aborted()) { if (ctl) ctl.destroy(); return { destroy() {} }; }
      const roMode = new ResizeObserver(() => {
        const k = wantKind();
        if (k !== kind) start();
      });
      roMode.observe(wrap);

      return {
        play() { playing = true; if (ctl && ctl.play) ctl.play(); },
        replay() { if (ctl && ctl.replay) ctl.replay(); },
        destroy() { seq++; roMode.disconnect(); if (ctl) ctl.destroy(); ctl = null; },
      };
    },
  });
})();
