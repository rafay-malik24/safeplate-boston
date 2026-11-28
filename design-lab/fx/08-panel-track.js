/* 08 Panel track · after S-2K by zuji (REF-E05). One restaurant's inspection story as three visits in
   order. Desktop: a sticky screen holds a track of three full-width panels that slides
   x 0 → −(n−1)·W (ease none, scrub 1) while the section headline drifts an extra xPercent −30
   (power-out), the big dates drift ±30 % around their panels, each date rises out of a word mask as
   its panel arrives (S-2K's line-reveal CustomEase), a three-node visit line in panel 1 carries a dot
   along with the scroll (S-2K's gear diagram), and a gauge HUD reads which visit is in view.
   Phones: like the reference, the panels stack and scroll normally; a slim visit strip rides along at
   the bottom of the stage. Reduced motion: the stacked story, nothing moving. */
(function () {
  "use strict";
  const h = LAB.h;

  const PLACE = { name: "Granite Street Kitchen", hood: "South End" };
  const HEADLINE = ["Visit by", "visit."];
  const VISITS = [
    { n: "01", kind: "Routine inspection", status: "fail", date: "2026-02-11", day: 0, media: "thermometer-in-pot", line: "Walk-in cooler held food at 46°F. Two minor issues noted." },
    { n: "02", kind: "Re-inspection", status: "conditional", date: "2026-02-25", day: 14, media: "canisters-labeled", line: "Cooler repaired and logged. One storage label still missing." },
    { n: "03", kind: "Routine inspection", status: "pass", date: "2026-09-08", day: 209, media: "handwash-steel-sink", line: "No violations recorded. Back on the City's routine schedule." },
  ];
  const N = VISITS.length;
  const TICKS = 33;
  const PARALLAX = -30;    // headline xPercent (REF-E05)
  const DATE_DRIFT = 30;   // big dates: xPercent +30 → 0 → −30 as their panel crosses
  const REVEAL = 0.55;     // a date rises while its panel travels the first 55 % of the stage
  const S2K = CustomEase.create("fx08-s2k", "M0,0 C0.7,0.024 0.199,0.976 1,1"); // S-2K's authored curve
  const PARALLAX_EASE = gsap.parseEase("power2.out");
  const short = (d) => LAB.formatDate(d).split(", ")[0];
  const pad2 = (n) => String(n).padStart(2, "0");

  const CSS = `
.fx08{position:relative;height:100%;container-type:inline-size;color:var(--ink)}
.fx08-screen{position:sticky;top:0;height:var(--stage-h);overflow:hidden;background:var(--bg)}
.fx08-top{position:absolute;z-index:3;top:clamp(18px,2.8cqw,40px);left:var(--gutter);right:var(--gutter);display:flex;justify-content:space-between;align-items:baseline;gap:6px 24px;flex-wrap:wrap;pointer-events:none}
.fx08-top .lab-label:first-child{color:var(--ink)}
.fx08-top__more{display:none}
.fx08-track{position:relative;display:flex;height:100%;width:max-content;will-change:transform}
.fx08-panel{position:relative;flex:none;width:100cqw;height:100%;display:grid;grid-template-columns:repeat(12,minmax(0,1fr));grid-template-rows:auto auto auto 1fr;column-gap:clamp(12px,1.7cqw,28px);padding:calc(var(--stage-h) * .1 + 28px) var(--gutter) clamp(28px,3.6cqw,52px);border-left:1px solid var(--line)}
.fx08-panel:first-child{border-left:0}
.fx08-kind{grid-column:1/7;grid-row:1;margin:0 0 10px}
.fx08-kind span{color:var(--ink)}
.fx08-date{grid-column:1/8;grid-row:2;justify-self:start;display:flex;align-items:baseline;gap:.16em;margin:0;font-size:clamp(52px,8.2cqw,150px);color:var(--ink);white-space:nowrap;will-change:transform}
.fx08-year{font-family:var(--font-mono);font-weight:400;letter-spacing:.02em;font-size:.16em;color:var(--muted)}
.fx08-photo{margin:0;border-radius:var(--radius);overflow:hidden;background:var(--surface);min-height:0}
.fx08-photo img{width:100%;height:100%;object-fit:cover}
.fx08-info{display:grid;gap:14px;justify-items:start;align-content:start}
.fx08-st--md{display:none}
.fx08-line{margin:0;max-width:30ch;font-size:clamp(16px,1.4cqw,20px);line-height:1.4}
.fx08-head{position:absolute;left:var(--gutter);bottom:clamp(28px,3.6cqw,52px);margin:0;font-size:clamp(48px,9.2cqw,168px);color:var(--ink);white-space:nowrap;will-change:transform}
.fx08-head span{display:block;width:max-content}
.fx08-panel--0 .fx08-photo{grid-column:8/13;grid-row:1/4;height:calc(var(--stage-h) * .4)}
.fx08-panel--0 .fx08-info{grid-column:8/12;grid-row:4;margin-top:22px}
.fx08-panel--1 .fx08-photo{grid-column:1/6;grid-row:1/5;height:100%}
.fx08-panel--1 .fx08-kind,.fx08-panel--1 .fx08-date{grid-column:7/13}
.fx08-panel--1 .fx08-info{grid-column:7/11;grid-row:3;margin-top:clamp(24px,4cqw,56px)}
.fx08-panel--2 .fx08-info{grid-column:1/6;grid-row:3;margin-top:clamp(24px,4cqw,56px)}
.fx08-panel--2 .fx08-photo{grid-column:5/11;grid-row:4;align-self:end;height:calc(var(--stage-h) * .38)}
/* the visit line: three nodes, a lime fill and a dot that travels with the scroll */
.fx08-route{position:relative}
.fx08-route__rail{position:relative;height:1px;background:var(--line-strong)}
.fx08-route__fill{position:absolute;left:0;top:-.5px;width:100%;height:2px;background:var(--lime);transform-origin:0 50%;transform:scaleX(0)}
.fx08-route__node{position:absolute;top:0;width:13px;height:13px;margin:-6.5px 0 0 -6.5px;border-radius:50%;border:1.5px solid var(--line-strong);background:var(--bg)}
.fx08-route__node.is-on{border-color:var(--lime)}
.fx08-route__dot{position:absolute;top:0;left:0;width:13px;height:13px;margin:-6.5px 0 0 -6.5px;border-radius:50%;background:var(--lime);will-change:transform}
.fx08-route__lbl{position:absolute;top:40px;translate:-50% 0;white-space:nowrap}
.fx08-route__lbl:first-of-type{translate:0 0}
.fx08-route__lbl.is-last{translate:-100% 0}
.fx08-route__lbl.is-on{color:var(--ink)}
.fx08-route__gap{position:absolute;top:0;translate:-50% 0;white-space:nowrap;font-size:11px}
.fx08-panel--0 .fx08-route{grid-column:1/7;grid-row:3;align-self:start;margin:calc(var(--stage-h) * .06) 8px 0 6px;padding-top:24px;height:62px}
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
.fx08-strip{display:none}
.fx08.is-stacked .fx08-track{flex-direction:column;width:100%;height:auto}
.fx08.is-stacked .fx08-panel{width:100%;height:var(--stage-h);border-left:0;border-top:1px solid var(--line)}
.fx08.is-stacked .fx08-panel:first-child{border-top:0}
.fx08.is-flow .fx08-screen{position:relative;height:auto;overflow:visible}
.fx08.is-flow .fx08-hudwrap{display:block;position:sticky;z-index:4;bottom:calc(100svh - var(--stage-h) + 10px);height:0}
.fx08.is-reduced .fx08-hudwrap{display:none}
@container (max-width: 699px){
  .fx08-top{flex-direction:column;gap:4px}
  .fx08-top__n{display:none}
  .fx08-top__more{display:inline}
  .fx08-panel,.fx08.is-stacked .fx08-panel{display:flex;flex-direction:column;gap:10px;padding:calc(var(--stage-h) * .05 + 30px) var(--gutter) 84px}
  .fx08.is-reduced .fx08-panel{padding-bottom:30px}
  .fx08-panel--0,.fx08.is-stacked .fx08-panel--0{padding-top:calc(var(--stage-h) * .03 + 78px)}
  .fx08-head{position:relative;left:auto;bottom:auto;font-size:14cqw;white-space:normal;margin-bottom:auto;padding-bottom:8px}
  .fx08-kind{margin:0}
  .fx08-date{font-size:17cqw}
  .fx08-panel .fx08-photo{order:3;flex:1 1 0;width:100%;height:auto;max-height:calc(var(--stage-h) * .36);min-height:0}
  .fx08-panel--1 .fx08-photo{max-height:calc(var(--stage-h) * .42)}
  .fx08-info{order:4;margin:4px 0 0 !important;gap:10px}
  .fx08-st--lg{display:none}
  .fx08-st--md{display:inline-flex}
  .fx08-line{font-size:16px;max-width:30ch}
  .fx08-panel--0 .fx08-route{display:none}
  .fx08-hud{display:none}
  .fx08-strip{position:absolute;z-index:4;left:var(--gutter);right:var(--gutter);bottom:12px;display:flex;align-items:center;gap:14px;height:46px;padding:0 16px;border:1px solid var(--line-strong);border-radius:999px;background:var(--bg)}
  .fx08.is-flow .fx08-strip{bottom:0}
  .fx08-strip .fx08-route{flex:1;margin:0 8px}
  .fx08-strip__num{font-family:var(--font-mono);font-size:15px;color:var(--ink);font-variant-numeric:tabular-nums}
}`;

  function gaugeHud() {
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

  /* Three evenly spaced nodes (one per visit) with the days between them; `labels` adds the dates. */
  function route(labels) {
    const rail = h("div", { class: "fx08-route__rail" });
    const fill = h("span", { class: "fx08-route__fill" });
    const dot = h("span", { class: "fx08-route__dot" });
    const nodes = VISITS.map((v, i) => h("span", { class: "fx08-route__node", style: { left: (i / (N - 1)) * 100 + "%" } }));
    const lbls = labels ? VISITS.map((v, i) => h("span", { class: "fx08-route__lbl lab-label" + (i === N - 1 ? " is-last" : ""), style: { left: (i / (N - 1)) * 100 + "%" } }, v.n + " · " + short(v.date))) : [];
    const gaps = labels ? VISITS.slice(1).map((v, i) => h("span", { class: "fx08-route__gap lab-label", style: { left: ((i + 0.5) / (N - 1)) * 100 + "%" } }, (v.day - VISITS[i].day) + " days")) : [];
    rail.append(fill, ...nodes, dot);
    const el = h("div", { class: "fx08-route", "aria-hidden": "true" }, rail, lbls, gaps);
    return { el, rail, fill, dot, nodes, lbls };
  }

  function panel(v, i) {
    const [md, yr] = LAB.formatDate(v.date).split(", ");
    // the heading's name is the full date; the split glyphs inside are hidden from screen readers
    const date = h("h4", { class: "fx08-date lab-display", "aria-label": LAB.formatDate(v.date) }, h("span", { class: "fx08-md" }, md), " ", h("span", { class: "fx08-year" }, yr));
    const line0 = i === 0 ? route(true) : null;
    const kids = [
      i === 0 ? h("h3", { class: "fx08-head lab-display" }, h("span", null, HEADLINE[0]), " ", h("span", null, HEADLINE[1])) : null,
      h("p", { class: "fx08-kind lab-label" }, h("span", null, "Visit " + v.n), " · " + v.kind),
      date,
      line0 && line0.el,
      h("figure", { class: "fx08-photo" }, LAB.media.img(v.media, { sizes: "(max-width: 699px) 92vw, 42vw", eager: true })),
      // a large sticker on desktop, the regular one on phones (the hidden one is display:none)
      h("div", { class: "fx08-info" }, LAB.status(v.status, v.date, { size: "lg", class: "fx08-st--lg" }), LAB.status(v.status, v.date, { class: "fx08-st--md" }), h("p", { class: "fx08-line" }, v.line)),
    ];
    return { el: h("article", { class: "fx08-panel fx08-panel--" + i }, kids), date, route: line0 };
  }

  LAB.register({
    id: "08",
    slug: "panel-track",
    name: "Panel track",
    category: "scroll",
    idea: 3,
    inspiredBy: {
      site: "S-2K", designer: "zuji studio", award: "Awwwards SOTD + Developer Award", year: 2025, url: "https://s-2k.webflow.io/",
      effect: "the section pins and three full-width panels slide left, with a parallax headline, a gear diagram whose dot moves, and a scroll-progress gauge HUD; phones stack the panels",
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
      const gauge = gaugeHud();
      const stripRoute = route(false);
      const stripNum = h("span", { class: "fx08-strip__num" }, "000");
      const stripVisit = h("span", { class: "lab-label" }, "01/03");
      const strip = h("div", { class: "fx08-strip", "aria-hidden": "true" }, h("span", { class: "lab-label" }, "Day"), stripNum, stripRoute.el, stripVisit);
      const top = h("div", { class: "fx08-top" },
        h("p", { class: "lab-label" }, "Inspection story", h("span", { class: "fx08-top__more" }, " · " + N + " visits")),
        h("p", { class: "lab-label" }, PLACE.name + " · " + PLACE.hood),
        h("p", { class: "lab-label fx08-top__n" }, N + " visits · 2026"));
      const screen = h("div", { class: "fx08-screen" }, top, track, h("div", { class: "fx08-hudwrap" }, gauge.el, strip));
      const wrap = h("div", { class: "fx08" + (reduced ? " is-stacked is-flow is-reduced" : "") }, h("style", null, CSS), screen);
      root.append(wrap);

      const headline = track.querySelector(".fx08-head");
      const routes = [built[0].route, stripRoute];
      // the headline fits the left seven columns at every type option (it never reaches the right column)
      function fitHeadline() {
        headline.style.fontSize = "";
        if (wrap.clientWidth < 700) return;
        const p0 = built[0].el, cs = getComputedStyle(p0);
        const gap = parseFloat(cs.columnGap) || 0;
        const inner = p0.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
        const avail = ((inner - 11 * gap) / 12) * 7 + 6 * gap;
        const widest = Math.max(...Array.from(headline.children, (s) => s.offsetWidth));
        const fs = parseFloat(getComputedStyle(headline).fontSize);
        if (widest > avail) headline.style.fontSize = Math.floor((fs * avail) / widest) + "px";
      }
      function paintRoute(r, at) {
        const f = at / (N - 1);
        gsap.set(r.fill, { scaleX: f });
        gsap.set(r.dot, { x: f * r.rail.clientWidth });
        r.nodes.forEach((n, i) => n.classList.toggle("is-on", i <= at + 0.02));
        r.lbls.forEach((l, i) => l.classList.toggle("is-on", i === Math.round(at)));
      }

      if (reduced) {
        track.prepend(top);
        fitHeadline();
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!ctx.signal.aborted) fitHeadline(); });
        // the static story shows the whole line: every visit reached
        requestAnimationFrame(() => { if (!ctx.signal.aborted) paintRoute(routes[0], N - 1); });
        return { progress() {}, destroy() {} };
      }

      // each date rises out of a word mask as its panel arrives (S-2K line reveal, scrubbed here)
      const reveals = built.map((b, i) => {
        if (i === 0) return null;
        const split = SplitText.create(b.date.querySelector(".fx08-md"), { type: "words,chars", mask: "words", aria: "hidden" });
        return gsap.timeline({ paused: true }).fromTo(split.chars, { yPercent: 110 }, { yPercent: 0, duration: 0.9, ease: S2K, stagger: 0.035 });
      });

      let mode = "", W = 1, H = 1, travel = 0, lastOn = -1, lastVisit = -1;
      const setX = gsap.quickSetter(track, "x", "px");
      const setY = gsap.quickSetter(track, "y", "px");
      const setHead = gsap.quickSetter(headline, "xPercent");
      const setDates = built.map((b) => gsap.quickSetter(b.date, "xPercent"));
      function measure() {
        W = wrap.clientWidth || 1;
        const next = W >= 700 ? "row" : ctx.mode === "preview" ? "stack" : "flow";
        if (next !== mode) {
          mode = next;
          wrap.classList.toggle("is-stacked", mode !== "row");
          wrap.classList.toggle("is-flow", mode === "flow");
          gsap.set(track, { x: 0, y: 0 });
          gsap.set([headline, ...built.map((b) => b.date)], { xPercent: 0 });
          // the place line stays put over the sliding panels; stacked, it belongs to the first panel
          if (mode === "row") screen.prepend(top); else track.prepend(top);
        }
        fitHeadline();
        H = screen.clientHeight || 1;
        travel = mode === "row" ? (N - 1) * W : mode === "stack" ? Math.max(0, track.scrollHeight - H) : 0;
      }

      const state = { p: 0 };
      function render() {
        const p = state.p;
        const at = p * (N - 1); // which panel is in view (0 … N−1)
        if (mode === "row") {
          setX(-p * travel);
          setHead(PARALLAX * PARALLAX_EASE(p));
          setDates.forEach((set, i) => set(DATE_DRIFT * Math.max(-1, Math.min(1, i - at))));
        } else if (mode === "stack") setY(-p * travel);
        reveals.forEach((r, i) => { if (r) r.progress(Math.min(1, Math.max(0, (1 - (i - at)) / REVEAL))); });
        routes.forEach((r) => paintRoute(r, at));
        // HUD: ticks fill with the scroll; the readout snaps to the visit in view (real dates only)
        const on = Math.round(p * TICKS);
        if (on !== lastOn) { gauge.lines.forEach((l, i) => l.classList.toggle("is-on", i < on)); lastOn = on; }
        const k = Math.round(at);
        if (k !== lastVisit) {
          const day = String(VISITS[k].day).padStart(3, "0");
          gauge.num.textContent = stripNum.textContent = day;
          gauge.visit.textContent = "Visit " + pad2(k + 1) + "/" + pad2(N);
          stripVisit.textContent = pad2(k + 1) + "/" + pad2(N);
          lastVisit = k;
        }
      }

      const tl = gsap.timeline({ paused: true, onUpdate: render }).to(state, { p: 1, duration: 1, ease: "none" });
      measure();
      render();
      ctx.scrub(tl, { scrub: 1 });

      const ro = new ResizeObserver(() => { measure(); lastOn = lastVisit = -1; render(); });
      ro.observe(wrap);
      ro.observe(screen);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!ctx.signal.aborted) { measure(); render(); } });

      return {
        progress: (p) => tl.progress(p),
        destroy() { ro.disconnect(); },
      };
    },
  });
})();
