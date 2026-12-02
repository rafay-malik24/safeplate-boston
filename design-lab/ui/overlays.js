/* SafePlate app UI overlays (UI.overlays): shared pieces for any screen in app-ui.html.
   - sheet(ctx, host, opts): modal sheet. Phone = bottom sheet (24 px top radius, grab handle); desktop = right
     side panel (420 px). Scrim, focus trap, Escape, the rest of the app inert, frame scroller locked, focus returns.
   - popover(ctx, anchor, host, opts): non-modal panel under a button (aria-expanded/controls). Escape, a click
     outside, or Tab out closes it; focus returns to the button on Escape.
   - snackbar(ctx, host, opts): one inverse pill at the bottom of the frame (above the phone tab bar) with an
     action (Undo). Times out after `duration`, paused while hovered or focused (WCAG 2.2.1).
   - flip(ctx, container, mutate, opts): short FLIP re-order for lists (transform/opacity only, rows near the
     viewport only, nothing under reduced motion).
   Classic script, loaded after kit.js and before the screens (UI_FILES). Everything stays inside the frame's
   root: position: fixed is contained by .ui-screen. Tokens: --ui-* from ui/kit.css. */
(function () {
  "use strict";
  const K = UI.kit;
  if (!K) { console.error("[ui] overlays.js needs ui/kit.js first"); return; }
  const h = K.h;
  const O = (UI.overlays = {});

  const CSS = `
.ov-scrim{position:fixed;z-index:60;inset:0;background:var(--ui-scrim);opacity:0;visibility:hidden;transition:opacity var(--ui-dur-sheet) var(--ui-ease),visibility 0s linear var(--ui-dur-sheet)}
.ov-scrim.is-open{opacity:1;visibility:visible;transition:opacity var(--ui-dur-sheet) var(--ui-ease),visibility 0s}
.ov-sheet{position:fixed;z-index:61;display:flex;flex-direction:column;background:var(--ui-surface);color:var(--ui-text);box-shadow:var(--ui-shadow-2);visibility:hidden;transition:transform var(--ui-dur-sheet) var(--ui-ease),visibility 0s linear var(--ui-dur-sheet)}
.ov-sheet.is-open{visibility:visible;transform:none;transition:transform var(--ui-dur-sheet) var(--ui-ease),visibility 0s}
.ov-sheet:focus{outline:none}
.ov-sheet--bottom{left:0;right:0;bottom:0;max-height:calc(100% - var(--ui-status-h) - 20px);border-radius:var(--ui-r-xl) var(--ui-r-xl) 0 0;transform:translateY(104%)}
.ov-sheet--right{top:0;bottom:0;right:var(--ui-sbw);width:min(420px,100%);border-radius:var(--ui-r-xl) 0 0 var(--ui-r-xl);transform:translateX(104%)}
.ov-sheet__grab{flex:none;align-self:center;width:36px;height:5px;margin-top:8px;border-radius:3px;background:var(--ui-line-strong)}
.ov-sheet__head{flex:none;display:flex;align-items:center;gap:8px;min-height:60px;padding:4px 10px 4px 20px;border-bottom:1px solid var(--ui-line)}
.ov-sheet--right .ov-sheet__head{min-height:72px;padding-left:24px}
.ov-sheet__title{flex:1 1 auto;min-width:0;font-size:var(--ui-fs-lg);line-height:var(--ui-lh-lg)}
.ov-sheet--right .ov-sheet__title{font-size:var(--ui-fs-xl);line-height:var(--ui-lh-xl)}
.ov-sheet__body{flex:1 1 auto;min-height:0;overflow:auto;overscroll-behavior:contain;padding:4px 20px 20px;scrollbar-width:thin;scrollbar-color:var(--ui-line-strong) transparent}
.ov-sheet--right .ov-sheet__body{padding:8px 24px 24px}
.ov-sheet__foot{flex:none;display:flex;align-items:center;gap:12px;padding:12px 16px calc(12px + var(--ui-safe-bottom));border-top:1px solid var(--ui-line);background:var(--ui-surface)}
.ov-sheet--right .ov-sheet__foot{padding:16px 24px}
.ov-sheet__foot:empty{display:none}
.ov-sheet__foot .uk-btn--primary{flex:1 1 auto}

.ov-pop{position:absolute;z-index:30;top:0;left:0;width:360px;max-width:100%;border-radius:var(--ui-r-lg);border:1px solid var(--ui-line);background:var(--ui-surface);color:var(--ui-text);box-shadow:var(--ui-shadow-2);opacity:0;visibility:hidden;transform:translateY(-6px);transition:opacity var(--ui-dur-ui) var(--ui-ease),transform var(--ui-dur-ui) var(--ui-ease),visibility 0s linear var(--ui-dur-ui)}
.ov-pop.is-open{opacity:1;visibility:visible;transform:none;transition:opacity var(--ui-dur-ui) var(--ui-ease),transform var(--ui-dur-ui) var(--ui-ease),visibility 0s}
.ov-pop:focus{outline:none}
.ov-pop__title{padding:16px 20px 0;font-size:var(--ui-fs-md);line-height:var(--ui-lh-md)}
.ov-pop__body{max-height:440px;overflow:auto;overscroll-behavior:contain;padding:8px 20px 16px;scrollbar-width:thin;scrollbar-color:var(--ui-line-strong) transparent}
.ov-pop__foot{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px;border-top:1px solid var(--ui-line)}
.ov-pop__foot:empty{display:none}

.ov-snackhost{position:fixed;z-index:55;left:var(--ui-rail-x,var(--ui-rail-w));right:var(--ui-sbw);bottom:24px;display:flex;justify-content:center;padding:0 16px;pointer-events:none}
.uk-app.is-mobile .ov-snackhost{left:0;right:0;bottom:calc(var(--ui-tabs-h) + var(--ui-safe-bottom) + 12px);padding:0 12px}
.ov-snack{pointer-events:auto;display:flex;align-items:center;gap:10px;width:max-content;max-width:min(560px,100%);min-height:52px;padding:4px 6px 4px 16px;border-radius:var(--ui-r-md);background:var(--ui-inverse);color:var(--ui-on-inverse);box-shadow:var(--ui-shadow-2);font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm);font-weight:500;opacity:0;transform:translateY(12px);transition:opacity var(--ui-dur-ui) var(--ui-ease),transform var(--ui-dur-sheet) var(--ui-ease)}
.uk-app.is-mobile .ov-snack{width:100%}
.ov-snack.is-in{opacity:1;transform:none}
.ov-snack > .lab-icon{flex:none;width:20px;height:20px}
.ov-snack__text{flex:1 1 auto;min-width:0}
.ov-snack__act{flex:none;min-height:44px;padding:0 14px;border:0;border-radius:var(--ui-r-sm);background:none;color:inherit;font:inherit;font-weight:700;text-decoration:underline;text-underline-offset:3px;cursor:pointer}
.ov-snack__act:hover{background:color-mix(in srgb,var(--ui-on-inverse) 14%,transparent)}
.ov-snack :focus-visible{outline-color:var(--ui-on-inverse)}
`;
  K.css("overlays", CSS);

  const FOCUSABLE = "a[href], button:not([disabled]), input:not([disabled]):not([type=hidden]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])";
  const focusables = (el) => Array.from(el.querySelectorAll(FOCUSABLE)).filter((x) => !x.closest("[hidden]") && x.getClientRects().length);
  /** the frame's scale (the desktop frame is scaled to fit the page) */
  O.scale = (ctx) => (ctx.frame.offsetWidth ? ctx.frame.getBoundingClientRect().width / ctx.frame.offsetWidth : 1) || 1;

  /**
   * O.sheet(ctx, host, { title, side: "auto" | "bottom" | "right", onClose() }) →
   *   { el, body, foot, open(opener), close(focusBack = true), isOpen(), setTitle(text) }
   * host: the screen's .uk-app (K.app().el); its other children go inert while the sheet is open
   * (the polite live region stays live).
   */
  O.sheet = function (ctx, host, o) {
    o = o || {};
    const id = ctx.uid("sheet");
    const side = o.side && o.side !== "auto" ? o.side : ctx.isMobile ? "bottom" : "right";
    const title = h("h3", { class: "ov-sheet__title", id: id + "-t" }, o.title || "");
    const x = K.iconButton({ icon: "close", label: "Close", class: "ov-sheet__x" });
    const body = h("div", { class: "ov-sheet__body" });
    const foot = h("div", { class: "ov-sheet__foot" });
    const el = h("div", { class: "ov-sheet ov-sheet--" + side, id, role: "dialog", "aria-modal": "true", "aria-labelledby": id + "-t", tabindex: "-1" },
      side === "bottom" ? h("span", { class: "ov-sheet__grab", "aria-hidden": "true" }) : null,
      h("div", { class: "ov-sheet__head" }, title, x), body, foot);
    const scrim = h("div", { class: "ov-scrim", "aria-hidden": "true" });
    host.append(scrim, el);
    let opener = null, inerted = [], open = false;

    function trap(e) {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(true); return; }
      if (e.key !== "Tab") return;
      const f = focusables(el);
      if (!f.length) { e.preventDefault(); return; }
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === el)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
    el.addEventListener("keydown", trap);
    x.addEventListener("click", () => close(true));
    scrim.addEventListener("click", () => close(true));

    function openSheet(from) {
      opener = from || document.activeElement;
      if (open) return;
      open = true;
      inerted = Array.from(host.children).filter((c) => c !== el && c !== scrim && !c.inert && c.getAttribute("role") !== "status");
      inerted.forEach((c) => { c.inert = true; });
      ctx.scroller.style.overflowY = "hidden";
      el.classList.add("is-open");
      scrim.classList.add("is-open");
      body.scrollTop = 0;
      el.focus({ preventScroll: true });
    }
    function close(focusBack) {
      if (!open) return;
      open = false;
      el.classList.remove("is-open");
      scrim.classList.remove("is-open");
      inerted.forEach((c) => { c.inert = false; });
      inerted = [];
      ctx.scroller.style.overflowY = "";
      if (focusBack !== false && opener && opener.isConnected) opener.focus({ preventScroll: true });
      if (o.onClose) o.onClose();
    }
    ctx.signal.addEventListener("abort", () => { ctx.scroller.style.overflowY = ""; });
    return { el, body, foot, open: openSheet, close, isOpen: () => open, setTitle: (t) => { title.textContent = t; } };
  };

  /**
   * O.popover(ctx, anchor, host, { title, width, onOpen(), onClose() }) →
   *   { el, body, foot, open(), close(focusBack), toggle(), isOpen(), place() }
   * host: a positioned, unclipped ancestor of `anchor` (the popover is absolutely placed under the anchor
   * inside it and kept within its width). Clicking the anchor toggles it.
   */
  O.popover = function (ctx, anchor, host, o) {
    o = o || {};
    const id = ctx.uid("pop");
    const title = h("h3", { class: "ov-pop__title", id: id + "-t" }, o.title || "");
    const body = h("div", { class: "ov-pop__body" });
    const foot = h("div", { class: "ov-pop__foot" });
    const el = h("div", { class: "ov-pop", id, role: "dialog", "aria-labelledby": id + "-t", tabindex: "-1", style: o.width ? { width: o.width + "px" } : null }, title, body, foot);
    host.append(el);
    anchor.setAttribute("aria-expanded", "false");
    anchor.setAttribute("aria-controls", id);
    let open = false;

    function place() {
      const s = O.scale(ctx);
      const a = anchor.getBoundingClientRect(), b = host.getBoundingClientRect();
      const w = el.offsetWidth;
      let left = (a.left - b.left) / s;
      left = Math.max(0, Math.min(left, host.clientWidth - w));
      el.style.left = left + "px";
      el.style.top = (a.bottom - b.top) / s + 8 + "px";
    }
    function openPop() {
      if (open) return;
      open = true;
      if (o.onOpen) o.onOpen();
      anchor.setAttribute("aria-expanded", "true");
      place();
      el.classList.add("is-open");
      const f = focusables(body)[0];
      (f || el).focus({ preventScroll: true });
    }
    function close(focusBack) {
      if (!open) return;
      open = false;
      anchor.setAttribute("aria-expanded", "false");
      el.classList.remove("is-open");
      if (focusBack) anchor.focus({ preventScroll: true });
      if (o.onClose) o.onClose();
    }
    anchor.addEventListener("click", () => (open ? close(false) : openPop()));
    el.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(true); } });
    anchor.addEventListener("keydown", (e) => { if (e.key === "Escape" && open) { e.preventDefault(); e.stopPropagation(); close(true); } });
    el.addEventListener("focusout", (e) => { const t = e.relatedTarget; if (open && t && !el.contains(t) && t !== anchor) close(false); });
    ctx.frame.addEventListener("pointerdown", (e) => { if (open && !el.contains(e.target) && !anchor.contains(e.target)) close(false); }, { signal: ctx.signal });
    return { el, body, foot, open: openPop, close, toggle: () => (open ? close(false) : openPop()), isOpen: () => open, place, setTitle: (t) => { title.textContent = t; } };
  };

  /**
   * O.snackbar(ctx, host, { text, icon, action: { label, sr, onClick }, duration = 8000, onDone(acted) }) → { el, dismiss() }
   * host: an element made with O.snackHost(); one snackbar at a time (a new one replaces the old).
   * The caller announces it politely (K.app().announce).
   */
  O.snackHost = () => h("div", { class: "ov-snackhost" });
  O.snackbar = function (ctx, host, o) {
    const prev = host.firstElementChild;
    if (prev && prev.dismiss) prev.dismiss(false, true);
    const act = o.action ? h("button", { type: "button", class: "ov-snack__act" }, o.action.label, o.action.sr ? h("span", { class: "sr-only" }, " " + o.action.sr) : null) : null;
    const el = h("div", { class: "ov-snack" }, o.icon ? K.icon(o.icon) : null, h("span", { class: "ov-snack__text" }, o.text), act);
    host.append(el);
    let left = o.duration || 8000, started = 0, timer = 0, gone = false;
    const run = () => { started = Date.now(); clearTimeout(timer); timer = setTimeout(() => dismiss(false), left); };
    const hold = () => { if (!timer) return; clearTimeout(timer); timer = 0; left = Math.max(1500, left - (Date.now() - started)); };
    function dismiss(acted, instant) {
      if (gone) return;
      gone = true;
      clearTimeout(timer);
      const hadFocus = el.contains(document.activeElement);
      if (instant || ctx.reducedMotion) el.remove();
      else { el.classList.remove("is-in"); setTimeout(() => el.remove(), 220); }
      if (o.onDone) o.onDone(!!acted, hadFocus);
    }
    el.dismiss = dismiss;
    if (act) act.addEventListener("click", () => { dismiss(true); if (o.action.onClick) o.action.onClick(); });
    el.addEventListener("pointerenter", hold);
    el.addEventListener("pointerleave", () => { if (!el.contains(document.activeElement)) run(); });
    el.addEventListener("focusin", hold);
    el.addEventListener("focusout", (e) => { if (!el.contains(e.relatedTarget) && !el.matches(":hover")) run(); });
    ctx.signal.addEventListener("abort", () => clearTimeout(timer));
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("is-in")));
    run();
    return { el, dismiss };
  };

  /**
   * O.flip(ctx, container, mutate, { selector = ":scope > *", duration = 0.34 })
   * Rows near the viewport glide from their old place to the new one; new rows fade up 8 px. Off-screen rows just
   * jump. Transform + opacity only; under reduced motion it simply runs mutate().
   */
  O.flip = function (ctx, container, mutate, o) {
    o = o || {};
    const sel = o.selector || ":scope > *";
    if (ctx.reducedMotion || !window.gsap) { mutate(); return; }
    const s = O.scale(ctx);
    const v = ctx.scroller.getBoundingClientRect();
    const near = (r) => r.bottom > v.top - 24 && r.top < v.bottom + 24 && r.width > 0;
    const before = new Map();
    container.querySelectorAll(sel).forEach((el) => {
      gsap.killTweensOf(el);
      gsap.set(el, { clearProps: "transform,opacity" });
      const r = el.getBoundingClientRect();
      if (near(r)) before.set(el, r);
    });
    mutate();
    const els = Array.from(container.querySelectorAll(sel));
    ctx.add(() => {
      let n = 0;
      els.forEach((el) => {
        const r = el.getBoundingClientRect();
        if (!near(r)) return;
        const b = before.get(el);
        if (b) {
          const dx = (b.left - r.left) / s, dy = (b.top - r.top) / s;
          if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
          gsap.fromTo(el, { x: dx, y: dy }, { x: 0, y: 0, duration: o.duration || 0.34, ease: "power3.out", clearProps: "transform" });
        } else {
          gsap.fromTo(el, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.24, delay: 0.06 + Math.min(n++, 8) * 0.02, ease: "power2.out", clearProps: "transform,opacity" });
        }
      });
    });
  };
})();
