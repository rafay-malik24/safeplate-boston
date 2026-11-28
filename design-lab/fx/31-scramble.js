/* 31 Scramble · after Aino (REF-G2, Aino agency; Awwwards SOTD + Developer Award 2026). Idea 7: the
   City's records, read plainly. A full-stage ASCII field (canvas 2D, one row string per tone, rewritten
   every frame) draws a stack of pinched lenses through a 25-glyph ramp of record characters (dots,
   slashes, digits, capitals), breathing on a ~7.6 s cycle; a "CLICK" hint rides the shapes' edge.
   Click the field: it scatters into noise (0.7 s) and reforms into a word (clean by ~2.0 s); click again
   and it dissolves back. The record's field names are mono buttons that scramble on hover/focus exactly
   as measured (a new glyph every 26 ms, 690 ms total whatever the length, only the 3 centred glyphs, then
   they lock left → right at 617 / 643 / 690 ms); pressing one reads that field into the ASCII field.
   The field is aria-hidden; the record, headline and a live line carry the text. Phones: the cell size
   stays at the measured 12.58 px and the grid is capped at 2,600 cells, drawn at 30 Hz. Reduced motion:
   the field is frozen (as the reference does) and words swap without the scatter. Written from scratch;
   no code, glyph order, copy or artwork from Aino. */
(function () {
  "use strict";
  const h = LAB.h;

  /* measured (REF-G2) */
  const TICK = 26;                      // ms between glyph sets (median 26.1 / 25.8 ms)
  const TOTAL = 690;                    // ms per scramble, fixed whatever the word length
  const WINDOW = 3;                     // only the centred 3 glyphs scramble
  const LOCKS = [617, 643, 690];        // window glyphs lock left → right
  const CELL = { size: 12.58, track: 0.54, line: 16.18 };   // 8.09 × 16.18 px cells at 1440
  const SCATTER = 0.7, FORM = 1.3;      // s: noise peaks at 0.6–0.8 s; the word is clean by ~2.0 s
  const NOISE = 0.42;                   // share of noisy cells that show a glyph (peak 41 % changed)
  const CYCLE = 7.6;                    // s: slow breathing of the field (troughs 7.3 s and 15.1 s)
  const PHONE_CELLS = 2600, DESK_CELLS = 11000;
  const NARROW = 700;

  const RAMP = Array.from("·.:-/=+17?<I4253E69A80NB#");   // sparse → dense, read as record characters
  const NR = RAMP.length;
  const CODES = RAMP.map((g) => g.charCodeAt(0));
  const ALPHA = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#/";
  const IDEA = LAB.copy.ideas[7];

  let uid = 0;

  const CSS = `
.fx31{position:relative;height:var(--stage-h);min-height:540px;overflow:hidden;background:var(--bg);color:var(--ink);container-type:size;-webkit-user-select:none;user-select:none}
.fx31-canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.fx31-hit{position:absolute;inset:0;z-index:1;width:100%;height:100%;margin:0;padding:0;border:0;border-radius:0;background:transparent;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}
.fx31-hit:focus-visible{outline:3px solid var(--focus);outline-offset:-10px}
.fx31-top{position:absolute;z-index:2;top:clamp(16px,2.4cqw,34px);left:var(--gutter);right:var(--gutter);display:flex;justify-content:space-between;align-items:baseline;gap:6px 24px;pointer-events:none}
.fx31-top .lab-label:first-child{color:var(--ink)}
.fx31-bottom{position:absolute;z-index:2;left:var(--gutter);right:var(--gutter);bottom:clamp(20px,3.2cqw,46px);display:flex;justify-content:space-between;align-items:flex-end;gap:20px 40px;pointer-events:none}
.fx31-copy{display:grid;gap:14px;max-width:min(52%,640px)}
.fx31-head{margin:0;font-size:clamp(2.3rem,4.7cqw,4.9rem);max-width:11ch;text-wrap:balance}
.fx31-line{margin:0;max-width:34ch;font-size:clamp(15px,1.15cqw,17px);line-height:1.45;text-wrap:pretty}
.fx31-rec{margin:0;display:grid;grid-template-columns:auto minmax(0,auto);align-items:center;column-gap:clamp(14px,1.6cqw,26px);pointer-events:auto}
.fx31-row{display:contents}
.fx31-rec dt,.fx31-rec dd{margin:0}
.fx31-rec dd{font-size:clamp(15px,1.1cqw,16px);line-height:1.3;white-space:nowrap;font-variant-numeric:tabular-nums}
.fx31-rec dd.is-mono{font-family:var(--font-mono);font-size:14px;letter-spacing:.02em}
.fx31-key{display:inline-flex;align-items:center;min-height:44px;margin:0 0 0 -10px;padding:0 10px;border:0;border-radius:999px;background:transparent;color:var(--ink);font:inherit;cursor:pointer;white-space:pre}
.fx31-key__t{font-family:var(--font-mono);font-size:12px;line-height:1;letter-spacing:.08em;text-transform:uppercase;text-decoration:underline 1px dotted;text-underline-offset:5px;font-variant-ligatures:none}
.fx31-key:hover{background:var(--surface-2)}
.fx31-key[aria-pressed="true"]{background:var(--lime);color:var(--on-lime)}
.fx31-key[aria-pressed="true"] .fx31-key__t{text-decoration:none}
.fx31-key--plain{cursor:default;background:none !important}
.fx31-key--plain .fx31-key__t{text-decoration:none;color:var(--muted)}
.fx31-rec .lab-status{justify-self:start}
@container (max-width: 699px){
  .fx31-top{flex-direction:column;gap:4px}
  .fx31-bottom{flex-direction:column;align-items:stretch;gap:16px;bottom:16px}
  .fx31-copy{max-width:none;gap:10px}
  .fx31-head{font-size:clamp(1.9rem,8.6cqw,2.5rem)}
  .fx31-line{font-size:15px;max-width:32ch}
  .fx31-rec{grid-template-columns:repeat(2,minmax(0,1fr));column-gap:14px;row-gap:4px}
  .fx31-row{display:flex;flex-direction:column;align-items:flex-start;min-width:0}
  .fx31-rec dd{max-width:100%;margin-top:-3px;overflow:hidden;text-overflow:ellipsis}
  .fx31-row--res{grid-column:1/-1;flex-direction:row;align-items:center;gap:14px;margin-top:6px}
  .fx31-row--res dd{margin:0}
}
@container (max-height: 640px) and (max-width: 699px){
  .fx31-line{display:none}
}
`;

  /* A mono label that scrambles its centred 3 glyphs (Aino's nav), real text kept for readers. */
  function scrambler(vis, text) {
    const chars = Array.from(text);
    const n = chars.length, w = Math.min(WINDOW, n), s0 = Math.ceil((n - w) / 2);
    const idx = [];
    for (let i = s0; i < s0 + w; i++) if (chars[i].trim()) idx.push(i);
    const locks = LOCKS.slice(LOCKS.length - idx.length);
    let raf = 0, t0 = 0, last = -1;
    const frame = (now) => {
      if (!t0) t0 = now;
      const e = now - t0;
      if (e >= TOTAL) { vis.textContent = text; raf = 0; return; }
      const tick = Math.floor(e / TICK);
      if (tick !== last) {
        last = tick;
        const out = chars.slice();
        idx.forEach((i, j) => { if (e < locks[j]) out[i] = ALPHA[(Math.random() * ALPHA.length) | 0]; });
        vis.textContent = out.join("");
      }
      raf = requestAnimationFrame(frame);
    };
    return {
      run() { if (raf) return; t0 = 0; last = -1; raf = requestAnimationFrame(frame); },
      stop() { cancelAnimationFrame(raf); raf = 0; vis.textContent = text; },
    };
  }

  LAB.register({
    id: "31",
    slug: "scramble",
    name: "Scramble field",
    category: "text",
    idea: 7,
    inspiredBy: {
      site: "Aino", designer: "Aino (agency)", award: "Awwwards SOTD + Developer Award", year: 2026, url: "https://aino.agency/",
      effect: "a full-viewport ASCII field rewritten every frame scatters and reforms into a word on click; mono links scramble on hover",
      measured: "scramble: a new glyph set every 26 ms, 690 ms total regardless of length, only the 3 centred glyphs, locking left → right (617 / 643 / 695 ms); grid 12.58 px mono, 0.54 px tracking, 16.18 px rows (178 × 56 at 1440, 48 × 52 at 390), rewritten every frame; click: noise peaks at 0.6–0.8 s (41 % of cells), word clean by ~2.0 s; field cycle ~7.6 s; frozen under reduced motion",
    },
    scroll: false,
    frame: "page",
    height: 1,
    async mount(root, ctx) {
      const reduced = ctx.reducedMotion;
      const preview = ctx.mode === "preview";
      const fine = !preview && matchMedia("(hover: hover) and (pointer: fine)").matches;
      const n = ++uid;

      /* ---------- the record (canonical mock roster) ---------- */
      const roster = LAB.mock.places(360);
      const rec = roster.find((p) => p.name === "Copper Café") || roster.find((p) => p.result === "pass" && p.name.length <= 14) || roster[0];
      const KEYS = [
        { key: "license", label: "License no.", value: rec.id, word: rec.id, say: "the license number, " + rec.id, mono: true },
        { key: "business", label: "Business", value: rec.name, word: rec.name.toUpperCase(), say: "the business name, " + rec.name },
        { key: "hood", label: "Neighborhood", value: rec.neighborhood, word: rec.neighborhood.toUpperCase(), say: "the neighborhood, " + rec.neighborhood },
        { key: "inspected", label: "Inspected", value: LAB.formatDate(rec.inspected), word: LAB.formatDate(rec.inspected).replace(",", "").toUpperCase(), say: "the inspection date, " + LAB.formatDate(rec.inspected) },
      ];
      const WORDS = [{ word: "SAFEPLATE", narrow: "SAFE PLATE", say: "SafePlate" }, { word: "PUBLIC DATA", say: "public data" }];

      /* ---------- DOM ---------- */
      const canvas = h("canvas", { class: "fx31-canvas", "aria-hidden": "true" });
      const descId = "fx31-desc-" + n;
      const hit = h("button", { type: "button", class: "fx31-hit", "aria-describedby": descId });
      const live = h("p", { class: "sr-only", "aria-live": "polite" });
      const scr = [];
      const rows = KEYS.map((k) => {
        const vis = h("span", { class: "fx31-key__t", "aria-hidden": "true" }, k.label.toUpperCase());
        const btn = h("button", { type: "button", class: "fx31-key", "aria-pressed": "false" }, h("span", { class: "sr-only" }, k.label + ", read into the field"), vis);
        const s = scrambler(vis, k.label.toUpperCase());
        scr.push(s);
        const row = h("div", { class: "fx31-row" }, h("dt", null, btn), h("dd", { class: k.mono ? "is-mono" : null }, k.value));
        return { k, btn, s, row };
      });
      const resVis = h("span", { class: "fx31-key__t", "aria-hidden": "true" }, "RESULT");
      const resS = scrambler(resVis, "RESULT");
      scr.push(resS);
      const resRow = h("div", { class: "fx31-row fx31-row--res" }, h("dt", null, h("span", { class: "fx31-key fx31-key--plain" }, h("span", { class: "sr-only" }, "Result"), resVis)), h("dd", null, LAB.status(rec.result, rec.inspected, { size: "sm" })));
      const dl = h("dl", { class: "fx31-rec", "aria-label": "One mock record from the City's inspection data" }, rows.map((r) => r.row), resRow);
      const head = h("h3", { class: "fx31-head lab-display" }, IDEA.headline);
      const line = h("p", { class: "fx31-line" }, IDEA.line);
      const topL = h("p", { class: "lab-label" }, "Idea 7 · " + IDEA.short);
      const topR = h("p", { class: "lab-label" }, "Mock record · as of " + LAB.copy.asOf);
      const stage = h("div", { class: "fx31" + (preview ? " is-preview" : "") },
        h("style", null, CSS),
        canvas,
        hit,
        h("p", { class: "sr-only", id: descId }, "A field of characters, like raw rows of public records. It can form a word or one of the record's values."),
        h("div", { class: "fx31-top" }, topL, topR),
        h("div", { class: "fx31-bottom" }, h("div", { class: "fx31-copy" }, head, line), dl),
        live);
      root.append(stage);

      /* hover scrambles the row's field name; focus scrambles the button */
      let hoverRow = null;
      const onOver = (e) => {
        const row = e.target.closest && e.target.closest(".fx31-row");
        if (row === hoverRow) return;
        hoverRow = row;
        if (!row || reduced) return;
        const r = rows.find((x) => x.row === row);
        (r ? r.s : resS).run();
      };
      const onLeave = () => { hoverRow = null; };
      dl.addEventListener("pointerover", onOver);
      dl.addEventListener("pointerleave", onLeave);
      rows.forEach((r) => r.btn.addEventListener("focus", () => { if (!reduced) r.s.run(); }));

      /* ---------- field state ---------- */
      const S = { scatter: 0, form: 0, presence: reduced ? 1 : 0 };
      let showing = null;          // { word, key } the field is heading to, or null for the field
      let fieldClicks = 0;
      let tl = null;
      let F = null;                // the renderer, once fonts are in

      function setPressed(key) {
        rows.forEach((r) => r.btn.setAttribute("aria-pressed", String(r.k.key === key)));
        hit.setAttribute("aria-label", showing ? "Scatter the word back into the character field" : "Form a word from the character field");
      }
      setPressed(null);

      function formWord(w, key, say) {
        showing = { word: w, key };
        setPressed(key);
        live.textContent = "The field reads " + say + ".";
        if (!F) return;
        if (reduced) { F.setWord(w); S.scatter = 1; S.form = 1; F.draw(); return; }
        ctx.add(() => {
          if (tl) tl.kill();
          tl = gsap.timeline();
          if (S.form > 0.001) {
            // word → word: unlock into noise, swap, lock again
            tl.to(S, { form: 0, duration: 0.55 * S.form, ease: "none" })
              .to(S, { scatter: 1, duration: 0.2, ease: "none" }, 0)
              .call(() => F.setWord(w))
              .to(S, { form: 1, duration: FORM, ease: "power1.out" });
          } else {
            const at = SCATTER * 0.86 * (1 - S.scatter);
            tl.to(S, { scatter: 1, duration: SCATTER * (1 - S.scatter) || 0.01, ease: "none" })
              .call(() => F.setWord(w), null, at)
              .to(S, { form: 1, duration: FORM, ease: "power1.out" }, at);
          }
          F.kick();
        });
      }
      function dissolve() {
        showing = null;
        setPressed(null);
        live.textContent = "The field is back to raw characters.";
        if (!F) return;
        if (reduced) { S.form = 0; S.scatter = 0; F.draw(); return; }
        ctx.add(() => {
          if (tl) tl.kill();
          tl = gsap.timeline()
            .to(S, { form: 0, duration: 0.6 * S.form || 0.01, ease: "none" })
            .to(S, { scatter: 0, duration: 1.0, ease: "power1.inOut" }, 0.45 * S.form);
          F.kick();
        });
      }
      hit.addEventListener("click", () => {
        if (showing) return dissolve();
        const w = WORDS[fieldClicks++ % WORDS.length];
        formWord(stage.clientWidth < NARROW && w.narrow || w.word, null, w.say);
      });
      rows.forEach((r) => r.btn.addEventListener("click", () => {
        if (showing && showing.key === r.k.key) return dissolve();
        formWord(r.k.word, r.k.key, r.k.say);
      }));

      /* ---------- fonts, then the canvas field ---------- */
      const css = getComputedStyle(stage);
      const tok = (v) => css.getPropertyValue(v).trim();
      const monoFam = tok("--font-mono") || "ui-monospace, monospace";
      const dispFam = tok("--font-display") || "sans-serif";
      // the grid pitch comes from the mono face: wait for it (bounded), and re-measure when it lands
      const fontsIn = document.fonts ? Promise.all([document.fonts.load(CELL.size + "px " + monoFam, "0AN#"), document.fonts.load("800 100px " + dispFam, "SAFEPLT")]).catch(() => {}) : Promise.resolve();
      await Promise.race([fontsIn, new Promise((r) => setTimeout(r, 1200))]);
      if (ctx.signal.aborted) return { destroy() {} };

      const g = canvas.getContext("2d");
      const COLORS = [tok("--line-strong"), tok("--muted"), tok("--ink"), tok("--accent-text") || tok("--lime")];
      const raster = document.createElement("canvas");
      const rg = raster.getContext("2d", { willReadFrequently: true });

      F = (function field() {
        let W = 1, H = 1, dpr = 1, C = 0, R = 0, px = 8, py = 16, ox = 0, oy = 0, font = "", spc = 0;
        let mask = null, rnd = null, thr = null, lock = null, word = null, wshade = null, bufs = null;
        let region = { x: 0, y: 0, w: 1, h: 1 }, wordText = null, phone = false;
        let raf = 0, last = 0, t = reduced ? 2.2 : 0, visible = false, frameGap = 0;
        let seed = 0x9e3779b9 >>> 0;
        const rand = () => { seed ^= seed << 13; seed >>>= 0; seed ^= seed >>> 17; seed ^= seed << 5; seed >>>= 0; return seed / 4294967296; };
        const hash1 = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

        function layout() {
          const r = stage.getBoundingClientRect();
          W = stage.clientWidth || 1; H = stage.clientHeight || 1;
          phone = W < NARROW;
          dpr = preview ? Math.max(0.5, Math.min(1.5, (window.devicePixelRatio || 1) * (ctx.scale || 1))) : Math.min(window.devicePixelRatio || 1, phone ? 1 : 1.5);
          canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
          // cells at the measured size; grown only if the grid would pass the cap
          let size = CELL.size, track = CELL.track, lh = CELL.line;
          const cap = phone ? PHONE_CELLS : DESK_CELLS;
          for (let k = 0; k < 4; k++) {
            g.font = size + "px " + monoFam;
            if ("letterSpacing" in g) g.letterSpacing = "0px";
            const adv = g.measureText("0000000000").width / 10;
            px = adv + ("letterSpacing" in g ? track : 0); py = lh;
            C = Math.max(8, Math.floor(W / px)); R = Math.max(6, Math.floor(H / py));
            if (C * R <= cap) break;
            const f = Math.sqrt((C * R) / cap) * 1.01;
            size *= f; track *= f; lh *= f;
          }
          font = size + "px " + monoFam;
          spc = "letterSpacing" in g ? track : 0;
          ox = (W - C * px) / 2; oy = (H - R * py) / 2;
          const N = C * R;
          mask = new Float32Array(N); rnd = new Float32Array(N); thr = new Float32Array(N); lock = new Float32Array(N);
          word = new Int8Array(N).fill(-1); wshade = new Float32Array(N);
          bufs = [0, 1, 2, 3].map(() => new Uint16Array(C));
          const rr = LAB.mock.rng(3107);
          for (let i = 0; i < N; i++) {
            const c = i % C, rw = (i / C) | 0;
            const dx = (ox + (c + 0.5) * px - W / 2) / (W / 2), dy = (oy + (rw + 0.5) * py - H / 2) / (H / 2);
            rnd[i] = rr();
            // noise spreads out from the centre; then the word locks in before the leftover noise clears
            thr[i] = Math.min(0.97, 0.5 * Math.min(1, Math.hypot(dx, dy * 0.8)) + 0.47 * rr());
            lock[i] = rr();
          }
          // quiet the field around every piece of DOM text so it always reads
          const kx = W / (r.width || W), ky = H / (r.height || H);
          const boxes = [topL, topR, head, line, dl, phone ? head.parentNode.parentNode : null].filter(Boolean).map((el) => {
            const b = el.getBoundingClientRect();
            if (!b.width || !b.height) return null;
            return { l: (b.left - r.left) * kx, t: (b.top - r.top) * ky, r: (b.right - r.left) * kx, b: (b.bottom - r.top) * ky };
          }).filter(Boolean);
          const PAD = 10, FALL = 34;
          for (let i = 0; i < N; i++) {
            const x = ox + ((i % C) + 0.5) * px, y = oy + (((i / C) | 0) + 0.5) * py;
            let m = 1;
            for (const q of boxes) {
              const ddx = Math.max(q.l - x, 0, x - q.r), ddy = Math.max(q.t - y, 0, y - q.b);
              m = Math.min(m, Math.max(0, Math.min(1, (Math.hypot(ddx, ddy) - PAD) / FALL)));
            }
            mask[i] = m;
          }
          // the word sits between the top labels and the bottom block
          const top = Math.max(...[topL, topR].map((el) => (el.getBoundingClientRect().bottom - r.top) * ky)) + 18;
          const bot = Math.min(...[head, dl].map((el) => (el.getBoundingClientRect().top - r.top) * ky)) - 14;
          const gut = parseFloat(css.getPropertyValue("--gutter")) || 24;
          region = { x: gut, y: top, w: W - 2 * gut, h: Math.max(60, bot - top) };
          if (wordText) setWord(wordText);
        }

        /* rasterise a word in the display face and read it back per cell */
        function setWord(text) {
          wordText = text;
          const sc = 0.5;
          raster.width = Math.max(2, Math.ceil(W * sc)); raster.height = Math.max(2, Math.ceil(H * sc));
          const words = text.split(" ");
          const fontAt = (s) => "800 " + s + "px " + dispFam;
          rg.font = fontAt(100);
          const wOf = (s) => rg.measureText(s).width / 100;
          // one line if it reads at ≥ 8 cells a letter, else break at spaces (balanced)
          let lines = [text];
          const oneEm = Math.min((region.w * 0.94) / wOf(text), region.h / 0.92);
          if (words.length > 1 && (oneEm * wOf(text)) / text.length / px < (phone ? 9 : 7.5)) {
            let best = null;
            for (let k = 1; k < words.length; k++) {
              const a = words.slice(0, k).join(" "), b = words.slice(k).join(" ");
              const m = Math.max(wOf(a), wOf(b));
              if (!best || m < best.m) best = { m, l: [a, b] };
            }
            lines = best.l;
          }
          // letters drawn taller than the face: cells are twice as tall as wide, so height is the scarce axis
          const lead = 0.96, st = phone ? 1.65 : 1.25;
          const em = Math.min((region.w * 0.94) / Math.max(...lines.map(wOf)), region.h / (lines.length * lead * st), phone ? 200 : 300);
          rg.setTransform(1, 0, 0, 1, 0, 0);
          rg.clearRect(0, 0, raster.width, raster.height);
          rg.font = fontAt(em);
          rg.textAlign = "center"; rg.textBaseline = "middle"; rg.fillStyle = "#fff";
          const top0 = region.y + region.h / 2 - (lines.length * em * lead * st) / 2;
          lines.forEach((l, k) => {
            rg.setTransform(sc, 0, 0, sc * st, sc * (W / 2), sc * (top0 + (k + 0.5) * em * lead * st));
            rg.fillText(l, 0, em * 0.04);
            rg.strokeStyle = "#fff"; rg.lineWidth = em * (phone ? 0.07 : 0.03); rg.lineJoin = "round";
            rg.strokeText(l, 0, em * 0.04);
          });
          rg.setTransform(1, 0, 0, 1, 0, 0);
          const data = rg.getImageData(0, 0, raster.width, raster.height).data;
          const at = (x, y) => {
            const X = Math.max(0, Math.min(raster.width - 1, Math.round(x * sc))), Y = Math.max(0, Math.min(raster.height - 1, Math.round(y * sc)));
            return data[(Y * raster.width + X) * 4 + 3] / 255;
          };
          for (let i = 0; i < word.length; i++) {
            const x = ox + ((i % C) + 0.5) * px, y = oy + (((i / C) | 0) + 0.5) * py;
            const a = at(x, y);
            if (a < 0.28 || mask[i] < 0.5) { word[i] = -1; continue; }
            const d = (at(x - px, y) + at(x + px, y) + at(x, y - py * 0.6) + at(x, y + py * 0.6)) / 4;
            const b = a < 0.5 ? 0.12 : 0.42 + 0.58 * d;
            word[i] = Math.max(2, Math.min(NR - 1, Math.round(b * (NR - 1))));
            wshade[i] = d;
            // the word's own cells lock first; leftover noise clears after
            lock[i] = 0.08 + 0.62 * rnd[i];
          }
          for (let i = 0; i < word.length; i++) if (word[i] < 0) lock[i] = 0.3 + 0.68 * rnd[i];
        }

        function draw() {
          if (!C) return;
          g.setTransform(dpr, 0, 0, dpr, 0, 0);
          g.clearRect(0, 0, W, H);
          g.font = font;
          if ("letterSpacing" in g) g.letterSpacing = spc + "px";
          g.textBaseline = "middle";
          g.textAlign = "left";
          const ph = (t * Math.PI * 2) / CYCLE;
          const width = 0.31 + 0.2 * Math.sin(ph);               // lens half-width, in shape units
          const k = 2.05 + 0.55 * Math.sin(ph * 0.5 + 1.3);      // lenses per stage height
          const drift = t * 0.045;
          const S0 = Math.min(H, W * 0.62);                       // shape scale: fits phones too
          const pres = S.presence;
          const scat = S.scatter, form = S.form;
          const fieldOn = form < 0.999;
          const unitX = px / S0;
          // hint: "CLICK" rides the right edge of the shapes, top to bottom
          const hint = fine ? "CLICK" : "TAP";
          const showHint = !showing && scat < 0.02 && pres > 0.9;
          const hintRow = Math.floor(((t * 1.7) % (R + 10)) - 5);
          const wordT = t * 2.3;
          for (let r = 0; r < R; r++) {
            const v = (oy + (r + 0.5) * py - H / 2) / H;
            const yl = v * k + drift, li = Math.floor(yl), f = yl - li;
            const rad = width * (0.58 + 0.42 * hash1(li)) * Math.pow(Math.sin(Math.PI * f), 0.85);
            const sway = 0.03 * Math.sin(v * 2.6 + t * 0.4);
            const phi = 1.05 * Math.sin(t * 0.83 + li * 1.7);     // the light swings side to side per lens
            for (let b = 0; b < 4; b++) bufs[b].fill(32);
            let used = 0;
            const base = r * C;
            for (let c = 0; c < C; c++) {
              const i = base + c;
              const m = mask[i];
              if (m <= 0) continue;
              let gi = -1, bucket = 0;
              if (fieldOn && scat < 0.999 && pres > 0) {
                const u = (ox + (c + 0.5) * px - W / 2) / S0 - sway;
                const au = u < 0 ? -u : u;
                if (rad > 0.004 && au < rad) {
                  let bb = 0.5 + 0.5 * Math.sin(Math.asin(u / rad) + phi);
                  bb = 0.05 + 0.95 * bb + (rand() - 0.5) * 0.06;
                  gi = Math.round(Math.max(0, Math.min(1, bb)) * (NR - 1));
                } else if (au < unitX * 0.5) gi = (r & 1) ? 0 : 2;          // the spine between lenses
                if (gi >= 0) {
                  if (rnd[i] > pres * 1.3) gi = -1;
                  else gi = Math.min(gi, Math.floor(pres * pres * (NR - 1)) + 1);
                }
              }
              if (scat > 0 || form > 0) {
                if (form > lock[i]) {
                  gi = word[i];
                  if (gi >= 0) {
                    gi = Math.max(2, Math.min(NR - 1, gi + Math.round(1.6 * Math.sin(c * 0.31 + r * 0.55 - wordT))));
                    bucket = wshade[i] > 0.7 ? 3 : 2;
                  }
                } else if (scat > thr[i]) {
                  gi = rand() < NOISE * (1 - 0.55 * form) ? (rand() * NR) | 0 : -1;
                }
              }
              if (gi < 0) continue;
              if (m < 1) { if (rnd[i] > m * 1.15) continue; gi = Math.floor(gi * m); }
              if (bucket !== 3) bucket = gi < 7 ? 0 : gi < 16 ? 1 : 2;
              bufs[bucket][c] = CODES[gi];
              used |= 1 << bucket;
            }
            if (showHint && r === hintRow && rad > 0.03) {
              const c0 = Math.round((W / 2 + (rad + sway) * S0 - ox) / px) + 2;
              if (c0 > 0 && c0 + hint.length < C && mask[base + c0] > 0.95 && mask[base + c0 + hint.length] > 0.95) {
                for (let j = 0; j < hint.length; j++) { for (let b = 0; b < 3; b++) bufs[b][c0 + j] = 32; bufs[3][c0 + j] = hint.charCodeAt(j); }
                used |= 8;
              }
            }
            const y = oy + (r + 0.5) * py;
            for (let b = 0; b < 4; b++) {
              if (!(used & (1 << b))) continue;
              g.fillStyle = COLORS[b];
              g.fillText(String.fromCharCode.apply(null, bufs[b]), ox, y);
            }
          }
        }

        const frame = (now) => {
          raf = 0;
          if (ctx.signal.aborted) return;
          const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
          if (phone && last && now - last < 31) { schedule(); return; }  // 30 Hz on phones
          last = now;
          t += dt;
          draw();
          schedule();
        };
        const schedule = () => { if (!raf && !reduced && visible && !ctx.paused && !ctx.signal.aborted) raf = requestAnimationFrame(frame); };
        const kick = () => { if (reduced) { draw(); return; } last = 0; schedule(); };
        return {
          layout, setWord, draw, kick, schedule,
          setVisible(v) { visible = v; if (!v) { cancelAnimationFrame(raf); raf = 0; } else kick(); },
          stop() { cancelAnimationFrame(raf); raf = 0; },
          get running() { return !!raf; },
        };
      })();

      F.layout();
      F.draw();

      let introDone = false;
      const intro = () => {
        if (introDone || reduced) return;
        introDone = true;
        ctx.add(() => gsap.fromTo(S, { presence: 0 }, { presence: 1, duration: preview ? 1.1 : 2.4, ease: "power1.inOut" }));
      };
      const offPause = ctx.onPause((p) => { if (p) F.stop(); else F.kick(); });
      const io = new IntersectionObserver((en) => {
        const e = en[en.length - 1];
        F.setVisible(e.isIntersecting);
        if (e.isIntersecting && !preview && e.intersectionRatio >= 0.3) intro();
      }, { threshold: [0, 0.3] });
      io.observe(stage);
      let rafLayout = 0;
      const ro = new ResizeObserver(() => {
        cancelAnimationFrame(rafLayout);
        rafLayout = requestAnimationFrame(() => { if (ctx.signal.aborted) return; F.layout(); F.draw(); });
      });
      ro.observe(stage);
      const relayout = () => { if (!ctx.signal.aborted) { F.layout(); F.draw(); } };
      fontsIn.then(relayout);
      if (document.fonts) document.fonts.addEventListener("loadingdone", relayout);

      let loop = null;
      return {
        play() {
          // preview: the field builds, the labels scramble one by one, one reform, then back; repeat
          ctx.add(() => {
            const cycle = () => {
              intro();
              scr.forEach((s, i) => gsap.delayedCall(0.35 + i * 0.32, () => s.run()));
              gsap.delayedCall(1.3, () => formWord(stage.clientWidth < NARROW ? WORDS[0].narrow : WORDS[0].word, null, WORDS[0].say));
              gsap.delayedCall(5.4, dissolve);
              loop = gsap.delayedCall(7.8, cycle);
            };
            cycle();
          });
        },
        replay() {
          if (tl) tl.kill();
          showing = null; setPressed(null);
          S.scatter = 0; S.form = 0;
          if (!reduced) { introDone = false; S.presence = 0; intro(); }
          F.kick();
        },
        destroy() {
          if (loop) loop.kill();
          if (tl) tl.kill();
          F.stop();
          cancelAnimationFrame(rafLayout);
          scr.forEach((s) => s.stop());
          io.disconnect(); ro.disconnect(); offPause();
          if (document.fonts) document.fonts.removeEventListener("loadingdone", relayout);
          dl.removeEventListener("pointerover", onOver);
          dl.removeEventListener("pointerleave", onLeave);
        },
      };
    },
  });
})();
