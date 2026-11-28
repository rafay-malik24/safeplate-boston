/* 08 Panel track · after S-2K by zuji (REF-E05). One restaurant's inspection story as three visits in
   order. Desktop: a sticky screen holds a track of three full-width panels that slides
   x 0 → −(n−1)·W (ease none, scrub 1) while the section headline drifts an extra xPercent −30
   (power-out), each visit's date rises out of a word mask as its panel arrives (S-2K's line-reveal
   CustomEase), and a gauge HUD turns the scroll into "days since the first visit". Phones: like the
   reference, the panels stack and scroll normally; the HUD rides along (sticky) and still reads the
   scroll. Reduced motion: the stacked story with no HUD and nothing moving. */
(function () {
  "use strict";
  const h = LAB.h;

  const PLACE = { name: "Copper Dumpling Room", hood: "Chinatown" };
  const VISITS = [
    { n: "01", kind: "Routine inspection", status: "fail", date: "2026-02-11", day: 0, media: "thermometer-in-pot", line: "Walk-in cooler held food at 46°F. Two minor issues noted." },
    { n: "02", kind: "Re-inspection", status: "conditional", date: "2026-02-25", day: 14, media: "canisters-labeled", line: "Cooler repaired and logged. One storage label still missing." },
    { n: "03", kind: "Routine inspection", status: "pass", date: "2026-09-08", day: 209, media: "handwash-steel-sink", line: "No violations recorded. Back on the City's routine schedule." },
  ];
  const N = VISITS.length;
  const TICKS = 33;
  const PARALLAX = -30; // headline xPercent (REF-E05)
  const REVEAL = 0.55;  // a date rises while its panel travels the first 55 % of the stage
  const S2K = CustomEase.create("fx08-s2k", "M0,0 C0.7,0.024 0.199,0.976 1,1"); // S-2K's authored curve
  const PARALLAX_EASE = gsap.parseEase("power2.out");

  const CSS = `
.fx08{position:relative;height:100%;container-type:inline-size;color:var(--ink)}
.fx08-screen{position:sticky;top:0;height:var(--stage-h);overflow:hidden;background:var(--bg)}
.fx08-top{position:absolute;z-index:3;top:clamp(18px,2.8cqw,40px);left:var(--gutter);right:var(--gutter);display:flex;justify-content:space-between;align-items:baseline;gap:6px 24px;flex-wrap:wrap;pointer-events:none}
.fx08-top .lab-label:first-child{color:var(--ink)}
.fx08-track{position:relative;display:flex;height:100%;width:max-content;will-change:transform}
.fx08-panel{position:relative;flex:none;width:100cqw;height:100%;display:grid;grid-template-columns:repeat(12,minmax(0,1fr));grid-template-rows:auto auto auto 1fr;column-gap:clamp(12px,1.7cqw,28px);padding:calc(var(--stage-h) * .1 + 28px) var(--gutter) clamp(28px,3.6cqw,52px);border-left:1px solid var(--line)}
.fx08-panel:first-child{border-left:0}
.fx08-kind{grid-column:1/7;grid-row:1;margin:0 0 10px}
.fx08-kind span{color:var(--ink)}
.fx08-date{grid-column:1/8;grid-row:2;justify-self:start;display:flex;align-items:baseline;gap:.16em;margin:0;font-size:clamp(52px,8.2cqw,150px);color:var(--ink);white-space:nowrap}
.fx08-year{font-family:var(--font-mono);font-weight:400;letter-spacing:.02em;font-size:.16em;color:var(--muted)}
.fx08-photo{margin:0;border-radius:var(--radius);overflow:hidden;background:var(--surface);min-height:0}
.fx08-photo img{width:100%;height:100%;object-fit:cover}
.fx08-info{display:grid;gap:14px;justify-items:start;align-content:start}
.fx08-line{margin:0;max-width:30ch;font-size:clamp(16px,1.4cqw,20px);line-height:1.4}
.fx08-head{position:absolute;left:var(--gutter);bottom:clamp(28px,3.6cqw,52px);margin:0;font-size:clamp(48px,9.2cqw,168px);color:var(--ink);white-space:nowrap;will-change:transform}
.fx08-head span{display:block}
.fx08-panel--0 .fx08-photo{grid-column:8/13;grid-row:1/4;height:calc(var(--stage-h) * .4)}
.fx08-panel--0 .fx08-info{grid-column:8/12;grid-row:4;margin-top:22px}
.fx08-panel--1 .fx08-photo{grid-column:1/6;grid-row:1/5;height:100%}
.fx08-panel--1 .fx08-kind,.fx08-panel--1 .fx08-date{grid-column:7/13}
.fx08-panel--1 .fx08-info{grid-column:7/11;grid-row:3;margin-top:clamp(24px,4cqw,56px)}
.fx08-panel--2 .fx08-info{grid-column:1/6;grid-row:3;margin-top:clamp(24px,4cqw,56px)}
.fx08-panel--2 .fx08-photo{grid-column:5/11;grid-row:4;align-self:end;height:calc(var(--stage-h) * .38)}
.fx08-hudwrap{display:contents}
.fx08-hud{position:absolute;z-index:4;right:var(--gutter);bottom:clamp(18px,2.6cqw,36px);width:clamp(112px,9.4cqw,140px);aspect-ratio:1;border-radius:50%;background:var(--bg);display:grid;place-items:center}
.fx08-hud svg{position:absolute;inset:0;width:100%;height:100%}
.fx08-hud line{stroke:var(--line-strong);stroke-width:2.2;stroke-linecap:round}
.fx08-hud line.is-major{stroke-width:3}
.fx08-hud line.is-on{stroke:var(--lime)}
.fx08-hud__read{display:grid;justify-items:center;gap:3px;margin-top:-4%}
.fx08-hud__num{font-family:var(--font-mono);font-size:clamp(24px,2.2cqw,32px);line-height:1;color:var(--ink);font-variant-numeric:tabular-nums}
.fx08-hud__read .lab-label{font-size:10px}
.fx08-hud__visit{position:absolute;bottom:8%;font-size:10px}
.fx08.is-stacked .fx08-track{flex-direction:column;width:100%;height:auto}
.fx08.is-stacked .fx08-panel{width:100%;height:var(--stage-h);border-left:0;border-top:1px solid var(--line)}
.fx08.is-stacked .fx08-panel:first-child{border-top:0}
.fx08.is-flow .fx08-screen{position:relative;height:auto;overflow:visible}
.fx08.is-flow .fx08-hudwrap{display:block;position:sticky;z-index:4;bottom:calc(100svh - var(--stage-h) + 14px);height:0}
.fx08.is-flow .fx08-hud{bottom:0}
.fx08.is-reduced .fx08-hudwrap{display:none}
@container (max-width: 699px){
  .fx08-panel,.fx08.is-stacked .fx08-panel{display:flex;flex-direction:column;gap:10px;padding:calc(var(--stage-h) * .06 + 30px) var(--gutter) 26px}
  .fx08-panel--0{padding-top:calc(var(--stage-h) * .06 + 48px)}
  .fx08-head{position:relative;left:auto;bottom:auto;font-size:13cqw;white-space:normal;margin-bottom:auto;padding-bottom:10px}
  .fx08-kind{margin:0}
  .fx08-date{font-size:17cqw}
  .fx08-panel .fx08-photo{order:3;flex:1 1 0;width:100%;height:auto;max-height:calc(var(--stage-h) * .36);min-height:60px}
  .fx08-panel--1 .fx08-photo{max-height:calc(var(--stage-h) * .44)}
  .fx08-info{order:4;margin:4px 0 0 !important;gap:10px}
  .fx08-info .lab-status{transform-origin:0 50%;scale:.84}
  .fx08-panel:not(.fx08-panel--0) .fx08-info{padding-right:0}
  .fx08-line{font-size:16px;max-width:24ch}
  .fx08-hud{width:104px;right:var(--gutter)}
}`;

  function hud() {
    const lines = [];
    const svg = h("svg:svg", { viewBox: "0 0 120 120", "aria-hidden": "true" });
    for (let i = 0; i < TICKS; i++) {
      const a = ((135 + (270 * i) / (TICKS - 1)) * Math.PI) / 180;
      const major = i % 8 === 0;
      const r0 = major ? 43 : 47, r1 = 55;
      const l = h("svg:line", { x1: (60 + r0 * Math.cos(a)).toFixed(2), y1: (60 + r0 * Math.sin(a)).toFixed(2), x2: (60 + r1 * Math.cos(a)).toFixed(2), y2: (60 + r1 * Math.sin(a)).toFixed(2), class: major ? "is-major" : null });
      lines.push(l);
      svg.append(l);
    }
    const num = h("span", { class: "fx08-hud__num" }, "000");
    const visit = h("span", { class: "fx08-hud__visit lab-label" }, "Visit 01/03");
    const el = h("div", { class: "fx08-hud", "aria-hidden": "true" }, svg, h("div", { class: "fx08-hud__read" }, h("span", { class: "lab-label" }, "Day"), num), visit);
    return { el, lines, num, visit };
  }

  function panel(v, i) {
    const [md, yr] = LAB.formatDate(v.date).split(", ");
    // the heading's name is the full date; the split glyphs inside are hidden from screen readers
    const date = h("h4", { class: "fx08-date lab-display", "aria-label": LAB.formatDate(v.date) }, h("span", { class: "fx08-md" }, md), " ", h("span", { class: "fx08-year" }, yr));
    const kids = [
      i === 0 ? h("h3", { class: "fx08-head lab-display" }, h("span", null, "Every kitchen"), " ", h("span", null, "has a story.")) : null,
      h("p", { class: "fx08-kind lab-label" }, h("span", null, "Visit " + v.n), " · " + v.kind),
      date,
      h("figure", { class: "fx08-photo" }, LAB.media.img(v.media, { sizes: "(max-width: 699px) 92vw, 42vw", eager: true })),
      h("div", { class: "fx08-info" }, LAB.status(v.status, v.date, { size: "lg" }), h("p", { class: "fx08-line" }, v.line)),
    ];
    return { el: h("article", { class: "fx08-panel fx08-panel--" + i }, kids), date };
  }

  LAB.register({
    id: "08",
    slug: "panel-track",
    name: "Panel track",
    category: "scroll",
    idea: 3,
    inspiredBy: {
      site: "S-2K (Honda S2000 tribute)", designer: "zuji studio", award: "Awwwards SOTD + Developer Award", year: 2025, url: "https://s-2k.webflow.io/",
      effect: "the section pins and three full-width panels slide left, with a parallax headline and a scroll-progress gauge HUD; phones stack the panels",
      measured: "track x 0 → −(n−1)·W, ease none, scrub 1; headline xPercent → −30, power-out; line reveals yPercent with CustomEase M0,0 C0.7,0.024 0.199,0.976 1,1; reference pin 3.55 px of track per scrolled px (here ≈ 1.7, the adapt note's readable range)",
    },
    scroll: true,
    frame: "page",
    height: 3,
    reducedHeight: 3,
    previewDuration: 4,
    mount(root, ctx) {
      const reduced = ctx.reducedMotion;
      const built = VISITS.map(panel);
      const track = h("div", { class: "fx08-track" }, built.map((b) => b.el));
      const gauge = hud();
      const top = h("div", { class: "fx08-top" },
        h("p", { class: "lab-label" }, "Inspection story"),
        h("p", { class: "lab-label" }, PLACE.name + " · " + PLACE.hood),
        h("p", { class: "lab-label" }, N + " visits · 2026"));
      const screen = h("div", { class: "fx08-screen" }, top,
        track,
        h("div", { class: "fx08-hudwrap" }, gauge.el));
      const wrap = h("div", { class: "fx08" + (reduced ? " is-stacked is-flow is-reduced" : "") }, h("style", null, CSS), screen);
      root.append(wrap);
      if (reduced) track.prepend(top);
      if (reduced) return { progress() {}, destroy() {} };

      const headline = track.querySelector(".fx08-head");
      // each date rises out of a word mask as its panel arrives (S-2K line reveal, scrubbed here)
      const reveals = built.map((b, i) => {
        if (i === 0) return null;
        const split = SplitText.create(b.date.querySelector(".fx08-md"), { type: "words,chars", mask: "words", aria: "hidden" });
        return gsap.timeline({ paused: true }).fromTo(split.chars, { yPercent: 110 }, { yPercent: 0, duration: 0.9, ease: S2K, stagger: 0.035 });
      });

      let mode = "row", W = 1, H = 1, travel = 0, lastOn = -1, lastDay = -1, lastVisit = -1;
      const setX = gsap.quickSetter(track, "x", "px");
      const setY = gsap.quickSetter(track, "y", "px");
      const setHead = gsap.quickSetter(headline, "xPercent");
      function measure() {
        W = wrap.clientWidth || 1;
        const narrow = W < 700;
        const next = !narrow ? "row" : ctx.mode === "preview" ? "stack" : "flow";
        if (next !== mode) {
          mode = next;
          wrap.classList.toggle("is-stacked", mode !== "row");
          wrap.classList.toggle("is-flow", mode === "flow");
          gsap.set(track, { x: 0, y: 0 });
          // the place line stays put over the sliding panels; stacked, it belongs to the first panel
          if (mode === "row") screen.prepend(top); else track.prepend(top);
          gsap.set(headline, { xPercent: 0 });
        }
        H = screen.clientHeight || 1;
        travel = mode === "row" ? (N - 1) * W : mode === "stack" ? Math.max(0, track.scrollHeight - H) : 0;
      }

      const state = { p: 0 };
      function render() {
        const p = state.p;
        if (mode === "row") { setX(-p * travel); setHead(PARALLAX * PARALLAX_EASE(p)); }
        else if (mode === "stack") setY(-p * travel);
        const at = p * (N - 1); // which panel is in view (0 … N−1)
        reveals.forEach((r, i) => { if (r) r.progress(Math.min(1, Math.max(0, (1 - (i - at)) / REVEAL))); });
        // HUD: ticks fill with the scroll; the readout counts days since the first visit
        const on = Math.round(p * TICKS);
        if (on !== lastOn) { gauge.lines.forEach((l, i) => l.classList.toggle("is-on", i < on)); lastOn = on; }
        const k = Math.min(N - 2, Math.floor(at)), f = at - k;
        const day = Math.round(VISITS[k].day + (VISITS[k + 1].day - VISITS[k].day) * f);
        if (day !== lastDay) { gauge.num.textContent = String(day).padStart(3, "0"); lastDay = day; }
        const visit = Math.round(at) + 1;
        if (visit !== lastVisit) { gauge.visit.textContent = "Visit " + String(visit).padStart(2, "0") + "/" + String(N).padStart(2, "0"); lastVisit = visit; }
      }

      const tl = gsap.timeline({ paused: true, onUpdate: render }).to(state, { p: 1, duration: 1, ease: "none" });
      mode = "";
      measure();
      render();
      ctx.scrub(tl, { scrub: 1 });

      const ro = new ResizeObserver(() => { measure(); lastOn = lastDay = lastVisit = -1; render(); });
      ro.observe(wrap);
      ro.observe(screen);

      return {
        progress: (p) => tl.progress(p),
        destroy() { ro.disconnect(); },
      };
    },
  });
})();
