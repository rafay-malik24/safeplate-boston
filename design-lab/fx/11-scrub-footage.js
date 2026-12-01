/* 11 Scrub footage · after Terminal Industries (REF-H07). One sticky screen holds a canvas of kitchen
   footage (a knife dicing onion) that plays only as you scroll: the clip is decoded once into 20
   frames (seek, then drawn once with the colour grade baked in, cropped to the screen at display
   size) and drawn at scroll time, with a short cross-blend at each frame change and a slow push-in.
   Over it three short sentences type in character by character (each character's opacity on a
   100 ms ease transition, a lime block caret ahead of them) and type out again from the start, one
   after another, across ~2 screens of pin. Then the frames go dark and a rounded panel on the accent
   ground (--lime-ground: deep olive with a lime rim and lime type in D1 dark) slides up
   over the canvas, which rises at 0.83 then 0.5 px per px, carrying one kitchen's three visits on a
   dated axis (the place and its latest result from LAB.mock.places). The frames move only with the
   reader's own scroll. Reduced motion: the poster with all three sentences, then the panel. */
(function () {
  "use strict";
  const h = LAB.h;

  const CLIP = "knife-dicing-onion"; // the clip that changes most frame to frame (mean |Δ| 26.7 vs 7.9 steam, 3.7 oil)
  const GRADE = "brightness(0.74) saturate(0.82) contrast(1.06)";
  const PIN = 0.68;               // canvas pinned for ~2.05 screens of 3 (reference: 0 → ~1,850 px at 900)
  const RELEASE = [0.83, 0.5];    // canvas rise per px of panel travel (reference parallax)
  const RELEASE_SPLIT = 0.35;     // share of the panel's travel at the faster rate
  const SAY = [                   // three sentences: type in, hold, type out from the start
    { text: "Every kitchen has a story.", in: [-0.08, 0.1], out: [0.17, 0.21] }, // already typing as the pin starts
    { text: "Each visit, each violation, each fix.", in: [0.225, 0.37], out: [0.41, 0.45] },
    { text: "In order, with its date.", in: [0.465, 0.6], out: [0.64, 0.685] },
  ];
  const DIM = [0.6, 0.7, 0.62];   // frames go dark before the release: from, to, max opacity
  // one place from the lab's shared mock list: its latest result and date are the third visit
  // (the second most recently inspected pass with a neutral name: its history includes a conditional,
  // which never goes to a cuisine-coded name; 10 shows the first)
  const CUISINE = /Noodle|Dumpling|Pho|Curry|Taqueria|Sushi|Cannoli|Bagel|Slice|Oyster|Chowder|Tea Room/;
  const PLACE = LAB.mock.places().filter((q) => q.result === "pass" && !CUISINE.test(q.name)).sort((a, b) => (a.inspected < b.inspected ? 1 : -1))[1];
  const DAY = 864e5;
  const iso = (t) => new Date(t).toISOString().slice(0, 10);
  const last = Date.parse(PLACE.inspected + "T00:00:00Z");
  const VISITS = [
    { kind: "Routine inspection", status: "conditional", date: iso(last - 216 * DAY), note: "Hand sink blocked by stacked boxes.", side: "up" },
    { kind: "Re-inspection · 14 days later", status: "pass", date: iso(last - 202 * DAY), note: "Sink cleared, checked and logged.", side: "down" },
    { kind: "Routine inspection · 202 days later", status: PLACE.result, date: PLACE.inspected, note: "No violations recorded.", side: "up" },
  ];
  const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const first = new Date(Date.parse(VISITS[0].date + "T00:00:00Z")), lastD = new Date(last);
  const RANGE = [iso(Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), 1)), iso(Date.UTC(lastD.getUTCFullYear(), lastD.getUTCMonth() + 1, 0))];
  const MONTHS = [];
  for (let m = new Date(RANGE[0] + "T00:00:00Z"); iso(m) <= RANGE[1]; m = new Date(Date.UTC(m.getUTCFullYear(), m.getUTCMonth() + 1, 1))) MONTHS.push({ name: MONTH_NAMES[m.getUTCMonth()], date: iso(m) });

  const CSS = `
.fx11{position:relative;height:100%;container-type:inline-size;color:var(--ink)}
.fx11-screen{position:sticky;top:0;height:var(--stage-h);overflow:hidden;background:var(--bg)}
.fx11-stage{position:absolute;inset:0;will-change:transform}
.fx11-canvas{position:absolute;inset:0;width:100%;height:100%}
.fx11-scrim{position:absolute;inset:0;background:linear-gradient(180deg,color-mix(in srgb,var(--bg) 74%,transparent) 0%,color-mix(in srgb,var(--bg) 30%,transparent) 26%,color-mix(in srgb,var(--bg) 46%,transparent) 54%,color-mix(in srgb,var(--bg) 86%,transparent) 100%)}
.fx11-dim{position:absolute;inset:0;background:var(--bg);opacity:0}
.fx11-hud{position:absolute;z-index:2;top:clamp(14px,2.4cqw,34px);left:var(--gutter);right:var(--gutter);display:flex;justify-content:space-between;align-items:flex-start;gap:12px 24px}
.fx11-story{display:grid;gap:10px;min-width:0;padding-top:4px}
.fx11-story .lab-label{color:var(--ink)}
.fx11-bars{display:flex;gap:6px;width:clamp(150px,18cqw,260px)}
.fx11-bars i{position:relative;flex:1;height:2px;background:color-mix(in srgb,var(--ink) 26%,transparent);overflow:hidden}
.fx11-bars b{position:absolute;inset:0;background:var(--lime);transform-origin:0 50%;transform:scaleX(0)}
.fx11-say{position:absolute;z-index:1;left:var(--gutter);right:var(--gutter);top:57%;translate:0 -50%;display:grid;justify-items:center;pointer-events:none}
.fx11-s{grid-area:1/1;position:relative;margin:0;max-width:14ch;text-align:center;font-size:clamp(38px,5.2cqw,92px);color:var(--ink);font-kerning:none}
.fx11-ch{opacity:0;transition:opacity .1s ease}
.fx11-ch.is-on{opacity:1}
.fx11-caret{position:absolute;left:0;top:0;width:.5em;height:.8em;background:var(--lime);visibility:hidden;will-change:transform}
.fx11-panel{position:absolute;z-index:3;left:0;right:0;top:0;display:grid;grid-template-rows:auto auto minmax(0,1fr);padding:clamp(24px,3.2cqw,48px) var(--gutter) clamp(20px,2.6cqw,40px);border-radius:calc(var(--radius) * 1.9) calc(var(--radius) * 1.9) 0 0;background:var(--lime-ground);color:var(--on-lime-ground);box-shadow:inset 0 2px 0 var(--on-lime-ground);will-change:transform}
.fx11-panel .lab-label{color:var(--on-lime-ground)}
.fx11-ptop{display:flex;justify-content:space-between;align-items:baseline;gap:6px 24px;flex-wrap:wrap}
.fx11-ph{margin:clamp(18px,2.6cqw,40px) 0 0;font-size:clamp(40px,5.4cqw,100px);max-width:13ch}
.fx11-axis{position:relative;min-height:0;list-style:none;margin:0;padding:0}
.fx11-line{position:absolute;left:0;right:0;top:56%;height:1.5px;background:var(--on-lime-ground);transform-origin:0 50%}
.fx11-tick{position:absolute;top:calc(56% + 12px);translate:-50% 0}
.fx11-tick::before{content:"";position:absolute;left:50%;top:-12px;width:1px;height:7px;background:var(--on-lime-ground)}
.fx11-tick.is-first{translate:0 0}
.fx11-tick.is-first::before{content:none}
.fx11-v{position:absolute;top:56%;width:0;height:0}
.fx11-dot{position:absolute;left:-7px;top:-6px;width:14px;height:14px;border-radius:50%;background:var(--on-lime-ground);box-shadow:0 0 0 5px var(--lime-ground)}
.fx11-stem{position:absolute;left:0;width:1px;background:var(--on-lime-ground)}
.fx11-card{position:absolute;left:-1px;display:grid;gap:10px;justify-items:start;width:max-content;max-width:min(360px,34cqw);padding-left:16px;border-left:1px solid var(--on-lime-ground)}
.fx11-card p{margin:0}
.fx11-card .lab-label{white-space:nowrap}
.fx11-note{font-size:clamp(15px,1.25cqw,18px);line-height:1.35;max-width:24ch}
.fx11-v.is-up .fx11-stem{bottom:6px;height:44px}
.fx11-v.is-up .fx11-card{bottom:50px}
.fx11-v.is-down .fx11-stem{top:8px;height:64px}
.fx11-v.is-down .fx11-card{top:72px}
.fx11-v.is-end .fx11-card{left:auto;right:-1px;padding:0 16px 0 0;border-left:0;border-right:1px solid var(--on-lime-ground);justify-items:end;text-align:right}
.fx11-static{display:grid;grid-template-rows:var(--stage-h) minmax(0,1fr);height:100%}
.fx11-poster{position:relative;overflow:hidden}
.fx11-poster>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;max-width:none;filter:brightness(.74) saturate(.82) contrast(1.06)}
.fx11-static .fx11-say{display:grid;gap:.42em;top:50%}
.fx11-static .fx11-s{grid-area:auto;font-size:clamp(30px,4.4cqw,76px);max-width:none;white-space:nowrap}
.fx11-static .fx11-panel{position:relative;margin-top:calc(var(--stage-h) * -.06)}
@container (max-width: 699px){
  .fx11-hud{flex-wrap:nowrap}
  .fx11-bars{width:clamp(120px,40cqw,180px)}
  .fx11-s{font-size:11cqw}
  .fx11-ph{font-size:10.6cqw}
  .fx11-ptop .lab-label:last-child{display:none}
  .fx11-axis{display:grid;align-content:start;gap:26px;margin-top:28px;padding-left:30px}
  .fx11-line{left:6px;right:auto;top:6px;bottom:24px;width:1.5px;height:auto;transform-origin:50% 0}
  .fx11-tick{display:none}
  .fx11-v,.fx11-v.is-up,.fx11-v.is-down,.fx11-v.is-end{position:relative;top:auto;left:auto !important;width:auto;height:auto}
  .fx11-dot{left:-31px;top:2px}
  .fx11-stem{display:none}
  .fx11-card .lab-label{white-space:normal}
  .fx11-card,.fx11-v.is-up .fx11-card,.fx11-v.is-down .fx11-card,.fx11-v.is-end .fx11-card{position:relative;left:auto;right:auto;top:auto;bottom:auto;width:auto;padding:0;border:0;max-width:none;justify-items:start;text-align:left;gap:8px}
  .fx11-note{font-size:15px}
  .fx11-static .fx11-s{font-size:8.6cqw;white-space:normal;max-width:16ch}
}`;

  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const day = (iso) => { const [y, m, d] = iso.split("-").map(Number); return Date.UTC(y, m - 1, d) / 864e5; };
  const T0 = day(RANGE[0]), T1 = day(RANGE[1]);
  const at = (iso) => (day(iso) - T0) / (T1 - T0);

  function panel() {
    const line = h("div", { class: "fx11-line", "aria-hidden": "true" });
    const ticks = MONTHS.map((m, i) => h("span", { class: "fx11-tick lab-label" + (i ? "" : " is-first"), "aria-hidden": "true", style: { left: (at(m.date) * 100).toFixed(2) + "%" } }, m.name));
    const visits = VISITS.map((v, i) => {
      const x = at(v.date);
      return h("li", { class: "fx11-v is-" + v.side + (x > 0.7 ? " is-end" : ""), style: { left: (x * 100).toFixed(2) + "%" } },
        h("span", { class: "fx11-dot", "aria-hidden": "true" }),
        h("span", { class: "fx11-stem", "aria-hidden": "true" }),
        h("div", { class: "fx11-card" },
          h("p", { class: "lab-label" }, v.kind),
          LAB.status(v.status, v.date),
          h("p", { class: "fx11-note" }, v.note)));
    });
    const el = h("section", { class: "fx11-panel", "aria-label": "Inspection story: " + PLACE.name },
      h("div", { class: "fx11-ptop" },
        h("p", { class: "lab-label" }, "Inspection story · " + PLACE.name + " · " + PLACE.neighborhood),
        h("p", { class: "lab-label" }, VISITS.length + " visits · " + MONTHS[0].name + "–" + MONTHS[MONTHS.length - 1].name + " " + PLACE.inspected.slice(0, 4))),
      h("h4", { class: "fx11-ph lab-display" }, "Three visits,", h("br"), "in order."),
      h("ol", { class: "fx11-axis" }, line, ticks, visits));
    return { el, line };
  }
  function sentences() {
    return SAY.map((s) => h("p", { class: "fx11-s lab-display" }, s.text));
  }

  /* Reduced motion: the clip's poster with the three sentences, then the panel; nothing moves. */
  function mountStatic(root) {
    const pn = panel();
    root.append(h("div", { class: "fx11" }, h("style", null, CSS),
      h("div", { class: "fx11-static" },
        h("div", { class: "fx11-poster" }, LAB.media.img(CLIP, { alt: "", sizes: "100vw", eager: true }), h("div", { class: "fx11-scrim", "aria-hidden": "true" }),
          h("div", { class: "fx11-hud" }, h("div", { class: "fx11-story" }, h("p", { class: "lab-label" }, "Inspection story · still frame"))),
          h("div", { class: "fx11-say" }, sentences())),
        pn.el)));
    return { progress() {}, destroy() {} };
  }

  LAB.register({
    id: "11",
    slug: "scrub-footage",
    name: "Scrub footage",
    category: "scroll",
    idea: 3,
    inspiredBy: {
      site: "Terminal Industries", designer: "REJOUICE + PROPAGANDE", award: "Awwwards SOTD + Developer Award", year: 2025, url: "https://www.terminal-industries.com/",
      effect: "pinned canvas footage scrubbed by scroll, three sentences revealed character by character, then a rounded panel slides up over the released canvas",
      measured: "canvas pinned ~2.05 screens, frame index linear to scroll (20 decoded frames here); per-character opacity transition 100 ms ease, revealed across the pin and hidden again on the way out; release: canvas rises 0.83 then 0.50 px per px while a panel with ~40 px top corners slides over it",
    },
    scroll: true,
    frame: "page",
    height: 4,
    reducedHeight: 2,
    previewDuration: 5,
    mount(root, ctx) {
      if (ctx.reducedMotion) return mountStatic(root);
      const preview = ctx.mode === "preview";

      const canvas = h("canvas", { class: "fx11-canvas", "aria-hidden": "true" });
      const dim = h("div", { class: "fx11-dim", "aria-hidden": "true" });
      const bars = SAY.map(() => h("b"));
      const count = h("span", null, "01");
      const says = sentences();
      const carets = says.map((p) => { const c = h("span", { class: "fx11-caret", "aria-hidden": "true" }); return c; });
      const hud = h("div", { class: "fx11-hud" },
        h("div", { class: "fx11-story" },
          h("p", { class: "lab-label" }, "Inspection story · ", count, "/03"),
          h("div", { class: "fx11-bars", "aria-hidden": "true" }, bars.map((b) => h("i", null, b)))));
      const stage = h("div", { class: "fx11-stage" }, canvas, h("div", { class: "fx11-scrim", "aria-hidden": "true" }), dim, hud, h("div", { class: "fx11-say" }, says));
      const pn = panel();
      const screen = h("div", { class: "fx11-screen" }, stage, pn.el);
      const wrap = h("div", { class: "fx11" }, h("style", null, CSS), screen);
      root.append(wrap);

      // real text on each sentence (aria-label), split characters hidden from screen readers
      const splits = says.map((p, i) => {
        const sp = SplitText.create(p, { type: "words,chars", charsClass: "fx11-ch", aria: "auto" });
        p.append(carets[i]);
        return { p, chars: sp.chars, boxes: [], inN: -1, outN: -1, caret: carets[i], setCx: gsap.quickSetter(carets[i], "x", "px"), setCy: gsap.quickSetter(carets[i], "y", "px") };
      });

      /* ---------- footage: poster first, then a decoded frame sequence ---------- */
      const g2 = canvas.getContext("2d", { alpha: false });
      const meta = LAB.media[CLIP];
      const poster = new Image();
      poster.decoding = "async";
      poster.src = meta.poster;
      poster.onload = () => { if (!ctx.signal.aborted) draw(); };
      const N = preview ? 12 : 20; // ~20 frames, each held then cross-blended into the next
      let frames = new Array(N).fill(null), crop = null, gen = 0, video = null;
      let W = 1, H = 1, cw = 1, ch = 1, shownQ = 0;

      function cropFor(vw, vh) {
        const a = W / H;
        if (vw / vh > a) { const sw = vh * a; return { sx: Math.max(0, Math.min(vw - sw, vw * 0.45 - sw / 2)), sy: 0, sw, sh: vh, a }; }
        const sh = vw / a; return { sx: 0, sy: (vh - sh) / 2, sw: vw, sh, a };
      }
      function cam(q) { // slow push-in that rises a little, like the reference's crane
        const e = gsap.parseEase("sine.inOut")(q);
        return { z: 1 + 0.16 * e, fy: 0.6 - 0.16 * e };
      }
      function blit(src, sx, sy, sw, sh, c, alpha) {
        g2.globalAlpha = alpha;
        const dw = cw * c.z, dh = ch * c.z;
        g2.drawImage(src, sx, sy, sw, sh, 0.5 * cw * (1 - c.z), c.fy * ch * (1 - c.z), dw, dh);
      }
      function draw() {
        const q = shownQ, c = cam(q);
        const f = q * (N - 1);
        let lo = -1, hi = -1;
        for (let i = Math.floor(f); i >= 0; i--) if (frames[i]) { lo = i; break; }
        for (let i = Math.ceil(f); i < N; i++) if (frames[i]) { hi = i; break; }
        g2.globalAlpha = 1;
        if (lo < 0 && hi < 0) {
          if (!poster.complete || !poster.naturalWidth) { g2.fillStyle = "#000"; g2.fillRect(0, 0, cw, ch); return; }
          const pc = cropFor(poster.naturalWidth, poster.naturalHeight);
          g2.filter = GRADE; // decoded frames carry the grade already
          blit(poster, pc.sx, pc.sy, pc.sw, pc.sh, c, 1);
          g2.filter = "none";
          return;
        }
        const a = frames[lo >= 0 ? lo : hi], b = hi >= 0 ? frames[hi] : null;
        blit(a, 0, 0, a.width, a.height, c, 1);
        // hold each frame, then blend into the next over the last 45 % of its slot (no long ghosting)
        if (b && lo >= 0 && hi !== lo) { const t = clamp01(((f - lo) / (hi - lo) - 0.55) / 0.45); if (t > 0) blit(b, 0, 0, b.width, b.height, c, t * t * (3 - 2 * t)); }
        g2.globalAlpha = 1;
      }

      async function decode() {
        const my = ++gen;
        frames.forEach((bm) => bm && bm.close && bm.close());
        frames = new Array(N).fill(null);
        if (!video) {
          video = LAB.media.video(CLIP);
          video.preload = "auto";
          video.loop = false;
        }
        const v = video;
        if (v.readyState < 2) {
          const ok = await new Promise((res) => {
            const done = (r) => { v.removeEventListener("loadeddata", onOk); v.removeEventListener("error", onErr); res(r); };
            const onOk = () => done(true), onErr = () => done(false);
            v.addEventListener("loadeddata", onOk); v.addEventListener("error", onErr);
            setTimeout(() => done(v.readyState >= 2), 8000);
          });
          if (!ok || ctx.signal.aborted || my !== gen) return; // the poster stays
        }
        crop = cropFor(v.videoWidth, v.videoHeight);
        // display-size frames: ~720 px wide on desktop (under the scrim), the screen's own width on phones
        const bw = Math.round(Math.min(crop.sw, preview ? 480 : W < 700 ? W : 720));
        const bh = Math.round((bw * crop.sh) / crop.sw);
        let bake = null;
        try { bake = new OffscreenCanvas(bw, bh).getContext("2d"); bake.filter = GRADE; } catch (e) { bake = null; }
        if (!bake) canvas.style.filter = GRADE; // older engines: grade the canvas instead
        const coarse = [0, Math.round(N / 4), Math.round(N / 2), Math.round((3 * N) / 4), N - 1];
        const order = coarse.concat([...Array(N).keys()].filter((i) => coarse.indexOf(i) === -1));
        for (const i of order) {
          v.currentTime = Math.min(v.duration - 0.05, ((i + 0.5) / N) * v.duration);
          await new Promise((res) => { const t = setTimeout(res, 1500); v.addEventListener("seeked", () => { clearTimeout(t); res(); }, { once: true }); });
          if (ctx.signal.aborted || my !== gen) return;
          let bm = null;
          try {
            if (bake) { bake.drawImage(v, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, bw, bh); bm = bake.canvas.transferToImageBitmap(); }
            else bm = await createImageBitmap(v, crop.sx, crop.sy, crop.sw, crop.sh, { resizeWidth: bw, resizeHeight: bh, resizeQuality: "medium" });
          } catch (e) { bm = null; }
          if (ctx.signal.aborted || my !== gen) { if (bm) bm.close(); return; }
          frames[i] = bm;
          const f = shownQ * (N - 1);
          if (Math.abs(i - f) < N) draw();
        }
      }


      /* ---------- measuring ---------- */
      const setStageY = gsap.quickSetter(stage, "y", "px"), setPanelY = gsap.quickSetter(pn.el, "y", "px");
      const setDim = gsap.quickSetter(dim, "opacity"), setLine = gsap.quickSetter(pn.line, W < 700 ? "scaleY" : "scaleX");
      let topGap = 0, setAxis = setLine;
      function measure() {
        const nw = screen.clientWidth || 1, nh = screen.clientHeight || 1;
        const aspectChanged = crop && Math.abs(nw / nh - crop.a) / crop.a > 0.12;
        W = nw; H = nh;
        const dpr = preview ? 0.75 : 1;
        cw = Math.max(1, Math.round(W * dpr)); ch = Math.max(1, Math.round(H * dpr));
        if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
        g2.imageSmoothingEnabled = true;
        g2.imageSmoothingQuality = "high";
        topGap = Math.round(H * (W < 700 ? 0.1 : 0.11));
        pn.el.style.height = H - topGap + "px";
        gsap.set(pn.line, { scaleX: 1, scaleY: 1 });
        setAxis = gsap.quickSetter(pn.line, W < 700 ? "scaleY" : "scaleX");
        const k = ctx.scale || 1;
        for (const s of splits) {
          const r0 = s.p.getBoundingClientRect();
          s.fs = parseFloat(getComputedStyle(s.p).fontSize) || 16;
          s.boxes = s.chars.map((c) => { const r = c.getBoundingClientRect(); return { x: (r.left - r0.left) / k, y: (r.top - r0.top) / k, w: r.width / k, h: r.height / k }; });
          s.inN = s.outN = -1;
        }
        if (aspectChanged) decode();
      }

      /* ---------- one render per scroll update ---------- */
      const state = { p: 0 };
      function render() {
        const p = state.p;
        // footage
        const q = clamp01(p / PIN);
        if (q !== shownQ || !render.drawn) { shownQ = q; draw(); render.drawn = true; }
        setDim(DIM[2] * clamp01((p - DIM[0]) / (DIM[1] - DIM[0])));
        // sentences: characters on between the in and out counts; caret at the next character
        let current = 0;
        splits.forEach((s, i) => {
          const cfg = SAY[i], n = s.chars.length;
          const inN = Math.round(n * clamp01((p - cfg.in[0]) / (cfg.in[1] - cfg.in[0])));
          const outN = cfg.out ? Math.round(n * clamp01((p - cfg.out[0]) / (cfg.out[1] - cfg.out[0]))) : 0;
          if (p >= cfg.in[0]) current = i;
          if (inN !== s.inN || outN !== s.outN) {
            for (let j = 0; j < n; j++) s.chars[j].classList.toggle("is-on", j < inN && j >= outN);
            s.inN = inN; s.outN = outN;
          }
          const typing = p >= cfg.in[0] - 0.001 && outN === 0 && (!cfg.out || p < cfg.out[0]) && (i === 0 || p >= SAY[i - 1].out[1]);
          s.caret.style.visibility = typing && s.boxes.length ? "visible" : "hidden";
          if (typing && s.boxes.length) {
            const bx = inN < n ? s.boxes[inN] : null, last = s.boxes[n - 1];
            const x = bx ? bx.x : last.x + last.w + s.fs * 0.08;
            const y = (bx || last).y + (bx || last).h * 0.12;
            s.setCx(x); s.setCy(y);
          }
        });
        bars.forEach((b, i) => {
          const end = i < SAY.length - 1 ? SAY[i + 1].in[0] : PIN;
          b.style.transform = "scaleX(" + clamp01((p - SAY[i].in[0]) / (end - SAY[i].in[0])).toFixed(4) + ")";
        });
        count.textContent = "0" + (current + 1);
        // release: the panel slides up over the canvas; the canvas rises at 0.83, then 0.5 px per px
        const r = clamp01((p - PIN) / (1 - PIN));
        const travel = H - topGap, d = travel * r, d1 = travel * RELEASE_SPLIT;
        setPanelY(H - d);
        setStageY(-(RELEASE[0] * Math.min(d, d1) + RELEASE[1] * Math.max(0, d - d1)));
        setAxis(0.04 + 0.96 * clamp01((r - 0.45) / 0.5));
      }

      const tl = gsap.timeline({ paused: true, onUpdate: render }).to(state, { p: 1, duration: 1, ease: "none" });
      measure();
      render();
      ctx.scrub(tl);
      decode();

      const ro = new ResizeObserver(() => { measure(); render.drawn = false; render(); });
      ro.observe(screen);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!ctx.signal.aborted) { measure(); render(); } });

      return {
        progress: (p) => tl.progress(p),
        destroy() {
          gen++;
          ro.disconnect();
          frames.forEach((bm) => bm && bm.close && bm.close());
          frames = [];
          if (video) { video.pause(); video.removeAttribute("src"); video.load(); video = null; }
        },
      };
    },
  });
})();
