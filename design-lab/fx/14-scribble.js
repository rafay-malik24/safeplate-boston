/* 14 Scribble · after Truus (REF-E15b, Dennis Snellenberg + Jordan Gilroy). Device frame. An intro
   screen on the accent ground (--lime-ground: deep olive, the mark in lime in D1 dark) holds a small
   SafePlate mark (wiggling in 300 ms steps(2), as the reference's logo does). Then a
   very thick hand-drawn scribble that already covers the whole screen erases itself from its start:
   drawSVG "0% 100%" → "100% 100%" (2 s, power2.inOut) while its width thins from 31 % to 8 % of the
   screen diagonal (2 s, a thinning CustomEase) and the accent ground, set to 0.2, fades out linearly (2 s).
   The accent ground and the mark are painted through the stroke (an SVG mask), so the mark leaves with the stroke.
   The path's last stretch runs off the bottom-right corner, so on screen the stroke end exits at speed,
   ~1 s in (reference: ~1.0 s). From 0.57 s the headline words pop: scale 0 → 1 (1.3 s expo.out) and
   xPercent 100 → 0 (1.3 s elastic.out(1, 0.75)), 50 ms apart; the bell sticker spins in (rotate 360 → 0,
   1.5 s elastic.out(1, 0.75)); an underline draws (1.5 s, Truus' UI curve); the alert card pops like the
   reference's stickers (0.8 s elastic.out(1, 0.75)). Idea 5. Trigger: entering view, Replay; previews
   loop. Reduced motion: the finished screen. Written from scratch; no code, copy or media from Truus. */
(function () {
  "use strict";
  const h = LAB.h;

  const PHOTO = "teal-banquette";
  const IDEA = LAB.copy.ideas[5];
  const HOLD = 1.0;          // accent-ground intro with the mark before the scribble (reference: ~1.1 s in)
  const WORDS_AT = 0.57;     // words start this long after the scribble (reference ~2,000 − 1,435 ms)
  const ONSCREEN = 0.5;      // share of the path that crosses the screen; the rest exits off-corner
  const THIN = CustomEase.create("fx14-thin", "M0,0 C0.3,0 0.3,0.62 0.44,0.84 0.58,1 0.74,1 1,1");
  const UNDER = CustomEase.get("fx14-under") || CustomEase.create("fx14-under", "0.625,0.05,0,1"); // Truus UI curve
  const ELASTIC = "elastic.out(1, 0.75)";
  let seq = 0;
  // the followed place and its new result come from the canonical roster (LAB.mock.places), so the
  // name keeps the same facts in every effect: the most recent passing inspection on record
  const FOLLOWED = () => LAB.mock.places(360).filter((p) => p.result === "pass").sort((a, b) => b.inspected.localeCompare(a.inspected))[0];

  const CSS = `
.fx14{position:relative;height:var(--stage-h);overflow:hidden;container-type:inline-size;background:var(--bg);color:var(--ink)}
.fx14-hero{position:absolute;inset:0}
.fx14-hero>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:60% 55%}
.fx14-shade{position:absolute;inset:0;background:linear-gradient(180deg,color-mix(in srgb,var(--bg) 70%,transparent) 0%,transparent 22%,transparent 40%,color-mix(in srgb,var(--bg) 90%,transparent) 100%),linear-gradient(90deg,color-mix(in srgb,var(--bg) 55%,transparent) 0%,transparent 60%)}
.fx14-top{position:absolute;z-index:2;top:clamp(14px,2.4cqw,30px);left:var(--gutter);right:var(--gutter);display:flex;justify-content:space-between;align-items:center;gap:8px 20px}
.fx14-brand{font-size:clamp(18px,1.9cqw,24px);line-height:1;color:var(--ink)}
.fx14-top .lab-label{color:var(--ink);display:flex;align-items:center;gap:8px}
.fx14-top .lab-icon{width:16px;height:16px}
.fx14-head{position:absolute;z-index:2;left:var(--gutter);right:var(--gutter);bottom:clamp(22px,4.2cqw,56px);margin:0;font-size:clamp(40px,8.4cqw,118px);color:var(--ink)}
.fx14-row{display:block;white-space:nowrap}
.fx14-w{display:inline-block;transform-origin:50% 90%;will-change:transform}
.fx14-stk{display:inline-grid;place-items:center;width:.8em;height:.8em;margin-left:.24em;vertical-align:-.04em;border-radius:50%;background:var(--lime);color:var(--on-lime);will-change:transform}
.fx14-stk .lab-icon{width:56%;height:56%;stroke-width:2.2}
.fx14-u{position:relative;display:inline-block}
.fx14-u svg{position:absolute;left:-3%;width:106%;top:86%;height:.3em;overflow:visible;pointer-events:none}
.fx14-u path{fill:none;stroke:var(--lime);stroke-width:max(3px,.055em);stroke-linecap:round;stroke-linejoin:round}
.fx14-note{position:absolute;z-index:2;top:clamp(64px,9cqw,104px);right:var(--gutter);display:flex;gap:12px;align-items:flex-start;width:min(300px,calc(100% - 2 * var(--gutter)));padding:14px 16px 16px 14px;border-radius:16px;background:var(--surface);border:1px solid var(--line-strong);rotate:-2deg;transform-origin:80% 0}
.fx14-note__ic{flex:none;display:grid;place-items:center;width:36px;height:36px;border-radius:50%;background:var(--lime);color:var(--on-lime)}
.fx14-note__ic .lab-icon{width:20px;height:20px}
.fx14-note__txt{display:grid;gap:6px;justify-items:start;min-width:0}
.fx14-note__name{margin:0;font-weight:600;font-size:16px;line-height:1.2;color:var(--ink)}
.fx14-note .lab-label{font-size:12px}
.fx14-intro{position:absolute;inset:0;z-index:5;width:100%;height:100%;pointer-events:none}
.fx14-intro .fx14-fill,.fx14-intro .fx14-tint{fill:var(--lime-ground)}
.fx14-mark{fill:var(--on-lime-ground);transform-box:fill-box;transform-origin:50% 50%;animation:fx14-wiggle .3s steps(2,jump-none) infinite}
@keyframes fx14-wiggle{from{transform:rotate(-3deg)}to{transform:rotate(3deg)}}
@container (max-width: 599px){
  .fx14-head{font-size:12.6cqw}
  .fx14-row{white-space:normal}
  .fx14-note{top:auto;bottom:calc(clamp(22px,4.2cqw,56px) + 12.6cqw * 3 * var(--display-leading) + 26px);left:var(--gutter);right:auto;width:min(272px,calc(100% - 2 * var(--gutter)));padding:10px 12px 12px 10px;rotate:-1.5deg;transform-origin:0 100%}
  .fx14-note__ic{width:30px;height:30px}
  .fx14-note__ic .lab-icon{width:17px;height:17px}
  .fx14-note__name{font-size:14px}
}`;

  /* A hand-drawn zig-zag: hatches run lower-left ↔ upper-right, marching from the top-left corner to
     the bottom-right one; spaced so the 31 % stroke covers the screen, then a tail leaves off-corner. */
  function scribble(W, H, sw, rnd) {
    const R2 = Math.SQRT2;
    const span = (W + H) / R2;              // the screen projected on the top-left → bottom-right axis
    const s = sw * 0.4;                      // hatch spacing (V gaps stay under the stroke width)
    const pts = [];
    const at = (u, v) => [(u + v) / R2, (u - v) / R2];
    const range = (u) => { const c = u * R2, x0 = Math.max(0, c - H), x1 = Math.min(W, c); return [(2 * x0 - c) / R2, (2 * x1 - c) / R2]; };
    let i = 0;
    for (let u = -sw * 0.6; u < span + sw * 0.6; u += s, i++) {
      const uu = u + (rnd() - 0.5) * s * 0.3;
      const [v0, v1] = range(Math.min(span, Math.max(0, uu)));
      const pad = sw * (0.3 + rnd() * 0.16);
      pts.push(at(uu, i % 2 ? v1 + pad : v0 - pad));
    }
    // tail: one more hatch and a flourish running out past the bottom-right corner
    const last = pts[pts.length - 1];
    const onLen = pts.reduce((L, p, k) => (k ? L + Math.hypot(p[0] - pts[k - 1][0], p[1] - pts[k - 1][1]) : 0), 0);
    const tail = onLen * (1 / ONSCREEN - 1);
    const dir = [1 / R2, 1 / R2];
    pts.push([last[0] + dir[0] * tail * 0.35 + sw * 0.2, last[1] + dir[1] * tail * 0.35 - sw * 0.3]);
    pts.push([last[0] + dir[0] * tail * 0.7, last[1] + dir[1] * tail * 0.7 + sw * 0.2]);
    pts.push([last[0] + dir[0] * tail, last[1] + dir[1] * tail]);
    // Catmull-Rom → cubic Bézier, rounded hand-drawn turns
    const n = (v) => Math.round(v * 10) / 10;
    let d = "M" + n(pts[0][0]) + " " + n(pts[0][1]);
    for (let k = 0; k < pts.length - 1; k++) {
      const p0 = pts[k - 1] || pts[k], p1 = pts[k], p2 = pts[k + 1], p3 = pts[k + 2] || p2;
      const t = 0.5 / 3;
      d += " C" + n(p1[0] + (p2[0] - p0[0]) * t) + " " + n(p1[1] + (p2[1] - p0[1]) * t) + " " +
        n(p2[0] - (p3[0] - p1[0]) * t) + " " + n(p2[1] - (p3[1] - p1[1]) * t) + " " + n(p2[0]) + " " + n(p2[1]);
    }
    return d;
  }

  LAB.register({
    id: "14",
    slug: "scribble",
    name: "Scribble wipe",
    category: "transition",
    idea: 5,
    inspiredBy: {
      site: "Truus", designer: "Dennis Snellenberg + Jordan Gilroy", award: "Awwwards SOTD + Developer Award", year: 2025, url: "https://truus.co/",
      effect: "a very thick hand-drawn scribble erases the intro screen, thinning as it goes, then the headline words pop in with elastic",
      measured: "scribble drawSVG → '100% 100%' (the full stroke erases from its start), 2 s Power2.easeInOut; strokeWidth 31 % → 8 %, 2 s CustomEase; intro screen alpha 0.2 → 0, 2 s linear; words scale 0 → 1, 1.3 s Expo.easeOut + xPercent 100 → 0, 1.3 s elastic.out(1, 0.75), stagger 0.05 s from ~0.57 s; sticker rotate 360 → 0, 1.5 s elastic.out(1, 0.75); underline drawSVG 1.5 s CustomEase; sticker pops 0.8 s elastic.out(1, 0.75); logo wiggle steps(2) 300 ms",
    },
    scroll: false,
    frame: "device",
    height: 1,
    mount(root, ctx) {
      const reduced = ctx.reducedMotion;
      const preview = ctx.mode === "preview";
      const uid = "fx14m" + ++seq;

      /* ---------- the screen: photo, labels, headline, alert card ---------- */
      const sticker = h("span", { class: "fx14-stk" }, LAB.icon("bell"));
      const ul = h("svg:path", { d: "M2 9.5 C 30 4.6, 78 3.2, 120 5.4 S 180 11.8, 198 4.2" });
      const under = h("svg:svg", { viewBox: "0 0 200 14", preserveAspectRatio: "none", "aria-hidden": "true" }, ul);
      ul.setAttribute("vector-effect", "non-scaling-stroke");
      const words = h("span", { "aria-hidden": "true" },
        h("span", { class: "fx14-row" }, "Know when", sticker),
        h("span", { class: "fx14-row" }, "something ", h("span", { class: "fx14-u" }, "changes.", under)));
      const head = h("h3", { class: "fx14-head lab-display" }, h("span", { class: "sr-only" }, IDEA.headline), words);
      const place = FOLLOWED();
      const note = h("div", { class: "fx14-note" },
        h("span", { class: "fx14-note__ic" }, LAB.icon("bell")),
        h("div", { class: "fx14-note__txt" },
          h("p", { class: "lab-label" }, "New result · Following"),
          h("p", { class: "fx14-note__name" }, place.name),
          LAB.status(place.result, place.inspected, { size: "sm" })));
      const hero = h("div", { class: "fx14-hero" },
        LAB.media.img(PHOTO, { sizes: "(max-width: 699px) 92vw, 80vw", eager: true }),
        h("div", { class: "fx14-shade", "aria-hidden": "true" }),
        h("div", { class: "fx14-top" }, h("span", { class: "fx14-brand lab-display" }, "SafePlate"), h("p", { class: "lab-label" }, LAB.icon("follow"), IDEA.short)),
        note, head);
      const screen = h("div", { class: "fx14" }, h("style", null, CSS), hero);
      root.append(screen);
      if (reduced) return { destroy() {} };

      const wordEls = SplitText.create(words, { type: "words", wordsClass: "fx14-w", aria: "none" }).words;
      // the sticker rides with "when"; the underline with "changes."
      const whenIdx = wordEls.findIndex((w) => /when/.test(w.textContent));

      /* ---------- the intro: accent ground + mark painted through the scribble (mask) ---------- */
      const path = h("svg:path", { fill: "none", stroke: "#fff", "stroke-linecap": "round", "stroke-linejoin": "round" });
      const mask = h("svg:mask", { id: uid, maskUnits: "userSpaceOnUse", x: "0", y: "0" }, path);
      const tint = h("svg:rect", { class: "fx14-tint", x: "0", y: "0" });
      const fill = h("svg:rect", { class: "fx14-fill", x: "0", y: "0" });
      const mark = h("svg:text", { class: "fx14-mark lab-display", "text-anchor": "middle", "dominant-baseline": "central" }, "SafePlate");
      const svg = h("svg:svg", { class: "fx14-intro", "aria-hidden": "true", focusable: "false" },
        h("svg:defs", null, mask), tint, h("svg:g", { mask: "url(#" + uid + ")" }, fill, mark));
      screen.append(svg);

      let W = 0, H = 0, sw0 = 1, sw1 = 1, tl = null;
      function layout() {
        const w = screen.clientWidth, hh = screen.clientHeight;
        if (!w || !hh || (w === W && hh === H)) return false;
        W = w; H = hh;
        svg.setAttribute("viewBox", "0 0 " + W + " " + H);
        for (const el of [mask, tint, fill]) { el.setAttribute("width", W); el.setAttribute("height", H); }
        const diag = Math.sqrt((W * W + H * H) / 2);   // what SVG stroke-width % resolves against
        sw0 = 0.31 * diag; sw1 = 0.08 * diag;
        path.setAttribute("d", scribble(W, H, sw0, LAB.mock.rng(W < 600 ? 14 : 41)));
        mark.setAttribute("x", W / 2); mark.setAttribute("y", H / 2);
        mark.style.fontSize = Math.round(Math.max(22, Math.min(40, W * 0.032))) + "px";
        return true;
      }

      function build() {
        if (tl) tl.kill();
        tl = ctx.add(() => gsap.timeline({ paused: true })
          .set(svg, { autoAlpha: 1 }, 0)
          .set(tint, { opacity: 1 }, 0)
          .set(path, { drawSVG: "0% 100%", attr: { "stroke-width": sw0 } }, 0)
          // the scribble: erase from its start, thin, and let the ground go
          .set(tint, { opacity: 0.2 }, HOLD)
          .to(tint, { opacity: 0, duration: 2, ease: "none" }, HOLD)
          .fromTo(path, { drawSVG: "0% 100%" }, { drawSVG: "100% 100%", duration: 2, ease: "power2.inOut" }, HOLD)
          .fromTo(path, { attr: { "stroke-width": sw0 } }, { attr: { "stroke-width": sw1 }, duration: 2, ease: THIN }, HOLD)
          .set(svg, { autoAlpha: 0 }, HOLD + 2)
          // the words pop
          .fromTo(wordEls, { scale: 0 }, { scale: 1, duration: 1.3, ease: "expo.out", stagger: 0.05 }, HOLD + WORDS_AT)
          .fromTo(wordEls, { xPercent: 100 }, { xPercent: 0, duration: 1.3, ease: ELASTIC, stagger: 0.05 }, HOLD + WORDS_AT)
          .fromTo(sticker, { scale: 0, xPercent: 100, rotation: 360 }, { scale: 1, xPercent: 0, rotation: 0, duration: 1.5, ease: ELASTIC }, HOLD + WORDS_AT + 0.05 * (whenIdx + 1))
          .fromTo(sticker, { scale: 0 }, { scale: 1, duration: 1.3, ease: "expo.out" }, "<")
          .set(ul, { autoAlpha: 0 }, 0)
          .set(ul, { autoAlpha: 1 }, HOLD + WORDS_AT + 0.55)
          .fromTo(ul, { drawSVG: "0%" }, { drawSVG: "100%", duration: 1.5, ease: UNDER }, HOLD + WORDS_AT + 0.55)
          .fromTo(note, { scale: 0 }, { scale: 1, duration: 0.8, ease: ELASTIC }, HOLD + WORDS_AT + 0.75));
        tl.progress(0).pause();
        return tl;
      }

      layout();
      build();
      const ro = new ResizeObserver(() => {
        if (!layout()) return;
        const p = tl.progress(), active = tl.isActive(), rep = tl.repeat();
        build();
        tl.repeat(rep).repeatDelay(1.2).progress(p);
        if (active) tl.play();
      });
      ro.observe(screen);

      let io = null;
      if (!preview) {
        io = new IntersectionObserver((en) => {
          if (en.some((e) => e.isIntersecting)) { io.disconnect(); io = null; tl.play(0); }
        }, { threshold: 0.5 });
        io.observe(screen);
      }

      return {
        play() { tl.repeat(-1).repeatDelay(1.2).play(0); },
        replay() { if (io) { io.disconnect(); io = null; } tl.repeat(0).play(0); },
        destroy() { ro.disconnect(); if (io) io.disconnect(); },
      };
    },
  });
})();
