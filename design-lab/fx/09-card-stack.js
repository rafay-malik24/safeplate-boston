/* 09 Card stack · after Get Hyped (REF-E06). A lead card on the accent ground (--lime-ground: deep olive
   with lime type in D1 dark, never a wall of bright lime) carries the section line, then one card
   each for Pass, Conditional and Fail on alternating surfaces (lime belongs to no single result).
   Inside one sticky screen, each card holds at the top while the next one travels up a full screen and
   covers it; meanwhile it tips back in 3D (rotationX 40, scale 0.7, a small random rotationZ within
   ±3.2°, power1.in) and fades over the last 25 % of its hold (power1.inOut). One screen of scroll per
   card, as the reference's end '+=900' desktop / one viewport on phones. Reduced motion: the same
   cards as a plain vertical list. */
(function () {
  "use strict";
  const h = LAB.h;

  const LEAD = { tag: "Risk score · 0–100", title: ["What a result", "means"], line: "Each inspection ends in one of three results, always dated. The score is built from them." };
  const CARDS = [
    { kind: "pass", word: "Pass", date: "2026-11-12", media: "gloved-hands-prep", ground: "--surface-2", line: "The kitchen met the food code on the day of the inspection." },
    { kind: "conditional", word: "Conditional", date: "2026-10-03", media: "ladles-steel-rack", ground: "--surface", line: "Problems were found that must be fixed by a set date, then checked again." },
    { kind: "fail", word: "Fail", date: "2026-09-18", media: "texture-cube-tile", ground: "--surface-2", line: "Serious problems were found. The City re-inspects, and the result can change." },
  ];
  const TIP = { rotationX: 40, scale: 0.7 };  // REF-E06
  const TILT = 3.2;                           // rotationZ random within ±3.2°
  const PERSPECTIVE = 1200;                   // not captured; the adapt note's 1000–1500 px
  const SHADE = 0.7;                          // the tipping card dims so the stack reads in depth

  const CSS = `
.fx09{position:relative;height:100%;container-type:inline-size;color:var(--ink)}
.fx09-screen{position:sticky;top:0;height:var(--stage-h);overflow:hidden;background:var(--bg)}
.fx09-card{position:absolute;inset:clamp(10px,1cqw,16px) var(--gutter);display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-rows:auto 1fr auto;gap:0 clamp(16px,3cqw,48px);padding:clamp(22px,2.9cqw,44px);border-radius:calc(var(--radius) * 1.4);background:var(--ground);border:1px solid var(--line);transform-origin:50% 50%;will-change:transform;overflow:hidden}
.fx09-shade{position:absolute;inset:0;background:var(--bg);opacity:0;pointer-events:none;will-change:opacity}
.fx09-tag{grid-column:1;grid-row:1;justify-self:start;align-self:start;margin:0;padding:6px 12px;border:1px solid var(--line-strong);border-radius:999px;color:var(--ink)}
.fx09-num{grid-column:2;grid-row:1;align-self:start;justify-self:end;margin:-.06em 0 0;font-size:clamp(56px,7.4cqw,132px);color:var(--lime);font-variant-numeric:tabular-nums}
.fx09-word{grid-column:1/3;grid-row:2;align-self:start;margin:clamp(4px,.6cqw,10px) 0 0;font-size:clamp(52px,15cqw,270px);color:var(--muted);white-space:nowrap}
.fx09-foot{grid-column:1;grid-row:3;align-self:end;display:grid;grid-template-columns:minmax(0,1fr);gap:16px;justify-items:start;max-width:34ch;min-width:0}
.fx09-line{margin:0;font-size:clamp(17px,1.65cqw,24px);line-height:1.38}
.fx09-st--md{display:none}
.fx09-photo{grid-column:2;grid-row:3;align-self:end;justify-self:end;margin:0;width:clamp(150px,22cqw,330px);aspect-ratio:4/5;border-radius:var(--radius);overflow:hidden;border:clamp(4px,.45cqw,7px) solid var(--lime);rotate:3deg;background:var(--surface)}
.fx09-card:nth-child(3) .fx09-photo{rotate:-2.5deg}
.fx09-photo img{width:100%;height:100%;object-fit:cover}
.fx09-card--lead{background:var(--lime-ground);border-color:var(--on-lime-ground);color:var(--on-lime-ground)}
.fx09-card--lead .fx09-tag{border-color:var(--on-lime-ground);color:var(--on-lime-ground)}
.fx09-card--lead .fx09-count{grid-column:2;grid-row:1;justify-self:end;margin:0;color:var(--on-lime-ground)}
.fx09-title{grid-column:1/3;grid-row:2;align-self:center;margin:0;font-size:clamp(52px,10.6cqw,190px);color:var(--on-lime-ground)}
.fx09-title span{display:block}
.fx09-card--lead .fx09-foot{grid-column:1/3;max-width:none;display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:18px 40px}
.fx09-card--lead .fx09-line{max-width:34ch}
.fx09-stickers{display:flex;flex-wrap:wrap;gap:10px 12px}
.fx09.is-flow .fx09-screen{position:relative;height:auto;overflow:visible}
.fx09.is-flow .fx09-card{position:relative;inset:auto;height:calc(var(--stage-h) - 2 * clamp(10px,1cqw,16px));margin:clamp(10px,1cqw,16px) var(--gutter)}
@container (max-width: 699px){
  .fx09-card{grid-template-columns:minmax(0,1fr) auto;grid-template-rows:auto auto minmax(0,1fr) auto;padding:20px 20px 22px}
  .fx09-num{grid-row:1;font-size:15cqw;margin-top:-.1em}
  .fx09-word{grid-column:1/3;font-size:14cqw;margin-top:10px}
  .fx09-photo{grid-column:1/3;grid-row:3;justify-self:end;align-self:center;width:78%;height:auto;aspect-ratio:5/4;max-height:100%;min-height:0;margin:12px 4px 12px 0}
  .fx09-foot{grid-column:1/3;grid-row:4;gap:12px;max-width:none}
  .fx09-st--lg{display:none}
  .fx09-st--md{display:inline-flex}
  .fx09-line{font-size:16px}
  .fx09-title{grid-row:2/4;font-size:13.5cqw;align-self:center}
  .fx09-card--lead .fx09-foot{display:grid;justify-content:start}
}`;

  /* lg sticker on desktop, the regular one on phones; the hidden one is display:none */
  const sticker = (kind, date) => [LAB.status(kind, date, { size: "lg", class: "fx09-st--lg" }), LAB.status(kind, date, { class: "fx09-st--md" })];

  function leadCard() {
    return h("article", { class: "fx09-card fx09-card--lead" },
      h("p", { class: "fx09-tag lab-label" }, LEAD.tag),
      h("p", { class: "fx09-count lab-label" }, CARDS.length + " results"),
      h("h3", { class: "fx09-title lab-display" }, h("span", null, LEAD.title[0]), " ", h("span", null, LEAD.title[1])),
      h("div", { class: "fx09-foot" },
        h("p", { class: "fx09-line" }, LEAD.line),
        h("div", { class: "fx09-stickers" }, CARDS.map((c) => sticker(c.kind, c.date)))),
      h("div", { class: "fx09-shade", "aria-hidden": "true" }));
  }
  function card(c, i) {
    return h("article", { class: "fx09-card", style: { "--ground": "var(" + c.ground + ")" } },
      h("p", { class: "fx09-tag lab-label" }, "Result"),
      h("p", { class: "fx09-num lab-display", "aria-hidden": "true" }, String(i + 1).padStart(2, "0")),
      h("h4", { class: "fx09-word lab-display" }, c.word),
      h("div", { class: "fx09-foot" }, sticker(c.kind, c.date), h("p", { class: "fx09-line" }, c.line)),
      h("figure", { class: "fx09-photo" }, LAB.media.img(c.media, { alt: "", sizes: "(max-width: 699px) 70vw, 22vw", eager: true })),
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
    height: 4,
    reducedHeight: 4,
    previewDuration: 4.4,
    mount(root, ctx) {
      const cards = [leadCard(), ...CARDS.map(card)];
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
          .to(prev.querySelector(".fx09-shade"), { opacity: SHADE, duration: 1, ease: "power1.in" }, t)
          .to(prev, { autoAlpha: 0, duration: 0.25, ease: "power1.inOut" }, t + 0.75);
      }
      ctx.scrub(tl);

      return { progress: (p) => tl.progress(p), destroy() {} };
    },
  });
})();
