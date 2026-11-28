/* 09 Card stack · after Get Hyped (REF-E06). Three full-width cards explain Pass, Conditional and
   Fail. Inside one sticky screen, each card holds at the top while the next one travels up a full
   screen and covers it; meanwhile it tips back in 3D (rotationX 40, scale 0.7, a small random
   rotationZ within ±3.2°, power1.in) and fades over the last 25 % of its hold (power1.inOut). One
   screen of scroll per card, as the reference's end '+=900' desktop / one viewport on phones.
   Reduced motion: the same cards as a plain vertical list. */
(function () {
  "use strict";
  const h = LAB.h;

  const CARDS = [
    { kind: "pass", word: "Pass", date: "2026-11-12", media: "gloved-hands-prep", line: "The kitchen met the food code on the day of the inspection." },
    { kind: "conditional", word: "Conditional", date: "2026-10-03", media: "ladles-steel-rack", line: "Problems were found that must be fixed by a set date, then checked again." },
    { kind: "fail", word: "Fail", date: "2026-09-18", media: "texture-cube-tile", line: "Serious problems were found. The City re-inspects, and the result can change." },
  ];
  const TIP = { rotationX: 40, scale: 0.7 };  // REF-E06
  const TILT = 3.2;                           // rotationZ random within ±3.2°
  const PERSPECTIVE = 1200;                   // not captured; the adapt note's 1000–1500 px

  const CSS = `
.fx09{position:relative;height:100%;container-type:inline-size;color:var(--ink)}
.fx09-screen{position:sticky;top:0;height:var(--stage-h);overflow:hidden;background:var(--bg)}
.fx09-card{position:absolute;inset:clamp(10px,1cqw,16px) var(--gutter);display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-rows:auto 1fr auto;gap:0 clamp(16px,3cqw,48px);padding:clamp(22px,2.9cqw,44px);border-radius:calc(var(--radius) * 1.4);background:var(--surface-2);border:1px solid var(--line);transform-origin:50% 50%;will-change:transform;overflow:hidden}
.fx09-shade{position:absolute;inset:0;background:var(--bg);opacity:0;pointer-events:none;will-change:opacity}
.fx09-tag{grid-column:1;grid-row:1;justify-self:start;align-self:start;margin:0;padding:6px 12px;border:1px solid var(--line-strong);border-radius:999px;color:var(--ink)}
.fx09-num{grid-column:2;grid-row:1;align-self:start;justify-self:end;margin:-.06em 0 0;font-size:clamp(56px,7.4cqw,132px);color:var(--line-strong);font-variant-numeric:tabular-nums}
.fx09-word{grid-column:1/3;grid-row:2;align-self:start;margin:clamp(4px,.6cqw,10px) 0 0;font-size:clamp(52px,15cqw,270px);color:var(--lime);white-space:nowrap}
.fx09-foot{grid-column:1;grid-row:3;align-self:end;display:grid;gap:16px;justify-items:start;max-width:34ch}
.fx09-line{margin:0;font-size:clamp(17px,1.65cqw,24px);line-height:1.38}
.fx09-photo{grid-column:2;grid-row:3;align-self:end;justify-self:end;margin:0;width:clamp(150px,22cqw,330px);aspect-ratio:4/5;border-radius:var(--radius);overflow:hidden;border:clamp(4px,.45cqw,7px) solid var(--lime);rotate:3deg;background:var(--surface)}
.fx09-card:nth-child(2) .fx09-photo{rotate:-2.5deg}
.fx09-photo img{width:100%;height:100%;object-fit:cover}
.fx09.is-flow .fx09-screen{position:relative;height:auto;overflow:visible}
.fx09.is-flow .fx09-card{position:relative;inset:auto;height:calc(var(--stage-h) - 2 * clamp(10px,1cqw,16px));margin:clamp(10px,1cqw,16px) var(--gutter)}
@container (max-width: 699px){
  .fx09-card{grid-template-columns:minmax(0,1fr) auto;grid-template-rows:auto auto minmax(0,1fr) auto;padding:20px 20px 22px}
  .fx09-num{grid-row:1;font-size:15cqw;margin-top:-.1em}
  .fx09-word{grid-column:1/3;font-size:14cqw;margin-top:10px}
  .fx09-photo{grid-column:1/3;grid-row:3;justify-self:start;align-self:center;width:auto;height:100%;max-height:calc(var(--stage-h) * .34);min-height:80px;margin:14px 0 14px 6px}
  .fx09-foot{grid-column:1/3;grid-row:4;gap:12px}
  .fx09-line{font-size:16px}
  .fx09-foot .lab-status{transform-origin:0 50%;scale:.82}
}`;

  function card(c, i) {
    return h("article", { class: "fx09-card" },
      h("p", { class: "fx09-tag lab-label" }, "What it means"),
      h("p", { class: "fx09-num lab-display", "aria-hidden": "true" }, String(i + 1).padStart(2, "0")),
      h("h3", { class: "fx09-word lab-display" }, c.word),
      h("div", { class: "fx09-foot" }, LAB.status(c.kind, c.date, { size: "lg" }), h("p", { class: "fx09-line" }, c.line)),
      h("figure", { class: "fx09-photo" }, LAB.media.img(c.media, { alt: "", sizes: "(max-width: 699px) 40vw, 22vw", eager: true })),
      h("div", { class: "fx09-shade", "aria-hidden": "true" }));
  }

  LAB.register({
    id: "09",
    slug: "card-stack",
    name: "Card stack",
    category: "scroll",
    idea: 4,
    inspiredBy: {
      site: "Get Hyped", designer: "Dylan Brouwer + Kevin Masselink", award: "Awwwards SOTD + Developer Award", year: 2025, url: "https://www.gethyped.nl/",
      effect: "full-width cards pin at the top and tip back in 3D while the next card scrolls over",
      measured: "per card rotationX 40, scale 0.7, rotationZ random ±3.2°, power1.in, end '+=900' (desktop) / one viewport (phones), scrub; autoAlpha → 0 over the last 25 % (power1.inOut)",
    },
    scroll: true,
    frame: "page",
    height: 3,
    reducedHeight: 3,
    previewDuration: 3.6,
    mount(root, ctx) {
      const cards = CARDS.map(card);
      const screen = h("div", { class: "fx09-screen" }, cards);
      const wrap = h("div", { class: "fx09" + (ctx.reducedMotion ? " is-flow" : "") }, h("style", null, CSS), screen);
      root.append(wrap);
      if (ctx.reducedMotion) return { progress() {}, destroy() {} };

      // CSS stacking: later cards paint over earlier ones; each card has its own perspective, so a
      // tipped card never cuts through the one covering it
      const rand = LAB.mock.rng(906);
      const tilt = () => (rand() < 0.5 ? -1 : 1) * (0.4 + rand() * (TILT - 0.4));
      gsap.set(cards, { transformPerspective: PERSPECTIVE });
      gsap.set(cards.slice(1), { yPercent: 104 });

      const tl = gsap.timeline({ paused: true });
      for (let k = 1; k < cards.length; k++) {
        const t = k - 1, prev = cards[k - 1];
        tl.fromTo(cards[k], { yPercent: 104 }, { yPercent: 0, duration: 1, ease: "none" }, t)
          .to(prev, { ...TIP, rotationZ: tilt(), duration: 1, ease: "power1.in" }, t)
          .to(prev.querySelector(".fx09-shade"), { opacity: 0.45, duration: 1, ease: "power1.in" }, t)
          .to(prev, { autoAlpha: 0, duration: 0.25, ease: "power1.inOut" }, t + 0.75);
      }
      ctx.scrub(tl);

      return { progress: (p) => tl.progress(p), destroy() {} };
    },
  });
})();
