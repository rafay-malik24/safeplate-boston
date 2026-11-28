/* 26 Magnetic · after Dennis Snellenberg's portfolio (REF-E13, Awwwards Site of the Day 2022).
   A round "Follow" button sits on a hairline, the way Snellenberg's "About me" sits on his work list.
   A fine pointer inside it pulls the button toward the cursor and the label twice as far again (two
   layers: pull = (pointer − centre) / size × strength, button 100 and label 50, restarted on every
   move as a 1.5 s ease-out fitted to cubic-bezier(0.24, 0.99, 0.51, 1.01)). Leaving releases both
   with an elastic out fitted to the trace (first overshoot 54 % of the release offset, then 25 % and
   12 %). A circular fill rises in from below (y 76 % → 0, 0.6 s) and leaves through the top
   (0 → −76 %, 0.6 s, cubic-bezier(0.62, −0.02, 0.43, 0.94)); the label is cut cleanly by the fill
   edge (two registered copies). Two smaller alert toggles use the site's weaker 25/15 pair.
   Keyboard focus raises the fill without any pull. Touch: no magnetism; a tap fills the button
   from below (follow) or drains it out through the top (unfollow), with a short press.
   Reduced motion: no pull, the fill swaps instantly. Written from scratch. */
(function () {
  "use strict";
  const h = LAB.h;

  const FOLLOW = 1.5;   // s, a new follow tween on every pointer move (REF-E13)
  const RELEASE = 1.5;  // s
  const FILL = 0.6;     // s, fill in and out (REF-E13)
  const FILL_Y = 76;    // % of the fill's own height
  const E_FOLLOW = CustomEase.get("fx26-follow") || CustomEase.create("fx26-follow", "M0,0 C0.24,0.99 0.51,1.01 1,1");
  const E_FILL = CustomEase.get("fx26-fill") || CustomEase.create("fx26-fill", "M0,0 C0.62,-0.02 0.43,0.94 1,1");
  const E_RELEASE = "elastic.out(1.05, 0.22)"; // fitted to REF-E13: extrema 0.54 / 0.25 / 0.12 of the offset at 136 / 301 / 466 ms
  const E_UI = CustomEase.get("fx26-ui") || CustomEase.create("fx26-ui", "M0,0 C0.22,0.75 0.2,1 1,1");

  const CSS = `
.mg{--d:clamp(128px,12cqw,176px);position:relative;min-height:var(--stage-h);display:flex;flex-direction:column;padding:clamp(28px,4.4cqw,64px) var(--gutter) clamp(24px,3.4cqw,48px);background:var(--bg);color:var(--ink);overflow:clip;container-type:inline-size}
.mg-top{display:flex;justify-content:space-between;align-items:center;gap:12px 24px;flex-wrap:wrap}
.mg-top .lab-label{display:flex;align-items:center;gap:8px}
.mg-top .mg-kicker{color:var(--ink)}
.mg-top .lab-icon{width:16px;height:16px}
.mg-intro{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));column-gap:clamp(16px,2cqw,32px);margin-top:clamp(28px,3.6cqw,52px);align-items:end}
.mg-h{grid-column:1 / span 8;margin:0;font-size:clamp(40px,6.8cqw,104px);text-wrap:balance}
.mg-line{grid-column:10 / span 3;color:var(--muted);font-size:clamp(15px,1.2cqw,17px);line-height:1.45;max-width:30ch;padding-bottom:.35em}
.mg-air{flex:1 1 auto;min-height:calc(var(--d) * .5 + clamp(24px,3cqw,48px))}
.mg-rule{position:relative;border-top:1px solid var(--line-strong)}
.mg-place{display:grid;gap:12px;justify-items:start;padding-block:clamp(22px,2.4cqw,34px);border-bottom:1px solid var(--line)}
.mg-place-name{margin:0;font-size:clamp(30px,4.2cqw,62px);max-width:calc(100% - var(--d) - 24px)}
.mg-meta{display:flex;align-items:center;flex-wrap:wrap;gap:10px 16px}
.mg-meta .lab-label{display:flex;align-items:center;gap:6px;color:var(--ink)}
.mg-meta .lab-icon{width:15px;height:15px}
.mg-opts{display:flex;align-items:center;flex-wrap:wrap;gap:14px 28px;padding-top:clamp(20px,2.2cqw,30px)}
.mg-opts-l{display:flex;align-items:center;flex-wrap:wrap;gap:12px 14px}
.mg-note{margin-left:auto;display:flex;align-items:center;gap:8px;min-height:24px;font-size:14px;line-height:1.35;color:var(--ink);max-width:40ch}
.mg-note .lab-icon{width:17px;height:17px;flex:none}
.mg-note:empty{visibility:hidden}

/* magnetic button: the anchor never moves (layout + hit math), the button and its label do */
.mg-anchor{position:relative;display:inline-block;flex:none}
.mg-anchor--round{position:absolute;top:0;left:var(--mg-x,80%);width:var(--d);height:var(--d);margin:calc(var(--d) / -2) 0 0 calc(var(--d) / -2);z-index:2}
.mg-btn{position:relative;display:grid;place-items:center;width:100%;height:100%;padding:0;border:1px solid var(--line-strong);border-radius:999px;overflow:hidden;isolation:isolate;cursor:pointer;font:inherit;-webkit-tap-highlight-color:transparent;will-change:transform}
.mg-btn[data-on="false"]{background:var(--surface-2);color:var(--ink)}
.mg-btn[data-on="true"]{background:var(--lime);border-color:var(--lime);color:var(--on-lime)}
.mg-btn:focus-visible{outline:3px solid var(--focus);outline-offset:4px}
.mg-anchor--pill .mg-btn{min-height:44px;padding:0 20px 0 16px;width:auto}
.mg-txt{position:relative;z-index:1;display:block;pointer-events:none;will-change:transform}
.mg-txt-in{display:flex;align-items:center;justify-content:center;gap:8px;white-space:nowrap;font-weight:600;line-height:1}
.mg-anchor--round .mg-txt-in{font-size:clamp(15px,1.15cqw,18px)}
.mg-anchor--pill .mg-txt-in{font-size:14px}
.mg-txt-in .lab-icon{width:1.15em;height:1.15em}
.mg-clip{display:block;overflow:hidden;padding-block:.18em;margin-block:-.18em}
.mg-fill{position:absolute;left:-25%;top:-50%;width:150%;height:200%;border-radius:50%;z-index:2;pointer-events:none;overflow:hidden;visibility:hidden}
.mg-fill[data-tone="lime"]{background:var(--lime);color:var(--on-lime)}
.mg-fill[data-tone="dark"]{background:var(--surface-2);color:var(--ink)}
.mg-fill-in{position:absolute;left:16.6667%;top:25%;width:66.6667%;height:50%;display:grid;place-items:center}
.mg-anchor--pill .mg-fill-in{padding:0 20px 0 16px}

.mg-ghost{position:absolute;left:0;top:0;z-index:5;width:20px;height:24px;pointer-events:none;opacity:0}
.mg-ghost path{fill:var(--bg);stroke:var(--ink);stroke-width:1.5;stroke-linejoin:round}
.mg-tap{position:absolute;left:0;top:0;z-index:5;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;border:2px solid var(--ink);background:color-mix(in srgb,var(--ink) 18%,transparent);pointer-events:none;opacity:0}

/* phones: one column, the button at the end of the rule */
.mg.is-narrow .mg-intro{display:block}
.mg.is-narrow .mg-h{font-size:clamp(40px,14cqw,60px)}
.mg.is-narrow .mg-line{margin-top:14px;max-width:34ch;padding:0}
.mg.is-narrow{--d:clamp(112px,31cqw,132px)}
.mg.is-narrow .mg-rule{--mg-x:calc(100% - var(--d) / 2)}
.mg.is-narrow .mg-place-name{font-size:clamp(28px,8.6cqw,36px)}
.mg.is-narrow .mg-meta{margin-top:calc(var(--d) * .5 - 40px)}
.mg.is-narrow .mg-opts{display:grid;gap:12px}
.mg.is-narrow .mg-note{margin-left:0}
/* short phone screens (index previews): drop the secondary line and labels, keep the button and toggles */
.mg.is-short{padding-top:22px}
.mg.is-short .mg-intro{margin-top:16px}
.mg.is-short .mg-h{font-size:clamp(32px,9.6cqw,40px)}
.mg.is-short .mg-line,.mg.is-short .mg-opts-l > .lab-label,.mg.is-short .mg-note{display:none}
.mg.is-short .mg-place{padding-block:16px}
.mg.is-short .mg-opts{padding-top:14px}
`;

  LAB.register({
    id: "26",
    slug: "magnetic",
    name: "Magnetic follow",
    category: "cursor",
    idea: 5,
    inspiredBy: {
      site: "Dennis Snellenberg", designer: "Dennis Snellenberg", award: "Awwwards Site of the Day + Developer Award", year: 2022,
      url: "https://dennissnellenberg.com/",
      effect: "magnetic round button: the button eases toward the pointer and its label further still (two layers), a circular fill rises in from below on enter and leaves through the top, elastic snap-back on release",
      measured: "pull = (pointer − centre) / size × strength, button 100 / label 50 on a 173 px button (other buttons 25/15); follow 1.5 s per pointer move, ease-out fitted to cubic-bezier(0.24, 0.99, 0.51, 1.01); release 1.5 s elastic out, first overshoot 54 % of the offset (~2 visible oscillations); fill y 76 % → 0 in 0.6 s on enter, 0 → −76 % in 0.6 s on leave (cubic-bezier(0.62, −0.02, 0.43, 0.94)); gated to fine pointers",
    },
    scroll: false,
    frame: "page",
    height: 1,
    mount(root, ctx) {
      const reduced = ctx.reducedMotion;
      const preview = ctx.mode === "preview";
      const fine = !preview && matchMedia("(hover: hover) and (pointer: fine)").matches;
      const idea = LAB.copy.ideas[5];
      const place = LAB.mock.places(360).find((p) => p.name === "Ferry Café") || LAB.mock.places(1)[0];
      const tweened = new Set();

      /* ---------------- one magnetic button ---------------- */
      function magnet(o) {
        const txt = () => h("span", { class: "mg-txt" }, h("span", { class: "mg-clip" }, h("span", { class: "mg-txt-in" })));
        const baseTxt = txt(), fillTxt = txt();
        const fillIn = h("span", { class: "mg-fill-in" }, fillTxt);
        const fill = h("span", { class: "mg-fill", "aria-hidden": "true", "data-tone": "lime" }, fillIn);
        const btn = h("button", { type: "button", class: "mg-btn", "data-on": "false", "aria-pressed": "false", "aria-label": o.aria || null }, baseTxt, fill);
        const anchor = h("span", { class: "mg-anchor mg-anchor--" + o.kind }, btn);
        const texts = [baseTxt, fillTxt];
        const inners = texts.map((t) => t.firstChild.firstChild);
        [btn, fill, fillIn, ...texts, ...inners].forEach((el) => tweened.add(el));
        const m = { anchor, btn, on: false, fillUp: false, hover: false, focus: false };

        const paint = () => inners.forEach((el) => el.replaceChildren(...o.label(m.on)));
        // m.on = the state (label, aria, callbacks: at once); data-on = the painted base (may wait for the fill)
        const base = () => btn.getAttribute("data-on") === "true";
        const tone = () => fill.setAttribute("data-tone", base() ? "dark" : "lime");  // always the other colour
        const paintBase = (v) => btn.setAttribute("data-on", String(v));
        const setOn = (v) => { m.on = v; btn.setAttribute("aria-pressed", String(v)); };
        function fillTo(y, dur, done) {
          if (reduced || !dur) {
            gsap.set(fill, { yPercent: y }); gsap.set(fillIn, { yPercent: -2 * y });
            if (done) done();
            return;
          }
          gsap.to(fill, { yPercent: y, duration: dur, ease: E_FILL, overwrite: true, onComplete: done });
          gsap.to(fillIn, { yPercent: -2 * y, duration: dur, ease: E_FILL, overwrite: true });
        }
        function fillFrom(y0) { gsap.set(fill, { yPercent: y0 }); gsap.set(fillIn, { yPercent: -2 * y0 }); }
        function enterFill() {
          if (m.fillUp) return;
          m.fillUp = true;
          if (gsap.getProperty(fill, "yPercent") <= 0.5) fillFrom(FILL_Y);   // mid-exit: start again from below
          tone();
          fillTo(0, FILL);
        }
        function leaveFill() {
          if (!m.fillUp || m.hover || m.focus) return;
          m.fillUp = false;
          fillTo(-FILL_Y, FILL, () => { if (!m.fillUp) { fillFrom(FILL_Y); tone(); } });
        }
        /* pull: (pointer − centre) / size × strength, both layers on a fresh 1.5 s ease-out */
        function pull(nx, ny) {
          if (reduced) return;
          gsap.to(btn, { x: nx * o.strength, y: ny * o.strength, duration: FOLLOW, ease: E_FOLLOW, overwrite: "auto" });
          gsap.to(texts, { x: nx * o.text, y: ny * o.text, duration: FOLLOW, ease: E_FOLLOW, overwrite: "auto" });
        }
        function release() {
          if (reduced) return;
          gsap.to(btn, { x: 0, y: 0, duration: RELEASE, ease: E_RELEASE, overwrite: "auto" });
          gsap.to(texts, { x: 0, y: 0, duration: RELEASE, ease: E_RELEASE, overwrite: "auto" });
        }
        function roll() {
          if (reduced) { paint(); return; }
          gsap.timeline()
            .to(inners, { yPercent: -120, duration: 0.18, ease: "power2.in" })
            .add(paint)
            .fromTo(inners, { yPercent: 120 }, { yPercent: 0, duration: 0.42, ease: E_UI });
        }
        function press() {
          if (reduced) return;
          gsap.fromTo(btn, { scale: 0.94 }, { scale: 1, duration: 0.45, ease: "power3.out", overwrite: false });
        }
        /* toggle: under a raised fill the base swaps silently; otherwise the fill carries the change */
        function toggle(touch) {
          const next = !m.on;
          setOn(next);
          roll();
          if (m.fillUp) paintBase(next);                       // hover / focus: the base swaps under the raised fill
          else if (next) {                                     // tap to follow: the accent rises in from below
            fill.setAttribute("data-tone", "lime"); fillFrom(FILL_Y);
            fillTo(0, FILL, () => { paintBase(m.on); if (!m.fillUp) { fillFrom(FILL_Y); tone(); } });
          } else {                                             // tap to unfollow: the accent drains out through the top
            fill.setAttribute("data-tone", "lime"); fillFrom(0); paintBase(false);
            fillTo(-FILL_Y, FILL, () => { paintBase(m.on); if (!m.fillUp) { fillFrom(FILL_Y); tone(); } });
          }
          if (touch) press();
          if (o.onToggle) o.onToggle(m.on);
        }
        Object.assign(m, {
          enter() { m.hover = true; enterFill(); },
          move(nx, ny) { pull(nx, ny); },
          leave() { m.hover = false; release(); leaveFill(); },
          toggle,
          rect() { const r = anchor.getBoundingClientRect(); return r; },
        });

        /* real input */
        let lastType = "mouse";
        btn.addEventListener("pointerdown", (e) => { lastType = e.pointerType; if (e.pointerType !== "mouse") press(); });
        btn.addEventListener("pointerenter", (e) => { if (fine && e.pointerType === "mouse") m.enter(); });
        btn.addEventListener("pointermove", (e) => {
          if (!fine || e.pointerType !== "mouse" || !m.hover) return;
          const r = anchor.getBoundingClientRect();
          m.move((e.clientX - (r.left + r.width / 2)) / r.width, (e.clientY - (r.top + r.height / 2)) / r.height);
        });
        btn.addEventListener("pointerleave", (e) => { if (m.hover && e.pointerType === "mouse") m.leave(); });
        btn.addEventListener("focus", () => { if (btn.matches(":focus-visible")) { m.focus = true; enterFill(); } });
        btn.addEventListener("blur", () => { m.focus = false; leaveFill(); });
        btn.addEventListener("click", (e) => {
          const touch = e.detail > 0 && lastType !== "mouse";
          toggle(touch);
          lastType = "mouse";
        });
        setOn(!!o.on);
        paintBase(!!o.on);
        gsap.set(fill, { yPercent: FILL_Y, visibility: "visible" });
        gsap.set(fillIn, { yPercent: -2 * FILL_Y });
        tone();
        paint();
        return m;
      }

      /* ---------------- composition ---------------- */
      const countEl = h("p", { class: "lab-label" });
      const note = h("p", { class: "mg-note", "aria-live": "polite" });
      let followed = false;
      const setCount = () => countEl.replaceChildren(followed ? "1 place followed" : "No places followed yet");

      const main = magnet({
        kind: "round", strength: 100, text: 50, aria: "Follow " + place.name,
        label: (on) => (on ? [LAB.icon("check"), "Following"] : ["Follow"]),
        onToggle(on) {
          followed = on;
          setCount();
          note.replaceChildren(...(on ? [LAB.icon("bell"), h("span", null, "We'll tell you when " + place.name + " has a new result.")] : []));
        },
      });
      const opt = (icon, text, on) => magnet({ kind: "pill", strength: 25, text: 15, on, label: (v) => [LAB.icon(v ? "check" : icon), text] });
      const optNew = opt("bell", "Every new result", true);
      const optWeek = opt("calendar", "Weekly summary", false);
      setCount();

      const ghost = preview ? h("div", { class: "mg-ghost", "aria-hidden": "true" }) : null;
      const tapDot = preview ? h("div", { class: "mg-tap", "aria-hidden": "true" }) : null;
      if (ghost) ghost.innerHTML = '<svg viewBox="0 0 20 24" width="20" height="24"><path d="M2 1.5v18.2l4.6-4.4 3.1 7 3-1.3-3-6.9h6.5Z"/></svg>';

      const screen = h("div", { class: "mg" },
        h("div", { class: "mg-top" },
          h("p", { class: "lab-label mg-kicker" }, LAB.icon("bell"), idea.short),
          countEl),
        h("div", { class: "mg-intro" },
          h("h3", { class: "lab-display mg-h" }, idea.headline),
          h("p", { class: "mg-line" }, idea.line)),
        h("div", { class: "mg-air" }),
        h("div", { class: "mg-rule" }, main.anchor,
          h("div", { class: "mg-place" },
            h("p", { class: "lab-display mg-place-name" }, place.name),
            h("div", { class: "mg-meta" },
              h("p", { class: "lab-label" }, LAB.icon("pin"), place.neighborhood),
              LAB.status(place.result, place.inspected)))),
        h("div", { class: "mg-opts" },
          h("div", { class: "mg-opts-l", role: "group", "aria-label": "Alert me about" },
            h("p", { class: "lab-label" }, "Alert me about"), optNew.anchor, optWeek.anchor),
          note),
        ghost, tapDot);
      root.append(h("style", null, CSS), screen);

      const fit = () => {
        const narrow = screen.clientWidth < 720;
        screen.classList.toggle("is-narrow", narrow);
        screen.classList.toggle("is-short", narrow && ctx.screenHeight() < 600);
      };
      const ro = new ResizeObserver(fit);
      ro.observe(screen);
      fit();

      /* ---------------- preview: a scripted pointer ---------------- */
      let tour = null;
      const magnets = [main, optNew, optWeek];
      function local(el) {
        const s = screen.getBoundingClientRect(), r = el.getBoundingClientRect(), k = ctx.scale || 1;
        return { x: (r.left - s.left) / k, y: (r.top - s.top) / k, w: r.width / k, h: r.height / k };
      }
      function route(px, py) {
        for (const m of magnets) {
          const r = local(m.anchor), cx = r.x + r.w / 2, cy = r.y + r.h / 2;
          const nx = (px - cx) / r.w, ny = (py - cy) / r.h;
          const inside = m === main ? Math.hypot(nx, ny) <= 0.56 : Math.abs(nx) <= 0.56 && Math.abs(ny) <= 0.6;
          if (inside && !m.hover) m.enter();
          if (inside) m.move(nx, ny);
          else if (m.hover) m.leave();
        }
      }

      return {
        play() {
          if (reduced) return;
          if (screen.classList.contains("is-narrow")) {
            // phones have no magnetism: the preview shows the designed tap state instead
            const at = (m) => { const r = local(m.anchor); return { x: r.x + r.w * 0.55, y: r.y + r.h * 0.55 }; };
            const tap = (m) => {
              const c = at(m);
              tour.set(tapDot, { x: c.x, y: c.y })
                .fromTo(tapDot, { autoAlpha: 0, scale: 0.6 }, { autoAlpha: 1, scale: 1, duration: 0.16, ease: "power2.out" })
                .call(() => m.toggle(true))
                .to(tapDot, { autoAlpha: 0, scale: 1.25, duration: 0.35, ease: "power2.out" }, "+=0.08");
            };
            tour = gsap.timeline({ repeat: -1, repeatDelay: 0.4, delay: 0.5 });
            tap(main); tour.to({}, { duration: 1.5 });
            tap(optWeek); tour.to({}, { duration: 1.3 });
            tap(main); tour.to({}, { duration: 1.2 });
            tap(optWeek); tour.to({}, { duration: 0.8 });
            return;
          }
          const a = local(main.anchor), d = a.w, cx = a.x + d / 2, cy = a.y + d / 2;
          const p1 = local(optWeek.anchor), qx = p1.x + p1.w / 2, qy = p1.y + p1.h / 2;
          const P = { x: cx - d * 1.5, y: cy - d * 1.25 };
          const go = (x, y, dur, ease) => ({ x, y, duration: dur, ease: ease || "sine.inOut" });
          gsap.set(ghost, { autoAlpha: 1 });
          tour = gsap.timeline({ repeat: -1, repeatDelay: 0.3, delay: 0.35, onUpdate: () => { gsap.set(ghost, { x: P.x - 2, y: P.y - 1 }); route(P.x, P.y); } })
            .set(P, { x: cx - d * 1.5, y: cy - d * 1.25 })
            .to(P, go(cx - d * 0.24, cy - d * 0.2, 0.9))
            .to(P, go(cx + d * 0.28, cy - d * 0.08, 0.7))
            .to(P, go(cx + d * 0.06, cy + d * 0.3, 0.6))
            .call(() => main.toggle(false))
            .to(P, go(cx - d * 0.2, cy + d * 0.1, 0.7), "+=0.35")
            .to(P, go(cx - d * 1.3, cy - d * 0.9, 0.55, "power2.in"), "+=0.1")
            .to(P, go(qx - p1.w * 0.8, qy + p1.h * 2.2, 0.8), "+=0.9")
            .to(P, go(qx - p1.w * 0.25, qy - p1.h * 0.15, 0.6))
            .to(P, go(qx + p1.w * 0.28, qy + p1.h * 0.2, 0.7))
            .to(P, go(qx + p1.w * 0.9, qy + p1.h * 2, 0.5, "power2.in"))
            .to(P, go(cx + d * 0.1, cy + d * 0.05, 1.0), "+=0.8")
            .call(() => main.toggle(false), null, "+=0.35")
            .to(P, go(cx + d * 1.4, cy - d * 1.1, 0.6, "power2.in"), "+=0.5")
            .to(P, go(cx - d * 1.5, cy - d * 1.25, 0.01), "+=1.1");
        },
        destroy() {
          if (tour) tour.kill();
          ro.disconnect();
          gsap.killTweensOf([...tweened]);
        },
      };
    },
  });
})();
