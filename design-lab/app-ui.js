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
  const $ = (sel, root) => (root || doc).querySelector(sel);
  const params = new URLSearchParams(location.search);
  const QA = params.has("qa");
  const UI = (window.UI = window.UI || {});
  UI.version = "1D-shell-1";
  if (window.UI_ICONS && window.UI_ICONS.base) core.addGlyphs(window.UI_ICONS.base);

  const SCREENS = window.UI_SCREENS || [];
  const FILES = window.UI_FILES || [];
  const DESKTOP = { w: 1440, h: 900, chrome: 40 };
  const BEZEL = 12;
  const PHONES = { 390: { w: 390, h: 844 }, 320: { w: 320, h: 700 } };
  let phone = PHONES[params.get("phone")] || PHONES[390];

  /* ------------------------------------------------------------------ storage */

  const KEY = "safeplate-ui-v1";
  const store = { picks: {}, notes: {}, palette: "A1", theme: "light", type: "T5", icons: "I2", viewport: "both", options: {} };
  if (!QA) {
    try { Object.assign(store, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) { /* storage blocked */ }
  }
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
    html.dataset.palette = palette.id;
    html.dataset.theme = theme;
    html.style.colorScheme = theme;
    $("#ctl-palette").value = palette.id;
    $("#ctl-theme").value = theme;
    if (user && built) remountAll();
  }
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

  function buildFrame(kind) {
    const desktop = kind === "desktop";
    const root = h("div", { class: "ui-root" });
    const scroller = h("div", { class: "ui-scroll", tabindex: "0", role: "region" }, root);
    const screen = h("div", { class: "ui-screen", "data-viewport": kind }, scroller);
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
    return { kind, fig, fit, device, screen, scroller, root, url, cap, m: null, scale: 1 };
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

  /* ------------------------------------------------------------------ mounting */

  let uidSeq = 0;
  function mountFrame(fr) {
    unmountFrame(fr);
    const sl = current;
    const desktop = fr.kind === "desktop";
    fr.scroller.scrollTop = 0;
    fr.scroller.scrollLeft = 0;
    fr.screen.classList.remove("is-overlay", "is-light");
    fr.scroller.setAttribute("aria-label", titleOf(sl) + ", " + (desktop ? "desktop frame, " + DESKTOP.w + " by " + DESKTOP.h : "phone frame, " + phone.w + " by " + phone.h));
    if (fr.url) fr.url.textContent = "/";
    fr.root.replaceChildren();
    if (!sl.def) { placeholder(fr, sl); return; }

    const ab = new AbortController();
    const gctx = window.gsap ? gsap.context(() => {}, fr.root) : null;
    const m = { def: sl.def, fr, ab, gctx, inst: null, dead: false };
    const sz = sizeOf(fr.kind);
    const ctx = {
      viewport: fr.kind, isMobile: !desktop, isDesktop: desktop,
      label: desktop ? "desktop" : "phone",
      width: sz.w, height: sz.h,
      reducedMotion: reduced,
      scroller: fr.scroller, frame: fr.screen, signal: ab.signal,
      slot: { id: sl.id, screen: sl.screen, option: sl.option },
      kit: UI.kit,
      /** gsap tweens/timelines made after mount (in handlers, timers) — reverted on unmount */
      add(fn) { if (!gctx) return fn(); let out; gctx.add(() => { out = fn(); }); return out; },
      /** unique id per instance (desktop and phone mount the same screen side by side) */
      uid(name) { return "u" + fr.kind[0] + (++uidSeq) + "-" + (name || "id"); },
      /** path shown in the desktop browser bar */
      setUrl(path) { if (fr.url) fr.url.textContent = path || "/"; },
      /** phone status bar: "solid" (default, content starts below it) | "overlay" (content under it, dark text) | "overlay-light" (white text over a photo) */
      statusBar(mode) {
        const over = mode === "overlay" || mode === "overlay-light";
        fr.screen.classList.toggle("is-overlay", over);
        fr.screen.classList.toggle("is-light", mode === "overlay-light");
      },
      href: (screen, option) => UI.href(screen, option),
      /** open another screen (switches the tabs; both frames remount). opts.place sets LAB.app's open place first. */
      go(screen, opts) {
        if (opts && opts.place && LAB.app) LAB.app.open(opts.place);
        const target = resolve(screen, opts && opts.option);
        if (target) navigate(target.id, fr.kind);
      },
    };
    m.ctx = ctx;
    fr.m = m;
    let ret;
    try {
      if (gctx) gctx.add(() => { ret = sl.def.mount(fr.root, ctx); }); else ret = sl.def.mount(fr.root, ctx);
    } catch (e) {
      failed(m, e);
      m.ready = Promise.resolve(null);
      return;
    }
    m.ready = Promise.resolve(ret).then((inst) => {
      if (m.dead) { try { inst && inst.destroy && inst.destroy(); } catch (e) { /* ignore */ } return null; }
      m.inst = inst || {};
      syncScrollbar(fr);
      return m.inst;
    }, (e) => { failed(m, e); return null; });
  }
  function failed(m, e) {
    console.error("[ui] screen " + m.def.id + " (" + m.fr.kind + ") failed to mount:", e);
    m.fr.root.append(h("p", { class: "ui-error" }, "Screen " + m.def.id + " didn't mount: " + (e && e.message ? e.message : e)));
  }
  function unmountFrame(fr) {
    const m = fr.m;
    fr.m = null;
    if (!m || m.dead) return;
    m.dead = true;
    try { m.ab.abort(); } catch (e) { /* ignore */ }
    try { if (m.inst && m.inst.destroy) m.inst.destroy(); } catch (e) { console.error("[ui] screen " + m.def.id + " destroy() threw:", e); }
    try { if (m.gctx) m.gctx.revert(); } catch (e) { /* ignore */ }
    fr.root.querySelectorAll("video").forEach((v) => { try { v.pause(); v.removeAttribute("src"); v.load(); } catch (e) { /* ignore */ } });
    fr.root.replaceChildren();
  }
  /* fixed bars inside the frame stop at the scroller's scrollbar, as they do in a real browser */
  function syncScrollbar(fr) {
    requestAnimationFrame(() => fr.screen.style.setProperty("--ui-sbw", Math.max(0, fr.scroller.offsetWidth - fr.scroller.clientWidth) + "px"));
  }
  function placeholder(fr, sl) {
    fr.root.append(h("div", { class: "ui-missing" },
      h("span", { class: "ui-missing__ring" }, LAB.icon("kitchen")),
      h("h3", null, "Not built yet"),
      h("p", null, titleOf(sl) + ". " + (sl.plan || "")),
      h("p", { class: "lab-mono" }, "design-lab/ui/" + sl.id + ".js")));
  }
  function mountShown() {
    layout();
    for (const kind of ["desktop", "mobile"]) {
      if (shown().indexOf(kind) !== -1) mountFrame(frames[kind]);
      else unmountFrame(frames[kind]);
    }
  }
  function remountAll() { mountShown(); }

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

  /** select a slot: update tabs + panel, remount the frames, write the hash */
  function select(sl, opts) {
    if (!sl) return;
    opts = opts || {};
    current = sl;
    if (sl.option) { store.options[sl.screen] = sl.option; save(); }
    if (!opts.fromHash) { try { history.replaceState(null, "", "#" + sl.id); } catch (e) { /* file:// quirk */ } }
    renderPanel();
    mountShown();
    if (opts.focusFrame && frames[opts.focusFrame].fig.hidden === false) frames[opts.focusFrame].scroller.focus({ preventScroll: true });
  }
  /* in-frame links (href="#search") and ctx.go(): keep keyboard focus in the frame that was used */
  function navigate(id, fromKind) {
    const sl = slotById(id) || resolve(id);
    if (!sl) return;
    select(sl, { focusFrame: fromKind });
  }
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
    ready() { return Promise.all(shown().map((k) => (frames[k].m ? frames[k].m.ready : Promise.resolve(null)))).then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))); },
    frames: () => shown(),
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
    if (built) mountShown();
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
    applyIcons(store.icons || "I2", false);
    setReduced(reduced, false);
    buildScreenTabs();
    doc.querySelectorAll("#ui-viewport [data-viewport]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.viewport === store.viewport)));
    current = fromHash() || resolve(SCREENS[0].id);
    renderPanel();
    built = true;
    mountShown();
    try { history.replaceState(null, "", "#" + current.id); } catch (e) { /* file:// quirk */ }

    window.addEventListener("hashchange", () => {
      const sl = fromHash();
      if (!sl || sl === current) return;
      const inFrame = ["desktop", "mobile"].find((k) => frames[k].fig.contains(doc.activeElement));
      select(sl, { fromHash: true, focusFrame: inFrame });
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
