/* 05 Video type. After REF-H06 David Alaba (HOLOGRAPHIK): a kitchen clip seen through giant headline
   type. The reference puts a white panel with near-black type in mix-blend-mode: lighten over a sticky
   video; our dark inverse is a near-black panel in mix-blend-mode: darken whose type and rules are a
   white mask (never seen as white: darken keeps the footage there in true colour), over a faint lime
   lift. Scroll: the panel leaves 1:1 while the video settles from scale 1.25 and x −12.5 % to full bleed (linear, scrubbed; 906 px at 1440 = one screen).
   Entrance: rules draw scaleX 0 → 1 (1.2 s, stagger 0.1), words rise yPercent 100 → 0 (1.4 s,
   stagger 0.06) on the fitted curve cubic-bezier(0.581, 0.034, 0.044, 1). Pause control on the clip;
   poster under reduced motion. Written from scratch; no code, copy or media from the reference. */
(function () {
  const h = LAB.h;
  const CLIP = "steam-stew-pot";
  const EXIT = 1;      // timeline length of the panel exit (1:1 with scroll, see height)
  const HOLD = 0.4;    // full-bleed hold after the exit
  const HEIGHT = 1 + EXIT + HOLD;   // screens: sticky screen + exit + hold → the exit runs 1:1

  const CSS = `
.vt{position:sticky;top:0;height:var(--stage-h);overflow:hidden;isolation:isolate;background:var(--bg);--vt-mask:#fff}
.vt-media{position:absolute;inset:0;transform-origin:50% 50%;will-change:transform}
.vt-media video,.vt-media img{width:100%;height:100%;object-fit:cover;max-width:none}
.vt-lift{position:absolute;inset:0;z-index:1;background:var(--lime);opacity:.12;mix-blend-mode:screen;will-change:transform}
.vt-panel{position:absolute;inset:0;z-index:1;background:var(--bg);mix-blend-mode:darken;color:var(--vt-mask);display:flex;flex-direction:column;justify-content:flex-end;padding:0 var(--gutter) clamp(28px,5.5vh,64px);will-change:transform}
.vt-head{margin:0;font-weight:var(--display-weight)}
.vt-rows{display:block}
.vt-row{position:relative;display:flex;justify-content:center;align-items:flex-end;gap:0 0.24em;padding-top:0.05em;line-height:1}
.vt-row.is-split{justify-content:space-between}
.vt-row+.vt-row{margin-top:0.04em}
.vt-rule{position:absolute;left:0;right:0;top:0;height:2px;background:currentColor;transform-origin:0 50%}
.vt-group{display:flex;gap:0 0.24em}
.vt-clip{display:block;overflow:clip;padding:0.02em 0.02em 0.1em;margin-bottom:-0.08em}
.vt-w{display:block;white-space:nowrap;will-change:transform}
.vt-meta{position:absolute;left:0;right:0;top:0;z-index:2;display:grid;justify-items:start;gap:12px;padding:clamp(18px,2.6vw,32px) calc(var(--gutter) + 64px) 0 var(--gutter);pointer-events:none;will-change:transform}
.vt-meta .lab-label{display:flex;align-items:center;gap:8px;color:var(--ink)}
.vt-meta .lab-label .lab-icon{width:16px;height:16px}
.vt-line{max-width:30ch;font-size:clamp(14px,1.15vw,16px);line-height:1.4;color:var(--muted)}
.vt-ctrl{position:absolute;right:var(--gutter);top:clamp(12px,2.2vw,26px);z-index:3;width:44px;height:44px;padding:0;border-radius:50%;background:var(--bg)}
.vt-ctrl .lab-icon{width:18px;height:18px}
`;

  LAB.register({
    id: "05",
    slug: "video-type",
    name: "Video through type",
    category: "scroll",
    idea: 1,
    inspiredBy: {
      site: "David Alaba", designer: "HOLOGRAPHIK", award: "Awwwards Site of the Day + Developer Award + Typography Honors", year: 2025,
      url: "https://www.davidalaba.com/",
      effect: "footage seen only through giant headline type (blend layer over a sticky video); the type scrolls away and the video settles to full bleed",
      measured: "panel leaves 1:1 with scroll; video scale 1.25→1 and x −180→0 px at 1440 (−12.5 %), linear over ~906 px; words rise yPercent 100→0 in 1.4 s, stagger 0.06; rules scaleX 0→1 in 1.2 s, stagger 0.1; fitted ease cubic-bezier(0.581, 0.034, 0.044, 1)",
    },
    scroll: true,
    frame: "page",
    height: HEIGHT,
    reducedProgress: 0,   // reduced motion rests on the signature composition: poster through the type
    mount(root, ctx) {
      const reduced = ctx.reducedMotion;
      const preview = ctx.mode === "preview";
      const idea = LAB.copy.ideas[1];
      const ease = CustomEase.get("fx05-alaba") || CustomEase.create("fx05-alaba", "0.581,0.034,0.044,1");

      /* ---------- media: the clip (poster under reduced motion) ---------- */
      let video = null, still = null;
      if (reduced) still = LAB.media.img(CLIP, { alt: "", eager: true, sizes: "100vw" });
      else {
        video = LAB.media.video(CLIP);
        video.preload = "auto";
      }
      const media = h("div", { class: "vt-media", "aria-hidden": "true" }, video || still);

      /* ---------- type panel (blend layer) ---------- */
      const rowsEl = h("span", { class: "vt-rows", "aria-hidden": "true" });
      const head = h("h3", { class: "vt-head lab-display" }, h("span", { class: "sr-only" }, idea.headline), rowsEl);
      const panel = h("div", { class: "vt-panel" }, head);
      const meta = h("div", { class: "vt-meta" },
        h("p", { class: "lab-label" }, LAB.icon("kitchen"), idea.short),
        h("p", { class: "vt-line" }, idea.line));

      const ctrlIcon = h("span", { style: { display: "contents" } });
      const ctrl = reduced ? null : h("button", { type: "button", class: "btn vt-ctrl", "aria-pressed": "false", "aria-label": "Pause video" }, ctrlIcon);
      const lift = h("div", { class: "vt-lift", "aria-hidden": "true" });   // floors dark footage inside the letters; travels with the panel
      const screen = h("div", { class: "vt" }, media, lift, panel, meta, ctrl);
      root.append(h("style", null, CSS), screen);

      /* ---------- rows: rebuilt per breakpoint ---------- */
      let narrow = null, words = [], rules = [], intro = null, introDone = reduced;
      const LAYOUT = {
        wide: [{ groups: [["Know", "the"]] }, { groups: [["kitchen"]] }, { groups: [["before", "you"], ["order."]], split: true }],
        narrow: [{ groups: [["Know", "the"]] }, { groups: [["kitchen"]] }, { groups: [["before", "you"]] }, { groups: [["order."]] }],
      };
      function build(isNarrow) {
        narrow = isNarrow;
        screen.classList.toggle("is-narrow", isNarrow);
        rowsEl.replaceChildren();
        words = []; rules = [];
        for (const row of LAYOUT[isNarrow ? "narrow" : "wide"]) {
          const rule = h("span", { class: "vt-rule" });
          rules.push(rule);
          const groups = row.groups.map((g) => h("span", { class: "vt-group" }, g.map((t) => {
            const w = h("span", { class: "vt-w" }, t);
            words.push(w);
            return h("span", { class: "vt-clip" }, w);
          })));
          rowsEl.append(h("span", { class: "vt-row" + (row.split ? " is-split" : "") }, rule, groups));
        }
        if (intro) { const done = intro.progress() === 1 || introDone; intro.kill(); intro = null; if (done) introDone = true; else makeIntro().play(); }
      }
      function makeIntro() {
        intro = ctx.add(() => gsap.timeline({ paused: true, onComplete: () => { introDone = true; } })
          .fromTo(rules, { scaleX: 0 }, { scaleX: 1, duration: 1.2, ease, stagger: 0.1 }, 0)
          .fromTo(words, { yPercent: 100 }, { yPercent: 0, duration: 1.4, ease, stagger: 0.06 }, 0));
        return intro;
      }

      /* ---------- fit the type to the stage ---------- */
      function fit() {
        const W = screen.clientWidth, H = screen.clientHeight;
        if (!W || !H) return;
        const isNarrow = W < 720;
        if (isNarrow !== narrow) build(isNarrow);
        const g = parseFloat(getComputedStyle(panel).paddingLeft) || 20;
        head.style.fontSize = "100px";
        let need = 0;
        for (const row of rowsEl.children) {
          const gs = Array.from(row.querySelectorAll(".vt-group"));
          const wsum = gs.reduce((s, el) => s + el.scrollWidth, 0) + (gs.length > 1 ? 70 : 0);
          need = Math.max(need, wsum);
        }
        let fs = (100 * (W - 2 * g)) / need;
        fs = Math.min(fs, (100 * H * (isNarrow ? 0.5 : 0.6)) / rowsEl.offsetHeight);
        head.style.fontSize = Math.max(32, Math.floor(fs)) + "px";
        if (!introDone && !intro) makeIntro();
      }
      build(screen.clientWidth < 720);
      fit();
      const ro = new ResizeObserver(fit);
      ro.observe(screen);
      const refit = () => { if (!ctx.signal.aborted) fit(); };
      if (document.fonts) { document.fonts.ready.then(refit); document.fonts.addEventListener("loadingdone", refit); }

      /* ---------- scroll: panel leaves 1:1, the clip settles to full bleed ---------- */
      const tl = gsap.timeline({ paused: true, defaults: { ease: "none" } })
        .fromTo([panel, lift], { yPercent: 0 }, { yPercent: -100, duration: EXIT }, 0)
        .fromTo(meta, { y: 0 }, { y: () => -screen.clientHeight, duration: EXIT }, 0)   // by the screen, not its own height
        .fromTo(media, { scale: 1.25, xPercent: -12.5 }, { scale: 1, xPercent: 0, duration: EXIT }, 0)
        .to({}, { duration: HOLD }, EXIT);
      ctx.scrub(tl);

      /* ---------- entrance: once, when the screen is first seen ---------- */
      let io = null;
      if (!reduced) {
        if (!intro) makeIntro();
        if (preview) intro.play(0);
        else {
          io = new IntersectionObserver((en) => { if (en.some((e) => e.isIntersecting)) { io.disconnect(); io = null; intro.play(0); } }, { threshold: 0.25 });
          io.observe(screen);
        }
      }

      /* ---------- playback: in view, not paused by the lab or the viewer ---------- */
      let inView = preview, userPaused = false;
      function sync() {
        if (!video) return;
        const run = inView && !userPaused && !ctx.paused;
        if (run && video.paused) { const p = video.play(); if (p && p.catch) p.catch(() => {}); }
        else if (!run && !video.paused) video.pause();
        if (ctrl) {
          ctrl.setAttribute("aria-pressed", String(userPaused));
          ctrlIcon.replaceChildren(LAB.icon(userPaused ? "play" : "pause"));
        }
      }
      if (ctrl) ctrl.addEventListener("click", () => { userPaused = !userPaused; sync(); });
      const offPause = ctx.onPause(sync);
      const vio = new IntersectionObserver((en) => { inView = en.some((e) => e.isIntersecting); sync(); }, { threshold: 0.01 });
      vio.observe(screen);
      sync();

      return {
        progress: (p) => tl.progress(p),
        replay() {
          if (reduced || !intro) return;
          intro.play(0);
        },
        destroy() {
          ro.disconnect();
          vio.disconnect();
          if (io) io.disconnect();
          offPause();
          if (document.fonts) document.fonts.removeEventListener("loadingdone", refit);
          if (intro) intro.kill();
          if (video) { video.pause(); video.removeAttribute("src"); video.load(); }
        },
      };
    },
  });
})();
