/* 04 Letter roll. After REF-H05 Opositive Films (Buzzworthy Studio): a giant condensed headline that
   rolls letter by letter. Two stacked copies of every letter: on hover the resting copy squashes up
   (scaleY 1 → 0.1, y −20 %, origin top) while the second copy stretches up from the baseline
   (scaleY 0.1 → 1, origin bottom), 0.9 s power3.inOut, 12.5 ms per letter. Load: a cover slides off the
   photo rows (1 s expo.inOut), letters rise and unsquash (1.15 s, stagger amount 0.15). Rows of kitchen
   photos drift against the pointer (0.5 s follow) and tilt toward it (±2.5°, 0.14 s, 10 ms stagger).
   Rest = solid lime, rolled = lime outline. Touch: one roll there and back after the intro, then rest
   (tap the headline or the round button to roll again); the index preview loops.
   Written from scratch for SafePlate; no code, copy or media from the reference. */
(function () {
  const h = LAB.h;
  const PHOTOS = [
    "dumplings-pan-fried", "handwash-steel-sink", "curry-steel-bowls", "table-detail-wood", "pho-overhead",
    "thermometer-in-pot", "tacos-beef-cilantro", "ladles-steel-rack", "croissants-baking-sheet", "oysters-on-ice",
    "canisters-labeled", "bagels-stacked", "teal-banquette", "clam-chowder", "gloved-hands-prep", "sushi-salmon-pink",
  ];
  const LH = 0.16;          // gap between lines (em): baseline → next cap top; boxes are trimmed to the caps
  const BTN_EM = 0.56;      // round button diameter, in headline em
  const GAP_EM = 0.09;
  const ROLL = { duration: 0.9, ease: "power3.inOut", each: 0.0125 };   // measured (GSAP vars)
  const RISE = { duration: 1.15, ease: "expo.out", amount: 0.15 };      // measured; mobile trace names expo

  const CSS = `
.lr{position:relative;height:var(--stage-h);overflow:hidden;background:var(--bg);display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto;color:var(--ink)}
.lr-top{position:relative;z-index:3;display:flex;justify-content:space-between;align-items:flex-start;gap:12px 32px;flex-wrap:wrap;padding:clamp(16px,2.4vw,30px) var(--gutter) clamp(12px,1.6vw,20px)}
.lr-top .lab-label{display:flex;align-items:center;gap:8px;color:var(--ink)}
.lr-top .lab-label .lab-icon{width:16px;height:16px;color:var(--lime)}
.lr-copyline{max-width:31ch;font-size:clamp(14px,1.15vw,16px);line-height:1.4;color:var(--muted);text-align:right}
.lr.is-narrow .lr-copyline{text-align:left}
.lr-rows{position:relative;z-index:1;overflow:clip;display:grid;grid-template-rows:repeat(3,minmax(0,1fr));gap:clamp(6px,0.6vw,10px);min-height:0}
.lr-row{display:flex;gap:clamp(6px,0.6vw,10px);height:100%;margin-left:-7%;perspective:900px;will-change:transform}
.lr-row:nth-child(2){margin-left:-13%}
.lr-row:nth-child(3){margin-left:-4%}
.lr-tile{flex:0 0 auto;height:100%;aspect-ratio:16/10;border-radius:clamp(6px,0.55vw,10px);overflow:hidden;background:var(--surface);transform-style:preserve-3d}
.lr-tile img{width:100%;height:100%;object-fit:cover;opacity:.78}
.lr-cover{position:absolute;inset:-2px;z-index:2;background:var(--bg)}
.lr-shade{position:absolute;left:0;right:0;bottom:-2px;height:42%;z-index:1;background:linear-gradient(to top,var(--bg) 6%,transparent);pointer-events:none}
.lr-foot{position:relative;z-index:3;padding:0 var(--gutter) clamp(22px,3.2vw,46px)}
.lr-head{margin:0;font-stretch:75%;font-weight:max(700,var(--display-weight));text-transform:uppercase;letter-spacing:-0.012em;line-height:1;cursor:default;width:max-content;max-width:100%}
.lr-vis{display:block}
.lr-clip{display:block;position:relative;width:max-content;overflow:clip;overflow-clip-margin:0.035em}
.lr-clip+.lr-clip{margin-top:${LH}em}
.lr-copy{display:block;white-space:nowrap;font-kerning:none;text-box:trim-both cap alphabetic}
.lr-a{color:var(--lime)}
.lr-b{position:absolute;left:0;top:0;color:var(--bg);-webkit-text-stroke:max(4px,.024em) var(--lime);paint-order:stroke fill}
.lr-ch{display:inline-block;will-change:transform;text-box:trim-both cap alphabetic}
.lr-btn{position:absolute;left:0;top:0;display:grid;place-items:center;border-radius:50%;border:0;padding:0;background:var(--lime);color:var(--on-lime);cursor:pointer}
.lr-btn:focus-visible{outline:3px solid var(--focus);outline-offset:4px}
.lr-btn-ic{display:grid;place-items:center;width:42%;height:42%}
.lr-btn-ic .lab-icon{width:100%;height:100%}
`;

  LAB.register({
    id: "04",
    slug: "letter-roll",
    name: "Letter roll",
    category: "hero",
    idea: 3,
    inspiredBy: {
      site: "Opositive Films", designer: "Buzzworthy Studio", award: "Awwwards Site of the Day + Developer Award", year: 2024,
      url: "https://opos.buzzworthystudio.com/",
      effect: "giant condensed headline rolls letter by letter on hover: one copy squashes up while a second stretches up from the baseline",
      measured: "roll 0.9 s power3.inOut, 12.5 ms per letter; out copy scaleY 1→0.1 + y −20 % (origin top), in copy scaleY 0.1→1 (origin bottom); load cover 1 s expo.inOut, letters rise 1.15 s, stagger amount 0.15, button 0→1 in 1 s; rows follow the pointer in 0.5 s, tiles tilt ≤ 2.5° in 0.14 s, 10 ms stagger",
    },
    scroll: false,
    frame: "page",
    height: 1,
    mount(root, ctx) {
      const reduced = ctx.reducedMotion;
      const preview = ctx.mode === "preview";
      const fine = !preview && matchMedia("(hover: hover) and (pointer: fine)").matches;
      const idea = LAB.copy.ideas[3];
      const TEXT = idea.headline;

      /* ---------- DOM ---------- */
      const rows = [], tiles = [];
      const rowsEl = h("div", { class: "lr-rows", "aria-hidden": "true" });
      for (let r = 0; r < 3; r++) {
        const row = h("div", { class: "lr-row" });
        for (let i = 0; i < 9; i++) {
          const tile = h("div", { class: "lr-tile" }, LAB.media.img(PHOTOS[(i + r * 6) % PHOTOS.length], { sizes: "(max-width: 700px) 34vw, 17vw", alt: "" }));
          row.append(tile);
          tiles.push(tile);
        }
        rows.push(row);
        rowsEl.append(row);
      }
      const cover = h("div", { class: "lr-cover" });
      rowsEl.append(h("div", { class: "lr-shade" }), cover);

      const vis = h("span", { class: "lr-vis", "aria-hidden": "true" });
      const head = h("h3", { class: "lr-head lab-display" }, h("span", { class: "sr-only" }, TEXT), vis);
      const btnIc = h("span", { class: "lr-btn-ic" }, LAB.icon("arrow-right"));
      const btn = h("button", { type: "button", class: "lr-btn", "aria-pressed": "false", "aria-label": "Roll the headline" }, btnIc);
      const foot = h("div", { class: "lr-foot" }, head, btn);
      const top = h("div", { class: "lr-top" },
        h("p", { class: "lab-label" }, LAB.icon("calendar"), idea.short),
        h("p", { class: "lr-copyline" }, idea.line));
      const screen = h("div", { class: "lr" }, top, rowsEl, foot);
      root.append(h("style", null, CSS), screen);

      /* ---------- split headline (two copies per line) ---------- */
      let narrow = null, btnLine = 1, aChars = [], bChars = [], rollTl = null, rolled = false, intro = null;
      function buildLines(isNarrow) {
        const keep = rollTl ? rollTl.progress() : 0;
        if (rollTl) rollTl.kill();
        vis.replaceChildren();
        const lines = isNarrow ? ["Every", "kitchen", "has a", "story."] : ["Every kitchen", "has a story."];
        btnLine = isNarrow ? 2 : 0;   // desktop: the button closes line 1, so the headline spans edge to edge
        aChars = []; bChars = [];
        for (const t of lines) {
          const a = h("span", { class: "lr-copy lr-a" }, t);
          const b = h("span", { class: "lr-copy lr-b" }, t);
          vis.append(h("span", { class: "lr-clip" }, a, b));
          ctx.add(() => {
            aChars.push(...SplitText.create(a, { type: "chars", tag: "span", charsClass: "lr-ch", aria: "none" }).chars);
            bChars.push(...SplitText.create(b, { type: "chars", tag: "span", charsClass: "lr-ch", aria: "none" }).chars);
          });
        }
        ctx.add(() => {
          gsap.set(aChars, { transformOrigin: "0% 0%" });
          gsap.set(bChars, { transformOrigin: "0% 100%", scaleY: 0.1, yPercent: 20 });
          rollTl = gsap.timeline({ paused: true })
            .to(aChars, { scaleY: 0.1, yPercent: -20, duration: ROLL.duration, ease: ROLL.ease, stagger: ROLL.each }, 0)
            .to(bChars, { scaleY: 1, yPercent: 0, duration: ROLL.duration, ease: ROLL.ease, stagger: ROLL.each }, 0)
            .to(btnIc, { scale: 1.1, duration: 0.8, ease: ROLL.ease }, 0);
          rollTl.progress(keep);
        });
        if (intro) {   // re-split after a breakpoint change: carry the intro over to the new letters
          const p = intro.progress(), active = intro.isActive();
          intro.kill();
          intro = makeIntro();
          intro.progress(p);
          if (active) intro.play();
        }
        narrow = isNarrow;
        screen.classList.toggle("is-narrow", isNarrow);
      }

      /* ---------- fit the headline to the stage ---------- */
      let fs = 100;
      function fit() {
        const W = screen.clientWidth, H = screen.clientHeight;
        if (!W || !H) return;
        const isNarrow = W < 720;
        if (isNarrow !== narrow) buildLines(isNarrow);
        const g = parseFloat(getComputedStyle(foot).paddingLeft) || 20;
        head.style.fontSize = "100px";
        const clips = Array.from(vis.children);
        let size = Infinity;
        clips.forEach((c, i) => {
          const w = c.firstChild.offsetWidth;
          const extra = i === btnLine ? (BTN_EM + GAP_EM) * 100 : 0;
          size = Math.min(size, (100 * (W - 2 * g - 2)) / (w + extra));
        });
        size = Math.min(size, (100 * H * (isNarrow ? 0.44 : 0.47)) / vis.offsetHeight);
        fs = Math.max(28, Math.floor(size));
        head.style.fontSize = fs + "px";
        foot.style.marginTop = -Math.round(fs * 0.1) + "px";
        // round button sits at the end of its line, centred on the caps
        const d = Math.max(48, Math.round(fs * BTN_EM));
        const fr = foot.getBoundingClientRect(), lr = clips[btnLine].firstChild.getBoundingClientRect();
        const s = ctx.scale || 1;
        btn.style.width = btn.style.height = d + "px";
        btn.style.left = Math.round((lr.right - fr.left) / s + fs * GAP_EM) + "px";
        btn.style.top = Math.round((lr.top - fr.top) / s + (lr.height / s - d) / 2) + "px";
      }
      buildLines(screen.clientWidth < 720);
      fit();
      const ro = new ResizeObserver(() => fit());
      ro.observe(screen);
      const refit = () => { if (!ctx.signal.aborted) fit(); };
      if (document.fonts) {
        document.fonts.load("700 100px " + getComputedStyle(head).fontFamily).then(refit, () => {});
        document.fonts.ready.then(refit);
        document.fonts.addEventListener("loadingdone", refit);   // the type switcher's CSS can land after mount
      }

      /* ---------- roll: hover / focus / press / auto-loop all resolve to one state ---------- */
      function setRolled(v) {
        if (v === rolled) return;
        rolled = v;
        if (reduced) rollTl.progress(v ? 1 : 0);   // reduced motion: the colour swap only
        else if (v) rollTl.play(); else rollTl.reverse();
      }
      let pressed = false, hovering = false, focused = false, loopOn = false, loopCall = null, looping = false;
      const sync = () => setRolled(pressed || hovering || focused || loopOn);
      function stopLoop() { looping = false; loopOn = false; if (loopCall) { loopCall.kill(); loopCall = null; } }
      let loopLeft = Infinity;   // preview: loops; touch: one roll there and back, then rest
      function loopStep() {
        if (!looping) return;
        loopOn = !loopOn;
        sync();
        if (--loopLeft <= 0) { looping = false; loopCall = null; return; }
        loopCall = gsap.delayedCall(loopOn ? 1.9 : 1.6, loopStep);
      }
      function startLoop(delay, steps) {
        if (reduced || looping) return;
        looping = true;
        loopLeft = steps || Infinity;
        loopCall = gsap.delayedCall(delay, loopStep);
      }
      function toggle() {
        stopLoop();
        pressed = !rolled;
        btn.setAttribute("aria-pressed", String(pressed));
        sync();
      }
      btn.addEventListener("click", () => { pressed = !pressed; stopLoop(); btn.setAttribute("aria-pressed", String(pressed)); sync(); });
      if (fine) {
        const hit = [head, btn];
        hit.forEach((el) => {
          el.addEventListener("pointerenter", () => { hovering = true; sync(); });
          el.addEventListener("pointerleave", (e) => { if (!hit.includes(e.relatedTarget)) { hovering = false; sync(); } });
        });
      } else {
        head.addEventListener("click", toggle);
      }
      btn.addEventListener("focus", () => { if (btn.matches(":focus-visible")) { focused = true; sync(); } });
      btn.addEventListener("blur", () => { focused = false; sync(); });

      /* ---------- photo rows: drift against the pointer, tiles tilt toward it ---------- */
      const FACT = [1, 1.35, 0.8];
      const qx = reduced ? null : rows.map((r) => gsap.quickTo(r, "x", { duration: 0.5, ease: "power2.out" }));
      let tiltQueued = false, nx = 0, ny = 0;
      function drift(px, py) {
        if (!qx) return;
        nx = px; ny = py;
        const amp = screen.clientWidth * 0.045;   // measured range ≈ 65 px at 1440
        rows.forEach((r, i) => qx[i](-px * amp * FACT[i]));
        if (tiltQueued) return;
        tiltQueued = true;
        requestAnimationFrame(() => {
          tiltQueued = false;
          if (ctx.signal.aborted) return;
          ctx.add(() => gsap.to(tiles, { rotationY: nx * 5, rotationX: -ny * 5, duration: 0.14, ease: "none", stagger: 0.01, overwrite: "auto" }));
        });
      }
      if (fine && !reduced) {
        screen.addEventListener("pointermove", (e) => {
          const r = screen.getBoundingClientRect();
          drift((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5);
        });
        screen.addEventListener("pointerleave", () => drift(0, 0));
      }

      /* ---------- load: cover slides off, letters rise + unsquash ---------- */
      const makeIntro = () => ctx.add(() => gsap.timeline({ paused: true })
        .fromTo(cover, { xPercent: 0 }, { xPercent: 101, duration: 1, ease: "expo.inOut" }, 0)
        .fromTo(aChars, { yPercent: 112, scaleY: 0.35 }, { yPercent: 0, scaleY: 1, duration: RISE.duration, ease: RISE.ease, stagger: { amount: RISE.amount } }, 0.55)
        .fromTo(btn, { scale: 0 }, { scale: 1, duration: 1, ease: "expo.out" }, 0.62));
      intro = makeIntro();
      function runIntro() {
        stopLoop();
        pressed = hovering = focused = false;
        btn.setAttribute("aria-pressed", "false");
        rolled = false;
        rollTl.progress(0);
        intro.kill();
        intro = makeIntro();
        intro.play(0);
        if (!fine && !preview) startLoop(2.8, 2);
      }
      let io = null;
      if (reduced) {
        intro.progress(1);
      } else if (!preview) {
        io = new IntersectionObserver((entries) => {
          if (entries.some((en) => en.isIntersecting)) { io.disconnect(); io = null; runIntro(); }
        }, { threshold: 0.3 });
        io.observe(screen);
      }

      let pvDrift = null;
      return {
        play() {
          runIntro();
          startLoop(1.45);
          const p = { x: -0.5 };
          pvDrift = gsap.to(p, { x: 0.5, duration: 2.6, ease: "sine.inOut", repeat: -1, yoyo: true, onUpdate: () => drift(p.x, p.x * 0.4) });
        },
        replay() {
          if (reduced) return;
          if (io) { io.disconnect(); io = null; }
          runIntro();
        },
        destroy() {
          stopLoop();
          if (pvDrift) pvDrift.kill();
          if (io) io.disconnect();
          ro.disconnect();
          if (document.fonts) document.fonts.removeEventListener("loadingdone", refit);
          if (rollTl) rollTl.kill();
          if (intro) intro.kill();
        },
      };
    },
  });
})();
