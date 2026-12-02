/* SafePlate app UI kit (UI.kit): the shared app pieces every screen in app-ui.html builds with.
   Classic script, loaded by app-ui.js before the screen files. Styles: ui/kit.css (tokens on .ui-screen).
   Layout patterns follow research/app-ui/doordash-patterns.md ([P] values are SafePlate's own); names,
   copy, icons and photos are ours. Data comes from LAB.mock's canonical roster via LAB.app (app.js).
   Every component takes `ctx` where it needs ids, labels or links, because the desktop and the phone
   frame mount the same screen side by side in one document. */
(function () {
  "use strict";
  const LAB = window.LAB, UI = window.UI;
  if (!LAB || !UI || !LAB.app) { console.error("[ui] kit.js needs lab.js (core), app.js and app-ui.js first"); return; }
  const h = LAB.h;
  const A = LAB.app;
  const K = (UI.kit = {});

  K.h = h;
  /** K.icon("home", { size, label }) — LAB.icon; follows the Icons switcher (app glyphs from ui/icons.js) */
  K.icon = (concept, opts) => LAB.icon(opts && opts.filled && FILLED.indexOf(concept) !== -1 ? concept + ".fill" : concept, opts);
  /** concepts with a filled twin ("home.fill", from ui/icons.js): K.icon(c, { filled: true }) for the active tab / rail item */
  const FILLED = ["home", "map", "search", "follow", "chart", "user", "bell"];
  /** K.status("pass" | "conditional" | "fail", "2026-11-12", { size: "sm" | "lg" }) — icon + label + date sticker */
  K.status = (kind, date, opts) => { const el = LAB.status(kind, date, opts); el.classList.add("uk-status"); return el; };
  K.formatDate = LAB.formatDate;

  const injected = new Set();
  /** K.css("home-a", cssText): inject a screen's own CSS once (prefix its classes with the screen id) */
  K.css = function (id, text) {
    if (injected.has(id)) return;
    injected.add(id);
    document.head.append(h("style", { "data-ui-css": id }, text));
  };
  const cx = (...a) => a.filter(Boolean).join(" ");
  /** landmark / region names carry the frame ("SafePlate, phone") so the two instances stay distinct */
  K.label = (ctx, name) => name + ", " + ctx.label;

  /* ------------------------------------------------------------------ data */

  const HERE = { lat: 42.3398, lng: -71.0892, area: "Fenway", near: "near Northeastern" };
  const toRad = (d) => (d * Math.PI) / 180;
  function miles(a, b) {
    const R = 3958.8, dLat = toRad(b.lat - a.lat), dLng = toRad(b.lng - a.lng);
    const s = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(s));
  }
  const DAY = 86400000;
  const daysBetween = (a, b) => Math.round((A.parse(b) - A.parse(a)) / DAY);
  let improvedCache = null;

  K.data = {
    /** the mock "you are here" (location is used per request only; never stored) */
    here: HERE,
    asOf: "2026-11-01",
    asOfLabel: "Nov 1, 2026",
    get now() { return A.now; },
    places: () => A.places(),
    place: A.place,
    detail: A.detail,
    cuisine: A.cuisineOf,
    cuisineGroup: A.cuisineGroup,
    cuisineGroups: A.CUISINE_GROUPS,
    band: A.band,
    ago: A.ago,
    miles: (p) => miles(HERE, p),
    distanceLabel: (p) => { const d = miles(HERE, p); return (d < 0.1 ? "0.1" : d < 10 ? d.toFixed(1) : Math.round(d)) + " mi"; },
    /** places within `max` miles, nearest first */
    nearby(n, max) { max = max || 1.6; return A.places().map((p) => [p, miles(HERE, p)]).filter((x) => x[1] <= max).sort((a, b) => a[1] - b[1]).slice(0, n || 24).map((x) => x[0]); },
    /** nearby places, most recently inspected first */
    recent(n, max) { return K.data.nearby(400, max || 1.6).sort((a, b) => b.inspected.localeCompare(a.inspected)).slice(0, n || 12); },
    following: () => A.follows().map((f) => f.place),
    isFollowing: (p) => A.isFollowing(p),
    alerts: () => A.alerts(),
    unread: () => A.unread(),
    /** RecoveryInsight-shaped: latest result pass after an earlier fail → { place, failDate, nextPassDate, daysToRecover } */
    improved(n) {
      if (!improvedCache) {
        improvedCache = [];
        for (const p of A.places()) {
          if (p.result !== "pass") continue;
          const ins = A.detail(p).inspections; // newest first
          const fi = ins.findIndex((v) => v.result === "fail");
          if (fi < 1) continue;
          const next = ins.slice(0, fi).reverse().find((v) => v.result === "pass");
          if (!next) continue;
          improvedCache.push({ place: p, failDate: ins[fi].date, nextPassDate: next.date, daysToRecover: daysBetween(ins[fi].date, next.date) });
        }
        improvedCache.sort((a, b) => b.failDate.localeCompare(a.failDate));
      }
      return improvedCache.slice(0, n || 12);
    },
    /**
     * the list a Home row stands for, for "See all": preset("recent" | "following" | "improved") →
     * { id, title, sub, ids: [license no.], sort } (Search shows it as a removable context chip)
     */
    preset(id) {
      if (id === "following") return { id, title: "Places you follow", sub: "Newest result first", ids: K.data.following().map((p) => p.id), sort: "recent" };
      if (id === "improved") return { id, title: "Most improved", sub: "Passed again after a failed inspection", ids: K.data.improved(60).map((x) => x.place.id), sort: "recent" };
      if (id === "recent") return { id, title: "Recently inspected near you", sub: "Newest City results first", ids: K.data.nearby(400, 1.6).map((p) => p.id), sort: "recent" };
      return null;
    },
    /** neighborhoods nearest the mock location first: [{ id, label, count }] */
    neighborhoods(n) {
      const by = new Map();
      for (const p of A.places()) {
        const e = by.get(p.neighborhood) || { id: p.neighborhood, label: p.neighborhood, count: 0, d: 0 };
        e.count++; e.d += miles(HERE, p);
        by.set(p.neighborhood, e);
      }
      return Array.from(by.values()).sort((a, b) => a.d / a.count - b.d / b.count).slice(0, n || 99).map((e) => ({ id: e.id, label: e.label, count: e.count }));
    },
  };

  /* Photos: generic dishes and rooms by kind of place (no real restaurants, no faces). Decorative: alt="". */
  const PHOTO_BY_KIND = {
    "Kitchen": "salad-blue-bowl", "Noodle House": "pho-overhead", "Bagel Co.": "bagels-stacked", "Taqueria": "tacos-beef-cilantro",
    "Oyster Bar": "oysters-on-ice", "Dumpling Room": "dumplings-pan-fried", "Bakery": "croissants-baking-sheet", "Pho": "pho-overhead",
    "Slice": "pizza-slice-paper", "Curry House": "curry-steel-bowls", "Diner": "eggs-carton-grid", "Café": "bistro-tables-plants",
    "Sushi Counter": "sushi-salmon-pink", "Cannoli Shop": "cannoli-orange", "Chowder Hall": "clam-chowder", "Grill": "spice-tin",
    "Market": "bell-peppers-market", "Tea Room": "table-setting-glassware",
  };
  const PHOTO_BY_GROUP = { bakery: "croissants-baking-sheet", noodles: "pho-overhead", seafood: "sushi-salmon-pink", grill: "eggs-carton-grid", pizza: "pizza-slice-paper", mexican: "tacos-beef-cilantro", indian: "curry-steel-bowls", market: "bell-peppers-market" };
  K.photoId = (p) => { const k = Object.keys(PHOTO_BY_KIND).find((s) => p.name.endsWith(" " + s)); return k ? PHOTO_BY_KIND[k] : "table-detail-wood"; };
  K.groupPhotoId = (groupId) => PHOTO_BY_GROUP[groupId] || "table-detail-wood";
  /** K.photo(place | mediaId, { sizes, eager, class }) → <img alt=""> (decorative; the name carries the meaning) */
  K.photo = function (p, opts) {
    opts = opts || {};
    const id = typeof p === "string" ? p : K.photoId(p);
    if (!LAB.media[id]) return h("span", { class: "uk-photo-missing", "aria-hidden": "true" });
    return LAB.media.img(id, { alt: "", sizes: opts.sizes || "300px", eager: opts.eager, class: opts.class || null });
  };

  /* ------------------------------------------------------------------ navigation model */

  const NAV = [
    { id: "home", label: "Home", icon: "home" },
    { id: "nearby", label: "Nearby", icon: "map" },
    { id: "search", label: "Search", icon: "search" },
    { id: "following", label: "Following", icon: "follow", badge: true },
    { id: "insights", label: "Insights", icon: "chart" },
    { id: "account", label: "Account", icon: "user" },
  ];
  const TABS = ["home", "nearby", "search", "following", "account"]; // 5 tabs [P]; Nearby added with the map screens
  K.NAV = NAV;
  K.TABS = TABS;

  /** unread count badge that stays in sync with LAB.app alerts */
  function unreadBadge(ctx, cls) {
    const b = h("span", { class: cls || "uk-badge", "aria-hidden": "true" });
    const sr = h("span", { class: "sr-only" });
    const paint = () => { const n = A.unread(); b.textContent = String(n); b.hidden = !n; sr.textContent = n ? ", " + n + " new alert" + (n === 1 ? "" : "s") : ""; };
    paint();
    A.on("alerts", paint, ctx.signal);
    return [b, sr];
  }

  /* ------------------------------------------------------------------ buttons */

  /**
   * K.button({ label, variant: "primary" | "secondary" | "tertiary", size: "sm" | "md" | "lg", icon, iconEnd,
   *            href, onClick, type, full, pressed, srLabel, class }) → <a> | <button>
   */
  K.button = function (o) {
    const tag = o.href ? "a" : "button";
    const el = h(tag, {
      class: cx("uk-btn", "uk-btn--" + (o.variant || "secondary"), "uk-btn--" + (o.size || "md"), o.full && "uk-btn--full", o.class),
      href: o.href || null, type: o.href ? null : o.type || "button", onclick: o.onClick || null,
      "aria-pressed": o.pressed == null ? null : String(!!o.pressed),
    }, o.icon ? K.icon(o.icon) : null, h("span", null, o.label), o.srLabel ? h("span", { class: "sr-only" }, " " + o.srLabel) : null, o.iconEnd ? K.icon(o.iconEnd) : null);
    return el;
  };
  /** K.iconButton({ icon, label, href, onClick, variant: "plain" | "surface" | "outline", badge: ctx, pressed, class }) */
  K.iconButton = function (o) {
    const tag = o.href ? "a" : "button";
    const kids = [K.icon(o.icon)];
    if (o.badge) kids.push(...unreadBadge(o.badge));
    const el = h(tag, {
      class: cx("uk-ib", "uk-ib--" + (o.variant || "plain"), o.class),
      href: o.href || null, type: o.href ? null : "button", onclick: o.onClick || null,
      "aria-label": o.badge ? null : o.label, "aria-pressed": o.pressed == null ? null : String(!!o.pressed),
    }, o.badge ? h("span", { class: "sr-only" }, o.label) : null, ...kids);
    return el;
  };

  /* ------------------------------------------------------------------ chrome: brand, rail, top bar, tab bar */

  /** K.brand(ctx) → link to Home: our own mark (a plate ring) + "SafePlate" */
  K.brand = function (ctx, opts) {
    opts = opts || {};
    return h("a", { class: cx("uk-brand", opts.class), href: ctx.href("home") },
      h("span", { class: "uk-brand__mark", "aria-hidden": "true" }, h("i")),
      h("span", { class: "uk-brand__word" }, "SafePlate"), opts.city === false ? null : h("span", { class: "uk-brand__city" }, "Boston"));
  };

  /* ---- rail collapse (desktop): remembered in localStorage; every desktop app shell follows it ---- */
  const RAIL_KEY = "safeplate-ui-rail";
  let railCollapsed = false;
  try { railCollapsed = localStorage.getItem(RAIL_KEY) === "collapsed"; } catch (e) { /* storage blocked */ }
  K.railCollapsed = () => railCollapsed;
  /** a hover/focus tooltip for an icon-only control (the control keeps its aria-label) */
  const tip = (text) => h("span", { class: "uk-tip", "aria-hidden": "true" }, text);
  /**
   * K.setRail(collapsed, { app, focus }) — slide the rail out/in (transform, ~300 ms) while the content area
   * widens (FLIP: final layout at once, content glides from its old x). Other open shells switch instantly.
   */
  K.setRail = function (collapsed, o) {
    o = o || {};
    railCollapsed = !!collapsed;
    try { localStorage.setItem(RAIL_KEY, railCollapsed ? "collapsed" : "open"); } catch (e) { /* storage blocked */ }
    const app = o.app;
    const reduced = UI.reducedMotion;
    const movers = app ? [app.querySelector(".uk-main"), ...app.querySelectorAll(".uk-top > :not(.uk-top__end):not(.uk-top__menu):not(.uk-top__brand)")].filter(Boolean) : [];
    const before = movers.map((el) => el.getBoundingClientRect().left);
    const scale = app ? (app.getBoundingClientRect().width / app.offsetWidth) || 1 : 1;
    document.querySelectorAll(".uk-app.is-desktop").forEach((el) => {
      el.classList.toggle("is-rail-collapsed", railCollapsed);
      el.querySelectorAll("[data-rail-toggle]").forEach((b) => b.setAttribute("aria-expanded", String(!railCollapsed)));
    });
    if (app && !reduced) {
      // one curve, one duration: the rail slides while the content glides from where it was
      const t = { duration: 320, easing: "cubic-bezier(0.32, 0.72, 0, 1)" };
      const rail = app.querySelector(".uk-rail");
      app.classList.add("is-rail-anim");
      const anims = [];
      movers.forEach((el, i) => {
        const dx = (before[i] - el.getBoundingClientRect().left) / scale;
        if (Math.abs(dx) > 0.5) anims.push(el.animate([{ transform: "translateX(" + dx + "px)" }, { transform: "none" }], t));
      });
      if (rail) {
        anims.push(rail.animate(railCollapsed ? [{ transform: "translateX(0)" }, { transform: "translateX(-100%)" }] : [{ transform: "translateX(-100%)" }, { transform: "translateX(0)" }], t));
        const inner = Array.from(rail.children);
        inner.forEach((c) => anims.push(c.animate(railCollapsed ? [{ opacity: 1 }, { opacity: 0, offset: 0.6 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 0, offset: 0.35 }, { opacity: 1 }], t)));
      }
      app.querySelectorAll(railCollapsed ? ".uk-top__menu, .uk-top__brand" : ".uk-rail__toggle").forEach((el) => anims.push(el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, delay: 120, easing: "ease-out", fill: "backwards" })));
      Promise.all(anims.map((a) => a.finished.catch(() => null))).then(() => app.classList.remove("is-rail-anim"));
    }
    if (app && o.focus) {
      const target = app.querySelector(railCollapsed ? ".uk-top__menu" : ".uk-rail__toggle");
      if (target) setTimeout(() => target.focus({ preventScroll: true }), reduced ? 0 : 60);
    }
    document.dispatchEvent(new CustomEvent("ui:rail", { detail: { collapsed: railCollapsed } }));
  };
  const railToggle = (ctx, railId, cls, label) => {
    const b = h("button", { type: "button", class: "uk-ib uk-ib--plain " + cls, "aria-label": label, "aria-controls": railId, "aria-expanded": String(!railCollapsed), "data-rail-toggle": "" },
      K.icon("sidebar"), tip(label));
    b.addEventListener("click", () => K.setRail(!railCollapsed, { app: b.closest(".uk-app"), focus: true }));
    return b;
  };

  /** K.rail(ctx, { active, id }) — desktop left rail: brand + collapse button, the six destinations (active = filled icon), data credit */
  K.rail = function (ctx, opts) {
    opts = opts || {};
    const id = opts.id || ctx.uid("rail");
    return h("nav", { class: "uk-rail", id, "aria-label": K.label(ctx, "SafePlate") },
      h("div", { class: "uk-rail__head" }, K.brand(ctx, { city: false }), railToggle(ctx, id, "uk-rail__toggle", "Collapse sidebar")),
      h("ul", { class: "uk-rail__list" }, NAV.map((n) => h("li", null,
        h("a", { class: "uk-rail__a", href: ctx.href(n.id), "aria-current": n.id === opts.active ? "page" : null },
          K.icon(n.icon, { filled: n.id === opts.active }), h("span", { class: "uk-rail__label" }, n.label), n.badge ? unreadBadge(ctx, "uk-rail__count") : null)))),
      h("p", { class: "uk-rail__foot" }, "Data: City of Boston, Analyze Boston", h("br"), "Results as of " + K.data.asOfLabel));
  };

  /** K.location(ctx, { onChange }) — location chip: pin + area + chevron; a small menu to change it.
      "Use my location" says plainly that location is used for this search only. */
  K.location = function (ctx, opts) {
    opts = opts || {};
    const id = ctx.uid("loc");
    const label = h("span", { class: "uk-loc__area" }, HERE.area);
    const sub = h("span", { class: "uk-loc__sub" }, HERE.near);
    const btn = h("button", { type: "button", class: "uk-loc__btn", "aria-expanded": "false", "aria-controls": id },
      K.icon("pin"), h("span", { class: "uk-loc__text" }, h("span", { class: "sr-only" }, "Showing places near "), label, sub), K.icon("chevron-down", { class: "uk-loc__chev" }));
    const choices = [{ id: "here", area: "Current location", sub: "Used for this search only, never stored", icon: "navigate" }]
      .concat(K.data.neighborhoods(5).map((n) => ({ id: n.id, area: n.label, sub: n.id === HERE.area ? HERE.near : "Neighborhood", icon: "pin" })));
    let value = HERE.area;
    const list = h("ul", { class: "uk-pop__list" });
    const pop = h("div", { class: "uk-pop", id, hidden: true }, h("p", { class: "uk-pop__title" }, "Show places near"), list);
    function choose(c) {
      value = c.id;
      // the mock resolves "current location" to the Fenway point; a real request sends it once and forgets it
      label.textContent = c.id === "here" ? HERE.area : c.area;
      sub.textContent = c.id === "here" ? "current location" : c.id === HERE.area ? HERE.near : "neighborhood";
      close(true);
      if (opts.onChange) opts.onChange(c.id === "here" ? HERE.area : c.id);
    }
    function paint() {
      list.replaceChildren(...choices.map((c) => h("li", null, h("button", { type: "button", class: "uk-pop__opt", "aria-pressed": String(c.id === value), onclick: () => choose(c) },
        K.icon(c.icon), h("span", null, h("span", { class: "uk-pop__main" }, c.area), h("span", { class: "uk-pop__sub" }, c.sub)), c.id === value ? K.icon("check", { class: "uk-pop__check" }) : null))));
    }
    function open() { paint(); pop.hidden = false; btn.setAttribute("aria-expanded", "true"); const first = pop.querySelector("button"); if (first) first.focus(); }
    function close(focus) { if (pop.hidden) return; pop.hidden = true; btn.setAttribute("aria-expanded", "false"); if (focus) btn.focus(); }
    btn.addEventListener("click", () => (pop.hidden ? open() : close(false)));
    const wrap = h("div", { class: "uk-loc" }, btn, pop);
    wrap.addEventListener("keydown", (e) => { if (e.key === "Escape" && !pop.hidden) { e.stopPropagation(); close(true); } });
    ctx.frame.addEventListener("pointerdown", (e) => { if (!wrap.contains(e.target)) close(false); }, { signal: ctx.signal });
    wrap.addEventListener("focusout", (e) => { if (e.relatedTarget && !wrap.contains(e.relatedTarget)) close(false); });
    return wrap;
  };

  /**
   * K.searchField(ctx, { placeholder, value, label, onInput(q), onSubmit(q), size: "md" | "lg", class })
   * A search landmark with a visible-on-focus field; with no onSubmit it opens the Search screen.
   */
  K.searchField = function (ctx, opts) {
    opts = opts || {};
    const id = ctx.uid("q");
    const input = h("input", { id, type: "search", class: "uk-search__input", placeholder: opts.placeholder || (ctx.isMobile ? "Restaurants or cuisines" : "Search restaurants, cuisines, neighborhoods"), autocomplete: "off", enterkeyhint: "search", value: opts.value || "" });
    if (opts.onInput) input.addEventListener("input", () => opts.onInput(input.value));
    const form = h("form", { class: cx("uk-search", "uk-search--" + (opts.size || "md"), opts.class), role: "search", "aria-label": K.label(ctx, opts.region || "Search restaurants") },
      h("label", { class: "sr-only", for: id }, opts.label || "Search restaurants, cuisines, neighborhoods"),
      K.icon("search", { class: "uk-search__icon" }), input);
    form.addEventListener("submit", (e) => { e.preventDefault(); if (opts.onSubmit) opts.onSubmit(input.value); else ctx.go("search"); });
    form.input = input;
    return form;
  };

  /** K.topBar(ctx, { location, search, searchOpts, end }) — desktop fixed top bar (64 px): location, search pill, alerts + account */
  K.topBar = function (ctx, opts) {
    opts = opts || {};
    return h("header", { class: "uk-top" },
      opts.railId ? railToggle(ctx, opts.railId, "uk-top__menu", "Open sidebar") : null,
      opts.railId ? (() => { const b = K.brand(ctx, { city: false, class: "uk-top__brand" }); b.setAttribute("data-ui-nav", "tab"); return b; })() : null,
      opts.location === false ? null : K.location(ctx, opts.locationOpts),
      opts.search === false ? h("span", { class: "uk-top__grow" }) : K.searchField(ctx, Object.assign({ class: "uk-top__search" }, opts.searchOpts)),
      h("div", { class: "uk-top__end" },
        opts.end || null,
        K.iconButton({ icon: "bell", label: "Alerts", href: ctx.href("following"), badge: ctx, variant: "outline" }),
        h("a", { class: "uk-avatar", href: ctx.href("account"), "aria-label": "Account" }, K.icon("user"))));
  };

  /** K.mobileHeader(ctx, { location, back: { href, label }, title, bell, end }) — phone header row (56 px), scrolls with the page */
  K.mobileHeader = function (ctx, opts) {
    opts = opts || {};
    const start = opts.back
      ? h("a", { class: "uk-ib uk-ib--plain uk-mhead__back", href: opts.back.href, "aria-label": opts.back.label || "Back", "data-ui-back": "" }, K.icon("chevron-left"))
      : opts.location !== false ? K.location(ctx, opts.locationOpts) : null;
    return h("header", { class: "uk-mhead" },
      start,
      opts.title ? h("p", { class: "uk-mhead__title" }, opts.title) : h("span", { class: "uk-mhead__grow" }),
      h("div", { class: "uk-mhead__end" }, opts.end || null,
        opts.bell === false ? null : K.iconButton({ icon: "bell", label: "Alerts", href: ctx.href("following"), badge: ctx })));
  };

  /** K.tabBar(ctx, { active }) — phone bottom tab bar: Home, Nearby, Search, Following, Account (icon + label, 56 px + safe area) */
  K.tabBar = function (ctx, opts) {
    opts = opts || {};
    return h("nav", { class: "uk-tabs", "aria-label": K.label(ctx, "SafePlate") },
      h("ul", null, TABS.map((tid) => {
        const n = NAV.find((x) => x.id === tid);
        return h("li", null, h("a", { class: "uk-tab", href: ctx.href(n.id), "aria-current": n.id === opts.active ? "page" : null },
          h("span", { class: "uk-tab__icon" }, K.icon(n.icon, { filled: n.id === opts.active }), n.badge ? unreadBadge(ctx, "uk-badge uk-tab__badge") : null),
          h("span", { class: "uk-tab__label" }, n.label)));
      })));
  };

  /**
   * K.app(root, ctx, { active, location, search, searchOpts, end }) → { el, main, rail, top, tabs }
   * Desktop: fixed left rail (240) + fixed top bar (64) + centred main (max 1200).
   * Phone: main + fixed bottom tab bar; put K.mobileHeader / K.searchField in main yourself.
   * `main` is a div (the page has its own <main>); start it with an <h2> for the screen title.
   */
  K.app = function (root, ctx, opts) {
    opts = opts || {};
    const mobile = ctx.viewport === "mobile";
    const main = h("div", { class: "uk-main" });
    const el = h("div", { class: "uk-app " + (mobile ? "is-mobile" : "is-desktop" + (railCollapsed ? " is-rail-collapsed" : "")) });
    const out = { el, main, rail: null, top: null, tabs: null };
    // the active tab / rail item: the tab you navigated within (shell), else the screen's own choice
    opts = Object.assign({}, opts, { active: ctx.tab || opts.active });
    if (ctx.setTab) ctx.setTab(opts.active);
    if (mobile) {
      out.tabs = K.tabBar(ctx, { active: opts.active });
      el.append(main, out.tabs);
    } else {
      const railId = ctx.uid("rail");
      out.rail = K.rail(ctx, { active: opts.active, id: railId });
      out.top = K.topBar(ctx, Object.assign({}, opts, { railId }));
      el.append(out.rail, out.top, main);
    }
    out.live = h("p", { class: "sr-only", "aria-live": "polite", role: "status" });
    el.append(out.live);
    root.append(el);
    /** polite announcement (filter counts, saved, …) */
    out.announce = (text) => { out.live.textContent = ""; setTimeout(() => { out.live.textContent = text; }, 60); };
    return out;
  };

  /* ------------------------------------------------------------------ headings, links */

  /** K.sectionHead({ title, sub, level: 3, id, action: { label, href, onClick, sr }, end }) */
  K.sectionHead = function (o) {
    const Hn = "h" + (o.level || 3);
    return h("div", { class: "uk-sechead" },
      h("div", { class: "uk-sechead__text" }, h(Hn, { class: "uk-sechead__title", id: o.id || null }, o.title), o.sub ? h("p", { class: "uk-sechead__sub" }, o.sub) : null),
      h("div", { class: "uk-sechead__end" }, o.end || null, o.action ? K.textLink(o.action) : null));
  };
  /** K.textLink({ label, href, onClick, sr, icon = "chevron-right" }) — "See all" style link (44 px tall) */
  K.textLink = function (o) {
    return h(o.href ? "a" : "button", { class: "uk-link", href: o.href || null, type: o.href ? null : "button", onclick: o.onClick || null, "data-ui-params": o.params ? JSON.stringify(o.params) : null },
      h("span", null, o.label), o.sr ? h("span", { class: "sr-only" }, " " + o.sr) : null, o.icon === false ? null : K.icon(o.icon || "chevron-right"));
  };

  /* ------------------------------------------------------------------ chips, pills, categories */

  /** K.chip({ label, pressed, icon, count, onClick, class }) — 40 px pill chip, aria-pressed; selected = ink fill */
  K.chip = function (o) {
    return h("button", { type: "button", class: cx("uk-chip", o.class), "aria-pressed": String(!!o.pressed), onclick: o.onClick || null, "data-id": o.id || null },
      o.icon ? K.icon(o.icon) : null, h("span", null, o.label), o.count != null ? h("span", { class: "uk-chip__n" }, String(o.count)) : null);
  };
  /** K.pill({ label, icon, pressed, menu, count, onClick, href, srLabel }) — filter pill (1 px border); menu adds a chevron */
  K.pill = function (o) {
    const tag = o.href ? "a" : "button";
    return h(tag, { class: cx("uk-pill", o.class), href: o.href || null, type: o.href ? null : "button", onclick: o.onClick || null,
      "aria-pressed": o.href || o.pressed == null ? null : String(!!o.pressed), "aria-expanded": o.expanded == null ? null : String(!!o.expanded) },
      o.icon ? K.icon(o.icon) : null, h("span", null, o.label),
      o.count ? h("span", { class: "uk-pill__n" }, String(o.count)) : null, o.srLabel ? h("span", { class: "sr-only" }, " " + o.srLabel) : null,
      o.menu ? K.icon("chevron-down", { class: "uk-pill__chev" }) : null);
  };
  /** K.chipRow(ctx, { label, children, class }) — horizontally scrolling group (bleeds to the screen edge on the phone) */
  K.chipRow = function (ctx, o) {
    return h("div", { class: cx("uk-hscroll", "uk-chiprow", o.class), role: "group", "aria-label": o.label }, o.children);
  };
  /**
   * K.chips(ctx, { label, items: [{ id, label, icon, count }], value, multi, onChange(value) }) → single/multi-select chip group.
   * Returns the row; row.set(value) updates it without calling onChange.
   */
  K.chips = function (ctx, o) {
    let value = o.multi ? new Set(o.value || []) : o.value;
    const btns = o.items.map((it) => K.chip({ id: it.id, label: it.label, icon: it.icon, count: it.count, onClick: () => {
      if (o.multi) { value.has(it.id) ? value.delete(it.id) : value.add(it.id); }
      else value = value === it.id && o.allowNone ? null : it.id;
      paint();
      if (o.onChange) o.onChange(o.multi ? Array.from(value) : value);
    } }));
    function paint() { btns.forEach((b, i) => b.setAttribute("aria-pressed", String(o.multi ? value.has(o.items[i].id) : value === o.items[i].id))); }
    paint();
    const row = K.chipRow(ctx, { label: o.label, children: [o.lead || null, btns], class: o.class });
    row.set = (v) => { value = o.multi ? new Set(v || []) : v; paint(); };
    return row;
  };
  /**
   * K.categories(ctx, { label, items: [{ id, label, photo }], value, onChange(id | null) }) — round photo tiles (64 px) + label;
   * tap again to clear. Selected = ring + check + bold label (never colour alone).
   */
  K.categories = function (ctx, o) {
    let value = o.value || null;
    const btns = o.items.map((it) => h("button", { type: "button", class: "uk-cat", "aria-pressed": "false", onclick: () => { value = value === it.id ? null : it.id; paint(); if (o.onChange) o.onChange(value); } },
      h("span", { class: "uk-cat__media" }, h("span", { class: "uk-cat__img" }, K.photo(it.photo || K.groupPhotoId(it.id), { sizes: "64px" })), h("span", { class: "uk-cat__check", "aria-hidden": "true" }, K.icon("check"))),
      h("span", { class: "uk-cat__label" }, it.label)));
    function paint() { btns.forEach((b, i) => b.setAttribute("aria-pressed", String(value === o.items[i].id))); }
    paint();
    const row = h("div", { class: "uk-hscroll uk-cats", role: "group", "aria-label": o.label || "Cuisines" }, btns);
    row.set = (v) => { value = v; paint(); };
    return row;
  };

  /* ------------------------------------------------------------------ risk, follow, store card */

  /**
   * K.risk(score, { size: "sm" | "md", band, meter }) — SafePlate's estimate chip: "Risk 23" (+ band word); md (or meter: true)
   * adds a mini 0–100 meter.
   * Neutral colours (status colours stay in stickers); the full meaning is in screen-reader text and the title.
   */
  K.risk = function (score, o) {
    o = o || {};
    if (score == null) return h("span", { class: "uk-risk uk-risk--none", title: "Not enough recent inspections for an estimate" }, h("span", { class: "uk-risk__k" }, "Risk"), h("b", null, "–"), h("span", { class: "sr-only" }, " not estimated: not enough recent inspections"));
    const b = A.band(score);
    return h("span", { class: cx("uk-risk", "uk-risk--" + (o.size || "sm")), title: "SafePlate risk estimate: " + score + " of 100 (" + b.word.toLowerCase() + "). Lower is better." },
      o.size === "md" || o.meter ? h("span", { class: "uk-risk__meter", "aria-hidden": "true" }, h("i", { style: { "--v": Math.max(4, Math.min(100, score)) + "%" } })) : null,
      h("span", { class: "uk-risk__k" }, "Risk"), h("b", { class: "uk-risk__v" }, String(score)),
      o.band ? h("span", { class: "uk-risk__band", "aria-hidden": "true" }, b.word) : null,
      h("span", { class: "sr-only" }, " of 100, " + b.word.toLowerCase() + ". SafePlate estimate, lower is better."));
  };

  /** K.followButton(ctx, place, { variant: "overlay" | "text" }) — bookmark toggle, aria-pressed, shared follows */
  K.followButton = function (ctx, p, o) {
    o = o || {};
    const text = o.variant === "text";
    const btn = h("button", { type: "button", class: text ? "uk-btn uk-btn--secondary uk-btn--md uk-follow-text" : "uk-follow" });
    const paint = () => {
      const on = A.isFollowing(p);
      btn.setAttribute("aria-pressed", String(on));
      if (text) btn.replaceChildren(K.icon(on ? "check" : "follow"), h("span", null, on ? "Following" : "Follow"), h("span", { class: "sr-only" }, " " + p.name));
      else { btn.replaceChildren(K.icon("follow")); btn.setAttribute("aria-label", "Follow " + p.name); }
    };
    btn.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); A.setFollow(p, !A.isFollowing(p)); });
    paint();
    A.on("follows", paint, ctx.signal);
    return btn;
  };

  /**
   * K.storeCard(ctx, place, { layout: "tile" | "row", heading: 4, href, follow: true, sticker: "body" | "overlay",
   *                           meta: [...strings], extra: node | string, eager })
   * Photo (3:2, decorative), name (one line), "Neighborhood · Cuisine · 0.4 mi", dated result sticker, risk chip.
   * The name link covers the card and opens the Restaurant screen (LAB.app.open sets the place).
   */
  K.storeCard = function (ctx, p, o) {
    o = o || {};
    const layout = o.layout || "tile";
    const Hn = "h" + (o.heading || 4);
    const meta = o.meta || [p.neighborhood, A.cuisineOf(p), K.data.distanceLabel(p)];
    const sticker = K.status(p.result, p.inspected, { size: "sm" });
    const link = h("a", { class: "uk-card__link", href: o.href || ctx.href("restaurant") }, p.name);
    link.addEventListener("click", () => A.open(p));
    const media = h("div", { class: "uk-card__media" }, K.photo(p, { sizes: layout === "row" ? "96px" : "280px", eager: o.eager }),
      o.sticker === "overlay" ? sticker : null,
      o.follow !== false && layout !== "row" ? K.followButton(ctx, p) : null);
    const facts = h("div", { class: "uk-card__facts" }, o.sticker === "overlay" ? null : sticker, K.risk(p.risk));
    const body = h("div", { class: "uk-card__body" },
      h(Hn, { class: "uk-card__title" }, link),
      h("p", { class: "uk-card__meta" }, meta.filter(Boolean).join(" · ")),
      facts,
      o.extra ? (typeof o.extra === "string" ? h("p", { class: "uk-card__extra" }, o.extra) : o.extra) : null);
    return h("article", { class: cx("uk-card", "uk-card--" + layout, o.class), "data-license": p.id, "data-ui-origin": "" }, media, body,
      o.follow !== false && layout === "row" ? h("div", { class: "uk-card__end" }, K.followButton(ctx, p)) : null);
  };

  /* ------------------------------------------------------------------ carousel, grid */

  /**
   * K.carousel(ctx, { title, sub, id, level: 3, seeAll: { href, label }, items: [nodes], empty: node, class })
   * Header + "See all" + (desktop) previous/next buttons over a scroll-snap row of 280 px cards (256 on the phone).
   */
  K.carousel = function (ctx, o) {
    const hid = o.id || ctx.uid("row");
    const track = h("ul", { class: "uk-hscroll uk-track", role: "list" }, (o.items || []).map((n) => h("li", { class: "uk-track__item" }, n)));
    let prev = null, next = null;
    const end = [];
    if (ctx.viewport === "desktop" && (o.items || []).length) {
      prev = h("button", { type: "button", class: "uk-ib uk-ib--outline uk-arrow", "aria-label": "Scroll back, " + o.title }, K.icon("chevron-left"));
      next = h("button", { type: "button", class: "uk-ib uk-ib--outline uk-arrow", "aria-label": "Scroll on, " + o.title }, K.icon("chevron-right"));
      const by = (dir) => track.scrollBy({ left: dir * Math.max(280, track.clientWidth - 120), behavior: ctx.reducedMotion ? "auto" : "smooth" });
      prev.addEventListener("click", () => by(-1));
      next.addEventListener("click", () => by(1));
      end.push(h("span", { class: "uk-arrows" }, prev, next));
    }
    // a plain <section> with a heading (no accessible name): naming it would make it a region landmark,
    // and the desktop + phone instances would then be two landmarks with the same name
    const sec = h("section", { class: cx("uk-row", o.class) },
      K.sectionHead({ title: o.title, sub: o.sub, id: hid, level: o.level, end, action: o.seeAll ? { label: o.seeAll.label || "See all", href: o.seeAll.href, onClick: o.seeAll.onClick, params: o.seeAll.params, sr: o.title } : null }),
      (o.items || []).length ? track : o.empty || K.empty({ title: "Nothing here yet", compact: true }));
    if (prev) {
      const sync = () => {
        const max = track.scrollWidth - track.clientWidth - 2;
        prev.disabled = track.scrollLeft <= 2;
        next.disabled = track.scrollLeft >= max;
        sec.classList.toggle("is-static", max <= 0);
      };
      track.addEventListener("scroll", sync, { passive: true, signal: ctx.signal });
      const ro = new ResizeObserver(sync);
      ro.observe(track);
      ctx.signal.addEventListener("abort", () => ro.disconnect());
      requestAnimationFrame(sync);
    }
    sec.track = track;
    return sec;
  };
  /** K.grid(ctx, { items: [nodes], min: 240, class }) — responsive card grid (one column of rows on the phone if layout "row") */
  K.grid = function (ctx, o) {
    return h("ul", { class: cx("uk-grid", o.class), role: "list", style: { "--uk-min": (o.min || 240) + "px" } }, (o.items || []).map((n) => h("li", null, n)));
  };

  /* ------------------------------------------------------------------ states */

  /** K.empty({ icon, title, body, action: { label, href, onClick, variant }, level: 3, compact }) */
  K.empty = function (o) {
    const Hn = "h" + (o.level || 4);
    return h("div", { class: cx("uk-empty", o.compact && "uk-empty--compact") },
      h("span", { class: "uk-empty__icon", "aria-hidden": "true" }, K.icon(o.icon || "info")),
      h(Hn, { class: "uk-empty__title" }, o.title),
      o.body ? h("p", { class: "uk-empty__body" }, o.body) : null,
      o.action ? K.button(Object.assign({ variant: "secondary", size: "md" }, o.action)) : null);
  };
  K.skeleton = {
    /** a store card's shape (tile | row) */
    card(o) {
      o = o || {};
      const row = o.layout === "row";
      return h("div", { class: "uk-card uk-card--" + (row ? "row" : "tile") + " uk-skel-card", "aria-hidden": "true" },
        h("div", { class: "uk-card__media uk-skel" }),
        h("div", { class: "uk-card__body" }, h("span", { class: "uk-skel uk-skel--line", style: { width: "72%" } }), h("span", { class: "uk-skel uk-skel--line uk-skel--thin", style: { width: "54%" } }),
          h("span", { class: "uk-skel-pair" }, h("span", { class: "uk-skel uk-skel--chip", style: { width: "118px" } }), h("span", { class: "uk-skel uk-skel--chip", style: { width: "64px" } }))));
    },
    /** n text lines */
    lines(n, o) { o = o || {}; return h("div", { class: "uk-skel-lines", "aria-hidden": "true" }, Array.from({ length: n || 3 }, (_, i) => h("span", { class: "uk-skel uk-skel--line", style: { width: i === (n || 3) - 1 ? "58%" : "100%" } }))); },
    /** a loading carousel: header + n card skeletons; aria-busy with a text equivalent */
    carousel(ctx, o) {
      o = o || {};
      return h("section", { class: "uk-row", "aria-busy": "true" },
        h("div", { class: "uk-sechead" }, h("span", { class: "uk-skel uk-skel--line uk-skel--title" })),
        h("p", { class: "sr-only" }, "Loading " + (o.title || "places")),
        h("ul", { class: "uk-hscroll uk-track", role: "list" }, Array.from({ length: o.n || 5 }, () => h("li", { class: "uk-track__item" }, K.skeleton.card()))));
    },
    /** n list rows (thumb + lines + chips), the phone-list / compact-list shape */
    rows(n) { return h("div", { class: "uk-skel-rows", "aria-hidden": "true" }, Array.from({ length: n || 6 }, () => K.skeleton.card({ layout: "row" }))); },
    /** a grid of n card tiles */
    tiles(n, min) { return h("div", { class: "uk-grid uk-skel-tiles", "aria-hidden": "true", style: { "--uk-min": (min || 240) + "px" } }, Array.from({ length: n || 8 }, () => K.skeleton.card())); },
    /**
     * K.skeleton.page(ctx, kind) — a whole screen of grey blocks shaped like a screen kind, chrome included
     * (rail + top bar on desktop, header + tab bar on the phone): "feed" | "list" | "map" | "detail" | "grid" | "form".
     * The shell shows it during every navigation's simulated load; a screen can declare its own with
     * UI.register({ skeleton: "list" }) or skeleton(root, ctx) { root.append(…) }.
     */
    page(ctx, kind, so) {
      so = so || {};
      const m = ctx.isMobile;
      const b = (w, hgt, r, extra) => h("span", { class: "uk-skel" + (extra ? " " + extra : ""), style: { width: typeof w === "number" ? w + "px" : w, height: hgt + "px", borderRadius: (r == null ? 8 : r) + "px" } });
      const row = (...kids) => h("div", { class: "uk-sk-row" }, kids);
      const head = (w) => h("div", { class: "uk-sk-head" }, b(w || 220, 22, 6), b(w ? w * 0.7 : 160, 14, 6));
      const carousel = (n) => h("div", { class: "uk-sk-sec" }, head(), h("div", { class: "uk-sk-track" }, Array.from({ length: n }, () => K.skeleton.card())));
      let content;
      if (kind === "map") {
        content = m
          ? h("div", { class: "uk-sk-map uk-sk-map--m" }, b("100%", 420, 0, "uk-sk-mapblock"), h("div", { class: "uk-sk-sheet" }, b(40, 5, 3, "uk-sk-handle"), head(180), K.skeleton.rows(3)))
          : h("div", { class: "uk-sk-map" }, h("div", { class: "uk-sk-maplist" }, head(200), row(b(84, 40, 999), b(96, 40, 999), b(110, 40, 999)), K.skeleton.rows(5)), b("100%", 836, 0, "uk-sk-mapblock"));
      } else if (kind === "detail" || kind === "record") {
        // seed: the tapped card's photo (shared element, already decoded) and the place's name
        const seed = so.seed || {};
        const hero = kind === "record" ? null : seed.src
          ? h("div", { class: "uk-sk-hero uk-sk-hero--photo", style: { height: (m ? 260 : 300) + "px", borderRadius: (m ? 0 : 16) + "px" } }, h("img", { src: seed.src, alt: "" }))
          : b("100%", m ? 260 : 300, m ? 0 : 16, "uk-sk-hero");
        content = h("div", { class: "uk-sk-detail" }, hero,
          h("div", { class: "uk-sk-pad" }, seed.name ? h("p", { class: "uk-sk-name" }, seed.name) : b("62%", m ? 30 : 38, 8), b("46%", 16, 6), row(b(170, 26, 999), b(76, 26, 999)),
            row(b(96, 40, 999), b(110, 40, 999), b(96, 40, 999), b(96, 40, 999)),
            h("div", { class: "uk-sk-sec" }, head(200), b("100%", 120, 16), b("100%", 120, 16))));
      } else if (kind === "grid") {
        content = h("div", { class: "uk-sk-pad" }, head(260), h("div", { class: "uk-sk-stats" }, Array.from({ length: 4 }, () => b("100%", 112, 16))), b("100%", 260, 16), b("100%", 200, 16));
      } else if (kind === "form") {
        content = h("div", { class: "uk-sk-form" }, b(64, 64, 999), b("60%", 28, 8), b("80%", 14, 6), b("100%", 48, 12), b("100%", 48, 12), b("100%", 48, 999));
      } else if (kind === "list") {
        content = h("div", { class: "uk-sk-pad" }, m ? b("100%", 48, 999) : null, row(b(88, 40, 999), b(112, 40, 999), b(96, 40, 999), b(124, 40, 999), b(80, 40, 999)), b(180, 22, 6),
          m ? K.skeleton.rows(6) : K.skeleton.tiles(8, 250));
      } else { // feed
        content = h("div", { class: "uk-sk-pad" }, m ? b("100%", 48, 999) : null,
          h("div", { class: "uk-sk-cats" }, Array.from({ length: m ? 5 : 8 }, () => h("span", { class: "uk-sk-cat" }, b(64, 64, 999), b(52, 12, 6)))),
          row(b(92, 40, 999), b(108, 40, 999), b(96, 40, 999), b(86, 40, 999), b(104, 40, 999)), b("100%", m ? 112 : 82, 16), carousel(m ? 2 : 5), carousel(m ? 2 : 5));
      }
      if (!so.chrome) {
        // content only: the real tab bar / rail / top bar stay on top of this layer, unchanged
        const lead = m && kind !== "map" && kind !== "detail" ? h("div", { class: "uk-sk-mhead" }, b(140, 22, 999), b(28, 28, 999)) : null;
        return h("div", { class: "uk-sk-page uk-sk-page--content " + (m ? "is-mobile" : "is-desktop" + (railCollapsed ? " is-rail-collapsed" : "")) + " uk-sk--" + (kind || "feed"), "aria-hidden": "true" },
          m ? [lead, content] : h("div", { class: "uk-sk-main" }, content));
      }
      const chrome = m
        ? [kind === "map" || kind === "detail" ? null : h("div", { class: "uk-sk-mhead" }, b(140, 22, 999), b(28, 28, 999)),
          content,
          h("div", { class: "uk-skel-tabbar" }, Array.from({ length: TABS.length }, () => h("span", { class: "uk-sk-tab" }, b(24, 24, 7), b(40, 10, 5))))]
        : [h("div", { class: "uk-sk-rail" }, h("div", { class: "uk-sk-brand" }, b(28, 28, 999), b(110, 18, 6)), NAV.map(() => h("div", { class: "uk-sk-railrow" }, b(22, 22, 6), b(96, 14, 6)))),
          h("div", { class: "uk-sk-top" }, b(150, 20, 999), b("min(640px, 46%)", 48, 999, "uk-sk-search"), h("span", { class: "uk-sk-topend" }, b(44, 44, 999), b(44, 44, 999))),
          h("div", { class: "uk-sk-main" }, content)];
      return h("div", { class: "uk-sk-page " + (m ? "is-mobile" : "is-desktop" + (railCollapsed ? " is-rail-collapsed" : "")) + " uk-sk--" + (kind || "feed"), "aria-hidden": "true" }, chrome);
    },
    /** line every .uk-skel's sweep up with the screen, so one highlight crosses all blocks together (Instagram-like) */
    sync(container) {
      if (!container) return;
      const box = (container.closest(".ui-screen") || container).getBoundingClientRect();
      const s = box.width / ((container.closest(".ui-screen") || container).offsetWidth || 1) || 1;
      container.querySelectorAll(".uk-skel").forEach((el) => el.style.setProperty("--skx", (el.getBoundingClientRect().left - box.left) / s + "px"));
    },
  };

  /**
   * K.load(ctx, target, { skeleton: () => node, render: () => void, ms, trigger }) → Promise<boolean>
   * A short simulated load for filter / sort / "show more": puts the skeleton in `target` (aria-busy), runs the
   * desktop progress bar (pressed state on `trigger`), waits ~350–700 ms (varied), then calls render().
   * A newer load on the same target supersedes an older one (the older resolves false and never renders).
   */
  K.load = function (ctx, target, o) {
    o = o || {};
    const token = {};
    target.__ukLoad = token;
    const ms = o.ms != null ? o.ms : UI.loadMs ? UI.loadMs() : 450;
    const done = ctx.progress ? ctx.progress.start(o.trigger || null) : () => {};
    const skel = o.skeleton ? o.skeleton() : null;
    if (skel) { target.replaceChildren(skel); requestAnimationFrame(() => K.skeleton.sync(target)); }
    target.setAttribute("aria-busy", "true");
    return new Promise((resolve) => {
      const t = setTimeout(() => {
        done();
        if (target.__ukLoad !== token || ctx.signal.aborted) { resolve(false); return; }
        target.removeAttribute("aria-busy");
        if (o.render) o.render();
        resolve(true);
      }, ms);
      ctx.signal.addEventListener("abort", () => { clearTimeout(t); done(); resolve(false); });
    });
  };

  /** K.credit(ctx) — the data credit line every screen ends with */
  K.credit = function () {
    return h("p", { class: "uk-credit" }, "Data: City of Boston, Analyze Boston · results as of " + K.data.asOfLabel + " · Risk is SafePlate's estimate, 0–100, lower is better.");
  };
})();
