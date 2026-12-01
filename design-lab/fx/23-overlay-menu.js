/* 23 Overlay menu · after Duten (incredibles; REF-N02 menu panel + REF-N04 burger). Device frame: a
   SafePlate "Nearby" page with a fixed bar. The three-line burger turns into an X in three sequential
   100 ms phases (outer lines converge, then shrink to 80 % while the middle one collapses, then rotate
   ±45°; cubic-bezier(0.215, 0.61, 0.355, 1)) and reverses in slower 200 ms phases. A full-screen menu
   on the accent ground (--lime-ground: deep olive with lime links in D1 dark) wipes down with a clip-path (800 ms, cubic-bezier(0.86, 0, 0.07, 1)) while the page shifts down
   90 px and dims to 0.75; the menu's content settles from −67.5 px; two columns of links rise in their
   masks from 330 ms with a 30 ms stagger (800 ms, cubic-bezier(0.23, 1, 0.32, 1)); a looping kitchen clip
   wipes up at 400 ms and a giant SafePlate wordmark rises letter by letter at 530 ms (1 s, 30 ms
   stagger). Phones: an inset rounded card (10 px, radius 13 px) revealed in 600 ms with
   cubic-bezier(0.77, 0, 0.175, 1), one column of links. Focus is trapped while open, Escape closes and
   focus returns to the burger. Reduced motion: instant open/close, the clip shows its poster. Written
   from scratch; no code, assets or copy from the reference. */
(function () {
  "use strict";
  const h = LAB.h;
  const E = {
    icon: CustomEase.create("fx23-icon", "0.215,0.61,0.355,1"),
    wipe: CustomEase.create("fx23-wipe", "0.86,0,0.07,1"),
    wipePhone: CustomEase.create("fx23-wipe-m", "0.77,0,0.175,1"),
    page: CustomEase.create("fx23-page", "0.645,0.045,0.355,1"),
    rise: CustomEase.create("fx23-rise", "0.23,1,0.32,1"),
  };
  const GAP = 8; // burger lines 8 px apart (measured)
  let seq = 0;

  function nearby(n) {
    const seen = new Set();
    return LAB.mock.places(360).filter((p) => p.neighborhood === "North End" && !seen.has(p.id) && seen.add(p.id))
      .sort((a, b) => b.inspected.localeCompare(a.inspected)).slice(0, n);
  }

  const CSS = `
.fx23{position:relative;min-height:calc(var(--stage-h) * 1.8);background:var(--bg);color:var(--ink);--head:72px;--btn:56px;--bl:32px}
.fx23 :focus-visible{outline:3px solid var(--focus);outline-offset:3px}
.fx23-panel .fx23-link:focus-visible{outline-offset:1px}
.fx23 a,.fx23 button{-webkit-tap-highlight-color:transparent}
.fx23.is-open .fx23-head :focus-visible,.fx23-panel :focus-visible{outline-color:var(--on-lime-ground)}
.fx23-headbg{position:fixed;z-index:1;top:0;left:0;right:0;height:var(--head);background:var(--bg);border-bottom:1px solid var(--line)}
.fx23-head{position:fixed;z-index:6;top:0;left:0;right:0;height:var(--head);display:flex;align-items:center;justify-content:space-between;padding:0 calc(var(--gutter) - 6px) 0 var(--gutter);color:var(--accent-text);pointer-events:none;transition:color .15s linear}
.fx23-head.is-lit{color:var(--on-lime-ground)}
.fx23--rm .fx23-head,.fx23--rm .fx23-link *{transition:none}
.fx23-head>*{pointer-events:auto}
.fx23-brand{display:inline-flex;align-items:center;min-height:44px;color:inherit;text-decoration:none;font-size:24px;line-height:1}
.fx23-burger{position:relative;width:var(--btn);height:var(--btn);padding:0;border:0;border-radius:50%;background:none;color:inherit;cursor:pointer}
.fx23-burger i{position:absolute;left:50%;top:50%;width:var(--bl);height:2px;margin:-1px 0 0 calc(var(--bl) / -2);border-radius:1px;background:currentColor}
.fx23-dim{position:fixed;z-index:4;inset:0;background:var(--bg);opacity:0;visibility:hidden}
.fx23-panel{position:fixed;z-index:5;inset:0;background:var(--lime-ground);color:var(--on-lime-ground);visibility:hidden;clip-path:inset(0 0 100% 0);overflow:hidden;overscroll-behavior:contain}
.fx23-inner{position:absolute;inset:0;display:grid;grid-template-columns:repeat(12,minmax(0,1fr));grid-template-rows:auto auto 1fr;column-gap:clamp(12px,2cqw,28px);padding:calc(var(--head) + clamp(16px,3cqh,36px)) var(--gutter) clamp(24px,5cqh,44px)}
.fx23-cols{grid-column:1/-1;display:grid;grid-template-columns:repeat(12,minmax(0,1fr));column-gap:inherit;margin:0;padding:0;list-style:none}
.fx23-col{margin:0;padding:0;list-style:none}
.fx23-col:first-child{grid-column:1/6}
.fx23-col:last-child{grid-column:6/12}
.fx23-mask{display:block;overflow:clip;padding:6px;margin:-6px}
.fx23-link{position:relative;display:inline-flex;align-items:center;min-height:44px;color:var(--on-lime-ground);text-decoration:none;font-size:clamp(40px,5.6cqw,84px);line-height:1.08;will-change:transform}
.fx23-link .lab-icon{position:absolute;left:0;width:.62em;height:.62em;opacity:0;transform:translateX(-.5em);transition:opacity .3s cubic-bezier(.23,1,.32,1),transform .3s cubic-bezier(.23,1,.32,1)}
.fx23-link span{transition:transform .3s cubic-bezier(.23,1,.32,1)}
.fx23-link:is(:hover,:focus-visible) span{transform:translateX(.8em)}
.fx23-link:is(:hover,:focus-visible) .lab-icon{opacity:1;transform:none}
.fx23-link[aria-current="page"] span::after{content:"";display:inline-block;width:.16em;height:.16em;margin-left:.22em;border-radius:50%;background:currentColor;vertical-align:.12em}
.fx23-sub{grid-column:1/-1;display:flex;flex-wrap:wrap;justify-content:space-between;gap:6px 24px;margin-top:clamp(18px,4cqh,40px);padding-top:14px;border-top:1px solid color-mix(in srgb,var(--on-lime-ground) 30%,transparent)}
.fx23 .fx23-sub .lab-label{color:var(--on-lime-ground)}
.fx23-foot{grid-column:1/-1;align-self:end;display:flex;align-items:flex-end;justify-content:space-between;gap:24px;min-height:0}
.fx23-video{position:relative;flex:none;width:clamp(220px,29cqw,420px);aspect-ratio:16/9;margin:0;border-radius:6px;overflow:hidden;background:var(--bg);clip-path:inset(100% 0 0 0)}
.fx23-video video{width:100%;height:100%;object-fit:cover}
.fx23-video figcaption{position:absolute;left:10px;top:9px;white-space:nowrap;padding:3px 7px;border-radius:4px;background:var(--lime);color:var(--on-lime)}
.fx23 .fx23-video figcaption.lab-label{color:var(--on-lime);font-size:12px}
.fx23-word{display:flex;margin:0 -.03em -.17em 0;font-size:clamp(90px,13.4cqw,190px);line-height:1;color:color-mix(in srgb,var(--on-lime-ground) 17%,var(--lime-ground));white-space:nowrap;user-select:none}
.fx23-word span{display:block;overflow:clip;padding:0 .005em .04em}
.fx23-word b{display:block;font-weight:inherit;will-change:transform}
/* the page */
.fx23-page{position:relative;z-index:0;padding:calc(var(--head) + clamp(24px,5cqh,48px)) var(--gutter) clamp(40px,8cqh,72px);display:grid;grid-template-columns:repeat(12,minmax(0,1fr));column-gap:clamp(12px,2cqw,28px);row-gap:clamp(28px,6cqh,56px);will-change:transform}
.fx23-copy{grid-column:1/8;display:grid;align-content:start;gap:18px}
.fx23-eye{display:flex;align-items:center;gap:8px}
.fx23-eye .lab-icon{width:16px;height:16px}
.fx23-h{margin:0;font-size:clamp(44px,7cqw,100px);color:var(--accent-text);text-wrap:balance}
.fx23-line{margin:0;max-width:32ch;font-size:clamp(15px,1.5cqw,19px);line-height:1.45}
.fx23-photo{grid-column:8/13;grid-row:1/3;margin:0;border-radius:var(--radius);overflow:hidden;min-height:0}
.fx23-photo img{width:100%;height:100%;min-height:clamp(280px,62cqh,520px);object-fit:cover}
.fx23-list{grid-column:1/8;align-self:end;margin:0;padding:0;list-style:none;border-top:1px solid var(--line)}
.fx23-list li{display:flex;align-items:center;flex-wrap:wrap;gap:8px 16px;padding:14px 0;border-bottom:1px solid var(--line)}
.fx23-list strong{display:block;font-size:clamp(16px,1.45cqw,18px);font-weight:600}
.fx23-grow{flex:1 1 12em;min-width:0}
.fx23-more{grid-column:1/-1;display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px 24px;padding-top:18px;border-top:1px solid var(--line)}
@container (max-width: 759px){
  .fx23{--head:64px;--btn:44px;--bl:24px}
  .fx23-head{padding:0 16px 0 var(--gutter)}
  .fx23-brand{font-size:21px}
  .fx23-panel{inset:10px;border-radius:13px;clip-path:inset(0 0 100% 0 round 13px)}
  .fx23-inner{display:flex;flex-direction:column;padding:calc(var(--head) - 10px + 18px) 22px 18px}
  .fx23-cols{display:block}
  .fx23-link{font-size:clamp(28px,9.4cqw,44px)}
  .fx23-sub{margin-top:18px;flex-direction:column}
  .fx23-foot{margin-top:auto;flex-direction:column;align-items:flex-start;gap:14px;padding-top:16px}
  .fx23-video{width:min(74%,280px)}
  .fx23-word{font-size:clamp(54px,16.4cqw,90px)}
  .fx23-page{display:flex;flex-direction:column}
  .fx23-photo img{min-height:0;aspect-ratio:4/3;height:auto}
  .fx23-h{font-size:12cqw}
}
@container (max-width: 759px) and (max-height: 600px){ .fx23-video{display:none} }`;

  LAB.register({
    id: "23",
    slug: "overlay-menu",
    name: "Overlay menu",
    category: "nav",
    idea: 2,
    inspiredBy: {
      site: "Duten", designer: "incredibles", award: "Awwwards SOTD + Developer Award", year: 2024, url: "https://www.duten.com/en/",
      effect: "a three-line burger turns into an X in three phases while a full-screen menu wipes down, the page shifts and dims, two columns of links rise with a 30 ms stagger, a giant wordmark rises letter by letter and a looping clip wipes up",
      measured: "burger: translate 100 ms @0, scale 0.8 (middle scaleX 0) 100 ms @100, rotate ±45° 100 ms @200, cubic-bezier(0.215, 0.61, 0.355, 1); close 200 ms phases @0/100/200; lines 8 px apart. Menu: clip-path 800 ms cubic-bezier(0.86, 0, 0.07, 1); page +90 px 800 ms cubic-bezier(0.645, 0.045, 0.355, 1); overlay 0 → 0.75 600 ms linear; content −67.5 px → 0 800 ms cubic-bezier(0.215, 0.61, 0.355, 1); links 800 ms cubic-bezier(0.23, 1, 0.32, 1) from 330 ms, 30 ms stagger; secondary row 600 ms @400; clip tile wipe 800 ms @400; wordmark 1000 ms @530, 30 ms stagger; phones: inset card, 600 ms cubic-bezier(0.77, 0, 0.175, 1)",
    },
    scroll: false,
    frame: "device",
    height: 1.8,
    mount(root, ctx) {
      const reduced = ctx.reducedMotion;
      const preview = ctx.mode === "preview";
      const uid = "fx23-" + ++seq;
      const stop = (e) => e.preventDefault();

      /* ---------- header + burger ---------- */
      const lines = [h("i"), h("i"), h("i")];
      const panelId = uid + "-menu";
      const burger = h("button", { type: "button", class: "fx23-burger", "aria-expanded": "false", "aria-controls": panelId, "aria-label": "Open menu" }, lines);
      const head = h("header", { class: "fx23-head" }, h("a", { class: "fx23-brand lab-display", href: "#", onclick: stop }, "SafePlate"), burger);

      /* ---------- the menu ---------- */
      const link = (label, current) => h("li", null, h("span", { class: "fx23-mask" },
        h("a", { class: "fx23-link lab-display", href: "#", "aria-current": current ? "page" : null, onclick: (e) => { e.preventDefault(); close(true); } }, LAB.icon("arrow-right"), h("span", null, label))));
      const cols = h("div", { class: "fx23-cols" },
        h("ul", { class: "fx23-col" }, link("Nearby", true), link("Search"), link("Insights")),
        h("ul", { class: "fx23-col" }, link("Following"), link("Sign in")));
      const links = Array.from(cols.querySelectorAll(".fx23-link"));
      const sub = h("div", { class: "fx23-sub" }, h("span", { class: "lab-label" }, LAB.copy.credit), h("span", { class: "lab-label" }, "As of " + LAB.copy.asOf));
      const video = LAB.media.video("knife-dicing-onion");
      video.preload = reduced ? "metadata" : "auto";
      const tile = h("figure", { class: "fx23-video" }, video, h("figcaption", { class: "lab-label" }, LAB.copy.ideas[1].short));
      const letters = "SafePlate".split("").map((c) => h("b", null, c));
      const word = h("p", { class: "fx23-word lab-display", "aria-hidden": "true" }, letters.map((b) => h("span", null, b)));
      const inner = h("div", { class: "fx23-inner" }, cols, sub, h("div", { class: "fx23-foot" }, tile, word));
      const panel = h("nav", { class: "fx23-panel", id: panelId, "aria-label": "Menu" }, inner);
      const dim = h("div", { class: "fx23-dim", "aria-hidden": "true" });

      /* ---------- the page ---------- */
      const idea = LAB.copy.ideas[2];
      const rows = nearby(4);
      const page = h("main", { class: "fx23-page" },
        h("div", { class: "fx23-copy" },
          h("p", { class: "fx23-eye lab-label" }, LAB.icon("pin"), "Nearby · North End"),
          h("h3", { class: "fx23-h lab-display" }, idea.headline),
          h("p", { class: "fx23-line" }, idea.line)),
        h("figure", { class: "fx23-photo" }, LAB.media.img("table-setting-glassware", { sizes: "(max-width: 760px) 100vw, 480px", eager: true })),
        h("ul", { class: "fx23-list" }, rows.map((p) => h("li", null,
          h("span", { class: "fx23-grow" }, h("strong", null, p.name), h("span", { class: "lab-label" }, p.neighborhood + " · " + p.violations + (p.violations === 1 ? " violation" : " violations"))),
          LAB.status(p.result, p.inspected, { size: "sm" })))),
        h("p", { class: "fx23-more" }, h("span", { class: "lab-label" }, LAB.copy.credit), h("span", { class: "lab-label" }, "As of " + LAB.copy.asOf)));

      const app = h("div", { class: "fx23" + (reduced ? " fx23--rm" : "") }, h("style", null, CSS), head, h("div", { class: "fx23-headbg", "aria-hidden": "true" }), page, dim, panel);
      root.append(app);

      /* ---------- motion ---------- */
      const phone = () => app.clientWidth < 760;
      const S = { open: false, user: false, tl: null };
      gsap.set([lines[0]], { y: -GAP });
      gsap.set([lines[2]], { y: GAP });
      gsap.set(links, { yPercent: 120 });
      gsap.set(letters, { yPercent: 104 });

      const clipOpen = () => (phone() ? "inset(0% 0% 0% 0% round 13px)" : "inset(0% 0% 0% 0%)");
      const clipShut = () => (phone() ? "inset(0% 0% 100% 0% round 13px)" : "inset(0% 0% 100% 0%)");

      function playVideo(on) {
        if (on && !reduced && !ctx.paused) { const p = video.play(); if (p && p.catch) p.catch(() => {}); }
        else video.pause();
      }
      const offPause = ctx.onPause((p) => playVideo(!p && S.open));

      function open(byUser) {
        if (S.open) return;
        S.open = true; S.user = !!byUser;
        burger.setAttribute("aria-expanded", "true");
        burger.setAttribute("aria-label", "Close menu");
        app.classList.add("is-open");
        page.inert = true;
        if (S.tl) S.tl.kill();
        const wipe = phone() ? 0.6 : 0.8;
        const tl = gsap.timeline();
        tl.set(panel, { visibility: "visible", clipPath: clipShut() }, 0)
          .set(dim, { visibility: "visible" }, 0)
          .set(links, { yPercent: 120 }, 0)
          .set(letters, { yPercent: 104 }, 0)
          .set(tile, { clipPath: "inset(100% 0% 0% 0%)" }, 0)
          .set(sub, { opacity: 0, y: 20 }, 0)
          // the icon: converge, shrink, rotate (three 100 ms phases)
          .to([lines[0], lines[2]], { y: 0, duration: 0.1, ease: E.icon }, 0)
          .to([lines[0], lines[2]], { scale: 0.8, duration: 0.1, ease: E.icon }, 0.1)
          .to(lines[1], { scaleX: 0, duration: 0.1, ease: E.icon }, 0.1)
          .to(lines[0], { rotation: 45, duration: 0.1, ease: E.icon }, 0.2)
          .to(lines[2], { rotation: -45, duration: 0.1, ease: E.icon }, 0.2)
          // the menu wipes down, the page shifts and dims
          .to(panel, { clipPath: clipOpen(), duration: wipe, ease: phone() ? E.wipePhone : E.wipe }, 0)
          .fromTo(inner, { y: -67.5 }, { y: 0, duration: 0.8, ease: E.icon }, 0)
          .to(page, { y: 90, duration: 0.8, ease: E.page }, 0)
          .to(dim, { opacity: 0.75, duration: 0.6, ease: "none" }, 0)
          .call(() => head.classList.add("is-lit"), null, phone() ? 0.16 : 0.25)
          // content
          .to(links, { yPercent: 0, duration: 0.8, ease: E.rise, stagger: 0.03 }, 0.33)
          .to(sub, { y: 0, duration: 0.6, ease: E.rise }, 0.4)
          .to(sub, { opacity: 1, duration: 0.3, ease: "none" }, 0.4)
          .to(tile, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.8, ease: E.page }, 0.4)
          .to(letters, { yPercent: 0, duration: 1, ease: E.rise, stagger: 0.03 }, 0.53);
        S.tl = ctx.add(() => tl);
        if (reduced) { S.tl.progress(1); head.classList.add("is-lit"); }
        playVideo(true);
        if (byUser) {
          const toFirst = () => { if (S.open && S.user && (document.activeElement === burger || !app.contains(document.activeElement))) links[0].focus({ preventScroll: true }); };
          if (reduced) toFirst(); else S.tl.call(toFirst, null, 0.35);
        }
      }
      function close(focusBack) {
        if (!S.open) return;
        S.open = false; S.user = false;
        burger.setAttribute("aria-expanded", "false");
        burger.setAttribute("aria-label", "Open menu");
        app.classList.remove("is-open");
        page.inert = false;
        if (S.tl) S.tl.kill();
        const tl = gsap.timeline({ onComplete: () => { gsap.set([panel, dim], { visibility: "hidden" }); playVideo(false); } });
        tl.to([lines[0], lines[2]], { rotation: 0, duration: 0.2, ease: E.icon }, 0)
          .to([lines[0], lines[2]], { scale: 1, duration: 0.2, ease: E.icon }, 0.1)
          .to(lines[1], { scaleX: 1, duration: 0.2, ease: E.icon }, 0.1)
          .to(lines[0], { y: -GAP, duration: 0.2, ease: E.icon }, 0.2)
          .to(lines[2], { y: GAP, duration: 0.2, ease: E.icon }, 0.2)
          .to(panel, { clipPath: clipShut(), duration: phone() ? 0.6 : 0.8, ease: phone() ? E.wipePhone : E.wipe }, 0)
          .to(inner, { y: -67.5, duration: 0.8, ease: E.page }, 0)
          .to(page, { y: 0, duration: 0.8, ease: E.page }, 0)
          .to(dim, { opacity: 0, duration: 0.6, ease: "none" }, 0)
          .call(() => head.classList.remove("is-lit"), null, phone() ? 0.42 : 0.52);
        S.tl = ctx.add(() => tl);
        if (reduced) { S.tl.progress(1); head.classList.remove("is-lit"); gsap.set([panel, dim], { visibility: "hidden" }); playVideo(false); }
        if (focusBack) burger.focus({ preventScroll: true });
      }

      /* ---------- input: toggle, Escape, focus trap, scroll lock ---------- */
      burger.addEventListener("click", () => { stopDemo(); if (S.open && !S.user) { S.user = true; return close(true); } S.open ? close(true) : open(true); });
      app.addEventListener("keydown", (e) => {
        if (!S.open) return;
        if (e.key === "Escape") { e.preventDefault(); stopDemo(); close(true); return; }
        if (e.key !== "Tab") return;
        const ring = [burger].concat(links);
        const i = ring.indexOf(document.activeElement);
        e.preventDefault();
        const next = i < 0 ? 0 : (i + (e.shiftKey ? -1 : 1) + ring.length) % ring.length;
        ring[next].focus({ preventScroll: true });
      });
      app.addEventListener("focusin", (e) => { if (S.open && !panel.contains(e.target) && e.target !== burger) burger.focus({ preventScroll: true }); });
      const lock = (e) => { if (S.open && S.user) e.preventDefault(); };
      panel.addEventListener("wheel", lock, { passive: false });
      panel.addEventListener("touchmove", lock, { passive: false });
      dim.addEventListener("wheel", lock, { passive: false });
      dim.addEventListener("click", () => close(false));
      app.addEventListener("pointerdown", () => { if (demoOn) { stopDemo(); if (S.open) S.user = true; } });

      /* hovering a link rolls the wordmark again (500 ms, 50 ms stagger) */
      let rollAt = 0;
      links.forEach((a) => a.addEventListener("pointerenter", (e) => {
        if (e.pointerType !== "mouse" || reduced || !S.open || S.tl.isActive()) return;
        const now = performance.now();
        if (now - rollAt < 700) return;
        rollAt = now;
        gsap.timeline().to(letters, { yPercent: -104, duration: 0.2, ease: "power2.in", stagger: 0.05 })
          .set(letters, { yPercent: 104 }, ">")
          .to(letters, { yPercent: 0, duration: 0.3, ease: E.rise, stagger: 0.05 }, 0.2);
      }));

      /* ---------- demo ---------- */
      let demoOn = false;
      const timers = [];
      const later = (s, fn) => { const c = gsap.delayedCall(s, fn); timers.push(c); return c; };
      function stopDemo() { demoOn = false; while (timers.length) timers.pop().kill(); }
      function demo(loop) {
        stopDemo();
        demoOn = true;
        later(0.45, () => open(false));
        later(loop ? 3.1 : 3.4, () => close(false));
        if (loop) later(4.7, () => demo(true)); else later(4.4, () => { demoOn = false; });
      }
      let io = null;
      if (!preview && !reduced) {
        io = new IntersectionObserver((en) => {
          if (!en.some((e) => e.isIntersecting)) return;
          io.disconnect(); io = null;
          if (!S.open) demo(false);
        }, { threshold: 1 });
        io.observe(burger);
      }

      let wasPhone = phone();
      const ro = new ResizeObserver(() => {
        const p = phone();
        if (p === wasPhone) return;
        wasPhone = p;
        if (S.open) gsap.set(panel, { clipPath: clipOpen() });
      });
      ro.observe(app);

      function reset() {
        stopDemo();
        if (S.tl) S.tl.kill();
        S.open = false; S.user = false;
        burger.setAttribute("aria-expanded", "false"); burger.setAttribute("aria-label", "Open menu");
        app.classList.remove("is-open");
        page.inert = false;
        gsap.set([panel, dim], { visibility: "hidden" });
        gsap.set(panel, { clipPath: clipShut() });
        gsap.set(dim, { opacity: 0 });
        gsap.set(page, { y: 0 });
        head.classList.remove("is-lit");
        gsap.set(lines[0], { y: -GAP, scale: 1, rotation: 0 });
        gsap.set(lines[2], { y: GAP, scale: 1, rotation: 0 });
        gsap.set(lines[1], { scaleX: 1 });
        playVideo(false);
      }

      return {
        play() { if (!reduced) demo(true); },
        replay() { if (io) { io.disconnect(); io = null; } reset(); if (!reduced) demo(false); },
        destroy() {
          stopDemo();
          offPause();
          ro.disconnect();
          if (io) io.disconnect();
          if (S.tl) S.tl.kill();
          gsap.killTweensOf(letters);
          video.pause();
        },
      };
    },
  });
})();
