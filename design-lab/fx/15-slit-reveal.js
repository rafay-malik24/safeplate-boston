/* 15 Slit reveal · after Terminal Industries (REF-H06b, REJOUICE + PROPAGANDE). An accent ground
   (--lime-ground: deep olive with lime type in D1 dark, never a wall of bright lime) with the
   SafePlate mark (chars rise ~1 s, like the reference's loader logo) and a hairline through the middle.
   At 1.43 s a kitchen photo opens from a thin centred line: phase 1 (0.25 s) stretches it from 50 % to
   the full width as a rounded slit whose ends flare into a hairline band (the reference's notch tabs);
   phase 2 (0.87 s) opens it vertically to full bleed, the band trailing the slit by a constant step.
   Both phases use the fitted ease-in-out cubic-bezier(0.76, 0, 0.24, 1). The silhouette is a
   clip-path path() redrawn per frame. Then the headline arrives the way the reference sets its type:
   every character switches on with a 100 ms CSS-`ease` opacity step, left to right. The corner labels
   sit at the same place on the ground and on the photo, so the slit passing over them swaps their
   ground (on-lime-ground to ink). Trigger: entering view, Replay; previews loop. Reduced motion: the open photo with
   its headline. Written from scratch; no code, copy or media from the reference. */
(function () {
  "use strict";
  const h = LAB.h;

  const PHOTO = "ladles-steel-rack";
  const IDEA = LAB.copy.ideas[1];
  // the credit breaks only after "Boston," (each half stays on one line)
  const CREDIT = LAB.copy.credit.replace(/\.$/, "").split(/(?<=,) /);
  const SLIT = CustomEase.get("fx15-slit") || CustomEase.create("fx15-slit", "0.76,0,0.24,1");
  const CSS_EASE = CustomEase.get("fx15-ease") || CustomEase.create("fx15-ease", "0.25,0.1,0.25,1"); // CSS `ease`
  const T = { mark: 0.05, markOut: 0.98, line: 1.31, p1: 1.43, d1: 0.25, d2: 0.87, type: 2.32 };

  const CSS = `
.fx15{position:relative;height:var(--stage-h);overflow:hidden;container-type:inline-size;background:var(--lime-ground);color:var(--on-lime-ground)}
.fx15-layer{position:absolute;inset:0}
.fx15-top{position:absolute;z-index:2;top:clamp(18px,2.8cqw,40px);left:var(--gutter);right:var(--gutter);display:flex;justify-content:space-between;align-items:center;gap:6px 24px;flex-wrap:wrap}
.fx15-top .lab-label{display:flex;align-items:center;gap:8px;color:inherit}
.fx15-top .lab-icon{width:16px;height:16px}
.fx15-foot{position:absolute;z-index:2;left:var(--gutter);right:var(--gutter);bottom:clamp(22px,3.2cqw,48px);display:flex;justify-content:space-between;align-items:flex-end;gap:18px 40px}
.fx15-aside{flex:none;display:grid;gap:14px;justify-items:start;width:max-content;max-width:100%;margin-left:auto}
.fx15-credit span{white-space:nowrap}
.fx15-aside .lab-label{color:inherit}
.fx15-ground .fx15-head,.fx15-ground .fx15-line{visibility:hidden}
.fx15-mid{position:absolute;left:var(--gutter);right:var(--gutter);top:50%;display:flex;align-items:center;gap:clamp(14px,1.6cqw,24px);translate:0 -50%}
.fx15-rule{flex:1;height:1px;background:color-mix(in srgb,var(--on-lime-ground) 40%,transparent)}
.fx15-rule--l{transform-origin:100% 50%}
.fx15-rule--r{transform-origin:0 50%}
.fx15-mark{display:block;overflow:clip;padding:.08em .02em .12em;font-size:clamp(26px,2.7cqw,42px);line-height:1;white-space:nowrap}
.fx15-mark span{display:inline-block}
.fx15-photo{background:var(--bg);color:var(--ink);visibility:hidden}
.fx15-photo>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:28% 62%}
.fx15-shade{position:absolute;inset:0;background:linear-gradient(180deg,color-mix(in srgb,var(--bg) 78%,transparent) 0%,color-mix(in srgb,var(--bg) 30%,transparent) 16%,transparent 32%,transparent 46%,color-mix(in srgb,var(--bg) 88%,transparent) 100%)}
.fx15-head{flex:0 1 auto;min-width:0;margin:0;text-wrap:balance;font-size:clamp(44px,7.4cqw,128px);max-width:9.6em;color:var(--ink)}
.fx15-line{margin:0;justify-self:stretch;contain:inline-size;font-size:clamp(16px,1.35cqw,19px);line-height:1.45;color:var(--ink)}
.fx15-photo .fx15-aside .lab-label{color:var(--ink)}
.fx15.is-static .fx15-photo{visibility:visible}
@container (max-width: 699px){
  .fx15-foot{flex-direction:column;align-items:flex-start}
  .fx15-aside{margin-left:0}
  .fx15-head{font-size:11.6cqw}
}`;

  const clamp = (lo, v, hi) => Math.max(lo, Math.min(hi, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  /* Labels + headline block: built twice (ground in on-lime-ground, photo in ink) at identical positions. */
  function topRow() {
    return h("div", { class: "fx15-top" },
      h("p", { class: "lab-label" }, LAB.icon("kitchen"), IDEA.short),
      h("p", { class: "lab-label" }, "Boston · as of " + LAB.copy.asOf));
  }
  function foot(real) {
    // the ground gets a hidden copy of the headline + line so its credit lands where the photo's does
    const head = h(real ? "h3" : "p", { class: "fx15-head lab-display" }, IDEA.headline);
    const line = h("p", { class: "fx15-line" }, IDEA.line);
    const el = h("div", { class: "fx15-foot" }, head, h("div", { class: "fx15-aside" }, line, h("p", { class: "lab-label fx15-credit" }, CREDIT.map((t, i) => [i ? " " : null, h("span", null, t)]))));
    return { el, head, line };
  }

  /* The silhouette: a rounded core slit whose ends flare (S-curves) into a full-width band.
     X = band half-extent, E = core half-extent incl. flare, a = core half-height, b = band half-height. */
  function slitPath(W, H, X, E, a, b, fl) {
    const cx = W / 2, cy = H / 2, f = Math.min(fl, E), k = 0.55;
    const n = (v) => Math.round(v * 10) / 10;
    const P = [];
    const L = (x, y) => P.push("L" + n(x) + " " + n(y));
    const C = (x1, y1, x2, y2, x, y) => P.push("C" + n(x1) + " " + n(y1) + " " + n(x2) + " " + n(y2) + " " + n(x) + " " + n(y));
    P.push("M" + n(cx - X) + " " + n(cy - b));
    L(cx - E, cy - b);
    C(cx - E + k * f, cy - b, cx - E + f - k * f, cy - a, cx - E + f, cy - a);
    L(cx + E - f, cy - a);
    C(cx + E - f + k * f, cy - a, cx + E - k * f, cy - b, cx + E, cy - b);
    L(cx + X, cy - b);
    L(cx + X, cy + b);
    L(cx + E, cy + b);
    C(cx + E - k * f, cy + b, cx + E - f + k * f, cy + a, cx + E - f, cy + a);
    L(cx - E + f, cy + a);
    C(cx - E + f - k * f, cy + a, cx - E + k * f, cy + b, cx - E, cy + b);
    L(cx - X, cy + b);
    return 'path("' + P.join(" ") + 'Z")';
  }

  LAB.register({
    id: "15",
    slug: "slit-reveal",
    name: "Slit reveal",
    category: "hero",
    idea: 1,
    inspiredBy: {
      site: "Terminal Industries", designer: "REJOUICE + PROPAGANDE", award: "Awwwards SOTD + Developer Award", year: 2025,
      url: "https://www.terminal-industries.com/",
      effect: "the hero image opens from a thin centred line into a rounded slit with flared ends that stretches to full width, then opens vertically to full bleed",
      measured: "line 719 × 5 px at 1.43 s (delay after the loader logo, whose chars rise in ~1 s); phase 1 width 50 → 100 % in ~250 ms; phase 2 height 74 → 900 px in ~870 ms (1,120 ms total), fitted ease-in-out cubic-bezier(0.76, 0, 0.24, 1); the flared band trails the slit by ~37 px; headline chars switch on with 100 ms `ease` opacity steps (the site's per-char transitions)",
    },
    scroll: false,
    frame: "page",
    height: 1,
    mount(root, ctx) {
      const reduced = ctx.reducedMotion;
      const preview = ctx.mode === "preview";

      /* ground: mark + hairline + the same labels in on-lime-ground */
      const mark = h("span", { class: "fx15-mark lab-display" }, "SafePlate");
      const ruleL = h("span", { class: "fx15-rule fx15-rule--l" }), ruleR = h("span", { class: "fx15-rule fx15-rule--r" });
      const ground = h("div", { class: "fx15-layer fx15-ground", "aria-hidden": "true" },
        topRow(), h("div", { class: "fx15-mid" }, ruleL, mark, ruleR), foot(false).el);

      /* photo: the content (real text), revealed through the slit */
      const f = foot(true);
      const photo = h("div", { class: "fx15-layer fx15-photo" },
        LAB.media.img(PHOTO, { sizes: "100vw", eager: true }),
        h("div", { class: "fx15-shade", "aria-hidden": "true" }), topRow(), f.el);
      const stage = h("div", { class: "fx15" + (reduced ? " is-static" : "") }, h("style", null, CSS), ground, photo);
      root.append(stage);
      if (reduced) return { destroy() {} };

      const markChars = SplitText.create(mark, { type: "chars", aria: "hidden" }).chars;
      const headChars = SplitText.create(f.head, { type: "words,chars", aria: "auto" }).chars;
      const lineChars = SplitText.create(f.line, { type: "words,chars", aria: "auto" }).chars;

      const geo = { p0: 0, p1: 0, p2: 0 };
      let open = -1; // -1 hidden, 0 clipped, 1 fully open
      function draw() {
        const W = photo.clientWidth, H = photo.clientHeight;
        if (!W || !H) return;
        const { p0, p1, p2 } = geo;
        if (p2 >= 1) {
          if (open !== 1) { photo.style.clipPath = "none"; photo.style.visibility = "visible"; open = 1; }
          return;
        }
        const fl = clamp(26, 0.045 * W, 68);        // flare length (≈ 65 px at 1440)
        const step = clamp(12, 0.026 * W, 38);      // band trails the slit by ≈ 37 px
        const m1 = clamp(16, 0.049 * W, 70), m2 = clamp(10, 0.028 * W, 40);
        const a1 = clamp(18, 0.041 * H, 40);        // slit half-height at full width (74 px of 900)
        let X, E, a, b;
        if (p1 <= 0) { X = E = 0.25 * W * p0; a = 2.5; b = 0; }
        else if (p2 <= 0) { X = lerp(0.25 * W, 0.5 * W + 1, p1); E = lerp(0.25 * W, 0.5 * W - m1, p1); a = lerp(2.5, a1, p1); b = lerp(0, 1, p1); }
        else { X = 0.5 * W + 1; E = lerp(0.5 * W - m1, 0.5 * W - m2, p2); a = lerp(a1, H / 2 + step + 2, p2); b = Math.max(1, a - step); }
        if (E < 0.5) {
          if (open !== -1) { photo.style.visibility = "hidden"; open = -1; }
          return;
        }
        if (open !== 0) { photo.style.visibility = "visible"; open = 0; }
        photo.style.clipPath = slitPath(W, H, X, E, a, b, fl);
      }

      const tl = gsap.timeline({ paused: true, onUpdate: draw })
        // the loader beat: mark chars rise out of their mask, the hairline draws out from it
        .fromTo(markChars, { yPercent: 110 }, { yPercent: 0, duration: 0.9, ease: "power3.out", stagger: 0.03 }, T.mark)
        .fromTo([ruleL, ruleR], { scaleX: 0 }, { scaleX: 1, duration: 1.1, ease: SLIT }, T.mark)
        .to(markChars, { yPercent: -110, duration: 0.32, ease: "power2.in", stagger: 0.01 }, T.markOut)
        // the photo: a line draws out of the centre, phase 1 (width), phase 2 (height)
        .fromTo(geo, { p0: 0 }, { p0: 1, duration: T.p1 - T.line, ease: "power2.out" }, T.line)
        .fromTo(geo, { p1: 0 }, { p1: 1, duration: T.d1, ease: SLIT }, T.p1)
        .fromTo(geo, { p2: 0 }, { p2: 1, duration: T.d2, ease: SLIT }, T.p1 + T.d1)
        // the headline types on, then the line
        .fromTo(headChars, { opacity: 0 }, { opacity: 1, duration: 0.1, ease: CSS_EASE, stagger: 0.024 }, T.type)
        .fromTo(lineChars, { opacity: 0 }, { opacity: 1, duration: 0.1, ease: CSS_EASE, stagger: 0.007 }, T.type + headChars.length * 0.024 * 0.6);
      tl.progress(0).pause();
      draw();

      const ro = new ResizeObserver(draw);
      ro.observe(photo);

      let io = null;
      if (!preview) {
        io = new IntersectionObserver((en) => {
          if (en.some((e) => e.isIntersecting)) { io.disconnect(); io = null; tl.play(0); }
        }, { threshold: 0.55 });
        io.observe(stage);
      }

      return {
        play() { tl.repeat(-1).repeatDelay(1.6).play(0); },
        replay() { if (io) { io.disconnect(); io = null; } tl.repeat(0).play(0); },
        destroy() { ro.disconnect(); if (io) io.disconnect(); },
      };
    },
  });
})();
