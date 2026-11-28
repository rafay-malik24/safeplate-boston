/* 07 Letter drop · after Truus (REF-E02 + REF-E05b). A sticky screen holds one horizontal track: a
   giant headline (SplitText chars) plus status stickers and a drawn arrow. Every letter waits raised
   and rotated and falls into place with elastic.out(1.2, 1) while its left edge crosses the stage
   from 90 % to 10 % of its width, the same mapping as the reference's containerAnimation
   'left 90%' → 'left 10%'. It is computed from the track position inside one paused timeline, so
   ctx.scrub (scrub 0.5), the index preview and reduced motion all drive the same progress. */
(function () {
  "use strict";
  const h = LAB.h;

  const ELASTIC = "elastic.out(1.2, 1)"; // REF-E02 letters + stickers
  const RANGE = [0.9, 0.1];             // 'left 90%' → 'left 10%'
  const ARROW_RANGE = [0.9, 0.3];       // arrows: 'left 90%' → 'left 30%'
  const MOVE_END = 0.86;                // the track stops here; letters still in the air land in the rest
  const START_AT = [0.5, 0.26];         // first item's left edge at progress 0 (share of stage width; desktop, phone)
  const HEADLINE = "One number, read plainly.";
  const SCORE = 23;
  const STICKERS = [ // dated results the score is built from
    { kind: "pass", date: "2026-11-12", rest: -7 },
    { kind: "conditional", date: "2026-06-03", rest: 4 },
    { kind: "pass", date: "2025-12-09", rest: -3 },
  ];

  const CSS = `
.fx07{position:relative;height:100%;container-type:inline-size;color:var(--ink)}
.fx07-screen{position:sticky;top:0;height:var(--stage-h);overflow:hidden;background:var(--bg)}
.fx07-top{position:absolute;z-index:2;top:clamp(18px,2.8cqw,40px);left:var(--gutter);right:var(--gutter);display:flex;justify-content:space-between;align-items:baseline;gap:8px 20px;flex-wrap:wrap}
.fx07-top .lab-label:first-child{color:var(--ink)}
.fx07-track{position:absolute;left:0;top:47%;translate:0 -50%;display:flex;align-items:center;white-space:nowrap;font-size:clamp(56px,9.6cqw,176px);will-change:transform}
.fx07-head{margin:0;font-size:1em;position:relative;white-space:nowrap;color:var(--ink);font-kerning:none;font-weight:max(600,var(--display-weight))}
.fx07-w,.fx07-ch{position:relative;display:inline-block}
.fx07-ch{transform-origin:50% 62%;will-change:transform}
.fx07-cluster{position:relative;flex:none;width:2.15em;height:1.2em;margin-right:.62em}
.fx07-stk{position:absolute;will-change:transform}
.fx07-stk:nth-child(1){top:-.04em;left:0}
.fx07-stk:nth-child(2){top:.37em;left:.34em}
.fx07-stk:nth-child(3){top:.78em;left:.1em}
.fx07-stk>.lab-status{transform-origin:0 50%;scale:.84}
.fx07-arrow{position:absolute;left:1.62em;top:-.62em;width:1.18em;height:.86em;color:var(--lime)}
.fx07-arrow svg{width:100%;height:100%;overflow:visible}
.fx07-arrow path{fill:none;stroke:currentColor;stroke-width:2.1;stroke-linecap:round;stroke-linejoin:round}
.fx07-disc{position:absolute;top:50%;width:1.12em;height:1.12em;margin-top:-.5em;border-radius:50%;background:var(--lime);color:var(--on-lime);display:grid;place-content:center;justify-items:center;line-height:1;will-change:transform}
.fx07-disc b{font-family:var(--font-display);font-weight:var(--display-weight);letter-spacing:var(--display-tracking);font-stretch:var(--display-stretch);font-variation-settings:var(--display-variation);font-size:.5em;line-height:.9}
.fx07-disc small{font-family:var(--font-mono);font-size:max(11px,.085em);letter-spacing:.08em;text-transform:uppercase;margin-top:.55em}
.fx07-foot{position:absolute;z-index:2;left:var(--gutter);right:var(--gutter);bottom:clamp(22px,3.2cqw,48px);display:flex;justify-content:space-between;align-items:flex-end;gap:14px 32px;flex-wrap:wrap}
.fx07-line{margin:0;max-width:30ch;font-size:clamp(16px,1.45cqw,21px);line-height:1.4;color:var(--ink)}
.fx07-scale{display:grid;gap:8px;width:min(300px,100%)}
.fx07-scale__bar{position:relative;height:1px;background:var(--line-strong)}
.fx07-scale__bar i{position:absolute;top:-6px;width:2px;height:13px;margin-left:-1px;background:var(--lime)}
.fx07-scale__bar u{position:absolute;top:-3px;width:1px;height:7px;background:var(--line-strong)}
.fx07-scale__nums{position:relative;display:flex;justify-content:space-between}
.fx07-scale__nums b{position:absolute;top:0;translate:-50% 0;font-weight:400;color:var(--ink)}
.fx07-static{height:100%;display:grid;grid-template-rows:auto 1fr auto;gap:24px;padding:clamp(18px,2.8cqw,40px) var(--gutter) clamp(22px,3.2cqw,48px);background:var(--bg)}
.fx07-static .fx07-top,.fx07-static .fx07-foot{position:static}
.fx07-static__mid{display:grid;align-content:center;gap:clamp(20px,2.6cqw,40px)}
.fx07-static .fx07-head{font-size:clamp(44px,8.4cqw,150px);white-space:normal;max-width:13ch}
.fx07-static .fx07-disc{position:relative;top:auto;display:inline-grid;vertical-align:-.12em;margin:0 .08em;width:1em;height:1em;font-size:1em;rotate:-8deg}
.fx07-static__stk{display:flex;flex-wrap:wrap;gap:14px 18px}
.fx07-static__stk>.lab-status:nth-child(1){rotate:-4deg}
.fx07-static__stk>.lab-status:nth-child(2){rotate:3deg}
.fx07-static__stk>.lab-status:nth-child(3){rotate:-2deg}
@container (max-width: 699px){
  .fx07-track{font-size:18cqw;top:46%}
  .fx07-stk>.lab-status{scale:.62}
  .fx07-cluster{width:2.75em;height:1.2em;margin-right:.45em}
  .fx07-stk:nth-child(1){top:-.32em}
  .fx07-stk:nth-child(2){top:.3em;left:.3em}
  .fx07-stk:nth-child(3){top:.92em}
  .fx07-arrow{left:2.05em;top:-.86em}
  .fx07-scale{display:none}
  .fx07-static .fx07-head{font-size:15cqw}
  .fx07-line{font-size:16px}
}`;

  function leftIn(el, ancestor) {
    let x = 0;
    for (let n = el; n && n !== ancestor; n = n.offsetParent) x += n.offsetLeft;
    return x;
  }
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

  function topRow() {
    return h("div", { class: "fx07-top" },
      h("p", { class: "lab-label" }, "Risk score · 0–100"),
      h("p", { class: "lab-label" }, "Example score · as of " + LAB.copy.asOf));
  }
  function footRow() {
    const bar = h("div", { class: "fx07-scale__bar" });
    [0, 25, 50, 75, 100].forEach((v) => bar.append(h("u", { style: { left: v + "%" } })));
    bar.append(h("i", { style: { left: SCORE + "%" } }));
    return h("div", { class: "fx07-foot" },
      h("p", { class: "fx07-line" }, LAB.copy.ideas[4].line),
      h("div", { class: "fx07-scale", "aria-hidden": "true" }, bar,
        h("div", { class: "fx07-scale__nums lab-label" }, h("span", null, "0"), h("b", { style: { left: SCORE + "%" } }, String(SCORE)), h("span", null, "100"))));
  }
  function disc() {
    return h("div", { class: "fx07-disc", "aria-hidden": "true" }, h("b", null, String(SCORE)), h("small", null, "of 100"));
  }

  /* Reduced motion: the line rests, wrapped, with the score inline and the stickers in a row. */
  function mountStatic(root) {
    const head = h("h3", { class: "fx07-head lab-display" }, "One ", h("span", { style: { whiteSpace: "nowrap" } }, "number, ", disc()), " read plainly.");
    root.append(h("div", { class: "fx07" }, h("style", null, CSS),
      h("div", { class: "fx07-static" },
        topRow(),
        h("div", { class: "fx07-static__mid" }, head,
          h("div", { class: "fx07-static__stk" }, STICKERS.map((s) => LAB.status(s.kind, s.date, { size: "lg" })))),
        footRow())));
    return { progress() {}, destroy() {} };
  }

  LAB.register({
    id: "07",
    slug: "letter-drop",
    name: "Letter drop",
    category: "scroll",
    idea: 4,
    inspiredBy: {
      site: "Truus", designer: "Dennis Snellenberg + Jordan Gilroy", award: "Awwwards SOTD + Developer Award", year: 2025, url: "https://truus.co/",
      effect: "pinned horizontal track; each letter falls into place from a random raised, rotated start; stickers ride along",
      measured: "letters from yPercent ≈ −139 and rotation ≈ ±22° (random) to rest, elastic.out(1.2, 1), scrub 0.5 over 'left 90%' → 'left 10%'; stickers from scale 0, yPercent 125, rotation 20, same ease and range; arrow drawSVG 'left 90%' → 'left 30%'; ≈ 1.04 px of track per scrolled px",
    },
    scroll: true,
    frame: "page",
    height: 3.5,
    previewDuration: 3.6,
    mount(root, ctx) {
      if (ctx.reducedMotion) return mountStatic(root);

      const rand = LAB.mock.rng(1207);
      const head = h("h3", { class: "fx07-head lab-display" }, HEADLINE);
      const arrow = h("div", { class: "fx07-arrow", "aria-hidden": "true" }, h("svg:svg", { viewBox: "0 0 120 88" },
        h("svg:path", { d: "M4 74C18 34 52 10 76 22c18 9 12 34-4 32-15-2-12-27 6-36 14-7 30-1 38 12" }),
        h("svg:path", { d: "M104 18l12 12 2-16" })));
      const stickers = STICKERS.map((s) => h("div", { class: "fx07-stk" }, LAB.status(s.kind, s.date, { size: "lg" })));
      const cluster = h("div", { class: "fx07-cluster" }, stickers, arrow);
      const score = disc();
      score.setAttribute("role", "img");
      score.setAttribute("aria-label", "Example risk score: " + SCORE + " out of 100");
      score.removeAttribute("aria-hidden");
      const track = h("div", { class: "fx07-track" }, cluster, head, score);
      const foot = footRow();
      const screen = h("div", { class: "fx07-screen" }, topRow(), track, foot);
      const wrap = h("div", { class: "fx07" }, h("style", null, CSS), screen);
      root.append(wrap);

      // real DOM text: the h3 keeps an aria-label, the split words/chars are aria-hidden
      const split = SplitText.create(head, { type: "words,chars", wordsClass: "fx07-w", charsClass: "fx07-ch", aria: "auto" });
      const gapWord = split.words.find((w) => /number/.test(w.textContent)) || split.words[1];
      if (gapWord) gapWord.style.marginRight = "1.6em"; // room for the score disc

      // every moving part is a paused tween whose progress follows its position on the stage
      const items = [];
      split.chars.forEach((ch) => {
        const dir = rand() < 0.5 ? -1 : 1;
        const tw = gsap.fromTo(ch,
          { yPercent: -(125 + rand() * 28), rotation: dir * (12 + rand() * 12) },
          { yPercent: 0, rotation: 0, ease: ELASTIC, paused: true });
        items.push({ el: ch, tw, range: RANGE, left: 0, last: -1 });
      });
      stickers.forEach((el, i) => {
        const rest = STICKERS[i].rest;
        const tw = gsap.fromTo(el, { scale: 0, yPercent: 125, rotation: rest + 20 }, { scale: 1, yPercent: 0, rotation: rest, ease: ELASTIC, paused: true });
        items.push({ el, tw, range: RANGE, left: 0, last: -1 });
      });
      items.push({ el: score, tw: gsap.fromTo(score, { scale: 0, yPercent: 125, rotation: 12 }, { scale: 1, yPercent: 0, rotation: -8, ease: ELASTIC, paused: true }), range: RANGE, left: 0, last: -1 });
      const [loop, tip] = arrow.querySelectorAll("path");
      const draw = gsap.timeline({ paused: true })
        .fromTo(arrow, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01, ease: "none" }, 0) // no round-cap dot at length 0
        .fromTo(loop, { drawSVG: "0% 0%" }, { drawSVG: "0% 100%", duration: 0.82, ease: "power2.inOut" })
        .fromTo(tip, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.001, ease: "none" })
        .fromTo(tip, { drawSVG: "0% 0%" }, { drawSVG: "0% 100%", duration: 0.18, ease: "power1.out" });
      items.push({ el: arrow, tw: draw, range: ARROW_RANGE, left: 0, last: -1 });

      let W = 1, x0 = 0, x1 = 0;
      const setX = gsap.quickSetter(track, "x", "px");
      function measure() {
        W = screen.clientWidth || 1;
        const g = foot.offsetLeft;
        const words = split.words;
        // phones: the type size lets the last two words ("read plainly.") fit between the gutters at
        // every type option, so the end frame never shows a lone word
        if (W < 700) {
          const fsNow = parseFloat(getComputedStyle(track).fontSize);
          const lastTwo = leftIn(words[words.length - 1], track) + words[words.length - 1].offsetWidth - leftIn(words[words.length - 2], track);
          const want = Math.min(0.18 * W, (fsNow * (W - 2 * g)) / lastTwo);
          if (Math.abs(want - fsNow) > 0.5) track.style.fontSize = want.toFixed(1) + "px";
        } else if (track.style.fontSize) track.style.fontSize = "";
        if (gapWord) score.style.left = leftIn(gapWord, track) + gapWord.offsetWidth + 0.22 * parseFloat(getComputedStyle(track).fontSize) + "px";
        for (const it of items) it.left = leftIn(it.el, track);
        // start: the first sticker on the stage. End: as far right as the line can sit with its last
        // letter inside the right gutter while the stage's left edge falls in a gap between words
        // (never through one), so the frame people stop on reads as whole words.
        const lastChar = split.chars[split.chars.length - 1];
        const lineRight = leftIn(lastChar, track) + lastChar.offsetWidth;
        const units = [cluster, ...split.words, score].map((el) => ({ l: leftIn(el, track), r: leftIn(el, track) + el.offsetWidth })).sort((a, b) => a.l - b.l);
        x0 = START_AT[W < 700 ? 1 : 0] * W;
        x1 = W - g - lineRight;
        for (let i = 1; i < units.length; i++) {
          const gap = units[i].l - units[i - 1].r;
          const xi = Math.min(g, Math.max(2, gap - 2)) - units[i].l; // unit i starts inside the gutter; i−1 is off-stage
          if (xi + lineRight <= W - g * 0.5) { x1 = xi; break; }
        }
        x1 = Math.min(x0, x1);
      }
      const settleEase = gsap.parseEase("power1.inOut");
      const state = { p: 0 };
      function render() {
        const p = state.p;
        const x = x0 + (x1 - x0) * Math.min(1, p / MOVE_END);
        setX(x);
        const s = p <= MOVE_END ? 0 : settleEase((p - MOVE_END) / (1 - MOVE_END));
        for (const it of items) {
          const sx = x + it.left;
          let lp = clamp01((it.range[0] * W - sx) / ((it.range[0] - it.range[1]) * W));
          if (s > 0 && lp < 1) {
            // after the track stops, the letters still in the air land left to right
            const r = clamp01((sx / W - 0.35) / 0.6);
            lp += (1 - lp) * clamp01((s - 0.45 * r) / 0.55);
          }
          if (Math.abs(lp - it.last) > 1e-4) { it.tw.progress(lp); it.last = lp; }
        }
      }

      const tl = gsap.timeline({ paused: true, onUpdate: render }).to(state, { p: 1, duration: 1, ease: "none" });
      measure();
      render();
      ctx.scrub(tl, { scrub: 0.5 });

      const ro = new ResizeObserver(() => { measure(); for (const it of items) it.last = -1; render(); });
      ro.observe(screen);
      ro.observe(head);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!ctx.signal.aborted) { measure(); render(); } });

      return {
        progress: (p) => tl.progress(p),
        destroy() { ro.disconnect(); },
      };
    },
  });
})();
