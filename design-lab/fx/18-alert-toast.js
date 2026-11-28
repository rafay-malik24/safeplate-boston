/* 18 Alert toast · after Virgil Pana's "Expandable Notification Toast with timer" (REF-SF5, Dribbble 2025).
   Inside the device screen a calm alert ("New result for a place you follow" + status sticker + date)
   springs in (scale 0.5 → 1, ζ ≈ 0.58, ω ≈ 38 rad/s: ~11 % overshoot), expands on the arrow with the
   measured spring (stiffness 380 / damping 23, ζ ≈ 0.59: 9.8 % overshoot at 200 ms, height ≈ ×3.3)
   while the body fades in late, collapses on a firmer spring (ζ ≈ 0.71), and closes with an ease-in
   slide to the right (300 ms, easeInCubic). A 15 s auto-dismiss draws a progress line; "Click to stop"
   folds the timer row away in 166 ms. The timer pauses on hover/focus (WCAG 2.2.1), the region is
   aria-live polite. Height changes are clip-path + transform only (no layout animation). Places come
   from the canonical roster: the alert is the most recent non-pass with a neutral name, the list is a
   seeded pick. Reduced motion: the alert rests collapsed, without a timer; every change is instant.
   Written from scratch. */
(function () {
  "use strict";
  const h = LAB.h;

  /* analytic damped spring (mass 1) → a GSAP ease over its 0.1 % settle time */
  function spring(k, c) {
    const w = Math.sqrt(k), z = c / (2 * w), r = Math.sqrt(1 - z * z), wd = w * r;
    const dur = Math.log(1000 / r) / (z * w);
    const ease = (p) => (p >= 1 ? 1 : 1 - Math.exp(-z * w * p * dur) * (Math.cos(wd * p * dur) + (z / r) * Math.sin(wd * p * dur)));
    return { dur, ease, z, w };
  }
  const ENTER = spring(1480, 45);    // ζ 0.58, ω 38.5 rad/s: 10.7 % overshoot ≈ 85 ms after start
  const EXPAND = spring(380, 23);    // ζ 0.59, ω 19.5 rad/s: 9.8 % overshoot at 200 ms
  const COLLAPSE = spring(380, 27.7); // ζ 0.71: 4.2 % overshoot
  const CLOSE = { dur: 0.3, ease: CustomEase.get("fx18-in") || CustomEase.create("fx18-in", "M0,0 C0.32,0 0.67,0 1,1") };
  const STOP = 0.166;                // s: timer row folds away
  const TIMER = 15;                  // s: auto-dismiss
  const RADIUS = 18;

  const WORD = { pass: "Pass", conditional: "Conditional", fail: "Fail" };
  /* Roster picks by rule (same facts as every other effect): the alert is the most recently inspected
     non-pass with a neutral name; the followed list adds six places from a seeded pick, newest first. */
  const NEUTRAL = /\s(Diner|Grill|Market|Café|Tea Room)$/;
  function pickPlaces() {
    const recent = (a, b) => (a.inspected < b.inspected ? 1 : a.inspected > b.inspected ? -1 : 0);
    const alert = LAB.mock.places(360).filter((p) => p.result !== "pass" && NEUTRAL.test(p.name)).sort(recent)[0];
    const others = LAB.mock.places(24, 1805).filter((p) => p.id !== alert.id).slice(0, 6);
    return { alert, followed: [alert].concat(others).sort(recent) };
  }
  /* the darker of --bg / --ink: the toast's shadow stays a shadow in light palettes too */
  function darkToken(el) {
    const cs = getComputedStyle(el);
    const lum = (v) => {
      const m = /^#?([0-9a-f]{6})$/i.exec(String(v).trim());
      if (!m) return 0.5;
      const n = parseInt(m[1], 16);
      const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; });
      return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    };
    return lum(cs.getPropertyValue("--bg")) <= lum(cs.getPropertyValue("--ink")) ? "var(--bg)" : "var(--ink)";
  }

  const CSS = `
.fx18{position:relative;min-height:calc(var(--stage-h) * 1.3);background:var(--bg);color:var(--ink);container-type:inline-size;--shade:var(--bg)}
.fx18 button{-webkit-tap-highlight-color:transparent}
.fx18-nav{position:fixed;top:0;left:0;right:0;z-index:2;height:60px;display:flex;align-items:center;gap:20px;padding:0 clamp(16px,3cqw,32px);background:var(--bg);border-bottom:1px solid var(--line)}
.fx18-brand{font-size:21px;margin-right:auto}
.fx18-links{display:flex;gap:22px;font-size:14px;color:var(--muted)}
.fx18-links span[aria-current]{color:var(--ink);text-decoration:underline;text-underline-offset:6px;text-decoration-thickness:1.5px}
.fx18-bell{position:relative;display:grid;place-items:center;width:44px;height:44px;border-radius:50%;border:1px solid var(--line-strong);color:var(--ink)}
.fx18-bell .lab-icon{width:20px;height:20px}
.fx18-bell i{position:absolute;top:9px;right:10px;width:9px;height:9px;border-radius:50%;background:var(--accent-text);box-shadow:0 0 0 2px var(--bg);transform:scale(0)}
.fx18-page{display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr);gap:clamp(28px,5cqw,72px);align-items:start;padding:clamp(92px,11cqw,128px) clamp(16px,3cqw,32px) 48px}
.fx18-intro{display:grid;gap:16px;justify-items:start}
.fx18-intro .lab-label:first-child{color:var(--ink)}
.fx18-head{margin:0;font-size:clamp(2rem,4.6cqw,3.6rem);max-width:10ch}
.fx18-line{margin:0;color:var(--muted);max-width:32ch;font-size:15px;line-height:1.45}
.fx18-send{margin-top:8px}
.fx18-send[disabled]{opacity:.45;cursor:default}
.fx18-list{list-style:none;margin:0;padding:0;border-top:1px solid var(--line)}
.fx18-row{position:relative;display:flex;justify-content:space-between;align-items:center;gap:10px 16px;flex-wrap:wrap;padding:18px 4px;border-bottom:1px solid var(--line);outline:none}
.fx18-row::before{content:"";position:absolute;inset:2px -10px;border-radius:12px;background:var(--surface-2);opacity:0;z-index:-1;transition:opacity .6s}
.fx18-row.is-lit::before{opacity:1}
.fx18-row:focus-visible{box-shadow:inset 0 0 0 3px var(--focus);border-radius:8px}
.fx18-who{display:grid;gap:3px;min-width:0}
.fx18-who strong{font-weight:650;font-size:16px;display:flex;align-items:center;gap:10px}
.fx18-new{font-family:var(--font-mono);font-size:10.5px;font-weight:400;letter-spacing:.08em;text-transform:uppercase;padding:2px 7px;border-radius:999px;background:var(--lime);color:var(--on-lime)}
.fx18-region{position:fixed;right:clamp(12px,2cqw,24px);bottom:clamp(12px,2cqw,24px);z-index:4;width:min(460px,calc(100% - 24px));pointer-events:none}
.fx18.is-preview.is-wide .fx18-region{transform:scale(1.45);transform-origin:100% 100%}
.fx18-t{position:relative;pointer-events:auto;will-change:transform;visibility:hidden;filter:drop-shadow(0 18px 30px color-mix(in srgb,var(--shade) 55%,transparent)) drop-shadow(0 3px 8px color-mix(in srgb,var(--shade) 35%,transparent))}
.fx18-clip{position:relative;background:var(--line-strong)}
.fx18-fill{position:absolute;inset:0;background:var(--surface-2)}
.fx18-slack{height:var(--slack,40px)}
.fx18-head2{position:relative;z-index:2;display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:start;gap:0 12px;padding:14px 6px 14px 16px;will-change:transform}
.fx18-btns{display:flex}
.fx18-disc{display:grid;place-items:center;width:36px;height:36px;margin-top:2px;border-radius:50%;background:var(--lime);color:var(--on-lime)}
.fx18-disc .lab-icon{width:19px;height:19px}
.fx18-txt{display:grid;grid-template-columns:minmax(0,1fr);gap:7px;min-width:0;padding-top:2px}
.fx18-title{margin:0;font-size:15px;font-weight:650;line-height:1.3;color:var(--ink);text-wrap:balance}
.fx18-meta{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;font-size:13px;color:var(--muted)}
.fx18-ib{display:grid;place-items:center;width:44px;height:44px;margin:-4px 0;padding:0;border:0;border-radius:50%;background:none;color:var(--ink);cursor:pointer}
.fx18-ib:hover{background:var(--surface)}
.fx18-ib .lab-icon{width:18px;height:18px}
.fx18-tg{position:relative;width:18px;height:18px}
.fx18-tg .lab-icon{position:absolute;inset:0}
.fx18-body{position:relative;z-index:1;display:grid;gap:16px;padding:0 18px 20px 64px}
.fx18-body p{margin:0;font-size:14px;line-height:1.5;color:var(--ink);max-width:31ch}
.fx18-facts{display:flex;flex-wrap:wrap;gap:12px 26px;align-items:flex-end;padding:12px 0 0;border-top:1px solid var(--line)}
.fx18-fact{display:grid;gap:6px}
.fx18-fact b{font-family:var(--font-mono);font-weight:400;font-size:20px;line-height:1}
.fx18-fact b.is-text{font-size:13px;line-height:20px;color:var(--muted)}
.fx18-actions{display:flex;flex-wrap:wrap;gap:8px}
.fx18-actions .btn{min-height:44px;font-size:14px}
.fx18-foot{position:relative;display:flex;align-items:center;flex-wrap:wrap;gap:2px 10px;padding:9px 16px 12px;border-top:1px solid var(--line);font-size:12.5px;color:var(--muted)}
.fx18-foot b{font-family:var(--font-mono);font-weight:400;color:var(--ink);font-variant-numeric:tabular-nums}
.fx18-stop{min-height:44px;padding:0 6px;margin:-12px 0;border:0;background:none;color:var(--ink);font-size:12.5px;font-weight:650;text-decoration:underline;text-underline-offset:3px;cursor:pointer}
.fx18-prog{position:absolute;left:0;right:0;bottom:0;height:2px;background:var(--accent-text);transform:scaleX(0);transform-origin:0 50%}
@container (max-width: 699px){
  .fx18-page{grid-template-columns:1fr;padding-top:84px;gap:28px}
  .fx18-intro{position:static}
  .fx18-links{display:none}
  .fx18-head{font-size:clamp(1.9rem,9cqw,2.6rem)}
  .fx18-region{left:10px;right:10px;bottom:10px;width:auto}
  .fx18-body{padding-left:16px}
}
`;

  LAB.register({
    id: "18",
    slug: "alert-toast",
    name: "Alert toast",
    category: "transition",
    idea: 5,
    inspiredBy: {
      site: "Expandable Notification Toast with timer (Dribbble)", designer: "Virgil Pana", year: 2025,
      url: "https://dribbble.com/shots/25882999-Expandable-Notification-Toast-with-timer-for-Saas-App-Dashboard",
      effect: "a toast springs in, expands on the chevron with a springy height change and a late body fade, counts down 15 s with a progress line, folds its timer row on 'Click to stop', and slides out right on close",
      measured: "entrance spring ζ ≈ 0.58, ω ≈ 38 rad/s (≈ 10.8 % overshoot); expand spring 9.8 % overshoot at 200 ms, ζ ≈ 0.59 (stiffness ≈ 380, damping ≈ 23), height × 3.4, body fades in ≈ 400 ms after the click; collapse ζ ≈ 0.71 (4.2 % overshoot); timer row folds in 166 ms; close ease-in ≈ easeInCubic, ≈ 300 ms, ≈ 0.9 card widths to the right; 15 s auto-dismiss",
    },
    scroll: false,
    frame: "device",
    height: 1.3,
    mount(root, ctx) {
      const reduced = ctx.reducedMotion;
      const preview = ctx.mode === "preview";
      const coarse = matchMedia("(pointer: coarse)").matches;
      const idea = LAB.copy.ideas[5];
      const { alert: ALERT, followed: FOLLOWED } = pickPlaces();

      /* ---------- the page behind: Following ---------- */
      const dot = h("i");
      const nav = h("header", { class: "fx18-nav" },
        h("span", { class: "fx18-brand lab-display" }, "SafePlate"),
        h("nav", { class: "fx18-links", "aria-label": "Mock site" }, h("span", null, "Nearby"), h("span", null, "Insights"), h("span", { "aria-current": "page" }, "Following")),
        h("span", { class: "fx18-bell", role: "img", "aria-label": "Alerts" }, LAB.icon("bell"), dot));
      const rows = FOLLOWED.map((p) => {
        const sticker = h("span", null, LAB.status(p.result, p.inspected, { size: "sm" }));
        const name = h("strong", null, p.name);
        const row = h("li", { class: "fx18-row", tabindex: p.id === ALERT.id ? "-1" : null }, h("div", { class: "fx18-who" }, name, h("span", { class: "lab-label" }, p.neighborhood)), sticker);
        return { p, row, sticker, name };
      });
      const hot = rows.find((r) => r.p.id === ALERT.id);
      const send = h("button", { type: "button", class: "btn fx18-send" }, LAB.icon("bell"), "Send a test alert");
      const page = h("div", { class: "fx18-page" },
        h("div", { class: "fx18-intro" },
          h("p", { class: "lab-label" }, "Following · " + FOLLOWED.length + " places"),
          h("h3", { class: "fx18-head lab-display" }, idea.headline),
          h("p", { class: "fx18-line" }, idea.line),
          send),
        h("ul", { class: "fx18-list", "aria-label": "Places you follow" }, rows.map((r) => r.row)));

      /* ---------- the toast ---------- */
      const plus = LAB.icon("plus"), minus = LAB.icon("minus");
      const toggle = h("button", { type: "button", class: "fx18-ib", "aria-expanded": "false", "aria-label": "Show details" }, h("span", { class: "fx18-tg" }, plus, minus));
      const closeB = h("button", { type: "button", class: "fx18-ib", "aria-label": "Close alert" }, LAB.icon("close"));
      const head = h("div", { class: "fx18-head2" },
        h("span", { class: "fx18-disc", "aria-hidden": "true" }, LAB.icon("bell")),
        h("div", { class: "fx18-txt" },
          h("p", { class: "fx18-title" }, "New result for a place you follow"),
          h("div", { class: "fx18-meta" }, h("span", null, ALERT.name), LAB.status(ALERT.result, ALERT.inspected, { size: "sm" }))),
        h("div", { class: "fx18-btns" }, toggle, closeB));
      const seeB = h("button", { type: "button", class: "btn btn--lime" }, "See the inspection");
      const okB = h("button", { type: "button", class: "btn" }, "Okay");
      const body = h("div", { class: "fx18-body", id: "fx18-body-" + (preview ? "pv" : "full") },
        h("p", null, "The City published a new inspection for " + ALERT.name + " in " + ALERT.neighborhood + "."),
        h("div", { class: "fx18-facts" },
          h("div", { class: "fx18-fact" }, h("span", { class: "lab-label" }, "Violations"), h("b", null, String(ALERT.violations))),
          h("div", { class: "fx18-fact" }, h("span", { class: "lab-label" }, "Critical"), h("b", null, String(ALERT.critical))),
          h("div", { class: "fx18-fact" }, h("span", { class: "lab-label" }, "Re-inspection"), h("b", { class: "is-text" }, "Not yet published"))),
        h("div", { class: "fx18-actions" }, seeB, okB));
      toggle.setAttribute("aria-controls", body.id);
      const secs = h("b", null, String(TIMER));
      const stopB = h("button", { type: "button", class: "fx18-stop", "aria-label": "Stop the timer. This alert closes on its own in " + TIMER + " seconds." }, coarse ? "Tap to stop" : "Click to stop");
      const prog = h("span", { class: "fx18-prog", "aria-hidden": "true" });
      const foot = h("div", { class: "fx18-foot" },
        reduced ? h("span", null, "Stays until you close it.") : [h("span", { "aria-hidden": "true" }, "Closes in ", secs, " s."), stopB, prog]);
      const fill = h("div", { class: "fx18-fill", "aria-hidden": "true" });
      const slack = h("div", { class: "fx18-slack", "aria-hidden": "true" });
      const clip = h("div", { class: "fx18-clip" }, fill, slack, head, body, foot);
      const toast = h("div", { class: "fx18-t", role: "group", "aria-label": "Alert" }, clip);
      const live = h("p", { class: "sr-only", "aria-live": "polite" });
      const region = h("div", { class: "fx18-region", role: "region", "aria-label": "Notifications" }, live, toast);

      const wrap = h("div", { class: "fx18" + (preview ? " is-preview" : "") }, h("style", null, CSS), nav, page, region);
      root.append(wrap);
      wrap.classList.toggle("is-wide", wrap.clientWidth >= 900);
      wrap.style.setProperty("--shade", darkToken(wrap));
      const narrow = () => wrap.clientWidth < 700;
      // phones: an open alert covers copy, so the page steps back behind it (reads as a layer)
      function dim(on) {
        const o = on && narrow() ? 0.32 : 1;
        if (reduced) gsap.set(page, { opacity: o });
        else ctx.add(() => gsap.to(page, { opacity: o, duration: 0.25, ease: "power1.out", overwrite: "auto" }));
      }

      /* ---------- geometry: clip + transforms only ---------- */
      const st = { open: 0, foot: 1 };
      let bodyH = 0, footH = 0, S = 0, full = 0;
      let shown = false, expanded = false, stopped = false;
      function measure() {
        bodyH = body.offsetHeight;
        footH = foot.offsetHeight;
        S = Math.ceil(bodyH * 0.14) + 2;          // room for the expand overshoot (9.8 %)
        toast.style.setProperty("--slack", S + "px");
        full = toast.offsetHeight;
      }
      function draw() {
        const o = st.open;
        const D = bodyH * (1 - o);                 // how far the head sits below its open position
        const B = footH * (1 - st.foot);           // timer row folded away
        const T = S + D;                           // visible top edge
        const hd = Math.min(bodyH, D);             // the head never sinks into the timer row
        clip.style.clipPath = "inset(" + T.toFixed(2) + "px 0 " + B.toFixed(2) + "px 0 round " + RADIUS + "px)";
        fill.style.clipPath = "inset(" + (T + 1).toFixed(2) + "px 1px " + (B + 1).toFixed(2) + "px 1px round " + (RADIUS - 1) + "px)";
        head.style.transform = "translate3d(0," + hd.toFixed(2) + "px,0)";
        const q = Math.max(0, Math.min(1, o));
        plus.style.transform = "rotate(" + (90 * o).toFixed(1) + "deg)";
        plus.style.opacity = String(1 - q);
        minus.style.transform = "rotate(" + (90 * o - 90).toFixed(1) + "deg)";
        minus.style.opacity = String(q);
        gsap.set(toast, { y: B });
        return { T, B };
      }
      function origin() {
        const T = S + bodyH * (1 - st.open), B = footH * (1 - st.foot);
        toast.style.transformOrigin = "50% " + ((T + full - B) / 2).toFixed(1) + "px";
      }

      /* ---------- timer ---------- */
      const t = { v: 0 };
      let timer = null, hovering = false;
      function startTimer() {
        if (reduced) return;
        t.v = 0; secs.textContent = String(TIMER); prog.style.transform = "scaleX(0)";
        ctx.add(() => {
          if (timer) timer.kill();
          timer = gsap.to(t, { v: 1, duration: TIMER, ease: "none", onUpdate: () => {
            prog.style.transform = "scaleX(" + t.v.toFixed(4) + ")";
            const left = String(Math.max(1, Math.ceil(TIMER * (1 - t.v) - 1e-6)));
            if (secs.textContent !== left) secs.textContent = left;
          }, onComplete: () => close() });
          if (hovering) timer.pause();
        });
      }
      const hold = (on) => { hovering = on; if (timer && !stopped) { if (on) timer.pause(); else timer.resume(); } };
      toast.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") hold(true); });
      toast.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse" && !toast.contains(document.activeElement)) hold(false); });
      toast.addEventListener("focusin", () => hold(true));
      toast.addEventListener("focusout", (e) => { if (!toast.contains(e.relatedTarget) && !toast.matches(":hover")) hold(false); });

      /* ---------- actions ---------- */
      function markNew(on) {
        const tag = hot.name.querySelector(".fx18-new");
        if (on && !tag) hot.name.append(h("span", { class: "fx18-new" }, "New"));
        if (!on && tag) tag.remove();
        gsap.set(dot, { scale: on ? 1 : 0 });
      }
      function show() {
        if (shown) return;
        shown = true; expanded = false; stopped = false;
        st.open = expanded ? 1 : 0; st.foot = 1;
        toggle.setAttribute("aria-expanded", String(expanded));
        toggle.setAttribute("aria-label", expanded ? "Hide details" : "Show details");
        gsap.set(body, { autoAlpha: expanded ? 1 : 0 });
        gsap.set(foot, { autoAlpha: 1 });
        send.disabled = true;
        markNew(true);
        measure(); draw(); origin();
        live.textContent = "New result for a place you follow: " + ALERT.name + ", " + ALERT.neighborhood + ". " + WORD[ALERT.result] + ", inspected " + LAB.formatDate(ALERT.inspected) + ".";
        if (reduced) { gsap.set(toast, { autoAlpha: 1, x: 0, scale: 1 }); return; }
        ctx.add(() => {
          gsap.killTweensOf(toast);
          gsap.fromTo(toast, { autoAlpha: 0, scale: 0.5, x: 0 }, { scale: 1, duration: ENTER.dur, ease: ENTER.ease });
          gsap.to(toast, { autoAlpha: 1, duration: 0.1, ease: "power1.out" });
          if (!coarse || preview) gsap.fromTo(dot, { scale: 0 }, { scale: 1, duration: ENTER.dur, ease: ENTER.ease, delay: 0.05 });
        });
        startTimer();
      }
      function setOpen(on) {
        if (!shown) return;
        expanded = on;
        toggle.setAttribute("aria-expanded", String(on));
        toggle.setAttribute("aria-label", on ? "Hide details" : "Show details");
        dim(on);
        if (reduced) { st.open = on ? 1 : 0; gsap.set(body, { autoAlpha: on ? 1 : 0 }); draw(); return; }
        const sp = on ? EXPAND : COLLAPSE;
        ctx.add(() => {
          gsap.to(st, { open: on ? 1 : 0, duration: sp.dur, ease: sp.ease, overwrite: "auto", onUpdate: draw });
          if (on) gsap.fromTo(body, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.25, delay: 0.15, ease: "power2.out", overwrite: "auto" });
          else gsap.to(body, { autoAlpha: 0, y: 4, duration: 0.1, ease: "power1.in", overwrite: "auto" });
        });
      }
      function stop() {
        if (stopped || !shown) return;
        stopped = true;
        if (timer) timer.kill();
        timer = null;
        if (toast.contains(document.activeElement)) closeB.focus({ preventScroll: true });
        ctx.add(() => {
          gsap.to(foot, { autoAlpha: 0, duration: STOP * 0.6, ease: "power1.out" });
          gsap.to(st, { foot: 0, duration: STOP, ease: "power2.inOut", onUpdate: draw });
        });
      }
      function close(then) {
        if (!shown) return;
        shown = false;
        if (timer) timer.kill();
        timer = null;
        const hadFocus = toast.contains(document.activeElement);
        send.disabled = false;
        dim(false);
        if (hadFocus) send.focus({ preventScroll: true });
        if (reduced) { gsap.set(toast, { autoAlpha: 0 }); if (then) then(); return; }
        const dx = toast.offsetWidth + region.offsetLeft * 0 + 48;
        ctx.add(() => {
          gsap.to(toast, { x: dx, duration: CLOSE.dur, ease: CLOSE.ease, overwrite: "auto", onComplete: () => { gsap.set(toast, { autoAlpha: 0, x: 0 }); if (then) then(); } });
        });
      }

      toggle.addEventListener("click", () => setOpen(!expanded));
      closeB.addEventListener("click", () => close());
      okB.addEventListener("click", () => close());
      stopB.addEventListener("click", stop);
      seeB.addEventListener("click", () => close(() => {
        hot.row.classList.add("is-lit");
        hot.row.focus({ preventScroll: true });
        ctx.add(() => gsap.delayedCall(1.6, () => hot.row.classList.remove("is-lit")));
      }));
      toast.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); close(); } });
      send.addEventListener("click", () => { markNew(false); show(); });

      const ro = new ResizeObserver(() => { if (!shown) return; measure(); draw(); origin(); });
      ro.observe(toast);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!ctx.signal.aborted && shown) { measure(); draw(); origin(); } });

      // initial: the alert hasn't arrived yet
      markNew(false);
      gsap.set(toast, { autoAlpha: 0 });
      measure(); draw();

      if (reduced) {
        show();
        return { destroy() { ro.disconnect(); } };
      }

      // full: the alert arrives once the screen is in view
      let arrived = false;
      const io = new IntersectionObserver((en) => {
        if (!arrived && !preview && en.some((e) => e.intersectionRatio >= 0.5)) { arrived = true; ctx.add(() => gsap.delayedCall(0.6, show)); }
      }, { threshold: [0, 0.5] });
      io.observe(root);

      let demo = null;
      function reset() {
        if (timer) timer.kill();
        timer = null;
        gsap.killTweensOf([toast, st, body, foot, page]);
        gsap.set(page, { opacity: 1 });
        shown = false; expanded = false; stopped = false;
        st.open = 0; st.foot = 1;
        gsap.set(toast, { autoAlpha: 0, x: 0, scale: 1 });
        gsap.set(foot, { autoAlpha: 1 });
        markNew(false);
        send.disabled = false;
        measure(); draw();
      }
      return {
        play() {
          // preview: the reference's sequence on a loop: in, expand, collapse, stop the timer, close
          const seq = [[0.35, show], [1.5, () => setOpen(true)], [1.7, () => setOpen(false)], [1.2, stop], [1.1, () => close()], [1.0, () => reset()]];
          let i = 0;
          const next = () => { const [wait, fn] = seq[i % seq.length]; demo = gsap.delayedCall(wait, () => { fn(); i++; next(); }); };
          ctx.add(next);
        },
        replay() {
          arrived = true;
          reset();
          ctx.add(() => gsap.delayedCall(0.4, show));
        },
        destroy() { io.disconnect(); ro.disconnect(); if (demo) demo.kill(); if (timer) timer.kill(); },
      };
    },
  });
})();
