/* 13 Staircase · after S-2K by zuji (REF-E15). A sticky screen holds the previous screen (Acorn
   Street on Beacon Hill, "What's safe to eat near you") and, over it, four full-height columns on the
   accent ground (--lime-ground: deep olive with lime type in D1 dark; each leading edge a 3 px accent line).
   Scrolling, the columns rise one after another left to right (yPercent 100 → 0, power-out, stagger
   { amount 0.5 }, scrub 1 over two screens: the reference's start 'bottom bottom', end '+=200%'),
   covering the street on the way down and uncovering it on the way back up, while the street's title
   slides up out of its line masks. Each column carries its slice of the next screen, so "near you"
   arrives as a staircase: the four kitchens nearest to Acorn Street (LAB.mock.places, distances from
   their coordinates), nearest on the left, each block a step lower. Reduced motion: both screens. */
(function () {
  "use strict";
  const h = LAB.h;

  const STREET = "beacon-hill-acorn-street";
  const RISE = { duration: 0.5, ease: "power3.out", stagger: { amount: 0.5 } }; // REF-E15 column tween
  const IDEA = LAB.copy.ideas[2];
  const YOU = [42.3577, -71.07]; // Acorn Street, Beacon Hill (the photo)
  const N = 4;
  // a non-pass result never goes to a cuisine-coded name; at most one non-pass in the four
  const CUISINE = /Noodle|Dumpling|Pho|Curry|Taqueria|Sushi|Cannoli|Bagel|Slice|Oyster|Chowder|Tea Room/;
  function miles(a, b) {
    const t = Math.PI / 180, dl = (b[0] - a[0]) * t, dg = (b[1] - a[1]) * t;
    const x = Math.sin(dl / 2) ** 2 + Math.cos(a[0] * t) * Math.cos(b[0] * t) * Math.sin(dg / 2) ** 2;
    return 2 * 3958.8 * Math.asin(Math.sqrt(x));
  }
  function nearest() { // from the lab's shared mock list, so a place has the same facts in every effect
    const out = [];
    let nonPass = 0;
    const all = LAB.mock.places(360).map((pl) => Object.assign({ mi: miles(YOU, [pl.lat, pl.lng]) }, pl)).sort((a, b) => a.mi - b.mi);
    for (const pl of all) {
      if (pl.result !== "pass" && (CUISINE.test(pl.name) || nonPass)) continue;
      if (pl.result !== "pass") nonPass++;
      out.push({ d: pl.mi.toFixed(2), walk: Math.max(1, Math.ceil(pl.mi * 20)) + " min walk", name: pl.name, kind: pl.result, date: pl.inspected });
      if (out.length === N) break;
    }
    return out;
  }
  const PLACES = nearest();

  const CSS = `
.fx13{position:relative;height:100%;container-type:inline-size;color:var(--ink)}
.fx13-screen{position:sticky;top:0;height:var(--stage-h);overflow:hidden;background:var(--bg)}
.fx13-hero{position:absolute;inset:0;overflow:hidden}
.fx13-hero>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;max-width:none}
.fx13-hero__shade{position:absolute;inset:0;background:linear-gradient(180deg,color-mix(in srgb,var(--bg) 66%,transparent) 0%,transparent 22%,transparent 42%,color-mix(in srgb,var(--bg) 88%,transparent) 100%),linear-gradient(90deg,color-mix(in srgb,var(--bg) 50%,transparent) 0%,transparent 60%)}
.fx13-top{position:absolute;z-index:2;top:clamp(18px,2.8cqw,40px);left:var(--gutter);right:var(--gutter);display:flex;justify-content:space-between;align-items:baseline;gap:6px 24px;flex-wrap:wrap}
.fx13-hero .lab-label{color:var(--ink)}
.fx13-title{position:absolute;z-index:2;left:var(--gutter);bottom:clamp(26px,3.6cqw,52px);margin:0;font-size:clamp(52px,8.6cqw,164px);color:var(--ink);white-space:nowrap}
.fx13-coord{position:absolute;z-index:2;right:var(--gutter);bottom:clamp(30px,3.9cqw,58px);margin:0;text-align:right}
.fx13-cols{position:absolute;inset:0;z-index:3;pointer-events:none}
.fx13-col{position:absolute;top:0;height:100%;overflow:hidden;background:var(--lime-ground);box-shadow:inset 0 3px 0 var(--on-lime-ground);will-change:transform}
.fx13-sheet{position:absolute;top:0;height:100%;color:var(--on-lime-ground);will-change:transform}
.fx13-sheet .lab-label{color:var(--on-lime-ground)}
.fx13-rule{position:absolute;top:0;bottom:0;width:1px;background:color-mix(in srgb,var(--on-lime-ground) 16%,transparent)}
.fx13-place{position:absolute;display:grid;justify-items:start;align-content:start;gap:10px;width:calc(25% - 2 * clamp(16px,1.7cqw,28px))}
.fx13-d{display:flex;align-items:baseline;gap:.12em;margin:0 0 2px;font-size:clamp(56px,7.8cqw,146px);line-height:.86}
.fx13-d small{font-family:var(--font-mono);font-weight:400;font-size:max(13px,.15em);letter-spacing:.04em;text-transform:uppercase}
.fx13-name{margin:0;font-size:clamp(18px,1.5cqw,22px);font-weight:650;line-height:1.2}
.fx13-name{margin-bottom:4px}
.fx13-line{position:absolute;left:clamp(16px,1.7cqw,28px);bottom:clamp(26px,3.6cqw,52px);width:calc(25% - 2 * clamp(16px,1.7cqw,28px));max-width:22ch;margin:0;font-size:clamp(17px,1.4cqw,21px);line-height:1.35}
.fx13-sheet .fx13-top{position:absolute;left:var(--gutter);right:var(--gutter)}
.fx13-flow{display:grid;grid-template-rows:var(--stage-h) var(--stage-h)}
.fx13-flow>.fx13-hero,.fx13-flow>.fx13-still{position:relative;inset:auto;height:var(--stage-h)}
.fx13-still{background:var(--lime-ground);overflow:hidden}
.fx13-still>.fx13-sheet{width:100%}
@container (max-width: 699px){
  .fx13-title{font-size:11.6cqw;bottom:calc(var(--gutter) + 34px)}
  .fx13-coord{left:var(--gutter);right:auto;bottom:var(--gutter);text-align:left}
  .fx13-sheet .fx13-top{top:calc(clamp(18px,2.8cqw,40px) + 28px)}
  .fx13-sheet .fx13-top .lab-label:last-child{display:none}
  .fx13-rule{display:none}
  .fx13-place{left:var(--gutter) !important;right:var(--gutter);width:auto;grid-template-columns:auto minmax(0,1fr);grid-template-rows:auto auto auto;column-gap:16px;row-gap:4px;padding-top:12px;border-top:1px solid color-mix(in srgb,var(--on-lime-ground) 18%,transparent)}
  .fx13-d{grid-row:1/4;font-size:15cqw;margin:0;flex-direction:column;align-items:flex-start;gap:4px}
  .fx13-d small{font-size:11px}
  .fx13-place>.lab-label{grid-column:2;grid-row:2}
  .fx13-name{grid-column:2;grid-row:1;font-size:17px;margin:0}
  .fx13-place .lab-status{grid-column:2;justify-self:start;margin-top:4px}
  .fx13-line{left:var(--gutter);right:var(--gutter);width:auto;max-width:30ch;bottom:var(--gutter);font-size:16px}
}`;

  function hero() {
    const title = h("h3", { class: "fx13-title lab-display" }, "What's safe to", h("br"), "eat near you");
    const el = h("div", { class: "fx13-hero" },
      LAB.media.img(STREET, { sizes: "100vw", eager: true }),
      h("div", { class: "fx13-hero__shade", "aria-hidden": "true" }),
      h("div", { class: "fx13-top" }, h("p", { class: "lab-label" }, IDEA.short), h("p", { class: "lab-label" }, "Beacon Hill · Boston")),
      title,
      h("p", { class: "fx13-coord lab-label", "aria-hidden": "true" }, "42.3577° N · 71.0700° W"));
    return { el, title };
  }

  /* The "near you" screen. `real` = the copy screen readers get; the others are visual slices. */
  function sheet(real) {
    const kids = [
      h("div", { class: "fx13-top" }, h("p", { class: "lab-label" }, "Near you · Beacon Hill"), h("p", { class: "lab-label" }, "Latest results · as of " + LAB.copy.asOf)),
      [1, 2, 3].map((k) => h("div", { class: "fx13-rule", "aria-hidden": "true", style: { left: k * 25 + "%" } })),
      h(real ? "ol" : "div", { class: "fx13-places", style: { margin: "0", padding: "0", listStyle: "none" } },
        PLACES.map((pl, i) => h(real ? "li" : "div", { class: "fx13-place", style: { "--i": String(i) } },
          h("p", { class: "fx13-d lab-display" }, pl.d, h("small", null, "mi")),
          h("p", { class: "lab-label" }, pl.walk),
          h("h4", { class: "fx13-name" }, pl.name),
          LAB.status(pl.kind, pl.date)))),
      h("p", { class: "fx13-line" }, IDEA.line),
    ];
    const el = h("div", { class: "fx13-sheet" }, kids);
    if (!real) { el.setAttribute("aria-hidden", "true"); el.inert = true; }
    return el;
  }

  /* Place blocks step down column by column (desktop); stacked rows on phones. */
  function layoutSheet(el, W, H) {
    const narrow = W < 700;
    const pad = Math.max(16, Math.min(28, W * 0.017));
    el.querySelectorAll(".fx13-place").forEach((p, i) => {
      if (narrow) { p.style.left = ""; p.style.top = Math.round(H * (0.13 + i * 0.165)) + "px"; }
      else { p.style.left = Math.round((i * W) / N + pad) + "px"; p.style.top = Math.round(H * (0.15 + i * 0.105)) + "px"; }
    });
  }

  LAB.register({
    id: "13",
    slug: "staircase",
    name: "Staircase",
    category: "scroll",
    idea: 2,
    inspiredBy: {
      site: "S-2K", designer: "zuji studio", award: "Awwwards SOTD + Developer Award", year: 2025, url: "https://s-2k.webflow.io/",
      effect: "four full-height columns rise one after another, left to right, over the previous screen; scrolling back uncovers it",
      measured: "columns yPercent 100 → 0, power-out, stagger { amount: 0.5 } in DOM order, start 'bottom bottom', end '+=200%', scrub 1 (column starts ≈ 0 / 400 / 650 / 900 px of 1,800); hero title chars slide up out of line masks meanwhile",
    },
    scroll: true,
    frame: "page",
    height: 3,
    reducedHeight: 2,
    previewDuration: 3.6,
    mount(root, ctx) {
      const hr = hero();
      if (ctx.reducedMotion) {
        const still = sheet(true);
        const wrap = h("div", { class: "fx13" }, h("style", null, CSS), h("div", { class: "fx13-flow" }, hr.el, h("div", { class: "fx13-still" }, still)));
        root.append(wrap);
        const ro = new ResizeObserver(() => layoutSheet(still, wrap.clientWidth || 1, still.clientHeight || 1));
        ro.observe(wrap);
        return { progress() {}, destroy() { ro.disconnect(); } };
      }

      const sheets = [], cols = [];
      for (let i = 0; i < N; i++) {
        const s = sheet(i === 0);
        sheets.push(s);
        cols.push(h("div", { class: "fx13-col" }, s));
      }
      const screen = h("div", { class: "fx13-screen" }, hr.el, h("div", { class: "fx13-cols" }, cols));
      const wrap = h("div", { class: "fx13" }, h("style", null, CSS), screen);
      root.append(wrap);

      // the street's title leaves upward through its line masks as the columns arrive
      const split = SplitText.create(hr.title, { type: "lines,words,chars", mask: "lines", aria: "auto" });
      gsap.set(cols, { yPercent: 100 }); // a staggered fromTo only pre-renders its first target
      // phones: rows would be cut into 97 px slices, so each slice counter-moves and the rising
      // columns become windows onto a still screen; desktop slices ride up with their column
      let hold = 0;
      const setSheet = sheets.map((sh) => gsap.quickSetter(sh, "yPercent"));
      const sync = () => { if (hold) cols.forEach((c, i) => setSheet[i](-hold * gsap.getProperty(c, "yPercent"))); };
      const tl = gsap.timeline({ paused: true, onUpdate: sync })
        .fromTo(cols, { yPercent: 100 }, { yPercent: 0, ...RISE }, 0)
        .to(split.chars, { yPercent: -112, duration: 0.34, ease: "power2.in", stagger: { amount: 0.22 } }, 0.04);
      ctx.scrub(tl, { scrub: 1 });

      // integer column edges (no hairline seams), each sheet shifted so the slices line up at rest
      function measure() {
        const W = screen.clientWidth || 1, H = screen.clientHeight || 1;
        hold = W < 700 ? 1 : 0;
        if (!hold) setSheet.forEach((set) => set(0));
        let x = 0;
        cols.forEach((c, i) => {
          const next = Math.round(((i + 1) * W) / N);
          c.style.left = x + "px";
          c.style.width = next - x + "px";
          sheets[i].style.width = W + "px";
          sheets[i].style.left = -x + "px";
          layoutSheet(sheets[i], W, H);
          x = next;
        });
        sync();
      }
      measure();
      const ro = new ResizeObserver(measure);
      ro.observe(screen);

      return { progress: (p) => tl.progress(p), destroy() { ro.disconnect(); } };
    },
  });
})();
