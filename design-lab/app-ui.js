/* SafePlate app UI options: the shell. Classic script, works from file:// (no ES-module imports).
   Registry (UI.register), Screen + Option tabs with deep links (#home-a, #nearby, …), a viewport toggle
   (Both / Desktop / Mobile), one live instance of the active screen per device frame at its real size
   (desktop 1440 × 900 scaled to fit, phone 390 × 844 at 1:1 when it fits), each with its own scroller,
   palette / mode / type / icons / reduced-motion switches, pick + notes per option, "Copy my picks",
   QA hooks (UI.qa). The app kit for screen builders is ui/kit.js; the contract is in README.md. */
(function () {
  "use strict";

  const LAB = window.LAB;
  const doc = document;
  const html = doc.documentElement;
  if (!LAB || !LAB.core || !LAB.h) {
    const p = doc.createElement("p");
    p.className = "ui-error";
    p.textContent = "lab.js didn't load in core mode, so the app UI page can't start.";
    doc.body.prepend(p);
    return;
  }
  const h = LAB.h;
  const core = LAB.core;
  const A = LAB.app;
  // the mock clock = the data's as-of (Nov 1, 2026): no date in the app is later than the "as of" line
  if (A && A.setNow) A.setNow(new Date(2026, 10, 1, 9, 30));
  const $ = (sel, root) => (root || doc).querySelector(sel);
  const params = new URLSearchParams(location.search);
  const QA = params.has("qa");
  const UI = (window.UI = window.UI || {});
  UI.version = "1D-shell-2";
  if (window.UI_ICONS && window.UI_ICONS.base) core.addGlyphs(window.UI_ICONS.base);

  const SCREENS = window.UI_SCREENS || [];
  const FILES = window.UI_FILES || [];
  const DESKTOP = { w: 1440, h: 900, chrome: 40 };
  const BEZEL = 12;
  const PHONES = { 390: { w: 390, h: 844 }, 320: { w: 320, h: 700 } };
  let phone = PHONES[params.get("phone")] || PHONES[390];

  /* ------------------------------------------------------------------ storage */

  const KEY = "safeplate-ui-v1";
  const store = { picks: {}, notes: {}, palette: "A1", theme: "light", type: "T5", icons: "I1", viewport: "both", options: {}, v: 2 };
  if (!QA) {
    try { Object.assign(store, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) { /* storage blocked */ }
  }
  if (store.v !== 2) { store.icons = "I1"; store.v = 2; } // Phosphor (regular + fill) became the default icon set
  if (params.get("palette")) store.palette = params.get("palette");
  if (params.get("theme")) store.theme = params.get("theme") === "dark" ? "dark" : "light";
  if (params.get("view")) store.viewport = params.get("view");
  let saveTimer = 0;
  function flush() { if (QA) return; try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* blocked */ } }
  function save() { clearTimeout(saveTimer); saveTimer = setTimeout(flush, 200); }
  window.addEventListener("pagehide", flush);
  function sessionGet(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function sessionSet(k, v) { try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch (e) { /* blocked */ } }

  /* ------------------------------------------------------------------ registry */

  const defs = new Map();
  /**
   * UI.register({ id: "home-a", screen: "home", option: "a", name, note,
   *               mount(root, ctx) → { destroy() } | Promise })
   * id "<screen>-<letter>" for screens with options, "<screen>" for single-design screens.
   */
  UI.register = function (def) {
    try {
      if (!def || typeof def.mount !== "function") throw new Error("register() needs { id, name, mount(root, ctx) }");
      const id = String(def.id || "").toLowerCase();
      const m = /^([a-z]+)(?:-([a-z]))?$/.exec(id);
      if (!m) throw new Error("id must look like 'home-a' or 'nearby', got " + def.id);
      if (defs.has(id)) console.warn("[ui] screen " + id + " registered twice; keeping the last one");
      defs.set(id, Object.assign({ name: "", note: "" }, def, { id, screen: def.screen || m[1], option: def.option != null ? String(def.option).toLowerCase() : m[2] || null }));
    } catch (e) {
      console.error("[ui] " + e.message);
    }
  };

  /* Slots: every Screen × Option tab. Built from UI_SCREENS, plus any registered option not listed there. */
  let slots = [];
  function buildSlots() {
    slots = [];
    for (const s of SCREENS) {
      const opts = s.options && s.options.length ? s.options : null;
      if (opts) for (const o of opts) slots.push({ id: s.id + "-" + o.id, screen: s.id, option: o.id, screenLabel: s.label, optionLabel: o.label, plan: o.plan || "" });
      else slots.push({ id: s.id, screen: s.id, option: null, screenLabel: s.label, optionLabel: "", plan: s.plan || "" });
    }
    for (const d of defs.values()) {
      if (slots.some((x) => x.id === d.id)) continue;
      const s = SCREENS.find((x) => x.id === d.screen);
      if (!s) { console.warn("[ui] " + d.id + " has no screen '" + d.screen + "' in UI_SCREENS; not shown"); continue; }
      const at = slots.map((x) => x.screen).lastIndexOf(d.screen);
      slots.splice(at + 1, 0, { id: d.id, screen: d.screen, option: d.option, screenLabel: s.label, optionLabel: d.name || (d.option || "").toUpperCase(), plan: d.note || "" });
    }
    for (const sl of slots) sl.def = defs.get(sl.id) || null;
  }
  const slotById = (id) => slots.find((x) => x.id === id) || null;
  const slotsOf = (screen) => slots.filter((x) => x.screen === screen);
  const hasOptions = (screen) => slotsOf(screen).some((x) => x.option);
  const titleOf = (sl) => sl.screenLabel + (sl.option ? " · " + sl.option.toUpperCase() + " " + sl.optionLabel : "");

  let current = null; // the active slot

  /** "#restaurant-b": the slot for `screen`, keeping the current option letter when that screen has it. */
  function resolve(screen, option) {
    const list = slotsOf(screen);
    if (!list.length) return null;
    const want = option || (current && current.option) || store.options[screen];
    return list.find((x) => x.option === want) || list.find((x) => x.option === store.options[screen]) || list[0];
  }
  UI.href = (screen, option) => { const sl = resolve(screen, option); return sl ? "#" + sl.id : "#"; };

  /* ------------------------------------------------------------------ settings (palette, type, icons, motion) */

  const PALETTES = core.PALETTES;
  let palette = PALETTES.find((p) => p.id === store.palette) || PALETTES.find((p) => p.id === "A1") || PALETTES[0];
  let theme = store.theme === "dark" ? "dark" : "light";
  let type = core.typeById(store.type) || core.typeById("T5") || core.TYPES[0];
  const mqReduce = matchMedia("(prefers-reduced-motion: reduce)");
  const savedMotion = sessionGet("safeplate-ui-motion");
  let reduced = savedMotion == null ? mqReduce.matches : savedMotion === "1";
  let built = false;
  Object.defineProperty(UI, "reducedMotion", { get: () => reduced, enumerable: true });

  function applyPalette(id, th, user) {
    palette = PALETTES.find((p) => p.id === id) || palette;
    theme = th === "dark" ? "dark" : "light";
    store.palette = palette.id; store.theme = theme;
    if (user) save();
    core.setVars(html, palette[theme]);
    const tok = palette[theme];
    html.style.setProperty("--ui-progress", contrast(tok["--lime"], tok["--surface"]) >= 3 ? "var(--lime)" : "var(--ink)");
    html.dataset.palette = palette.id;
    html.dataset.theme = theme;
    html.style.colorScheme = theme;
    $("#ctl-palette").value = palette.id;
    $("#ctl-theme").value = theme;
    if (user && built) remountAll();
  }
  function lum(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || "").trim());
    if (!m) return 0;
    const c = [0, 2, 4].map((i) => { const v = parseInt(m[1].slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function contrast(a, b) { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function fontsReady(t) {
    if (!doc.fonts || !doc.fonts.load) return Promise.resolve();
    const faces = [t.display, t.body].filter((f) => f && f.family).map((f) => doc.fonts.load("400 16px \"" + f.family + "\"").catch(() => null));
    return Promise.race([Promise.all(faces), new Promise((r) => setTimeout(r, 2500))]);
  }
  function applyType(id, user) {
    type = core.typeById(id) || type;
    store.type = type.id;
    if (user) save();
    core.loadCss(type.css);
    core.setVars(html, core.typeVars(type));
    $("#ctl-type").value = type.id;
    if (user && built) fontsReady(type).then(remountAll);
  }
  function applyIcons(id, user) {
    const s = core.setIconSet(id);
    store.icons = s.id;
    if (user) save();
    $("#ctl-icons").value = s.id;
  }
  function setReduced(v, user) {
    v = !!v;
    if (user) sessionSet("safeplate-ui-motion", v ? "1" : "0");
    const changed = v !== reduced;
    reduced = v;
    html.toggleAttribute("data-reduced-motion", reduced);
    const sw = $("#ctl-motion");
    sw.setAttribute("aria-checked", String(reduced));
    $(".switch__text", sw).textContent = reduced ? "On" : "Off";
    if (changed && built) remountAll();
  }
  mqReduce.addEventListener("change", () => { if (sessionGet("safeplate-ui-motion") == null) setReduced(mqReduce.matches, false); });

  /* ------------------------------------------------------------------ frames */

  const SIGNAL = '<svg width="18" height="12" viewBox="0 0 18 12"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="5" y="5.5" width="3" height="6.5" rx="1"/><rect x="10" y="3" width="3" height="9" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1"/></svg>';
  const WIFI = '<svg width="16" height="12" viewBox="0 0 16 12"><path d="M8 2.3c2.3 0 4.4.9 6 2.4l1.3-1.3A10.3 10.3 0 0 0 8 .5C5.2.5 2.6 1.6.7 3.4L2 4.7a8.5 8.5 0 0 1 6-2.4Zm0 3.6c1.3 0 2.5.5 3.4 1.3l1.3-1.3A6.6 6.6 0 0 0 8 4.1c-1.8 0-3.5.7-4.7 1.8l1.3 1.3c.9-.8 2.1-1.3 3.4-1.3Zm0 3.6c-.6 0-1.1.2-1.5.6L8 11.6l1.5-1.5c-.4-.4-.9-.6-1.5-.6Z"/></svg>';
  const BATTERY = '<svg width="27" height="13" viewBox="0 0 27 13"><rect x=".5" y=".5" width="22" height="12" rx="3.5" fill="none" stroke="currentColor" opacity=".45"/><rect x="2" y="2" width="19" height="9" rx="2"/><path d="M24.5 4.5v4c.8-.3 1.5-1.1 1.5-2s-.7-1.7-1.5-2Z" opacity=".5"/></svg>';
  function svgFrom(markup) { return new DOMParser().parseFromString(markup, "image/svg+xml").documentElement; }

  /*
   * A frame = a device (browser window or phone) whose screen holds a STACK of pages. Each page is one mounted
   * screen with its own scroller (.ui-page > .ui-scroll > .ui-root); pages below the top stay mounted but hidden,
   * so Back returns to them as they were (scroll position, open sheets, the card you tapped). The page box contains
   * its fixed chrome (contain: layout), so tab bars, top bars and rails move with their page during a transition.
   */
  function buildFrame(kind) {
    const desktop = kind === "desktop";
    const pages = h("div", { class: "ui-pages" });
    const screen = h("div", { class: "ui-screen", "data-viewport": kind }, pages);
    let url = null, chrome = null;
    if (desktop) {
      url = h("span", { class: "ui-url__path" }, "/");
      const back = LAB.icon("arrow-right");
      back.classList.add("is-back");
      chrome = h("div", { class: "ui-browser__bar", "aria-hidden": "true" },
        h("span", { class: "ui-browser__dots" }, h("i"), h("i"), h("i")),
        h("span", { class: "ui-browser__nav" }, back, LAB.icon("arrow-right"), LAB.icon("replay")),
        h("span", { class: "ui-url" }, h("span", { class: "ui-url__host" }, "safeplate.boston"), url),
        h("span", { class: "ui-browser__end" }));
    } else {
      screen.append(
        h("div", { class: "ui-statusbar", "aria-hidden": "true" }, h("span", null, "9:41"), h("span", { class: "ui-statusbar__island" }),
          h("span", { class: "ui-statusbar__icons" }, svgFrom(SIGNAL), svgFrom(WIFI), svgFrom(BATTERY))),
        h("div", { class: "ui-homebar", "aria-hidden": "true" }));
    }
    const device = h("div", { class: "ui-device ui-device--" + kind }, chrome, screen);
    const fit = h("div", { class: "ui-fit" }, device);
    const cap = h("figcaption", { class: "ui-frame__cap" });
    const fig = h("figure", { class: "ui-frame ui-frame--" + kind, "data-frame": kind }, cap, fit);
    const fr = { kind, fig, fit, device, screen, pages, url, cap, stack: [], tr: null, scale: 1, progress: null, visited: new Set(), chrome: null };
    Object.defineProperty(fr, "top", { get: () => fr.stack[fr.stack.length - 1] || null });
    Object.defineProperty(fr, "scroller", { get: () => (fr.top ? fr.top.scroller : null) });
    if (desktop) fr.progress = makeProgress(screen);
    wireFrame(fr);
    return fr;
  }

  /* ---------------- desktop progress bar (NProgress-like): accent line, trickles toward ~82 %, completes, fades */
  function makeProgress(screen) {
    const bar = h("i");
    const el = h("div", { class: "ui-progress", "aria-hidden": "true" }, bar);
    screen.append(el);
    let n = 0, value = 0, timer = 0, hideT = 0;
    const pending = new Set();
    const set = (v) => { value = Math.min(1, v); bar.style.transform = "scaleX(" + value.toFixed(3) + ")"; };
    const snap = (v) => { el.classList.add("is-snap"); set(v); void el.offsetWidth; el.classList.remove("is-snap"); };
    function finish() {
      n = Math.max(0, n - 1);
      if (n) return;
      clearInterval(timer);
      set(1);
      pending.forEach((t) => t.classList.remove("is-pending"));
      pending.clear();
      hideT = setTimeout(() => {
        el.classList.add("is-done");
        hideT = setTimeout(() => { el.classList.remove("is-on", "is-done"); snap(0); }, reduced ? 0 : 320);
      }, reduced ? 80 : 200);
    }
    /** start(trigger?) → done(): the bar runs until every start has called its done */
    function start(trigger) {
      n++;
      if (trigger && trigger.classList) { trigger.classList.add("is-pending"); pending.add(trigger); }
      clearTimeout(hideT);
      if (n === 1 || !el.classList.contains("is-on")) {
        el.classList.remove("is-done");
        el.classList.add("is-on");
        clearInterval(timer);
        if (reduced) snap(1); // reduced motion: a static full line while busy, no movement
        else {
          if (value >= 1) snap(0);
          set(Math.max(value, 0.14));
          timer = setInterval(() => set(value + (0.82 - value) * 0.16), 240);
        }
      }
      let called = false;
      return () => { if (!called) { called = true; finish(); } };
    }
    function pulse(trigger, ms) { const d = start(trigger); setTimeout(d, ms || 280 + Math.random() * 240); }
    return { el, start, pulse, get running() { return n > 0; }, get value() { return value; } };
  }

  const frames = { desktop: buildFrame("desktop"), mobile: buildFrame("mobile") };
  const shown = () => (store.viewport === "desktop" ? ["desktop"] : store.viewport === "mobile" ? ["mobile"] : ["desktop", "mobile"]);

  function sizeOf(kind) {
    return kind === "desktop" ? { w: DESKTOP.w, h: DESKTOP.h, ow: DESKTOP.w, oh: DESKTOP.h + DESKTOP.chrome } : { w: phone.w, h: phone.h, ow: phone.w + 2 * BEZEL, oh: phone.h + 2 * BEZEL };
  }

  const stage = () => $("#ui-stage");
  /* Desktop scales to the width left beside the phone; the phone is 1:1 whenever it fits the stage width. */
  function layout() {
    const st = stage();
    if (!st) return;
    const W = st.clientWidth;
    if (!W) return;
    const kinds = shown();
    const d = sizeOf("desktop"), p = sizeOf("mobile");
    const gap = 32;
    let sd = 1, sp = Math.min(1, W / p.ow), stacked = false;
    if (kinds.length === 2) {
      let dw = W - p.ow * sp - gap;
      if (dw < 560) { stacked = true; dw = W; }
      sd = Math.min(1, dw / d.ow);
    } else sd = Math.min(1, W / d.ow);
    st.classList.toggle("is-stacked", stacked);
    for (const kind of ["desktop", "mobile"]) {
      const fr = frames[kind], sz = kind === "desktop" ? d : p, s = kind === "desktop" ? sd : sp;
      fr.fig.hidden = kinds.indexOf(kind) === -1;
      fr.scale = s;
      fr.screen.style.width = sz.w + "px";
      fr.screen.style.height = sz.h + "px";
      fr.device.style.width = (kind === "desktop" ? sz.w + 2 : sz.ow) + "px";
      fr.device.style.transform = "scale(" + s + ")";
      fr.fit.style.width = Math.floor((kind === "desktop" ? sz.w + 2 : sz.ow) * s) + "px";
      fr.fit.style.height = Math.floor((kind === "desktop" ? sz.oh + 2 : sz.oh) * s) + "px";
      fr.cap.textContent = (kind === "desktop" ? "Desktop · " : "Phone · ") + sz.w + " × " + sz.h + " · " + Math.round(s * 100) + "%";
    }
  }

  /* ------------------------------------------------------------------ pages: mount, skeleton, unmount */

  const EASE_IOS = "cubic-bezier(0.32, 0.72, 0, 1)";
  const EASE_OUT = "cubic-bezier(0.22, 1, 0.36, 1)";
  const MS = { push: 380, zoom: 460, unzoom: 420, tab: 180, tabOut: 110, fade: 220, fadeOut: 120, rise: 320, reveal: 180 };
  const MAX_STACK = 10;
  const SKEL_KIND = { "home-a": "feed", "home-b": "map", "home-c": "list", nearby: "map", search: "list", "restaurant-a": "detail", "restaurant-b": "map",
    "restaurant-c": "record", following: "list", insights: "grid", account: "form", home: "feed", restaurant: "detail" };
  let fixedLoad = null;
  /** a simulated load: 350–700 ms, different every time (QA can pin it with UI.qa.setLoad) */
  UI.loadMs = () => (fixedLoad != null ? fixedLoad : Math.round(350 + Math.random() * 350));
  let uidSeq = 0, pageSeq = 0, mountingPage = null;
  const frameLabel = (fr) => (fr.kind === "desktop" ? "desktop frame, " + DESKTOP.w + " by " + DESKTOP.h : "phone frame, " + phone.w + " by " + phone.h);
  /* first visit per frame shows the skeleton; coming back to a page you've seen is instant (Instagram-like cache) */
  const visitKey = (sl) => sl.id + (sl.screen === "restaurant" && A && A.current ? ":" + A.current.id : "");

  /* Pages stop hearing LAB.app's "open" (the open place changed) while they aren't the live top page: a
     restaurant page under the stack keeps showing its own place when another one opens on top of it. */
  if (A && A.on) {
    const rawOn = A.on;
    A.on = function (name, fn, signal) {
      const pg = mountingPage;
      if (name === "open" && pg) return rawOn.call(A, name, (d) => { if (pg.live) fn(d); }, signal);
      return rawOn.call(A, name, fn, signal);
    };
  }

  /* .ui-page (the clip box for zooms, contains its fixed chrome) > .ui-page__inner (counter-scaled in zooms) > scroller */
  function newPage(fr, sl) {
    const root = h("div", { class: "ui-root" });
    const scroller = h("div", { class: "ui-scroll", tabindex: "0", role: "region", "aria-label": titleOf(sl) + ", " + frameLabel(fr) }, root);
    const inner = h("div", { class: "ui-page__inner" }, scroller);
    const el = h("div", { class: "ui-page", tabindex: "-1", "data-slot": sl.id }, inner);
    fr.pages.append(el);
    return { id: ++pageSeq, fr, el, inner, scroller, root, slot: sl, place: A ? A.current : null, live: false, m: null, status: "solid", url: "/",
      tab: null, params: null, from: null, originId: null, originLicense: null, activeEl: null, zoomed: false, loading: false,
      ready: Promise.resolve(null), settled: Promise.resolve(null) };
  }

  function makeCtx(pg, m, loading) {
    const fr = pg.fr, desktop = fr.kind === "desktop", sz = sizeOf(fr.kind);
    return {
      viewport: fr.kind, isMobile: !desktop, isDesktop: desktop,
      label: desktop ? "desktop" : "phone",
      width: sz.w, height: sz.h,
      reducedMotion: reduced,
      scroller: pg.scroller, frame: pg.el, page: pg.el, signal: m.ab.signal,
      slot: { id: pg.slot.id, screen: pg.slot.screen, option: pg.slot.option },
      kit: UI.kit,
      /** the tab this page lives in (inherited from the page it was pushed from); K.app uses it over its own `active` */
      tab: pg.tab,
      setTab(id) { if (id) { pg.tab = id; pg.el.dataset.tab = id; } },
      /** navigation params (e.g. "See all" → { preset: "recent" }); {} when none */
      params: pg.params || {},
      /** where this page was opened from: { slot, screen, label, tab } | null (for breadcrumbs / Back labels) */
      from: pg.from,
      /** true while the shell shows this page's skeleton (the first visit): render data at once, don't add a second load */
      loading: !!loading,
      /** gsap tweens/timelines made after mount (in handlers, timers) — reverted on unmount */
      add(fn) { if (!m.gctx) return fn(); let out; m.gctx.add(() => { out = fn(); }); return out; },
      /** unique id per instance (desktop and phone mount the same screen side by side) */
      uid(name) { return "u" + fr.kind[0] + (++uidSeq) + "-" + (name || "id"); },
      /** path shown in the desktop browser bar */
      setUrl(path) { pg.url = path || "/"; if (fr.top === pg && fr.url) fr.url.textContent = pg.url; },
      /** phone status bar: "solid" (default, content starts below it) | "overlay" (content under it, dark text) | "overlay-light" (white text over a photo) */
      statusBar(mode) { pg.status = mode || "solid"; applyStatus(pg); },
      href: (screen, option) => UI.href(screen, option),
      /**
       * go(target, { origin, replace, place, option, params, trigger }): open a screen ("restaurant") or slot ("restaurant-b")
       * in this frame with motion; the other frame follows silently. place: LAB.app's open place first.
       * replace: swap the top page (no back). params: handed to the next screen as ctx.params.
       */
      go(target, opts) {
        opts = opts || {};
        const sl = slotById(String(target).toLowerCase()) || resolve(target, opts.option);
        if (sl) navigate(fr.kind, sl, { kind: opts.replace ? "replace" : "push", origin: opts.origin || null, place: opts.place || null, params: opts.params || null, trigger: opts.trigger || null, activeEl: doc.activeElement });
      },
      /** back(): pop this frame's stack (slide back, or zoom back into the card it opened from); false if nothing to pop */
      back() { return goBack(fr.kind); },
      get canGoBack() { return fr.stack.length > 1 && fr.stack.indexOf(pg) > 0; },
      /** desktop progress bar: start(trigger?) → done(); pulse(trigger?, ms). No-ops in the phone frame. */
      progress: {
        start: (t) => (fr.progress ? fr.progress.start(t) : () => {}),
        pulse: (t, ms) => { if (fr.progress) fr.progress.pulse(t, ms); },
      },
    };
  }

  /*
   * Mount a page's screen at once (its chrome is real from the first frame), then cover the CONTENT area with a
   * skeleton for a short simulated load (o.load ms; 0 = none). The skeleton sits under the screen's tab bar / rail /
   * top bar, so only the content shimmers. o.seed = { src, name } puts the tapped card's photo in the skeleton hero.
   */
  function mountPage(pg, o) {
    o = o || {};
    const fr = pg.fr, sl = pg.slot;
    const ab = new AbortController();
    const gctx = window.gsap ? gsap.context(() => {}, pg.root) : null;
    const m = { def: sl.def, pg, ab, gctx, inst: null, dead: false };
    pg.m = m;
    const ms = o.load == null ? UI.loadMs() : o.load;
    const ctx = makeCtx(pg, m, ms > 0);
    m.ctx = ctx;
    let settle;
    pg.settled = new Promise((r) => { settle = r; });
    let inst = null;
    if (!sl.def) { placeholder(pg, sl); m.inst = {}; }
    else {
      mountingPage = pg;
      try {
        let ret;
        if (gctx) gctx.add(() => { ret = sl.def.mount(pg.root, ctx); }); else ret = sl.def.mount(pg.root, ctx);
        if (ret && typeof ret.then === "function") ret.then((x) => { if (!m.dead) m.inst = x || {}; else if (x && x.destroy) { try { x.destroy(); } catch (e) { /* ignore */ } } }, (e) => failed(m, e));
        else { m.inst = ret || {}; inst = m.inst; }
      } catch (e) { failed(m, e); }
      mountingPage = null;
    }
    pg.ready = Promise.resolve(inst);
    syncScrollbar(pg);
    const done = fr.progress && o.progress !== false ? fr.progress.start(o.trigger || null) : null;
    if (!(ms > 0) || !UI.kit) {
      if (done) setTimeout(done, 160);
      if (o.onReady) o.onReady(pg);
      settle(inst);
      return pg.ready;
    }
    const skel = h("div", { class: "ui-skel-layer", "aria-hidden": "true" });
    skel.inert = true;
    try {
      const want = sl.def && sl.def.skeleton;
      if (typeof want === "function") want(skel, ctx);
      else skel.append(UI.kit.skeleton.page(ctx, typeof want === "string" ? want : SKEL_KIND[sl.id] || SKEL_KIND[sl.screen] || "feed", { seed: o.seed }));
    } catch (e) { console.error("[ui] skeleton for " + sl.id + " threw:", e); }
    pg.inner.append(skel);
    pg.el.setAttribute("aria-busy", "true");
    pg.loading = true;
    const main = pg.root.querySelector(".uk-main");
    if (main) main.inert = true; // the content waits under the skeleton; the chrome stays usable
    requestAnimationFrame(() => UI.kit.skeleton.sync(skel));
    pg.loadT = setTimeout(() => {
      if (done) done();
      if (m.dead) { settle(null); return; }
      pg.loading = false;
      pg.el.removeAttribute("aria-busy");
      if (main) main.inert = false;
      if (o.onReady) o.onReady(pg);
      if (reduced || !o.reveal) { skel.remove(); settle(inst); return; }
      // the skeleton fades off the content; on desktop the content also rises a few px
      const parts = [skel.animate([{ opacity: 1 }, { opacity: 0 }], { duration: MS.reveal, easing: "ease-out", fill: "forwards" })];
      if (main && fr.kind === "desktop") parts.push(main.animate([{ transform: "translateY(8px)" }, { transform: "none" }], { duration: MS.rise, easing: EASE_OUT }));
      Promise.all(parts.map((a) => a.finished.catch(() => null))).then(() => { skel.remove(); settle(inst); });
    }, ms);
    return pg.ready;
  }
  function failed(m, e) {
    console.error("[ui] screen " + m.def.id + " (" + m.pg.fr.kind + ") failed to mount:", e);
    m.pg.root.append(h("p", { class: "ui-error" }, "Screen " + m.def.id + " didn't mount: " + (e && e.message ? e.message : e)));
  }
  function unmountPage(pg) {
    clearTimeout(pg.loadT);
    pg.live = false;
    const m = pg.m;
    pg.m = null;
    if (m && !m.dead) {
      m.dead = true;
      try { m.ab.abort(); } catch (e) { /* ignore */ }
      try { if (m.inst && m.inst.destroy) m.inst.destroy(); } catch (e) { console.error("[ui] screen " + m.def.id + " destroy() threw:", e); }
      try { if (m.gctx) m.gctx.revert(); } catch (e) { /* ignore */ }
      pg.root.querySelectorAll("video").forEach((v) => { try { v.pause(); v.removeAttribute("src"); v.load(); } catch (e) { /* ignore */ } });
    }
    pg.el.remove();
  }
  /* fixed bars inside the page stop at the scroller's scrollbar, as they do in a real browser */
  function syncScrollbar(pg) {
    requestAnimationFrame(() => pg.el.style.setProperty("--ui-sbw", Math.max(0, pg.scroller.offsetWidth - pg.scroller.clientWidth) + "px"));
  }
  function placeholder(pg, sl) {
    pg.root.append(h("div", { class: "ui-missing" },
      h("span", { class: "ui-missing__ring" }, LAB.icon("kitchen")),
      h("h3", null, "Not built yet"),
      h("p", null, titleOf(sl) + ". " + (sl.plan || "")),
      h("p", { class: "lab-mono" }, "design-lab/ui/" + sl.id + ".js")));
  }
  function applyStatus(pg) {
    if (!pg) return;
    const over = pg.status === "overlay" || pg.status === "overlay-light";
    pg.el.classList.toggle("is-overlay", over);
    if (pg.fr.top === pg) {
      pg.fr.screen.classList.toggle("is-overlay", over);
      pg.fr.screen.classList.toggle("is-light", pg.status === "overlay-light");
    }
  }
  /* after a transition: only the top page is visible and interactive */
  function settleFrame(fr) {
    fr.stack.forEach((pg) => {
      const top = pg === fr.top;
      pg.el.classList.toggle("is-hidden", !top);
      pg.el.classList.toggle("is-active", top);
      pg.el.classList.remove("is-entering", "is-zooming");
      pg.el.inert = !top;
      pg.el.style.transform = "";
      pg.el.style.transformOrigin = "";
      pg.el.style.zIndex = "";
      pg.el.style.opacity = "";
      pg.inner.style.transform = "";
      const dim = pg.el.querySelector(":scope > .ui-page__dim");
      if (dim) dim.style.opacity = "";
    });
    if (fr.top) {
      applyStatus(fr.top);
      if (fr.url) fr.url.textContent = fr.top.url;
    }
    chromeOff(fr);
    edge(fr);
  }
  function dimOf(pg) {
    let d = pg.el.querySelector(":scope > .ui-page__dim");
    if (!d) { d = h("div", { class: "ui-page__dim", "aria-hidden": "true" }); pg.el.append(d); }
    return d;
  }
  /* rect of `el` in the screen's own (unscaled) px */
  function rectIn(fr, el) {
    const S = fr.screen.getBoundingClientRect(), s = S.width / fr.screen.offsetWidth || 1, r = el.getBoundingClientRect();
    return { x: (r.left - S.left) / s, y: (r.top - S.top) / s, w: r.width / s, h: r.height / s };
  }
  const contentOf = (pg) => pg.root.querySelector(".uk-main") || pg.root;

  /*
   * Persistent chrome: while a transition runs, the frame shows ONE static copy of the destination page's tab bar /
   * rail / top bar above every page (aria-hidden, inert), and every page's own chrome is hidden. Only the content
   * moves; the tapped tab is already active; nothing double-exposes. Removed when the transition settles.
   */
  const CHROME_SEL = ":scope > .uk-tabs, :scope > .uk-rail, :scope > .uk-top";
  function chromeOn(fr, srcPg) {
    chromeOff(fr);
    const app = srcPg && srcPg.root.querySelector(".uk-app");
    const parts = app ? Array.from(app.querySelectorAll(CHROME_SEL)) : [];
    if (!parts.length) return;
    const wrap = h("div", { class: app.className.replace(/\bis-rail-anim\b/, "") + " ui-chrome__app" });
    parts.forEach((p) => wrap.append(p.cloneNode(true)));
    wrap.querySelectorAll("[id]").forEach((x) => x.removeAttribute("id")); // a picture of the chrome: no duplicate ids
    const layer = h("div", { class: "ui-chrome", "aria-hidden": "true" }, wrap);
    layer.inert = true;
    layer.style.setProperty("--ui-sbw", srcPg.el.style.getPropertyValue("--ui-sbw") || "0px");
    fr.pages.after(layer);
    fr.screen.classList.add("is-navigating");
    fr.chrome = layer;
  }
  function chromeOff(fr) {
    if (fr.chrome) { fr.chrome.remove(); fr.chrome = null; }
    fr.screen.classList.remove("is-navigating");
  }

  /* ------------------------------------------------------------------ transitions (Web Animations: transform + opacity only) */

  function runTransition(fr, parts, cleanup) {
    const anims = [];
    for (const p of parts) if (p && p[0]) anims.push(p[0].animate(p[1], Object.assign({ fill: "both" }, p[2])));
    let ended = false;
    const end = () => {
      if (ended) return;
      ended = true;
      fr.tr = null;
      anims.forEach((a) => { try { a.cancel(); } catch (e) { /* ignore */ } });
      cleanup();
    };
    fr.tr = { end, anims };
    if (!anims.length) { end(); return; }
    Promise.all(anims.map((a) => a.finished)).then(end, () => {});
  }
  const finishTransition = (fr) => { if (fr.tr) fr.tr.end(); };

  /* cubic-bezier(x1, y1, x2, y2) as a function of time (for zoom keyframes sampled densely with linear easing) */
  function bezier(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const X = (t) => ((ax * t + bx) * t + cx) * t, Y = (t) => ((ay * t + by) * t + cy) * t, dX = (t) => (3 * ax * t + 2 * bx) * t + cx;
    return (x) => {
      let t = x;
      for (let i = 0; i < 8; i++) { const d = X(t) - x; if (Math.abs(d) < 1e-5) break; const s = dX(t); if (Math.abs(s) < 1e-6) break; t -= d / s; }
      return Y(Math.max(0, Math.min(1, t)));
    };
  }
  const iosCurve = bezier(0.32, 0.72, 0, 1);

  /* iOS-style push: the new CONTENT in from the right; the old drifts to −30 % under a slight dim */
  function pushParts(inPg, outPg) {
    inPg.el.classList.add("is-entering");
    const t = { duration: MS.push, easing: EASE_IOS };
    return [
      [inPg.el, [{ transform: "translateX(100%)" }, { transform: "translateX(0)" }], t],
      [outPg.el, [{ transform: "translateX(0)" }, { transform: "translateX(-30%)" }], t],
      [dimOf(outPg), [{ opacity: 0 }, { opacity: 1 }], t],
    ];
  }
  /* pop = the push reversed; `drag` continues from where an edge swipe let go */
  function popParts(fr, topPg, underPg, drag) {
    const W = fr.screen.offsetWidth;
    const p0 = drag ? Math.min(1, drag / W) : 0;
    const t = { duration: drag ? Math.max(140, MS.push * (1 - p0)) : MS.push, easing: drag ? EASE_OUT : EASE_IOS };
    topPg.el.classList.add("is-entering");
    return [
      [topPg.el, [{ transform: "translateX(" + (drag || 0) + "px)" }, { transform: "translateX(100%)" }], t],
      [underPg.el, [{ transform: "translateX(" + (-30 * (1 - p0)) + "%)" }, { transform: "translateX(0)" }], t],
      [dimOf(underPg), [{ opacity: 1 - p0 }, { opacity: 0 }], t],
    ];
  }
  /*
   * Card ↔ detail (phone): the page is a clip box scaled to the card's rect on BOTH axes (k = 0) up to the full
   * screen (k = 1); its inner layer is counter-scaled so the content keeps a uniform scale (no stretch). The
   * detail's hero holds the tapped card's photo, so the photo itself grows into the hero. Sampled densely on the
   * iOS curve with linear easing, so the counter-scale stays exact at every step.
   */
  function clipFrames(fr, r, from, to) {
    const W = fr.screen.offsetWidth, H = fr.screen.offsetHeight, sx0 = r.w / W, sy0 = r.h / H, N = 18;
    const outer = [], inner = [];
    for (let i = 0; i <= N; i++) {
      const p = i / N, e = iosCurve(p), k = from + (to - from) * e;
      const sx = sx0 + (1 - sx0) * k, sy = sy0 + (1 - sy0) * k;
      outer.push({ offset: p, transform: "translate(" + (r.x * (1 - k)).toFixed(2) + "px, " + (r.y * (1 - k)).toFixed(2) + "px) scale(" + sx.toFixed(4) + ", " + sy.toFixed(4) + ")" });
      inner.push({ offset: p, transform: "scale(1, " + (sx / sy).toFixed(4) + ")" });
    }
    return { outer, inner };
  }
  function zoomParts(fr, inPg, outPg, r) {
    const f = clipFrames(fr, r, 0, 1);
    inPg.el.classList.add("is-zooming");
    inPg.el.style.transformOrigin = "0 0";
    inPg.inner.style.transformOrigin = "0 0";
    outPg.el.style.transformOrigin = (r.x + r.w / 2) + "px " + (r.y + r.h / 2) + "px";
    const t = { duration: MS.zoom, easing: "linear" };
    return [
      [inPg.el, f.outer, t],
      [inPg.inner, f.inner, t],
      [outPg.el, [{ transform: "scale(1)" }, { transform: "scale(0.95)" }], { duration: MS.zoom, easing: EASE_IOS }],
      [dimOf(outPg), [{ opacity: 0 }, { opacity: 1 }], { duration: MS.zoom, easing: EASE_IOS }],
    ];
  }
  /* close a zoomed page: it shrinks uniformly into the card's rect, opaque until ~85 %, then fades onto the card */
  function unzoomParts(fr, topPg, underPg, r) {
    const f = clipFrames(fr, r, 1, 0);
    f.outer.forEach((k) => { k.opacity = k.offset < 0.85 ? 1 : 1 - (k.offset - 0.85) / 0.15; });
    topPg.el.classList.add("is-zooming");
    topPg.el.style.transformOrigin = "0 0";
    topPg.inner.style.transformOrigin = "0 0";
    underPg.el.style.transformOrigin = (r.x + r.w / 2) + "px " + (r.y + r.h / 2) + "px";
    const t = { duration: MS.unzoom, easing: "linear" };
    return [
      [topPg.el, f.outer, t],
      [topPg.inner, f.inner, t],
      [underPg.el, [{ transform: "scale(0.95)" }, { transform: "scale(1)" }], { duration: MS.unzoom, easing: EASE_IOS }],
      [dimOf(underPg), [{ opacity: 1 }, { opacity: 0 }], { duration: MS.unzoom, easing: EASE_IOS }],
    ];
  }
  /* bottom tabs / rail / page tabs: the old content leaves fast, the new fades in with a tiny scale; no slide */
  function tabParts(inPg, outPg) {
    return [
      [inPg.el, [{ opacity: 0, transform: "scale(0.985)" }, { opacity: 1, transform: "scale(1)" }], { duration: MS.tab, easing: "ease-out" }],
      outPg ? [outPg.el, [{ opacity: 1 }, { opacity: 0 }], { duration: MS.tabOut, easing: "ease-in" }] : null,
    ];
  }
  /* desktop page change: the old content exits fast (120 ms), the new fades in (220 ms) rising ~10 px */
  function fadeParts(inPg, outPg) {
    return [
      [inPg.el, [{ opacity: 0 }, { opacity: 1 }], { duration: MS.fade, easing: "ease-out" }],
      [contentOf(inPg), [{ transform: "translateY(10px)" }, { transform: "none" }], { duration: MS.rise, easing: EASE_OUT }],
      outPg ? [outPg.el, [{ opacity: 1 }, { opacity: 0 }], { duration: MS.fadeOut, easing: "ease-in" }] : null,
    ];
  }
  function fadeOutParts(topPg, underPg) {
    return [
      [topPg.el, [{ opacity: 1 }, { opacity: 0 }], { duration: MS.fadeOut, easing: "ease-in" }],
      [underPg.el, [{ opacity: 0 }, { opacity: 0, offset: 0.25 }, { opacity: 1 }], { duration: MS.fade + 40, easing: "ease-out" }],
      [contentOf(underPg), [{ transform: "translateY(10px)" }, { transform: "none" }], { duration: MS.rise, easing: EASE_OUT }],
    ];
  }
  /* "back" with nothing under it: the new page slides in from the left under the old one, which leaves to the right */
  function backNewParts(inPg, outPg) {
    outPg.el.style.zIndex = "2";
    outPg.el.classList.add("is-entering");
    const t = { duration: MS.push, easing: EASE_IOS };
    return [
      [outPg.el, [{ transform: "translateX(0)" }, { transform: "translateX(100%)" }], t],
      [inPg.el, [{ transform: "translateX(-30%)" }, { transform: "translateX(0)" }], t],
      [dimOf(inPg), [{ opacity: 1 }, { opacity: 0 }], t],
    ];
  }

  /* ------------------------------------------------------------------ navigation */

  const originPhoto = (origin) => {
    const img = origin && origin.querySelector("img");
    return img && img.complete && img.naturalWidth ? { src: img.currentSrc || img.src } : null;
  };

  /** open `sl` in frame `fr`. o.kind: "push" | "replace" | "tab" | "reset" | "back-new"; o.animate; o.origin; o.load; o.params */
  function openIn(fr, sl, o) {
    o = o || {};
    finishTransition(fr);
    const kind = o.kind || "push";
    const mobile = fr.kind === "mobile";
    const from = fr.top;
    if (from) {
      from.live = false;
      from.scrollY = from.scroller.scrollTop;
      if (o.activeEl && from.el.contains(o.activeEl)) from.activeEl = o.activeEl;
    }
    const pg = newPage(fr, sl);
    // which tab this page lives in: a pushed page keeps its stack's tab; a tab tap sets it; a reset lets the screen choose
    // always one of NAV_TABS, so screens (restaurant back links, breadcrumbs) can rely on ctx.tab
    const own = NAV_TABS.indexOf(sl.screen) !== -1 ? sl.screen : null;
    pg.tab = (kind === "push" || kind === "replace") && from && from.tab ? from.tab : own || (from && from.tab) || "home";
    pg.params = o.params || null;
    pg.from = from ? { slot: from.slot.id, screen: from.slot.screen, label: from.slot.screenLabel, tab: from.tab } : null;
    const keepOld = kind === "push";
    const old = keepOld ? [] : kind === "replace" ? [from].filter(Boolean) : fr.stack.slice();
    if (kind === "replace" && from) fr.stack.pop();
    if (!keepOld && kind !== "replace") fr.stack = [];
    fr.stack.push(pg);
    while (fr.stack.length > MAX_STACK) unmountPage(fr.stack.shift());
    if (o.origin && from && from.el.contains(o.origin)) {
      pg.originId = "o" + pg.id;
      o.origin.setAttribute("data-ui-origin-id", pg.originId);
      pg.originLicense = o.origin.getAttribute("data-license") || (o.origin.querySelector("[data-license]") || { getAttribute: () => null }).getAttribute("data-license");
    }
    pg.live = true;
    pg.el.classList.add("is-active");
    if (fr.url) fr.url.textContent = "/";
    const animate = !!(o.animate && !reduced && from);
    let type = null, originRect = null;
    if (animate) {
      if (!mobile) type = kind === "tab" ? "tab" : "fade";
      else if (kind === "tab" || kind === "reset") type = "tab";
      else if (kind === "back-new") type = "back-new";
      else if (kind === "push" && o.origin && sl.screen === "restaurant" && from.el.contains(o.origin)) {
        originRect = rectIn(fr, o.origin);
        type = originRect.w > 40 && originRect.h > 24 ? "zoom" : "push";
      } else type = "push";
    }
    pg.zoomed = type === "zoom";
    // a page seen before in this frame comes back instantly; the first visit shows its skeleton
    const key = visitKey(sl);
    const load = o.load != null ? o.load : fr.visited.has(key) ? 0 : undefined;
    fr.visited.add(key);
    const seed = type === "zoom" ? Object.assign({ name: A && A.current ? A.current.name : null }, originPhoto(o.origin) || {}) : null;
    if (o.focus) pg.el.focus({ preventScroll: true });
    mountPage(pg, { load, trigger: o.trigger, reveal: !reduced, seed, onReady: o.focus ? () => focusHeading(pg) : null });
    applyStatus(pg);
    const cleanup = () => { old.forEach(unmountPage); settleFrame(fr); };
    if (!animate) { cleanup(); return; }
    chromeOn(fr, pg);
    if (from) { from.el.classList.remove("is-hidden"); from.el.inert = true; }
    const parts = type === "zoom" ? zoomParts(fr, pg, from, originRect) : type === "push" ? pushParts(pg, from) : type === "back-new" ? backNewParts(pg, from)
      : type === "tab" ? tabParts(pg, from) : fadeParts(pg, from);
    runTransition(fr, parts, cleanup);
  }

  /** pop frame `fr`: slide back, or zoom back into the origin card; o.drag = px already dragged by an edge swipe */
  function popIn(fr, o) {
    o = o || {};
    finishTransition(fr);
    if (fr.stack.length < 2) return false;
    const top = fr.stack.pop();
    const under = fr.top;
    top.live = false;
    under.live = true;
    under.el.classList.remove("is-hidden");
    under.el.classList.add("is-active");
    applyStatus(under);
    if (fr.url) fr.url.textContent = under.url;
    const after = () => {
      unmountPage(top);
      settleFrame(fr);
      if (o.focus) focusBack(under, top);
    };
    if (!o.animate || reduced) { after(); return true; }
    chromeOn(fr, under);
    let parts;
    if (fr.kind === "mobile") {
      const origin = top.zoomed && !o.drag ? findOrigin(under, top) : null;
      const r = origin ? rectIn(fr, origin) : null;
      const visible = r && r.y + r.h > 40 && r.y < fr.screen.offsetHeight - 60 && r.w > 40;
      parts = visible ? unzoomParts(fr, top, under, r) : popParts(fr, top, under, o.drag);
    } else parts = fadeOutParts(top, under);
    top.el.inert = true;
    top.el.style.zIndex = "2";
    runTransition(fr, parts, after);
    return true;
  }
  function findOrigin(under, top) {
    let el = top.originId ? under.el.querySelector('[data-ui-origin-id="' + top.originId + '"]') : null;
    if (!el && top.originLicense) el = under.el.querySelector('[data-ui-origin][data-license="' + top.originLicense + '"]') || under.el.querySelector('[data-license="' + top.originLicense + '"]');
    return el && el.isConnected ? el : null;
  }

  /* focus: the new screen's heading after a navigation; the card/link you came from after Back */
  function focusHeading(pg) {
    if (!pg.el.isConnected || pg.fr.top !== pg) return;
    const a = doc.activeElement;
    if (a && a !== doc.body && a !== pg.el && !(a.classList && a.classList.contains("ui-page"))) return; // the user already moved on
    const hd = pg.root.querySelector("h1, h2");
    if (!hd) { pg.scroller.focus({ preventScroll: true }); return; }
    if (!hd.hasAttribute("tabindex")) hd.setAttribute("tabindex", "-1");
    hd.focus({ preventScroll: true });
  }
  function focusBack(under, top) {
    let el = under.activeEl && under.activeEl.isConnected && under.el.contains(under.activeEl) ? under.activeEl : null;
    if (!el) { const o = findOrigin(under, top); el = o ? o.querySelector("a[href], button") || o : null; }
    if (el) { el.focus({ preventScroll: true }); return; }
    under.el.focus({ preventScroll: true });
    focusHeading(under);
  }

  function setCurrent(sl) {
    current = sl;
    if (sl.option) { store.options[sl.screen] = sl.option; save(); }
    try { history.replaceState(null, "", "#" + sl.id); } catch (e) { /* file:// quirk */ }
    renderPanel();
  }
  const quiet = () => shown().forEach((k) => { const t = frames[k].top; if (t) t.live = false; });

  /**
   * One navigation. `from` = the frame it started in ("desktop" | "mobile"), or null for the page's own Screen/Option
   * tabs and the URL hash. The source frame animates; the other one follows silently (no motion).
   */
  function navigate(from, sl, o) {
    o = o || {};
    quiet(); // pages that are leaving ignore LAB.app's "open"
    if (o.place) A.open(o.place);
    setCurrent(sl);
    for (const k of shown()) {
      const fr = frames[k], own = k === from;
      let kind = o.kind || "push";
      if (!from) kind = "reset";
      if (!own && from && kind === "back-new") kind = "reset";
      openIn(fr, sl, {
        kind, animate: own || !from, origin: own ? o.origin : null, trigger: own ? o.trigger : null, params: o.params || null,
        activeEl: own ? o.activeEl : null, focus: own && o.focus !== false, load: o.load,
      });
    }
  }
  /** Back in frame `from`: it pops with motion; the other frame pops silently (or opens the same screen) */
  function goBack(from, o) {
    o = o || {};
    const fr = frames[from];
    if (!fr || fr.stack.length < 2) return false;
    const target = fr.stack[fr.stack.length - 2];
    quiet();
    // the page we return to shows its own place again; nobody is live, so no page re-renders
    if (target.place && A.current !== target.place) A.open(target.place);
    setCurrent(target.slot);
    for (const k of shown()) {
      const f = frames[k];
      if (k === from) popIn(f, { animate: true, drag: o.drag, focus: o.focus !== false });
      else if (f.stack.length > 1 && f.stack[f.stack.length - 2].slot === target.slot) popIn(f, { animate: false });
      else openIn(f, target.slot, { kind: "reset", animate: false });
    }
    return true;
  }

  /* ------------------------------------------------------------------ in-frame links, edge swipe, action feedback */

  const NAV_TABS = ["home", "nearby", "search", "following", "insights", "account"];
  // actions that stand for a real API call (follow, filter/sort choices, mark read), not for opening a panel
  const ACTIONS = ".uk-chip, .uk-pill, .uk-cat, .uk-follow, .uk-follow-text, [role=menuitemradio], [role=option], [data-ui-action]";
  let lastAction = null;
  function wireFrame(fr) {
    let pending = null;
    // capture: decide before the link's own handlers run (they may call LAB.app.open), so leaving pages stop listening
    fr.screen.addEventListener("click", (e) => {
      if (e.defaultPrevented || e.button > 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest && e.target.closest("a[href^='#']");
      if (!a || !fr.screen.contains(a)) return;
      const raw = decodeURIComponent(a.getAttribute("href").slice(1)).toLowerCase();
      const sl = slotById(raw) || (SCREENS.some((s) => s.id === raw) ? resolve(raw) : null);
      if (!sl) return; // an in-page anchor
      e.preventDefault();
      const tab = !!a.closest(".uk-tabs, .uk-rail, [data-ui-nav='tab']");
      const back = !tab && (a.hasAttribute("data-ui-back") || /(^|[\s_-])back\b/i.test(a.className) || /^back\b/i.test(a.getAttribute("aria-label") || ""));
      if (tab && sl === current && fr.stack.length === 1) { // the tab you're on: back to the top
        fr.scroller.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
        return;
      }
      quiet();
      let params = null;
      try { params = a.dataset.uiParams ? JSON.parse(a.dataset.uiParams) : null; } catch (err) { params = null; }
      const origin = !tab && !back ? a.closest("[data-ui-origin]") || a.closest("article, li, tr") : null;
      const run = () => {
        if (back && fr.stack.length > 1) { goBack(fr.kind); return; }
        navigate(fr.kind, sl, { kind: tab ? "tab" : back ? "back-new" : "push", origin, activeEl: a, trigger: a, params });
      };
      pending = run;
      setTimeout(() => { if (pending === run) { pending = null; run(); } }, 0); // if a handler stopped propagation
    }, true);
    fr.screen.addEventListener("click", () => { if (pending) { const r = pending; pending = null; r(); } });
    // desktop: filter / sort / follow choices pulse the progress bar and stay subtly pressed meanwhile (not panel openers)
    if (fr.kind === "desktop") {
      fr.screen.addEventListener("click", (e) => {
        const b = e.target.closest && e.target.closest("button, [role=menuitemradio], [role=option]");
        if (!b || !fr.screen.contains(b) || b.closest("[data-rail-toggle]")) return;
        lastAction = { el: b, t: performance.now() };
        const opener = b.hasAttribute("aria-haspopup") || (b.hasAttribute("aria-expanded") && !b.matches(".uk-follow, .uk-follow-text"));
        if (!opener && b.matches(ACTIONS) && fr.progress && !fr.progress.running) fr.progress.pulse(b);
      });
    }
  }
  /* follow / unfollow and mark-read change shared state: the desktop bar acknowledges it (pressed state on the control) */
  if (A && A.on) {
    const ack = () => {
      const fr = frames.desktop;
      if (!fr.progress || shown().indexOf("desktop") === -1 || fr.progress.running) return;
      const el = lastAction && performance.now() - lastAction.t < 600 && fr.screen.contains(lastAction.el) ? lastAction.el : null;
      fr.progress.pulse(el);
    };
    A.on("follows", ack);
    A.on("alerts", ack);
  }

  /* phone: drag from the left edge to go back (the back button does the same; this is the touch shortcut) */
  function edge(fr) {
    fr.screen.querySelectorAll(".ui-edge").forEach((x) => x.remove());
    if (fr.kind !== "mobile" || fr.stack.length < 2 || !fr.top) return;
    const strip = h("div", { class: "ui-edge", "aria-hidden": "true" });
    fr.top.el.append(strip);
    let st = null;
    strip.addEventListener("pointerdown", (e) => {
      if (e.button > 0 || fr.tr) return;
      st = { id: e.pointerId, x: e.clientX, lastX: e.clientX, lastT: performance.now(), v: 0, dx: 0, drag: false };
      try { strip.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    });
    strip.addEventListener("pointermove", (e) => {
      if (!st || e.pointerId !== st.id) return;
      const s = fr.scale || 1, now = performance.now();
      st.dx = Math.max(0, (e.clientX - st.x) / s);
      st.v = (e.clientX - st.lastX) / s / Math.max(1, now - st.lastT);
      st.lastX = e.clientX; st.lastT = now;
      if (!st.drag && st.dx > 8) { st.drag = true; dragBegin(fr); }
      if (st.drag) dragMove(fr, st.dx);
    });
    const up = (e) => {
      if (!st || e.pointerId !== st.id) return;
      const s0 = st;
      st = null;
      if (!s0.drag) { passClick(strip, e); return; }
      if (s0.dx > fr.screen.offsetWidth * 0.35 || s0.v > 0.45) { dragClear(fr); goBack(fr.kind, { drag: s0.dx }); }
      else dragCancel(fr, s0.dx);
    };
    strip.addEventListener("pointerup", up);
    strip.addEventListener("pointercancel", (e) => { if (st && st.drag) dragCancel(fr, st.dx); st = null; });
  }
  const underOf = (fr) => fr.stack[fr.stack.length - 2];
  function dragBegin(fr) {
    const top = fr.top, under = underOf(fr);
    chromeOn(fr, under);
    under.el.classList.remove("is-hidden");
    under.el.inert = true;
    top.el.classList.add("is-entering");
    top.el.style.zIndex = "2";
  }
  function dragMove(fr, dx) {
    const top = fr.top, under = underOf(fr), p = Math.min(1, dx / fr.screen.offsetWidth);
    top.el.style.transform = "translateX(" + dx + "px)";
    under.el.style.transform = "translateX(" + -30 * (1 - p) + "%)";
    dimOf(under).style.opacity = String(1 - p);
  }
  function dragClear(fr) {
    [fr.top, underOf(fr)].forEach((pg) => { if (pg) pg.el.style.transform = ""; });
  }
  function dragCancel(fr, dx) {
    const top = fr.top, under = underOf(fr), p = Math.min(1, dx / fr.screen.offsetWidth);
    dragClear(fr);
    const t = { duration: 260, easing: EASE_OUT };
    runTransition(fr, [
      [top.el, [{ transform: "translateX(" + dx + "px)" }, { transform: "translateX(0)" }], t],
      [under.el, [{ transform: "translateX(" + -30 * (1 - p) + "%)" }, { transform: "translateX(-30%)" }], t],
      [dimOf(under), [{ opacity: 1 - p }, { opacity: 1 }], t],
    ], () => settleFrame(fr));
  }
  /* a tap on the edge strip (no drag) goes to whatever is under it */
  function passClick(strip, e) {
    strip.style.pointerEvents = "none";
    const el = doc.elementFromPoint(e.clientX, e.clientY);
    strip.style.pointerEvents = "";
    const target = el && el.closest ? el.closest("a, button, input, select, textarea, label, [role=button], [tabindex]") || el : null;
    if (target && target !== strip && target.click) target.click();
  }

  /** settings changes (palette, type, motion, viewport, phone size): every shown frame restarts on the current screen, instantly */
  function remountAll() {
    layout();
    for (const k of ["desktop", "mobile"]) {
      const fr = frames[k];
      finishTransition(fr);
      if (shown().indexOf(k) === -1) { fr.stack.forEach(unmountPage); fr.stack = []; continue; }
      openIn(fr, current, { kind: "reset", animate: false, load: 0 });
    }
  }
  const mountShown = remountAll;

  /* ------------------------------------------------------------------ tabs + panel */

  const screenTabs = () => Array.from(doc.querySelectorAll("#ui-screens [role=tab]"));
  const optionTabs = () => Array.from(doc.querySelectorAll("#ui-options [role=tab]"));

  function tabKeys(list, e) {
    const tabs = list();
    const i = tabs.indexOf(e.currentTarget);
    let j = -1;
    if (e.key === "ArrowRight") j = (i + 1) % tabs.length;
    else if (e.key === "ArrowLeft") j = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") j = 0;
    else if (e.key === "End") j = tabs.length - 1;
    if (j < 0) return;
    e.preventDefault();
    tabs[j].focus();
    tabs[j].click();
  }

  function buildScreenTabs() {
    const wrap = $("#ui-screens");
    for (const s of SCREENS) {
      const built = slotsOf(s.id).some((x) => x.def);
      wrap.append(h("button", { type: "button", role: "tab", class: "ui-tab", id: "tab-" + s.id, "aria-controls": "ui-panel", "aria-selected": "false", tabindex: "-1", "data-screen": s.id,
        onclick: () => select(resolve(s.id), { focusTab: false }), onkeydown: (e) => tabKeys(screenTabs, e) },
        h("span", { class: "ui-tab__dot" + (built ? " is-built" : ""), "aria-hidden": "true" }),
        s.label,
        h("span", { class: "sr-only" }, built ? "" : ", not built yet"),
        h("span", { class: "ui-tab__picked", "aria-hidden": "true", hidden: true }, LAB.icon("check"))));
    }
  }
  function renderOptionTabs() {
    const wrap = $("#ui-options");
    const list = slotsOf(current.screen).filter((x) => x.option);
    wrap.replaceChildren();
    $("#ui-options-single").hidden = list.length > 0;
    wrap.hidden = !list.length;
    for (const sl of list) {
      wrap.append(h("button", { type: "button", role: "tab", class: "ui-tab", id: "opt-" + sl.id, "aria-controls": "ui-panel", "aria-selected": String(sl === current), tabindex: sl === current ? "0" : "-1",
        onclick: () => select(sl, { focusTab: false }), onkeydown: (e) => tabKeys(optionTabs, e) },
        h("span", { class: "ui-tab__letter", "aria-hidden": "true" }, sl.option.toUpperCase()),
        h("span", { class: "sr-only" }, "Option " + sl.option.toUpperCase() + ", "),
        sl.optionLabel,
        h("span", { class: "sr-only" }, sl.def ? "" : ", not built yet"),
        h("span", { class: "ui-tab__picked", "aria-hidden": "true", hidden: !store.picks["ui:" + sl.id] }, LAB.icon("check"))));
    }
  }
  function renderPanel() {
    const sl = current;
    screenTabs().forEach((t) => {
      const on = t.dataset.screen === sl.screen;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
    });
    renderOptionTabs();
    const panel = $("#ui-panel");
    panel.setAttribute("aria-labelledby", "tab-" + sl.screen + (sl.option ? " opt-" + sl.id : ""));
    const title = $("#ui-title");
    title.replaceChildren(sl.screenLabel, sl.option ? h("span", { class: "ui-panel__opt" }, " · " + sl.option.toUpperCase() + " " + sl.optionLabel) : null);
    const note = $("#ui-note");
    note.replaceChildren(...[sl.def ? null : h("span", { class: "ui-chip-missing" }, "Not built yet"), (sl.def && sl.def.note) || sl.plan || ""].filter((x) => x != null));
    const foot = $("#ui-foot");
    const key = "ui:" + sl.id;
    foot.replaceChildren(...[sl.def ? pickControl(key, titleOf(sl)) : null, notesControl(key, titleOf(sl))].filter(Boolean));
    updatePicks();
  }

  /** the page's own Screen / Option tabs and the URL hash: both frames cross-fade to the slot (stacks reset) */
  function select(sl) { if (sl) navigate(null, sl, { kind: "reset" }); }
  function fromHash() {
    const raw = decodeURIComponent(location.hash.slice(1)).toLowerCase();
    return slotById(raw) || (SCREENS.some((s) => s.id === raw) ? resolve(raw) : null);
  }

  /* ------------------------------------------------------------------ picks + notes */

  function pickControl(key, title) {
    const input = h("input", { type: "checkbox", "data-pick": key, onchange: (e) => setPick(key, e.target.checked) });
    input.checked = !!store.picks[key];
    return h("label", { class: "pick" }, input, h("span", { class: "pick__box", "aria-hidden": "true" }, LAB.icon("check")), h("span", null, "Pick"), h("span", { class: "sr-only" }, " " + title));
  }
  function notesControl(key, title) {
    const id = "note-" + key.replace(/[^a-z0-9]/gi, "-");
    const ta = h("textarea", { id, rows: "2", "data-note": key, placeholder: "What works, what's missing, what to change", oninput: (e) => setNote(key, e.target.value) });
    ta.value = store.notes[key] || "";
    return h("div", { class: "notes" }, h("label", { class: "lab-label", for: id }, "Notes", h("span", { class: "sr-only" }, " on " + title)), ta);
  }
  function setPick(key, on) {
    if (on) store.picks[key] = true; else delete store.picks[key];
    save();
    doc.querySelectorAll('input[data-pick="' + key + '"]').forEach((i) => { i.checked = !!on; });
    updatePicks();
  }
  function setNote(key, text) {
    if (text && text.trim()) store.notes[key] = text; else delete store.notes[key];
    save();
  }
  function updatePicks() {
    const picked = slots.filter((x) => store.picks["ui:" + x.id]);
    $("#bar-count").replaceChildren(h("strong", null, String(picked.length)), picked.length === 1 ? " option picked" : " options picked",
      h("span", { class: "bar__count-extra" }, picked.length ? " · " + picked.map((x) => x.id).join(", ") : ""));
    screenTabs().forEach((t) => { const mark = $(".ui-tab__picked", t); if (mark) mark.hidden = !slotsOf(t.dataset.screen).some((x) => store.picks["ui:" + x.id]); });
    optionTabs().forEach((t) => { const mark = $(".ui-tab__picked", t); if (mark) mark.hidden = !store.picks["ui:" + t.id.slice(4)]; });
  }
  const noteOf = (key) => { const s = (store.notes[key] || "").replace(/\s*\n+\s*/g, " / ").replace(/\s+/g, " ").trim(); return s ? " — " + s : ""; };
  function picksText() {
    const out = ["SafePlate app UI picks (" + core.isoDate(new Date()) + ")"];
    const iconSet = core.iconSet;
    out.push("Palette viewed: " + palette.id + " " + palette.name + " · " + theme + " · Type " + type.id + " " + type.name + " · Icons " + iconSet.id + " " + iconSet.name);
    out.push("");
    const picked = slots.filter((x) => store.picks["ui:" + x.id]);
    out.push("Picked (" + picked.length + "):");
    if (!picked.length) out.push("none");
    picked.forEach((x) => out.push("- " + titleOf(x) + " [" + x.id + "]" + noteOf("ui:" + x.id)));
    const notesOnly = slots.filter((x) => !store.picks["ui:" + x.id] && noteOf("ui:" + x.id));
    if (notesOnly.length) {
      out.push("", "Notes on options not picked:");
      notesOnly.forEach((x) => out.push("- " + titleOf(x) + " [" + x.id + "]" + (x.def ? "" : " (not built yet)") + noteOf("ui:" + x.id)));
    }
    return out.join("\n");
  }
  let msgTimer = 0;
  function flash(text) {
    const el = $("#bar-msg");
    el.textContent = text;
    clearTimeout(msgTimer);
    msgTimer = setTimeout(() => { el.textContent = ""; }, 4000);
  }
  async function copyPicks() {
    const text = picksText();
    UI.qa.lastCopied = text;
    try {
      if (!navigator.clipboard || !navigator.clipboard.writeText) throw new Error("no clipboard API");
      await navigator.clipboard.writeText(text);
      flash("Copied. Paste it into chat.");
    } catch (e) {
      const dlg = $("#copy-dialog"), ta = $("#copy-dialog-text");
      ta.value = text;
      if (!dlg.open) dlg.showModal();
      ta.focus();
      ta.select();
      try { if (doc.execCommand("copy")) flash("Copied. Paste it into chat."); } catch (err) { /* user copies by hand */ }
    }
  }

  /* ------------------------------------------------------------------ QA hooks */

  let readyResolve;
  UI.ready = new Promise((r) => { readyResolve = r; });
  let missing = [];
  UI.qa = {
    lastCopied: "",
    ids: () => slots.filter((x) => x.def).map((x) => x.id),
    slots: () => slots.map((x) => ({ id: x.id, screen: x.screen, option: x.option, title: titleOf(x), built: !!x.def })),
    missing: () => missing.slice(),
    current: () => (current ? current.id : null),
    /** show slot `id` (optionally with viewport "both" | "desktop" | "mobile"); resolves when every frame is ready */
    show(id, viewport) {
      if (viewport) setViewport(viewport);
      const sl = slotById(id);
      if (!sl) return Promise.resolve(false);
      select(sl);
      return UI.qa.ready();
    },
    /** resolves when every shown frame's top page has mounted, its skeleton is gone and no transition runs */
    ready() {
      const idle = () => new Promise((r) => { const t0 = performance.now(); (function poll() { if (shown().every((k) => !frames[k].tr) || performance.now() - t0 > 3000) r(); else setTimeout(poll, 30); })(); });
      return Promise.all(shown().map((k) => (frames[k].top ? frames[k].top.settled : null))).then(idle).then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true)))));
    },
    frames: () => shown(),
    /** navigation from inside frame `kind` (as a tap would): go(kind, "restaurant", { origin }) / back(kind) */
    go(kind, target, opts) { const sl = slotById(target) || resolve(target); if (sl) navigate(kind, sl, Object.assign({ kind: "push" }, opts || {})); },
    back: (kind) => goBack(kind),
    stack: (kind) => frames[kind].stack.map((p) => p.slot.id),
    /** pin the simulated load (ms; null = the varied 350–700 ms) */
    setLoad(ms) { fixedLoad = ms == null ? null : +ms; },
    /** pause every running frame transition at fraction t (0–1) for a mid-transition screenshot; release() resumes */
    freeze(t) {
      const list = doc.getAnimations().filter((a) => { const el = a.effect && a.effect.target; const tm = a.effect && a.effect.getTiming(); return el && el.closest && el.closest(".ui-screen") && tm && isFinite(tm.duration) && tm.iterations !== Infinity && a.playState !== "finished"; });
      // the transitions of one navigation start together: freeze them all at the same elapsed time
      const end = (a) => (a.effect.getTiming().delay || 0) + a.effect.getTiming().duration;
      const total = Math.max(0, ...list.map(end));
      list.forEach((a) => { a.pause(); a.currentTime = Math.min(end(a), total * t); });
      return list.length;
    },
    release() { doc.getAnimations().forEach((a) => { if (a.playState === "paused") a.play(); }); },
    progress: () => ({ running: !!(frames.desktop.progress && frames.desktop.progress.running), value: frames.desktop.progress ? frames.desktop.progress.value : 0 }),
    /** scroll frame `kind` to p (0–1 of its range, or "end"); returns { top, max } */
    scroll(kind, p) {
      const sc = frames[kind].scroller, max = Math.max(0, sc.scrollHeight - sc.clientHeight);
      sc.scrollTop = p === "end" ? max : Math.round(max * p);
      return { top: sc.scrollTop, max };
    },
    /** phone width 390 | 320 (remounts the phone frame) */
    phone(w) { phone = PHONES[w] || PHONES[390]; mountShown(); return UI.qa.ready(); },
    setReduced: (v) => setReduced(v, false),
    setPalette: (id, th) => applyPalette(id, th, false) || remountAll(),
    setType: (id) => applyType(id, false),
    setIcons: (id) => applyIcons(id, false),
    setPick, setNote, picksText, copy: copyPicks,
    selectors: { frame: (kind) => '.ui-frame[data-frame="' + kind + '"]', screen: (kind) => '.ui-screen[data-viewport="' + kind + '"]' },
  };

  /* ------------------------------------------------------------------ build */

  function setViewport(v) {
    store.viewport = v === "desktop" || v === "mobile" ? v : "both";
    save();
    doc.querySelectorAll("#ui-viewport [data-viewport]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.viewport === store.viewport)));
    if (built) remountAll();
  }

  function buildControls() {
    const selPal = $("#ctl-palette");
    PALETTES.forEach((p) => selPal.append(h("option", { value: p.id }, p.id + " · " + p.name)));
    selPal.addEventListener("change", () => applyPalette(selPal.value, theme, true));
    $("#ctl-theme").addEventListener("change", (e) => applyPalette(palette.id, e.target.value, true));
    const selType = $("#ctl-type");
    core.TYPES.forEach((t) => selType.append(h("option", { value: t.id }, t.id + " · " + t.name)));
    selType.addEventListener("change", () => applyType(selType.value, true));
    const selIcons = $("#ctl-icons");
    core.ICONSETS.forEach((s) => selIcons.append(h("option", { value: s.id }, s.id + " · " + s.name)));
    selIcons.addEventListener("change", () => applyIcons(selIcons.value, true));
    $("#ctl-motion").addEventListener("click", () => setReduced(!reduced, true));
    doc.querySelectorAll("#ui-viewport [data-viewport]").forEach((b) => b.addEventListener("click", () => setViewport(b.dataset.viewport)));
    $("#ui-reset").addEventListener("click", () => { if (LAB.app) { LAB.app.reset(); } remountAll(); flash("Frames reset."); });
    $("#bar-copy").replaceChildren(LAB.icon("copy"), "Copy my picks");
    $("#bar-copy").addEventListener("click", copyPicks);
  }

  function build() {
    buildSlots();
    const stg = $("#ui-stage");
    stg.append(frames.desktop.fig, frames.mobile.fig);
    buildControls();
    applyPalette(palette.id, theme, false);
    applyType(type.id, false);
    applyIcons(store.icons || "I1", false);
    setReduced(reduced, false);
    buildScreenTabs();
    doc.querySelectorAll("#ui-viewport [data-viewport]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.viewport === store.viewport)));
    current = fromHash() || resolve(SCREENS[0].id);
    renderPanel();
    built = true;
    layout();
    navigate(null, current, { kind: "reset" });

    window.addEventListener("hashchange", () => {
      const sl = fromHash();
      if (!sl || sl === current) return;
      select(sl);
    });
    let rt = 0;
    new ResizeObserver(() => { cancelAnimationFrame(rt); rt = requestAnimationFrame(layout); }).observe(stg);
    const nav = $("#ui-nav");
    new ResizeObserver(() => html.style.setProperty("--nav-h", nav.offsetHeight + "px")).observe(nav);
    requestAnimationFrame(() => readyResolve(true));
  }

  // the kit first, then the screen files, in order (missing files become placeholders)
  Promise.all([core.loadScript("ui/kit.js", true)].concat(FILES.map((n) => core.loadScript("ui/" + n + ".js", true).then((ok) => ({ n, ok }))))).then((res) => {
    if (!res[0]) console.error("[ui] ui/kit.js didn't load");
    missing = res.slice(1).filter((r) => !r.ok).map((r) => r.n);
    build();
  });
})();
