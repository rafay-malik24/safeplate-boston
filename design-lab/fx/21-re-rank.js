/* 21 Re-rank · after Vitra's Office Chair Finder by Build in Amsterdam (REF-BF8a). One floating lime
   question card over the whole field of nearby kitchens, each a round plate. Every answer (walk time
   on a range slider, neighborhood, "only kitchens that passed their latest inspection", what you're craving) re-ranks
   the field live: ~290 ms after the answer every plate glides to its new slot at once (GSAP Flip,
   1000 ms, cubic-bezier(0.42, 0, 0.21, 1), no stagger), full matches grow large toward the centre
   with their name and dated result, near misses shrink, the rest shrink further toward the edges
   (600 ms, cubic-bezier(0.19, 1, 0.22, 1)). The card has prev/next and a "Step 2 of 4" label in place
   of Vitra's step interstitial. DOM order = rank order (best match first) for screen readers, and
   the card announces "N matches" politely. Reduced motion: the field re-orders instantly. */
(function () {
  "use strict";
  const h = LAB.h;

  const E_MOVE = CustomEase.create("fx21-move", "M0,0 C0.42,0 0.21,1 1,1");    // REF-BF8a re-layout (authored)
  const E_SCALE = CustomEase.create("fx21-scale", "M0,0 C0.19,1 0.22,1 1,1");   // REF-BF8a scale / colour
  const MOVE = 1.0, SCALE = 0.6, DELAY = 0.29;                                   // s, REF-BF8a
  const IDEA = LAB.copy.ideas[2];
  /* The field = 28 kitchens from the canonical roster (LAB.mock.places): the seven nearest to "you"
     (Copley Square) in each of four neighboring neighborhoods. Every fact (neighborhood, result,
     date) is the roster's; walk time comes from the distance; the food group from the name. */
  const YOU = [42.3499, -71.0775];
  const AREAS = ["Back Bay", "South End", "Beacon Hill", "Chinatown"];
  const PER_AREA = 7;
  const FOOD_OF = (name) => /Noodle|Pho|Dumpling/.test(name) ? "noodles" : /Bagel|Bakery|Café|Cannoli|Tea Room/.test(name) ? "bakery" : /Oyster|Sushi|Chowder/.test(name) ? "seafood" : "other";
  // a photo for the kind of kitchen (a few choices where the name allows); the cannoli shot is cropped to
  // the pastry so it never reads as a flat orange disc
  const ZOOM = { "cannoli-orange": 2.3 };
  const PHOTO_OF = { "Noodle House": ["pho-overhead"], Pho: ["pho-overhead"], "Dumpling Room": ["dumplings-pan-fried"], "Bagel Co.": ["bagels-stacked"],
    Bakery: ["croissants-baking-sheet", "bagels-stacked", "cannoli-orange"], "Café": ["bagels-stacked", "croissants-baking-sheet"], "Cannoli Shop": ["cannoli-orange"],
    "Tea Room": ["croissants-baking-sheet", "cannoli-orange", "bagels-stacked"], "Oyster Bar": ["oysters-on-ice"], "Sushi Counter": ["sushi-salmon-pink"], "Chowder Hall": ["clam-chowder"],
    Taqueria: ["tacos-beef-cilantro"], Slice: ["pizza-slice-paper"], "Curry House": ["curry-steel-bowls"], Kitchen: ["salad-blue-bowl", "curry-steel-bowls"],
    Diner: ["bagels-stacked", "pizza-slice-paper", "salad-blue-bowl"], Grill: ["tacos-beef-cilantro", "curry-steel-bowls"], Market: ["bell-peppers-market", "salad-blue-bowl"] };
  const walkMin = (p) => {
    const dy = (p.lat - YOU[0]) * 111320, dx = (p.lng - YOU[1]) * 111320 * Math.cos((YOU[0] * Math.PI) / 180);
    return Math.max(1, Math.round((Math.hypot(dx, dy) * 1.25) / 80)); // street factor 1.25, 80 m a minute
  };
  const PICKED = [];
  for (const area of AREAS) {
    LAB.mock.places(360).filter((p) => p.neighborhood === area).map((p) => Object.assign(p, { walk: walkMin(p) }))
      .sort((a, b) => a.walk - b.walk || a.name.localeCompare(b.name)).slice(0, PER_AREA).forEach((p) => PICKED.push(p));
  }
  /* reading order + photo per plate so no dish repeats within 9 places (neither a row of 4 / 8 nor the
     row above shows it twice): seeded restarts of a greedy pass, keeping the order with fewest repeats */
  const SRC = PICKED.map((p) => ({ p, choices: PHOTO_OF[Object.keys(PHOTO_OF).find((k) => p.name.endsWith(" " + k))] || ["salad-blue-bowl"] })); // first names can have spaces
  let ORDERED = null, worst = Infinity;
  for (let attempt = 0; attempt < 400 && worst > 0; attempt++) {
    const r = LAB.mock.rng(500 + attempt);
    const pool = SRC.slice();
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = pool[i]; pool[i] = pool[j]; pool[j] = t; }
    const out = [];
    let bad = 0;
    while (pool.length) {
      const recent = out.slice(-9).map((o) => o.photo);
      let k = pool.findIndex((c) => c.choices.some((ph) => !recent.includes(ph)));
      if (k < 0) { k = 0; bad++; }
      const ch = pool[k].choices.filter((ph) => !recent.includes(ph));
      out.push({ p: pool[k].p, photo: ch.length ? ch[Math.floor(r() * ch.length)] : pool[k].choices[0] });
      pool.splice(k, 1);
    }
    if (bad < worst) { worst = bad; ORDERED = out; }
  }
  const PLACES = ORDERED.map(({ p, photo }, i) => ({ i, name: p.name, food: FOOD_OF(p.name), photo, hood: p.neighborhood, walk: p.walk, pass: p.result === "pass", kind: p.result, date: p.inspected }));
  const N = PLACES.length;
  const HOODS = AREAS.concat("Anywhere");
  const FOODS = [["noodles", "Noodles"], ["bakery", "Bakery & café"], ["seafood", "Seafood"], ["any", "Anything"]];
  const WALK = { min: 5, max: 25, step: 5, start: 15 };
  const LEVEL_SCALE = { match: 1, near: 0.54, far: 0.34 };
  const STATUS_WORD = { pass: "Pass", conditional: "Conditional", fail: "Fail" };

  const CSS = `
.fx21{position:relative;height:var(--stage-h);min-height:520px;overflow:hidden;container-type:inline-size;color:var(--ink);background:var(--bg)}
.fx21-field{position:absolute;inset:0;margin:0;padding:0;list-style:none}
.fx21-tile{position:absolute;left:0;top:0;width:var(--d);height:var(--d);will-change:transform}
.fx21-in{position:absolute;inset:0;transform-origin:50% 50%;will-change:transform}
.fx21-plate{position:absolute;inset:0;border-radius:50%;overflow:hidden;background:var(--surface);box-shadow:0 0 0 1px var(--line);transition:box-shadow .6s cubic-bezier(0.19,1,0.22,1)}
.fx21-plate img{width:100%;height:100%;object-fit:cover;max-width:none}
.fx21-tile.is-match .fx21-plate{box-shadow:0 0 0 calc(2.5px / var(--s,1)) var(--lime)}
.fx21-cap{position:absolute;left:50%;top:50%;width:max-content;max-width:240px;display:grid;justify-items:center;gap:5px;text-align:center;opacity:0;visibility:hidden}
.fx21-name{margin:0;font-size:16px;font-weight:650;line-height:1.2;color:var(--ink)}
.fx21-meta{margin:0}
.fx21-card{position:absolute;z-index:6;left:50%;bottom:clamp(14px,2.2cqw,28px);width:min(560px,calc(100% - 2 * var(--gutter)));translate:-50% 0;display:grid;gap:10px;padding:10px 10px 12px;border-radius:calc(var(--radius) * .9);background:var(--lime);color:var(--on-lime)}
.fx21-card :focus-visible{outline-color:var(--on-lime)}
.fx21-card .lab-label{color:var(--on-lime)}
.fx21-bar{display:grid;grid-template-columns:44px minmax(0,1fr) 44px;align-items:center;gap:8px}
.fx21-nav{display:grid;place-items:center;width:44px;height:44px;border-radius:50%;border:1px solid color-mix(in srgb,var(--on-lime) 30%,transparent);background:transparent;color:var(--on-lime);cursor:pointer;transition:background-color .6s cubic-bezier(0.19,1,0.22,1),color .6s cubic-bezier(0.19,1,0.22,1)}
.fx21-nav:hover{background:var(--on-lime);color:var(--lime)}
.fx21-nav[aria-disabled="true"]{opacity:.3;cursor:default;background:transparent;color:var(--on-lime)}
.fx21-nav .lab-icon{width:18px;height:18px}
.fx21-prev .lab-icon{rotate:180deg}
.fx21-title{display:grid;justify-items:center;gap:3px;text-align:center;min-width:0;margin:0}
.fx21-stepn{display:inline-block;overflow:hidden;vertical-align:bottom;height:1.3em}
.fx21-stepn span{display:block}
.fx21-qs{display:grid}
.fx21-q{grid-area:1/1;display:grid;gap:10px;align-content:center}
.fx21-q[data-off]{visibility:hidden}
.fx21-q h4{margin:0;text-align:center;font-size:19px;font-weight:650;line-height:1.2}
.fx21-range{display:grid;gap:2px;padding:0 8px}
.fx21-range input{width:100%;height:30px;margin:0;background:transparent;appearance:none;-webkit-appearance:none;cursor:pointer}
.fx21-range input::-webkit-slider-runnable-track{height:4px;border-radius:2px;background:color-mix(in srgb,var(--on-lime) 22%,transparent)}
.fx21-range input::-moz-range-track{height:4px;border-radius:2px;background:color-mix(in srgb,var(--on-lime) 22%,transparent)}
.fx21-range input::-webkit-slider-thumb{-webkit-appearance:none;width:24px;height:24px;margin-top:-10px;border-radius:50%;background:var(--on-lime);border:4px solid var(--lime);box-shadow:0 0 0 1px var(--on-lime)}
.fx21-range input::-moz-range-thumb{width:16px;height:16px;border-radius:50%;background:var(--on-lime);border:4px solid var(--lime);box-shadow:0 0 0 1px var(--on-lime)}
.fx21-range input:focus-visible{outline:3px solid var(--on-lime);outline-offset:2px;border-radius:6px}
.fx21-ends{display:flex;justify-content:space-between}
.fx21-chips{display:flex;flex-wrap:wrap;justify-content:center;gap:6px}
.fx21-chip{min-height:44px;padding:0 14px;border-radius:999px;border:1px solid color-mix(in srgb,var(--on-lime) 34%,transparent);background:transparent;color:var(--on-lime);font-size:14px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:6px;transition:background-color .6s cubic-bezier(0.19,1,0.22,1),color .6s cubic-bezier(0.19,1,0.22,1),border-color .6s cubic-bezier(0.19,1,0.22,1)}
.fx21-chip:hover{border-color:var(--on-lime)}
.fx21-chip[aria-pressed="true"]{background:var(--on-lime);border-color:var(--on-lime);color:var(--lime)}
.fx21-chip .lab-icon{width:16px;height:16px}
.fx21-foot{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:4px 12px;margin:0;padding:9px 8px 0;border-top:1px solid color-mix(in srgb,var(--on-lime) 20%,transparent)}
.fx21-count{font-weight:400}
@container (max-width: 699px){
  .fx21-card{bottom:10px;padding:8px 8px 10px;gap:8px}
  .fx21-q h4{font-size:17px}
  .fx21-eyebrow{display:none}
  .fx21-chips{gap:5px}
  .fx21-chip{padding:0 11px;font-size:13px}
  .fx21-name{font-size:14px}
  .fx21-cap{gap:4px;max-width:180px}
}`;

  LAB.register({
    id: "21",
    slug: "re-rank",
    name: "Re-rank",
    category: "data",
    idea: 2,
    inspiredBy: {
      site: "Vitra · Office Chair Finder", designer: "Build in Amsterdam", award: "Awwwards SOTD + Developer Award", year: 2022, url: "https://findmy.vitra.com/en-en/questionnaire/chairs",
      effect: "one floating question card over the whole field; each answer re-ranks it live, every item gliding to a new slot while the best matches grow toward the centre",
      measured: "re-layout 1000 ms cubic-bezier(0.42, 0, 0.21, 1), all items at once, ~290 ms after the answer; scale/colour 600 ms cubic-bezier(0.19, 1, 0.22, 1); 8 × 4 grid → ranked cloud; card 350 × 129 docked bottom-centre with prev/next",
    },
    scroll: false,
    frame: "page",
    height: 1,
    mount(root, ctx) {
      const reduced = ctx.reducedMotion;
      const answers = { walk: null, hood: null, pass: null, food: null };
      let step = 0, touched = false;

      /* ---- tiles ---- */
      const rand = LAB.mock.rng(821);
      const tiles = PLACES.map((p) => {
        const img = LAB.media.img(p.photo, { alt: "", sizes: "200px" });
        const zoom = ZOOM[p.photo] || 1.02, rot = Math.round(rand() * 360), ox = Math.round(30 + rand() * 40), oy = Math.round(30 + rand() * 40);
        img.style.transform = "rotate(" + rot + "deg) scale(" + zoom + ")";
        img.style.objectPosition = ZOOM[p.photo] ? "50% 50%" : ox + "% " + oy + "%";
        const sr = h("span", { class: "sr-only" });
        const cap = h("div", { class: "fx21-cap", "aria-hidden": "true" }, // visual label; the sr-only line carries the same facts for every plate
          h("p", { class: "fx21-name" }, p.name),
          h("p", { class: "fx21-meta lab-label" }, p.walk + " min · " + p.hood),
          LAB.status(p.kind, p.date, { size: "sm" }));
        const inner = h("div", { class: "fx21-in" }, h("div", { class: "fx21-plate" }, img));
        const li = h("li", { class: "fx21-tile" }, sr, inner, cap); // caption stays 1:1, rides under the scaled plate
        return { p, li, inner, cap, sr, s: 0.6, level: "grid" };
      });
      const field = h("ol", { class: "fx21-field", "aria-label": "Kitchens near you, best match first" }, tiles.map((t) => t.li));

      /* ---- question card ---- */
      const qid = (k) => "fx21-q" + k + "-" + Math.random().toString(36).slice(2, 7);
      const walkVal = h("span", { class: "fx21-val" }, "Drag to choose");
      const range = h("input", { type: "range", min: String(WALK.min), max: String(WALK.max), step: String(WALK.step), value: String(WALK.start) });
      const chip = (label, on, icon) => h("button", { type: "button", class: "fx21-chip", "aria-pressed": "false", onclick: on }, icon ? LAB.icon(icon) : null, label);
      const hoodChips = HOODS.map((n) => chip(n, () => answer("hood", n)));
      const passChips = [chip("Yes", () => answer("pass", true), "check"), chip("No", () => answer("pass", false), "close")];
      const foodChips = FOODS.map(([k, n]) => chip(n, () => answer("food", k)));
      const panel = (title, body) => { const id = qid(title.length); return h("div", { class: "fx21-q", role: "group", "aria-labelledby": id }, h("h4", { id }, title), body); };
      const p0 = panel("How far will you walk?", h("div", { class: "fx21-range" }, range, h("div", { class: "fx21-ends lab-label", "aria-hidden": "true" }, h("span", null, WALK.min + " min"), h("span", null, WALK.max + " min"))));
      range.setAttribute("aria-labelledby", p0.querySelector("h4").id);
      const panels = [p0,
        panel("Which neighborhood?", h("div", { class: "fx21-chips" }, hoodChips)),
        panel("Only kitchens that passed their latest inspection?", h("div", { class: "fx21-chips" }, passChips)),
        panel("What are you craving?", h("div", { class: "fx21-chips" }, foodChips))];
      const stepNum = h("span", null, "1");
      const prev = h("button", { type: "button", class: "fx21-nav fx21-prev", "aria-label": "Previous question", onclick: () => go(-1) }, LAB.icon("arrow-right"));
      const next = h("button", { type: "button", class: "fx21-nav fx21-next", "aria-label": "Next question", onclick: () => go(1) }, LAB.icon("arrow-right"));
      const count = h("span", { class: "fx21-count lab-label", "aria-live": "polite" });
      const card = h("section", { class: "fx21-card", "aria-label": "Questions" },
        h("div", { class: "fx21-bar" }, prev,
          h("p", { class: "fx21-title lab-label" }, h("span", { class: "fx21-eyebrow" }, IDEA.headline), h("span", null, "Step ", h("span", { class: "fx21-stepn" }, stepNum), " of " + panels.length)),
          next),
        h("div", { class: "fx21-qs" }, panels),
        h("p", { class: "fx21-foot lab-label" }, walkVal, count));

      const wrap = h("div", { class: "fx21" }, h("style", null, CSS), field, card);
      root.append(wrap);

      /* ---- ranking ---- */
      function rankNow() {
        const keys = Object.keys(answers).filter((k) => answers[k] != null);
        const k = keys.length;
        const ok = (t, key) => {
          const a = answers[key], p = t.p;
          if (key === "walk") return p.walk <= a;
          if (key === "hood") return a === "Anywhere" || p.hood === a;
          if (key === "pass") return a === false || p.pass;
          if (key === "food") return a === "any" || p.food === a;
          return true;
        };
        tiles.forEach((t) => { t.m = keys.reduce((n, key) => n + (ok(t, key) ? 1 : 0), 0); });
        const order = k === 0 ? tiles.slice() : tiles.slice().sort((a, b) => b.m - a.m || a.p.walk - b.p.walk || a.p.i - b.p.i);
        order.forEach((t) => { t.level = k === 0 ? "grid" : t.m === k ? "match" : t.m === k - 1 ? "near" : "far"; });
        return { order, k, matches: k ? order.filter((t) => t.level === "match").length : 0 };
      }

      /* ---- layout ---- */
      let G = null;
      const rectOf = (el, m) => { const a = el.getBoundingClientRect(), b = wrap.getBoundingClientRect(), k = ctx.scale || 1; return { l: (a.left - b.left) / k - m, t: (a.top - b.top) / k - m, r: (a.right - b.left) / k + m, b: (a.bottom - b.top) / k + m }; };
      function measure() {
        const W = wrap.clientWidth, H = wrap.clientHeight;
        if (W < 200 || H < 300) return false;
        const narrow = W < 700;
        const pad = narrow ? 10 : Math.max(16, W * 0.018);
        const keep = [rectOf(card, narrow ? 8 : 16)];
        const F = { l: pad, t: pad, r: W - pad, b: H - pad };
        const D = Math.round(Math.max(92, Math.min(narrow ? 0.3 * W : 0.19 * Math.min(W, H * 1.3), 184)));
        wrap.style.setProperty("--d", D + "px");
        G = { W, H, narrow, keep, F, D, gap: narrow ? 8 : 14, caps: narrow ? 3 : 5 };
        tiles.forEach((t) => { t.capW = Math.min(t.cap.offsetWidth || 200, narrow ? 180 : 240); t.capH = (t.cap.offsetHeight || 64) + 14; });
        return true;
      }
      const hitsKeep = (x, y, rad) => G.keep.some((k) => x + rad > k.l && x - rad < k.r && y + rad > k.t && y - rad < k.b);

      /* Vitra's start: a uniform grid; slots under the card are skipped, spare slots go next to it */
      function gridLayout(order) {
        const { F, narrow } = G;
        const cols = narrow ? 4 : 8, fw = F.r - F.l, fh = F.b - F.t;
        let slots = [], cell = 0;
        for (let rows = narrow ? 5 : 3; rows <= 16; rows++) {
          const cw = fw / cols, ch = fh / rows;
          cell = Math.min(cw, ch);
          slots = [];
          for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
            const x = F.l + cw * (c + 0.5), y = F.t + ch * (r + 0.5);
            if (!hitsKeep(x, y, cell * 0.32)) slots.push({ x, y });
          }
          if (slots.length >= N) break;
        }
        const k = G.keep[0], kx = (k.l + k.r) / 2, ky = (k.t + k.b) / 2;
        const spare = slots.slice().sort((a, b) => Math.hypot(a.x - kx, a.y - ky) - Math.hypot(b.x - kx, b.y - ky)).slice(0, Math.max(0, slots.length - N));
        slots = slots.filter((sl) => !spare.includes(sl));
        const s = Math.min(0.66, (cell * 0.64) / G.D);
        return order.map((t, i) => ({ t, x: slots[i].x, y: slots[i].y, s, cap: false }));
      }

      /* the ranked cloud: each plate, best match first, takes the free spot nearest its target on an
         area-weighted sunflower around the centre (spiral search), so big matches sit in the middle and
         nothing overlaps; if the field runs out of room, everything shrinks a step and it starts over */
      function cloudLayout(order) {
        const { F, D, keep, gap } = G;
        const cardTop = keep[0].t;
        const C = { x: (F.l + F.r) / 2, y: F.t + (cardTop - F.t) * 0.5 };
        // full matches are graded too (closest first): a few large plates, then smaller ones
        const M = order.filter((t) => t.level === "match").length;
        let r = 0;
        const items = order.map((t) => {
          const match = t.level === "match", rk = match ? r++ : 0;
          const s = match ? (rk < 3 ? 1 : 1 - (M > 4 ? (0.36 * (rk - 2)) / (M - 3) : 0.08)) : LEVEL_SCALE[t.level];
          return { t, s, cap: match && rk < G.caps };
        });
        const free = (F.r - F.l) * (F.b - F.t) - keep.reduce((a, k) => a + (k.r - k.l) * (k.b - k.t), 0);
        const foot = items.reduce((a, it) => { const d = D * it.s; return a + (Math.max(d, it.cap ? it.t.capW : 0) + gap) * (d + (it.cap ? it.t.capH : 0) + gap); }, 0);
        let shrink = Math.min(1, Math.sqrt((free * 0.5) / foot));
        for (let attempt = 0; attempt < 10; attempt++, shrink *= 0.93) {
          const total = items.reduce((a, it) => a + (it.s * shrink) ** 2, 0);
          const placed = [];
          let acc = 0, ok = true;
          for (let i = 0; i < items.length && ok; i++) {
            const it = items[i];
            const d = D * it.s * shrink, a = (it.s * shrink) ** 2;
            const rr = Math.sqrt((acc + a / 2) / total);
            acc += a;
            const th = i * 2.399963 + 0.9, sy = Math.sin(th);
            const w = Math.max(d, it.cap ? it.t.capW : 0) + gap, hh = d + (it.cap ? it.t.capH : 0) + gap;
            const oy = it.cap ? it.t.capH / 2 : 0;
            const tx = C.x + Math.cos(th) * rr * (F.r - F.l) * 0.47;
            const ty = C.y + oy + sy * rr * (sy < 0 ? C.y - F.t : F.b - C.y) * 0.92;
            const spot = nearestFree(tx, ty, w, hh, placed);
            if (!spot) { ok = false; break; }
            placed.push({ it, x: spot.x, y: spot.y, w, h: hh, oy });
          }
          if (ok) return placed.map((b) => ({ t: b.it.t, x: b.x, y: b.y - b.oy, s: b.it.s * shrink, cap: b.it.cap }));
        }
        return gridLayout(order); // never expected; keeps the field usable
      }
      function fits(x, y, w, hh, placed) {
        const { F, keep } = G;
        if (x - w / 2 < F.l || x + w / 2 > F.r || y - hh / 2 < F.t || y + hh / 2 > F.b) return false;
        for (const k of keep) if (x + w / 2 > k.l && x - w / 2 < k.r && y + hh / 2 > k.t && y - hh / 2 < k.b) return false;
        for (const b of placed) if (Math.abs(b.x - x) < (b.w + w) / 2 && Math.abs(b.y - y) < (b.h + hh) / 2) return false;
        return true;
      }
      function nearestFree(tx, ty, w, hh, placed) {
        const step = G.narrow ? 5 : 8, maxR = Math.hypot(G.W, G.H);
        tx = Math.min(G.F.r - w / 2, Math.max(G.F.l + w / 2, tx));
        ty = Math.min(G.F.b - hh / 2, Math.max(G.F.t + hh / 2, ty));
        if (fits(tx, ty, w, hh, placed)) return { x: tx, y: ty };
        for (let rad = step; rad < maxR; rad += step) {
          const n = Math.max(12, Math.round((2 * Math.PI * rad) / step));
          let best = null, bd = Infinity;
          for (let k = 0; k < n; k++) {
            const a = (k / n) * Math.PI * 2;
            const x = tx + Math.cos(a) * rad * 1.25, y = ty + Math.sin(a) * rad * 0.8; // prefer sideways moves: the field is wide
            if (!fits(x, y, w, hh, placed)) continue;
            const dd = Math.hypot(x - G.F.l - (G.F.r - G.F.l) / 2, y - ty); // tie-break toward the centre line
            if (dd < bd) { bd = dd; best = { x, y }; }
          }
          if (best) return best;
        }
        return null;
      }

      /* ---- apply a ranking: Flip the plates to their slots, scale them, reorder the DOM ---- */
      let flip = null;
      function apply(animate) {
        if (!G && !measure()) return;
        const { order, k, matches } = rankNow();
        const pos = k === 0 ? gridLayout(order) : cloudLayout(order);
        const anim = animate && !reduced;
        const lis = tiles.map((t) => t.li);
        const state = anim ? Flip.getState(lis) : null;
        if (flip) { flip.kill(); flip = null; }
        gsap.set(lis, { x: 0, y: 0 });
        pos.forEach(({ t, x, y, s, cap }, i) => {
          field.append(t.li); // DOM order = rank order
          t.li.style.left = (x - G.D / 2).toFixed(1) + "px";
          t.li.style.top = (y - G.D / 2).toFixed(1) + "px";
          t.li.style.zIndex = t.level === "match" ? "3" : t.level === "near" ? "2" : "1";
          t.li.classList.toggle("is-match", t.level === "match");
          t.li.style.setProperty("--s", s.toFixed(3));
          const P = t.p;
          t.sr.textContent = (k === 0 ? "" : (i + 1) + ". ") + P.name + ", " + P.walk + " min walk, " + P.hood + ", latest inspection " + STATUS_WORD[P.kind] + " on " + LAB.formatDate(P.date) + "." +
            (k === 0 ? "" : t.level === "match" ? " Matches every answer." : " Matches " + t.m + " of " + k + " answers.");
          const fade = t.level === "far" ? 0.6 : t.level === "near" ? 0.85 : 1;
          const capY = (G.D * s) / 2 + 10;
          if (anim) {
            gsap.to(t.inner, { scale: s, opacity: fade, duration: SCALE, ease: E_SCALE, delay: DELAY, overwrite: true });
            // every name leaves at once (no label rides across other plates mid-glide); the new set
            // fades in as the plates land (≈ t95 of the move)
            gsap.killTweensOf(t.cap);
            const ct = gsap.timeline().to(t.cap, { autoAlpha: 0, duration: 0.15, ease: "power1.out" }).set(t.cap, { xPercent: -50, y: capY });
            if (cap) ct.to(t.cap, { autoAlpha: 1, duration: SCALE, ease: E_SCALE }, DELAY + MOVE * 0.62);
          } else {
            gsap.set(t.inner, { scale: s, opacity: fade, overwrite: true });
            gsap.set(t.cap, { xPercent: -50, y: capY, autoAlpha: cap ? 1 : 0, overwrite: true });
          }
          t.s = s;
        });
        if (anim) flip = Flip.from(state, { duration: MOVE, ease: E_MOVE, delay: DELAY });
        count.textContent = k === 0 ? N + " places nearby" : matches === 0 ? "No full match · closest first" : matches + (matches === 1 ? " match" : " matches");
      }

      function answer(key, val, quiet) {
        answers[key] = val;
        if (key === "walk") walkVal.textContent = "Up to " + val + " min";
        const group = key === "hood" ? hoodChips.map((b, i) => [b, HOODS[i] === val]) : key === "pass" ? passChips.map((b, i) => [b, (i === 0) === val]) : key === "food" ? foodChips.map((b, i) => [b, FOODS[i][0] === val]) : [];
        group.forEach(([b, on]) => b.setAttribute("aria-pressed", on ? "true" : "false"));
        if (!quiet) ctx.add(() => apply(true));
      }
      range.addEventListener("input", () => { walkVal.textContent = "Up to " + range.value + " min"; range.setAttribute("aria-valuetext", "Up to " + range.value + " minutes"); });
      range.addEventListener("change", () => { touched = true; answer("walk", +range.value); });
      card.addEventListener("click", () => { touched = true; });

      function go(dir) {
        const to = Math.max(0, Math.min(panels.length - 1, step + dir));
        if (to === step) return;
        setStep(to, !reduced);
      }
      function setStep(to, animate) {
        const from = step, dir = to > from ? 1 : -1;
        step = to;
        gsap.killTweensOf(panels);
        panels.forEach((p, i) => { if (i !== to && !(animate && i === from)) gsap.set(p, { clearProps: "all" }); });
        if (!animate) gsap.set(panels[to], { clearProps: "all" });
        panels.forEach((p, i) => { if (i === to) p.removeAttribute("data-off"); else p.setAttribute("data-off", ""); p.inert = i !== to; });
        prev.setAttribute("aria-disabled", to === 0 ? "true" : "false");
        next.setAttribute("aria-disabled", to === panels.length - 1 ? "true" : "false");
        stepNum.textContent = String(to + 1);
        if (animate && from !== to) ctx.add(() => {
          gsap.fromTo(panels[from], { autoAlpha: 1, x: 0 }, { autoAlpha: 0, x: -dir * 26, duration: 0.2, ease: "power1.in", onComplete: () => gsap.set(panels[from], { clearProps: "all" }) });
          gsap.fromTo(panels[to], { autoAlpha: 0, x: dir * 26 }, { autoAlpha: 1, x: 0, duration: SCALE, ease: E_SCALE, delay: 0.12 });
          gsap.fromTo(stepNum, { yPercent: dir * 100 }, { yPercent: 0, duration: 0.3, ease: E_SCALE });
        });
      }

      function reset() {
        Object.keys(answers).forEach((k) => { answers[k] = null; });
        [...hoodChips, ...passChips, ...foodChips].forEach((b) => b.setAttribute("aria-pressed", "false"));
        range.value = String(WALK.start);
        range.removeAttribute("aria-valuetext");
        walkVal.textContent = "Drag to choose";
        setStep(0, false);
      }

      setStep(0, false);
      if (reduced) { range.value = "10"; answer("walk", 10, true); }
      const ro = new ResizeObserver(() => { if (measure()) apply(false); });
      ro.observe(wrap);
      ro.observe(card); // fonts can resize the card after mount; the field keeps clear of it
      measure();
      apply(false);

      const demoWalk = () => { range.value = "10"; walkVal.textContent = "Up to 10 min"; answer("walk", 10); };
      // preview answers, by rule: 10 min, then the neighborhood with most kitchens that close, Yes, then
      // the most common food group left (or Anything)
      const most = (arr) => { const c = {}; arr.forEach((v) => { c[v] = (c[v] || 0) + 1; }); return Object.keys(c).sort((a, b) => c[b] - c[a] || a.localeCompare(b))[0]; };
      const near = PLACES.filter((p) => p.walk <= 10);
      const demoHood = most(near.map((p) => p.hood)) || "Anywhere";
      const demoFood = most(near.filter((p) => p.hood === demoHood && p.pass && p.food !== "other").map((p) => p.food)) || "any";

      if (reduced) return { destroy() { ro.disconnect(); } };

      if (ctx.mode === "preview") {
        // index card: answer all four questions, hold, glide back to the grid, repeat
        return {
          play() {
            ctx.add(() => gsap.timeline({ repeat: -1 })
              .call(() => ctx.add(() => { reset(); apply(true); }), null, 0)
              .call(demoWalk, null, 0.7)
              .call(() => setStep(1, true), null, 2.5).call(() => answer("hood", demoHood), null, 3.0)
              .call(() => setStep(2, true), null, 4.8).call(() => answer("pass", true), null, 5.3)
              .call(() => setStep(3, true), null, 7.1).call(() => answer("food", demoFood), null, 7.6)
              .to({}, { duration: 2.6 }, 7.6));
          },
          destroy() { ro.disconnect(); if (flip) flip.kill(); },
        };
      }

      // full: the first time the field is in view, answer the first question once to show the move
      const bar = document.getElementById("bar");
      let demo = null;
      const io = new IntersectionObserver((es) => {
        if (!es.some((e) => e.isIntersecting)) return;
        io.disconnect();
        if (!touched) demo = ctx.add(() => gsap.delayedCall(0.6, () => { if (!touched) demoWalk(); }));
      }, { threshold: 0.6, rootMargin: "0px 0px -" + ((bar && bar.offsetHeight) || 64) + "px 0px" });
      io.observe(wrap);

      return {
        replay() {
          io.disconnect();
          if (demo) demo.kill();
          touched = false;
          reset();
          apply(false);
          demo = ctx.add(() => gsap.delayedCall(0.6, demoWalk));
        },
        destroy() { io.disconnect(); ro.disconnect(); if (flip) flip.kill(); },
      };
    },
  });
})();
