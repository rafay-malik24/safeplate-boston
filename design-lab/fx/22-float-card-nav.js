/* 22 Floating card nav · after Dapper (Dennis Snellenberg + Dylan Brouwer, REF-N01; phone burger REF-N04b).
   Device frame: a SafePlate "Nearby" page with a lime nav card floating top centre. One highlight
   slides and resizes between the items (clip-path inset on one layer, 300 ms, Dapper's single curve
   cubic-bezier(0.625, 0.05, 0, 1)). Nearby and Insights are disclosure buttons (hover with a 150 ms
   intent, or click): the card's own surface morphs downward into a taller panel of tiles (600 ms, same
   curve; tiles fade in 300 ms) while the page dims (300 ms ease); moving between the two triggers
   resizes the panel. The card gains a shadow once the screen scrolls (600 ms). Phones: a two-bar burger
   in a dark square turns into an X (600 ms, same curve) while the card expands into stacked rounded rows
   (rows: transform 600 ms + opacity 300 ms at 100 ms; Sign in row at 100/200 ms). Escape closes and
   returns focus. Reduced motion: instant states. Written from scratch; no code, assets or copy from the
   reference. */
(function () {
  "use strict";
  const h = LAB.h;
  const EASE = CustomEase.create("fx22-dapper", "0.625,0.05,0,1");
  const CSS_EASE = CustomEase.create("fx22-css-ease", "0.25,0.1,0.25,1");
  const T = { hl: 0.3, panel: 0.6, fade: 0.3, dim: 0.3, shadow: 0.6, burger: 0.6, intent: 0.15 };
  const NEAR = { label: "Beacon Hill", at: [42.358, -71.0702] };
  let seq = 0;

  function nearest(n) {
    const t = Math.PI / 180, R = 3958.8;
    const miles = (p) => { const dl = (p.lat - NEAR.at[0]) * t, dn = (p.lng - NEAR.at[1]) * t; const x = Math.sin(dl / 2) ** 2 + Math.cos(NEAR.at[0] * t) * Math.cos(p.lat * t) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
    const seen = new Set();
    return LAB.mock.places(360).filter((p) => !seen.has(p.id) && seen.add(p.id))
      .map((p) => Object.assign({ mi: miles(p) }, p))
      .sort((a, b) => (a.neighborhood === NEAR.label ? 0 : 1) - (b.neighborhood === NEAR.label ? 0 : 1) || a.mi - b.mi).slice(0, n);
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
.fx22{position:relative;min-height:calc(var(--stage-h) * 1.9);background:var(--bg);color:var(--ink);--c:cubic-bezier(.625,.05,0,1);--tint:color-mix(in srgb,var(--on-lime) 7%,var(--lime));--tint2:color-mix(in srgb,var(--on-lime) 13%,var(--lime));--bar:56px;--shade:var(--bg)}
.fx22-nav{position:fixed;z-index:5;top:16px;left:0;right:0;margin:0 auto;width:min(820px,calc(100% - 2 * var(--gutter)));height:var(--bar);color:var(--on-lime);font-size:15px;line-height:1.2}
.fx22-nav :focus-visible{outline:2px solid var(--on-lime);outline-offset:2px}
.fx22 a,.fx22 button{-webkit-tap-highlight-color:transparent}
.fx22-shadow{position:absolute;left:0;right:0;top:0;height:var(--bar);border-radius:14px;box-shadow:0 18px 40px -12px color-mix(in srgb,var(--shade) 70%,transparent),0 3px 10px color-mix(in srgb,var(--shade) 40%,transparent);opacity:0;pointer-events:none}
.fx22-surface{position:absolute;left:0;right:0;top:0;height:var(--bar);background:var(--lime);border-radius:14px;clip-path:inset(0 0 0 0 round 14px)}
.fx22-hl{position:absolute;z-index:2;left:0;right:0;top:0;height:var(--bar);background:var(--tint2);opacity:0;pointer-events:none;clip-path:inset(6px 100% 6px 0 round 10px)}
.fx22-bar{position:relative;z-index:3;height:var(--bar);display:flex;align-items:center;gap:6px;padding:6px}
.fx22-brand{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 12px 0 10px;border-radius:10px;color:var(--on-lime);text-decoration:none;font-size:21px;line-height:1;white-space:nowrap}
.fx22-brand i{width:9px;height:9px;border-radius:50%;background:var(--on-lime)}
.fx22-items{display:flex;align-items:center;gap:2px;margin:0 auto;padding:0;list-style:none}
.fx22-item{display:inline-flex;align-items:center;gap:7px;min-height:44px;padding:0 14px;border:0;border-radius:10px;background:none;color:var(--on-lime);font:inherit;font-weight:600;text-decoration:none;white-space:nowrap;cursor:pointer}
.fx22-item .lab-icon{width:14px;height:14px;transition:rotate .3s var(--c)}
.fx22-item[aria-expanded="true"] .lab-icon{rotate:45deg}
.fx22-item[aria-current="page"]{text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:6px}
.fx22-cta{display:inline-flex;align-items:center;gap:10px;min-height:44px;padding:0 6px 0 14px;border-radius:10px;color:var(--on-lime);font-weight:600;text-decoration:none;white-space:nowrap}
.fx22-sq{position:relative;flex:none;display:block;width:32px;height:32px;border-radius:8px;background:var(--on-lime);color:var(--lime);overflow:hidden;transition:transform .45s cubic-bezier(.35,1.5,.6,1)}
.fx22-ar{position:absolute;inset:0;display:grid;place-items:center;transition:transform .6s var(--c)}
.fx22-ar+.fx22-ar{transform:translate(-100%,100%)}
.fx22-ar .lab-icon{width:16px;height:16px;rotate:-45deg}
.fx22-cta:hover .fx22-sq,.fx22-tile:hover .fx22-sq,.fx22-tile.is-hot .fx22-sq{transform:scale(1.1)}
:is(.fx22-cta:hover,.fx22-tile:hover,.fx22-tile.is-hot,.fx22-row:hover) .fx22-ar:first-child{transform:translate(100%,-100%)}
:is(.fx22-cta:hover,.fx22-tile:hover,.fx22-tile.is-hot,.fx22-row:hover) .fx22-ar+.fx22-ar{transform:none}
/* dropdown panels: positioned in the card, revealed by the surface's clip */
.fx22-drop{position:absolute;z-index:3;left:0;right:0;top:var(--bar);display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;padding:2px 8px 8px;visibility:hidden;opacity:0}
.fx22-tile{position:relative;display:grid;align-content:start;gap:3px;min-height:44px;padding:8px 8px 14px;border-radius:10px;background:var(--tint);color:var(--on-lime);text-decoration:none;transition:background-color .2s ease-in-out}
.fx22-tile:hover,.fx22-tile.is-hot{background:var(--tint2)}
.fx22-tile img{width:100%;height:auto;aspect-ratio:16/10;object-fit:cover;border-radius:6px;margin-bottom:9px}
.fx22-tile b{font-size:16px;font-weight:650;padding-right:40px}
.fx22-tl{font-size:13.5px;line-height:1.35;max-width:26ch;padding-right:40px}
.fx22-tile .fx22-sq{position:absolute;right:10px;bottom:10px;width:28px;height:28px;border-radius:7px}
.fx22-tile .fx22-ar .lab-icon{width:14px;height:14px}
.fx22-drop--stats .fx22-tile{padding:14px 14px 16px;gap:6px}
.fx22-num{font-family:var(--font-display);font-weight:var(--display-weight);letter-spacing:var(--display-tracking);font-stretch:var(--display-stretch);font-variation-settings:var(--display-variation);font-size:46px;line-height:.9;margin-bottom:6px}
.fx22-asof{font-family:var(--font-mono);font-size:12px;letter-spacing:.06em;text-transform:uppercase;margin-top:6px}
/* phones: burger + stacked rows */
.fx22-burger{display:none;position:relative;flex:none;width:44px;height:44px;margin-left:auto;border:0;border-radius:9px;background:var(--on-lime);cursor:pointer}
.fx22-burger i{position:absolute;left:13px;top:21px;width:18px;height:2px;border-radius:1px;background:var(--lime)}
.fx22-sheet{display:none;position:absolute;z-index:3;left:0;right:0;top:var(--bar);padding:0 8px 8px;visibility:hidden}
.fx22-rows{display:grid;gap:6px;margin:0;padding:0;list-style:none}
.fx22-row{display:flex;align-items:center;gap:12px;min-height:54px;padding:0 16px;border-radius:10px;background:var(--tint);color:var(--on-lime);font-size:19px;font-weight:650;text-decoration:none}
.fx22-row .lab-icon{width:20px;height:20px}
.fx22-row--cta{justify-content:space-between;margin-top:8px;padding-right:11px}
/* the dim layer */
.fx22-dim{position:fixed;z-index:4;inset:0;background:color-mix(in srgb,var(--bg) 66%,transparent);opacity:0;visibility:hidden}
/* the page under the card */
.fx22-page{display:grid;gap:clamp(48px,9cqh,96px);padding:10px 10px clamp(40px,8cqh,80px)}
.fx22-hero{position:relative;display:grid;grid-template-columns:repeat(12,minmax(0,1fr));column-gap:clamp(12px,2cqw,28px);align-content:end;height:calc(var(--stage-h) - 20px);min-height:340px;padding:0 clamp(18px,3cqw,40px) clamp(22px,3.6cqw,44px);border-radius:calc(var(--radius) + 2px);overflow:clip}
.fx22-hero>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 60%}
.fx22-hero::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,color-mix(in srgb,var(--bg) 40%,transparent) 0%,transparent 26%,transparent 42%,color-mix(in srgb,var(--bg) 88%,transparent) 100%)}
.fx22-hero>:not(img){position:relative;z-index:1}
.fx22-eye{grid-column:1/-1;display:flex;align-items:center;gap:8px;margin-bottom:16px;color:var(--ink)}
.fx22-eye .lab-icon{width:16px;height:16px}
.fx22 .fx22-eye.lab-label{color:var(--ink)}
.fx22-h{grid-column:1/9;margin:0;font-size:clamp(44px,7.2cqw,108px);color:var(--accent-text);text-wrap:balance}
.fx22-line{grid-column:9/13;align-self:end;margin:0;max-width:30ch;font-size:clamp(15px,1.45cqw,18px);line-height:1.45;color:var(--ink);text-wrap:pretty}
.fx22-near{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));column-gap:clamp(12px,2cqw,28px);padding:0 clamp(8px,2.4cqw,30px)}
.fx22-near-h{grid-column:1/5;display:grid;align-content:start;gap:12px}
.fx22-near-h h4{margin:0;font-size:clamp(26px,2.8cqw,40px);color:var(--accent-text);text-wrap:balance}
.fx22-list{grid-column:6/13;margin:0;padding:0;list-style:none;border-top:1px solid var(--line)}
.fx22-list li{display:flex;align-items:center;flex-wrap:wrap;gap:8px 18px;padding:16px 0;border-bottom:1px solid var(--line)}
.fx22-list strong{display:block;font-size:clamp(16px,1.5cqw,19px);font-weight:600}
.fx22-grow{flex:1 1 13em;min-width:0}
.fx22-credit{grid-column:6/13;margin-top:18px}
.fx22--rm *{transition:none!important}
@container (max-width: 759px){
  .fx22{--bar:60px}
  .fx22-nav{top:10px;width:calc(100% - 20px)}
  .fx22-items,.fx22-cta,.fx22-hl,.fx22-drop{display:none}
  .fx22-bar{padding:8px 8px 8px 6px}
  .fx22-burger{display:block}
  .fx22-sheet{display:block}
  .fx22-hero{display:flex;flex-direction:column;justify-content:flex-end;height:calc(var(--stage-h) - 20px);padding:0 18px 22px}
  .fx22-h{font-size:11.6cqw}
  .fx22-line{margin-top:14px;align-self:auto}
  .fx22-near{display:flex;flex-direction:column;gap:22px;padding:0 10px}
}`;

  function arrow() {
    return h("span", { class: "fx22-sq", "aria-hidden": "true" }, h("span", { class: "fx22-ar" }, LAB.icon("arrow-right")), h("span", { class: "fx22-ar" }, LAB.icon("arrow-right")));
  }

  LAB.register({
    id: "22",
    slug: "float-card-nav",
    name: "Floating card nav",
    category: "nav",
    idea: 2,
    inspiredBy: {
      site: "Dapper", designer: "Dennis Snellenberg + Dylan Brouwer", award: "Awwwards SOTD + Developer Award", year: 2025, url: "https://www.dapper.agency/",
      effect: "floating nav card: one highlight slides and resizes between items; the card morphs open into a taller panel of tiles while the page dims; shadow once scrolled; on phones a two-bar burger turns into an X as the card expands into stacked rows",
      measured: "highlight + panel content 300 ms cubic-bezier(0.625, 0.05, 0, 1); panel height 600 ms, same curve; page dim 300 ms ease; shadow after the first scroll 600 ms; button fill overshoot 450 ms cubic-bezier(0.35, 1.5, 0.6, 1); arrow squares slide 600 ms; tile fill 200 ms ease-in-out; phone burger 600 ms, rows transform 600 ms + opacity 300 ms at 100 ms, CTA at 100/200 ms",
    },
    scroll: false,
    frame: "device",
    height: 1.9,
    mount(root, ctx) {
      const reduced = ctx.reducedMotion;
      const preview = ctx.mode === "preview";
      const uid = "fx22-" + ++seq;
      const D = (s) => (reduced ? 0 : s);
      const stop = (e) => e.preventDefault();

      /* ---------- the card ---------- */
      const surface = h("div", { class: "fx22-surface", "aria-hidden": "true" });
      const shadow = h("div", { class: "fx22-shadow", "aria-hidden": "true" });
      const hl = h("div", { class: "fx22-hl", "aria-hidden": "true" });

      const tileNear = (img, title, line) => h("a", { class: "fx22-tile", href: "#", onclick: pick },
        LAB.media.img(img, { alt: "", sizes: "260px" }), h("b", null, title), h("span", { class: "fx22-tl" }, line), arrow());
      const s = LAB.copy.stats;
      const fmt = (n) => n.toLocaleString("en-US");
      const tileStat = (num, label, when) => h("a", { class: "fx22-tile", href: "#", onclick: pick },
        h("span", { class: "fx22-num" }, num), h("b", null, label), h("span", { class: "fx22-asof fx22-tl" }, when), arrow());
      // canonical figures: the 12 months ending Oct 31, 2026 (data as of Nov 1, 2026)
      const YEAR = "Nov 2025 – Oct 2026";

      const drops = {
        nearby: h("div", { class: "fx22-drop", id: uid + "-nearby" },
          tileNear("boston-harbor-dusk", "Map", "Every kitchen around you, on one map."),
          tileNear("bistro-tables-plants", "Closest first", "The latest result for each, with its date."),
          tileNear("boston-mansard-rowhouse", "Neighborhoods", s.neighborhoods + " of them, from Allston to the Seaport.")),
        insights: h("div", { class: "fx22-drop fx22-drop--stats", id: uid + "-insights" },
          tileStat(Math.round(s.passRate * 100) + "%", "of inspections passed", YEAR),
          tileStat(fmt(s.inspectionsLastYear), "inspections in 12 months", YEAR),
          tileStat(fmt(s.establishments), "active licensed food establishments", "As of " + LAB.formatDate(s.asOfIso))),
      };
      const triggers = {};
      const trig = (key, label) => {
        const b = h("button", { type: "button", class: "fx22-item", "aria-expanded": "false", "aria-controls": drops[key].id }, label, LAB.icon("plus"));
        triggers[key] = b;
        return b;
      };
      const link = (label) => h("a", { class: "fx22-item", href: "#", onclick: pick }, label);
      const items = [trig("nearby", "Nearby"), link("Search"), trig("insights", "Insights"), link("Following")];
      const list = h("ul", { class: "fx22-items" },
        h("li", null, items[0], drops.nearby), h("li", null, items[1]),
        h("li", null, items[2], drops.insights), h("li", null, items[3]));
      const cta = h("a", { class: "fx22-cta", href: "#", onclick: stop }, "Sign in", arrow());

      const bars = [h("i"), h("i")];
      const sheetId = uid + "-sheet";
      const burger = h("button", { type: "button", class: "fx22-burger", "aria-expanded": "false", "aria-controls": sheetId, "aria-label": "Menu" }, bars);
      const row = (icon, label) => h("li", null, h("a", { class: "fx22-row", href: "#", onclick: pick }, LAB.icon(icon), label));
      const rows = h("ul", { class: "fx22-rows" }, row("pin", "Nearby"), row("search", "Search"), row("chart", "Insights"), row("follow", "Following"));
      const ctaRow = h("a", { class: "fx22-row fx22-row--cta", href: "#", onclick: stop }, "Sign in", arrow());
      const sheet = h("div", { class: "fx22-sheet", id: sheetId }, rows, ctaRow);

      const bar = h("div", { class: "fx22-bar" }, h("a", { class: "fx22-brand lab-display", href: "#", onclick: stop }, h("i"), "SafePlate"), list, cta, burger);
      const nav = h("nav", { class: "fx22-nav", "aria-label": "SafePlate" }, shadow, surface, hl, bar, sheet);
      const dim = h("div", { class: "fx22-dim", "aria-hidden": "true" });

      /* ---------- the page ---------- */
      const idea = LAB.copy.ideas[2];
      const places = nearest(5);
      const mi = (v) => Math.max(0.1, Math.round(v * 10) / 10).toFixed(1);
      const within = (Math.ceil(Math.max.apply(null, places.map((p) => p.mi)) * 10) / 10).toFixed(1);
      const page = h("main", { class: "fx22-page" },
        h("section", { class: "fx22-hero", "aria-labelledby": uid + "-h" },
          LAB.media.img("beacon-hill-acorn-street", { sizes: "(max-width: 760px) 100vw, 1200px", eager: true }),
          h("p", { class: "fx22-eye lab-label" }, LAB.icon("pin"), NEAR.label + " · within " + within + " mi"),
          h("h3", { class: "fx22-h lab-display", id: uid + "-h" }, idea.headline),
          h("p", { class: "fx22-line" }, idea.line)),
        h("section", { class: "fx22-near", "aria-labelledby": uid + "-n" },
          h("div", { class: "fx22-near-h" }, h("p", { class: "lab-label" }, "Closest to " + NEAR.label), h("h4", { class: "lab-display", id: uid + "-n" }, "Each kitchen's latest result, with its date.")),
          h("ul", { class: "fx22-list" }, places.map((p) => h("li", null,
            h("span", { class: "fx22-grow" }, h("strong", null, p.name), h("span", { class: "lab-label" }, p.neighborhood + " · " + mi(p.mi) + " mi")),
            LAB.status(p.result, p.inspected, { size: "sm" })))),
          h("p", { class: "fx22-credit lab-label" }, LAB.copy.credit + " As of " + LAB.copy.asOf + ".")));

      const app = h("div", { class: "fx22" + (reduced ? " fx22--rm" : "") }, h("style", null, CSS), nav, dim, page);
      root.append(app);
      app.style.setProperty("--shade", darkToken(app));

      /* ---------- state + drawing ---------- */
      const S = { open: null, openedBy: null, hlOn: null, sheet: false, scrolled: false, barH: 56, sh: 56 };
      const box = { t: 6, r: 800, b: 6, l: 0, o: 0 };
      const surf = { b: 0 };
      const drawHl = () => { hl.style.clipPath = "inset(" + box.t + "px " + box.r + "px " + box.b + "px " + box.l + "px round 10px)"; hl.style.opacity = box.o; };
      const drawSurf = () => {
        surface.style.clipPath = "inset(0 0 " + surf.b + "px 0 round 14px)";
        // the panel's content never shows outside the morphing surface
        const vis = S.sh - surf.b - S.barH;
        for (const el of [drops.nearby, drops.insights, sheet]) el.style.clipPath = "inset(0 0 " + Math.max(0, el.offsetHeight - vis) + "px 0)";
      };
      const isPhone = () => getComputedStyle(burger).display !== "none";
      const geo = (el) => ({ t: el.offsetTop, l: el.offsetLeft, r: bar.offsetWidth - el.offsetLeft - el.offsetWidth, b: bar.offsetHeight - el.offsetTop - el.offsetHeight });
      const openH = () => (S.sheet ? sheet.offsetHeight : S.open ? drops[S.open].offsetHeight : 0);
      const timers = [];
      const later = (s, fn) => { const c = gsap.delayedCall(s, () => { const i = timers.indexOf(c); if (i >= 0) timers.splice(i, 1); fn(); }); timers.push(c); return c; };

      function measure() {
        S.barH = bar.offsetHeight || 56;
        const tallest = isPhone() ? sheet.offsetHeight : Math.max(drops.nearby.offsetHeight, drops.insights.offsetHeight);
        S.sh = S.barH + tallest;
        surface.style.height = S.sh + "px";
        gsap.killTweensOf(surf);
        surf.b = S.sh - S.barH - openH();
        drawSurf();
        if (S.hlOn && !isPhone()) { gsap.killTweensOf(box, "t,r,b,l"); Object.assign(box, geo(S.hlOn)); drawHl(); }
      }

      /* highlight: one layer, clipped to the hovered item (slides + resizes, 300 ms) */
      function moveHl(el) {
        if (isPhone()) return;
        const g = geo(el);
        if (S.hlOn && box.o > 0.02) gsap.to(box, Object.assign({ duration: D(T.hl), ease: EASE, overwrite: "auto", onUpdate: drawHl }, g));
        else { gsap.killTweensOf(box, "t,r,b,l"); Object.assign(box, g); drawHl(); }
        gsap.to(box, { o: 1, duration: D(T.hl), ease: EASE, overwrite: "auto", onUpdate: drawHl });
        S.hlOn = el;
      }
      function hideHl() {
        if (S.open) { moveHl(triggers[S.open]); return; }
        S.hlOn = null;
        gsap.to(box, { o: 0, duration: D(T.hl), ease: EASE, overwrite: "auto", onUpdate: drawHl });
      }
      function dimTo(on) {
        gsap.to(dim, { autoAlpha: on ? 1 : 0, duration: D(T.dim), ease: CSS_EASE, overwrite: true });
      }
      function surfTo(dur) {
        gsap.to(surf, { b: S.sh - S.barH - openH(), duration: D(dur), ease: EASE, overwrite: true, onUpdate: drawSurf });
      }

      /* desktop disclosure panels */
      function openDrop(key, by) {
        if (isPhone()) return;
        if (S.open === key) { if (by === "click") S.openedBy = "click"; return; }
        const prev = S.open;
        S.open = key; S.openedBy = by;
        for (const k in triggers) triggers[k].setAttribute("aria-expanded", String(k === key));
        if (prev) gsap.to(drops[prev], { autoAlpha: 0, duration: D(T.fade / 2), ease: "none", overwrite: true });
        gsap.fromTo(drops[key], { autoAlpha: 0 }, { autoAlpha: 1, duration: D(T.fade), delay: D(prev ? 0.08 : 0), ease: EASE, overwrite: true });
        surfTo(T.panel);
        dimTo(true);
        moveHl(triggers[key]);
      }
      function closeDrop(focusBack) {
        if (!S.open) return;
        const key = S.open;
        S.open = null; S.openedBy = null;
        triggers[key].setAttribute("aria-expanded", "false");
        gsap.to(drops[key], { autoAlpha: 0, duration: D(T.fade), ease: EASE, overwrite: true });
        surfTo(T.panel);
        dimTo(false);
        if (focusBack) triggers[key].focus();
        if (!nav.matches(":hover")) hideHl();
      }

      /* phone sheet: burger → X in one 600 ms move, synchronised with the card */
      function setSheet(on, focusBack) {
        if (S.sheet === on || !isPhone()) return;
        S.sheet = on;
        burger.setAttribute("aria-expanded", String(on));
        burger.setAttribute("aria-label", on ? "Close menu" : "Menu");
        gsap.to(bars[0], { y: on ? 0 : -4, rotation: on ? 45 : 0, duration: D(T.burger), ease: EASE, overwrite: true });
        gsap.to(bars[1], { y: on ? 0 : 4, rotation: on ? -45 : 0, duration: D(T.burger), ease: EASE, overwrite: true });
        if (on) {
          gsap.set(sheet, { visibility: "visible" });
          gsap.fromTo(rows, { y: -14 }, { y: 0, duration: D(0.6), ease: EASE, overwrite: true });
          gsap.fromTo(rows, { opacity: 0 }, { opacity: 1, duration: D(0.3), delay: D(0.1), ease: EASE });
          gsap.fromTo(ctaRow, { y: -14 }, { y: 0, duration: D(0.6), delay: D(0.1), ease: EASE, overwrite: true });
          gsap.fromTo(ctaRow, { opacity: 0 }, { opacity: 1, duration: D(0.3), delay: D(0.2), ease: EASE });
        } else {
          gsap.to([rows, ctaRow], { opacity: 0, duration: D(0.3), ease: EASE, overwrite: true, onComplete: () => { if (!S.sheet) gsap.set(sheet, { visibility: "hidden" }); } });
          if (reduced) gsap.set(sheet, { visibility: "hidden" });
        }
        surfTo(T.panel);
        dimTo(on);
        if (focusBack) burger.focus();
      }

      gsap.set(bars[0], { y: -4 });
      gsap.set(bars[1], { y: 4 });
      gsap.set([rows, ctaRow], { opacity: 0 });
      gsap.set([drops.nearby, drops.insights, dim], { autoAlpha: 0 });
      measure();
      drawHl();

      /* ---------- input ---------- */
      let demoOn = false;
      let intent = null;
      const cancelIntent = () => { if (intent) { intent.kill(); intent = null; } };
      function userAct() { if (demoOn) stopDemo(); }
      function pick(e) {
        e.preventDefault();
        const a = e.currentTarget;
        const label = (a.querySelector("b") || a).textContent.trim();
        for (const it of items) if (it.tagName === "A") it.removeAttribute("aria-current");
        const hit = items.find((it) => it.tagName === "A" && it.textContent.trim() === label);
        if (hit) hit.setAttribute("aria-current", "page");
        if (S.open) closeDrop(false);
        if (S.sheet) setSheet(false, true);
      }
      items.forEach((it) => {
        it.addEventListener("pointerenter", (e) => {
          if (e.pointerType !== "mouse") return;
          userAct();
          moveHl(it);
          cancelIntent();
          const key = Object.keys(triggers).find((k) => triggers[k] === it);
          if (key) { if (S.open) openDrop(key, "hover"); else intent = later(T.intent, () => openDrop(key, "hover")); }
          else if (S.open) intent = later(T.intent, () => closeDrop(false));
        });
        it.addEventListener("focus", () => { if (it.matches(":focus-visible")) moveHl(it); });
      });
      for (const k in triggers) {
        triggers[k].addEventListener("click", () => {
          userAct();
          cancelIntent();
          if (S.open === k && S.openedBy === "hover") { S.openedBy = "click"; return; }
          if (S.open === k) closeDrop(false); else openDrop(k, "click");
        });
      }
      nav.addEventListener("pointerleave", (e) => {
        if (e.pointerType !== "mouse") return;
        cancelIntent();
        if (S.open && S.openedBy === "hover") intent = later(T.intent, () => closeDrop(false));
        else if (!S.open) hideHl();
        else moveHl(triggers[S.open]);
      });
      nav.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") { cancelIntent(); userAct(); } });
      nav.addEventListener("focusout", (e) => {
        if (nav.contains(e.relatedTarget)) return;
        if (S.open) closeDrop(false);
        if (S.sheet) setSheet(false, false);
        if (!nav.matches(":hover")) hideHl();
      });
      nav.addEventListener("keydown", (e) => {
        if (e.key !== "Escape") return;
        if (S.open) { e.preventDefault(); closeDrop(true); }
        else if (S.sheet) { e.preventDefault(); setSheet(false, true); }
      });
      burger.addEventListener("click", () => { userAct(); setSheet(!S.sheet, false); });
      dim.addEventListener("click", () => { userAct(); closeDrop(false); setSheet(false, false); });

      /* shadow once the screen scrolls (600 ms) */
      const sc = ctx.scroller instanceof Element ? ctx.scroller : null;
      function onScroll() {
        const on = (sc ? sc.scrollTop : 0) > 2;
        if (on === S.scrolled) return;
        S.scrolled = on;
        gsap.to(shadow, { opacity: on ? 1 : 0, duration: D(T.shadow), ease: EASE, overwrite: true });
      }
      if (sc) sc.addEventListener("scroll", onScroll, { passive: true });
      onScroll();

      let wasPhone = isPhone();
      const ro = new ResizeObserver(() => {
        const p = isPhone();
        if (p !== wasPhone) { wasPhone = p; resetState(); }
        measure();
      });
      ro.observe(app);

      function resetState() {
        cancelIntent();
        for (const el of [drops.nearby, drops.insights]) gsap.set(el, { autoAlpha: 0 });
        for (const k in triggers) triggers[k].setAttribute("aria-expanded", "false");
        S.open = null; S.openedBy = null; S.hlOn = null; S.sheet = false;
        burger.setAttribute("aria-expanded", "false"); burger.setAttribute("aria-label", "Menu");
        gsap.set(bars[0], { y: -4, rotation: 0 }); gsap.set(bars[1], { y: 4, rotation: 0 });
        gsap.set([rows, ctaRow], { opacity: 0 }); gsap.set(sheet, { visibility: "hidden" });
        gsap.set(dim, { autoAlpha: 0 });
        gsap.killTweensOf(box); box.o = 0; drawHl();
        drops.nearby.querySelectorAll(".is-hot").forEach((t) => t.classList.remove("is-hot"));
        measure();
      }

      /* ---------- the demo (preview loop, full-mode first view, replay) ---------- */
      function stopDemo() {
        demoOn = false;
        while (timers.length) timers.pop().kill();
        if (sc) gsap.killTweensOf(sc);
      }
      function demo(loop) {
        stopDemo();
        demoOn = true;
        const tile = drops.nearby.children[1];
        if (isPhone()) {
          later(0.5, () => setSheet(true));
          later(2.7, () => setSheet(false));
          if (loop) later(4.3, () => demo(true));
          return;
        }
        later(0.3, () => moveHl(items[0]));
        later(0.45, () => openDrop("nearby", "demo"));
        later(1.05, () => tile.classList.add("is-hot"));
        later(1.85, () => { tile.classList.remove("is-hot"); moveHl(items[2]); openDrop("insights", "demo"); });
        later(3.25, () => { moveHl(items[3]); closeDrop(false); });
        later(3.75, () => moveHl(items[1]));
        later(4.2, () => hideHl());
        if (loop) {
          if (sc) {
            later(4.5, () => gsap.to(sc, { scrollTop: Math.min(260, sc.scrollHeight - sc.clientHeight), duration: 1, ease: "power2.inOut", onUpdate: onScroll }));
            later(6.1, () => gsap.to(sc, { scrollTop: 0, duration: 1, ease: "power2.inOut", onUpdate: onScroll }));
          }
          later(7.6, () => demo(true));
        } else later(4.3, () => { demoOn = false; });
      }

      let io = null;
      if (!preview && !reduced) {
        io = new IntersectionObserver((en) => {
          if (!en.some((e) => e.isIntersecting)) return;
          io.disconnect(); io = null;
          if (!S.open && !S.sheet) demo(false);
        }, { threshold: 0.9 });
        io.observe(bar);
      }

      return {
        play() { if (!reduced) demo(true); },
        replay() {
          if (io) { io.disconnect(); io = null; }
          stopDemo();
          resetState();
          if (sc) { sc.scrollTop = 0; onScroll(); }
          if (!reduced) demo(false);
        },
        destroy() {
          stopDemo(); cancelIntent();
          ro.disconnect();
          if (io) io.disconnect();
          if (sc) sc.removeEventListener("scroll", onScroll);
          gsap.killTweensOf([box, surf, shadow, dim, rows, ctaRow, sheet, bars, drops.nearby, drops.insights]);
        },
      };
    },
  });
})();
