/* 29 Sticker footer · after Truus (REF-E16b, Dennis Snellenberg + Jordan Gilroy). A footer panel on
   the accent ground (--lime-ground: deep olive with lime type in D1 dark; the stickers are the bright
   lime) carries short link columns and the data credit; a giant "SafePlate" wordmark, tone on tone
   (on-lime-ground mixed into the ground, ≥ 3:1), fills its bottom edge, cropped by the panel (the reference crops its script wordmark the
   same way). Seven SafePlate stickers sit on the letters: the three dated status stickers
   (LAB.status), the data credit, a map pin, a bell and an "as of" date stamp. Each time the wordmark
   enters view they pop on in a new random order: scale 0 → 1 (clearProps), 1.8 s elastic.out(1, 0.75),
   stagger { amount: 1, from: "random" } (the reference's GSAP vars; traced overshoot 2–11 %, visible
   settle ~400 ms after each starts). Trigger: the wordmark's top reaching the bottom of the screen
   ('0% 100%' → 'bottom top'), replaying on every entry from either side. Phones: the columns stack,
   the wordmark breaks into two lines that each span the width, the stickers pop the same way.
   Reduced motion: every sticker in place. Written from scratch; no code, copy or artwork from Truus. */
(function () {
  "use strict";
  const h = LAB.h;

  const ELASTIC = "elastic.out(1, 0.75)";
  const POP = { duration: 1.8, ease: ELASTIC, stagger: { amount: 1, from: "random" } };
  const IDEA = LAB.copy.ideas[7];
  const CROP = 0.13;          // share of the letters' ink height cut off by the panel's bottom edge
  const NARROW = 600;         // container width below which the footer stacks

  /* Anchors on the letters: line 0 = "Safe", line 1 = "Plate"; fx/fy across the word's ink box
     (fy 0 = ink top, 1 = baseline); rot = resting tilt. */
  const WIDE = {
    bell: { line: 0, fx: 0.11, fy: 0.22, rot: -12 },
    pass: { line: 0, fx: 0.47, fy: 0.6, rot: -6 },
    pin: { line: 0, fx: 0.76, fy: 0.08, rot: 9 },
    credit: { line: 1, fx: 0.17, fy: 0.42, rot: 4 },
    stamp: { line: 1, fx: 0.43, fy: 0.1, rot: -10 },
    conditional: { line: 1, fx: 0.66, fy: 0.64, rot: 5 },
    fail: { line: 1, fx: 0.9, fy: 0.24, rot: -4 },
  };
  const TALL = {
    bell: { line: 0, fx: 0.1, fy: 0.14, rot: -12 },
    credit: { line: 0, fx: 0.5, fy: -0.04, rot: 3 },
    pin: { line: 0, fx: 0.9, fy: 0.1, rot: 9 },
    pass: { line: 0, fx: 0.4, fy: 0.56, rot: -5 },
    stamp: { line: 0, fx: 0.84, fy: 0.76, rot: -9 },
    conditional: { line: 1, fx: 0.68, fy: 0.3, rot: 5 },
    fail: { line: 1, fx: 0.27, fy: 0.64, rot: -3 },
  };

  const CSS = `
.fx29{position:relative;min-height:var(--stage-h);display:flex;padding:clamp(8px,1cqw,14px) clamp(8px,1cqw,14px) 0;background:var(--bg);container-type:inline-size}
.fx29-panel{position:relative;flex:1;display:flex;flex-direction:column;min-width:0;overflow:clip;border-radius:calc(var(--radius) * 1.25) calc(var(--radius) * 1.25) 0 0;background:var(--lime-ground);color:var(--on-lime-ground)}
.fx29-top{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:24px clamp(16px,2cqw,32px);padding:clamp(22px,2.9cqw,44px) clamp(20px,2.9cqw,44px) 0}
.fx29-col{display:grid;align-content:start;justify-items:start;gap:clamp(10px,1.1cqw,16px);min-width:0}
.fx29-col--lead{grid-column:1/span 4}
.fx29-col--explore{grid-column:6/span 2}
.fx29-col--data{grid-column:8/span 2}
.fx29-col--source{grid-column:10/span 3}
.fx29-pill{margin:0;padding:5px 11px 4px;border-radius:999px;background:var(--on-lime);color:var(--lime);font:500 12px/1.2 var(--font-mono);letter-spacing:.06em;text-transform:uppercase;white-space:nowrap}
.fx29-head{margin:0;font-size:clamp(34px,5.2cqw,88px);max-width:10ch;text-wrap:balance;color:var(--on-lime-ground);font-weight:max(600,var(--display-weight))}
.fx29-head--band{position:absolute;left:0;top:0;max-width:11.5ch}
.fx29-links{list-style:none;margin:-8px 0 0;padding:0;display:grid}
.fx29-links a{display:inline-flex;align-items:center;min-height:clamp(44px,3.4cqw,50px);color:inherit;text-decoration:none;font-size:clamp(17px,1.55cqw,23px);font-weight:650;line-height:1.15;border-radius:6px}
.fx29-links a:hover{text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:.2em}
.fx29-panel a:focus-visible{outline:3px solid var(--on-lime-ground);outline-offset:2px}
.fx29-credit{margin:0;font-size:clamp(17px,1.55cqw,23px);font-weight:650;line-height:1.25;max-width:17ch}
.fx29-note{margin:0;font-size:clamp(15px,1.2cqw,17px);line-height:1.4;max-width:24ch}
.fx29-asof{margin:0;font-size:13px;letter-spacing:.06em;text-transform:uppercase}
.fx29-mark{position:relative;flex:1 1 auto;min-height:0}
.fx29-wm{position:absolute;inset:0;margin:0;color:color-mix(in srgb,var(--on-lime-ground) 45%,var(--lime-ground));pointer-events:none;font-weight:max(700,var(--display-weight));font-kerning:normal}
.fx29-line{position:absolute;left:0;top:0;line-height:1;white-space:nowrap;font-size:100px}
.fx29-probe{display:inline-block;width:0;height:0;vertical-align:baseline}
.fx29-stks{position:absolute;inset:0;--s:20px}
.fx29-stk{position:absolute;left:0;top:0;translate:-50% -50%;--k:max(2px,calc(var(--s) * .12))}
.fx29-pop{display:block;transform-origin:50% 50%;will-change:transform}
.fx29-stk .lab-status{font-size:var(--s);box-shadow:0 0 0 var(--k) var(--on-lime);padding:.42em .85em .42em .6em}
.fx29-disc{display:grid;place-items:center;width:calc(var(--s) * 3.3);height:calc(var(--s) * 3.3);border-radius:50%;background:var(--lime);color:var(--on-lime);box-shadow:0 0 0 var(--k) var(--on-lime)}
.fx29-disc .lab-icon{width:50%;height:50%}
.fx29-disc--pin{border-radius:32%}
.fx29-label{display:flex;align-items:center;gap:.6em;padding:.6em .9em .6em .7em;border-radius:.7em;background:var(--lime);color:var(--on-lime);box-shadow:0 0 0 var(--k) var(--on-lime);font-size:max(12px,calc(var(--s) * .82));line-height:1.2;font-weight:650;white-space:nowrap}
.fx29-label .lab-icon{width:1.7em;height:1.7em}
.fx29-label small{display:block;font:500 .82em/1.3 var(--font-mono);letter-spacing:.05em;text-transform:uppercase}
.fx29-stamp{position:relative;display:grid;place-items:center;width:max(78px,calc(var(--s) * 4.7));aspect-ratio:1;color:var(--on-lime)}
.fx29-stamp svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.fx29-stamp path{fill:var(--lime);stroke:var(--on-lime);stroke-width:2.2;stroke-linejoin:round;vector-effect:non-scaling-stroke}
.fx29-stamp span{position:relative;display:grid;justify-items:center;line-height:1}
.fx29-stamp small{font:500 max(11px,calc(var(--s) * .52))/1 var(--font-mono);letter-spacing:.08em;text-transform:uppercase;margin-bottom:.35em}
.fx29-stamp b{font-family:var(--font-display);font-weight:max(700,var(--display-weight));letter-spacing:var(--display-tracking);font-stretch:var(--display-stretch);font-size:max(15px,calc(var(--s) * .98));line-height:.95}
@container (max-width: ${NARROW - 1}px){
  .fx29-top{grid-template-columns:repeat(2,minmax(0,1fr));gap:24px 16px;padding:22px 20px 0}
  .fx29-col{gap:10px}
  .fx29-col--lead,.fx29-col--source{grid-column:1/-1}
  .fx29-col--explore{grid-column:1}
  .fx29-col--data{grid-column:2}
  .fx29-head{font-size:clamp(30px,8.8cqw,40px)}
  .fx29-links{margin-top:-6px}
  .fx29-links a{font-size:18px;min-height:44px}
  .fx29-credit{font-size:17px;max-width:none}
  .fx29-note{display:none}
  .fx29-disc{width:max(46px,calc(var(--s) * 3.6));height:max(46px,calc(var(--s) * 3.6))}
}`;

  /* a scalloped seal (14 bumps) in a 100 × 100 box */
  function sealPath() {
    const n = 14, R = 49, r = 43.5;
    let d = "";
    for (let i = 0; i <= n; i++) {
      const a0 = (i / n) * Math.PI * 2 - Math.PI / 2;
      const x = 50 + R * Math.cos(a0), y = 50 + R * Math.sin(a0);
      if (i === 0) { d = "M" + x.toFixed(2) + " " + y.toFixed(2); continue; }
      const am = ((i - 0.5) / n) * Math.PI * 2 - Math.PI / 2;
      d += " Q" + (50 + (R + 7) * Math.cos(am)).toFixed(2) + " " + (50 + (R + 7) * Math.sin(am)).toFixed(2) + " " + x.toFixed(2) + " " + y.toFixed(2);
    }
    void r;
    return d + "Z";
  }

  LAB.register({
    id: "29",
    slug: "sticker-footer",
    name: "Sticker footer",
    category: "footer",
    idea: 7,
    inspiredBy: {
      site: "Truus", designer: "Dennis Snellenberg + Jordan Gilroy", award: "Awwwards SOTD + Developer Award", year: 2025, url: "https://truus.co/",
      effect: "footer with a giant wordmark cropped at its bottom edge; stickers on the letters pop on in random order each time it enters view",
      measured: "stickers scale 0 → 1 (clearProps), 1.8 s elastic.out(1, 0.75), stagger { amount: 1, from: 'random' } (~143 ms apart for 7); traced overshoot 2–11 %, visible settle ~400 ms after each starts; trigger the wordmark, start '0% 100%', end '100% 0%' (reference toggleActions 'play none none reset'; here it replays on every entry)",
    },
    scroll: false,
    frame: "page",
    height: 1,
    mount(root, ctx) {
      const reduced = ctx.reducedMotion;
      const preview = ctx.mode === "preview";
      const fine = !preview && matchMedia("(hover: hover) and (pointer: fine)").matches;

      /* ---------- the footer ---------- */
      const link = (t) => h("li", null, h("a", { href: "#" }, t));
      const head = h("h3", { class: "fx29-head lab-display" }, IDEA.headline);
      const note = h("p", { class: "fx29-note" }, "We show it; we never edit it.");
      const lead = h("div", { class: "fx29-col fx29-col--lead" }, h("p", { class: "fx29-pill" }, LAB.copy.brand), head, note);
      const top = h("div", { class: "fx29-top" },
        lead,
        h("nav", { class: "fx29-col fx29-col--explore", "aria-label": "Explore" },
          h("p", { class: "fx29-pill", "aria-hidden": "true" }, "Explore"),
          h("ul", { class: "fx29-links" }, ["Nearby", "Search", "Insights", "Following"].map(link))),
        h("nav", { class: "fx29-col fx29-col--data", "aria-label": "The data" },
          h("p", { class: "fx29-pill", "aria-hidden": "true" }, "The data"),
          h("ul", { class: "fx29-links" }, ["About the data", "Privacy"].map(link))),
        h("div", { class: "fx29-col fx29-col--source" },
          h("p", { class: "fx29-pill" }, "Source"),
          h("p", { class: "fx29-credit" }, LAB.copy.credit),
          h("p", { class: "fx29-asof lab-mono" }, "As of " + LAB.copy.asOf)));

      const lines = ["Safe", "Plate"].map((t) => h("span", { class: "fx29-line" }, t, h("i", { class: "fx29-probe", "aria-hidden": "true" })));
      const wm = h("p", { class: "fx29-wm lab-display" }, lines);

      const seal = h("svg:svg", { viewBox: "0 0 100 100", "aria-hidden": "true" }, h("svg:path", { d: sealPath() }));
      const STK = {
        bell: h("span", { class: "fx29-disc" }, LAB.icon("bell")),
        pass: LAB.status("pass", "2026-11-12"),
        pin: h("span", { class: "fx29-disc fx29-disc--pin" }, LAB.icon("pin")),
        credit: h("span", { class: "fx29-label" }, LAB.icon("database"), h("span", null, "Data: City of Boston,", h("small", null, "Analyze Boston"))),
        stamp: h("span", { class: "fx29-stamp" }, seal, h("span", null, h("small", null, "as of"), h("b", null, LAB.copy.asOf.split(" ")[0]), h("b", null, LAB.copy.asOf.split(" ")[1]))),
        conditional: LAB.status("conditional", "2026-10-03"),
        fail: LAB.status("fail", "2026-09-18"),
      };
      const keys = Object.keys(STK);
      // outer = placed + tilted (CSS translate/rotate), inner = scaled by GSAP (clearProps can't touch the tilt)
      const stks = keys.map((k) => h("span", { class: "fx29-stk", dataset: { k } }, h("span", { class: "fx29-pop" }, STK[k])));
      const pops = stks.map((s) => s.firstChild);
      const layer = h("div", { class: "fx29-stks", "aria-hidden": "true" }, stks);
      const mark = h("div", { class: "fx29-mark" }, wm, layer);
      const panel = h("footer", { class: "fx29-panel" }, top, mark);
      const wrap = h("div", { class: "fx29" }, h("style", null, CSS), panel);
      root.append(wrap);
      // lab links go nowhere; keep them from jumping the page
      panel.addEventListener("click", (e) => { if (e.target.closest("a")) e.preventDefault(); });

      /* ---------- fit the wordmark, place the stickers ---------- */
      let inkRatio = 0.72;
      function measureInk() {
        try {
          const cs = getComputedStyle(lines[0]);
          const c = document.createElement("canvas").getContext("2d");
          c.font = cs.fontWeight + " 100px " + cs.fontFamily;
          const t = cs.textTransform === "uppercase" ? "SAFEPLATE" : "SafePlate";
          const m = c.measureText(t);
          if (m.actualBoundingBoxAscent > 30 && m.actualBoundingBoxAscent < 110) inkRatio = m.actualBoundingBoxAscent / 100;
        } catch (e) { /* keep the default */ }
      }

      let lastKey = "";
      function layout() {
        const W = wrap.clientWidth;
        if (!W) return;
        const narrow = W < NARROW;
        // desktop: the headline moves into the band between the links and the wordmark
        if (narrow && head.parentNode !== lead) { head.classList.remove("fx29-head--band"); head.style.cssText = ""; lead.insertBefore(head, note); }
        if (!narrow && head.parentNode !== mark) { head.classList.add("fx29-head--band"); mark.prepend(head); }
        const PW = panel.clientWidth;
        const pad = Math.max(12, Math.min(28, PW * 0.018));
        const target = PW - 2 * pad;
        // natural metrics at 100px
        lines.forEach((l) => { l.style.fontSize = "100px"; });
        const w100 = lines.map((l) => l.offsetWidth);
        const b100 = lines.map((l) => l.querySelector(".fx29-probe").offsetTop);
        const a = inkRatio;
        let F, place;
        const stageH = ctx.screenHeight();
        const topH = top.offsetHeight;
        if (!narrow) {
          const panelH = Math.max(stageH - (wrap.offsetHeight - panel.offsetHeight), topH + 200);
          const avail = panelH - topH - 40;                // room for the visible letters + sticker overhang
          const Fw = (target / (w100[0] + w100[1])) * 100;
          const Fh = avail / (a * (1 - CROP) + 0.12);
          F = Math.min(Fw, Fh);
          const markH = Math.max(140, panelH - topH);
          mark.style.minHeight = markH + "px";
          const base = markH + CROP * a * F;
          const x0 = pad + (target - ((w100[0] + w100[1]) * F) / 100) / 2;
          place = [
            { x: x0, base, F, w: (w100[0] * F) / 100, b: (b100[0] * F) / 100 },
            { x: x0 + (w100[0] * F) / 100, base, F, w: (w100[1] * F) / 100, b: (b100[1] * F) / 100 },
          ];
        } else {
          const F0 = (target / w100[0]) * 100, F1 = (target / w100[1]) * 100;
          F = F1;
          const gap = 0.05 * F1;
          const s = Math.max(12, Math.min(24, F1 * 0.075));
          const over = s * 2.4;                            // sticker overhang above "Safe"
          const markH = over + a * F0 + gap + a * F1 * (1 - CROP);
          mark.style.minHeight = Math.ceil(markH) + "px";
          const panelMark = Math.max(markH, (stageH - (wrap.offsetHeight - panel.offsetHeight)) - topH);
          const base1 = panelMark + CROP * a * F1;
          const base0 = base1 - a * F1 - gap;
          place = [
            { x: pad, base: base0, F: F0, w: target, b: (b100[0] * F0) / 100 },
            { x: pad, base: base1, F: F1, w: target, b: (b100[1] * F1) / 100 },
          ];
        }
        place.forEach((p, i) => {
          const l = lines[i];
          l.style.fontSize = p.F.toFixed(2) + "px";
          l.style.left = p.x.toFixed(1) + "px";
          l.style.top = (p.base - p.b).toFixed(1) + "px";
        });
        // stickers: sized from the letters, anchored on them, clamped inside the panel
        const s = Math.max(12, Math.min(24, F * 0.075));
        layer.style.setProperty("--s", s.toFixed(1) + "px");
        const MH = mark.offsetHeight, MW = mark.offsetWidth;
        const A = narrow ? TALL : WIDE;
        stks.forEach((el) => {
          const an = A[el.dataset.k], p = place[an.line];
          const inkTop = p.base - a * p.F, inkH = a * p.F;
          const sw = el.offsetWidth, sh = el.offsetHeight, m = 8;
          let x = p.x + an.fx * p.w, y = inkTop + an.fy * inkH;
          x = Math.min(Math.max(x, sw / 2 + m), MW - sw / 2 - m);
          y = Math.min(Math.max(y, sh / 2 + 4), MH - sh / 2 - m);
          el.style.left = x.toFixed(1) + "px";
          el.style.top = y.toFixed(1) + "px";
          el.style.rotate = an.rot + "deg";
        });
        if (!narrow) {
          // the headline: centred in the free band above the stickers, sized to fit it
          let free = MH;
          stks.forEach((el) => { free = Math.min(free, parseFloat(el.style.top) - el.offsetHeight / 2 - 6); });
          place.forEach((p) => { free = Math.min(free, p.base - a * p.F); });
          const band = Math.max(60, free - 20);
          let fs = Math.max(34, Math.min(108, PW * 0.064));
          head.style.fontSize = fs + "px";
          if (head.offsetHeight > band * 0.8) { fs = Math.max(30, fs * (band * 0.8) / head.offsetHeight); head.style.fontSize = fs + "px"; }
          head.style.left = pad + "px";
          head.style.top = Math.max(8, (band - head.offsetHeight) / 2) + "px";
        }
        // preview: the footer sits at the end of its little page, wordmark in view
        if (preview && ctx.scroller && ctx.scroller.scrollHeight) ctx.scroller.scrollTop = ctx.scroller.scrollHeight;
        const key = W + "x" + stageH;
        if (key !== lastKey) { lastKey = key; if (ctx.mode === "full" && !reduced) ScrollTrigger.refresh(); }
      }

      measureInk();
      layout();
      const ro = new ResizeObserver(() => layout());
      ro.observe(wrap);
      ro.observe(top);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!ctx.signal.aborted) { measureInk(); layout(); } });

      if (reduced) return { destroy() { ro.disconnect(); } };

      /* ---------- the pop ---------- */
      let popTw = null, loop = null;
      const hide = () => { if (popTw) popTw.kill(); popTw = null; gsap.set(pops, { scale: 0 }); };
      // a fresh tween each time, so from: "random" deals a new order on every entry
      const pop = () => {
        if (popTw) popTw.kill();
        popTw = ctx.add(() => gsap.fromTo(pops, { scale: 0 }, Object.assign({ scale: 1, clearProps: "transform", overwrite: true }, POP)));
      };
      gsap.set(pops, { scale: 0 });

      // hover: a sticker you touch pops again (Truus' 0.8 s sticker pop)
      if (fine) {
        stks.forEach((el) => el.addEventListener("pointerenter", () => {
          if (popTw && popTw.isActive()) return;
          ctx.add(() => gsap.fromTo(el.firstChild, { scale: 0.84 }, { scale: 1, duration: 0.8, ease: ELASTIC, clearProps: "transform", overwrite: true }));
        }));
      }

      let st = null;
      if (!preview) {
        st = ScrollTrigger.create({
          trigger: mark,
          scroller: ctx.scroller,
          start: () => "top " + ctx.screenHeight() + "px",   // '0% 100%' of the lab's screen (above the picks bar)
          end: "bottom top",
          invalidateOnRefresh: true,
          onEnter: pop, onEnterBack: pop, onLeave: hide, onLeaveBack: hide,
        });
        requestAnimationFrame(() => { if (!ctx.signal.aborted && st && st.isActive && !popTw) pop(); });
      }

      function cycle() {
        pop();
        loop = gsap.delayedCall(POP.duration + POP.stagger.amount + 1.4, () => {
          loop = gsap.to(pops, { scale: 0, duration: 0.22, ease: "power2.in", stagger: { amount: 0.12, from: "random" }, onComplete: () => { loop = gsap.delayedCall(0.35, cycle); } });
        });
      }
      return {
        play() { if (loop) loop.kill(); cycle(); },
        replay() { if (loop) { loop.kill(); loop = null; } pop(); },
        destroy() {
          ro.disconnect();
          if (loop) loop.kill();
          if (popTw) popTw.kill();
        },
      };
    },
  });
})();
