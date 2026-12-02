/* Home · E Guide (Phase 1D, direction 2 "Guide" in research/app-ui/restaurant-apps.md, after the Michelin Guide app).
   A guidebook, not a feed: warm paper ground (a tint of the palette's surface + accent ground), editorial serif
   headings (Instrument Serif from the lab's "Plain Speech" type CSS), curated sections written plainly ("Checked in
   the past month near Fenway", "Back to a Pass after a re-inspection", "Places you follow", "Every kitchen near
   Fenway", "Boston at a glance"). Entries are guide listings: a small dated result mark (icon + word + date), the
   name, neighborhood · cuisine, one plain sentence from the latest inspection, a thin rule between entries; photos
   only small and only in the lead section. It describes, never ranks: no stars, no "best of", no prices.
   Phone: masthead + area chip, two tiles (map, your places), a sticky contents row, floating pill tab bar.
   Desktop: a top bar (no rail), a two-column guide with a sticky section index on the left.

   Shared with ui/restaurant-e.js: UI.guide (G) is defined here (this file loads first) — the Guide chrome
   (G.app: top bar / pill tab bar), paper tokens + entry/mark CSS (G.css), G.mark, G.entry, G.line, G.skel,
   date words. Nothing in kit.js / app-ui.js is changed. */
(function () {
  "use strict";
  const K = UI.kit, R = UI.rd;
  if (!K || !R) { console.error("[ui] home-e.js needs ui/kit.js and ui/restaurant-parts.js"); return; }
  const h = K.h;
  const A = LAB.app;
  const DAY = 86400000;

  /* ================================================================== UI.guide: shared Guide pieces */

  const G = (UI.guide = UI.guide || {});
  const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
  G.Word = (n) => WORDS[n] || String(n);
  G.word = (n) => (WORDS[n] ? WORDS[n].toLowerCase() : String(n));
  G.longDate = (d) => { const x = A.parse(d); return MONTHS_LONG[x.getMonth()] + " " + x.getDate() + ", " + x.getFullYear(); };
  G.shortDate = (d) => { const x = A.parse(d); return A.MONTHS[x.getMonth()] + " " + x.getDate(); };
  G.monthYear = (d) => { const x = A.parse(d); return MONTHS_LONG[x.getMonth()] + " " + x.getFullYear(); };
  /** "Some cold food was warmer than 41°F." → "some cold food was warmer than 41°F" */
  G.clause = (s) => String(s || "").replace(/\.\s*$/, "").replace(/^./, (c) => c.toLowerCase());
  G.asOf = () => A.parse(K.data.asOf);

  const SERIF_CSS = (LAB.core && LAB.core.typeById && (LAB.core.typeById("T1") || {}).css) || ["https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&display=swap"];
  G.fonts = () => { if (LAB.core && LAB.core.loadCss) LAB.core.loadCss(SERIF_CSS); };

  const SHARED_CSS = `
/* ---- Guide tokens: paper = the palette's surface tinted with its accent ground (never a hex) ---- */
.ge-app,.ge-sk{
  --ge-paper:color-mix(in oklab,var(--surface) 80%,var(--lime-ground));
  --ge-leaf:color-mix(in oklab,var(--surface) 91%,var(--lime-ground));
  --ge-well:color-mix(in oklab,var(--surface-2) 80%,var(--lime-ground));
  --ge-rule:color-mix(in oklab,var(--line) 82%,var(--lime-ground));
  --ge-serif:"Instrument Serif",var(--font-accent),Georgia,"Times New Roman",serif;
  --ui-bg:var(--ge-paper);--ui-surface:var(--ge-leaf);--ui-surface-2:var(--ge-well);--ui-line:var(--ge-rule);
  --ge-gap:56px;
}
html[data-theme="dark"] .ge-app,html[data-theme="dark"] .ge-sk{
  --ge-paper:color-mix(in oklab,var(--bg) 84%,var(--lime-ground));
  --ge-leaf:color-mix(in oklab,var(--surface) 86%,var(--lime-ground));
  --ge-well:color-mix(in oklab,var(--surface-2) 84%,var(--lime-ground));
  --ge-rule:color-mix(in oklab,var(--line) 84%,var(--lime-ground));
}
/* the ground only on the real page, never on the shell's transition copy of the chrome (.ui-chrome__app) */
.ge-app:not(.ui-chrome__app){min-height:100%;background:var(--ge-paper)}
.ge-app.is-mobile{--ge-gap:44px}
.ge-app .ge-serif{font-family:var(--ge-serif);font-weight:400;font-synthesis:none;font-variation-settings:normal;letter-spacing:-0.005em}

/* ---- phone: paper under the status bar, floating pill tab bar ---- */
.ge-sbfill{position:fixed;z-index:25;top:0;left:0;right:0;height:var(--ui-safe-top);background:var(--ge-paper);pointer-events:none}
.ge-app.is-mobile>.uk-main{max-width:none;padding:var(--ui-safe-top) var(--ui-gutter) calc(var(--ui-safe-bottom) + 112px)}
.ge-app .uk-tabs.ge-tabs{left:12px;right:12px;bottom:calc(var(--ui-safe-bottom) + 6px);z-index:30;padding:6px;border:1px solid var(--ge-rule);border-radius:999px;
  background:color-mix(in oklab,var(--ge-leaf) 94%,transparent);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);box-shadow:var(--ui-shadow-2)}
.ge-tabs ul{gap:2px}
.ge-tab{position:relative;display:grid;justify-items:center;align-content:center;gap:1px;height:52px;border-radius:999px;color:var(--ui-muted);text-decoration:none;font-size:12px;line-height:15px;font-weight:600;transition:background-color var(--ui-dur-ui),color var(--ui-dur-ui)}
.ge-tab .lab-icon{width:22px;height:22px}
.ge-tab:hover{color:var(--ui-text)}
.ge-tab:active{transform:scale(.96)}
.ge-tab[aria-current="page"]{background:var(--ui-inverse);color:var(--ui-on-inverse);font-weight:700}
.ge-tab:focus-visible{outline-offset:-3px}
/* very narrow phones (320): only the current tab keeps its visible label; the others keep theirs for screen readers */
@container (max-width: 359px){.ge-tab:not([aria-current]) .ge-tab__label{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}.ge-tab .lab-icon{width:24px;height:24px}}
.ge-tab__icon{position:relative;display:grid;place-items:center}
.ge-badge{position:absolute;top:-5px;right:-11px;min-width:17px;height:17px;padding:0 5px;border-radius:999px;background:var(--ui-primary);color:var(--ui-on-primary);font:700 11.5px/17px var(--ui-font);text-align:center;box-shadow:0 0 0 2px var(--ge-leaf)}
.ge-badge[hidden]{display:none}

/* ---- desktop: one top bar, no rail ---- */
.ge-app.ge-d>.uk-main{max-width:calc(1180px + 2 * var(--ui-gutter));padding:calc(var(--ui-top-h) + 36px) var(--ui-gutter) 72px}
.ge-app .uk-top.ge-top{left:0;padding:0 var(--ui-gutter);background:color-mix(in oklab,var(--ge-paper) 94%,transparent);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);border-bottom:1px solid var(--ge-rule)}
.ge-top__in{display:flex;align-items:center;gap:20px;width:100%;max-width:1180px;margin:0 auto}
.ge-top .uk-brand{padding-left:0;margin-left:-2px}
.ge-top .uk-brand__word{font-family:var(--ge-serif);font-weight:400;font-size:25px;letter-spacing:0;font-variation-settings:normal}
.ge-nav ul{display:flex;gap:4px;margin:0;padding:0;list-style:none}
.ge-nav a{position:relative;display:inline-flex;align-items:center;gap:6px;height:44px;padding:0 12px;border-radius:999px;color:var(--ui-muted);font-size:15px;font-weight:600;text-decoration:none;transition:color var(--ui-dur-press),background-color var(--ui-dur-press)}
.ge-nav a:hover{color:var(--ui-text);background:var(--ui-tint)}
.ge-nav a[aria-current="page"]{color:var(--ui-text);font-weight:700}
.ge-nav a[aria-current="page"]::after{content:"";position:absolute;left:12px;right:12px;bottom:4px;height:2px;border-radius:2px;background:var(--ui-text)}
.ge-nav .ge-count{min-width:20px;height:20px;padding:0 6px;border-radius:999px;background:var(--ui-primary);color:var(--ui-on-primary);font-size:12px;line-height:20px;font-weight:700;text-align:center}
.ge-nav .ge-count[hidden]{display:none}
.ge-top .uk-search{flex:0 1 300px;height:44px;margin-left:auto;background:var(--ge-leaf)}
.ge-top__end{display:flex;align-items:center;gap:8px}
.ge-top .uk-avatar{background:var(--ge-well)}

/* ---- the result mark: a small square tag (icon + word) with the date beside it ---- */
.ge-mark{display:inline-flex;flex-wrap:wrap;align-items:center;gap:3px 9px;color:var(--ui-muted);font-size:13px;line-height:18px}
.ge-app .ge-mark .lab-status{gap:5px;padding:3px 8px 3px 6px;border-radius:4px;font-family:var(--ui-font);font-size:12px;line-height:14px;font-weight:700;letter-spacing:.06em;text-transform:uppercase}
.ge-mark .lab-status .lab-icon{width:14px;height:14px}
.ge-mark time{font-variant-numeric:tabular-nums;font-weight:500;letter-spacing:.01em}

/* ---- guide entries ---- */
.ge-list{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:minmax(0,1fr)}
.ge-list>li{border-top:1px solid var(--ge-rule)}
.ge-list>li:last-child{border-bottom:1px solid var(--ge-rule)}
.ge-app.ge-d .ge-list--2{grid-template-columns:repeat(2,minmax(0,1fr));column-gap:44px}
.ge-app.ge-d .ge-list--2>li:nth-last-child(2):nth-child(odd){border-bottom:1px solid var(--ge-rule)}
.ge-entry{position:relative;display:grid;grid-template-columns:minmax(0,1fr) auto;column-gap:16px;padding:18px 0 20px}
.ge-entry__body{display:flex;flex-direction:column;min-width:0}
.ge-entry__mark{order:-1;margin:0 0 8px}
.ge-app .ge-entry__name{margin:0;font-family:var(--ge-serif);font-weight:400;font-synthesis:none;font-variation-settings:normal;font-size:25px;line-height:29px;letter-spacing:0;overflow-wrap:anywhere}
.ge-entry__link{text-decoration:none}
.ge-entry__link::after{content:"";position:absolute;z-index:1;inset:0 -8px;border-radius:6px;transition:background-color var(--ui-dur-press)}
.ge-entry:hover .ge-entry__link{text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:4px}
.ge-entry__link:active::after{background:var(--ui-tint)}
.ge-entry__link:focus-visible{outline:none}
.ge-entry__link:focus-visible::after{outline:3px solid var(--ui-focus);outline-offset:0}
.ge-entry__meta{margin-top:3px;color:var(--ui-muted);font-size:14px;line-height:20px}
.ge-entry__line{margin-top:7px;font-size:15px;line-height:22px;max-width:58ch;text-wrap:pretty}
.ge-entry__side{position:relative;z-index:2;display:flex;flex-direction:column;align-items:flex-end;gap:10px}
.ge-entry__photo{display:block;width:76px;height:76px;border-radius:6px;overflow:hidden;background:var(--ge-well);pointer-events:none}
.ge-entry__photo img{display:block;width:100%;height:100%;object-fit:cover}
.ge-app.is-mobile .ge-entry__photo{width:68px;height:68px}
.ge-entry--compact{padding:14px 0 15px}
.ge-app .ge-entry--compact .ge-entry__name{font-size:21px;line-height:25px}
.ge-entry--compact .ge-entry__mark{margin-bottom:6px}
.ge-entry .rd-follow-ib{width:44px;height:44px;background:var(--ge-leaf)}

/* ---- section heads ---- */
.ge-sec{margin-top:var(--ge-gap)}
.ge-sechead{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:4px 16px;margin-bottom:14px}
.ge-sechead__text{display:grid;gap:4px;min-width:0;flex:1 1 320px}
.ge-app .ge-sec__t{margin:0;font-family:var(--ge-serif);font-weight:400;font-synthesis:none;font-variation-settings:normal;font-size:36px;line-height:40px;letter-spacing:-0.005em;text-wrap:balance}
.ge-app.is-mobile .ge-sec__t{font-size:30px;line-height:34px}
.ge-sec__dek{color:var(--ui-muted);font-size:15px;line-height:22px;max-width:60ch}
.ge-eyebrow{margin:0;color:var(--ui-muted);font-size:12px;line-height:16px;font-weight:600;letter-spacing:.12em;text-transform:uppercase}
.ge-sec__t:focus{outline:none}
.ge-sec__t:focus-visible{outline:3px solid var(--ui-focus);outline-offset:4px}

/* ---- skeletons (paper, the Guide's own layout; the kit's shimmer) ---- */
.ge-sk{position:absolute;inset:0;overflow:hidden;background:var(--ge-paper)}
.ge-sk .uk-skel{flex:none;max-width:100%;background:var(--ge-well)}
.ge-sk__in{display:grid;gap:12px;align-content:start;padding:calc(var(--ui-safe-top) + 10px) var(--ui-gutter) 120px}
.ge-sk.is-d .ge-sk__in{max-width:calc(1180px + 2 * var(--ui-gutter));margin:0 auto;padding:calc(var(--ui-top-h) + 36px) var(--ui-gutter) 0}
.ge-sk-row{display:flex;align-items:center;gap:10px}
.ge-sk-grow{flex:1 1 auto}
.ge-sk-col{display:grid;gap:8px;align-content:start;min-width:0}
.ge-sk-entry{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:16px;padding:18px 0;border-top:1px solid var(--ge-rule)}
.ge-sk-list--2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:44px}
.ge-sk-sec{display:grid;gap:10px;margin-top:28px}
.ge-sk-tiles{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:8px}
.ge-sk-cols{display:grid;grid-template-columns:232px minmax(0,1fr);gap:56px;margin-top:28px}
.ge-sk-name{margin:0;font-family:var(--ge-serif);font-weight:400;font-synthesis:none;font-size:46px;line-height:48px;color:var(--ui-text)}
.ge-sk.is-d .ge-sk-name{font-size:72px;line-height:74px}
`;
  G.css = function () { K.css("guide-e", SHARED_CSS); R.css(); };

  /** unread count on the Following tab / link, in sync with LAB.app alerts */
  function unread(ctx, cls) {
    const b = h("span", { class: cls, "aria-hidden": "true" });
    const sr = h("span", { class: "sr-only" });
    const paint = () => { const n = A.unread(); b.textContent = String(n); b.hidden = !n; sr.textContent = n ? ", " + n + " new alert" + (n === 1 ? "" : "s") : ""; };
    paint();
    A.on("alerts", paint, ctx.signal);
    return [b, sr];
  }

  /** phone: floating pill tab bar (class uk-tabs so the shell treats its links as tabs and pins it during transitions) */
  function tabBar(ctx, active) {
    return h("nav", { class: "uk-tabs ge-tabs", "aria-label": K.label(ctx, "SafePlate") },
      h("ul", null, K.TABS.map((id) => {
        const n = K.NAV.find((x) => x.id === id);
        return h("li", null, h("a", { class: "ge-tab", href: ctx.href(id), "aria-current": id === active ? "page" : null },
          h("span", { class: "ge-tab__icon" }, K.icon(n.icon, { filled: id === active }), n.badge ? unread(ctx, "ge-badge") : null),
          h("span", { class: "ge-tab__label" }, n.label)));
      })));
  }
  /** desktop: one top bar (brand, text nav, search, alerts, account); class uk-top so the shell pins it */
  function topBar(ctx, active) {
    const brand = K.brand(ctx);
    brand.setAttribute("data-ui-nav", "tab");
    const items = ["home", "nearby", "following", "insights"].map((id) => K.NAV.find((x) => x.id === id));
    return h("header", { class: "uk-top ge-top" },
      h("div", { class: "ge-top__in" },
        brand,
        h("nav", { class: "ge-nav", "aria-label": K.label(ctx, "SafePlate") }, h("ul", null, items.map((n) =>
          h("li", null, h("a", { href: ctx.href(n.id), "data-ui-nav": "tab", "aria-current": n.id === active ? "page" : null }, n.label, n.badge ? unread(ctx, "ge-count") : null))))),
        K.searchField(ctx, { placeholder: "Search kitchens or cuisines" }),
        h("div", { class: "ge-top__end" },
          K.iconButton({ icon: "bell", label: "Alerts", href: ctx.href("following"), badge: ctx, variant: "outline" }),
          h("a", { class: "uk-avatar", href: ctx.href("account"), "aria-label": "Account", "data-ui-nav": "tab" }, K.icon("user")))));
  }

  /**
   * G.app(root, ctx, { active }) → { el, main, announce }: the Guide shell. Phone: paper under the status bar
   * (status bar "overlay"), main, floating pill tab bar. Desktop: top bar + main (no rail).
   * `main` has class uk-main (the shell keeps it inert under the skeleton and lifts it in on desktop).
   */
  G.app = function (root, ctx, o) {
    o = o || {};
    G.css();
    G.fonts();
    const mobile = ctx.isMobile;
    const active = ctx.tab || o.active || "home";
    if (ctx.setTab) ctx.setTab(active);
    if (mobile) ctx.statusBar("overlay");
    const main = h("div", { class: "uk-main ge-main rd-root" });
    const el = h("div", { class: "uk-app ge-app " + (mobile ? "is-mobile ge-m" : "ge-d") });
    if (mobile) el.append(h("div", { class: "ge-sbfill", "aria-hidden": "true" }), main, tabBar(ctx, active));
    else el.append(topBar(ctx, active), main);
    const live = h("p", { class: "sr-only", "aria-live": "polite", role: "status" });
    el.append(live);
    root.append(el);
    return { el, main, live, announce: (text) => { live.textContent = ""; setTimeout(() => { live.textContent = text; }, 60); } };
  };

  /** G.mark(kind, date) — the result mark: K.status's tag (icon + word) with its date set beside it, read as one */
  G.mark = function (kind, date) {
    const s = K.status(kind, date, { size: "sm" });
    const sr = s.querySelector(".sr-only"), t = s.querySelector("time");
    return h("span", { class: "ge-mark" }, s, sr, t);
  };

  /** G.line(place) — one plain sentence from the latest inspection */
  G.line = function (p) {
    const v = A.detail(p).inspections[0];
    const list = v.violations.slice().sort((a, b) => b.severity - a.severity);
    const n = list.length;
    if (!n) return "No violations at the " + G.shortDate(v.date) + " visit.";
    const top = list[0];
    const what = G.clause(top.plain) + (top.status === "Corrected" ? " (fixed during the visit)" : "") + ".";
    if (top.severity === 1) return (n === 1 ? "One minor violation: " : G.Word(n) + " minor violations, including: ") + what;
    return (n === 1 ? "One violation: " : "Most serious of " + G.word(n) + " violations: ") + what;
  };

  /**
   * G.entry(ctx, place, { heading: 4, line, meta, photo, compact, announce }) → <article> guide listing:
   * name (link over the entry, opens the Restaurant screen), the dated mark shown above it, meta, a plain line;
   * a small photo (optional) and a Follow bookmark at the side.
   */
  G.entry = function (ctx, p, o) {
    o = o || {};
    const link = h("a", { class: "ge-entry__link", href: ctx.href("restaurant") }, p.name);
    link.addEventListener("click", () => A.open(p));
    const meta = o.meta || [p.neighborhood, A.cuisineOf(p)].join(" · ");
    const line = o.line === false ? null : o.line || G.line(p);
    return h("article", { class: "ge-entry" + (o.compact ? " ge-entry--compact" : ""), "data-license": p.id, "data-ui-origin": "" },
      h("div", { class: "ge-entry__body" },
        h("h" + (o.heading || 4), { class: "ge-entry__name" }, link),
        h("p", { class: "ge-entry__mark" }, G.mark(p.result, p.inspected)),
        h("p", { class: "ge-entry__meta" }, meta),
        line ? h("p", { class: "ge-entry__line" }, line) : null),
      h("div", { class: "ge-entry__side" },
        o.photo ? h("span", { class: "ge-entry__photo", "aria-hidden": "true" }, K.photo(R.heroPhotoId(p), { sizes: "80px" })) : null,
        R.follow(ctx, p, { variant: "icon", announce: o.announce })));
  };

  /** G.sechead({ id, title, dek, eyebrow, action }) → section head (h3 title, focusable for jump links) */
  G.sechead = function (o) {
    return h("div", { class: "ge-sechead" },
      h("div", { class: "ge-sechead__text" },
        o.eyebrow ? h("p", { class: "ge-eyebrow" }, o.eyebrow) : null,
        h("h3", { class: "ge-sec__t", id: o.id || null, tabindex: "-1" }, o.title),
        o.dek ? h("p", { class: "ge-sec__dek" }, o.dek) : null),
      o.action || null);
  };

  /** skeleton blocks (kit shimmer), in the Guide's layout */
  G.sk = (w, hh, r) => h("span", { class: "uk-skel", style: { width: typeof w === "number" ? w + "px" : w, height: hh + "px", borderRadius: (r == null ? 6 : r) + "px" } });
  G.skEntry = (mobile, photo) => h("div", { class: "ge-sk-entry" },
    h("div", { class: "ge-sk-col" }, G.sk(150, 20, 4), G.sk("68%", 26, 6), G.sk("42%", 14), G.sk("94%", 14), G.sk("62%", 14)),
    h("div", { class: "ge-sk-col" }, photo ? G.sk(mobile ? 68 : 76, mobile ? 68 : 76, 6) : null, G.sk(44, 44, 999)));
  G.skSection = (mobile, n, photo) => h("div", { class: "ge-sk-sec" }, G.sk(mobile ? "84%" : "48%", mobile ? 30 : 36, 6), G.sk(mobile ? "62%" : "36%", 14),
    h("div", { class: mobile ? "" : "ge-sk-list--2" }, Array.from({ length: n }, () => G.skEntry(mobile, photo))));

  /* ================================================================== Home · E */

  const toRad = (d) => (d * Math.PI) / 180;
  const milesBetween = (a, b) => {
    const dLat = toRad(b.lat - a.lat), dLng = toRad(b.lng - a.lng);
    const s = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
    return 2 * 3958.8 * Math.asin(Math.sqrt(s));
  };
  /** the area the guide covers: the mock location (Fenway, 1.6 mi) or a neighborhood (1.2 mi around its centre) */
  function areaOf(id) {
    const here = K.data.here;
    if (!id || id === here.area) return { id: here.area, label: here.area, here: true, center: here, list: K.data.nearby(400, 1.6) };
    const hood = K.data.places().filter((p) => p.neighborhood === id);
    const c = { lat: hood.reduce((s, p) => s + p.lat, 0) / hood.length, lng: hood.reduce((s, p) => s + p.lng, 0) / hood.length };
    const list = K.data.places().map((p) => [p, milesBetween(c, p)]).filter((x) => x[1] <= 1.2).sort((a, b) => a[1] - b[1]).map((x) => x[0]);
    return { id, label: id, here: false, center: c, list };
  }
  /** newest results in the area: the past month, widened to two or three months when fewer than three */
  function recentOf(area) {
    const asOf = G.asOf().getTime();
    const spans = [[30, "past month"], [61, "past two months"], [92, "past three months"]];
    for (const [days, label] of spans) {
      const since = A.iso(new Date(asOf - days * DAY));
      const list = area.list.filter((p) => p.inspected >= since).sort((a, b) => b.inspected.localeCompare(a.inspected));
      if (list.length >= 3 || days === 92) return { list, label, days };
    }
    return { list: [], label: "past month", days: 30 };
  }

  const CSS = `
.he-top{display:flex;align-items:center;gap:4px;min-height:56px;margin-right:-6px}
.he-top .uk-brand{padding-left:0}
.he-top .uk-brand__word{font-family:var(--ge-serif);font-weight:400;font-size:24px;letter-spacing:0;font-variation-settings:normal}
.he-top__grow{flex:1 1 auto}
.he-mast{display:grid;gap:10px;padding-top:8px}
.ge-app .he-title{margin:2px 0 0;font-family:var(--ge-serif);font-weight:400;font-synthesis:none;font-variation-settings:normal;font-size:48px;line-height:48px;letter-spacing:-0.01em;text-wrap:balance}
.he-title em{font-style:italic;color:var(--ui-muted)}
.he-title:focus{outline:none}
.he-dek{font-size:16px;line-height:24px;max-width:52ch;text-wrap:pretty}
.he-where{display:flex;flex-wrap:wrap;align-items:center;gap:4px 14px;margin-top:2px}
.he-where .uk-loc{margin-left:-10px}
.he-where .uk-loc__btn{border:1px solid var(--ui-line-strong);padding-left:12px;margin-left:8px}
.he-count{color:var(--ui-muted);font-size:14px;line-height:20px;font-variant-numeric:tabular-nums}
.he-count b{color:var(--ui-text)}
/* tiles: the map and your places (Michelin's "Near you" + "Your lists") */
.he-tiles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:24px}
.he-tile{position:relative;display:grid;align-content:start;border:1px solid var(--ge-rule);border-radius:12px;overflow:hidden;background:var(--ge-leaf);color:var(--ui-text);text-decoration:none;transition:border-color var(--ui-dur-press),transform var(--ui-dur-press)}
.he-tile:hover{border-color:var(--ui-line-strong)}
.he-tile:active{transform:scale(.98)}
.he-tile__media{position:relative;display:block;height:96px;overflow:hidden;background:var(--ge-well);border-bottom:1px solid var(--ge-rule)}
.he-tile__media .um{position:absolute;inset:0}
.he-tile__media .um__attr{display:none}
.he-mosaic{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:2px;height:100%}
.he-mosaic span{display:block;overflow:hidden;background:var(--ge-well)}
.he-mosaic img{display:block;width:100%;height:100%;object-fit:cover}
.he-tile__t{display:flex;align-items:center;gap:4px;padding:10px 12px 0;font-family:var(--ge-serif);font-size:21px;line-height:24px}
.he-tile__t .lab-icon{width:16px;height:16px;flex:none}
.he-tile__s{display:block;padding:2px 12px 12px;color:var(--ui-muted);font-size:13px;line-height:18px}
/* phone contents row (sticky under the status bar) */
.he-contents{position:sticky;z-index:6;top:var(--ui-safe-top);margin:24px calc(-1 * var(--ui-gutter)) 0;background:var(--ge-paper);border-bottom:1px solid var(--ge-rule)}
.he-contents ol{display:flex;gap:2px;margin:0;padding:0 calc(var(--ui-gutter) - 10px);list-style:none;overflow-x:auto;scrollbar-width:none}
.he-contents ol::-webkit-scrollbar{display:none}
.he-contents a{position:relative;display:inline-flex;align-items:center;height:48px;padding:0 10px;color:var(--ui-muted);font-size:14px;font-weight:600;white-space:nowrap;text-decoration:none}
.he-contents a::after{content:"";position:absolute;left:10px;right:10px;bottom:-1px;height:2px;background:var(--ui-text);transform:scaleX(0);transition:transform var(--ui-dur-ui) var(--ui-ease)}
.he-contents a[aria-current="true"]{color:var(--ui-text)}
.he-contents a[aria-current="true"]::after{transform:scaleX(1)}
.he-contents a:focus-visible{outline-offset:-3px}
/* desktop: masthead across, then index | sections */
.ge-d .he-mast{grid-template-columns:minmax(0,1fr) auto;align-items:end;column-gap:40px;padding:0 0 28px;border-bottom:1px solid var(--ui-text)}
.ge-d .he-mast>*{grid-column:1}
.ge-d .he-title{font-size:76px;line-height:76px}
.ge-d .he-where{grid-column:2;grid-row:2 / span 2;justify-content:flex-end;align-self:end}
.ge-d .he-dek{font-size:17px;line-height:26px}
.he-cols{display:grid;grid-template-columns:232px minmax(0,1fr);gap:56px;align-items:start}
.he-index{position:sticky;top:calc(var(--ui-top-h) + 28px);display:grid;gap:20px;padding-top:var(--ge-gap)}
.he-index ol{margin:10px 0 0;padding:0;list-style:none;border-left:1px solid var(--ge-rule)}
.he-index ol a{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:44px;margin-left:-1px;padding:0 0 0 16px;border-left:2px solid transparent;color:var(--ui-muted);font-family:var(--ge-serif);font-size:19px;line-height:22px;text-decoration:none;transition:color var(--ui-dur-press),border-color var(--ui-dur-ui)}
.he-index ol a:hover{color:var(--ui-text)}
.he-index ol a[aria-current="true"]{color:var(--ui-text);border-left-color:var(--ui-text)}
.he-index__n{font-family:var(--ui-font);font-size:13px;font-variant-numeric:tabular-nums;color:var(--ui-muted)}
.he-index .he-tile__media{height:132px}
.he-index__credit{color:var(--ui-muted);font-size:12px;line-height:17px}
.he-sections{min-width:0}
.he-more{display:flex;justify-content:flex-start;margin-top:18px}
.he-seeall{display:inline-flex;align-items:center;gap:4px;min-height:44px;color:var(--ui-text);font-size:14px;font-weight:700;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:4px;white-space:nowrap}
.he-seeall .lab-icon{width:16px;height:16px}
.he-none{padding:18px 0;border-top:1px solid var(--ge-rule);border-bottom:1px solid var(--ge-rule);color:var(--ui-muted);font-size:15px;line-height:22px}
.he-glance{display:grid;grid-template-columns:auto minmax(0,1fr);column-gap:22px;row-gap:6px;align-items:baseline;padding:20px 0 4px;border-top:1px solid var(--ge-rule)}
.he-glance__n{font-family:var(--ge-serif);font-size:84px;line-height:76px;font-variant-numeric:tabular-nums}
.he-glance__t{font-size:17px;line-height:26px;max-width:40ch}
.he-glance__foot{grid-column:1 / -1;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px 16px;color:var(--ui-muted);font-size:13px}
.ge-m .he-glance__n{font-size:64px;line-height:60px}
.ge-m .he-glance__t{font-size:16px;line-height:24px}
.he-sk-sections{display:grid}
`;

  UI.register({
    id: "home-e",
    screen: "home",
    option: "e",
    name: "Guide",
    note: "A guidebook, not a feed: warm paper ground, serif headings, curated sections written plainly (checked in the past month, back to a Pass after a re-inspection, places you follow, every kitchen nearby). Each entry is a guide listing: a small dated result mark above the name, neighborhood · cuisine and one plain sentence from the latest inspection. Floating pill tab bar on the phone; desktop is a two-column guide with a section index. Describes, never ranks.",
    skeleton(root, ctx) {
      G.css();
      const m = ctx.isMobile, sk = G.sk;
      const inner = m
        ? [h("div", { class: "ge-sk-row" }, sk(132, 24, 999), h("span", { class: "ge-sk-grow" }), sk(44, 44, 999), sk(44, 44, 999)),
          sk(210, 12, 4), sk("80%", 44, 8), sk("56%", 44, 8), sk("94%", 14), sk("72%", 14), sk(196, 44, 999),
          h("div", { class: "ge-sk-tiles" }, sk("100%", 150, 12), sk("100%", 150, 12)),
          h("div", { class: "ge-sk-row" }, sk(96, 16), sk(110, 16), sk(118, 16), sk(70, 16)),
          G.skSection(true, 3, true)]
        : [sk(300, 12, 4), sk("52%", 76, 10), sk("38%", 16), sk("30%", 16),
          h("div", { class: "ge-sk-cols" },
            h("div", { class: "ge-sk-col" }, sk(110, 12, 4), ...Array.from({ length: 5 }, () => sk("100%", 24, 4)), sk("100%", 170, 12)),
            h("div", null, G.skSection(false, 4, true), G.skSection(false, 2, false)))];
      root.append(h("div", { class: "ge-sk " + (m ? "is-m" : "is-d") }, h("div", { class: "ge-sk__in" }, inner)));
    },
    mount(root, ctx) {
      K.css("home-e", CSS);
      ctx.setUrl("/");
      const mobile = ctx.isMobile;
      const app = G.app(root, ctx, { active: "home" });
      const main = app.main;
      const announce = app.announce;
      let areaId = K.data.here.area;
      let maps = [];
      const killMaps = () => { maps.forEach((m) => { try { m.destroy(); } catch (e) { /* gone */ } }); maps = []; };

      /* ---------- masthead ---------- */
      const titleEl = h("h2", { class: "he-title" });
      const count = h("p", { class: "he-count" });
      const loc = K.location(ctx, { onChange: (id) => { areaId = id; reload(loc.querySelector("button")); } });
      const mast = h("header", { class: "he-mast" },
        h("p", { class: "ge-eyebrow" }, "The SafePlate guide" + (mobile ? "" : " · Boston") + " · as of " + K.data.asOfLabel),
        titleEl,
        h("p", { class: "he-dek" }, "What the City's inspectors found, written plainly. Each mark is one dated inspection; nothing here is a ranking."),
        h("div", { class: "he-where" }, h("span", { class: "sr-only" }, "Area: "), loc, count));

      const top = mobile ? h("div", { class: "he-top" },
        (() => { const b = K.brand(ctx); b.setAttribute("data-ui-nav", "tab"); return b; })(),
        h("span", { class: "he-top__grow" }),
        K.iconButton({ icon: "search", label: "Search", href: ctx.href("search") }),
        K.iconButton({ icon: "bell", label: "Alerts", href: ctx.href("following"), badge: ctx })) : null;

      /* ---------- containers ---------- */
      const tiles = mobile ? h("div", { class: "he-tiles" }) : null;
      const contents = mobile ? h("nav", { class: "he-contents", "aria-label": K.label(ctx, "In this guide") }) : null;
      const index = mobile ? null : h("nav", { class: "he-index", "aria-label": K.label(ctx, "In this guide") });
      const sections = h("div", { class: "he-sections" });
      if (mobile) main.append(top, mast, tiles, contents, sections, K.credit());
      else main.append(mast, h("div", { class: "he-cols" }, index, h("div", null, sections, K.credit())));

      // the phone's sticky contents row sits under the status bar: keep focused headings clear of it (WCAG 2.4.11)
      if (mobile) ctx.scroller.style.scrollPaddingTop = "108px";

      /* ---------- tiles: the map + your places ---------- */
      function mapTile(area, cls) {
        const pins = area.list.slice(0, 40);
        let map = null;
        try {
          map = UI.map ? UI.map(ctx, { interactive: false, places: pins, center: area.center, ppm: mobile ? 520 : 600, fit: false, here: area.here ? K.data.here : null, label: "Map of kitchens near " + area.label }) : null;
        } catch (e) { map = null; }
        if (map) { maps.push(map); map.el.setAttribute("aria-hidden", "true"); map.el.removeAttribute("role"); map.el.removeAttribute("aria-label"); }
        const a = h("a", { class: "he-tile" + (cls ? " " + cls : ""), href: ctx.href("nearby"), "data-ui-nav": "tab" },
          h("span", { class: "he-tile__media" }, map ? map.el : null),
          h("span", { class: "he-tile__t" }, "Around " + area.label, K.icon("chevron-right")),
          h("span", { class: "he-tile__s" }, area.list.length + " kitchens on the map"));
        return a;
      }
      function placesTile() {
        const fol = K.data.following();
        const n = K.data.unread();
        return h("a", { class: "he-tile", href: ctx.href("following"), "data-ui-nav": "tab" },
          h("span", { class: "he-tile__media" }, h("span", { class: "he-mosaic", "aria-hidden": "true" },
            Array.from({ length: 4 }, (_, i) => h("span", null, fol[i] ? K.photo(R.heroPhotoId(fol[i]), { sizes: "86px" }) : null)))),
          h("span", { class: "he-tile__t" }, "Your places", K.icon("chevron-right")),
          h("span", { class: "he-tile__s" }, fol.length ? R.plural(fol.length, "place") + (n ? " · " + R.plural(n, "new alert") : " followed") : "None followed yet"));
      }

      /* ---------- sections ---------- */
      let heads = [];
      let links = [];
      function render() {
        killMaps();
        const area = areaOf(areaId);
        const ids = new Set(area.list.map((p) => p.id));
        const near = "near " + area.label;
        titleEl.replaceChildren("Kitchens ", h("em", null, near));
        count.replaceChildren(h("b", null, String(area.list.length)), " kitchens in this guide");

        const rec = recentOf(area);
        const imp = K.data.improved(400).filter((x) => ids.has(x.place.id));
        const fol = K.data.following();
        const recentMax = mobile ? 4 : 6, impMax = mobile ? 3 : 4, folMax = mobile ? 3 : 6;
        const defs = [
          { key: "recent", index: "This " + rec.label, n: rec.list.length, title: "Checked in the " + rec.label + " " + near,
            dek: "The newest City results, latest first.",
            action: rec.list.length > recentMax ? h("a", { class: "he-seeall", href: ctx.href("search"), "data-ui-params": JSON.stringify({ preset: "recent" }) }, "See all " + rec.list.length, h("span", { class: "sr-only" }, " recent results"), K.icon("chevron-right")) : null,
            body: () => rec.list.length ? list(rec.list.slice(0, recentMax).map((p) => G.entry(ctx, p, { photo: true, announce })), true)
              : none("No City inspections " + near + " in the past three months.") },
          { key: "pass", index: "Back to a Pass", n: imp.length, title: "Back to a Pass after a re‑inspection",
            dek: "Kitchens " + near + " that failed an inspection, then passed the City's follow-up visit.",
            body: () => imp.length ? grow(imp, impMax, mobile ? 4 : 6, (x) => G.entry(ctx, x.place, { announce,
              line: "Failed on " + K.formatDate(x.failDate) + ", then passed the re‑inspection " + x.daysToRecover + " days later." }), "kitchens back to a Pass")
              : none("No kitchen " + near + " has gone from a Fail back to a Pass in the records we hold.") },
          { key: "follow", index: "Places you follow", n: fol.length, title: "Places you follow",
            dek: "Their latest results. We send an alert when the City posts a new one.",
            action: fol.length > folMax ? h("a", { class: "he-seeall", href: ctx.href("following"), "data-ui-nav": "tab" }, "All " + fol.length, h("span", { class: "sr-only" }, " places you follow"), K.icon("chevron-right")) : null,
            body: () => fol.length ? list(fol.slice(0, folMax).map((p) => G.entry(ctx, p, { announce })), true)
              : none("Tap the bookmark on any entry to follow it. You'll get an alert when the City posts a new result.") },
          { key: "all", index: "Every kitchen nearby", n: area.list.length, title: "Every kitchen " + near,
            dek: area.here ? "Nearest to you first, with each one's latest result." : "Nearest to the middle of " + area.label + " first, with each one's latest result.",
            body: () => allList(area) },
          { key: "glance", index: "Boston at a glance", n: null, title: "Boston at a glance", dek: null, body: glance },
        ];
        heads = [];
        sections.replaceChildren(...defs.map((d) => {
          const id = ctx.uid("he-" + d.key);
          const sh = G.sechead({ id, title: d.title, dek: d.dek, action: d.action });
          heads.push({ key: d.key, el: sh.querySelector("h3") });
          return h("section", { class: "ge-sec", "data-sec": d.key }, sh, d.body());
        }));
        // the index / contents row: same sections, with counts
        const items = defs.map((d, i) => {
          const a = h("a", { href: "#" + heads[i].el.id, "data-sec": d.key },
            h("span", null, mobile ? d.index.replace(/^Places you follow$/, "Your places").replace(/^Every kitchen nearby$/, "Every kitchen") : d.index),
            !mobile && d.n != null ? h("span", { class: "he-index__n" }, String(d.n)) : null);
          a.addEventListener("click", (e) => { e.preventDefault(); jump(i); });
          return a;
        });
        links = items;
        if (mobile) {
          contents.replaceChildren(h("ol", null, items.map((a) => h("li", null, a))));
          tiles.replaceChildren(mapTile(area), placesTile());
        } else {
          index.replaceChildren(
            h("div", null, h("p", { class: "ge-eyebrow" }, "In this guide"), h("ol", null, items.map((a) => h("li", null, a)))),
            mapTile(area),
            h("p", { class: "he-index__credit" }, "Data: City of Boston, Analyze Boston. Results as of " + K.data.asOfLabel + "."));
        }
        current = null;
        requestAnimationFrame(track);
      }
      const list = (nodes, two) => h("ul", { class: "ge-list" + (two ? " ge-list--2" : ""), role: "list" }, nodes.map((n) => h("li", null, n)));
      const none = (text) => h("p", { class: "he-none" }, text);

      /** a list that grows in place: `first` entries, then "Show n more" (a short load; focus moves to the first new entry) */
      function grow(items, first, step, make, what) {
        const wrap = h("div");
        let shown = first;
        const paint = (focusFrom) => {
          const kids = [list(items.slice(0, shown).map(make), true)];
          if (items.length > shown) {
            const left = items.length - shown;
            kids.push(h("div", { class: "he-more" }, K.button({ label: "Show " + Math.min(left, step) + " more", variant: "secondary", srLabel: what + ", " + left + " left", onClick: (e) => {
              const from = shown;
              shown += step;
              K.load(ctx, wrap, { trigger: e.currentTarget, ms: 320, render: () => paint(from) });
            } })));
          }
          wrap.replaceChildren(...kids);
          if (focusFrom != null) {
            const a = wrap.querySelectorAll(".ge-entry__link")[focusFrom];
            if (a) a.focus();
            announce((Math.min(shown, items.length) - focusFrom) + " more " + what + " shown");
          }
        };
        paint(null);
        return wrap;
      }
      function allList(area) {
        return grow(area.list, mobile ? 8 : 12, mobile ? 8 : 12, (p) => G.entry(ctx, p, { compact: true, line: false, announce,
          meta: [p.neighborhood, A.cuisineOf(p), area.here ? K.data.distanceLabel(p) + " from you" : null].filter(Boolean).join(" · ") }), "kitchens");
      }
      function glance() {
        const s = LAB.copy.stats;
        return h("div", { class: "he-glance" },
          h("p", { class: "he-glance__n" }, Math.round(s.passRate * 100) + "%"),
          h("p", { class: "he-glance__t" }, "of Boston's " + s.establishments.toLocaleString("en-US") + " licensed kitchens passed their latest City inspection, as of " + K.data.asOfLabel + "."),
          h("p", { class: "he-glance__foot" }, h("a", { class: "he-seeall", href: ctx.href("insights"), "data-ui-nav": "tab" }, "More in Boston insights", K.icon("chevron-right"))));
      }

      /* ---------- area change: a short load (skeleton + desktop progress), then the new guide ---------- */
      const reload = (trigger) => K.load(ctx, sections, {
        trigger,
        skeleton: () => h("div", { class: "he-sk-sections ge-sk-static" }, G.skSection(mobile, mobile ? 3 : 4, true), G.skSection(mobile, 2, false)),
        render: () => { render(); announce("Showing the guide for kitchens near " + areaOf(areaId).label); },
      });

      /* ---------- index: jump + follow the reading position ---------- */
      const offset = () => (mobile ? (parseFloat(getComputedStyle(ctx.frame).getPropertyValue("--ui-safe-top")) || 44) + 60 : 64 + 24);
      function jump(i) { const hd = heads[i] && heads[i].el; if (hd) R.scrollTo(ctx, hd, offset(), hd); }
      let current = null;
      function track() {
        if (!heads.length || !ctx.scroller) return;
        const sc = ctx.scroller, top = sc.scrollTop, off = offset();
        let key = heads[0].key;
        if (top >= sc.scrollHeight - sc.clientHeight - 2) key = heads[heads.length - 1].key;
        else for (const hd of heads) if (R.topOf(ctx, hd.el) - off <= top + 12) key = hd.key;
        if (key === current) return;
        current = key;
        links.forEach((a) => { if (a.dataset.sec === key) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
        if (mobile) {
          const a = links.find((x) => x.dataset.sec === key), ol = contents.firstChild;
          if (a && ol && ol.scrollWidth > ol.clientWidth) ol.scrollTo({ left: Math.max(0, a.parentNode.offsetLeft - 16), behavior: ctx.reducedMotion ? "auto" : "smooth" });
        }
      }
      R.onScroll(ctx, track);

      render();
      return { destroy() { killMaps(); ctx.scroller.style.removeProperty("scroll-padding-top"); } };
    },
  });
})();
