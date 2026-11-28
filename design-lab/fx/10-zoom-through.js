/* 10 Zoom-through · after Telescope (REF-E07). One sticky screen. The headline "Know the kitchen
   before you order." sits on one line with a gap after "kitchen"; a few small photos are scattered
   around it. Scrolling, the scattered photos drift out of the frame, then a kitchen photo grows out
   of that gap (uniform scale 0 → 1 around the gap, mapped to scroll with the fitted ease-in-out
   cubic-bezier(0.48, 0.06, 0.52, 0.91)) and pushes the two halves of the line apart with its edges
   until it fills the screen and becomes the next one. Halfway through the zoom the caption words fade
   in (300 ms each, 70 ms apart, left to right). Phones: the halves stack and the photo opens between
   the two lines, pushing them up and down. Reduced motion: headline over the photo, no zoom. */
(function () {
  "use strict";
  const h = LAB.h;

  const PHOTO = "thermometer-in-pot";
  const ZOOM = CustomEase.create("fx10-zoom", "0.48,0.06,0.52,0.91"); // REF-E07 fitted scrub curve
  const Z0 = 0.25;     // zoom starts after ~0.55 screens of scroll (reference ~560 px of 900)
  const Z1 = 0.84;     // … and spans ~1.3 screens (reference ~560 → ~1,740 px)
  const CAP_AT = 0.5;  // caption plays halfway through the zoom (reference ~1,180 px)
  const CAP = { duration: 0.3, stagger: 0.07 }; // per word: opacity 0 → 1 in ~300 ms, ~70 ms apart
  const IDEA = LAB.copy.ideas[1];
  // the result belongs to one place from the lab's shared mock list (same facts in every effect)
  // (the most recently inspected pass with a neutral, non-cuisine name; 11 takes the next one)
  const CUISINE = /Noodle|Dumpling|Pho|Curry|Taqueria|Sushi|Cannoli|Bagel|Slice|Oyster|Chowder|Tea Room/;
  const PLACE = LAB.mock.places().filter((p) => p.result === "pass" && !CUISINE.test(p.name)).sort((a, b) => (a.inspected < b.inspected ? 1 : -1))[0];
  // scattered photos: centre x/y and width as a share of the stage (desktop, phone)
  const BITS = [
    { id: "dumplings-pan-fried", d: [8, 17, 9.5], m: [17, 19, 27] },
    { id: "lemons-on-linen", d: [27, 12, 5.6], m: [52, 17, 14] },
    { id: "spice-tin", d: [66, 16, 10.5], m: [83, 26, 26] },
    { id: "eggs-carton-grid", d: [89, 30, 8], m: null },
    { id: "oysters-on-ice", d: [6, 74, 6.8], m: [14, 79, 17] },
    { id: "basil-leaves", d: [29, 84, 6.2], m: [47, 87, 14] },
    { id: "bagels-stacked", d: [57, 82, 6], m: null },
    { id: "canisters-labeled", d: [84, 72, 11.5], m: [84, 77, 28] },
  ];

  const CSS = `
.fx10{position:relative;height:100%;container-type:inline-size;color:var(--ink)}
.fx10-screen{position:sticky;top:0;height:var(--stage-h);overflow:hidden;background:var(--bg)}
.fx10-top{position:absolute;z-index:4;top:clamp(18px,2.8cqw,40px);left:var(--gutter);right:var(--gutter);display:flex;justify-content:space-between;align-items:baseline;gap:6px 24px;flex-wrap:wrap;pointer-events:none}
.fx10-top .lab-label{color:var(--ink)}
.fx10-bit{position:absolute;margin:0;overflow:hidden;border-radius:calc(var(--radius) * .4);background:var(--surface);will-change:transform}
.fx10-bit img{width:100%;height:100%;object-fit:cover}
.fx10-head{position:absolute;z-index:3;left:0;right:0;top:50%;margin:0;padding:0 var(--gutter);text-align:center;white-space:nowrap;font-size:clamp(40px,4.6cqw,86px);translate:0 -50%;pointer-events:none}
.fx10-head>span{display:inline-block;will-change:transform}
.fx10.is-stack .fx10-head{font-size:min(9.4cqw,64px);line-height:1.02}
.fx10.is-stack .fx10-head>span{display:block}
.fx10-zoom{position:absolute;z-index:2;inset:0;transform-origin:50% 50%;overflow:hidden;background:var(--surface);will-change:transform;visibility:hidden}
.fx10-zoom>img{width:100%;height:100%;object-fit:cover;object-position:50% 70%}
.fx10-shade{position:absolute;inset:0;opacity:0;background:linear-gradient(180deg,color-mix(in srgb,var(--bg) 72%,transparent) 0%,transparent 24%,transparent 62%,color-mix(in srgb,var(--bg) 80%,transparent) 100%),linear-gradient(90deg,color-mix(in srgb,var(--bg) 78%,transparent) 0%,color-mix(in srgb,var(--bg) 38%,transparent) 46%,transparent 70%)}
.fx10-cap{position:absolute;left:var(--gutter);top:50%;width:min(13ch,40%);margin:0;translate:0 -50%;font-size:clamp(30px,3.7cqw,66px);color:var(--ink)}
.fx10-cap .fx10-w{display:inline-block;opacity:0}
.fx10-foot{position:absolute;left:var(--gutter);right:var(--gutter);bottom:clamp(22px,3.2cqw,48px);display:flex;justify-content:space-between;align-items:flex-end;gap:12px 24px;flex-wrap:wrap;opacity:0}
.fx10-result{display:grid;gap:10px;justify-items:start}
.fx10-result .lab-label,.fx10-foot>.lab-label{color:var(--ink)}
.fx10-place{display:flex;align-items:baseline;gap:6px 12px;flex-wrap:wrap;margin:-2px 0 2px;font-size:clamp(17px,1.4cqw,21px);font-weight:650;line-height:1.2}
.fx10-static{height:100%;display:grid;grid-template-rows:auto auto minmax(0,1fr);gap:clamp(18px,2.6cqw,36px);padding:clamp(18px,2.8cqw,40px) var(--gutter) var(--gutter);background:var(--bg)}
.fx10-static .fx10-top{position:static}
.fx10-static .fx10-head{position:static;translate:none;padding:0;white-space:normal;font-size:clamp(38px,6cqw,104px);text-align:left;max-width:15ch}
.fx10-static .fx10-zoom{position:relative;inset:auto;visibility:visible;border-radius:var(--radius);min-height:0}
.fx10-static .fx10-shade,.fx10-static .fx10-foot,.fx10-static .fx10-cap .fx10-w{opacity:1}
.fx10-static .fx10-cap{font-size:clamp(22px,2.6cqw,44px);width:min(18ch,84%)}
@container (max-width: 699px){
  .fx10-zoom>img{object-position:57% 50%}
  .fx10-cap{top:auto;bottom:calc(clamp(22px,3.2cqw,48px) + 168px);translate:none;font-size:8.4cqw;width:calc(100% - 2 * var(--gutter))}
  .fx10-shade{background:linear-gradient(180deg,color-mix(in srgb,var(--bg) 60%,transparent) 0%,transparent 24%,transparent 34%,color-mix(in srgb,var(--bg) 88%,transparent) 72%)}
  .fx10-foot{flex-direction:column;align-items:flex-start}
  .fx10-result .lab-status{transform-origin:0 100%;scale:.84}
  .fx10-static .fx10-head{font-size:11cqw}
  .fx10-static .fx10-cap{font-size:6.4cqw}
}`;

  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

  function topRow() {
    return h("div", { class: "fx10-top" },
      h("p", { class: "lab-label" }, IDEA.name),
      h("p", { class: "lab-label" }, "Boston inspections · as of " + LAB.copy.asOf));
  }
  function headline() {
    // one real sentence; the two halves move apart, the space between them is where the photo opens
    return h("h3", { class: "fx10-head lab-display" }, h("span", { class: "fx10-a" }, "Know the kitchen"), " ", h("span", { class: "fx10-b" }, "before you order."));
  }
  function zoomBox() {
    const cap = h("p", { class: "fx10-cap lab-display" }, IDEA.line);
    const foot = h("div", { class: "fx10-foot" },
      h("div", { class: "fx10-result" },
        h("span", { class: "lab-label" }, "Latest inspection"),
        h("span", { class: "fx10-place" }, PLACE.name, h("span", { class: "lab-label" }, PLACE.neighborhood)),
        LAB.status(PLACE.result, PLACE.inspected, { size: "lg" })),
      h("p", { class: "lab-label" }, LAB.copy.credit.replace(/\.$/, "")));
    const box = h("div", { class: "fx10-zoom" },
      LAB.media.img(PHOTO, { sizes: "100vw", eager: true }),
      h("div", { class: "fx10-shade", "aria-hidden": "true" }), cap, foot);
    return { box, cap, foot, shade: box.querySelector(".fx10-shade") };
  }

  /* Reduced motion: the headline, then the photo it opens onto, with its caption and result. */
  function mountStatic(root) {
    const z = zoomBox();
    root.append(h("div", { class: "fx10" }, h("style", null, CSS),
      h("div", { class: "fx10-static" }, topRow(), headline(), z.box)));
    return { progress() {}, destroy() {} };
  }

  LAB.register({
    id: "10",
    slug: "zoom-through",
    name: "Zoom-through",
    category: "scroll",
    idea: 1,
    inspiredBy: {
      site: "Telescope", designer: "Louis Paquet, KOKI-KIKO, Adrien Vanderpotte, Kim Levan, Alaa Mendili", award: "Awwwards SOTD + Developer Award", year: 2025, url: "https://telescope.fyi/",
      effect: "a photo grows out of the gap between two words of the headline, pushing them apart, until it fills the screen and becomes the next one (phones: deliberate change, the two halves stack and the photo opens between the lines, pushing them up and down; the reference keeps one row)",
      measured: "scale 0 → 1 from the word gap, mapped to scroll with the fitted ease-in-out cubic-bezier(0.48, 0.06, 0.52, 0.91) over ~1.3 screens after ~0.55 screens of scattered photos drifting out; the words ride the box edges; caption words opacity 0 → 1 in ~300 ms, ~70 ms apart, left to right, halfway through the zoom",
    },
    scroll: true,
    frame: "page",
    height: 3.2,
    previewDuration: 4.2,
    mount(root, ctx) {
      if (ctx.reducedMotion) return mountStatic(root);

      const head = headline();
      const A = head.querySelector(".fx10-a"), B = head.querySelector(".fx10-b");
      const z = zoomBox();
      const bits = BITS.map((b) => {
        const el = h("figure", { class: "fx10-bit", "aria-hidden": "true" }, LAB.media.img(b.id, { alt: "", sizes: "(max-width: 699px) 30vw, 12vw", eager: true }));
        return Object.assign({ el, tw: null }, b);
      });
      const screen = h("div", { class: "fx10-screen" }, bits.map((b) => b.el), z.box, head, topRow());
      const wrap = h("div", { class: "fx10" }, h("style", null, CSS), screen);
      root.append(wrap);

      // caption: real text on the <p> (aria-label), split words fade in one by one on a 300 ms clock
      const split = SplitText.create(z.cap, { type: "words", wordsClass: "fx10-w", aria: "auto" });
      const cap = gsap.timeline({ paused: true })
        .to(split.words, { opacity: 1, duration: CAP.duration, ease: "none", stagger: CAP.stagger }, 0)
        .to(z.foot, { opacity: 1, duration: CAP.duration, ease: "none" }, split.words.length * CAP.stagger);
      let capOn = false;

      const setBoxX = gsap.quickSetter(z.box, "x", "px"), setBoxY = gsap.quickSetter(z.box, "y", "px"), setBoxSx = gsap.quickSetter(z.box, "scaleX"), setBoxSy = gsap.quickSetter(z.box, "scaleY");
      const setAx = gsap.quickSetter(A, "x", "px"), setAy = gsap.quickSetter(A, "y", "px");
      const setBx = gsap.quickSetter(B, "x", "px"), setBy = gsap.quickSetter(B, "y", "px");
      const setAo = gsap.quickSetter(A, "opacity"), setBo = gsap.quickSetter(B, "opacity");
      const topRowEl = screen.querySelector(".fx10-top");
      let W = 1, H = 1, stack = false, fs = 16, g = { x: 0, y: 0 }, a = null, b = null, boxVisible = false, safeTop = 0;
      const outward = [];

      function measure() {
        W = screen.clientWidth || 1;
        H = screen.clientHeight || 1;
        const narrow = W < 700;
        wrap.classList.toggle("is-stack", narrow);
        stack = narrow;
        // scattered photos: placed per breakpoint, each leaves along the ray from the stage centre
        bits.forEach((bt, i) => {
          const spec = narrow ? bt.m : bt.d;
          bt.el.hidden = !spec;
          if (!spec) return;
          const m = LAB.media[bt.id];
          const w = (spec[2] / 100) * W, hh = w * (m.h / m.w);
          Object.assign(bt.el.style, { width: w + "px", height: hh + "px", left: (spec[0] / 100) * W - w / 2 + "px", top: (spec[1] / 100) * H - hh / 2 + "px" });
          const dx = (spec[0] / 100) * W - W / 2, dy = (spec[1] / 100) * H - H / 2;
          const len = Math.hypot(dx, dy) || 1;
          const travel = Math.max(W, H) * 0.62 + Math.max(w, hh);
          if (outward[i]) outward[i].kill();
          outward[i] = gsap.fromTo(bt.el, { x: 0, y: 0, rotation: 0 }, { x: (dx / len) * travel, y: (dy / len) * travel, rotation: (i % 2 ? 1 : -1) * 6, ease: "power1.in", paused: true });
        });
        // the two halves at rest (transforms cleared), in screen coordinates
        setAx(0); setAy(0); setBx(0); setBy(0);
        const s0 = screen.getBoundingClientRect();
        const ra = A.getBoundingClientRect(), rb = B.getBoundingClientRect();
        const k = ctx.scale || 1; // previews are drawn scaled: back to the stage's own pixels
        a = { l: (ra.left - s0.left) / k, r: (ra.right - s0.left) / k, t: (ra.top - s0.top) / k, b: (ra.bottom - s0.top) / k };
        b = { l: (rb.left - s0.left) / k, r: (rb.right - s0.left) / k, t: (rb.top - s0.top) / k, b: (rb.bottom - s0.top) / k };
        fs = parseFloat(getComputedStyle(head).fontSize) || 16;
        safeTop = topRowEl.offsetTop + topRowEl.offsetHeight + 8;
        g = stack ? { x: W / 2, y: (a.b + b.t) / 2 } : { x: (a.r + b.l) / 2, y: (a.t + a.b) / 2 + fs * 0.04 };
      }

      const state = { p: 0 };
      function render() {
        const p = state.p;
        const u0 = clamp01(p / Z0);
        for (const tw of outward) if (tw) tw.progress(u0);
        const u = clamp01((p - Z0) / (Z1 - Z0));
        const s = ZOOM(u);
        // box: uniform scale around its own centre, which travels from the gap to the stage centre
        const bx = (g.x - W / 2) * (1 - s), by = (g.y - H / 2) * (1 - s);
        const show = s > 0.0005;
        if (show !== boxVisible) { z.box.style.visibility = show ? "visible" : "hidden"; boxVisible = show; }
        const sc = Math.max(s, 0.0001);
        setBoxSx(sc); setBoxSy(sc); setBoxX(bx); setBoxY(by);
        z.shade.style.opacity = String(clamp01((u - 0.3) / 0.45));
        // the halves ride the box edges, a little air growing between word and photo
        const air = s * fs * 0.34;
        if (stack) {
          const top = H / 2 + by - (s * H) / 2, bot = H / 2 + by + (s * H) / 2;
          const dyA = top - (g.y - a.b) - air - a.b, dyB = bot + (b.t - g.y) + air - b.t;
          setAy(dyA); setBy(dyB);
          setAx(0); setBx(0);
          // stacked, the halves leave through the top and bottom edges: they fade before the label row
          setAo(clamp01((a.t + dyA - safeTop) / (a.b - a.t)));
          setBo(clamp01((H - (b.b + dyB)) / (b.b - b.t)));
        } else {
          const left = W / 2 + bx - (s * W) / 2, right = W / 2 + bx + (s * W) / 2;
          setAx(left - (g.x - a.r) - air - a.r);
          setBx(right + (b.l - g.x) + air - b.l);
          setAy(0); setBy(0); setAo(1); setBo(1);
        }
        // caption: a short clocked sequence, started (or reversed) when the zoom crosses halfway
        const on = u >= CAP_AT;
        if (on !== capOn) { capOn = on; if (on) cap.play(); else cap.reverse(); }
      }

      const tl = gsap.timeline({ paused: true, onUpdate: render }).to(state, { p: 1, duration: 1, ease: "none" });
      measure();
      render();
      ctx.scrub(tl, { scrub: 0.35 });

      const ro = new ResizeObserver(() => { measure(); render(); });
      ro.observe(screen);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!ctx.signal.aborted) { measure(); render(); } });

      return {
        progress: (p) => tl.progress(p),
        destroy() { ro.disconnect(); outward.forEach((tw) => tw && tw.kill()); },
      };
    },
  });
})();
