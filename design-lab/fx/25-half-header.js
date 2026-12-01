/* 25 Half header · after Exat (Studio Size for Hot Type, REF-N03). Device frame: a SafePlate "City
   data" page with a solid header band and hero on the accent ground (--lime-ground: deep olive with lime
   type in D1 dark; Sign in is the one bright lime fill). Scrolling down past 160 px hides it the Exat way: it slides
   up only half its own height while fading to 0, together, in 200 ms (CSS ease); the first upward
   movement brings it straight back; after the first hide any downward move of ~6 px hides it again.
   It never hides while it holds focus (focus-within) or while the phone menu is open, so keyboard focus
   is never hidden under it. Reduced motion: the same states, switched instantly. Written from scratch; no
   code, assets or copy from the reference. */
(function () {
  "use strict";
  const h = LAB.h;
  const THRESH = 160; // no hide before this scroll offset (measured ~166 px)
  const TOL = 6;      // downward px before a hide (measured 5–13 px)
  let seq = 0;

  const CSS = `
.fx25{position:relative;min-height:calc(var(--stage-h) * 2.6);background:var(--bg);color:var(--ink);--hh:66px}
.fx25 a,.fx25 button{-webkit-tap-highlight-color:transparent}
.fx25-head{position:fixed;z-index:5;top:0;left:0;right:0;height:var(--hh);display:flex;align-items:center;gap:20px;padding:0 calc(var(--gutter) - 10px) 0 var(--gutter);background:var(--lime-ground);color:var(--on-lime-ground);transition:transform .2s ease,opacity .2s ease}
.fx25-head.is-hidden:not(:focus-within){transform:translateY(-50%);opacity:0}
/* once the page has scrolled, the band gets the hero's own rule as its bottom edge, so it reads as a bar */
.fx25-head.is-scrolled{box-shadow:0 1.5px 0 var(--on-lime-ground)}
/* index preview (a 1280 px screen shown at ~25 %): a taller band with bigger type so the half-slide reads */
.fx25--pv{--hh:112px}
.fx25--pv .fx25-brand{font-size:40px}
.fx25--pv .fx25-link{font-size:24px;padding:0 16px}
.fx25--pv .fx25 .fx25-tag,.fx25--pv .fx25-tag{font-size:17px}
.fx25--pv .fx25-link .lab-icon{width:26px;height:26px}
.fx25-head :focus-visible,.fx25-sheet :focus-visible{outline:2px solid var(--on-lime-ground);outline-offset:-2px}
.fx25--rm .fx25-head,.fx25--rm .fx25-sheet{transition:none}
.fx25-brand{display:inline-flex;align-items:center;min-height:44px;color:inherit;text-decoration:none;font-size:21px;line-height:1;white-space:nowrap}
.fx25 .fx25-tag{color:var(--on-lime-ground);margin-right:auto;white-space:nowrap}
.fx25-nav{display:flex;align-items:center;gap:2px}
.fx25-link{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 12px;border-radius:8px;color:var(--on-lime-ground);font-size:15px;font-weight:600;text-decoration:none;white-space:nowrap}
.fx25-link:hover{text-decoration:underline;text-underline-offset:5px;text-decoration-thickness:2px}
.fx25-link .lab-icon{width:18px;height:18px}
/* the one small bright fill on the accent ground (a button), so the band still signals in lime */
.fx25-sign{margin-left:10px;padding:0 10px 0 14px;border:1.5px solid var(--on-lime-ground);border-radius:999px;background:var(--lime);color:var(--on-lime)}
.fx25-head .fx25-sign:focus-visible{outline-color:var(--on-lime)}
.fx25-icon{display:none;place-items:center;width:44px;height:44px;padding:0;border:0;border-radius:8px;background:none;color:var(--on-lime-ground);cursor:pointer}
.fx25-icon .lab-icon{width:22px;height:22px}
.fx25-sheet{position:fixed;z-index:4;top:var(--hh);left:0;right:0;display:none;padding:4px var(--gutter) 14px;background:var(--lime-ground);border-top:1px solid color-mix(in srgb,var(--on-lime-ground) 22%,transparent);transition:transform .2s ease,opacity .2s ease}
.fx25-sheet.is-shut{transform:translateY(-8px);opacity:0;visibility:hidden}
.fx25-sheet ul{margin:0;padding:0;list-style:none}
.fx25-sheet a{display:flex;align-items:center;gap:12px;min-height:50px;color:var(--on-lime-ground);font-size:19px;font-weight:600;text-decoration:none;border-bottom:1px solid color-mix(in srgb,var(--on-lime-ground) 18%,transparent)}
.fx25-sheet a .lab-icon{width:20px;height:20px}
/* the page */
.fx25-hero{position:relative;display:grid;grid-template-rows:auto 1fr auto;min-height:var(--stage-h);padding:calc(var(--hh) + 20px) var(--gutter) clamp(22px,4cqh,40px);background:var(--lime-ground);color:var(--on-lime-ground)}
.fx25-hero .lab-label{color:var(--on-lime-ground)}
.fx25-row{display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px 24px;padding-top:12px;border-top:1.5px solid var(--on-lime-ground)}
.fx25-h{align-self:end;margin:0 0 clamp(16px,3cqh,30px) -.04em;font-size:clamp(56px,12.6cqw,200px);color:var(--on-lime-ground);text-wrap:balance}
.fx25-sec{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));column-gap:clamp(12px,2cqw,28px);row-gap:22px;padding:clamp(56px,12cqh,112px) var(--gutter) 0}
.fx25-k{grid-column:1/4;margin:0;padding-top:6px}
.fx25-say{grid-column:4/10;margin:0;font-size:clamp(28px,3.5cqw,50px);line-height:1.08;color:var(--accent-text);text-wrap:balance}
.fx25-fig{grid-column:10/13;grid-row:1/3;margin:0;display:grid;gap:10px;align-content:start}
.fx25-fig img{width:100%;height:auto;aspect-ratio:3/4;object-fit:cover;border-radius:4px}
.fx25-note{grid-column:4/10;margin:0;max-width:44ch;font-size:clamp(15px,1.4cqw,18px);line-height:1.5}
.fx25-sources{grid-column:4/13;margin:0;padding:0;list-style:none;border-top:1px solid var(--line-strong)}
.fx25-sources li{display:flex;align-items:center;flex-wrap:wrap;gap:6px 18px;padding:18px 0;border-bottom:1px solid var(--line-strong)}
.fx25-sources .lab-icon{width:24px;height:24px}
.fx25-sources strong{flex:1 1 16em;font-size:clamp(18px,1.8cqw,24px);font-weight:600}
.fx25-steps{grid-column:4/13;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:28px clamp(16px,3cqw,40px);margin:0;padding:0;list-style:none}
.fx25-steps li{display:grid;gap:8px;padding-top:14px;border-top:1px solid var(--line-strong)}
.fx25-steps b{font-size:clamp(19px,1.9cqw,26px);font-weight:600;color:var(--accent-text)}
.fx25-end{display:grid;gap:18px;align-content:end;min-height:calc(var(--stage-h) * .9);padding:clamp(64px,14cqh,130px) var(--gutter) clamp(28px,5cqh,48px)}
.fx25-word{margin:0 0 0 -.04em;font-size:clamp(72px,19cqw,290px);line-height:.8;color:var(--accent-text)}
.fx25-end .fx25-row{border-top-color:var(--line-strong)}
@container (max-width: 1099px){ .fx25 .fx25-tag{display:none} .fx25-nav{margin-left:auto} }
@container (max-width: 899px){
  .fx25-nav,.fx25 .fx25-tag{display:none}
  .fx25-icon{display:grid}
  .fx25-sheet{display:block}
  .fx25-brand{margin-right:auto}
  .fx25-head{gap:4px;padding:0 12px 0 var(--gutter)}
}
@container (max-width: 599px){
  .fx25{--hh:64px}
  .fx25-h{font-size:14.6cqw}
  .fx25-sec{display:flex;flex-direction:column}
  .fx25-fig{max-width:62%}
  .fx25-steps{grid-template-columns:minmax(0,1fr)}
}`;

  LAB.register({
    id: "25",
    slug: "half-header",
    name: "Half header",
    category: "nav",
    idea: 7,
    inspiredBy: {
      site: "Exat", designer: "Studio Size", award: "Awwwards SOTD + Developer Award", year: 2025, url: "https://exat.hottype.co/",
      effect: "hide-on-scroll header that slides only half its height while fading out, then snaps back on the first upward movement",
      measured: "translateY 0 → −50 % of the header (−33 of 66 px at 1440) + opacity 1 → 0 together, 200 ms ease (fit cubic-bezier(0.252, 0.093, 0.249, 0.981)); first hide after ~160 px from the top; then any downward move (~5–13 px) hides and any upward move shows",
    },
    scroll: false,
    frame: "device",
    height: 2.6,
    mount(root, ctx) {
      const reduced = ctx.reducedMotion;
      const preview = ctx.mode === "preview";
      const uid = "fx25-" + ++seq;
      const stop = (e) => e.preventDefault();
      const idea = LAB.copy.ideas[7];
      const asOf = LAB.formatDate(LAB.copy.stats.asOfIso);

      /* ---------- header ---------- */
      const link = (label, cls, icon) => h("a", { class: "fx25-link" + (cls ? " " + cls : ""), href: "#", onclick: stop }, label, icon ? LAB.icon(icon) : null);
      const sheetId = uid + "-menu";
      const menuBtn = h("button", { type: "button", class: "fx25-icon", "aria-expanded": "false", "aria-controls": sheetId, "aria-label": "Menu" }, LAB.icon("menu"));
      const head = h("header", { class: "fx25-head" },
        h("a", { class: "fx25-brand lab-display", href: "#", onclick: stop }, "SafePlate"),
        h("span", { class: "fx25-tag lab-label" }, "Boston restaurant inspections"),
        h("nav", { class: "fx25-nav", "aria-label": "SafePlate" }, link("Nearby"), link("Search"), link("Insights"), link("Following"), link("Sign in", "fx25-sign", "arrow-right")),
        h("button", { type: "button", class: "fx25-icon", "aria-label": "Search" }, LAB.icon("search")),
        menuBtn);
      const row = (icon, label) => h("li", null, h("a", { href: "#", onclick: (e) => { e.preventDefault(); setMenu(false, true); } }, LAB.icon(icon), label));
      const sheet = h("nav", { class: "fx25-sheet is-shut", id: sheetId, "aria-label": "SafePlate menu" },
        h("ul", null, row("pin", "Nearby"), row("search", "Search"), row("chart", "Insights"), row("follow", "Following"), row("arrow-right", "Sign in")));

      /* ---------- page ---------- */
      const steps = LAB.copy.steps.map((s) => h("li", null, h("b", null, s.title)));
      const page = h("main", null,
        h("section", { class: "fx25-hero", "aria-labelledby": uid + "-h" },
          h("div", { class: "fx25-row" }, h("span", { class: "lab-label" }, "City data"), h("span", { class: "lab-label" }, "Updated " + asOf)),
          h("h3", { class: "fx25-h lab-display", id: uid + "-h" }, idea.headline),
          h("div", { class: "fx25-row" }, h("span", { class: "lab-label" }, "Data: City of Boston"), h("span", { class: "lab-label" }, "Analyze Boston"))),
        h("section", { class: "fx25-sec", "aria-label": "Where the results come from" },
          h("p", { class: "fx25-k lab-label" }, "The source"),
          h("p", { class: "fx25-say lab-display" }, "Every result is the City's own record, shown with its date."),
          h("figure", { class: "fx25-fig" }, LAB.media.img("thermometer-in-pot", { sizes: "(max-width: 600px) 60vw, 300px" }), h("figcaption", { class: "lab-label" }, "A probe check, one line on a report")),
          h("p", { class: "fx25-note" }, "We show it; we never edit it. When the City publishes a new release, SafePlate updates with it.")),
        h("section", { class: "fx25-sec", "aria-label": "Datasets" },
          h("p", { class: "fx25-k lab-label" }, "Datasets"),
          h("ul", { class: "fx25-sources" },
            h("li", null, LAB.icon("calendar"), h("strong", null, "Food Establishment Inspections"), h("span", { class: "lab-label" }, "Analyze Boston · updated " + asOf)),
            h("li", null, LAB.icon("store"), h("strong", null, "Active Food Establishment Licenses"), h("span", { class: "lab-label" }, "Analyze Boston · updated " + asOf)))),
        h("section", { class: "fx25-sec", "aria-label": "How a result is made" },
          h("p", { class: "fx25-k lab-label" }, "How a result is made"),
          h("ol", { class: "fx25-steps" }, steps)),
        h("footer", { class: "fx25-end" },
          h("p", { class: "fx25-word lab-display", "aria-hidden": "true" }, "SafePlate"),
          h("div", { class: "fx25-row" }, h("span", { class: "lab-label" }, LAB.copy.credit), h("span", { class: "lab-label" }, "As of " + LAB.copy.asOf))));

      const app = h("div", { class: "fx25" + (reduced ? " fx25--rm" : "") + (preview ? " fx25--pv" : "") }, h("style", null, CSS), head, sheet, page);
      root.append(app);

      /* ---------- hide on scroll down, show on the first move up ---------- */
      const sc = ctx.scroller instanceof Element ? ctx.scroller : null;
      const S = { hidden: false, menu: false, last: sc ? sc.scrollTop : 0, acc: 0 };
      function setHidden(on) {
        if (on && (S.menu || head.contains(document.activeElement))) on = false;
        if (on === S.hidden) return;
        S.hidden = on;
        head.classList.toggle("is-hidden", on);
      }
      function onScroll() {
        const y = sc ? sc.scrollTop : 0;
        const dy = y - S.last;
        S.last = y;
        head.classList.toggle("is-scrolled", y > 0);
        if (y <= THRESH) { S.acc = 0; setHidden(false); return; }
        if (dy > 0) { S.acc = S.acc > 0 ? S.acc + dy : dy; if (S.acc >= TOL) setHidden(true); }
        else if (dy < 0) { S.acc = 0; setHidden(false); }
      }
      if (sc) sc.addEventListener("scroll", onScroll, { passive: true });
      head.addEventListener("focusin", () => setHidden(false));

      /* phone menu (the header never hides while it is open) */
      function setMenu(on, focusBack) {
        if (on === S.menu) return;
        S.menu = on;
        menuBtn.setAttribute("aria-expanded", String(on));
        menuBtn.setAttribute("aria-label", on ? "Close menu" : "Menu");
        menuBtn.replaceChildren(LAB.icon(on ? "close" : "menu"));
        sheet.classList.toggle("is-shut", !on);
        if (on) setHidden(false);
        if (focusBack) menuBtn.focus({ preventScroll: true });
      }
      menuBtn.addEventListener("click", () => { stopDemo(); setMenu(!S.menu, false); });
      app.addEventListener("keydown", (e) => { if (e.key === "Escape" && S.menu) { e.preventDefault(); setMenu(false, true); } });
      app.addEventListener("focusout", (e) => { if (S.menu && !head.contains(e.relatedTarget) && !sheet.contains(e.relatedTarget)) setMenu(false, false); });

      /* ---------- demo: scroll down (hides), a little up (returns), down, back to top ---------- */
      const timers = [];
      let demoOn = false;
      const later = (s, fn) => { const c = gsap.delayedCall(s, fn); timers.push(c); return c; };
      const max = () => (sc ? Math.max(0, sc.scrollHeight - sc.clientHeight) : 0);
      const to = (y, d, ease) => gsap.to(sc, { scrollTop: Math.min(max(), y), duration: d, ease: ease || "power1.inOut", overwrite: true });
      function stopDemo() { demoOn = false; while (timers.length) timers.pop().kill(); if (sc) gsap.killTweensOf(sc); }
      function demo(loop) {
        if (!sc || reduced) return;
        stopDemo(); demoOn = true;
        const H = sc.clientHeight;
        // each state holds for at least 1.2 s: hidden (scrolling down), back (a small move up), hidden, top
        later(0.15, () => to(H * 0.6, 0.5));
        later(1.45, () => to(H * 0.48, 0.3));
        if (loop) {
          later(3.0, () => to(H * 1.25, 0.8));
          later(4.6, () => to(0, 1.0));
          later(6.9, () => demo(true));
        } else later(1.8, () => { demoOn = false; });
      }
      const userStop = () => { if (demoOn) stopDemo(); };
      app.addEventListener("wheel", userStop, { passive: true });
      app.addEventListener("touchstart", userStop, { passive: true });
      app.addEventListener("pointerdown", userStop);
      app.addEventListener("keydown", userStop);

      return {
        play() { demo(true); },
        replay() {
          stopDemo(); setMenu(false, false);
          if (sc) sc.scrollTop = 0;
          S.last = 0; S.acc = 0; setHidden(false);
          demo(false);
        },
        destroy() {
          stopDemo();
          if (sc) sc.removeEventListener("scroll", onScroll);
        },
      };
    },
  });
})();
