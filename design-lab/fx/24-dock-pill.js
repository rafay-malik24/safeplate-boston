/* 24 Dock pill · after Phantom (REF-N01b). Device frame: a SafePlate "Nearby" feed laid out as a
   hairline grid of kitchens (labels in the corners, a dated sticker each). After the intro (photos
   settle as the grid comes in, the top bar fades in at 400 ms) a frosted pill nav docks into the bottom
   centre: the pill rises 96 px in 950 ms on cubic-bezier(0.188, 0.962, 0.272, 1), its items follow
   90 ms apart (768 ms, cubic-bezier(0.146, 0.985, 0.474, 0.985)), the round Search button with them. The
   active item is a lime indicator that carries its own dark copy of the labels, so the text flips colour
   exactly where the indicator is; it travels between items in 600 ms on Phantom's
   cubic-bezier(1, 0.01, 0.22, 1). A smaller pill on phones. Reduced motion: docked, instant moves.
   Written from scratch; no code, assets or copy from the reference. */
(function () {
  "use strict";
  const h = LAB.h;
  const E = {
    dock: CustomEase.create("fx24-dock", "0.188,0.962,0.272,1"),
    item: CustomEase.create("fx24-item", "0.146,0.985,0.474,0.985"),
    move: CustomEase.create("fx24-move", "1,0.01,0.22,1"),
    ui: CustomEase.create("fx24-ui", "0.5,1,0.89,1"),
  };
  const T = { rise: 96, dock: 0.95, item: 0.768, stagger: 0.09, move: 0.6, ui: 0.3 };
  // photo per kind of place; dishes only beside a Pass, rooms and ingredients beside the rest
  const DISH = { "Oyster Bar": "oysters-on-ice", "Bagel Co.": "bagels-stacked", "Pho": "pho-overhead", "Taqueria": "tacos-beef-cilantro", "Bakery": "croissants-baking-sheet", "Slice": "pizza-slice-paper", "Curry House": "curry-steel-bowls", "Sushi Counter": "sushi-salmon-pink", "Cannoli Shop": "cannoli-orange", "Chowder Hall": "clam-chowder" };
  const NEUTRAL = { "Diner": "table-detail-wood", "Grill": "bell-peppers-market", "Market": "eggs-carton-grid", "Café": "table-setting-glassware", "Tea Room": "teal-banquette", "Kitchen": "canisters-labeled" };
  const MIX = { pass: 7, conditional: 2, fail: 1 }; // the roster's own ~70 / 20 / 10 split
  const NAV = [
    { key: "nearby", label: "Nearby", idea: 2, eye: "Nearby · Boston" },
    { key: "insights", label: "Insights", idea: 6, eye: "Insights · Boston-wide" },
    { key: "following", label: "Following", idea: 5, eye: "Following · 3 places" },
  ];
  let seq = 0;

  /* A fair sample of the canonical roster, in roster order: its own pass / conditional / fail split,
     one place per kind; places singled out as Conditional or Fail carry neutral names. */
  function kitchens() {
    const seen = new Set(), kinds = new Set(), left = Object.assign({}, MIX), out = [];
    const kindOf = (name) => Object.keys(DISH).concat(Object.keys(NEUTRAL)).find((k) => name.endsWith(" " + k));
    for (const p of LAB.mock.places(360)) {
      if (seen.has(p.id)) continue;
      seen.add(p.id);
      const k = kindOf(p.name);
      if (!k || kinds.has(k) || !left[p.result]) continue;
      const img = p.result === "pass" ? DISH[k] : NEUTRAL[k];
      if (!img) continue;
      kinds.add(k); left[p.result]--;
      out.push({ p, img });
      if (out.length === 10) break;
    }
    return out;
  }

  /* the darker of --bg / --ink (shadows stay dark in light mode too) */
  function darkToken(el) {
    const cs = getComputedStyle(el);
    const lum = (v) => {
      const m = /^#?([0-9a-f]{6})$/i.exec(String(v).trim());
      if (!m) return 0.5;
      const n = parseInt(m[1], 16);
      const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; });
      return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    };
    return lum(cs.getPropertyValue("--bg")) <= lum(cs.getPropertyValue("--ink")) ? "var(--bg)" : "var(--ink)";
  }

  const CSS = `
.fx24{position:relative;min-height:calc(var(--stage-h) * 1.6);--top:76px;--dock:106px;background:var(--bg);color:var(--ink);--glass:color-mix(in srgb,var(--surface-2) 74%,transparent);--edge:color-mix(in srgb,var(--lime) 16%,transparent);--pad:5px;--shade:var(--bg)}
.fx24 a,.fx24 button{-webkit-tap-highlight-color:transparent}
.fx24-fade{position:fixed;z-index:5;left:0;right:0;bottom:0;height:var(--dock);background:linear-gradient(color-mix(in srgb,var(--bg) 0%,transparent),color-mix(in srgb,var(--bg) 92%,transparent) 62%);pointer-events:none}
.fx24-top{position:fixed;z-index:5;top:0;left:0;right:0;display:flex;align-items:center;gap:16px;height:var(--top);padding:0 var(--gutter);background:var(--bg);border-bottom:1px solid var(--line)}
.fx24-brand{display:inline-flex;align-items:center;min-height:44px;color:var(--accent-text);text-decoration:none;font-size:23px;line-height:1}
.fx24-info{margin:0 auto 0 clamp(16px,6cqw,90px)}
.fx24-sign{display:inline-flex;align-items:center;min-height:46px;padding:0 22px;border-radius:999px;background:var(--lime);color:var(--on-lime);font-weight:600;text-decoration:none;white-space:nowrap}
.fx24-find{display:none;place-items:center;width:46px;height:46px;border:1px solid var(--edge);border-radius:50%;background:var(--glass);color:var(--ink);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);cursor:pointer}
.fx24-find .lab-icon,.fx24-search .lab-icon{width:20px;height:20px}
/* the feed */
.fx24-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));margin:0;padding:var(--top) 0 calc(var(--dock) + 24px);list-style:none}
.fx24-grid>li{position:relative;display:grid;grid-template-rows:auto 1fr auto;gap:12px;min-width:0;padding:14px;border-right:1px solid var(--line);border-bottom:1px solid var(--line)}
.fx24-lead{grid-column:span 2;grid-template-rows:auto 1fr!important;min-height:calc(var(--stage-h) - var(--top) - var(--dock));padding:clamp(18px,2.6cqw,34px)!important}
/* the first row fills the screen above the dock zone, so at rest no sticker sits under the pill */
.fx24-grid>li:nth-child(-n+3):not(.fx24-lead) .fx24-ph{width:100%;aspect-ratio:auto;min-height:150px}
.fx24-tags{display:flex;justify-content:space-between;gap:8px;margin:0}
.fx24-ph{width:64%;margin:0 auto;aspect-ratio:1;overflow:hidden;border-radius:3px}
.fx24-ph img{width:100%;height:100%;object-fit:cover}
.fx24-meta{display:grid;gap:8px;justify-items:start}
.fx24-meta strong{font-size:15px;font-weight:600;line-height:1.25}
.fx24-eye{display:flex;align-items:center;gap:8px}
.fx24-eye .lab-icon{width:16px;height:16px}
.fx24-mask{align-self:end;overflow:clip;padding-bottom:.08em}
.fx24-h{margin:0;font-size:clamp(38px,5.2cqw,76px);color:var(--accent-text);text-wrap:balance}
.fx24-line{margin:14px 0 0;max-width:34ch;font-size:clamp(15px,1.4cqw,18px);line-height:1.45}
/* the dock */
.fx24-dock{position:fixed;z-index:6;left:0;right:0;bottom:24px;display:flex;justify-content:center;pointer-events:none}
.fx24-pill{position:relative;pointer-events:auto;border:1px solid var(--edge);border-radius:48px;background:var(--glass);-webkit-backdrop-filter:blur(10px) saturate(1.1);backdrop-filter:blur(10px) saturate(1.1);overflow:hidden;box-shadow:0 14px 36px -14px color-mix(in srgb,var(--shade) 70%,transparent)}
.fx24-row{display:flex;gap:2px;margin:0;padding:var(--pad);list-style:none}
.fx24-item{display:inline-flex;align-items:center;justify-content:center;min-height:46px;padding:0 22px;border-radius:999px;color:var(--ink);font-size:16px;font-weight:500;line-height:1;text-decoration:none;white-space:nowrap}
.fx24-item:focus-visible{outline:2px solid var(--focus);outline-offset:-4px}
.fx24-ind{position:absolute;inset:0;z-index:2;background:var(--lime);pointer-events:none;clip-path:inset(5px 100% 5px 5px round 999px)}
.fx24-ind .fx24-item{color:var(--on-lime)}
.fx24-search{position:fixed;z-index:6;right:var(--gutter);bottom:24px;display:grid;place-items:center;width:58px;height:58px;border:1px solid var(--edge);border-radius:50%;background:var(--glass);color:var(--ink);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);cursor:pointer}
@container (max-width: 999px){ .fx24-grid{grid-template-columns:repeat(3,minmax(0,1fr))} }
@container (max-width: 759px){
  .fx24{--top:64px;--dock:84px}
  .fx24-top{gap:8px;padding:0 14px 0 var(--gutter)}
  .fx24-brand{font-size:21px;margin-right:auto}
  .fx24-info,.fx24-search{display:none}
  .fx24-find{display:grid}
  .fx24-sign{min-height:46px;padding:0 16px}
  .fx24-grid{grid-template-columns:minmax(0,1fr)}
  .fx24-grid>li:nth-child(-n+3):not(.fx24-lead) .fx24-ph{aspect-ratio:1;min-height:0}
  .fx24-lead{grid-column:auto}
  .fx24-grid>li{border-right:0}
  .fx24-grid>li:not(.fx24-lead){grid-template-columns:38% minmax(0,1fr);grid-template-rows:auto 1fr;column-gap:14px;border-right:0}
  .fx24-grid>li:not(.fx24-lead) .fx24-tags{grid-column:1/-1}
  .fx24-ph{width:100%}
  .fx24-meta{align-content:end}
  .fx24-h{font-size:11cqw}
  .fx24-dock{bottom:16px}
  .fx24{--pad:4px}
  .fx24-item{min-height:44px;padding:0 15px;font-size:14px}
}`;

  LAB.register({
    id: "24",
    slug: "dock-pill",
    name: "Dock pill",
    category: "nav",
    idea: 2,
    inspiredBy: {
      site: "Phantom", designer: "Phantom", award: "Awwwards SOTD + Developer Award", year: 2025, url: "https://www.phantom.land/",
      effect: "a frosted pill nav docks into the bottom centre after the intro, rising 96 px on a strong ease-out, its items following 90 ms apart; a smaller pill on phones; the active item is a solid inner pill",
      measured: "pill y +96 px → 0, 950 ms cubic-bezier(0.188, 0.962, 0.272, 1) (fit rmse 0.001); items follow ~90 ms later, 768 ms cubic-bezier(0.146, 0.985, 0.474, 0.985); header items 300 ms cubic-bezier(0.5, 1, 0.89, 1) at 400 ms; CSS transforms 600 ms cubic-bezier(1, 0.01, 0.22, 1); pill radius 48 px, blur 10 px, 309 × 55 at 1440, 195 × 43 at 390",
    },
    scroll: false,
    frame: "device",
    height: 1.6,
    mount(root, ctx) {
      const reduced = ctx.reducedMotion;
      const preview = ctx.mode === "preview";
      const uid = "fx24-" + ++seq;
      const D = (s) => (reduced ? 0 : s);
      const stop = (e) => e.preventDefault();

      /* ---------- top bar ---------- */
      const top = h("header", { class: "fx24-top" },
        h("a", { class: "fx24-brand lab-display", href: "#", onclick: stop }, "SafePlate"),
        h("p", { class: "fx24-info lab-label" }, "Boston · inspections as of " + LAB.copy.asOf),
        h("button", { type: "button", class: "fx24-find", "aria-label": "Search" }, LAB.icon("search")),
        h("a", { class: "fx24-sign", href: "#", onclick: stop }, "Sign in"));

      /* ---------- the feed ---------- */
      const eye = h("span", null, NAV[0].eye);
      const head = h("h3", { class: "fx24-h lab-display", id: uid + "-h" }, LAB.copy.ideas[2].headline);
      const line = h("p", { class: "fx24-line" }, LAB.copy.ideas[2].line);
      const lead = h("li", { class: "fx24-lead" },
        h("p", { class: "fx24-eye lab-label" }, LAB.icon("pin"), eye),
        h("div", { class: "fx24-mask" }, h("div", { class: "fx24-swap" }, head, line)));
      const cells = kitchens().map(({ p, img }) => h("li", null,
        h("p", { class: "fx24-tags" }, h("span", { class: "lab-label" }, p.neighborhood), h("span", { class: "lab-label" }, p.id)),
        h("div", { class: "fx24-ph" }, LAB.media.img(img, { alt: "", sizes: "(max-width: 760px) 40vw, 240px" })),
        h("div", { class: "fx24-meta" }, h("strong", null, p.name), LAB.status(p.result, p.inspected, { size: "sm" }))));
      const grid = h("ul", { class: "fx24-grid", "aria-labelledby": uid + "-h" }, lead, cells);

      /* ---------- the dock ---------- */
      const links = NAV.map((n) => h("a", { class: "fx24-item", href: "#", onclick: (e) => { e.preventDefault(); stopDemo(); go(n.key, true); } }, n.label));
      const row = h("ul", { class: "fx24-row" }, links.map((a) => h("li", null, a)));
      const copies = NAV.map((n) => h("span", { class: "fx24-item" }, n.label));
      const ind = h("div", { class: "fx24-ind", "aria-hidden": "true" }, h("div", { class: "fx24-row" }, copies.map((c) => h("span", null, c))));
      const pill = h("nav", { class: "fx24-pill", "aria-label": "SafePlate" }, row, ind);
      const dock = h("div", { class: "fx24-dock" }, pill);
      const search = h("button", { type: "button", class: "fx24-search", "aria-label": "Search" }, LAB.icon("search"));

      const app = h("div", { class: "fx24" }, h("style", null, CSS), top, grid, h("div", { class: "fx24-fade", "aria-hidden": "true" }), dock, search);
      root.append(app);
      app.style.setProperty("--shade", darkToken(app));

      /* ---------- indicator: one lime layer clipped to the active item ---------- */
      const box = { t: 5, r: 0, b: 5, l: 5 };
      const draw = () => { ind.style.clipPath = "inset(" + box.t + "px " + box.r + "px " + box.b + "px " + box.l + "px round 999px)"; };
      const geo = (el) => ({ t: el.offsetTop, l: el.offsetLeft, r: pill.clientWidth - el.offsetLeft - el.offsetWidth, b: pill.clientHeight - el.offsetTop - el.offsetHeight });
      let current = "nearby";
      const idx = (k) => NAV.findIndex((n) => n.key === k);
      function place(k, animate) {
        const g = geo(links[idx(k)]);
        if (animate && !reduced) gsap.to(box, Object.assign({ duration: T.move, ease: E.move, overwrite: true, onUpdate: draw }, g));
        else { gsap.killTweensOf(box); Object.assign(box, g); draw(); }
      }
      function setCurrent(k) { links.forEach((a, i) => { if (NAV[i].key === k) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); }); }

      const swapEl = lead.querySelector(".fx24-swap");
      function go(k, user) {
        if (k === current) return;
        current = k;
        setCurrent(k);
        place(k, true);
        const n = NAV[idx(k)], idea = LAB.copy.ideas[n.idea];
        const apply = () => { head.textContent = idea.headline; line.textContent = idea.line; eye.textContent = n.eye; };
        if (reduced) apply();
        else {
          gsap.timeline()
            .to(swapEl, { yPercent: -102, duration: T.ui, ease: "power2.in", overwrite: true })
            .call(apply)
            .fromTo(swapEl, { yPercent: 102 }, { yPercent: 0, duration: T.ui, ease: E.ui });
        }
        const sc = ctx.scroller instanceof Element ? ctx.scroller : null;
        if (user && sc && sc.scrollTop > 0) { if (reduced) sc.scrollTop = 0; else gsap.to(sc, { scrollTop: 0, duration: 0.6, ease: E.move, overwrite: true }); }
      }

      /* ---------- the intro: grid settles, top bar fades in, the pill docks ---------- */
      const photos = cells.map((c) => c.querySelector(".fx24-ph img"));
      const chrome = Array.from(top.children);
      let intro = null;
      function hideDock() { gsap.set([pill, search], { y: T.rise }); gsap.set(links.concat(copies), { y: 0 }); }
      function dockIn(at) {
        const tl = gsap.timeline();
        const pairs = links.map((a, i) => [a, copies[i]]);
        tl.fromTo(pill, { y: T.rise }, { y: 0, duration: T.dock, ease: E.dock }, at)
          .fromTo(search, { y: T.rise }, { y: 0, duration: T.dock, ease: E.dock }, at + T.stagger);
        pairs.forEach((p, i) => tl.fromTo(p, { y: 34 }, { y: 0, duration: T.item, ease: E.item }, at + T.stagger * (i + 1)));
        return tl;
      }
      function runIntro() {
        if (intro) intro.kill();
        place(current, false);
        const tl = gsap.timeline();
        tl.fromTo(photos, { scale: 1.14, opacity: 0 }, { scale: 1, opacity: 1, duration: 1.1, ease: "expo.out", stagger: { each: 0.045, from: "start" } }, 0)
          .fromTo(chrome, { opacity: 0 }, { opacity: 1, duration: T.ui, ease: E.ui, stagger: 0.05 }, 0.4)
          .add(dockIn(0.7), 0);
        intro = ctx.add(() => tl);
        return tl;
      }

      /* ---------- demo / loop ---------- */
      const timers = [];
      let demoOn = false;
      const later = (s, fn) => { const c = gsap.delayedCall(s, fn); timers.push(c); return c; };
      function stopDemo() { demoOn = false; while (timers.length) timers.pop().kill(); }
      function walk(t0, back) {
        later(t0, () => go("insights"));
        later(t0 + 1.4, () => go(back ? "nearby" : "following"));
        if (!back) later(t0 + 2.8, () => go("nearby"));
      }
      function loop() {
        stopDemo(); demoOn = true;
        runIntro();
        walk(2.0, false);
        later(6.2, () => gsap.to([pill, search], { y: T.rise, duration: 0.5, ease: "power3.in" }));
        later(7.0, loop);
      }

      setCurrent(current);
      let io = null;
      if (reduced) place(current, false);
      else {
        hideDock();
        gsap.set(chrome, { opacity: 0 });
        gsap.set(photos, { opacity: 0 });
        if (!preview) {
          io = new IntersectionObserver((en) => {
            if (!en.some((e) => e.isIntersecting)) return;
            io.disconnect(); io = null;
            demoOn = true; runIntro(); walk(2.0, true);
          }, { threshold: 1 });
          io.observe(top.firstChild);
        }
      }
      requestAnimationFrame(() => place(current, false));
      app.addEventListener("pointerdown", () => { if (demoOn) stopDemo(); });
      app.addEventListener("keydown", () => { if (demoOn) stopDemo(); });

      const ro = new ResizeObserver(() => place(current, false));
      ro.observe(pill);

      return {
        play() { if (!reduced) loop(); },
        replay() {
          if (io) { io.disconnect(); io = null; }
          stopDemo();
          current = "nearby"; setCurrent(current);
          head.textContent = LAB.copy.ideas[2].headline; line.textContent = LAB.copy.ideas[2].line; eye.textContent = NAV[0].eye;
          gsap.set(swapEl, { yPercent: 0 });
          if (reduced) { place(current, false); return; }
          hideDock();
          demoOn = true; runIntro(); walk(2.0, true);
        },
        destroy() {
          stopDemo();
          ro.disconnect();
          if (io) io.disconnect();
          if (intro) intro.kill();
          gsap.killTweensOf([box, swapEl, pill, search, photos, chrome, links, copies]);
          if (ctx.scroller instanceof Element) gsap.killTweensOf(ctx.scroller);
        },
      };
    },
  });
})();
