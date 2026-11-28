/* 20 Beeswarm · after ProPublica's Chicken Checker, "How this plant compares" (REF-BF7a). One kitchen
   against every other Boston kitchen on a shared 0–100 risk axis: a beeswarm of 412 dots, a labelled
   city median, the kitchen in focus as a large outlined marker with its value hanging under it, and a
   plain-language verdict chip inside the sentence above ("fewer violations than most").
   Motion the reference lacks (its own record suggests it): the swarm assembles left → right in
   40 ms groups, each dot spreading out of the axis line; then the dots of kitchens with more
   violations than the focus light up from the marker outward. Switching the focus (buttons) glides
   the marker to the new kitchen on ProPublica's measured tab curve (965 ms, cubic-bezier(0.363,
   0.044, 0.641, 0.972)); the lit/unlit boundary travels with it, so the comparison redraws itself as
   it moves, and the value and shares count along. Text summary in a polite live region.
   Reduced motion: the finished chart; switching is instant. Mock data, as of Nov 2026. */
(function () {
  "use strict";
  const h = LAB.h;

  const E_REF = CustomEase.create("fx20-tab", "M0,0 C0.363,0.044 0.641,0.972 1,1"); // REF-BF7a tab slide
  const GLIDE = 0.965;   // s, REF-BF7a
  const GROUP = 0.04;    // s between entrance groups (adapt note: ~40 ms)
  const BIN = 4;         // score units per entrance group
  const DOT_IN = 0.45;   // s per dot (adapt note: 300–500 ms entrance)
  const N = 412;
  const FOCUS = [ // fictional kitchens; latest result dated
    { name: "Marigold Bakery", hood: "South End", score: 9, visits: 5, kind: "pass", date: "2026-10-29" },
    { name: "Harbor Pho", hood: "Chinatown", score: null, visits: 7, kind: "pass", date: "2026-11-12" }, // null = city median
    { name: "Lantern Dumpling Room", hood: "Back Bay", score: 44, visits: 6, kind: "conditional", date: "2026-11-03" },
    { name: "Copper Oyster Bar", hood: "Seaport", score: 58, visits: 8, kind: "fail", date: "2026-11-18" },
  ];

  /* the city: a right-skewed spread of risk scores (gamma-like), seeded */
  const rand = LAB.mock.rng(2026);
  const scores = [];
  for (let i = 0; i < N - FOCUS.length; i++) {
    let g = 0;
    for (let k = 0; k < 3; k++) g -= Math.log(1 - rand());
    scores.push(Math.max(1, Math.min(97, Math.round(4 + g * 7.4))));
  }
  const sortedOthers = scores.slice().sort((a, b) => a - b);
  const MEDIAN = sortedOthers[Math.floor(sortedOthers.length / 2)];
  FOCUS.forEach((f) => { if (f.score == null) f.score = MEDIAN; });
  const DOTS = scores.map((s) => ({ s, jit: (rand() - 0.5) * 0.7 })).concat(FOCUS.map((f, i) => ({ s: f.score, jit: 0, focus: i })));
  DOTS.sort((a, b) => a.s + a.jit - (b.s + b.jit));
  DOTS.forEach((d, i) => { d.i = i; if (d.focus != null) FOCUS[d.focus].dot = d; });

  function share(score) {
    let more = 0, fewer = 0;
    for (const d of DOTS) { if (d.focus != null && FOCUS[d.focus].score === score && d.s === score) continue; if (d.s > score) more++; else if (d.s < score) fewer++; }
    const n = DOTS.length - 1;
    return { more: Math.round((more / n) * 100), fewer: Math.round((fewer / n) * 100) };
  }
  FOCUS.forEach((f) => {
    f.share = share(f.score);
    f.verdict = f.score < MEDIAN * 0.8 ? "fewer violations than most" : f.score > MEDIAN * 1.2 ? "more violations than most" : "about as many violations as most";
  });

  const CSS = `
.fx20{position:relative;container-type:inline-size;color:var(--ink);min-height:var(--stage-h)}
.fx20-in{height:max(var(--stage-h),660px);display:grid;grid-template-rows:auto auto auto minmax(0,1fr);gap:clamp(16px,1.9cqw,26px);padding:clamp(26px,3cqw,44px) var(--gutter) clamp(18px,2cqw,28px)}
.fx20-top{display:flex;justify-content:space-between;align-items:baseline;gap:6px 24px;flex-wrap:wrap;margin:0}
.fx20-top .lab-label:first-child{color:var(--ink)}
.fx20-say{margin:0;max-width:30ch;font-size:clamp(30px,4.3cqw,66px);text-wrap:balance}
.fx20-name,.fx20-chip{transition:opacity .2s}
.fx20-chip{padding:0 .14em .02em;margin:0 .02em;border-radius:.14em;background:var(--lime);color:var(--on-lime);-webkit-box-decoration-break:clone;box-decoration-break:clone}
.fx20.is-swap .fx20-name,.fx20.is-swap .fx20-chip{opacity:0}
.fx20-ctrl{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px 24px}
.fx20-btns{display:flex;flex-wrap:wrap;gap:8px}
.fx20-btn{min-height:44px;padding:0 18px;border-radius:999px;border:1px solid var(--line-strong);background:transparent;color:var(--ink);font-size:15px;font-weight:600;cursor:pointer;transition:background-color .3s,color .3s,border-color .3s}
.fx20-btn:hover{border-color:var(--lime)}
.fx20-btn[aria-pressed="true"]{background:var(--ink);border-color:var(--ink);color:var(--on-lime)}
.fx20-latest{display:flex;align-items:center;gap:12px;margin:0}
.fx20-chart{position:relative;min-height:0}
.fx20-chart svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.fx20-dot{fill:var(--line-strong);transition:fill .22s}
.fx20-dot.is-more{fill:var(--lime)}
.fx20-med{stroke:var(--ink);stroke-width:1.5}
.fx20-axis{stroke:var(--line-strong);stroke-width:1}
.fx20-tick{stroke:var(--line-strong);stroke-width:1}
.fx20-t{font-family:var(--font-mono);font-size:11px;letter-spacing:.06em;fill:var(--muted);text-anchor:middle}
.fx20-lead{stroke:var(--ink);stroke-width:1}
.fx20-mk-halo{fill:var(--bg);opacity:.88}
.fx20-mk-ring{fill:none;stroke:var(--ink);stroke-width:2}
.fx20-mk-dot{fill:var(--lime);stroke:var(--bg);stroke-width:3.5}
.fx20-medlbl{position:absolute;top:0;left:0;white-space:nowrap;color:var(--ink)}
.fx20-medlbl b{font-family:var(--font-mono);font-weight:400}
.fx20-val{position:absolute;top:0;left:0;display:flex;align-items:flex-start;gap:12px;white-space:nowrap;padding-block:4px 6px;background:var(--bg)}
.fx20-val.is-right{flex-direction:row-reverse;text-align:right}
.fx20-val b{font-family:var(--font-display);font-weight:var(--display-weight);letter-spacing:var(--display-tracking);font-size:clamp(40px,3.6cqw,56px);line-height:.8;color:var(--lime);font-variant-numeric:tabular-nums}
.fx20-val .lab-label{display:grid;gap:3px;padding-top:2px}
.fx20-val .lab-label span:first-child{color:var(--ink)}
.fx20-key{position:absolute;top:0;right:0;display:grid;gap:6px;margin:0;padding:0;list-style:none;text-align:right}
.fx20-key li{display:flex;align-items:center;justify-content:flex-end;gap:8px}
.fx20-key i{width:9px;height:9px;border-radius:50%;flex:none}
.fx20-key li:first-child i{background:var(--lime)}
.fx20-key li:last-child i{background:var(--line-strong)}
.fx20-key b{font-family:var(--font-mono);font-weight:400;color:var(--ink);font-variant-numeric:tabular-nums}
.fx20-cap{position:absolute;bottom:0;margin:0;white-space:nowrap}
.fx20-cap--l{left:0}.fx20-cap--r{right:0}
@container (max-width: 699px){
  .fx20-in{height:auto;min-height:var(--stage-h);grid-template-rows:none;gap:16px;padding:26px var(--gutter) 24px}
  .fx20-top{flex-direction:column;gap:4px}
  .fx20-say{font-size:8.2cqw;max-width:none}
  .fx20-btns{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));width:100%}
  .fx20-btn{padding:6px 12px;font-size:14px;line-height:1.2;text-align:left}
  .fx20-chart{height:430px}
  .fx20-key{left:0;right:auto;text-align:left}
  .fx20-key li{justify-content:flex-start}
  .fx20-val b{font-size:40px}
  .fx20.is-pv .fx20-top,.fx20.is-pv .fx20-latest{display:none}
  .fx20.is-pv .fx20-in{gap:12px;padding-top:18px}
  .fx20.is-pv .fx20-chart{height:300px}
}
@container (max-width: 380px){ .fx20-cap span{display:none} }`;

  LAB.register({
    id: "20",
    slug: "beeswarm",
    name: "Beeswarm",
    category: "data",
    idea: 3,
    inspiredBy: {
      site: "ProPublica · Chicken Checker", designer: "ProPublica news apps", award: "Sigma Awards", year: 2022, url: "https://projects.propublica.org/chicken/",
      effect: "one facility against all others: beeswarm on a shared 0–100 axis, labelled median line, outlined focus dot with its value, verdict chip in the sentence above",
      measured: "tab slide 965 ms, cubic-bezier(0.363, 0.044, 0.641, 0.972) (t50 491 ms), reused for the focus glide; ~435 dots in a 628 × 330 column; the chart itself is static, so the entrance (40 ms groups, 300–500 ms per dot) is the record's suggested addition",
    },
    scroll: false,
    frame: "page",
    height: 1,
    mount(root, ctx) {
      const reduced = ctx.reducedMotion;
      let cur = 0;

      /* ---- DOM ---- */
      const nameEl = h("span", { class: "fx20-name" }, FOCUS[0].name);
      const chipEl = h("mark", { class: "fx20-chip" }, FOCUS[0].verdict);
      const say = h("p", { class: "fx20-say lab-display" }, nameEl, " had ", chipEl, " Boston kitchens.");
      const live = h("p", { class: "sr-only", "aria-live": "polite" });
      const btns = FOCUS.map((f, i) => h("button", { type: "button", class: "fx20-btn", "aria-pressed": i === 0 ? "true" : "false", onclick: () => focus(i, true) }, f.name));
      const latest = h("p", { class: "fx20-latest" }, h("span", { class: "lab-label" }, "Latest inspection"), h("span", { class: "fx20-st" }));
      const svg = h("svg:svg", { "aria-hidden": "true", focusable: "false" });
      const medLbl = h("p", { class: "fx20-medlbl lab-label" }, "City median ", h("b", null, String(MEDIAN)));
      const valNum = h("b", null, String(FOCUS[0].score));
      const valSub = h("span", null, "");
      const val = h("div", { class: "fx20-val", "aria-hidden": "true" }, valNum, h("span", { class: "lab-label" }, h("span", null, "risk score"), valSub));
      const keyMore = h("b", null, "0%"), keyFewer = h("b", null, "0%");
      const key = h("ul", { class: "fx20-key lab-label", "aria-hidden": "true" },
        h("li", null, h("i"), h("span", null, keyMore, " had more violations")),
        h("li", null, h("i"), h("span", null, keyFewer, " had fewer")));
      const chart = h("div", { class: "fx20-chart" }, svg, medLbl, key, val,
        h("p", { class: "fx20-cap fx20-cap--l lab-label", "aria-hidden": "true" }, "← fewer", h("span", null, " violations")),
        h("p", { class: "fx20-cap fx20-cap--r lab-label", "aria-hidden": "true" }, "more", h("span", null, " violations"), " →"));
      const wrap = h("div", { class: "fx20" + (ctx.mode === "preview" ? " is-pv" : "") }, h("style", null, CSS),
        h("div", { class: "fx20-in" },
          h("p", { class: "fx20-top" }, h("span", { class: "lab-label" }, "How this kitchen compares"), h("span", { class: "lab-label" }, N + " Boston kitchens · risk score 0–100, lower is better · as of " + LAB.copy.asOf)),
          h("div", null, say, live),
          h("div", { class: "fx20-ctrl" }, h("div", { class: "fx20-btns", role: "group", "aria-label": "Kitchen in focus" }, btns), latest),
          chart));
      root.append(wrap);

      /* ---- geometry (rebuilt on resize) ---- */
      let G = null;
      const dotEls = [];
      let mkG = null, lead = null;
      function layout() {
        const W = chart.clientWidth, H = chart.clientHeight;
        if (W < 120 || H < 160 || (G && G.W === W && G.H === H)) return;
        if (intro && intro.isActive()) intro.progress(1);
        const narrow = W < 600;
        const topPad = narrow ? 64 : 40;            // median label (+ key on phones)
        const valZone = narrow ? 70 : 78;           // value label under the swarm
        const axisZone = 52;                        // ticks + captions
        const pad = narrow ? 14 : 20;
        const x = (s) => pad + ((W - 2 * pad) * s) / 100;
        const hMax = H - topPad - valZone - axisZone;
        let r = Math.max(2.2, Math.min(7, W / 190)), placed = null, ext = 0;
        for (let k = 0; k < 14; k++) {
          ({ placed, ext } = swarm(x, r));
          if (2 * (ext + r) <= hMax || r <= 1.6) break;
          r *= 0.92;
        }
        const swarmH = Math.min(hMax, 2 * (ext + r));
        const y0 = topPad + swarmH / 2 + (hMax - swarmH) / 2;
        const base = topPad + hMax + valZone;
        G = { W, H, x, r, y0, base, topPad, hMax, narrow, placed, valTop: topPad + hMax / 2 + swarmH / 2 + 14 };

        // build SVG
        const kids = [];
        kids.push(h("svg:line", { class: "fx20-med", x1: x(MEDIAN).toFixed(1), x2: x(MEDIAN).toFixed(1), y1: String(topPad - 22), y2: base.toFixed(1) }));
        dotEls.length = 0;
        const dg = h("svg:g", null);
        DOTS.forEach((d, i) => {
          const c = h("svg:circle", { class: "fx20-dot", cx: placed[i].x.toFixed(2), cy: (y0 + placed[i].y).toFixed(2), r: r.toFixed(2) });
          d.cx = placed[i].x; d.cy = y0 + placed[i].y;
          dotEls.push(c); dg.append(c);
        });
        kids.push(dg);
        kids.push(h("svg:line", { class: "fx20-axis", x1: String(pad), x2: String(W - pad), y1: base.toFixed(1), y2: base.toFixed(1) }));
        [0, 25, 50, 75, 100].forEach((t) => {
          kids.push(h("svg:line", { class: "fx20-tick", x1: x(t).toFixed(1), x2: x(t).toFixed(1), y1: base.toFixed(1), y2: (base + 6).toFixed(1) }));
          kids.push(h("svg:text", { class: "fx20-t", x: x(t).toFixed(1), y: (base + 20).toFixed(1) }, String(t)));
        });
        lead = h("svg:line", { class: "fx20-lead" });
        const R = narrow ? 10 : 13;
        mkG = h("svg:g", { class: "fx20-mk" },
          h("svg:circle", { class: "fx20-mk-halo", r: String(R + 9) }),
          h("svg:circle", { class: "fx20-mk-ring", r: String(R + 5) }),
          h("svg:circle", { class: "fx20-mk-dot", r: String(R) }));
        kids.push(lead, mkG);
        svg.setAttribute("viewBox", "0 0 " + W + " " + H);
        svg.replaceChildren(...kids);
        medLbl.style.transform = "translate(" + Math.round(x(MEDIAN) + 8) + "px," + (topPad - 26) + "px)";
        G.valW = val.offsetWidth;
        if (waiting) gsap.set(dotEls, { opacity: 0 });
        paintState();
      }

      function swarm(x, r) {
        const d = 2 * r + Math.max(0.6, r * 0.22), d2 = d * d;
        const placed = [];
        let lo = 0, ext = 0;
        for (const dot of DOTS) {
          const px = x(dot.s + dot.jit);
          while (lo < placed.length && px - placed[lo].x > d) lo++;
          const c = [0];
          for (let j = lo; j < placed.length; j++) {
            const dx = px - placed[j].x, dy = Math.sqrt(Math.max(0, d2 - dx * dx));
            c.push(placed[j].y + dy, placed[j].y - dy);
          }
          c.sort((a, b) => Math.abs(a) - Math.abs(b));
          let y = 0;
          for (const cy of c) {
            let ok = true;
            for (let j = lo; j < placed.length; j++) { const dx = px - placed[j].x, dy = cy - placed[j].y; if (dx * dx + dy * dy < d2 - 0.01) { ok = false; break; } }
            if (ok) { y = cy; break; }
          }
          placed.push({ x: px, y });
          ext = Math.max(ext, Math.abs(y));
        }
        return { placed, ext };
      }

      /* ---- state: marker position, split boundary, label ---- */
      const S = { x: 0, y: 0, v: FOCUS[0].score, more: FOCUS[0].share.more, fewer: FOCUS[0].share.fewer, lit: 1, mk: 1 };
      let litUpTo = -1; // dots with index > boundary are "more"
      function setSplit(markerX, litAmount) {
        // dots to the right of the marker light up; litAmount (0–1) reveals them outward from the marker
        const reach = litAmount >= 1 ? Infinity : (G ? G.W * litAmount : 0);
        for (let i = 0; i < DOTS.length; i++) {
          const d = DOTS[i];
          const on = d.cx > markerX + 0.5 && d.cx - markerX <= reach;
          if (d.on !== on) { d.on = on; dotEls[i].classList.toggle("is-more", on); }
        }
      }
      function paintState() {
        if (!G) return;
        const f = FOCUS[cur];
        if (!S.moving) { S.x = f.dot.cx; S.y = f.dot.cy; }
        mkG.setAttribute("transform", "translate(" + S.x.toFixed(2) + "," + S.y.toFixed(2) + ") scale(" + S.mk.toFixed(3) + ")");
        lead.setAttribute("x1", S.x.toFixed(1)); lead.setAttribute("x2", S.x.toFixed(1));
        lead.setAttribute("y1", (S.y + 18).toFixed(1)); lead.setAttribute("y2", (G.valTop + 4).toFixed(1));
        lead.style.opacity = String(S.mk);
        // hangs right of the leader line, or left of it near the right edge; never leaves the chart
        const vw = G.valW || 0;
        const right = S.x + vw > G.W;
        if (right !== G.valRight) {
          G.valRight = right;
          val.classList.toggle("is-right", right);
          val.style.paddingLeft = right ? "6px" : "12px";
          val.style.paddingRight = right ? "12px" : "6px";
        }
        const left = Math.max(0, Math.min(G.W - vw, right ? S.x - vw + 0.5 : S.x - 0.5));
        val.style.transform = "translate(" + left.toFixed(1) + "px," + G.valTop.toFixed(0) + "px)";
        val.style.opacity = String(S.mk);
        if (valNum.textContent !== String(Math.round(S.v))) { valNum.textContent = String(Math.round(S.v)); G.valW = val.offsetWidth; }
        keyMore.textContent = Math.round(S.more) + "%";
        keyFewer.textContent = Math.round(S.fewer) + "%";
        setSplit(S.x, S.lit);
      }
      function setCopy(i) {
        const f = FOCUS[i];
        nameEl.textContent = f.name;
        chipEl.textContent = f.verdict;
        valSub.textContent = f.hood + " · " + f.visits + " inspections";
        latest.querySelector(".fx20-st").replaceChildren(LAB.status(f.kind, f.date));
        if (G) G.valW = val.offsetWidth;
        btns.forEach((b, k) => b.setAttribute("aria-pressed", k === i ? "true" : "false"));
        live.textContent = f.name + ": risk score " + f.score + " from " + f.visits + " inspections. City median " + MEDIAN + ". " +
          f.name + " had " + f.verdict + " Boston kitchens: " + f.share.more + "% had more violations, " + f.share.fewer + "% had fewer.";
      }

      let glide = null;
      function focus(i, user) {
        if (i === cur && user) return;
        const to = FOCUS[i];
        cur = i;
        if (glide) glide.kill();
        if (reduced || !G) {
          setCopy(i);
          Object.assign(S, { v: to.score, more: to.share.more, fewer: to.share.fewer, moving: false });
          paintState();
          return;
        }
        S.moving = true;
        // sentence: a quick swap while the marker leaves
        wrap.classList.add("is-swap");
        glide = ctx.add(() => gsap.timeline({ onUpdate: paintState, onComplete: () => { S.moving = false; paintState(); } })
          .to(S, { x: to.dot.cx, y: to.dot.cy, v: to.score, more: to.share.more, fewer: to.share.fewer, duration: GLIDE, ease: E_REF }, 0)
          .call(() => { setCopy(i); wrap.classList.remove("is-swap"); }, null, 0.22));
      }

      /* ---- entrance ---- */
      let intro = null, waiting = false;
      function resetIntro() {
        waiting = true;
        if (intro) intro.kill();
        if (glide) glide.kill();
        S.moving = false;
        S.lit = 0; S.mk = 0;
        gsap.set(dotEls, { opacity: 0 });
        paintState();
      }
      function playIntro() {
        if (!G) return null;
        resetIntro();
        waiting = false;
        const groups = DOTS.map((d) => Math.floor(Math.max(0, d.s) / BIN));
        const g0 = Math.min(...groups);
        const span = (Math.max(...groups) - g0) * GROUP + DOT_IN;
        intro = gsap.timeline({ onUpdate: paintState })
          .fromTo(dotEls, { opacity: 0, y: (i) => G.y0 - DOTS[i].cy, scale: 0.2, transformOrigin: "50% 50%" },
            { opacity: 1, y: 0, scale: 1, duration: DOT_IN, ease: E_REF, stagger: (i) => (groups[i] - g0) * GROUP }, 0)
          .fromTo(S, { mk: 0 }, { mk: 1, duration: 0.45, ease: E_REF }, Math.max(0.35, span - 0.5))
          .fromTo(S, { lit: 0 }, { lit: 1, duration: GLIDE, ease: E_REF }, span - 0.1);
        return intro;
      }

      setCopy(0);
      const ro = new ResizeObserver(() => { layout(); });
      ro.observe(chart);
      layout();

      if (reduced) return { destroy() { ro.disconnect(); } };

      if (ctx.mode === "preview") {
        let cycle = null;
        return {
          play() {
            ctx.add(() => {
              const tl = playIntro();
              cycle = gsap.timeline({ repeat: -1, delay: tl ? tl.duration() + 0.9 : 1 });
              for (let k = 1; k <= FOCUS.length; k++) cycle.call(() => focus(k % FOCUS.length, false), null, (k - 1) * 2.4);
              cycle.to({}, { duration: 2.4 }, (FOCUS.length - 1) * 2.4);
            });
          },
          destroy() { ro.disconnect(); if (cycle) cycle.kill(); },
        };
      }

      // full: assemble once when the chart scrolls into view
      resetIntro();
      const bar = document.getElementById("bar");
      let played = false;
      const io = new IntersectionObserver((es) => {
        if (played || !es.some((e) => e.isIntersecting)) return;
        played = true;
        io.disconnect();
        ctx.add(() => playIntro());
      }, { threshold: 0.35, rootMargin: "0px 0px -" + ((bar && bar.offsetHeight) || 64) + "px 0px" });
      io.observe(chart);

      return {
        replay() { played = false; if (cur !== 0) { cur = 0; setCopy(0); S.v = FOCUS[0].score; S.more = FOCUS[0].share.more; S.fewer = FOCUS[0].share.fewer; } resetIntro(); io.observe(chart); },
        destroy() { io.disconnect(); ro.disconnect(); },
      };
    },
  });
})();
