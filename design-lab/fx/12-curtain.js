/* 12 Curtain · after Dennis Snellenberg's portfolio (REF-E10). Device frame: a small SafePlate app on
   the accent ground (--lime-ground: deep olive with lime type in D1 dark) with three screens: Nearby,
   Insights, Data. Following a link runs the reference's page transition: a near-black curtain (its
   domed and curved edges traced by a 3 px accent line, so it reads against the dark accent ground in
   every palette) rises from the bottom (top 100 % → 0,
   0.5 s power4.in) with a domed leading edge (lip 0 → 10 % of the screen, 0.4 s power4.in); the
   destination's name fades in while rising 50 px (0.8 s power4.out, 0.05 s after the cover); at 1.188 s
   the curtain lifts off the top (0 → −100 %, 0.8 s power3.inOut) with a curved trailing edge (lip 5 % →
   0, 0.85 s) as the name fades (0.6 s linear) and the new screen's blocks rise from 50 % of the screen
   (20 % on phones) on expo.out (1.1 s, 50 ms stagger), ~1.9 s in all. The screen swaps under the cover;
   focus moves to the new screen's heading and a live region names it. Everything fixed (nav, curtain)
   stays inside the device. Reduced motion: instant swap. Written from scratch; no code or copy from the
   reference. */
(function () {
  "use strict";
  const h = LAB.h;

  const T = { cover: 0.5, dome: 0.4, label: 0.55, exit: 1.188, lift: 0.8, lip: 0.85, labelOut: 0.6, rise: 1.3, riseDur: 1.1 };
  const ORDER = ["nearby", "insights", "data"];
  const START = "data";
  // Nearby = the four kitchens nearest to a landmark in the canonical roster (LAB.mock.places), so every
  // name keeps its own neighborhood, result and date; distances are measured, never invented. The
  // first landmark whose honest nearest-four reads calmly wins: at most one non-pass, carried by a
  // neutral name (or alongside another cuisine-named kitchen that passed), and four different names.
  const LANDMARKS = [
    ["Near Northeastern", 42.3398, -71.0892], ["Near Symphony Hall", 42.3426, -71.0857], ["Near Mass Ave", 42.3415, -71.0834],
    ["Near Copley Square", 42.3496, -71.0779], ["Near Mass General", 42.3631, -71.0686], ["Near South Station", 42.3519, -71.0552],
    ["Near Downtown Crossing", 42.3555, -71.0603], ["Near Fenway Park", 42.3467, -71.0972],
  ];
  const NEUTRAL = /(Kitchen|Bakery|Diner|Café|Grill|Market)$/;
  function nearby(n) {
    const t = Math.PI / 180, R = 3958.8;
    const seen = new Set();
    const all = LAB.mock.places(400).filter((p) => !seen.has(p.id) && seen.add(p.id));
    const calm = (rows) => {
      const off = rows.filter((p) => p.result !== "pass");
      if (off.length > 1) return 0;
      if (new Set(rows.map((p) => p.name.split(" ")[0])).size < rows.length) return 0;
      if (!off.length) return 1;
      const coded = rows.filter((p) => !NEUTRAL.test(p.name));
      if (NEUTRAL.test(off[0].name)) return 3;
      return coded.some((p) => p.result === "pass") ? 2 : 0;
    };
    let best = null;
    for (const [label, lat, lng] of LANDMARKS) {
      const miles = (p) => { const dl = (p.lat - lat) * t, dn = (p.lng - lng) * t; const x = Math.sin(dl / 2) ** 2 + Math.cos(lat * t) * Math.cos(p.lat * t) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
      const rows = all.map((p) => Object.assign({ mi: miles(p) }, p)).sort((x, y) => x.mi - y.mi).slice(0, n);
      const score = calm(rows);
      if (!best || score > best.score) best = { label, rows, score };
      if (score === 3) break;
    }
    return best;
  }
  let seq = 0;

  const CSS = `
.fx12{position:relative;min-height:var(--stage-h);overflow:clip;container-type:inline-size;background:var(--lime-ground);color:var(--on-lime-ground);--hair:color-mix(in srgb,var(--on-lime-ground) 24%,transparent)}
.fx12 :focus-visible{outline-color:var(--on-lime-ground)}
.fx12-bar{position:fixed;z-index:3;top:0;left:0;right:0;height:64px;display:flex;align-items:center;justify-content:space-between;gap:16px;padding:0 var(--gutter);background:var(--lime-ground);border-bottom:1px solid var(--hair)}
.fx12-brand{font-size:22px;line-height:1;color:var(--on-lime-ground)}
.fx12-nav{display:flex;gap:4px}
.fx12-nav button{position:relative;display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 14px;border:0;border-radius:999px;background:transparent;color:var(--on-lime-ground);font-size:15px;font-weight:600;cursor:pointer}
.fx12-nav button .lab-icon{display:none;width:20px;height:20px}
.fx12-nav button::after{content:"";position:absolute;left:50%;bottom:4px;width:5px;height:5px;margin-left:-2.5px;border-radius:50%;background:currentColor;transform:scale(0);transition:transform .3s cubic-bezier(.7,0,.3,1)}
.fx12-nav button[aria-current="page"]::after{transform:scale(1)}
.fx12-nav button:hover{background:color-mix(in srgb,var(--on-lime-ground) 8%,transparent)}
.fx12-page{min-height:var(--stage-h);display:grid;grid-template-columns:repeat(12,minmax(0,1fr));grid-template-rows:auto auto 1fr auto;column-gap:clamp(12px,2cqw,28px);padding:calc(64px + clamp(22px,3.4cqw,44px)) var(--gutter) clamp(22px,3.4cqw,40px)}
.fx12-page[hidden]{display:none}
.fx12-in{will-change:transform}
.fx12-eye{grid-column:1/-1;margin:0 0 14px;display:flex;align-items:center;gap:8px;color:var(--on-lime-ground)}
.fx12-eye .lab-icon{width:16px;height:16px}
.fx12 .lab-label{color:var(--on-lime-ground)}
.fx12-h{margin:0;font-size:clamp(40px,6.6cqw,92px);color:var(--on-lime-ground);text-wrap:balance}
.fx12-h:focus{outline:none}
.fx12-copy{margin:0;font-size:clamp(16px,1.5cqw,19px);line-height:1.45;max-width:30ch}
.fx12-rows{list-style:none;margin:0;padding:0;border-top:1px solid var(--hair)}
.fx12-rows li{display:flex;align-items:center;gap:10px 18px;flex-wrap:wrap;padding:clamp(12px,1.6cqw,18px) 0;border-bottom:1px solid var(--hair)}
.fx12-rows .lab-icon{width:22px;height:22px}
.fx12-rows strong{font-weight:600;font-size:clamp(16px,1.5cqw,19px)}
.fx12-grow{flex:1 1 12em;min-width:0;display:grid;gap:2px}
/* data */
.fx12-page--data .fx12-hgroup{grid-column:1/9;grid-row:2}
.fx12-page--data .fx12-copy{grid-column:9/13;grid-row:2;align-self:end}
.fx12-page--data .fx12-rows{grid-column:1/-1;grid-row:4;margin-top:28px}
/* nearby */
.fx12-page--nearby .fx12-hgroup{grid-column:1/6;grid-row:2/4}
.fx12-page--nearby .fx12-rows{grid-column:7/13;grid-row:2/5;align-self:start}
.fx12-page--nearby .fx12-copy{grid-column:1/6;grid-row:4;align-self:end}
/* insights */
.fx12-page--insights .fx12-hgroup{grid-column:1/8;grid-row:2}
.fx12-big{grid-column:1/8;grid-row:4;align-self:end;display:grid;gap:4px}
.fx12-big b{font-family:var(--font-display);font-weight:var(--display-weight);letter-spacing:var(--display-tracking);font-stretch:var(--display-stretch);font-variation-settings:var(--display-variation);font-size:clamp(110px,21cqw,290px);line-height:.8;margin-left:-.04em}
.fx12-stats{grid-column:9/13;grid-row:4;align-self:end;list-style:none;margin:0;padding:0;display:grid;gap:0;border-top:1px solid var(--hair)}
.fx12-stats li{display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding:12px 0;border-bottom:1px solid var(--hair)}
.fx12-stats b{font-family:var(--font-mono);font-weight:400;font-size:clamp(18px,1.9cqw,24px)}
/* the curtain */
/* the accent line rides the curtain's silhouette (dome above, lip below), whatever their scale */
.fx12-cur{position:fixed;z-index:10;left:0;right:0;top:0;height:var(--sh,100%);background:var(--bg);color:var(--ink);pointer-events:none;visibility:hidden;will-change:transform;filter:drop-shadow(0 -3px 0 var(--on-lime-ground)) drop-shadow(0 3px 0 var(--on-lime-ground))}
.fx12-dome,.fx12-lip{position:absolute;left:0;right:0;height:calc(var(--sh,600px) * var(--lip));overflow:hidden;will-change:transform}
.fx12-dome{--lip:.1;bottom:calc(100% - 1px);transform-origin:50% 100%}
.fx12-lip{--lip:.05;top:calc(100% - 1px);transform-origin:50% 0}
.fx12-dome i,.fx12-lip i{position:absolute;left:-25%;width:150%;height:784%;border-radius:50%;background:var(--bg)}
.fx12-dome i{top:0}
.fx12-lip i{bottom:0}
.fx12-label{position:absolute;inset:0;display:grid;place-items:center}
.fx12-label span{display:flex;align-items:center;gap:.34em;font-size:clamp(30px,4.4cqw,58px);line-height:1;padding-top:50px}
.fx12-label span::before{content:"";width:.2em;height:.2em;border-radius:50%;background:var(--lime)}
@container (max-width: 599px){
  .fx12-bar{height:56px}
  .fx12-nav{position:fixed;z-index:3;left:0;right:0;bottom:0;display:grid;grid-template-columns:repeat(3,1fr);gap:0;padding:4px 8px calc(4px + env(safe-area-inset-bottom,0px));background:var(--lime-ground);border-top:1px solid var(--hair)}
  .fx12-nav button{flex-direction:column;justify-content:center;gap:3px;min-height:56px;padding:4px;font-size:12px;border-radius:14px}
  .fx12-nav button .lab-icon{display:block}
  .fx12-nav button::after{bottom:auto;top:6px;left:auto;right:calc(50% - 20px)}
  .fx12-page{display:flex;flex-direction:column;gap:18px;padding:calc(56px + 22px) var(--gutter) calc(68px + 26px)}
  .fx12-eye{margin:0}
  .fx12 .fx12-page>*{align-self:stretch}
  .fx12-h{font-size:10.4cqw}
  .fx12-page--data .fx12-rows{margin-top:auto}
  .fx12-big{margin-top:auto}
  .fx12-big b{font-size:38cqw}
}`;

  function eyebrow(icon, text) {
    return h("p", { class: "fx12-eye lab-label" }, LAB.icon(icon), text);
  }

  function pageData(uid) {
    const id = uid + "-data";
    const idea = LAB.copy.ideas[7];
    const head = h("h3", { class: "fx12-h lab-display", id, tabindex: "-1" }, idea.headline);
    const asOf = LAB.formatDate(LAB.copy.stats.asOfIso);
    const row = (icon, name) => h("li", null, LAB.icon(icon), h("span", { class: "fx12-grow" }, h("strong", null, name), h("span", { class: "lab-label" }, "Analyze Boston · updated " + asOf)));
    const blocks = [
      h("div", { class: "fx12-hgroup fx12-in" }, eyebrow("database", "City data · as of " + LAB.copy.asOf), head),
      h("p", { class: "fx12-copy fx12-in" }, "Data: City of Boston, Analyze Boston. We show it; we never edit it."),
      h("ul", { class: "fx12-rows fx12-in" }, row("calendar", "Food Establishment Inspections"), row("store", "Active Food Establishment Licenses")),
    ];
    return { key: "data", nav: "Data", icon: "database", head, blocks, el: h("section", { class: "fx12-page fx12-page--data", "aria-labelledby": id }, blocks) };
  }

  function pageNearby(uid) {
    const id = uid + "-nearby";
    const idea = LAB.copy.ideas[2];
    const head = h("h3", { class: "fx12-h lab-display", id, tabindex: "-1" }, idea.headline);
    const near = nearby(4);
    const rows = near.rows;
    const mi = (v) => Math.max(0.1, Math.round(v * 10) / 10).toFixed(1);
    const within = (Math.ceil(rows[rows.length - 1].mi * 10) / 10).toFixed(1);
    const blocks = [
      h("div", { class: "fx12-hgroup fx12-in" }, eyebrow("pin", near.label + " · within " + within + " mi"), head),
      h("ul", { class: "fx12-rows fx12-in" }, rows.map((p) => h("li", null,
        h("span", { class: "fx12-grow" }, h("strong", null, p.name), h("span", { class: "lab-label" }, p.neighborhood + " · " + mi(p.mi) + " mi")),
        LAB.status(p.result, p.inspected, { size: "sm" })))),
      h("p", { class: "fx12-copy fx12-in" }, "The latest result for every kitchen around you, with its date."),
    ];
    return { key: "nearby", nav: "Nearby", icon: "pin", head, blocks, el: h("section", { class: "fx12-page fx12-page--nearby", "aria-labelledby": id }, blocks) };
  }

  function pageInsights(uid) {
    const id = uid + "-insights";
    const idea = LAB.copy.ideas[6];
    const s = LAB.copy.stats;
    const head = h("h3", { class: "fx12-h lab-display", id, tabindex: "-1" }, idea.headline);
    const fmt = (n) => n.toLocaleString("en-US");
    const blocks = [
      h("div", { class: "fx12-hgroup fx12-in" }, eyebrow("chart", "Boston-wide · as of " + LAB.copy.asOf), head),
      h("p", { class: "fx12-big fx12-in" }, h("b", null, Math.round(s.passRate * 100) + "%"), h("span", { class: "lab-label" }, "passed their latest inspection")),
      h("ul", { class: "fx12-stats fx12-in" },
        h("li", null, h("span", { class: "lab-label" }, "Kitchens"), h("b", null, fmt(s.establishments))),
        h("li", null, h("span", { class: "lab-label" }, "Inspections, last 12 months"), h("b", null, fmt(s.inspectionsLastYear))),
        h("li", null, h("span", { class: "lab-label" }, "Neighborhoods"), h("b", null, String(s.neighborhoods)))),
    ];
    return { key: "insights", nav: "Insights", icon: "chart", head, blocks, el: h("section", { class: "fx12-page fx12-page--insights", "aria-labelledby": id }, blocks) };
  }

  LAB.register({
    id: "12",
    slug: "curtain",
    name: "Curtain transition",
    category: "transition",
    idea: 7,
    inspiredBy: {
      site: "Dennis Snellenberg", designer: "Dennis Snellenberg (Code by Dennis)", award: "Awwwards SOTD + Developer Award", year: 2022, url: "https://dennissnellenberg.com/",
      effect: "page transition: a dark curtain rises with a domed edge, shows the destination's name, then lifts off with a curved trailing edge while the new page rises in",
      measured: "cover top 100 % → 0, 0.5 s Power4.easeIn, dome lip 0 → 10vh, 0.4 s Power4.easeIn; label opacity 0 → 1, y −50 px, 0.8 s Power4.easeOut, delay 0.05 s; lift top 0 → −100 % at 1.188 s, 0.8 s Power3.easeInOut, bottom lip 5vh → 0, 0.85 s; label out 0.6 s linear; new content y 50vh (20vh phone) → 0, 1.1 s Expo.easeOut, stagger 0.05 s; ~1.9 s total",
    },
    scroll: false,
    frame: "device",
    height: 1,
    mount(root, ctx) {
      const reduced = ctx.reducedMotion;
      const preview = ctx.mode === "preview";
      const uid = "fx12-" + ++seq;
      const pages = { data: pageData(uid), nearby: pageNearby(uid), insights: pageInsights(uid) };

      const navBtns = {};
      const nav = h("nav", { class: "fx12-nav", "aria-label": "SafePlate screens" }, ORDER.map((k) => {
        const b = h("button", { type: "button", onclick: () => go(k, true) }, LAB.icon(pages[k].icon), h("span", null, pages[k].nav));
        navBtns[k] = b;
        return b;
      }));
      const bar = h("header", { class: "fx12-bar" }, h("span", { class: "fx12-brand lab-display" }, "SafePlate"), nav);
      const labelText = h("span", { class: "lab-display" });
      const labelGroup = h("div", { class: "fx12-label" }, labelText);
      const dome = h("div", { class: "fx12-dome" }, h("i"));
      const lip = h("div", { class: "fx12-lip" }, h("i"));
      const curtain = h("div", { class: "fx12-cur", "aria-hidden": "true" }, dome, labelGroup, lip);
      const live = h("p", { class: "sr-only", role: "status", "aria-live": "polite" });
      const app = h("div", { class: "fx12" }, h("style", null, CSS), bar, ORDER.map((k) => pages[k].el), curtain, live);
      root.append(app);

      let current = START, busy = false, tl = null, timer = null;
      function setNav(k) { for (const key of ORDER) { if (key === k) navBtns[key].setAttribute("aria-current", "page"); else navBtns[key].removeAttribute("aria-current"); } }
      function show(k) { for (const key of ORDER) pages[key].el.hidden = key !== k; }
      show(current);
      setNav(current);

      const screenH = () => ctx.screenHeight() || app.clientHeight || 600;
      const narrow = () => app.clientWidth < 600;
      const sizeCurtain = () => app.style.setProperty("--sh", screenH() + "px");
      sizeCurtain();
      const ro = new ResizeObserver(sizeCurtain);
      ro.observe(ctx.scroller instanceof Element ? ctx.scroller : app);

      function swap(k, user) {
        show(k);
        setNav(k);
        current = k;
        if (ctx.scroller instanceof Element) ctx.scroller.scrollTop = 0;
        live.textContent = pages[k].nav + " screen";
        if (user && !preview) pages[k].head.focus({ preventScroll: true });
      }

      // A request during a transition: before the swap it retargets the running curtain (new name,
      // new screen); after the swap the latest request waits and plays when this one ends.
      let target = null, targetUser = false, swapped = false, pending = null, pendingUser = false;
      function go(k, user) {
        if (busy) {
          if (!swapped) {
            if (k === target) { targetUser = targetUser || user; return; }
            target = k; targetUser = user;
            labelText.textContent = pages[k].nav;
            setNav(k);
          } else {
            pending = k === current ? null : k; pendingUser = user;
            setNav(pending || current);
          }
          return;
        }
        if (k === current) return;
        if (reduced) { swap(k, user); return; }
        busy = true; swapped = false; target = k; targetUser = user;
        setNav(k);
        labelText.textContent = pages[k].nav;
        if (tl) tl.kill();
        tl = ctx.add(() => gsap.timeline({ onComplete: finish })
          .set(curtain, { visibility: "visible", yPercent: 100 }, 0)
          .set(dome, { scaleY: 0 }, 0)
          .set(lip, { scaleY: 0 }, 0)
          .set(labelGroup, { opacity: 0, y: 0 }, 0)
          // cover: domed leading edge
          .to(curtain, { yPercent: 0, duration: T.cover, ease: "power4.in" }, 0)
          .to(dome, { scaleY: 1, duration: T.dome, ease: "power4.in" }, 0)
          .call(cover, null, T.cover)
          // the destination's name
          .to(labelGroup, { opacity: 1, y: -50, duration: 0.8, ease: "power4.out" }, T.label)
          // lift: curved trailing edge (the new screen's rise is added at the swap, for the final target)
          .set(lip, { scaleY: 1 }, T.exit)
          .to(curtain, { yPercent: -100, duration: T.lift, ease: "power3.inOut" }, T.exit)
          .to(lip, { scaleY: 0, duration: T.lip, ease: "power3.inOut" }, T.exit)
          .to(labelGroup, { opacity: 0, duration: T.labelOut, ease: "none" }, T.exit));
      }
      function cover() {
        swapped = true;
        const blocks = pages[target].blocks;
        gsap.set(blocks, { y: screenH() * (narrow() ? 0.2 : 0.5) });
        swap(target, targetUser);
        tl.to(blocks, { y: 0, duration: T.riseDur, ease: "expo.out", stagger: 0.05 }, T.rise);
      }
      function finish() {
        busy = false; swapped = false;
        gsap.set(curtain, { visibility: "hidden" });
        const next = pending, user = pendingUser;
        pending = null; pendingUser = false;
        if (next && next !== current) go(next, user); else setNav(current);
      }
      const nextKey = () => ORDER[(ORDER.indexOf(current) + 1) % ORDER.length];

      function reset() {
        if (tl) { tl.kill(); tl = null; }
        if (timer) { timer.kill(); timer = null; }
        busy = false; swapped = false; pending = null;
        gsap.set(curtain, { visibility: "hidden" });
        for (const k of ORDER) gsap.set(pages[k].blocks, { y: 0 });
        show(START); setNav(START); current = START;
      }

      // full mode: one demo transition the first time the device is in view (focus stays where it is)
      let io = null;
      if (!preview && !reduced) {
        io = new IntersectionObserver((en) => {
          if (!en.some((e) => e.isIntersecting)) return;
          io.disconnect(); io = null;
          timer = ctx.add(() => gsap.delayedCall(0.9, () => { timer = null; if (current === START) go("nearby", false); }));
        }, { threshold: 0.6 });
        io.observe(app);
      }

      return {
        play() {
          if (reduced) return;
          const cycle = () => { go(nextKey(), false); timer = ctx.add(() => gsap.delayedCall(T.rise + T.riseDur + 1.1, cycle)); };
          timer = ctx.add(() => gsap.delayedCall(0.5, cycle));
        },
        replay() {
          if (io) { io.disconnect(); io = null; }
          reset();
          go("nearby", false);
        },
        destroy() { ro.disconnect(); if (io) io.disconnect(); if (timer) timer.kill(); },
      };
    },
  });
})();
