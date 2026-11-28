/* 28 Name pop · after "Places & Spaces Gallery" by Rolf Jensen for Love Henry (REF-SA6, Dribbble 2020).
   Boston neighborhoods set as one block of large type, separated by short dashes like the reference's
   city line. Pointing at (or focusing) a name pops two small tilted photos out of the dashes on
   either side of it: scale 0.1 → 1 with a few degrees of extra turn, on the measured spring
   (ζ ≈ 0.59, ω ≈ 16.7 rad/s: 10 % overshoot at ~233 ms, settled by ~0.45 s). A readout under the
   names gives that neighborhood's number of kitchens and its latest result: the place, an icon +
   label sticker and the date. Names run alphabetically; nothing is numbered or ranked.
   Phones: one name per line; a reading line holds at mid-screen and whichever name crosses it
   slides aside for its two photos (tap works too), while the readout stays docked at the bottom.
   Reduced motion: the same states, swapped instantly. Counts and results come from the lab's one
   mock roster (LAB.mock.places), scaled to the city total. Written from scratch. */
(function () {
  "use strict";
  const h = LAB.h;

  /* measured spring (REF-SA6 hover pop) → a GSAP ease */
  const Z = 0.59, WN = 16.7, POP = 0.55;
  const WD = WN * Math.sqrt(1 - Z * Z);
  const spring = (t) => 1 - Math.exp(-Z * WN * t) * (Math.cos(WD * t) + (Z * WN / WD) * Math.sin(WD * t));
  let path = "M0,0";
  for (let i = 1; i <= 60; i++) { const u = i / 60; path += " L" + u.toFixed(4) + "," + (i === 60 ? 1 : spring(u * POP)).toFixed(4); }
  const E_POP = CustomEase.get("fx28-pop") || CustomEase.create("fx28-pop", path);
  const E_UI = CustomEase.get("fx28-ui") || CustomEase.create("fx28-ui", "M0,0 C0.22,0.75 0.2,1 1,1");

  // two photos per neighborhood: a place shot only where it is that place, otherwise a neutral room or plate
  const HOODS = [
    ["Allston", "bistro-tables-plants", "bagels-stacked"],
    ["Back Bay", "boston-mansard-rowhouse", "table-setting-glassware"],
    ["Beacon Hill", "beacon-hill-acorn-street", "croissants-baking-sheet"],
    ["Charlestown", "boston-gas-lamp", "sourdough-crumb"],
    ["Dorchester", "teal-banquette", "salad-blue-bowl"],
    ["Downtown", "ladles-steel-rack", "sushi-salmon-pink"],
    ["East Boston", "boston-harbor-dusk", "eggs-carton-grid"],
    ["Fenway", "table-detail-wood", "pizza-slice-paper"],
    ["Jamaica Plain", "basil-leaves", "curry-steel-bowls"],
    ["North End", "canisters-labeled", "clam-chowder"],
    ["Seaport", "oysters-on-ice", "lemons-on-linen"],
    ["South Boston", "bell-peppers-market", "spice-tin"],
  ];
  const START = 2; // Beacon Hill
  const ROT = [-7, 6];
  const WORD = { pass: "Pass", conditional: "Conditional pass", fail: "Fail" };

  const CSS = `
.np{position:relative;min-height:var(--stage-h);display:flex;flex-direction:column;background:var(--bg);color:var(--ink);container-type:inline-size;overflow:clip}
.np-head{display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:14px 40px;padding:clamp(28px,3.8cqw,56px) var(--gutter) 0}
.np-head-l{display:grid;gap:12px;justify-items:start}
.np-head-l .lab-label{display:flex;align-items:center;gap:8px;color:var(--ink)}
.np-head-l .lab-icon{width:16px;height:16px}
.np-h{margin:0;font-size:clamp(30px,3.4cqw,52px);text-wrap:balance}
.np-head-r{display:grid;gap:10px;justify-items:end;text-align:right}
.np-line{margin:0;color:var(--muted);font-size:clamp(15px,1.15cqw,17px);line-height:1.45;max-width:31ch}
.np-list{position:relative;flex:1 1 0;min-height:0;display:flex;flex-direction:column;justify-content:center;padding:clamp(18px,2.4cqw,36px) var(--gutter)}
.np-flow{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;align-items:center;font-size:var(--np-fs,80px);line-height:1.14;--slot:.6em}
.np-item{position:relative;display:flex;align-items:center;padding-inline:var(--slot)}
.np-name{position:relative;z-index:1;display:block;min-height:44px;margin:0;padding:.02em 0 .06em;border:0;background:none;color:var(--ink);font:inherit;line-height:inherit;text-align:left;white-space:nowrap;cursor:pointer;-webkit-tap-highlight-color:transparent;will-change:transform}
.np-word{display:block}
.np-name:focus-visible{outline:3px solid var(--focus);outline-offset:.06em;border-radius:6px}
.np-sep{position:absolute;right:0;top:50%;width:.3em;height:max(2px,.045em);margin-top:.02em;background:var(--muted);transform:translate(50%,-50%)}
.np-item.no-sep .np-sep{display:none}
.np-ph{position:absolute;top:50%;width:.92em;height:1.06em;margin-top:-.5em;border-radius:max(6px,.07em);overflow:hidden;background:var(--surface-2);pointer-events:none;visibility:hidden;z-index:2}
.np-ph img{width:100%;height:100%;object-fit:cover;display:block}
.np-ph--l{right:calc(100% - var(--slot) + .1em)}
.np-ph--r{left:calc(100% - var(--slot) + .1em)}
.np-rule{display:none}
.np-read{position:relative;z-index:3;display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1.6fr);align-items:center;gap:10px 28px;margin:0 var(--gutter);padding:16px 0 clamp(20px,2.4cqw,32px);border-top:1px solid var(--line-strong);background:var(--bg)}
.np-cell{display:flex;align-items:center;gap:10px 14px;flex-wrap:wrap;min-width:0;overflow:hidden}
.np-cell > span{display:flex;align-items:center;gap:10px 14px;flex-wrap:wrap}
.np-hood{font-weight:650;font-size:clamp(17px,1.4cqw,21px);line-height:1.2}
.np-hood .lab-icon{width:18px;height:18px}
.np-count{font-family:var(--font-mono);font-size:14px;letter-spacing:.02em;color:var(--ink);white-space:nowrap}
.np-cell--latest{justify-content:flex-end}
.np-place{font-size:15px;font-weight:600}
.np-ghost{position:absolute;left:0;top:0;z-index:6;width:20px;height:24px;pointer-events:none;opacity:0}
.np-ghost path{fill:var(--bg);stroke:var(--ink);stroke-width:1.5;stroke-linejoin:round}

/* phones: one name per line, a reading line at mid-screen, the readout docked at the bottom */
.np.is-narrow .np-head{display:grid;justify-items:start}
.np.is-narrow .np-head-r{justify-items:start;text-align:left}
.np.is-narrow .np-h{font-size:clamp(30px,9.4cqw,40px)}
.np.is-narrow .np-list{flex:none;display:block;padding-block:20px 28px}
.np.is-narrow .np-flow{display:block;line-height:1.24;--slot:0px}
.np.is-narrow .np-item{display:block;padding:0}
.np.is-narrow .np-name{display:inline-block}
.np.is-narrow .np-sep{display:none}
.np.is-narrow .np-ph--l{left:0;right:auto}
.np.is-narrow .np-ph--r{left:var(--np-r,0)}
.np.is-narrow .np-rule{display:block;position:sticky;top:calc(var(--stage-h) * .5);height:0;margin:0 calc(-1 * var(--gutter));z-index:0;pointer-events:none}
.np.is-narrow .np-rule::before{content:"";position:absolute;left:0;right:0;top:0;border-top:1px dashed var(--line-strong)}
.np.is-narrow .np-rule::after{content:"";position:absolute;left:calc(var(--gutter) - 14px);top:-4px;width:8px;height:8px;border-radius:50%;background:var(--lime)}
.np.is-narrow .np-read{position:sticky;bottom:var(--np-sb,0px);grid-template-columns:minmax(0,1fr) auto;gap:8px 16px;padding:12px 0 14px;margin:0;padding-inline:var(--gutter);border-top:1px solid var(--line-strong)}
.np.is-narrow .np-cell--latest{grid-column:1 / -1;justify-content:flex-start}
`;

  LAB.register({
    id: "28",
    slug: "name-pop",
    name: "Name pop",
    category: "cursor",
    idea: 2,
    inspiredBy: {
      site: "Places & Spaces Gallery (Dribbble)", designer: "Rolf Jensen for Love Henry", award: "Dribbble, 829 likes (no award)", year: 2020,
      url: "https://dribbble.com/shots/13010303-Places-Spaces-Gallery",
      effect: "a line of large place names; hovering a name pops two small tilted photos out beside it with a springy scale-in",
      measured: "photo pop: scale ~0.1 → 1 at a slight rotation, 10 % overshoot at ~233 ms, settled ~370 ms (damping ratio ≈ 0.59, ω ≈ 16.7 rad/s); photos ≈ the word's height, one each side, in the gaps between names",
    },
    scroll: false,
    frame: "page",
    height: 1,
    mount(root, ctx) {
      const reduced = ctx.reducedMotion;
      const preview = ctx.mode === "preview";
      const fine = !preview && matchMedia("(hover: hover) and (pointer: fine)").matches;
      const idea = LAB.copy.ideas[2];

      /* ---------- data: the lab's one roster, per neighborhood ---------- */
      const roster = LAB.mock.places(360);
      const total = LAB.copy.stats.establishments;
      const DATA = HOODS.map(([name, a, b]) => {
        const here = roster.filter((p) => p.neighborhood === name);
        const latest = here.slice().sort((x, y) => (x.inspected < y.inspected ? 1 : -1))[0];
        return { name, photos: [a, b], count: Math.round((here.length / roster.length) * total), latest };
      });

      /* ---------- DOM ---------- */
      const items = DATA.map((d, i) => {
        const word = h("span", { class: "np-word lab-display" }, d.name);
        const sr = h("span", { class: "sr-only" }, ". " + d.count.toLocaleString("en-US") + " kitchens. Latest result: " + d.latest.name + ", " + WORD[d.latest.result] + ", inspected " + LAB.formatDate(d.latest.inspected) + ".");
        const btn = h("button", { type: "button", class: "np-name", "aria-pressed": "false" }, word, sr);
        const ph = d.photos.map((id, k) => {
          const el = h("span", { class: "np-ph np-ph--" + (k ? "r" : "l"), "aria-hidden": "true" }, LAB.media.img(id, { alt: "", sizes: "160px", eager: true }));
          return el;
        });
        const li = h("li", { class: "np-item" }, ph[0], btn, h("span", { class: "np-sep", "aria-hidden": "true" }), ph[1]);
        btn.addEventListener("pointerenter", (e) => { if (fine && e.pointerType === "mouse") activate(i, "hover"); });
        btn.addEventListener("focus", () => activate(i, "focus"));
        btn.addEventListener("click", () => { tapped = performance.now(); activate(i, "tap"); });
        return { d, li, btn, word, ph };
      });
      const flow = h("ul", { class: "np-flow", "aria-label": "Boston neighborhoods" }, items.map((it) => it.li));
      const rule = h("div", { class: "np-rule", "aria-hidden": "true" });
      const list = h("div", { class: "np-list" }, rule, flow);
      const cHood = h("div", { class: "np-cell" }), cCount = h("div", { class: "np-cell" }), cLatest = h("div", { class: "np-cell np-cell--latest" });
      const read = h("div", { class: "np-read" }, cHood, cCount, cLatest);
      const ghost = preview ? h("div", { class: "np-ghost", "aria-hidden": "true" }) : null;
      if (ghost) ghost.innerHTML = '<svg viewBox="0 0 20 24" width="20" height="24"><path d="M2 1.5v18.2l4.6-4.4 3.1 7 3-1.3-3-6.9h6.5Z"/></svg>';
      const screen = h("div", { class: "np" },
        h("div", { class: "np-head" },
          h("div", { class: "np-head-l" },
            h("p", { class: "lab-label" }, LAB.icon("pin"), idea.short),
            h("h3", { class: "lab-display np-h" }, idea.headline)),
          h("div", { class: "np-head-r" },
            h("p", { class: "np-line" }, idea.line),
            h("p", { class: "lab-label" }, "Latest result · as of " + LAB.copy.asOf))),
        list, read, ghost);
      root.append(h("style", null, CSS), screen);

      /* ---------- readout ---------- */
      function fillRead(d) {
        cHood.replaceChildren(h("span", { class: "np-hood" }, LAB.icon("pin"), d.name));
        cCount.replaceChildren(h("span", { class: "np-count" }, d.count.toLocaleString("en-US") + " kitchens"));
        cLatest.replaceChildren(h("span", null, h("span", { class: "lab-label" }, "Latest"), h("span", { class: "np-place" }, d.latest.name), LAB.status(d.latest.result, d.latest.inspected, { size: narrow ? "sm" : null })));
      }

      /* ---------- activation ---------- */
      let active = -1, narrow = false, tapped = 0;
      function showPhotos(it, on, animate) {
        it.ph.forEach((el, k) => {
          const rot = ROT[k];
          if (!animate) { gsap.set(el, on ? { autoAlpha: 1, scale: 1, rotation: rot, x: 0 } : { autoAlpha: 0, scale: 0.1, rotation: rot + (k ? 14 : -14) }); return; }
          if (on) gsap.fromTo(el, { autoAlpha: 1, scale: 0.1, rotation: rot + (k ? 16 : -16) }, { scale: 1, rotation: rot, duration: POP, ease: E_POP, overwrite: true, delay: k * 0.03 });
          else gsap.to(el, { scale: 0.15, autoAlpha: 0, rotation: rot + (k ? 10 : -10), duration: 0.2, ease: "power2.in", overwrite: true });
        });
        // phones: the name slides aside to make room for the left photo
        if (narrow) {
          const shift = on ? it.ph[0].offsetWidth + Math.round(parseFloat(getComputedStyle(flow).fontSize) * 0.14) : 0;
          if (animate) gsap.to(it.btn, { x: shift, duration: on ? POP : 0.25, ease: on ? E_POP : "power2.out", overwrite: true });
          else gsap.set(it.btn, { x: shift });
        } else gsap.set(it.btn, { x: 0 });
        it.btn.setAttribute("aria-pressed", String(on));
      }
      function activate(i, via, instant) {
        if (i === active) return;
        const animate = !reduced && !instant;
        if (active >= 0) showPhotos(items[active], false, animate);
        const prev = active;
        active = i;
        showPhotos(items[i], true, animate);
        if (animate && prev >= 0) {
          gsap.timeline()
            .to(read.children, { yPercent: -35, autoAlpha: 0, duration: 0.14, ease: "power2.in", overwrite: true })
            .add(() => fillRead(DATA[i]))
            .fromTo(read.children, { yPercent: 35, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.36, ease: E_UI });
        } else fillRead(DATA[i]);
        positionSeps();
      }

      /* ---------- layout: fit the type, hide dashes at line ends ---------- */
      function positionSeps() {
        items.forEach((it, k) => {
          const next = items[k + 1];
          const sameLine = !narrow && next && Math.abs(next.li.offsetTop - it.li.offsetTop) < 4;
          it.li.classList.toggle("no-sep", !sameLine);
          const sep = it.li.querySelector(".np-sep");
          const nearActive = k === active || k === active - 1;
          sep.style.opacity = nearActive ? "0" : "";
        });
      }
      function layout() {
        if (ctx.signal.aborted) return;
        const W = screen.clientWidth || 1;
        narrow = W < 720;
        screen.classList.toggle("is-narrow", narrow);
        const sb = preview ? 0 : Math.max(0, Math.round(window.innerHeight - ctx.screenHeight()));
        screen.style.setProperty("--np-sb", sb + "px");
        const gut = parseFloat(getComputedStyle(list).paddingLeft) || 20;
        const availW = W - 2 * gut;
        if (narrow) {
          // longest name + a photo on each side must fit the width
          flow.style.setProperty("--np-fs", "100px");
          const widest = Math.max(...items.map((it) => it.word.scrollWidth));
          const fs = Math.max(28, Math.min(58, availW / (widest / 100 + 2.25)));
          flow.style.setProperty("--np-fs", fs.toFixed(1) + "px");
          items.forEach((it) => it.li.style.setProperty("--np-r", Math.round(it.word.scrollWidth + it.ph[0].offsetWidth + fs * 0.28) + "px"));
        } else {
          let fs = Math.min(132, W * 0.084);
          flow.style.setProperty("--np-fs", fs.toFixed(1) + "px");
          const availH = () => list.clientHeight - parseFloat(getComputedStyle(list).paddingTop) - parseFloat(getComputedStyle(list).paddingBottom);
          for (let n = 0; n < 24 && fs > 34 && (flow.offsetHeight > availH() || flow.scrollWidth > availW + 1); n++) {
            fs *= 0.95;
            flow.style.setProperty("--np-fs", fs.toFixed(1) + "px");
          }
        }
        positionSeps();
        if (active >= 0) showPhotos(items[active], true, false);
        if (narrow) readLine();
      }

      /* ---------- phones: the name on the reading line is the active one ---------- */
      let rq = 0;
      function readLine() {
        rq = 0;
        if (!narrow || ctx.signal.aborted) return;
        if (performance.now() - tapped < 700) return;
        const y = rule.getBoundingClientRect().top;
        let best = 0, bestD = Infinity;
        items.forEach((it, k) => {
          const r = it.li.getBoundingClientRect();
          const d = y < r.top ? r.top - y : y > r.bottom ? y - r.bottom : 0;
          if (d < bestD) { bestD = d; best = k; }
        });
        activate(best, "read");
      }
      const onScroll = () => { if (narrow && !rq) rq = requestAnimationFrame(readLine); };
      ctx.scroller.addEventListener("scroll", onScroll, { passive: true });

      // start on Beacon Hill (phones: whatever sits on the reading line)
      layout();
      activate(START, "init", true);
      const ro = new ResizeObserver(() => layout());
      ro.observe(screen);
      const roFlow = new ResizeObserver(() => positionSeps());   // a late font swap re-wraps the lines
      roFlow.observe(flow);
      const onFonts = () => { if (!ctx.signal.aborted) layout(); };
      if (document.fonts) { document.fonts.ready.then(onFonts); document.fonts.addEventListener("loadingdone", onFonts); }

      /* ---------- preview ---------- */
      let tour = null;
      function local(el) {
        const s = screen.getBoundingClientRect(), r = el.getBoundingClientRect(), k = ctx.scale || 1;
        return { x: (r.left - s.left) / k, y: (r.top - s.top) / k, w: r.width / k, h: r.height / k };
      }
      return {
        play() {
          if (reduced) return;
          if (narrow) {
            // the preview's own screen scrolls the names past the reading line and back
            const sc = ctx.scroller, P = { y: 0 };
            const max = () => Math.max(0, sc.scrollHeight - sc.clientHeight);
            tour = gsap.timeline({ repeat: -1, yoyo: true, delay: 0.6, repeatDelay: 0.8 })
              .to(P, { y: 1, duration: 7, ease: "sine.inOut", onUpdate: () => { sc.scrollTop = P.y * max(); readLine(); } });
            return;
          }
          const order = [5, 9, 1, 10, 7, 2];
          const P = { x: 0, y: 0 };
          const start = local(items[START].word);
          P.x = start.x + start.w * 0.5; P.y = start.y + start.h * 0.55;
          gsap.set(ghost, { autoAlpha: 1, x: P.x, y: P.y });
          tour = gsap.timeline({ repeat: -1, delay: 0.3, onUpdate: () => gsap.set(ghost, { x: P.x - 2, y: P.y - 1 }) });
          order.forEach((i) => {
            tour.to(P, { x: () => { const r = local(items[i].word); return r.x + r.w * 0.45; }, y: () => { const r = local(items[i].word); return r.y + r.h * 0.55; }, duration: 0.55, ease: "power2.inOut" }, "+=0.85")
              .call(() => activate(i, "hover"));
          });
        },
        replay() {
          const a = active;
          active = -1;
          items.forEach((it) => showPhotos(it, false, false));
          activate(a < 0 ? START : a, "init", false);
        },
        destroy() {
          if (tour) tour.kill();
          ctx.scroller.removeEventListener("scroll", onScroll);
          cancelAnimationFrame(rq);
          ro.disconnect();
          roFlow.disconnect();
          if (document.fonts) document.fonts.removeEventListener("loadingdone", onFonts);
          gsap.killTweensOf([...read.children, ...items.flatMap((it) => [it.btn, ...it.ph])]);
        },
      };
    },
  });
})();
