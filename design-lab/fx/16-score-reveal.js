/* 16 Score reveal · after Clay's MoneyLion Credit Score shot (REF-SF4, Dribbble 2017). The risk score's
   counter, the bar fill and the pointer under its end all ride ONE tween (540 ms up, 660 ms down,
   the fitted ease-in-out cubic-bezier(0.60, 0.20, 0.35, 0.85)); whenever the counted value crosses a
   band boundary the wavy badge crossfades its label (150 ms, blurred in between) and eases its scallop
   depth to the new band. The badge outline drifts slowly at idle. The reference's factor list becomes
   three example kitchens from the canonical roster (picked by rule: a recent low pass, the conditional
   nearest the middle, the riskiest fail, all with neutral names); picking one re-runs the reveal from
   the current value. Tokens only: a flat accent fill (never red → green, never "brighter = worse"), and
   the City's result appears only as a LAB.status sticker.
   Reduced motion: final values, instant swaps, no drift. Written from scratch. */
(function () {
  "use strict";
  const h = LAB.h;

  const EASE = CustomEase.get("fx16-score") || CustomEase.create("fx16-score", "M0,0 C0.6,0.2 0.35,0.85 1,1");
  const RISE = 0.54, FALL = 0.66;  // s: +28 / +90 pts took 540 ms, −58 pts 660 ms in the GIF
  const SWAP = 0.15;               // s: label crossfade (120–180 ms, soft/blurred between)
  const BLUR = 6;                  // px of blur at the swap
  const LOBES = 10;                // scallops on the badge outline
  const SPIN = 0.1;                // rad/s idle drift (≈ 6°/s; the GIF drifts 10–15°/s, slowed for a calm page)
  const BANDS = [
    { from: 0, to: 19, word: "Very low", amp: 0.014 },
    { from: 20, to: 39, word: "Low", amp: 0.024 },
    { from: 40, to: 59, word: "Moderate", amp: 0.034 },
    { from: 60, to: 79, word: "Elevated", amp: 0.044 },
    { from: 80, to: 100, word: "High", amp: 0.054 },
  ];
  const bandOf = (n) => BANDS.findIndex((b) => n <= b.to);
  /* Example kitchens come from the canonical roster (same facts as every other effect), picked by
     rule, never by hand. Singled-out places carry neutral names only (no cuisine stands for a result). */
  const NEUTRAL = /\s(Diner|Grill|Market|Café|Tea Room)$/;
  function pickKitchens() {
    const all = LAB.mock.places(360).filter((p) => NEUTRAL.test(p.name));
    const recent = (a, b) => (a.inspected < b.inspected ? 1 : a.inspected > b.inspected ? -1 : 0);
    const of = (kind) => all.filter((p) => p.result === kind);
    const pass = of("pass").filter((p) => p.risk >= 20).sort(recent)[0] || of("pass").sort(recent)[0];
    const cond = of("conditional").sort((a, b) => Math.abs(a.risk - 50) - Math.abs(b.risk - 50))[0];
    const fail = of("fail").sort((a, b) => b.risk - a.risk)[0];
    return [pass, cond, fail].filter(Boolean).map((p) => ({ name: p.name, hood: p.neighborhood, score: p.risk, result: p.result, date: p.inspected, violations: p.violations, critical: p.critical }));
  }

  const CSS = `
.fx16{position:relative;min-height:var(--stage-h);display:grid;grid-template-rows:auto 1fr;gap:clamp(20px,3vw,40px);padding:clamp(18px,2.6vw,40px) var(--gutter) clamp(22px,3vw,44px);background:var(--bg);color:var(--ink);container-type:inline-size}
.fx16-top{display:flex;justify-content:space-between;align-items:baseline;gap:6px 20px;flex-wrap:wrap}
.fx16-top .lab-label:first-child{color:var(--ink)}
.fx16-main{display:grid;grid-template-columns:minmax(0,1.08fr) minmax(0,1.42fr) minmax(0,.8fr);grid-template-areas:"intro num badge" "intro bar badge" "intro facts badge";grid-template-rows:auto auto auto;align-content:center;column-gap:clamp(28px,4.6cqw,80px);row-gap:clamp(18px,2.2cqw,30px)}
.fx16-intro{grid-area:intro;align-self:center;display:grid;gap:clamp(14px,1.5cqw,22px);justify-items:start}
.fx16-head{margin:0;font-size:clamp(2.1rem,4.5cqw,4.6rem);max-width:11ch;text-wrap:balance}
.fx16-line{margin:0;color:var(--muted);font-size:clamp(15px,1.2cqw,18px);line-height:1.45;max-width:30ch}
.fx16-pick{width:100%;margin-top:clamp(4px,1.2cqw,18px);display:grid;gap:8px}
.fx16-list{list-style:none;margin:0;padding:0;display:grid;border-top:1px solid var(--line)}
.fx16-k{width:100%;min-height:54px;display:grid;grid-template-columns:18px minmax(0,1fr) auto;align-items:center;gap:12px;padding:8px 2px;border:0;border-bottom:1px solid var(--line);background:none;color:var(--muted);text-align:left;cursor:pointer;font-size:clamp(15px,1.15cqw,17px);font-weight:600;line-height:1.2}
.fx16-k small{font-family:var(--font-mono);font-weight:400;font-size:12px;letter-spacing:.05em;text-transform:uppercase;color:var(--muted);white-space:nowrap}
.fx16-k i{justify-self:center;width:9px;height:9px;border-radius:50%;border:1.5px solid currentColor;transition:transform .2s var(--ease-out)}
.fx16-k:hover,.fx16-k[aria-pressed="true"]{color:var(--ink)}
.fx16-k[aria-pressed="true"] i{background:var(--accent-text);border-color:var(--accent-text);transform:scale(1.35)}
.fx16-k:focus-visible{outline-offset:-3px;border-radius:6px}
.fx16-numwrap{grid-area:num;align-self:end}
.fx16-num{margin:0;display:flex;align-items:flex-start;gap:.06em;line-height:.8;white-space:nowrap}
.fx16-num b{font-size:clamp(92px,17cqw,290px);margin-left:-.05em;font-variant-numeric:tabular-nums;font-feature-settings:"tnum"}
.fx16-num span{font-family:var(--font-mono);font-size:clamp(15px,1.5cqw,24px);color:var(--muted);margin-top:.5em;letter-spacing:.02em}
.fx16-cap{display:block;margin-top:clamp(10px,1.2cqw,16px)}
.fx16-bar{grid-area:bar;position:relative;padding-bottom:42px}
.fx16-track{position:relative;height:clamp(12px,1.05cqw,16px);border-radius:99px;background:var(--surface-2);overflow:hidden}
.fx16-fill{position:absolute;inset:0;border-radius:99px;overflow:hidden;will-change:transform}
.fx16-fill i{position:absolute;inset:0;background:var(--lime);will-change:transform}
.fx16-track u{position:absolute;top:0;bottom:0;width:3px;margin-left:-1.5px;background:var(--bg);z-index:1}
.fx16-ptr{position:absolute;left:0;right:0;top:calc(clamp(12px,1.05cqw,16px) + 7px);height:12px;will-change:transform;pointer-events:none}
.fx16-ptr svg{position:absolute;left:-7px;top:0;width:14px;height:12px;fill:var(--accent-text)}
.fx16-ticks{position:absolute;left:0;right:0;bottom:0;height:14px}
.fx16-ticks span{position:absolute;top:0;translate:-50% 0;font-size:11px}
.fx16-ticks span:first-child{translate:0 0}
.fx16-ticks span:last-child{translate:-100% 0}
.fx16-facts{grid-area:facts;display:flex;flex-wrap:wrap;align-items:flex-end;gap:14px clamp(24px,3.4cqw,56px);padding-top:clamp(14px,1.6cqw,22px);border-top:1px solid var(--line)}
.fx16-fact{display:grid;gap:8px;justify-items:start}
.fx16-fact b{font-family:var(--font-mono);font-weight:400;font-size:clamp(20px,1.7cqw,26px);line-height:1;color:var(--ink);font-variant-numeric:tabular-nums}
.fx16-badgewrap{grid-area:badge;align-self:center;justify-self:center;display:grid;justify-items:center;gap:14px;width:100%}
.fx16-badge{position:relative;width:min(100%,clamp(200px,21cqw,312px));aspect-ratio:1;display:grid;place-items:center}
.fx16-badge svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.fx16-badge path{fill:var(--surface);stroke:var(--accent-text);stroke-width:1.6;vector-effect:non-scaling-stroke;stroke-linejoin:round}
.fx16-lbl{grid-area:1/1;position:relative;display:grid;justify-items:center;gap:10px;text-align:center;will-change:transform,opacity,filter}
.fx16-lbl b{font-family:var(--font-display);font-weight:var(--display-weight);letter-spacing:var(--display-tracking);font-stretch:var(--display-stretch);font-variation-settings:var(--display-variation);line-height:.95;font-size:clamp(26px,3cqw,44px);white-space:nowrap}
.fx16-dots{display:flex;gap:6px}
.fx16-dots i{width:7px;height:7px;border-radius:50%;border:1.2px solid var(--line-strong)}
.fx16-dots i.on{background:var(--accent-text);border-color:var(--accent-text)}
@container (max-width: 699px){
  .fx16-main{grid-template-columns:minmax(0,1fr) auto;grid-template-areas:"intro intro" "num badge" "bar bar" "facts facts";align-content:center;column-gap:16px;row-gap:18px}
  .fx16-head{font-size:clamp(1.9rem,9.6cqw,2.6rem);max-width:none;text-wrap:balance}
  .fx16-line{font-size:15px}
  .fx16-pick{margin-top:2px}
  .fx16-pick>.lab-label{display:none}
  .fx16-list{grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;border:0}
  .fx16-k{grid-template-columns:1fr;grid-template-rows:auto auto;align-content:start;gap:6px;min-height:64px;padding:10px 10px 11px;border:1px solid var(--line-strong);border-radius:12px;font-size:14px}
  .fx16-k small{display:none}
  .fx16-k i{justify-self:start;width:8px;height:8px}
  .fx16-k[aria-pressed="true"]{border-color:var(--accent-text);background:var(--surface-2)}
  .fx16-numwrap{align-self:center}
  .fx16-num b{font-size:clamp(84px,30cqw,128px)}
  .fx16-badgewrap{gap:8px}
  .fx16-badge{width:clamp(118px,37cqw,152px)}
  .fx16-lbl{gap:7px}
  .fx16-lbl b{font-size:clamp(17px,5.4cqw,22px)}
  .fx16-dots i{width:6px;height:6px}
  .fx16-bar{padding-bottom:36px}
  .fx16-facts{display:grid;grid-template-columns:auto auto;justify-content:start;gap:14px 28px}
  .fx16-fact:first-child{grid-column:1/-1}
  .fx16-cap{display:none}
}
.fx16.is-preview.is-narrow .fx16-line{display:none}
.fx16.is-preview.is-narrow .fx16-head{font-size:30px}
`;

  /* scalloped circle in a −100…100 box */
  function wavy(amp, rot) {
    const N = 180, R = 86;
    let d = "";
    for (let i = 0; i <= N; i++) {
      const t = (i / N) * Math.PI * 2;
      const r = R * (1 + amp * Math.cos(LOBES * t));
      const a = t + rot;
      d += (i ? "L" : "M") + (r * Math.cos(a)).toFixed(2) + " " + (r * Math.sin(a)).toFixed(2);
    }
    return d + "Z";
  }

  LAB.register({
    id: "16",
    slug: "score-reveal",
    name: "Score reveal",
    category: "data",
    idea: 4,
    inspiredBy: {
      site: "MoneyLion Credit Score (Dribbble)", designer: "Clay", year: 2017,
      url: "https://dribbble.com/shots/4002243-MoneyLion-Credit-Score",
      effect: "the counter, the bar fill and the pointer share one tween; a wavy grade badge crossfades its label as the value crosses each band; the badge outline drifts at idle",
      measured: "one tween 540 ms (rises) / 660 ms (falls), ease-in-out fitted to cubic-bezier(0.60, 0.20, 0.35, 0.85) (rmse ≤ 0.009); label crossfade 120–180 ms with blur at each band boundary; outline drift ≈ 10–15°/s (slowed to ≈ 6°/s here)",
    },
    scroll: false,
    frame: "page",
    height: 1,
    mount(root, ctx) {
      const reduced = ctx.reducedMotion;
      const preview = ctx.mode === "preview";
      const idea = LAB.copy.ideas[4];
      const KITCHENS = pickKitchens();

      /* ---------- DOM ---------- */
      const numB = h("b", { class: "lab-display" }, "0");
      const num = h("p", { class: "fx16-num", "aria-hidden": "true" }, numB, h("span", null, "/100"));
      const fillIn = h("i");
      const fill = h("div", { class: "fx16-fill" }, fillIn);
      const track = h("div", { class: "fx16-track" }, fill, BANDS.slice(1).map((b) => h("u", { style: { left: b.from + "%" } })));
      const ptr = h("div", { class: "fx16-ptr" }, h("svg:svg", { viewBox: "0 0 14 12" }, h("svg:path", { d: "M7 0 14 12H0Z" })));
      const bar = h("div", { class: "fx16-bar", "aria-hidden": "true" }, track, ptr,
        h("div", { class: "fx16-ticks lab-label" }, [0, 20, 40, 60, 80, 100].map((v) => h("span", { style: { left: v + "%" } }, String(v)))));
      const facts = h("div", { class: "fx16-facts" });
      const path = h("svg:path");
      const lbl = () => h("div", { class: "fx16-lbl" }, h("b"), h("span", { class: "lab-label" }), h("span", { class: "fx16-dots" }, BANDS.map(() => h("i"))));
      const lbls = [lbl(), lbl()];
      const badge = h("div", { class: "fx16-badge" }, h("svg:svg", { viewBox: "-100 -100 200 200" }, path), lbls);
      const live = h("p", { class: "sr-only", "aria-live": "polite" });
      const reading = h("p", { class: "sr-only" });
      const buttons = KITCHENS.map((k, i) => h("button", { type: "button", class: "fx16-k", "aria-pressed": "false", onclick: () => pick(i) },
        h("i", { "aria-hidden": "true" }), h("span", null, k.name), h("small", null, k.hood)));
      const wrap = h("div", { class: "fx16" + (preview ? " is-preview" : "") },
        h("style", null, CSS),
        h("div", { class: "fx16-top" },
          h("p", { class: "lab-label" }, "Risk score · 0–100"),
          h("p", { class: "lab-label" }, "Example kitchens · as of " + LAB.copy.asOf)),
        h("div", { class: "fx16-main" },
          h("div", { class: "fx16-intro" },
            h("h3", { class: "fx16-head lab-display" }, idea.headline),
            h("p", { class: "fx16-line" }, idea.line),
            h("div", { class: "fx16-pick" },
              h("p", { class: "lab-label" }, "Try a kitchen"),
              h("ul", { class: "fx16-list", role: "list", "aria-label": "Example kitchens" }, buttons.map((b) => h("li", null, b))))),
          h("div", { class: "fx16-numwrap" }, num, h("span", { class: "fx16-cap lab-label" }, "SafePlate's estimate · lower is better")),
          bar,
          facts,
          h("div", { class: "fx16-badgewrap", "aria-hidden": "true" }, badge, h("span", { class: "lab-label" }, "Risk band"))),
        reading, live);
      root.append(wrap);

      const ro = new ResizeObserver(() => wrap.classList.toggle("is-narrow", wrap.clientWidth < 700));
      ro.observe(wrap);

      /* ---------- state + drawing ---------- */
      const state = { v: 0 };
      const shape = { amp: BANDS[0].amp, t: 0 };
      let lastN = -1, shown = -1, front = 0, sel = 0, tw = null;

      function drawBadge() {
        const amp = shape.amp * (1 + 0.14 * Math.sin(shape.t * 0.7));
        path.setAttribute("d", wavy(amp, shape.t * SPIN));
      }
      function fillLabel(el, b) {
        const band = BANDS[b];
        el.children[0].textContent = band.word;
        el.children[1].textContent = band.from + "–" + band.to;
        Array.from(el.children[2].children).forEach((d, i) => d.classList.toggle("on", i <= b));
      }
      function setBand(b, animate) {
        shown = b;
        const prev = lbls[front], next = lbls[1 - front];
        front = 1 - front;
        fillLabel(next, b);
        if (!animate) {
          gsap.set(prev, { autoAlpha: 0 });
          gsap.set(next, { autoAlpha: 1, filter: "blur(0px)", scale: 1 });
          shape.amp = BANDS[b].amp;
          drawBadge();
          return;
        }
        ctx.add(() => {
          gsap.to(prev, { autoAlpha: 0, filter: "blur(" + BLUR + "px)", scale: 0.95, duration: SWAP, ease: "power1.in", overwrite: true });
          gsap.fromTo(next, { autoAlpha: 0, filter: "blur(" + BLUR + "px)", scale: 1.05 },
            { autoAlpha: 1, filter: "blur(0px)", scale: 1, duration: SWAP, delay: SWAP * 0.3, ease: "power1.out", overwrite: true });
          gsap.to(shape, { amp: BANDS[b].amp, duration: 0.45, ease: "power2.out", overwrite: "auto", onUpdate: drawBadge });
        });
      }
      function render() {
        const v = state.v;
        const n = Math.round(v);
        if (n !== lastN) { numB.textContent = String(n); lastN = n; }
        fill.style.transform = "translate3d(" + (v - 100).toFixed(3) + "%,0,0)";
        fillIn.style.transform = "translate3d(" + (100 - v).toFixed(3) + "%,0,0)";
        ptr.style.transform = "translate3d(" + v.toFixed(3) + "%,0,0)";
        const b = bandOf(n);
        if (b !== shown) setBand(b, !reduced && shown !== -1);
      }
      function fillFacts(k) {
        facts.replaceChildren(
          h("div", { class: "fx16-fact" }, h("span", { class: "lab-label" }, "Latest City result"), LAB.status(k.result, k.date)),
          h("div", { class: "fx16-fact" }, h("span", { class: "lab-label" }, "Violations · latest"), h("b", null, String(k.violations))),
          h("div", { class: "fx16-fact" }, h("span", { class: "lab-label" }, "Critical"), h("b", null, String(k.critical))));
      }
      const sentence = (k) => k.name + ", " + k.hood + ": risk score " + k.score + " out of 100, " + BANDS[bandOf(k.score)].word.toLowerCase() + ". Latest City result " + k.result + ", " + LAB.formatDate(k.date) + ".";
      function announce(i) { live.textContent = sentence(KITCHENS[i]); }

      /* one tween drives counter + bar + pointer; the badge listens to the counted value */
      function go(i, from) {
        sel = i;
        buttons.forEach((b, j) => b.setAttribute("aria-pressed", String(j === i)));
        const k = KITCHENS[i];
        reading.textContent = sentence(k);   // the resting reading, for browse mode (not live)
        if (from != null) { state.v = from; render(); }
        if (reduced) {
          fillFacts(k);
          state.v = k.score;
          render();
          announce(i);
          return;
        }
        ctx.add(() => {
          if (tw) tw.kill();
          gsap.to(facts, { autoAlpha: 0, y: 6, duration: 0.12, ease: "power1.in", overwrite: true, onComplete: () => {
            fillFacts(k);
            gsap.to(facts, { autoAlpha: 1, y: 0, duration: 0.3, ease: "power2.out" });
          } });
          tw = gsap.to(state, { v: k.score, duration: k.score >= state.v ? RISE : FALL, ease: EASE, onUpdate: render, onComplete: () => { if (!preview) announce(i); } });
        });
      }
      function pick(i) { go(i, i === sel && !(tw && tw.isActive()) ? 0 : null); }

      // resting state before the reveal: zero, first band, the first kitchen's facts
      fillFacts(KITCHENS[0]);
      reading.textContent = sentence(KITCHENS[0]);
      buttons[0].setAttribute("aria-pressed", "true");
      buttons.slice(1).forEach((b) => b.setAttribute("aria-pressed", "false"));
      render();
      drawBadge();

      if (reduced) {
        go(0);
        return { destroy() { ro.disconnect(); } };
      }

      // idle drift of the outline (a gsap tween, so the lab's pause stops it); off-screen it rests
      const drift = gsap.to(shape, { t: 600, duration: 600, ease: "none", repeat: -1, onUpdate: drawBadge });
      let started = false;
      const io = new IntersectionObserver((en) => {
        const vis = en.some((e) => e.isIntersecting);
        if (vis) drift.resume(); else drift.pause();
        if (vis && !started && !preview && en.some((e) => e.intersectionRatio >= 0.35)) {
          started = true;
          ctx.add(() => gsap.delayedCall(0.3, () => go(sel, 0)));
        }
      }, { threshold: [0, 0.35] });
      io.observe(wrap);

      let loop = null;
      return {
        play() {
          // preview: walk the three kitchens like the GIF's loop (hold ≈ 1.1 s between moves)
          let i = 0;
          const step = () => { go(i % KITCHENS.length, i === 0 ? 0 : null); i++; loop = gsap.delayedCall(i === 1 ? 1.5 : 1.7, step); };
          ctx.add(() => { loop = gsap.delayedCall(0.25, step); });
        },
        replay() { started = true; go(sel, 0); },
        destroy() { io.disconnect(); ro.disconnect(); if (loop) loop.kill(); if (tw) tw.kill(); },
      };
    },
  });
})();
