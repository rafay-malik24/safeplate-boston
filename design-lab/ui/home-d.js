/* Home · D Timeline rows. A reservation-app list (Resy / OpenTable patterns, research/app-ui/restaurant-apps.md
   Dir-1) in SafePlate terms: where those apps show bookable time slots, every row shows its last three City
   inspections as dated slots ("Oct 27 · Pass"), and a slot opens the Restaurant page on that visit.
   Calm and typographic: its own type (Chivo, the lab's T3 face, light display + semibold names), a light ground,
   thin dividers, a small monogram instead of photos, the risk estimate as a plain number, and one date-like
   segmented filter ("Inspected in the last 30 days · 90 days · 6 months · 12 months") instead of chips and
   carousels. Desktop: a quiet top bar (brand, location, search that narrows the list, text nav; no left rail)
   over a 720 px list beside a sticky map (row hover raises its pin, a pin click selects its row). Phone: the
   same rows, a floating Map pill that swaps to a full map with a peek card for the tapped pin.
   Also defines UI.dt (D's shared pieces, used by ui/restaurant-d.js): app shell + top bar, visit slot,
   segmented control, row card, risk number, skeleton blocks, dates. Data: LAB.mock roster via UI.kit.data. */
(function () {
  "use strict";
  const K = UI.kit, P = UI.places, M = UI.map;
  if (!K || !P || !M) { console.error("[ui] home-d.js needs ui/kit.js, ui/map.js and ui/places.js"); return; }
  const h = K.h;
  const A = LAB.app;
  const DAY = 86400000;
  const AS_OF = A.parse(K.data.asOf);
  const NOW_YEAR = AS_OF.getFullYear();
  const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  // D's own type character: Chivo (the lab's T3 "Ledger Gothic" face), loaded from Google Fonts like every type option.
  // It stays the same whatever the Type switch says, so D reads differently from A–C at a glance.
  const T3 = LAB.core && LAB.core.TYPES ? LAB.core.TYPES.find((t) => t.id === "T3") : null;
  if (T3 && T3.css) LAB.core.loadCss(T3.css);

  /* ------------------------------------------------------------------ UI.dt: shared by home-d and restaurant-d */

  const SHARED = `
.uk-app.hd{--hd-ground:var(--ui-surface);--hd-font:'Chivo',var(--font-body);--ui-font:var(--hd-font);--ui-font-head:var(--hd-font);font-family:var(--hd-font)}
/* the shell's transition chrome copies these classes onto a full-screen layer: only the real app gets the ground */
.uk-app.hd:not(.ui-chrome__app){background:var(--hd-ground)}
.uk-app.hd.is-desktop,.uk-app.hd.is-desktop.is-rail-collapsed{--ui-rail-x:0px}
.uk-app.hd :is(h2,h3,h4,h5){font-variation-settings:normal;letter-spacing:-0.01em}
.uk-app.hd :is(input,button,select,textarea){font-family:inherit}
.uk-app.hd .lab-status{font-family:var(--hd-font)}
.uk-app.hd .uk-status time{font-family:var(--hd-font);font-variant-numeric:tabular-nums;letter-spacing:0}
.uk-app.hd .uk-credit{border-top-color:var(--ui-line)}
.hd-cap{display:flex;align-items:center;gap:6px;margin:0;font-size:12px;line-height:16px;font-weight:600;letter-spacing:.07em;text-transform:uppercase;color:var(--ui-muted)}
.hd-cap .lab-icon{width:16px;height:16px}
/* desktop top bar: brand, location, search, text nav, alerts + account (no left rail) */
.hd-top{gap:var(--ui-s4);padding:0 var(--ui-s8);background:var(--hd-ground)}
.hd-top .uk-brand{padding-left:0;margin-right:var(--ui-s1);flex:none}
.hd-top .uk-loc{margin-left:0}
.hd-top .uk-search{flex:0 1 400px;height:44px;margin:0}
.hd-top .uk-top__end{margin-left:var(--ui-s1)}
.hd-nav ul{list-style:none;margin:0;padding:0;display:flex;align-items:center;gap:2px}
.hd-nav a{position:relative;display:inline-flex;align-items:center;min-height:44px;padding:0 12px;border-radius:999px;color:var(--ui-muted);font-size:15px;font-weight:500;text-decoration:none;white-space:nowrap;transition:color var(--ui-dur-press),background-color var(--ui-dur-press)}
.hd-nav a:hover{color:var(--ui-text);background:var(--ui-tint)}
.hd-nav a[aria-current="page"]{color:var(--ui-text);font-weight:600}
.hd-nav a[aria-current="page"]::after{content:"";position:absolute;left:12px;right:12px;bottom:7px;height:2px;border-radius:1px;background:var(--ui-text)}
/* phone: the status bar sits over the light ground (overlay mode); this strip keeps scrolled content out from under it */
.hd-sfill{position:fixed;z-index:16;top:0;left:0;right:0;height:var(--ui-safe-top);background:var(--hd-ground);pointer-events:none}
/* a visit slot: the sticker restyled as a two-line slot (date, then result), like a reservation time slot */
.hd-slot{position:relative;z-index:2;display:flex;flex:none;padding:0;border:0;border-radius:8px;background:none;color:inherit;text-decoration:none;cursor:pointer;-webkit-tap-highlight-color:transparent}
.hd-slot .hd-st{display:grid;grid-template-columns:auto minmax(0,1fr);grid-template-areas:"d d" "i l";align-items:center;justify-items:start;gap:3px 5px;width:100%;min-height:52px;padding:7px 10px 8px 9px;border:1px solid transparent;border-radius:8px;font-size:12px;line-height:16px;font-weight:500;transition:border-color var(--ui-dur-press),box-shadow var(--ui-dur-ui)}
.hd-slot:hover .hd-st{border-color:currentColor}
.hd-slot:active .hd-st{transform:scale(.98)}
.hd-st .hd-st__d{grid-area:d;padding:0;border:0;font-family:var(--hd-font);font-size:14px;line-height:18px;font-weight:600;letter-spacing:0;font-variant-numeric:tabular-nums;white-space:nowrap}
.hd-st > .lab-icon{grid-area:i;width:14px;height:14px}
.hd-st .lab-status__label{grid-area:l;min-width:0;overflow:hidden;text-overflow:ellipsis}
.hd-slot[aria-selected="true"] .hd-st{box-shadow:0 0 0 2px var(--hd-ground),0 0 0 4px var(--ui-text)}
.hd-slot[aria-selected="true"] .hd-st__d{font-weight:700}
.hd-slot[aria-selected="true"]::after{content:"";position:absolute;left:10px;right:10px;bottom:-9px;height:3px;border-radius:2px;background:var(--ui-primary)}
/* segmented "Inspected in the last …" (a radio group) */
.hd-seg{display:grid;gap:8px;justify-items:start;min-width:0}
.hd-seg__track{display:inline-flex;max-width:100%;padding:3px;border:1px solid var(--ui-line-strong);border-radius:999px;background:var(--hd-ground)}
.hd-seg__b{position:relative;min-height:40px;padding:0 16px;border:0;border-radius:999px;background:none;color:var(--ui-text);font-size:14px;font-weight:500;white-space:nowrap;cursor:pointer;transition:background-color var(--ui-dur-ui),color var(--ui-dur-ui)}
.hd-seg__b::after{content:"";position:absolute;inset:-2px 0}
.hd-seg__b:hover{background:var(--ui-tint)}
.hd-seg__b[aria-checked="true"]{background:var(--ui-inverse);color:var(--ui-on-inverse);font-weight:600}
.uk-app.is-mobile .hd-seg{justify-items:stretch}
.uk-app.is-mobile .hd-seg__track{display:flex}
.uk-app.is-mobile .hd-seg__b{flex:1 1 0;min-width:0;padding:0 4px;font-size:13px}
/* row card: monogram · name / meta / slots · risk + follow; the name link covers the row */
.hd-card{position:relative;display:grid;grid-template-columns:56px minmax(0,1fr) auto;grid-template-areas:"mono name end" "mono meta end" "mono slots slots";column-gap:20px;align-items:start;margin:0 -12px;padding:24px 12px 26px;border-radius:12px;transition:background-color var(--ui-dur-ui),box-shadow var(--ui-dur-ui)}
.hd-card__main{display:contents}
.hd-mono{grid-area:mono;display:grid;place-items:center;width:56px;height:56px;border-radius:12px;background:var(--ui-bg);color:var(--ui-text);font-size:19px;line-height:1;font-weight:300;letter-spacing:.04em}
.hd-card .hd-card__name{grid-area:name;margin:0;font-size:18px;line-height:24px;font-weight:600;letter-spacing:-.01em;overflow-wrap:anywhere}
.hd-card__link{text-decoration:none}
.hd-card__link::after{content:"";position:absolute;inset:0;z-index:1;border-radius:12px}
.hd-card__link:focus-visible{outline:none}
.hd-card__link:focus-visible::after{outline:3px solid var(--ui-focus);outline-offset:-3px}
.hd-card:hover .hd-card__link{text-decoration:underline;text-underline-offset:3px;text-decoration-thickness:1px}
.hd-card__meta{grid-area:meta;margin-top:2px;color:var(--ui-muted);font-size:14px;line-height:20px}
.hd-slots{grid-area:slots;list-style:none;margin:14px 0 0;padding:0;display:flex;gap:8px}
.hd-slots>li{display:flex}
.hd-slots .hd-slot{width:116px}
.hd-more{position:relative;z-index:2;display:grid;place-content:center;justify-items:center;width:60px;min-height:52px;border:1px solid var(--ui-line-strong);border-radius:8px;color:var(--ui-text);text-decoration:none;font-size:12px;line-height:16px;transition:border-color var(--ui-dur-press)}
.hd-more b{font-size:14px;line-height:18px;font-weight:600}
.hd-more:hover{border-color:var(--ui-text)}
.hd-card__end{grid-area:end;position:relative;z-index:2;display:flex;align-items:flex-start;gap:16px;pointer-events:none}
.hd-card__end > *{pointer-events:auto}
.hd-risk{display:grid;justify-items:end;gap:2px;margin:0;pointer-events:none!important}
.hd-risk__k{font-size:11px;line-height:14px;font-weight:600;letter-spacing:.07em;text-transform:uppercase;color:var(--ui-muted)}
.hd-risk b{font-size:26px;line-height:26px;font-weight:300;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.hd-card__end .uk-follow{position:static;width:44px;height:44px;border:1px solid var(--ui-line-strong);background:var(--hd-ground,var(--ui-surface));box-shadow:none}
.hd-card__end .uk-follow::after{display:none}
.hd-card__end .uk-follow[aria-pressed="true"]{background:var(--ui-inverse);border-color:var(--ui-inverse);color:var(--ui-on-inverse)}
.uk-app.is-mobile .hd-card{grid-template-columns:minmax(0,1fr) auto;grid-template-areas:"name end" "meta end" "slots slots";column-gap:12px;margin:0 -8px;padding:18px 8px 20px}
.uk-app.is-mobile .hd-card .hd-card__name{font-size:17px;line-height:22px}
.uk-app.is-mobile .hd-card__meta{font-size:13px;line-height:18px}
.uk-app.is-mobile .hd-slots{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));margin-top:12px}
.uk-app.is-mobile .hd-slots .hd-slot{width:100%}
.uk-app.is-mobile .hd-slots__more{display:none}
.uk-app.is-mobile .hd-card__end{gap:12px}
.uk-app.is-mobile .hd-risk b{font-size:22px;line-height:24px}
@container (max-width: 359px){.hd-slot .hd-st{padding:7px 7px 8px 7px}.hd-st .hd-st__d{font-size:13px}.uk-app.is-mobile .hd-seg__b{font-size:12px;padding:0 2px}}
/* skeleton blocks (content only: the real top bar / tab bar stay above) */
.uk-sk-page.hd-sk{background:var(--ui-surface)}
.hd-sk.is-desktop{padding-top:var(--ui-top-h)}
.hd-sk.is-mobile{padding-top:var(--ui-safe-top)}
.hd-sk-mhead{display:flex;align-items:center;justify-content:space-between;height:56px;padding:0 16px}
.hd-sk-ib{display:flex;gap:8px}
.hd-sk-pad{display:grid;gap:10px;align-content:start;padding:6px 16px 120px}
.hd-sk-gap{margin-top:12px}
.hd-sk-row{display:grid;grid-template-columns:56px minmax(0,1fr) auto;column-gap:20px;row-gap:8px;padding:24px 0;border-top:1px solid var(--ui-line)}
.hd-sk-rowmain{display:grid;gap:8px;align-content:start}
.hd-sk-slots{grid-column:2/-1;display:flex;gap:8px;margin-top:6px}
.hd-sk-end{display:flex;gap:16px}
.hd-sk.is-mobile .hd-sk-row{grid-template-columns:minmax(0,1fr) auto;column-gap:12px;padding:18px 0}
.hd-sk.is-mobile .hd-sk-slots{grid-column:1/-1;display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}
`;
  const D = (UI.dt = {});
  D.css = () => K.css("dt-shared", SHARED);
  /** "Oct 27" / "Oct 27, 2025" */
  D.short = (iso, withYear) => { const x = A.parse(iso); return A.MONTHS[x.getMonth()] + " " + x.getDate() + (withYear ? ", " + x.getFullYear() : ""); };
  /** "October 27, 2026" */
  D.long = (iso) => { const x = A.parse(iso); return MONTHS_LONG[x.getMonth()] + " " + x.getDate() + ", " + x.getFullYear(); };
  D.year = (iso) => A.parse(iso).getFullYear();
  /** two letters for the monogram tile ("Fig & Fennel Dumpling Room" → "FF") */
  D.initials = (name) => name.split(/\s+/).filter((w) => /^[A-Za-z]/.test(w)).slice(0, 2).map((w) => w[0].toUpperCase()).join("");

  /**
   * D.app(root, ctx, opts) → K.app's { el, main, top, tabs, announce, … } with D's chrome: on desktop the left rail is
   * dropped and the top bar becomes brand · location · search · text nav · alerts · account; on the phone the kit tab bar
   * stays and a strip keeps content from scrolling under the (overlay) status bar.
   */
  D.app = function (root, ctx, opts) {
    opts = opts || {};
    D.css();
    const app = K.app(root, ctx, opts);
    app.el.classList.add("hd");
    if (ctx.isMobile) app.el.append(h("div", { class: "hd-sfill", "aria-hidden": "true" }));
    else {
      if (app.rail) { app.rail.remove(); app.rail = null; }
      const top = D.topBar(ctx, opts);
      if (app.top) app.top.replaceWith(top); else app.el.prepend(top);
      app.top = top;
    }
    return app;
  };
  const NAV = [["home", "Home"], ["nearby", "Nearby"], ["following", "Following"], ["insights", "Insights"]];
  D.topBar = function (ctx, opts) {
    opts = opts || {};
    const active = ctx.tab || opts.active;
    const brand = K.brand(ctx, { city: false });
    brand.setAttribute("data-ui-nav", "tab");
    const nav = h("nav", { class: "hd-nav", "aria-label": K.label(ctx, "SafePlate"), "data-ui-nav": "tab" },
      h("ul", null, NAV.map((n) => h("li", null, h("a", { href: ctx.href(n[0]), "aria-current": n[0] === active ? "page" : null }, n[1])))));
    return h("header", { class: "uk-top hd-top" },
      brand,
      K.location(ctx, opts.locationOpts),
      K.searchField(ctx, Object.assign({ class: "hd-top__search", placeholder: "Search kitchens, cuisines, streets" }, opts.searchOpts || {})),
      h("span", { class: "uk-top__grow" }),
      nav,
      h("div", { class: "uk-top__end" },
        K.iconButton({ icon: "bell", label: "Alerts", href: ctx.href("following"), badge: ctx, variant: "outline" }),
        h("a", { class: "uk-avatar", href: ctx.href("account"), "aria-label": "Account" }, K.icon("user"))));
  };

  /**
   * D.slot(ctx, place, visit, { tag: "a" | "button", href, params, year: "auto" | false, sr, attrs, class })
   * One inspection as a two-line slot: the date ("Oct 27", the year added when it isn't 2026, or always for screen
   * readers), then the result sticker's icon + word. The sticker keeps its own colours (status colours stay in stickers).
   */
  D.slot = function (ctx, p, v, o) {
    o = o || {};
    const y = D.year(v.date);
    const showYear = o.year !== false && y !== NOW_YEAR;
    const st = K.status(v.result, null, { size: "sm", class: "hd-st" });
    st.prepend(h("time", { class: "hd-st__d", datetime: v.date }, D.short(v.date, showYear), showYear ? null : h("span", { class: "sr-only" }, ", " + y)), h("span", { class: "sr-only" }, ": "));
    if (o.sr) st.append(h("span", { class: "sr-only" }, o.sr));
    const tag = o.tag || "a";
    return h(tag, Object.assign({
      class: "hd-slot" + (o.class ? " " + o.class : ""),
      href: tag === "a" ? o.href || ctx.href("restaurant") : null,
      type: tag === "button" ? "button" : null,
      "data-ui-params": o.params ? JSON.stringify(o.params) : null,
    }, o.attrs || {}), st);
  };

  /** D.risk(place) — the estimate as a plain number: "RISK / 18" (full meaning in screen-reader text + title) */
  D.risk = function (p) {
    if (p.risk == null) return h("p", { class: "hd-risk" }, h("span", { class: "hd-risk__k" }, "Risk"), h("b", null, "–"), h("span", { class: "sr-only" }, " not estimated: not enough recent inspections"));
    return h("p", { class: "hd-risk", title: "SafePlate risk estimate: " + p.risk + " of 100 (" + A.band(p.risk).word.toLowerCase() + "). Lower is better." },
      h("span", { class: "hd-risk__k" }, "Risk"), h("b", null, String(p.risk)),
      h("span", { class: "sr-only" }, " of 100, " + A.band(p.risk).word.toLowerCase() + ". SafePlate's estimate, lower is better."));
  };

  /**
   * D.card(ctx, place, { mono, heading: 3, slots: 3 }) → <article data-ui-origin>: monogram, name (link over the row),
   * neighborhood · cuisine · distance, the last `slots` inspections as visit slots (each opens that visit), "+N more",
   * the risk number and Follow.
   */
  D.card = function (ctx, p, o) {
    o = o || {};
    const Hn = "h" + (o.heading || 3);
    const visits = A.detail(p).inspections; // newest first
    const n = o.slots || 3;
    const open = () => A.open(p);
    const link = h("a", { class: "hd-card__link", href: ctx.href("restaurant") }, p.name);
    link.addEventListener("click", open);
    const items = visits.slice(0, n).map((v, i) => {
      const a = D.slot(ctx, p, v, { params: { visit: v.date }, sr: " · " + p.name + (i === 0 ? ", latest inspection" : "") });
      a.addEventListener("click", open);
      return h("li", null, a);
    });
    if (visits.length > n) {
      const rest = visits.length - n;
      const more = h("a", { class: "hd-more", href: ctx.href("restaurant"), "data-ui-params": JSON.stringify({ visit: visits[n].date }) },
        h("b", { "aria-hidden": "true" }, "+" + rest), h("span", { "aria-hidden": "true" }, "more"), h("span", { class: "sr-only" }, R_plural(rest, "older inspection") + ", " + p.name));
      more.addEventListener("click", open);
      items.push(h("li", { class: "hd-slots__more" }, more));
    }
    return h("article", { class: "hd-card", "data-license": p.id, "data-ui-origin": "" },
      o.mono === false ? null : h("span", { class: "hd-mono", "aria-hidden": "true" }, D.initials(p.name)),
      h("div", { class: "hd-card__main" },
        h(Hn, { class: "hd-card__name" }, link),
        h("p", { class: "hd-card__meta" }, [p.neighborhood, A.cuisineOf(p), K.data.distanceLabel(p)].join(" · ")),
        h("ul", { class: "hd-slots", "aria-label": "Latest inspections, " + p.name }, items)),
      h("div", { class: "hd-card__end" }, D.risk(p), K.followButton(ctx, p)));
  };
  const R_plural = (n, one) => n + " " + one + (n === 1 ? "" : "s");

  /**
   * D.segmented(ctx, { label, icon, items: [{ id, label }], value, onChange(id, button) }) — a radio group shown as a
   * segmented pill (arrows move + choose, one tab stop); selected = ink fill. el.set(id) updates it silently.
   */
  D.segmented = function (ctx, o) {
    const id = ctx.uid("seg");
    let value = o.value;
    const btns = o.items.map((it) => h("button", { type: "button", role: "radio", class: "hd-seg__b", "data-id": it.id, "data-ui-action": "" }, it.label));
    function paint() { btns.forEach((b) => { const on = b.dataset.id === value; b.setAttribute("aria-checked", String(on)); b.tabIndex = on ? 0 : -1; }); }
    function choose(v, b, focus) {
      if (focus) b.focus();
      if (v === value) return;
      value = v;
      paint();
      if (o.onChange) o.onChange(v, b);
    }
    btns.forEach((b, i) => {
      b.addEventListener("click", () => choose(b.dataset.id, b));
      b.addEventListener("keydown", (e) => {
        let j = -1;
        if (e.key === "ArrowRight" || e.key === "ArrowDown") j = (i + 1) % btns.length;
        else if (e.key === "ArrowLeft" || e.key === "ArrowUp") j = (i - 1 + btns.length) % btns.length;
        else if (e.key === "Home") j = 0;
        else if (e.key === "End") j = btns.length - 1;
        if (j < 0) return;
        e.preventDefault();
        choose(btns[j].dataset.id, btns[j], true);
      });
    });
    paint();
    const el = h("div", { class: "hd-seg" + (o.class ? " " + o.class : "") },
      h("p", { class: "hd-cap hd-seg__k", id }, o.icon ? K.icon(o.icon) : null, o.label),
      h("div", { class: "hd-seg__track", role: "radiogroup", "aria-labelledby": id }, btns));
    el.set = (v) => { value = v; paint(); };
    return el;
  };

  /** D.sk(w, h, radius, class) — one shimmer block (the kit's .uk-skel, so one sweep crosses the whole screen) */
  D.sk = (w, hgt, r, extra) => h("span", { class: "uk-skel" + (extra ? " " + extra : ""), style: { width: typeof w === "number" ? w + "px" : w, height: hgt + "px", borderRadius: (r == null ? 8 : r) + "px" } });

  /* ------------------------------------------------------------------ Home · D */

  const CSS = `
.hd-home .uk-main{max-width:none;margin:0;padding:0}
.hd-split{display:grid;grid-template-columns:minmax(0,720px) minmax(0,1fr);align-items:start}
.hd-list{min-width:0;padding:44px 48px 48px}
.hd-mapcol{position:sticky;top:var(--ui-top-h);height:calc(100cqh - var(--ui-top-h));border-left:1px solid var(--ui-line)}
.hd-mapcol .um{position:absolute;inset:0}
.hd-title{margin:0;font-size:40px;line-height:46px;font-weight:300!important;letter-spacing:-.025em!important}
.hd-sub{margin-top:10px;max-width:58ch;color:var(--ui-muted);font-size:15px;line-height:22px}
.hd-home .hd-seg{margin-top:28px}
.hd-count{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:4px 16px;margin-top:28px;padding-bottom:10px;border-bottom:1px solid var(--ui-line);color:var(--ui-muted);font-size:14px;line-height:20px}
.hd-count b{color:var(--ui-text);font-weight:600;font-variant-numeric:tabular-nums}
.hd-count .uk-link{min-height:28px;font-weight:600}
.hd-rows{list-style:none;margin:0;padding:0}
.hd-row+.hd-row{border-top:1px solid var(--ui-line)}
.hd-row.is-hot .hd-card,.hd-card:hover{background:color-mix(in srgb,var(--ui-text) 4%,transparent)}
.hd-row.is-selected .hd-card{box-shadow:inset 0 0 0 2px var(--ui-text)}
.hd-row.is-hot+.hd-row,.hd-row.is-selected+.hd-row{border-top-color:transparent}
.hd-empty{padding:24px 0}
.hd-showmore{display:flex;justify-content:center;padding-top:24px;border-top:1px solid var(--ui-line)}
.hd-showmore:empty{display:none}
.hd-home .uk-credit{margin-top:var(--ui-s8)}
/* phone */
.hd-home.is-mobile .uk-main{padding-bottom:calc(var(--ui-tabs-h) + var(--ui-safe-bottom) + 96px)}
.hd-home.is-mobile .hd-title{margin-top:6px;font-size:30px;line-height:36px}
.hd-home.is-mobile .hd-sub{margin-top:6px;font-size:14px;line-height:20px}
.hd-home.is-mobile .hd-seg{margin-top:20px}
.hd-home.is-mobile .hd-count{margin-top:20px;padding-bottom:8px;font-size:13px;line-height:18px}
.hd-mtoggle{position:fixed;z-index:19;left:50%;bottom:calc(var(--ui-tabs-h) + var(--ui-safe-bottom) + 16px);transform:translateX(-50%);display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 20px 0 16px;border:0;border-radius:999px;background:var(--ui-inverse);color:var(--ui-on-inverse);font-size:15px;font-weight:600;box-shadow:var(--ui-shadow-2);cursor:pointer}
.hd-mtoggle .lab-icon{width:20px;height:20px}
.hd-mtoggle:active{transform:translateX(-50%) scale(.97)}
.hd-mview{position:fixed;z-index:17;left:0;right:0;top:0;bottom:calc(var(--ui-tabs-h) + var(--ui-safe-bottom));background:var(--hd-ground)}
.hd-mview[hidden]{display:none}
.hd-mview .um{position:absolute;inset:0}
.hd-mview__chip{position:absolute;z-index:4;top:calc(var(--ui-safe-top) + 8px);left:16px;max-width:calc(100% - 32px);margin:0;padding:10px 16px;border-radius:999px;background:var(--hd-ground);box-shadow:var(--ui-shadow-1);font-size:14px;line-height:20px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hd-mview__chip span{color:var(--ui-muted);font-weight:400}
.hd-peek{position:absolute;z-index:5;left:12px;right:12px;bottom:76px;padding:6px 16px 4px;border-radius:16px;background:var(--hd-ground);box-shadow:var(--ui-shadow-2)}
.hd-peek[hidden]{display:none}
.hd-peek.is-in{animation:hd-peek var(--ui-dur-sheet) var(--ui-ease)}
@keyframes hd-peek{from{opacity:0;transform:translateY(14px)}}
html[data-reduced-motion] .hd-peek.is-in{animation:none}
.hd-peek__bar{display:flex;align-items:center;justify-content:space-between;margin-right:-10px}
.hd-peek .hd-card{margin:0 -8px;padding:4px 8px 14px}
`;

  const RANGES = [{ id: "30", label: "30 days" }, { id: "90", label: "90 days" }, { id: "182", label: "6 months" }, { id: "365", label: "12 months" }];
  const RANGE_TEXT = { 30: "the last 30 days", 90: "the last 90 days", 182: "the last 6 months", 365: "the last 12 months" };
  const NEAR = 1.6;
  const sinceIso = (days) => A.iso(new Date(AS_OF.getTime() - days * DAY));

  function skelRow(m) {
    const b = D.sk;
    return h("div", { class: "hd-sk-row" },
      m ? null : b(56, 56, 12),
      h("div", { class: "hd-sk-rowmain" }, b(m ? "78%" : "52%", 20, 6), b(m ? "64%" : "38%", 14, 6)),
      h("div", { class: "hd-sk-end" }, b(30, 40, 6), b(44, 44, 999)),
      h("div", { class: "hd-sk-slots" }, [0, 1, 2].map(() => b(m ? "100%" : 116, 52, 8)), m ? null : b(60, 52, 8)));
  }
  function skelHome(ctx) {
    const m = ctx.isMobile, b = D.sk;
    const head = [b(m ? "74%" : 380, m ? 32 : 44, 8), b(m ? "92%" : 470, 14, 6), b(m ? "60%" : 330, 14, 6), b(m ? "46%" : 150, 12, 6, "hd-sk-gap"), b(m ? "100%" : 430, 46, 999), b(m ? "56%" : 260, 14, 6, "hd-sk-gap")];
    const rows = Array.from({ length: m ? 4 : 5 }, () => skelRow(m));
    if (m) return h("div", { class: "uk-sk-page hd-sk is-mobile" }, h("div", { class: "hd-sk-mhead" }, b(150, 28, 999), h("span", { class: "hd-sk-ib" }, b(36, 36, 999), b(36, 36, 999))), h("div", { class: "hd-sk-pad" }, head, rows));
    return h("div", { class: "uk-sk-page hd-sk is-desktop" },
      h("div", { class: "hd-split", style: { height: "calc(100cqh - var(--ui-top-h))" } },
        h("div", { class: "hd-sk-pad", style: { padding: "44px 48px" } }, head, rows),
        b("100%", 836, 0, "uk-sk-mapblock")));
  }

  UI.register({
    id: "home-d",
    screen: "home",
    option: "d",
    name: "Timeline rows",
    skeleton(root, ctx) { D.css(); K.css("home-d", CSS); root.append(skelHome(ctx)); },
    note: "Reservation-app list (Resy / OpenTable): each row shows its last three City inspections as dated slots where those apps show time slots, and a slot opens that visit. Its own type (Chivo, light display + semibold names), a light ground, thin dividers, monograms instead of photos, the risk estimate as a plain number, and one segmented \"Inspected in the last …\" filter. Desktop: quiet top bar (no left rail) and a 720 px list beside a sticky map; the top-bar search narrows the list. Phone: the same rows and a Map pill that swaps to a full map with a peek card.",
    mount(root, ctx) {
      D.css();
      K.css("home-d", CSS);
      ctx.setUrl("/");
      const mobile = ctx.isMobile;
      if (mobile) ctx.statusBar("overlay");
      const STEP = mobile ? 10 : 12;
      const f = { days: 365, q: "" };
      let area = null, shown = STEP, hotId = null, selId = null, vis = [], all = [];
      const onArea = (v) => { area = v === K.data.here.area ? null : v; shown = STEP; selId = null; reload(null, true); };
      let qTimer = 0;
      const app = D.app(root, ctx, {
        active: "home",
        locationOpts: { onChange: onArea },
        searchOpts: mobile ? null : {
          label: "Search this list by name, cuisine or street",
          placeholder: "Search this list: name, cuisine, street",
          region: "Search this list",
          onInput: (q) => {
            f.q = q; shown = STEP;
            render(false, false);
            clearTimeout(qTimer);
            qTimer = setTimeout(() => app.announce(countText()), 500);
          },
          onSubmit: () => { const first = list.querySelector(".hd-card__link"); if (first) first.focus(); },
        },
      });
      app.el.classList.add("hd-home");
      const main = app.main;

      const inArea = (p) => (area ? p.neighborhood === area : K.data.miles(p) <= NEAR);
      const pool = () => {
        const from = sinceIso(f.days), qf = P.filters({ q: f.q });
        return P.sort(K.data.places().filter((p) => inArea(p) && p.inspected >= from && P.matches(p, qf)), "near");
      };
      const where = () => (area ? "in " + area : "near " + K.data.here.area);
      const countText = () => all.length + (all.length === 1 ? " kitchen" : " kitchens") + " " + where() + " inspected in " + RANGE_TEXT[f.days] + (f.q.trim() ? ", matching “" + f.q.trim() + "”" : "");

      // ---------------------------------------------------------------- header + filter
      const titleId = ctx.uid("title");
      const title = h("h2", { class: "hd-title", id: titleId });
      const sub = h("p", { class: "hd-sub" });
      const seg = D.segmented(ctx, {
        label: "Inspected in the last", icon: "calendar", items: RANGES, value: String(f.days),
        onChange: (v, btn) => { f.days = +v; shown = STEP; selId = null; reload(btn, true); },
      });
      const count = h("div", { class: "hd-count" });
      const list = h("ul", { class: "hd-rows", "aria-labelledby": titleId });
      const more = h("div", { class: "hd-showmore" });
      const results = h("div", { class: "hd-results" }, list, more);
      const rowsById = new Map();

      function paint() {
        rowsById.forEach((li, id) => { li.classList.toggle("is-hot", id === hotId); li.classList.toggle("is-selected", id === selId); });
      }
      function rowFor(p) {
        const li = h("li", { class: "hd-row", "data-id": p.id }, D.card(ctx, p, { mono: !mobile, heading: 3 }));
        rowsById.set(p.id, li);
        if (!mobile) {
          const on = () => { hotId = p.id; if (map) map.highlight(p.id); paint(); };
          const off = () => { if (hotId === p.id) hotId = null; if (map) map.highlight(null); paint(); };
          li.addEventListener("pointerenter", on);
          li.addEventListener("pointerleave", off);
          li.addEventListener("focusin", on);
          li.addEventListener("focusout", (e) => { if (!li.contains(e.relatedTarget)) off(); });
        }
        return li;
      }
      function clearSearch() {
        f.q = "";
        const input = app.top && app.top.querySelector(".uk-search__input");
        if (input) input.value = "";
      }

      function render(announce, refit) {
        all = pool();
        vis = all.slice(0, shown);
        title.textContent = area ? "Kitchens in " + area : "Kitchens near " + K.data.here.area;
        sub.textContent = mobile
          ? "The last three City inspections of each, newest first. Risk is SafePlate's 0–100 estimate, lower is better."
          : "The last three City inspections of every kitchen " + (area ? "in " + area : "within " + NEAR + " mi") + ", newest first, as of " + K.data.asOfLabel + ". Risk is SafePlate's 0–100 estimate; lower is better.";
        const q = f.q.trim();
        count.replaceChildren(
          h("p", null, h("b", null, String(all.length)), (all.length === 1 ? " kitchen" : " kitchens") + " · " + RANGE_TEXT[f.days] + (q ? " · “" + q + "”" : "")),
          q ? K.textLink({ label: "Clear search", icon: false, onClick: () => { clearSearch(); render(true, true); } }) : h("p", null, "Nearest first"));
        rowsById.clear();
        list.replaceChildren(...vis.map(rowFor));
        if (!all.length) {
          list.replaceChildren(h("li", { class: "hd-empty" }, K.empty({
            icon: "calendar", compact: true, level: 3, title: "No kitchens " + where() + " match",
            body: q ? "Nothing here matches “" + q + "” in " + RANGE_TEXT[f.days] + "." : "None were inspected in " + RANGE_TEXT[f.days] + ". Try a longer period.",
            action: { label: "Show the last 12 months", onClick: () => { clearSearch(); f.days = 365; seg.set("365"); reload(null, true); } },
          })));
        }
        more.replaceChildren(all.length > shown ? K.button({ label: "Show " + Math.min(STEP, all.length - shown) + " more", variant: "secondary", onClick: () => {
          const first = shown;
          shown += STEP;
          render(false, false);
          const link = list.querySelectorAll(".hd-card__link")[first];
          if (link) link.focus();
        } }) : null);
        results.replaceChildren(list, more);
        if (selId && !vis.some((p) => p.id === selId)) { selId = null; if (map) map.select(null); hidePeek(); }
        if (map) {
          map.setPlaces(vis, { fit: false });
          if (refit) map.fit(vis.slice(0, mobile ? 10 : 20), { animate: !!announce });
        }
        if (mview && !mview.hidden) mchip.replaceChildren(title.textContent + " ", h("span", null, "· " + vis.length + " on the map"));
        paint();
        if (announce) app.announce(countText());
      }
      // a filter change is a short simulated fetch: skeleton rows + the desktop progress bar, then the list
      const reload = (trigger, refit) => K.load(ctx, results, {
        trigger,
        skeleton: () => h("div", { class: "hd-sk" + (mobile ? " is-mobile" : ""), style: { padding: "0", background: "none" } }, Array.from({ length: 3 }, () => skelRow(mobile))),
        render: () => render(true, refit),
      });

      // ---------------------------------------------------------------- map
      let map = null;
      const makeMap = () => M(ctx, {
        places: [], label: "Map of the kitchens in this list", here: K.data.here, fitMax: 900,
        onHover: (p) => { hotId = p ? p.id : null; paint(); },
        onSelect: (p) => {
          selId = p ? p.id : null;
          paint();
          if (mobile) { if (p) peek(p); else hidePeek(); return; }
          const li = p ? rowsById.get(p.id) : null;
          if (li) P.scrollIntoFrame(li, ctx.scroller, { padTop: 72, padBottom: 24, smooth: true });
        },
      });

      // ---------------------------------------------------------------- phone: map toggle + peek
      let mview = null, mchip = null, peekEl = null, toggle = null, listWrap = null;
      function peek(p) {
        const close = K.iconButton({ icon: "close", label: "Close " + p.name, onClick: () => { selId = null; map.select(null); hidePeek(); toggle.focus(); } });
        peekEl.replaceChildren(h("div", { class: "hd-peek__bar" }, h("p", { class: "hd-cap" }, K.icon("pin"), "On the map"), close), D.card(ctx, p, { mono: false, heading: 3 }));
        peekEl.hidden = false;
        peekEl.classList.toggle("is-in", !ctx.reducedMotion);
        map.setInsets({ bottom: peekEl.offsetHeight + 96 });
      }
      function hidePeek() {
        if (!peekEl || peekEl.hidden) return;
        peekEl.hidden = true;
        peekEl.replaceChildren();
        if (map) map.setInsets({ bottom: 76 });
      }
      function setMapView(on) {
        if (on && !map) { map = makeMap(); mview.prepend(map.el); }
        mview.hidden = !on;
        listWrap.inert = on;
        toggle.replaceChildren(K.icon(on ? "list" : "map"), h("span", null, on ? "List" : "Map"));
        if (on) {
          mchip.replaceChildren(title.textContent + " ", h("span", null, "· " + vis.length + " on the map"));
          map.setInsets({ top: (parseFloat(getComputedStyle(app.el).getPropertyValue("--ui-safe-top")) || 44) + 60, bottom: 76 });
          map.setPlaces(vis, { fit: false });
          map.fit(vis.slice(0, 10));
          app.announce("Map of " + vis.length + " kitchens " + where() + ". Each pin has a row in the list.");
        } else {
          hidePeek();
          if (map) map.select(null);
          selId = null;
          paint();
          app.announce("List of " + all.length + " kitchens");
        }
      }

      // ---------------------------------------------------------------- layout
      if (!mobile) {
        map = makeMap();
        const col = h("div", { class: "hd-list" }, title, sub, seg, count, results, K.credit());
        main.append(h("div", { class: "hd-split" }, col, h("div", { class: "hd-mapcol" }, map.el)));
      } else {
        listWrap = h("div", { class: "hd-listwrap" },
          K.mobileHeader(ctx, { location: true, locationOpts: { onChange: onArea }, end: K.iconButton({ icon: "search", label: "Search restaurants", href: ctx.href("search") }) }),
          title, sub, seg, count, results, K.credit());
        main.append(listWrap);
        mchip = h("p", { class: "hd-mview__chip" });
        peekEl = h("div", { class: "hd-peek", hidden: true });
        mview = h("div", { class: "hd-mview", hidden: true }, mchip, peekEl);
        toggle = h("button", { type: "button", class: "hd-mtoggle", onclick: () => setMapView(mview.hidden) });
        toggle.replaceChildren(K.icon("map"), h("span", null, "Map"));
        app.el.append(mview, toggle);
      }

      render(false, true);
      return { destroy() { clearTimeout(qTimer); if (map) map.destroy(); } };
    },
  });
})();
