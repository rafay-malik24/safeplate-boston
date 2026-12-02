/* SafePlate app UI: shared pieces for the map and list screens (Home B, Home C, Nearby). UI.places:
   - filters() / matches(p, f) / active(f): one filter model (result, risk under 40, last 90 days, cuisine, text)
   - bar(ctx, f, { onChange, sort, sortAt, label }): filter pills (+ Cuisine and Sort menus, Clear), a scroll row
   - menu(ctx, host, {...}): a pill that opens a small option list (positioned inside `host`, never on <body>)
   - preview(ctx, place, { onClose }): the selected-place card that floats over a map
   - scrollIntoFrame(el, scroller): scroll a frame's own scroller (never the options page around it)
   - nearestArea(latlng): the neighborhood name for "Search this area"
   Builds on UI.kit (kit.js, kit.css). Styles are injected once with K.css("places"). */
(function () {
  "use strict";
  const LAB = window.LAB, UI = window.UI;
  if (!LAB || !UI || !UI.kit) { console.error("[ui] places.js needs kit.js first"); return; }
  const K = UI.kit, h = K.h, A = LAB.app;

  const CSS = `
.up-bar{position:relative;min-width:0}
.up-bar .uk-chiprow{padding-top:4px;padding-bottom:6px}
.up-menu.is-set{background:var(--ui-inverse);border-color:var(--ui-inverse);color:var(--ui-on-inverse)}
.up-pop{top:auto;left:0;max-height:min(440px,62cqh);overflow-y:auto;overscroll-behavior:contain}
.up-clear{flex:none;align-self:center;min-height:40px;padding:0 10px;text-decoration:underline;text-underline-offset:3px}
.up-clear[hidden]{display:none}
.up-arrows{position:absolute;z-index:3;top:4px;right:0;display:flex;gap:6px}
.up-arrows[hidden]{display:none}
.up-bar.is-overflow .uk-hscroll{margin-right:92px}
.up-arrow{position:relative;display:grid;place-items:center;width:40px;height:40px;padding:0;border-radius:50%;border:1px solid var(--ui-line-strong);background:var(--ui-surface);color:var(--ui-text);box-shadow:var(--ui-shadow-1);cursor:pointer}
.up-arrow:hover:not(:disabled){border-color:var(--ui-text)}
.up-arrow:disabled{opacity:.4;cursor:default;box-shadow:none}
.up-arrow .lab-icon{width:18px;height:18px}
.up-bar.is-more-r .uk-hscroll{-webkit-mask-image:linear-gradient(to right,#000 calc(100% - 72px),transparent calc(100% - 24px));mask-image:linear-gradient(to right,#000 calc(100% - 72px),transparent calc(100% - 24px))}
.up-bar.is-more-l .uk-hscroll{-webkit-mask-image:linear-gradient(to left,#000 calc(100% - 72px),transparent calc(100% - 24px));mask-image:linear-gradient(to left,#000 calc(100% - 72px),transparent calc(100% - 24px))}
.up-bar.is-more-l.is-more-r .uk-hscroll{-webkit-mask-image:linear-gradient(to right,transparent 24px,#000 72px,#000 calc(100% - 72px),transparent calc(100% - 24px));mask-image:linear-gradient(to right,transparent 24px,#000 72px,#000 calc(100% - 72px),transparent calc(100% - 24px))}
.up-floating .uk-pill{box-shadow:var(--ui-shadow-1);border-color:transparent}
.up-floating .uk-pill[aria-pressed="true"],.up-floating .up-menu.is-set{border-color:var(--ui-inverse)}
.up-floating .up-clear{background:var(--ui-surface);border-radius:999px;box-shadow:var(--ui-shadow-1);text-decoration:none}
.up-prev{position:relative;display:grid;grid-template-columns:112px minmax(0,1fr) auto;gap:var(--ui-s3);align-items:center;padding:var(--ui-s3);border-radius:var(--ui-r-lg);background:var(--ui-surface);box-shadow:var(--ui-shadow-2);color:var(--ui-text)}
.up-prev__media{aspect-ratio:1;border-radius:var(--ui-r-md);overflow:hidden;background:var(--ui-surface-2)}
.up-prev__media img{width:100%;height:100%;object-fit:cover}
.up-prev__body{display:grid;gap:2px;min-width:0}
.up-prev__title{font-size:var(--ui-fs-lg);line-height:var(--ui-lh-lg);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.up-prev__title a{text-decoration:none}
.up-prev__title a::after{content:"";position:absolute;inset:0;z-index:1;border-radius:var(--ui-r-lg)}
.up-prev__title a:focus-visible{outline:none}
.up-prev__title a:focus-visible::after{outline:3px solid var(--ui-focus);outline-offset:2px}
.up-prev:hover .up-prev__title a{text-decoration:underline;text-underline-offset:3px;text-decoration-thickness:1px}
.up-prev__meta{color:var(--ui-muted);font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.up-prev__facts{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}
.up-prev__facts .uk-status{font-size:12px}
.up-prev__facts .uk-status time{font-family:var(--ui-font);font-variant-numeric:tabular-nums;letter-spacing:0;padding-left:.5em}
.up-prev__more{display:inline-flex;align-items:center;gap:4px;margin-top:6px;font-size:var(--ui-fs-sm);font-weight:700}
.up-prev__more .lab-icon{width:16px;height:16px}
.up-prev__end{position:relative;z-index:2;display:grid;gap:var(--ui-s2);align-self:start}
.up-prev__end .uk-follow{position:static;box-shadow:none;border:1px solid var(--ui-line-strong);width:44px;height:44px}
.up-prev__end .uk-follow::after{display:none}
.up-rows{list-style:none;margin:0;padding:0;display:grid}
.up-row{position:relative;margin:0 calc(-1 * var(--ui-s3));padding:2px var(--ui-s3);border-radius:var(--ui-r-lg);transition:background-color var(--ui-dur-ui),box-shadow var(--ui-dur-ui)}
.up-row + .up-row::before{content:"";position:absolute;top:0;left:var(--ui-s3);right:var(--ui-s3);height:1px;background:var(--ui-line)}
.up-row.is-hot::before,.up-row.is-selected::before,.up-row.is-hot + .up-row::before,.up-row.is-selected + .up-row::before{display:none}
.up-row.is-hot{background:color-mix(in srgb,var(--ui-surface-2) 55%,var(--ui-surface))}
.up-row.is-selected{background:color-mix(in srgb,var(--ui-surface-2) 55%,var(--ui-surface));box-shadow:inset 0 0 0 2px var(--ui-text)}
.up-row .uk-card:hover .uk-card__media{transform:none;box-shadow:none}
.up-row .uk-card .uk-status{font-size:12px}
.up-row .uk-card__facts{gap:4px 6px}
.uk-app.is-mobile .up-prev{grid-template-columns:76px minmax(0,1fr) auto;gap:var(--ui-s3);padding:10px}
.uk-app.is-mobile .up-prev__title{font-size:var(--ui-fs-md);line-height:22px}
.uk-app.is-mobile .up-prev__end{grid-auto-flow:row;gap:4px}
`;

  const ASOF = K.data.asOf;
  const DAY = 86400000;
  const isoMinus = (iso, days) => A.iso(new Date(A.parse(iso).getTime() - days * DAY));
  const RECENT_FROM = isoMinus(ASOF, 90);
  const WEEK_FROM = isoMinus(ASOF, 6);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const RESULTS = [{ id: "pass", label: "Pass" }, { id: "conditional", label: "Conditional" }, { id: "fail", label: "Fail" }];
  const SORTS = [
    { id: "near", label: "Nearest", short: "Nearest" },
    { id: "recent", label: "Most recently inspected", short: "Most recent" },
    { id: "risk", label: "Lowest risk estimate", short: "Lowest risk" },
    { id: "name", label: "Name, A to Z", short: "Name" },
  ];
  const sorters = {
    near: (a, b) => K.data.miles(a) - K.data.miles(b),
    recent: (a, b) => b.inspected.localeCompare(a.inspected) || K.data.miles(a) - K.data.miles(b),
    risk: (a, b) => a.risk - b.risk || K.data.miles(a) - K.data.miles(b),
    name: (a, b) => a.name.localeCompare(b.name),
  };
  const searchText = new Map();
  function haystack(p) {
    if (!searchText.has(p.id)) searchText.set(p.id, (p.name + " " + p.neighborhood + " " + A.cuisineOf(p) + " " + A.address(p).street).toLowerCase());
    return searchText.get(p.id);
  }

  const P = (UI.places = {
    RESULTS, SORTS, RECENT_FROM, WEEK_FROM,
    plural: (n, one, many) => n + " " + (n === 1 ? one : many || one + "s"),
    sort: (list, by) => list.slice().sort(sorters[by] || sorters.near),
    filters: (init) => Object.assign({ results: [], lowRisk: false, recent: false, group: null, q: "" }, init || {}),
    matches(p, f) {
      const q = (f.q || "").trim().toLowerCase();
      return (!f.results.length || f.results.indexOf(p.result) !== -1) && (!f.lowRisk || p.risk < 40) &&
        (!f.recent || p.inspected >= RECENT_FROM) && (!f.group || A.cuisineGroup(p) === f.group) && (!q || haystack(p).indexOf(q) !== -1);
    },
    /** number of active filters (text search not counted) */
    active: (f) => f.results.length + (f.lowRisk ? 1 : 0) + (f.recent ? 1 : 0) + (f.group ? 1 : 0),
    clear(f) { f.results = []; f.lowRisk = false; f.recent = false; f.group = null; },
    groupLabel: (id) => { const g = K.data.cuisineGroups.find((x) => x.id === id); return g ? g.label : ""; },
  });

  /** scroll a frame's own scroller (or any inner scroller) so `el` is in view; never scrolls the page */
  P.scrollIntoFrame = function (el, scroller, opts) {
    if (!el || !scroller) return;
    opts = opts || {};
    const sr = scroller.getBoundingClientRect(), er = el.getBoundingClientRect();
    const k = scroller.offsetHeight ? sr.height / scroller.offsetHeight : 1;
    const top = (er.top - sr.top) / k, bottom = (er.bottom - sr.top) / k;
    const padTop = opts.padTop || 0, padBottom = opts.padBottom || 0;
    const viewH = scroller.clientHeight;
    let d = 0;
    if (top < padTop) d = top - padTop - 8;
    else if (bottom > viewH - padBottom) d = bottom - (viewH - padBottom) + 8;
    if (opts.align === "start") d = top - padTop - 8;
    if (d) scroller.scrollTo({ top: scroller.scrollTop + d, behavior: opts.smooth && !UI.reducedMotion ? "smooth" : "auto" });
  };

  /** the neighborhood of the roster place nearest a point ("Search this area" names the area it searched) */
  P.nearestArea = function (ll) {
    let best = null, bd = Infinity;
    for (const p of K.data.places()) { const d = (p.lat - ll.lat) ** 2 + ((p.lng - ll.lng) * 0.74) ** 2; if (d < bd) { bd = d; best = p; } }
    return best ? best.neighborhood : "this area";
  };
  const toRad = (d) => (d * Math.PI) / 180;
  /** miles between two points */
  P.miles = function (a, b) {
    const R = 3958.8, dLat = toRad(b.lat - a.lat), dLng = toRad(b.lng - a.lng);
    const s = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(s));
  };

  /**
   * P.menu(ctx, host, { title, text(value), items: [{ id, label, sub, icon }], value, isSet(value), icon, onChange(value) })
   * A pill (aria-expanded) that opens a list of options inside `host` (position: relative). Esc, outside tap
   * and focus leaving close it. Returns { pill, pop, set(value) }.
   */
  P.menu = function (ctx, host, o) {
    let value = o.value;
    const id = ctx.uid("menu");
    const text = h("span", null, o.text(value));
    const pill = h("button", { type: "button", class: "uk-pill up-menu", "aria-expanded": "false", "aria-controls": id },
      o.icon ? K.icon(o.icon) : null, text, K.icon("chevron-down", { class: "uk-pill__chev" }));
    const list = h("ul", { class: "uk-pop__list" });
    const pop = h("div", { class: "uk-pop up-pop", id, hidden: true }, h("p", { class: "uk-pop__title" }, o.title), list);
    function paint() {
      text.textContent = o.text(value);
      pill.classList.toggle("is-set", !!(o.isSet && o.isSet(value)));
      list.replaceChildren(...o.items.map((it) => h("li", null, h("button", { type: "button", class: "uk-pop__opt", "aria-pressed": String(it.id === value), onclick: () => choose(it.id) },
        it.icon ? K.icon(it.icon) : null,
        h("span", null, h("span", { class: "uk-pop__main" }, it.label), it.sub ? h("span", { class: "uk-pop__sub" }, it.sub) : null),
        it.id === value ? K.icon("check", { class: "uk-pop__check" }) : null))));
    }
    function place() {
      const row = pill.offsetParent;
      let left = pill.offsetLeft, top = pill.offsetTop + pill.offsetHeight + 6;
      if (row && row !== host) { left += row.offsetLeft - row.scrollLeft; top += row.offsetTop; }
      left = clamp(left, 0, Math.max(0, host.clientWidth - pop.offsetWidth));
      pop.style.left = left + "px";
      pop.style.top = top + "px";
    }
    function open() {
      paint();
      pop.hidden = false;
      place();
      pill.setAttribute("aria-expanded", "true");
      const cur = pop.querySelector('[aria-pressed="true"]') || pop.querySelector("button");
      if (cur) cur.focus({ preventScroll: true });
    }
    function close(focus) {
      if (pop.hidden) return;
      pop.hidden = true;
      pill.setAttribute("aria-expanded", "false");
      if (focus) pill.focus({ preventScroll: true });
    }
    function choose(v) { value = v; paint(); close(true); if (o.onChange) o.onChange(v); }
    pill.addEventListener("click", () => (pop.hidden ? open() : close(false)));
    pop.addEventListener("keydown", (e) => {
      const btns = Array.from(pop.querySelectorAll("button")), i = btns.indexOf(document.activeElement);
      if (e.key === "Escape") { e.stopPropagation(); close(true); }
      else if (e.key === "ArrowDown" && i > -1) { e.preventDefault(); btns[Math.min(btns.length - 1, i + 1)].focus(); }
      else if (e.key === "ArrowUp" && i > -1) { e.preventDefault(); btns[Math.max(0, i - 1)].focus(); }
    });
    pill.addEventListener("keydown", (e) => { if (e.key === "Escape") close(true); });
    ctx.frame.addEventListener("pointerdown", (e) => { if (!pop.contains(e.target) && !pill.contains(e.target)) close(false); }, { signal: ctx.signal });
    pop.addEventListener("focusout", (e) => { if (e.relatedTarget && !pop.contains(e.relatedTarget) && e.relatedTarget !== pill) close(false); });
    host.append(pop);
    paint();
    return { pill, pop, set(v) { value = v; paint(); }, close };
  };

  /**
   * P.bar(ctx, f, { onChange(what), sort: { value, onChange }, sortAt: "start" | "end", label, floating, results: true })
   * Filter pills over one model: Pass / Conditional / Fail (shape icon + word), Risk under 40, Last 90 days,
   * Cuisine (menu), optional Sort (menu), Clear. Selected = ink fill (never the accent).
   */
  P.bar = function (ctx, f, o) {
    o = o || {};
    K.css("places", CSS);
    const host = h("div", { class: "up-bar" + (o.floating ? " up-floating" : "") + (o.class ? " " + o.class : "") });
    const fire = (what) => { paint(); if (o.onChange) o.onChange(what); };
    const resultPills = RESULTS.map((r) => {
      const b = K.pill({ label: r.label, icon: r.id, pressed: false, onClick: () => {
        const i = f.results.indexOf(r.id);
        if (i === -1) f.results.push(r.id); else f.results.splice(i, 1);
        fire("results");
      } });
      b.dataset.result = r.id;
      return b;
    });
    const riskPill = K.pill({ label: "Risk under 40", icon: "shield", pressed: false, onClick: () => { f.lowRisk = !f.lowRisk; fire("risk"); } });
    const recentPill = K.pill({ label: "Last 90 days", icon: "calendar", pressed: false, onClick: () => { f.recent = !f.recent; fire("recent"); } });
    const cuisine = P.menu(ctx, host, {
      title: "Cuisine", value: f.group || "",
      text: (v) => (v ? P.groupLabel(v) : "Cuisine"), isSet: (v) => !!v,
      items: [{ id: "", label: "All cuisines" }].concat(K.data.cuisineGroups.map((g) => ({ id: g.id, label: g.label }))),
      onChange: (v) => { f.group = v || null; fire("cuisine"); },
    });
    let sort = null;
    if (o.sort) {
      sort = P.menu(ctx, host, {
        title: "Sort by", value: o.sort.value, icon: "sliders",
        text: (v) => "Sort: " + (SORTS.find((x) => x.id === v) || SORTS[0]).short, isSet: () => false,
        items: SORTS.map((x) => ({ id: x.id, label: x.label })),
        onChange: (v) => { o.sort.value = v; if (o.sort.onChange) o.sort.onChange(v); },
      });
    }
    const clear = h("button", { type: "button", class: "uk-link up-clear", hidden: true, onclick: () => { P.clear(f); cuisine.set(""); fire("clear"); } }, "Clear filters");
    const kids = [];
    if (sort && o.sortAt !== "end") kids.push(sort.pill, h("span", { class: "uk-chiprow__sep", "aria-hidden": "true" }));
    if (o.results !== false) kids.push(...resultPills);
    kids.push(riskPill, recentPill, cuisine.pill, clear);
    if (sort && o.sortAt === "end") kids.push(h("span", { class: "uk-chiprow__sep", "aria-hidden": "true" }), sort.pill);
    const row = K.chipRow(ctx, { label: o.label || "Filters", children: kids });
    host.prepend(row);
    // pointer users get scroll arrows on a one-line row (keyboard users Tab through the pills, which scrolls it)
    if (o.arrows) {
      const mk = (dir) => h("button", { type: "button", class: "up-arrow up-arrow--" + dir, tabindex: "-1", "aria-hidden": "true",
        onclick: () => row.scrollBy({ left: (dir === "next" ? 1 : -1) * Math.max(160, row.clientWidth - 120), behavior: UI.reducedMotion ? "auto" : "smooth" }) },
        K.icon(dir === "next" ? "chevron-right" : "chevron-left"));
      const prev = mk("prev"), next = mk("next");
      const arrows = h("div", { class: "up-arrows", hidden: true }, prev, next);
      host.append(arrows);
      // the arrows get their own gutter at the right (never on top of a pill); the row fades where it continues
      const sync = () => {
        const over = row.scrollWidth > row.clientWidth + (host.classList.contains("is-overflow") ? 2 : 94);
        host.classList.toggle("is-overflow", over);
        arrows.hidden = !over;
        const max = row.scrollWidth - row.clientWidth - 2;
        prev.disabled = row.scrollLeft <= 2; next.disabled = row.scrollLeft >= max;
        host.classList.toggle("is-more-l", over && !prev.disabled); host.classList.toggle("is-more-r", over && !next.disabled);
      };
      row.addEventListener("scroll", sync, { passive: true, signal: ctx.signal });
      const ro = new ResizeObserver(sync);
      ro.observe(row);
      ctx.signal.addEventListener("abort", () => ro.disconnect());
    }
    function paint() {
      resultPills.forEach((b) => b.setAttribute("aria-pressed", String(f.results.indexOf(b.dataset.result) !== -1)));
      riskPill.setAttribute("aria-pressed", String(!!f.lowRisk));
      recentPill.setAttribute("aria-pressed", String(!!f.recent));
      cuisine.set(f.group || "");
      clear.hidden = !P.active(f);
    }
    paint();
    host.row = row;
    host.paint = paint;
    host.sort = sort;
    return host;
  };

  /**
   * P.row(ctx, place, { map, heading, meta }) — a row card for a map list (<li class="up-row">): distance first in the meta,
   * sticker + risk on one line; hover / focus raises the place's pin on `map`.
   */
  P.row = function (ctx, p, o) {
    o = o || {};
    K.css("places", CSS);
    const card = K.storeCard(ctx, p, { layout: "row", heading: o.heading || 4, meta: o.meta || [K.data.distanceLabel(p), p.neighborhood, A.cuisineOf(p)] });
    const li = h("li", { class: "up-row", "data-id": p.id }, card);
    const on = () => { if (o.map) o.map.highlight(p.id); li.classList.add("is-hot"); };
    const off = () => { if (o.map) o.map.highlight(null); li.classList.remove("is-hot"); };
    li.addEventListener("pointerenter", on);
    li.addEventListener("pointerleave", off);
    li.addEventListener("focusin", on);
    li.addEventListener("focusout", (e) => { if (!li.contains(e.relatedTarget)) off(); });
    return li;
  };

  /**
   * P.preview(ctx, place, { onClose, heading: 4 }) — the card that floats over a map when a pin is selected:
   * photo, name (links to the Restaurant screen), meta, dated sticker + risk, Follow, Close.
   */
  P.preview = function (ctx, p, o) {
    o = o || {};
    K.css("places", CSS);
    const Hn = "h" + (o.heading || 4);
    const link = h("a", { href: ctx.href("restaurant") }, p.name);
    link.addEventListener("click", () => A.open(p));
    return h("article", { class: "up-prev", "data-license": p.id, "data-ui-origin": "" },
      h("div", { class: "up-prev__media" }, K.photo(p, { sizes: "112px" })),
      h("div", { class: "up-prev__body" },
        h(Hn, { class: "up-prev__title" }, link),
        h("p", { class: "up-prev__meta" }, [K.data.distanceLabel(p), p.neighborhood, A.cuisineOf(p)].join(" · ")),
        h("div", { class: "up-prev__facts" }, K.status(p.result, p.inspected, { size: "sm" }), K.risk(p.risk)),
        ctx.isMobile ? null : h("span", { class: "up-prev__more", "aria-hidden": "true" }, "Inspection history", K.icon("chevron-right"))),
      h("div", { class: "up-prev__end" },
        K.followButton(ctx, p),
        K.iconButton({ icon: "close", label: "Close " + p.name, onClick: o.onClose, variant: "plain" })));
  };
})();
