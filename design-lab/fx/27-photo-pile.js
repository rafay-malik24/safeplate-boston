/* 27 Photo pile · after Telescope's closing scene (REF-E08, Awwwards Site of the Day 2025).
   Kitchen moments (the things an inspector checks) pile up under the pointer and trail it on a
   time-based exponential lag: each photo eases toward its slot with τ between 190 and 250 ms
   (centroid ≈ 220 ms, no overshoot, frame-rate independent), so the pile smears a little while it
   moves and closes up again at rest. Every ~7.5 % of the stage width of pointer travel a new photo
   lands on top; older ones step back (shrink, then fade) and leave after twelve. Small dust squares
   ride along, as in the reference. The pile never covers the heading, caption or hint: its target and
   every photo are pushed out of those boxes, and it stays inside the stage. The caption names what an
   inspector checks in the photo on top. Touch: drag sideways or tap; previews follow an idle path.
   Reduced motion: a still pile, no follow. Written from scratch; photos are the lab's own set. */
(function () {
  "use strict";
  const h = LAB.h;

  const TAU = [0.19, 0.25];   // s: per-photo time constants (REF-E08 pile centroid τ ≈ 215–225 ms)
  const MAX = 12;             // photos alive in the pile
  const APPEAR = 0.32;        // s
  const LEAVE = 0.45;         // s
  const PHOTOS = [
    ["handwash-steel-sink", "Hand sinks stocked with soap and towels"],
    ["thermometer-in-pot", "Hot food held at 135 °F or above"],
    ["gloved-hands-prep", "No bare hands on ready-to-eat food"],
    ["canisters-labeled", "Containers labeled and dated"],
    ["salad-blue-bowl", "Cold food held at 41 °F or below"],
    ["ladles-steel-rack", "Utensils cleaned and sanitized"],
    ["oysters-on-ice", "Shellfish tags kept for 90 days"],
    ["eggs-carton-grid", "Food from approved sources"],
    ["basil-leaves", "Produce washed before prep"],
    ["croissants-baking-sheet", "Baked goods covered on display"],
    ["clam-chowder", "Leftovers reheated to 165 °F"],
    ["spice-tin", "Dry goods stored covered"],
    ["bell-peppers-market", "Raw and ready-to-eat food kept apart"],
    ["sourdough-crumb", "Food stored off the floor"],
  ];

  const CSS = `
.pp{position:relative;height:var(--stage-h);min-height:520px;overflow:clip;background:var(--bg);color:var(--ink);touch-action:pan-y;container-type:inline-size}
.pp-field{position:absolute;inset:0;z-index:1;pointer-events:none}
.pp-item{position:absolute;left:0;top:0;overflow:hidden;border-radius:3px;background:var(--surface-2);will-change:transform,opacity;transform-origin:50% 50%}
.pp-item img{width:100%;height:100%;object-fit:cover;display:block}
.pp-dust{position:absolute;left:0;top:0;background:var(--muted);will-change:transform,opacity}
.pp-head{position:absolute;z-index:2;left:var(--gutter);top:clamp(28px,4.2cqw,60px);display:grid;gap:clamp(12px,1.4cqw,18px);justify-items:start;max-width:min(36rem,calc(100% - 2 * var(--gutter)))}
.pp-head .lab-label{display:flex;align-items:center;gap:8px;color:var(--ink)}
.pp-head .lab-label .lab-icon{width:16px;height:16px}
.pp-h{margin:0;font-size:clamp(40px,6cqw,92px);text-wrap:balance}
.pp-line{margin:0;color:var(--muted);font-size:clamp(15px,1.2cqw,17px);line-height:1.45;max-width:30ch}
.pp-cap{position:absolute;z-index:2;left:var(--gutter);bottom:clamp(22px,3cqw,44px);display:grid;gap:8px;max-width:min(26rem,calc(100% - 2 * var(--gutter)))}
.pp-cap-t{display:block;font-size:clamp(17px,1.5cqw,22px);line-height:1.25;font-weight:600;color:var(--ink);min-height:1.25em}
.pp-hint{position:absolute;z-index:2;right:var(--gutter);bottom:clamp(22px,3cqw,44px);display:flex;align-items:center;gap:10px;margin:0}
.pp-hint[hidden]{display:none}
.pp-hint i{display:block;width:8px;height:8px;border-radius:50%;background:var(--lime)}
.pp.is-narrow .pp-h{font-size:clamp(38px,12cqw,52px)}
.pp.is-narrow .pp-hint{right:auto;left:var(--gutter);bottom:auto;top:var(--pp-hint-top,auto)}
`;

  LAB.register({
    id: "27",
    slug: "photo-pile",
    name: "Photo pile",
    category: "cursor",
    idea: 1,
    inspiredBy: {
      site: "Telescope", designer: "Louis Paquet, KOKI-KIKO, Adrien Vanderpotte, Kim Levan, Alaa Mendili", award: "Awwwards Site of the Day + Developer Award", year: 2025,
      url: "https://telescope.fyi/",
      effect: "a compact pile of photos trails the pointer on a smoothed lag, new photos landing on top as it moves; it stays put when the pointer rests",
      measured: "first-order exponential follow, τ ≈ 215–225 ms (t50 ≈ 150 ms, t90 ≈ 490 ms, no overshoot), time-based rather than per-frame; pile ≈ 330–380 px across at 1440 with photos ≈ 60–190 px; persists at rest; drifts on its own on phones (per-photo timings were not measured, so ours are our own)",
    },
    scroll: false,
    frame: "page",
    height: 1,
    mount(root, ctx) {
      const reduced = ctx.reducedMotion;
      const preview = ctx.mode === "preview";
      const fine = !preview && matchMedia("(hover: hover) and (pointer: fine)").matches;
      const idea = LAB.copy.ideas[1];
      const rnd = LAB.mock.rng(27);
      const photos = PHOTOS.filter(([id]) => LAB.media[id]).map(([id, check]) => {
        const m = LAB.media[id];
        const src = LAB.media.url(id, 480);
        if (!reduced) { const pre = new Image(); pre.decoding = "async"; pre.src = src; }
        return { id, check, src, aspect: Math.min(1.5, Math.max(0.66, m.w / m.h)) };
      });

      /* ---------------- DOM ---------------- */
      const field = h("div", { class: "pp-field", "aria-hidden": "true" });
      const capT = h("span", { class: "pp-cap-t" });
      const cap = h("p", { class: "pp-cap" }, h("span", { class: "lab-label" }, "What inspectors check"), capT);
      const hint = h("p", { class: "lab-label pp-hint", "aria-hidden": "true" }, h("i"), fine ? "Move to look inside" : "Drag sideways or tap");
      const head = h("div", { class: "pp-head" },
        h("p", { class: "lab-label" }, LAB.icon("kitchen"), idea.short),
        h("h3", { class: "lab-display pp-h" }, idea.headline),
        h("p", { class: "pp-line" }, idea.line));
      const screen = h("div", { class: "pp" }, field, head, cap, hint);
      if (reduced || preview) hint.hidden = true;
      root.append(h("style", null, CSS), screen);

      /* ---------------- geometry ---------------- */
      let W = 1, H = 1, B = 100, STEP = 100, narrow = false, boxes = [];
      const k = () => ctx.scale || 1;
      function rel(el) {
        const s = screen.getBoundingClientRect(), r = el.getBoundingClientRect();
        return { l: (r.left - s.left) / k(), t: (r.top - s.top) / k(), r: (r.right - s.left) / k(), b: (r.bottom - s.top) / k() };
      }
      function measure() {
        W = screen.clientWidth || 1; H = screen.clientHeight || 1;
        narrow = W < 720;
        screen.classList.toggle("is-narrow", narrow);
        if (narrow) { const hb = rel(head); screen.style.setProperty("--pp-hint-top", Math.round(hb.b + 18) + "px"); }
        B = Math.max(96, Math.min(176, W * 0.112));     // 161 px at 1440: photos ≈ 90–200 px, pile ≈ 340–380 px
        STEP = Math.max(46, W * 0.075);
        const pad = 14;
        boxes = [head, cap].concat(hint.hidden ? [] : [hint]).map(rel).map((b) => ({ l: b.l - pad, t: b.t - pad, r: b.r + pad, b: b.b + pad }));
      }
      const R = () => B * 1.25;
      /* push a point (radius r) out of the chrome boxes and keep it inside the stage */
      function clampPt(x, y, rx, ry) {
        const m = 8;
        const fit = () => {
          x = W < 2 * (rx + m) ? W / 2 : Math.min(Math.max(x, rx + m), W - rx - m);
          y = H < 2 * (ry + m) ? H / 2 : Math.min(Math.max(y, ry + m), H - ry - m);
        };
        fit();
        for (let pass = 0; pass < 3; pass++) {
          for (const b of boxes) {
            const l = b.l - rx, r = b.r + rx, t = b.t - ry, bt = b.b + ry;
            if (x <= l || x >= r || y <= t || y >= bt) continue;
            const opts = [
              { d: x - l, x: l, y }, { d: r - x, x: r, y },
              { d: y - t, x, y: t }, { d: bt - y, x, y: bt },
            ].filter((o) => o.x >= rx + m - 0.5 && o.x <= W - rx - m + 0.5 && o.y >= ry + m - 0.5 && o.y <= H - ry - m + 0.5).sort((a, c) => a.d - c.d);
            if (opts.length) { x = opts[0].x; y = opts[0].y; }
          }
          fit();
        }
        return { x, y };
      }

      /* ---------------- the pile ---------------- */
      const items = [];       // photos + dust, newest last
      const T = { x: 0, y: 0 };
      let cursor = 0, z = 1, spawns = 0, travel = 0, last = 0, raf = 0, capAt = 0, pendingCap = null;
      const easeOut = (t) => 1 - Math.pow(1 - t, 3);

      function spawn(now, still) {
        const p = photos[cursor++ % photos.length];
        const f = 0.55 + rnd() * 0.7, sq = Math.sqrt(p.aspect);
        const w = Math.round(B * f * sq), hh = Math.round((B * f) / sq);
        const a = rnd() * Math.PI * 2, r = B * (0.12 + rnd() * 0.5);
        const img = h("img", { src: p.src, alt: "", draggable: "false", decoding: "async" });
        const el = h("div", { class: "pp-item", style: { width: w + "px", height: hh + "px", zIndex: String(z++) } }, img);
        field.append(el);
        const it = { el, kind: "photo", w, h: hh, ox: Math.cos(a) * r, oy: Math.sin(a) * r * 0.85, tau: TAU[0] + rnd() * (TAU[1] - TAU[0]), born: still ? -1e9 : now, dying: 0, s: still ? 1 : 0.6, o: still ? 1 : 0 };
        const start = clampPt(T.x + it.ox, T.y + it.oy, w / 2, hh / 2);
        it.x = start.x; it.y = start.y;
        items.push(it);
        if (++spawns % 3 === 0) {
          const d = Math.round(4 + rnd() * 6), da = rnd() * Math.PI * 2, dr = B * (0.85 + rnd() * 0.45);
          const del = h("div", { class: "pp-dust", style: { width: d + "px", height: d + "px", zIndex: String(z++) } });
          field.append(del);
          const dust = { el: del, kind: "dust", w: d, h: d, ox: Math.cos(da) * dr, oy: Math.sin(da) * dr * 0.8, tau: TAU[1] + rnd() * 0.05, born: still ? -1e9 : now, dying: 0, s: 1, o: still ? 1 : 0 };
          const ds = clampPt(T.x + dust.ox, T.y + dust.oy, d, d);
          dust.x = ds.x; dust.y = ds.y;
          items.push(dust);
        }
        // older ones step back; past MAX photos (or 6 dust) they leave
        let photosSeen = 0, dustSeen = 0;
        for (let i = items.length - 1; i >= 0; i--) {
          const o = items[i];
          if (o.dying) continue;
          if (o.kind === "photo" ? ++photosSeen > MAX : ++dustSeen > 6) o.dying = still ? now - LEAVE * 1000 : now;
        }
        if (still) setCaption(p.check, true); else pendingCap = p.check;
      }
      function setCaption(text, still) {
        capAt = performance.now();
        if (capT.textContent === text) return;
        capT.textContent = text;
        if (!still && !reduced) gsap.fromTo(capT, { yPercent: 40, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.3, ease: "power2.out", overwrite: true });
      }
      function depthOf(it) {
        let d = 0;
        for (let i = items.length - 1; i >= 0; i--) { const o = items[i]; if (o === it) return d; if (o.kind === it.kind && !o.dying) d++; }
        return d;
      }

      function setTarget(x, y, spawnOnTravel) {
        const c = clampPt(x, y, R(), R());
        if (spawnOnTravel) {
          travel += Math.hypot(c.x - T.x, c.y - T.y);
          T.x = c.x; T.y = c.y;
          let n = 0;
          const now = performance.now();
          while (travel >= STEP && n++ < 3) { spawn(now, false); travel -= STEP; }
          if (travel > STEP) travel = 0;
        } else { T.x = c.x; T.y = c.y; }
        wake();
      }

      function frame(now) {
        raf = 0;
        if (ctx.signal.aborted || ctx.paused) return;
        const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
        last = now;
        let busy = false;
        if (pendingCap) { if (now - capAt > 320) { setCaption(pendingCap, false); pendingCap = null; } else busy = true; }
        for (let i = items.length - 1; i >= 0; i--) {
          const it = items[i];
          const kx = 1 - Math.exp(-dt / it.tau);
          const tx = T.x + it.ox, ty = T.y + it.oy;
          it.x += (tx - it.x) * kx; it.y += (ty - it.y) * kx;
          const c = clampPt(it.x, it.y, it.w / 2, it.h / 2);
          it.x = c.x; it.y = c.y;
          if (Math.abs(tx - it.x) > 0.3 || Math.abs(ty - it.y) > 0.3) busy = true;
          const age = (now - it.born) / 1000;
          const d = depthOf(it);
          let s = it.kind === "photo" ? Math.max(0.74, 1 - d * 0.022) : 1;
          let o = it.kind === "photo" ? (d > MAX - 3 ? 0.55 : 1) : Math.max(0.35, 1 - d * 0.12);
          if (age < APPEAR) { const e = easeOut(age / APPEAR); s *= 0.6 + 0.4 * e; o *= Math.min(1, age / (APPEAR * 0.5)); busy = true; }
          if (it.dying) {
            const t = (now - it.dying) / 1000 / LEAVE;
            if (t >= 1) { it.el.remove(); items.splice(i, 1); continue; }
            s *= 1 - 0.4 * easeOut(t); o *= 1 - t; busy = true;
          }
          if (Math.abs(s - it.s) > 0.002 || Math.abs(o - it.o) > 0.004) busy = true;
          it.s += (s - it.s) * (1 - Math.exp(-dt / 0.12)); it.o += (o - it.o) * (1 - Math.exp(-dt / 0.12));
          it.el.style.transform = "translate3d(" + (it.x - it.w / 2).toFixed(1) + "px," + (it.y - it.h / 2).toFixed(1) + "px,0) scale(" + it.s.toFixed(3) + ")";
          it.el.style.opacity = it.o.toFixed(3);
        }
        if (busy || tour) raf = requestAnimationFrame(frame); else last = 0;
      }
      function wake() { if (!raf && !reduced && !ctx.paused && !ctx.signal.aborted) { last = 0; raf = requestAnimationFrame(frame); } }
      const offPause = ctx.onPause((p) => { if (p) { cancelAnimationFrame(raf); raf = 0; last = 0; } else wake(); });

      /* a still pile at its resting place (also the reduced-motion state) */
      function restPile() {
        measure();
        const rest = narrow ? { x: W * 0.56, y: H * 0.64 } : { x: W * 0.66, y: H * 0.56 };
        const c = clampPt(rest.x, rest.y, R(), R());
        T.x = c.x; T.y = c.y;
        const now = performance.now();
        for (let i = 0; i < 10; i++) spawn(now, true);
        for (const it of items) {
          const c2 = clampPt(T.x + it.ox, T.y + it.oy, it.w / 2, it.h / 2);
          it.x = c2.x; it.y = c2.y;
        }
        // paint once without running the loop
        let d = 0;
        for (let i = items.length - 1; i >= 0; i--) {
          const it = items[i];
          if (it.dying) { it.el.remove(); items.splice(i, 1); continue; }
          if (it.kind === "photo") { it.s = Math.max(0.74, 1 - d * 0.022); d++; }
          it.o = 1;
          it.el.style.transform = "translate3d(" + (it.x - it.w / 2).toFixed(1) + "px," + (it.y - it.h / 2).toFixed(1) + "px,0) scale(" + it.s.toFixed(3) + ")";
          it.el.style.opacity = "1";
        }
      }
      restPile();

      /* ---------------- input ---------------- */
      const local = (e) => { const r = screen.getBoundingClientRect(); return { x: (e.clientX - r.left) / k(), y: (e.clientY - r.top) / k() }; };
      let touch = null;
      function onMove(e) {
        if (reduced || preview) return;
        if (e.pointerType === "mouse") { if (fine) { const p = local(e); setTarget(p.x, p.y, true); } return; }
        if (!touch || e.pointerId !== touch.id) return;
        const p = local(e);
        if (!touch.drag) {
          const dx = p.x - touch.x0, dy = p.y - touch.y0;
          if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) { touch.drag = true; travel = 0; }
          else return;
        }
        setTarget(p.x, p.y, true);
      }
      function onDown(e) {
        if (reduced || preview || e.pointerType === "mouse") return;
        const p = local(e);
        touch = { id: e.pointerId, x0: p.x, y0: p.y, drag: false };
      }
      function onUp(e) {
        if (!touch || e.pointerId !== touch.id) return;
        if (!touch.drag && e.type === "pointerup") {
          const p = local(e);
          setTarget(p.x, p.y, false);
          const now = performance.now();
          spawn(now, false); spawn(now, false);
        }
        touch = null;
      }
      screen.addEventListener("pointermove", onMove);
      screen.addEventListener("pointerdown", onDown);
      screen.addEventListener("pointerup", onUp);
      screen.addEventListener("pointercancel", onUp);

      const ro = new ResizeObserver(() => {
        const w0 = W, h0 = H;
        measure();
        if (Math.abs(W - w0) > 1 || Math.abs(H - h0) > 1) {
          const c = clampPt(T.x * (W / w0), T.y * (H / h0), R(), R());
          T.x = c.x; T.y = c.y;
          for (const it of items) { it.x *= W / w0; it.y *= H / h0; }
          if (reduced) { items.splice(0).forEach((it) => it.el.remove()); restPile(); } else wake();
        }
      });
      ro.observe(screen);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!ctx.signal.aborted) measure(); });

      /* ---------------- preview: an idle path through the open field ---------------- */
      let tour = null;
      return {
        play() {
          if (reduced) return;
          measure();
          const P = { t: 0 };
          const path = (t) => {
            const a = t * Math.PI * 2;
            return narrow
              ? { x: W * (0.5 + 0.3 * Math.sin(a * 2 + 0.6)), y: H * (0.66 + 0.12 * Math.sin(a * 3)) }
              : { x: W * (0.64 + 0.24 * Math.sin(a * 2 + 0.4)), y: H * (0.52 + 0.24 * Math.sin(a * 3 + 1.1)) };
          };
          tour = gsap.to(P, { t: 1, duration: narrow ? 9 : 11, ease: "none", repeat: -1, delay: 0.2, onUpdate: () => { const q = path(P.t); setTarget(q.x, q.y, true); } });
          wake();
        },
        replay() {
          items.splice(0).forEach((it) => it.el.remove());
          restPile();
        },
        destroy() {
          if (tour) tour.kill();
          tour = null;
          cancelAnimationFrame(raf);
          offPause();
          ro.disconnect();
          gsap.killTweensOf(capT);
        },
      };
    },
  });
})();
