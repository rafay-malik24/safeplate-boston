/* 06 Lens grid. After REF-H08 Phantom: a full-screen WebGL grid of kitchen tiles under a barrel lens.
   One full-screen fragment pass builds the endless grid procedurally (cell → photo from a canvas atlas),
   bends it through the lens (distortion −0.112 at 1440, −0.032 on phones; ramps in over 0.95 s
   power3.out as the grid fades in), brightens the tile under the pointer while the rest dim (4 active
   slots, each easing 8.5 % of the gap per 60 Hz frame, as measured), drifts against the cursor, and pans
   1:1 under a drag with a ~14 % zoom-out that eases back on release. The focused kitchen's status
   sticker + inspection date are real DOM pinned to the tile; arrow keys and buttons move the focus
   (WCAG 2.5.7). Reduced motion / no WebGL: a designed DOM poster of the same grid.
   Written from scratch; no code, copy or media from the reference. */
(function () {
  const h = LAB.h;
  const ASPECT = 0.82;                                  // cell w / h (portrait, as in the reference)
  const PH = { x0: 0.09, y0: 0.15, x1: 0.91, y1: 0.83 }; // photo inset inside a cell
  const COLS = 5, ROWS = 4, N = COLS * ROWS;            // atlas layout = 20 kitchens
  const LERP = 0.085;                                   // measured: per 60 Hz frame
  const SRC = [
    ["dumplings-pan-fried", "Lantern Dumpling Room"], ["table-detail-wood", "Orchard Grill"], ["pho-overhead", "Saltbox Pho"],
    ["thermometer-in-pot", "Kettle Kitchen"], ["tacos-beef-cilantro", "Cobble Taqueria"], ["oysters-on-ice", "Wharf Oyster Bar"],
    ["teal-banquette", "Beacon Diner"], ["bagels-stacked", "Copper Bagel Co."], ["curry-steel-bowls", "Juniper Curry House"],
    ["handwash-steel-sink", "Bramble Café"], ["sushi-salmon-pink", "Tidewater Sushi Counter"], ["croissants-baking-sheet", "Marigold Bakery"],
    ["bistro-tables-plants", "Fig & Fennel Café"], ["clam-chowder", "Ferry Chowder Hall"], ["pizza-slice-paper", "Granite Slice"],
    ["gloved-hands-prep", "Ember Noodle House"], ["cannoli-orange", "Sparrow Cannoli Shop"], ["table-setting-glassware", "Larkspur Kitchen"],
    ["salad-blue-bowl", "Clover Market"], ["ladles-steel-rack", "Harbor Kitchen"],
  ];
  const tileIndex = (cx, cy) => (((cx + 7 * cy) % N) + N) % N;

  const VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
  const FRAG = `
uniform sampler2D uAtlas;
uniform vec2 uView, uCell, uOffset, uFocus;
uniform float uZoom, uK, uDim, uIntro, uRing;
uniform vec3 uActive[4];
uniform vec3 uBg, uSurf, uLine, uLime;
varying vec2 vUv;
const vec2 ATLAS = vec2(${COLS}.0, ${ROWS}.0);
const vec4 PHOTO = vec4(${PH.x0}, ${PH.y0}, ${PH.x1}, ${PH.y1});
void main() {
  vec2 n = vUv * 2.0 - 1.0;
  n.y = -n.y;                                   // y down, like the DOM
  float r2 = dot(n, n);
  vec2 s = n * (1.0 + uK * uIntro * r2) * 0.5 * uView;   // barrel lens (post-pass style, -1..1 space)
  vec2 g = s / (uCell * uZoom) + uOffset;      // grid coordinates
  vec2 cell = floor(g);
  vec2 f = g - cell;
  float idx = mod(cell.x + 7.0 * cell.y, ${N}.0);
  vec2 a = vec2(mod(idx, ATLAS.x), floor(idx / ATLAS.x));
  vec2 auv = (a + f) / ATLAS;
  vec4 tex = texture2D(uAtlas, vec2(auv.x, 1.0 - auv.y));

  float act = 0.0;
  for (int i = 0; i < 4; i++) {
    vec2 d = abs(cell - uActive[i].xy);
    act += uActive[i].z * step(max(d.x, d.y), 0.5);
  }
  act = clamp(act, 0.0, 1.0);
  vec3 cellBg = mix(uBg, uSurf, act * 0.85);
  vec3 col = mix(cellBg, tex.rgb * mix(uDim, 1.0, act), tex.a);

  vec2 fw = max(fwidth(g), vec2(1e-5));
  vec2 dIn = min(f - PHOTO.xy, PHOTO.zw - f) / fw;          // px to the photo edge, > 0 inside
  float dRect = min(dIn.x, dIn.y);
  float ring = smoothstep(-6.0, -5.0, dRect) * (1.0 - smoothstep(-2.5, -1.5, dRect));
  vec2 dfoc = abs(cell - uFocus);
  col = mix(col, uLime, ring * uRing * step(max(dfoc.x, dfoc.y), 0.5));

  vec2 de = min(f, 1.0 - f) / fw;                            // px to the cell edge
  col = mix(col, uLine, 1.0 - smoothstep(0.35, 1.25, min(de.x, de.y)));

  col = mix(col, uBg, smoothstep(0.6, 1.5, length(n)) * 0.5);    // vignette
  gl_FragColor = vec4(mix(uBg, col, uIntro), 1.0);
}`;

  const CSS = `
.lg{position:relative;height:var(--stage-h);overflow:hidden;background:var(--bg);color:var(--ink)}
.lg-grid{position:absolute;inset:0;touch-action:pan-y;cursor:grab;outline:none;user-select:none;-webkit-user-select:none}
.lg-grid.is-dragging{cursor:grabbing}
.lg-grid::after{content:"";position:absolute;inset:6px;z-index:1;border-radius:calc(var(--radius) - 4px);box-shadow:0 0 0 3px var(--focus);opacity:0;pointer-events:none}
.lg-grid:focus-visible::after{opacity:1}
.lg-grid canvas{position:absolute;inset:0;width:100%;height:100%}
.lg-head{position:absolute;left:var(--gutter);top:clamp(14px,2vw,26px);z-index:3;display:grid;gap:10px;justify-items:start;max-width:min(30rem,calc(100% - 2 * var(--gutter)));padding:clamp(14px,1.7vw,22px) clamp(16px,2vw,26px) clamp(16px,1.9vw,24px);background:var(--bg);border:1px solid var(--line-strong);border-radius:var(--radius);pointer-events:none}
.lg-head .lab-label{display:flex;align-items:center;gap:8px;color:var(--ink)}
.lg-head .lab-label .lab-icon{width:16px;height:16px}
.lg-head h3{margin:0;font-size:clamp(1.85rem,3.5vw,3.4rem);text-wrap:balance}
.lg-line{color:var(--muted);font-size:15px;line-height:1.4;max-width:33ch}
.lg.is-narrow .lg-line{display:none}
.lg-tag{position:absolute;left:0;top:0;z-index:2;pointer-events:none;will-change:transform}
.lg-tag-in{display:grid;gap:4px;justify-items:start;padding:8px 10px 9px;background:var(--bg);border:1px solid var(--line-strong);border-radius:10px;max-width:15rem}
.lg-tag-name{font-weight:650;font-size:14px;line-height:1.2;color:var(--ink)}
.lg-tag .lab-label{font-size:10.5px;margin-bottom:2px}
.lg-ctrl{position:absolute;left:50%;bottom:clamp(14px,2.2vw,26px);z-index:3;transform:translateX(-50%);display:flex;align-items:center;gap:6px;padding:5px;border-radius:999px;background:var(--bg);border:1px solid var(--line-strong)}
.lg-ctrl .lab-label{padding:0 12px 0 10px;white-space:nowrap;color:var(--muted)}
.lg-ctrl .btn{width:44px;padding:0;border-color:var(--line)}
.lg-ctrl .btn .lab-icon{width:18px;height:18px}
.lg.is-narrow .lg-ctrl .lab-label{display:none}
.lg-poster{position:absolute;inset:0}
.lg-cell{position:absolute;border-right:1px solid var(--line);border-bottom:1px solid var(--line)}
.lg-cell img{position:absolute;left:${PH.x0 * 100}%;top:${PH.y0 * 100}%;width:${(PH.x1 - PH.x0) * 100}%;height:${(PH.y1 - PH.y0) * 100}%;object-fit:cover;border-radius:3px;opacity:.4}
.lg-cell.is-focus{background:var(--surface-2)}
.lg-cell.is-focus img{opacity:1}
.lg-cell.is-ring img{outline:3px solid var(--lime);outline-offset:2px}
.lg-cell b{position:absolute;left:${PH.x0 * 100}%;font:500 11px/1 var(--font-mono);letter-spacing:.06em;text-transform:uppercase;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:${(PH.x1 - PH.x0) * 100}%}
`;

  const hex = (s) => { s = String(s).trim().replace("#", ""); if (s.length === 3) s = s.replace(/./g, "$&$&"); const v = parseInt(s, 16); return [(v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255]; };

  LAB.register({
    id: "06",
    slug: "lens-grid",
    name: "Lens grid",
    category: "hero",
    idea: 2,
    inspiredBy: {
      site: "Phantom", designer: "Phantom", award: "Awwwards Site of the Day + Developer Award", year: 2025,
      url: "https://www.phantom.land/",
      effect: "full-screen WebGL grid under a barrel lens: the tile under the pointer brightens while the rest dim, the grid drifts against the cursor, a drag pans it with a brief zoom-out",
      measured: "lens distortion −0.112 at 1440 (−0.032 at 390), ramps in over ~950 ms (power3.out fit) while the grid fades in; hover intensity eases ~8.5 % of the gap per 60 Hz frame across 4 active slots; drag pans 1:1 with a ~14 % zoom-out, then eases back; vignette 0.6; label swap 300 ms cubic-bezier(0.5, 1, 0.89, 1)",
    },
    scroll: false,
    frame: "page",
    height: 1,
    webgl: true,
    async mount(root, ctx) {
      const reduced = ctx.reducedMotion;
      const preview = ctx.mode === "preview";
      const fine = !preview && matchMedia("(hover: hover) and (pointer: fine)").matches;
      const idea = LAB.copy.ideas[2];
      const mock = LAB.mock.places(N, 26);
      const PLACES = SRC.map(([photo, name], i) => ({ photo, name, neighborhood: mock[i].neighborhood, result: mock[i].result, inspected: mock[i].inspected }));
      const uiEase = CustomEase.get("fx06-ui") || CustomEase.create("fx06-ui", "0.5,1,0.89,1");

      /* ---------- DOM ---------- */
      const canvas = h("canvas", { "aria-hidden": "true" });
      const grid = h("div", { class: "lg-grid", tabindex: "0", role: "group", "aria-roledescription": "kitchen grid", "aria-label": "Kitchens near you. Arrow keys move between them; drag to pan." }, canvas);
      const tagIn = h("div", { class: "lg-tag-in" });
      const tag = h("div", { class: "lg-tag", "aria-hidden": "true", style: { opacity: "0" } }, tagIn);
      const live = h("p", { class: "sr-only", "aria-live": "polite" });
      const list = h("ul", { class: "sr-only", "aria-label": "Kitchens in this grid" }, PLACES.map((p) => h("li", null, p.name + ", " + p.neighborhood + ": ", LAB.status(p.result, p.inspected))));
      const arrow = (deg, label, dx, dy) => {
        const ic = LAB.icon("arrow-right");
        ic.style.transform = "rotate(" + deg + "deg)";
        return h("button", { type: "button", class: "btn", "aria-label": label, onclick: () => move(dx, dy, "button") }, ic);
      };
      const ctrl = h("div", { class: "lg-ctrl" },
        h("span", { class: "lab-label" }, "Drag or use the arrows"),
        arrow(180, "Move left", -1, 0), arrow(-90, "Move up", 0, -1), arrow(90, "Move down", 0, 1), arrow(0, "Move right", 1, 0));
      const head = h("div", { class: "lg-head" },
        h("p", { class: "lab-label" }, LAB.icon("pin"), idea.short),
        h("h3", { class: "lab-display" }, idea.headline),
        h("p", { class: "lg-line" }, idea.line));
      const screen = h("div", { class: "lg" }, grid, tag, head, ctrl, live, list);
      root.append(h("style", null, CSS), screen);

      /* ---------- shared state ---------- */
      let W = screen.clientWidth || 1, H = screen.clientHeight || 1, narrow = W < 720;
      const S = {
        intro: reduced ? 1 : 0, zoom: 1,
        pan: { x: 0, y: 0 }, panT: { x: 0, y: 0 }, vel: { x: 0, y: 0 },
        drift: { x: 0, y: 0 }, driftT: { x: 0, y: 0 },
        ring: 0, ringT: 0,
        focus: { x: 0, y: 0 },
        slots: [{ x: 0, y: 0, v: reduced ? 1 : 0 }, { x: 1e5, y: 0, v: 0 }, { x: 1e5, y: 1, v: 0 }, { x: 1e5, y: 2, v: 0 }],
      };
      const cellW = () => (narrow ? W / 2 : W / 6);
      const cellH = () => cellW() / ASPECT;
      const kNow = () => (narrow ? -0.032 : -0.112) * S.intro;
      let needs = true, poster = null, render = () => {}, glReady = false, introStarted = false;
      const kick = () => { needs = true; schedule(); };

      /* screen px (y down) → grid coordinates, through the lens */
      function toGrid(px, py) {
        const nx = (px / W) * 2 - 1, ny = (py / H) * 2 - 1, f = 1 + kNow() * (nx * nx + ny * ny);
        return { x: (nx * f * 0.5 * W) / (cellW() * S.zoom) + S.pan.x + S.drift.x + 0.5, y: (ny * f * 0.5 * H) / (cellH() * S.zoom) + S.pan.y + S.drift.y + 0.5 };
      }
      /* grid coordinates → screen px: invert the lens by fixed-point iteration */
      function toScreen(gx, gy) {
        const sx = ((gx - S.pan.x - S.drift.x - 0.5) * cellW() * S.zoom) / (0.5 * W), sy = ((gy - S.pan.y - S.drift.y - 0.5) * cellH() * S.zoom) / (0.5 * H);
        let nx = sx, ny = sy;
        for (let i = 0; i < 6; i++) { const f = 1 + kNow() * (nx * nx + ny * ny); nx = sx / f; ny = sy / f; }
        return { x: (nx + 1) * 0.5 * W, y: (ny + 1) * 0.5 * H };
      }

      /* ---------- focus: hover, tap, keys, buttons ---------- */
      function fillTag(p) {
        tagIn.replaceChildren(h("p", { class: "tag-n lg-tag-name" }, p.name), h("p", { class: "lab-label" }, p.neighborhood), LAB.status(p.result, p.inspected, { size: "sm" }));
        if (!reduced) ctx.add(() => gsap.fromTo(tagIn, { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.3, ease: uiEase, overwrite: true }));
      }
      function setFocus(cx, cy, via) {
        const same = cx === S.focus.x && cy === S.focus.y;
        S.focus = { x: cx, y: cy };
        if (!S.slots.some((s) => s.x === cx && s.y === cy)) {
          const low = S.slots.reduce((m, s) => (s.v < m.v ? s : m), S.slots[0]);
          low.x = cx; low.y = cy; low.v = reduced ? 1 : low.v;
        }
        if (reduced) S.slots.forEach((s) => { s.v = s.x === cx && s.y === cy ? 1 : 0; });
        const p = PLACES[tileIndex(cx, cy)];
        if (!same) fillTag(p);
        if (via === "key" || via === "button") {
          S.ringT = 1;
          if (!poster) { S.panT.x = cx; S.panT.y = cy; S.vel.x = S.vel.y = 0; }
          live.textContent = p.name + ", " + p.neighborhood + ". " + (p.result === "conditional" ? "Conditional pass" : p.result === "pass" ? "Pass" : "Fail") + ", inspected " + LAB.formatDate(p.inspected) + ".";
        } else S.ringT = 0;
        if (poster) poster.paint();
        kick();
      }
      function move(dx, dy, via) { setFocus(S.focus.x + dx, S.focus.y + dy, via); }
      // keyboard focus lights the focused tile's ring at once (not only after the first arrow key)
      grid.addEventListener("focus", () => { if (grid.matches(":focus-visible")) { S.ringT = 1; if (poster) poster.paint(); kick(); } });
      grid.addEventListener("blur", () => { S.ringT = 0; if (poster) poster.paint(); kick(); });
      grid.addEventListener("keydown", (e) => {
        const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
        if (!d) return;
        e.preventDefault();
        move(d[0], d[1], "key");
      });

      /* ---------- the focused kitchen's sticker, pinned to its tile ---------- */
      function placeTag() {
        const tw = tag.offsetWidth, th = tag.offsetHeight, m = 12;
        let x, y, show = true;
        // anchored to the label strip under the photo: it overlaps only the photo's last 10 px
        if (poster) { const r = poster.rect(S.focus.x, S.focus.y); if (!r) show = false; else { x = r.x - 2; y = r.y - 10; } }
        else {
          const c = toScreen(S.focus.x + PH.x0, S.focus.y + PH.y1);
          x = c.x - 2; y = c.y - 10;
          if (c.x < -cellW() || c.x > W + cellW() * 0.5 || c.y < 0 || c.y > H + cellH() * 0.5) show = false;
        }
        if (!show || (drag && drag.moved)) { tag.style.opacity = "0"; return; }   // the sticker rests while the grid is dragged
        const hb = head.getBoundingClientRect(), sb = screen.getBoundingClientRect(), sc = ctx.scale || 1;
        const headR = (hb.right - sb.left) / sc, headB = (hb.bottom - sb.top) / sc;
        const ctrlT = (ctrl.getBoundingClientRect().top - sb.top) / sc;
        x = Math.min(Math.max(x, m), W - tw - m);
        if (x < headR + m) y = Math.max(y, headB + m);
        y = Math.min(Math.max(y, m), ctrlT - th - m);
        tag.style.opacity = "1";
        tag.style.transform = "translate3d(" + Math.round(x) + "px," + Math.round(y) + "px,0)";
      }

      /* chrome rects (heading plate, control pill) in screen-local px */
      function chrome() {
        const sb = screen.getBoundingClientRect(), sc = ctx.scale || 1;
        return [head, ctrl].map((el) => { const r = el.getBoundingClientRect(); return { l: (r.left - sb.left) / sc, t: (r.top - sb.top) / sc, r: (r.right - sb.left) / sc, b: (r.bottom - sb.top) / sc }; });
      }
      const hits = (a, b) => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t;

      /* ---------- pointer: hover drift + highlight, drag to pan with a zoom-out, tap to focus ---------- */
      let drag = null;
      const local = (e) => { const r = screen.getBoundingClientRect(), sc = ctx.scale || 1; return { x: (e.clientX - r.left) / sc, y: (e.clientY - r.top) / sc }; };
      function hoverAt(x, y) {
        S.driftT.x = (x / W - 0.5) * 0.36;   // against the cursor
        S.driftT.y = (y / H - 0.5) * 0.24;
        const g = toGrid(x, y);
        const cx = Math.floor(g.x), cy = Math.floor(g.y);
        const overChrome = chrome().some((c) => hits({ l: x, t: y, r: x + 1, b: y + 1 }, c));
        if (!overChrome && (cx !== S.focus.x || cy !== S.focus.y)) setFocus(cx, cy, "pointer");
        kick();
      }
      if (!reduced) {
        grid.addEventListener("pointerdown", (e) => {
          if (e.button !== 0 || poster) return;
          const p = local(e);
          drag = { id: e.pointerId, x0: p.x, y0: p.y, lx: p.x, ly: p.y, lt: performance.now(), moved: false, pan0: { x: S.panT.x, y: S.panT.y } };
          S.vel.x = S.vel.y = 0;
        });
        grid.addEventListener("pointermove", (e) => {
          const p = local(e);
          if (drag && e.pointerId === drag.id) {
            const dx = p.x - drag.x0, dy = p.y - drag.y0;
            if (!drag.moved && Math.hypot(dx, dy) > 6) {
              drag.moved = true;
              try { grid.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
              grid.classList.add("is-dragging");
              ctx.add(() => gsap.to(S, { zoom: 0.86, duration: 0.6, ease: "power3.out", overwrite: true, onUpdate: kick }));
            }
            if (drag.moved) {
              S.panT.x = S.pan.x = drag.pan0.x - dx / (cellW() * S.zoom);
              S.panT.y = S.pan.y = drag.pan0.y - dy / (cellH() * S.zoom);
              const now = performance.now(), dt = Math.max(1, now - drag.lt);
              S.vel.x = (-(p.x - drag.lx) / (cellW() * S.zoom) / dt) * 1000;
              S.vel.y = (-(p.y - drag.ly) / (cellH() * S.zoom) / dt) * 1000;
              drag.lx = p.x; drag.ly = p.y; drag.lt = now;
              kick();
            }
            return;
          }
          if (fine && e.pointerType === "mouse") hoverAt(p.x, p.y);
        });
        const end = (e) => {
          if (!drag || e.pointerId !== drag.id) return;
          const d = drag;
          drag = null;
          grid.classList.remove("is-dragging");
          if (d.moved) {
            ctx.add(() => gsap.fromTo(tagIn, { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.3, delay: 0.25, ease: uiEase, overwrite: true }));
            if (e.type === "pointercancel") S.vel.x = S.vel.y = 0;
            ctx.add(() => gsap.to(S, { zoom: 1, duration: 0.9, ease: "power3.inOut", overwrite: true, onUpdate: kick }));
          } else if (e.type === "pointerup") {
            const g = toGrid(d.x0, d.y0);
            setFocus(Math.floor(g.x), Math.floor(g.y), "tap");
          }
        };
        grid.addEventListener("pointerup", end);
        grid.addEventListener("pointercancel", end);
        grid.addEventListener("pointerleave", (e) => { if (!drag && e.pointerType === "mouse") { S.driftT.x = S.driftT.y = 0; kick(); } });
      }

      /* ---------- intro: the grid fades in while the lens unwinds (0.95 s, power3.out fit) ---------- */
      let intro = null;
      function runIntro() {
        introStarted = true;
        if (intro) intro.kill();
        S.intro = 0;
        intro = gsap.to(S, { intro: 1, duration: 0.95, ease: "power3.out", onUpdate: kick });
        kick();
      }

      /* ---------- frame loop (render on demand; paused off-screen and by the lab) ---------- */
      let raf = 0, last = 0, visible = true;
      function frame(t) {
        raf = 0;
        const dt = Math.min(0.1, last ? (t - last) / 1000 : 1 / 60);
        last = t;
        const a = 1 - Math.pow(1 - LERP, dt * 60);
        let moved = 0;
        const ease = (o, k, target) => { const d = (target - o[k]) * a; o[k] += d; moved += Math.abs(d); };
        if (!drag) {
          if (Math.abs(S.vel.x) + Math.abs(S.vel.y) > 0.01) {
            S.panT.x += S.vel.x * dt; S.panT.y += S.vel.y * dt;
            const decay = Math.pow(0.9, dt * 60);
            S.vel.x *= decay; S.vel.y *= decay;
            moved += 1;
          }
          ease(S.pan, "x", S.panT.x); ease(S.pan, "y", S.panT.y);
        }
        ease(S.drift, "x", S.driftT.x); ease(S.drift, "y", S.driftT.y);
        ease(S, "ring", S.ringT);
        for (const s of S.slots) ease(s, "v", s.x === S.focus.x && s.y === S.focus.y ? 1 : 0);
        const busy = moved > 1e-4 || needs || !!drag;
        if (busy && glReady) { needs = false; render(); placeTag(); }
        if (busy) schedule(); else last = 0;
      }
      function schedule() { if (!raf && visible && !ctx.paused && !reduced && !ctx.signal.aborted) raf = requestAnimationFrame(frame); }
      const offPause = ctx.onPause((p) => { if (p) { cancelAnimationFrame(raf); raf = 0; } else { last = 0; schedule(); } });
      const io = new IntersectionObserver((en) => {
        visible = en.some((x) => x.isIntersecting);
        if (!visible) { cancelAnimationFrame(raf); raf = 0; return; }
        if (glReady && !introStarted) runIntro(); else kick();
      }, { threshold: 0.15 });
      io.observe(screen);

      /* ---------- poster: reduced motion or no WebGL ---------- */
      function buildPoster() {
        const box = h("div", { class: "lg-poster", "aria-hidden": "true" });
        grid.replaceChildren(box);
        let cells = new Map(), cw = 0, ch = 0, ox = 0, oy = 0;
        function layout() {
          box.replaceChildren(); cells = new Map();
          cw = cellW(); ch = cellH();
          const cols = Math.ceil(W / cw) + 1, rows = Math.ceil(H / ch) + 1;
          ox = W / 2 - cw / 2 - Math.ceil(cols / 2) * cw; oy = H / 2 - ch / 2 - Math.ceil(rows / 2) * ch;
          if (narrow) {   // phones: two whole columns, first row just under the heading plate
            ox -= cw / 2;
            oy += head.offsetTop + head.offsetHeight + 10 - (H / 2 - ch / 2);
          }
          for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
            const cx = i - Math.ceil(cols / 2), cy = j - Math.ceil(rows / 2), x = ox + i * cw, y = oy + j * ch;
            if (x + cw < 0 || x > W || y + ch < 0 || y > H) continue;
            const p = PLACES[tileIndex(cx, cy)];
            const inside = x >= 0 && x + cw <= W && y >= 0 && y + ch <= H;
            const el = h("div", { class: "lg-cell", style: { left: x + "px", top: y + "px", width: cw + "px", height: ch + "px" } },
              LAB.media.img(p.photo, { alt: "", sizes: Math.round(cw) + "px" }),
              inside ? h("b", { style: { top: "5%" } }, p.name) : null,
              inside ? h("b", { style: { bottom: "4%" } }, p.neighborhood) : null);
            cells.set(cx + "," + cy, { el, x, y });
            box.append(el);
          }
          paint();
        }
        function paint() {
          cells.forEach((c, k) => {
            const on = k === S.focus.x + "," + S.focus.y;
            c.el.classList.toggle("is-focus", on);
            c.el.classList.toggle("is-ring", on && S.ringT > 0);
          });
          placeTag();
        }
        return {
          layout, paint,
          rect(cx, cy) { const c = cells.get(cx + "," + cy); return c ? { x: c.x + PH.x0 * cw, y: c.y + PH.y1 * ch } : null; },
          ok(cx, cy) {   // a focusable cell: photo fully on screen and clear of the heading plate and the controls
            const c = cells.get(cx + "," + cy);
            if (!c) return false;
            const r = { l: c.x + PH.x0 * cw, t: c.y + PH.y0 * ch, r: c.x + PH.x1 * cw, b: c.y + PH.y1 * ch };
            return r.l >= 0 && r.t >= 0 && r.r <= W && r.b <= H && !chrome().some((k) => hits(r, k));
          },
        };
      }
      function usePoster() {
        poster = buildPoster();
        poster.layout();
        // keep focus on a visible cell in the static grid
        move = (dx, dy, via) => {
          let x = S.focus.x, y = S.focus.y;
          for (let i = 0; i < 3; i++) { x += dx; y += dy; if (poster.ok(x, y)) return setFocus(x, y, via); }
          setFocus(S.focus.x, S.focus.y, via);   // nothing visible that way: stay, and say where we are
        };
      }

      fillTag(PLACES[tileIndex(0, 0)]);
      screen.classList.toggle("is-narrow", narrow);

      /* ---------- WebGL ---------- */
      let renderer = null, mat = null, geo = null, tex = null;
      const ro = new ResizeObserver(() => {
        W = screen.clientWidth || 1; H = screen.clientHeight || 1;
        narrow = W < 720;
        screen.classList.toggle("is-narrow", narrow);
        if (renderer) { renderer.setSize(W, H, false); mat.uniforms.uView.value.set(W, H); mat.uniforms.uK.value = narrow ? -0.032 : -0.112; }
        if (poster) poster.layout();
        needs = true;
        if (renderer && ctx.paused) { render(); placeTag(); } else kick();
      });
      ro.observe(screen);

      if (reduced) {
        usePoster();
        return { destroy() { ro.disconnect(); io.disconnect(); offPause(); } };
      }

      try {
        const THREE = await LAB.three;
        if (ctx.signal.aborted) return { destroy() {} };
        const imgs = await Promise.all(PLACES.map((p) => LAB.media.texture(p.photo, 480)));
        if (ctx.signal.aborted) return { destroy() {} };
        const css = getComputedStyle(root);
        const tok = (n) => css.getPropertyValue(n).trim();
        const mono = tok("--font-mono") || "monospace";
        if (document.fonts) await Promise.race([document.fonts.load("500 16px " + mono), new Promise((r) => setTimeout(r, 1200))]).catch(() => {});
        if (ctx.signal.aborted) return { destroy() {} };

        // atlas: 20 cells, each a photo inset + mono labels on a transparent ground
        const CW = 320, CH = Math.round(CW / ASPECT);
        const atlas = document.createElement("canvas");
        atlas.width = CW * COLS; atlas.height = CH * ROWS;
        const g2 = atlas.getContext("2d");
        PLACES.forEach((p, i) => {
          const ox = (i % COLS) * CW, oy = Math.floor(i / COLS) * CH, img = imgs[i];
          const x = ox + PH.x0 * CW, y = oy + PH.y0 * CH, w = (PH.x1 - PH.x0) * CW, hh = (PH.y1 - PH.y0) * CH;
          const sc = Math.max(w / img.naturalWidth, hh / img.naturalHeight), sw = w / sc, sh = hh / sc;
          g2.save();
          g2.beginPath(); g2.roundRect(x, y, w, hh, 4); g2.clip();
          g2.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, x, y, w, hh);
          g2.restore();
          g2.font = "500 15px " + mono;
          if ("letterSpacing" in g2) g2.letterSpacing = "1px";
          g2.textBaseline = "alphabetic";
          const fitT = (t) => { while (g2.measureText(t).width > w && t.length > 4) t = t.slice(0, -2) + "…"; return t; };
          g2.fillStyle = tok("--ink"); g2.textAlign = "left";
          g2.fillText(fitT(p.name.toUpperCase()), x, oy + 0.105 * CH);
          g2.fillStyle = tok("--muted");
          g2.fillText(fitT(p.neighborhood.toUpperCase()), x, oy + 0.925 * CH);
        });

        renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "high-performance" });
        const phone = narrow || matchMedia("(pointer: coarse)").matches;
        renderer.setPixelRatio(preview ? Math.max(0.35, Math.min(1, ctx.scale || 1)) : Math.min(window.devicePixelRatio || 1, phone ? 1 : 1.5));
        renderer.setSize(W, H, false);
        tex = new THREE.CanvasTexture(atlas);
        tex.generateMipmaps = false;
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.anisotropy = 1;
        const v3 = (n) => new THREE.Vector3().fromArray(hex(tok(n)));
        mat = new THREE.ShaderMaterial({
          vertexShader: VERT, fragmentShader: FRAG, depthTest: false, depthWrite: false,
          uniforms: {
            uAtlas: { value: tex }, uView: { value: new THREE.Vector2(W, H) }, uCell: { value: new THREE.Vector2() },
            uOffset: { value: new THREE.Vector2() }, uFocus: { value: new THREE.Vector2() },
            uZoom: { value: 1 }, uK: { value: narrow ? -0.032 : -0.112 }, uDim: { value: fine || preview ? 0.62 : 0.78 },
            uIntro: { value: 0 }, uRing: { value: 0 },
            uActive: { value: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] },
            uBg: { value: v3("--bg") }, uSurf: { value: v3("--surface-2") }, uLine: { value: v3("--line") }, uLime: { value: v3("--lime") },
          },
        });
        geo = new THREE.PlaneGeometry(2, 2);
        const scene = new THREE.Scene();
        scene.add(new THREE.Mesh(geo, mat));
        const cam = new THREE.Camera();
        const U = mat.uniforms;
        render = () => {
          U.uCell.value.set(cellW(), cellH());
          U.uOffset.value.set(S.pan.x + S.drift.x + 0.5, S.pan.y + S.drift.y + 0.5);
          U.uFocus.value.set(S.focus.x, S.focus.y);
          U.uZoom.value = S.zoom; U.uIntro.value = S.intro; U.uRing.value = S.ring;
          S.slots.forEach((s, i) => U.uActive.value[i].set(s.x, s.y, s.v));
          renderer.render(scene, cam);
        };
      } catch (err) {
        console.warn("[06] WebGL unavailable, showing the poster:", err && err.message);
        if (renderer) { renderer.dispose(); renderer.forceContextLoss(); renderer = null; }
        usePoster();
        return { destroy() { ro.disconnect(); io.disconnect(); offPause(); } };
      }


      glReady = true;
      if (visible || preview) runIntro(); else render();

      let tour = null;
      return {
        play() {
          // preview: a scripted pointer tours the tiles, then a drag pans with the zoom-out
          const vp = { x: W * 0.5, y: H * 0.5 };
          const at = (fx, fy) => ({ x: W * fx, y: H * fy });
          tour = gsap.timeline({ repeat: -1, delay: 0.5, onUpdate: () => hoverAt(vp.x, vp.y) })
            .to(vp, { ...at(0.66, 0.42), duration: 0.9, ease: "sine.inOut" })
            .to(vp, { ...at(0.36, 0.62), duration: 1.0, ease: "sine.inOut" }, "+=0.35")
            .to(S, { zoom: 0.86, duration: 0.5, ease: "power3.out" }, "+=0.3")
            .to(S.panT, { x: "+=1.3", y: "+=0.6", duration: 1.1, ease: "power2.inOut" }, "<")
            .to(S, { zoom: 1, duration: 0.9, ease: "power3.inOut" }, ">-0.1")
            .to(vp, { ...at(0.52, 0.48), duration: 0.9, ease: "sine.inOut" }, "+=0.2")
            .to(S.panT, { x: "-=1.3", y: "-=0.6", duration: 1.1, ease: "power2.inOut" }, "+=0.4");
        },
        replay() { runIntro(); },
        destroy() {
          if (tour) tour.kill();
          if (intro) intro.kill();
          cancelAnimationFrame(raf);
          ro.disconnect(); io.disconnect(); offPause();
          if (tex) tex.dispose();
          if (mat) mat.dispose();
          if (geo) geo.dispose();
          if (renderer) { renderer.dispose(); renderer.forceContextLoss(); }
        },
      };
    },
  });
})();
