/* Home · B Map + list. A Home feed that lives beside a map of the neighborhood.
   Desktop: left rail + top bar; on the left a feed column: "Near Fenway", the followed-place banner, a
   "Recently inspected" and a "Places you follow" carousel, then "All places near you" (row cards, nearest
   first) under sticky filter pills; on the right (≈ 60 %) a sticky drawn map with every kitchen from the feed.
   Hovering or focusing any card raises its pin; hovering a pin lights its card; clicking a pin selects it (its
   row scrolled into view + a preview card on the map). Nearby is the radius search; this is the home page.
   Phone: full-screen map under one search pill and one filter row, a "Key" button for the pin shapes, and a
   bottom sheet (Map · Both · List buttons or a drag) holding the same feed; tapping a pin shows its card above
   the sheet. The lists are always the map's text equivalent: every pin has a row.
   Data: LAB.mock roster via UI.kit.data; map + sheet: ui/map.js; filters, rows + preview: ui/places.js. */
(function () {
  "use strict";
  const K = UI.kit, P = UI.places, M = UI.map;
  const h = K.h;
  const A = LAB.app;
  if (!K || !P || !M) { console.error("[ui] home-b needs ui/map.js and ui/places.js"); return; }

  const CSS = `
.hb .uk-main{max-width:none;margin:0;padding:0}
.hb-split{display:grid;grid-template-columns:minmax(440px,40%) minmax(0,1fr);align-items:start}
.hb-list{min-width:0;padding:var(--ui-s6) var(--ui-s6) var(--ui-s10) var(--ui-gutter)}
.hb-mapcol{position:sticky;top:var(--ui-top-h);height:calc(100cqh - var(--ui-top-h));border-left:1px solid var(--ui-line)}
.hb-mapcol .um{position:absolute;inset:0}
.hb-hello{font-family:var(--ui-font-head);font-weight:700;font-size:var(--ui-fs-2xl);line-height:var(--ui-lh-2xl);letter-spacing:-.01em}
.hb-sub{margin-top:4px;color:var(--ui-muted);font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm)}
.hb-banner{margin-top:var(--ui-s4);padding:var(--ui-s3) var(--ui-s4)}
.hb-banner .uk-status{font-size:12px}
.hb-banner .uk-banner__title{font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm)}
.hb .uk-row{margin-top:var(--ui-s8)}
.hb-list .uk-track__item{width:206px}
.hb-list .uk-card__title{font-size:15px}
.hb-all{margin-top:var(--ui-s8)}
.hb-filters{position:sticky;z-index:6;top:var(--ui-top-h);margin:0 calc(-1 * var(--ui-s2));padding:var(--ui-s2) var(--ui-s2) var(--ui-s1);background:var(--ui-bg)}
.hb-filters .uk-hscroll{scroll-padding-inline:8px}
.hb-count{display:flex;align-items:center;justify-content:space-between;gap:var(--ui-s3);margin-top:2px;color:var(--ui-muted);font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm)}
.hb-count b{color:var(--ui-text);font-variant-numeric:tabular-nums}
.hb-items{margin-top:var(--ui-s2)}
.hb-more{display:flex;justify-content:center;margin-top:var(--ui-s5)}
.hb-hot .uk-card__media{box-shadow:0 0 0 2px var(--ui-text)}
.hb-prev{position:absolute;left:50%;bottom:var(--ui-s6);width:min(540px,calc(100% - 48px));transform:translateX(-50%)}
.hb-prev.is-in{animation:hb-rise var(--ui-dur-sheet) var(--ui-ease)}
@keyframes hb-rise{from{opacity:0;transform:translate(-50%,12px)}}
/* phone */
.hb.is-mobile .uk-main{position:relative;height:100cqh;overflow:hidden;padding:0}
.hb.is-mobile .hb-map{position:absolute;left:0;right:0;top:0;bottom:calc(var(--ui-tabs-h) + var(--ui-safe-bottom))}
.hb-top{position:absolute;z-index:14;left:0;right:0;top:calc(var(--ui-status-h) + 4px);padding:0 var(--ui-gutter);pointer-events:none}
.hb-top > *{pointer-events:auto}
.hb-searchrow{display:flex;align-items:center;gap:var(--ui-s2)}
.hb-searchrow .uk-search{flex:1 1 auto;min-width:0;border-color:transparent;box-shadow:var(--ui-shadow-1)}
.hb-searchrow .uk-ib{background:var(--ui-surface);box-shadow:var(--ui-shadow-1)}
.hb-top .up-bar{margin-top:var(--ui-s1)}
.hb-top .uk-hscroll{margin-inline:calc(-1 * var(--ui-gutter));padding-inline:var(--ui-gutter);padding-bottom:10px}
.hb-sheet-title{font-size:var(--ui-fs-lg);line-height:var(--ui-lh-lg)}
.hb-sheet-sub{color:var(--ui-muted);font-size:13px;line-height:18px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hb.is-mobile .uk-row{margin-top:var(--ui-s4)}
.hb.is-mobile .uk-track__item{width:200px}
.hb.is-mobile .hb-all{margin-top:var(--ui-s5)}
.hb.is-mobile .hb-all .uk-sechead__title{font-size:var(--ui-fs-lg);line-height:var(--ui-lh-lg)}
.hb.is-mobile .up-row{margin:0 calc(-1 * var(--ui-s2));padding:0 var(--ui-s2)}
.hb.is-mobile .up-row + .up-row::before{left:var(--ui-s2);right:var(--ui-s2)}
.hb.is-mobile .uk-card--row{grid-template-columns:64px minmax(0,1fr) auto;gap:var(--ui-s3)}
.hb.is-mobile .uk-credit{margin-top:var(--ui-s6);margin-bottom:var(--ui-s4)}
.hb-mprev{position:absolute;z-index:13;left:var(--ui-gutter);right:var(--ui-gutter)}
.hb-mprev[hidden]{display:none}
.hb-mprev.is-in{animation:hb-up var(--ui-dur-sheet) var(--ui-ease)}
@keyframes hb-up{from{opacity:0;transform:translateY(12px)}}
@container (max-width: 359px){.hb-sheet-title{font-size:var(--ui-fs-md);line-height:22px}.hb.is-mobile .ums__seg-btn{min-width:44px;padding:0 9px}}
`;

  UI.register({
    id: "home-b",
    screen: "home",
    option: "b",
    name: "Map + list",
    note: "Home feed beside a map: recently inspected and followed places as carousels, then all places near you, with every one of them pinned on a drawn map (desktop) or under a bottom sheet with Map · Both · List sizes (phone). Card hover raises its pin; pin hover lights its card; tapping a pin shows a preview. Nearby stays the radius search.",
    mount(root, ctx) {
      K.css("home-b", CSS);
      ctx.setUrl("/");
      const mobile = ctx.isMobile;
      if (mobile) ctx.statusBar("overlay");
      const f = P.filters();
      let area = null; // null = near you; else a neighborhood
      let shown = 20;
      let hotId = null, selId = null;
      const app = K.app(root, ctx, {
        active: "home",
        locationOpts: { onChange: (v) => { area = v === K.data.here.area ? null : v; shown = 20; render(true, true); } },
      });
      app.el.classList.add("hb");
      const main = app.main;
      main.append(h("h2", { class: "sr-only" }, "Home"));

      const NEAR = 1.6;
      const inArea = (p) => (area ? p.neighborhood === area : K.data.miles(p) <= NEAR);
      const pool = () => P.sort(K.data.places().filter((p) => inArea(p) && P.matches(p, f)), "near");
      const where = () => (area ? "in " + area : "near " + K.data.here.area);

      // ---------------------------------------------------------------- the map
      const map = M(ctx, {
        places: [],
        label: "Map of kitchens " + where(),
        here: K.data.here,
        fitMax: 720,
        onHover: (p) => { hotId = p ? p.id : null; paintItems(); },
        onSelect: (p) => { selId = p ? p.id : null; paintItems(); showPreview(p, true); if (p) revealItem(p.id); },
        onLocate: () => { area = null; render(true, true); },
      });

      // ---------------------------------------------------------------- the feed (column on desktop, sheet on the phone)
      const allId = ctx.uid("all");
      const hello = h(mobile ? "h3" : "p", { class: mobile ? "hb-sheet-title" : "hb-hello" });
      const sub = h("p", { class: mobile ? "hb-sheet-sub" : "hb-sub" });
      const count = h("p", { class: "hb-count" });
      const items = h("ul", { class: "up-rows hb-items", "aria-labelledby": allId });
      const more = h("div", { class: "hb-more" });
      const rows = h("div", { class: "hb-rows" });
      const bar = P.bar(ctx, f, { label: "Filter kitchens", floating: mobile, arrows: !mobile, onChange: () => { shown = 20; render(true, true); } });
      const nodes = new Map();   // place id → its first row / card in the feed
      const cardsOf = new Map(); // place id → every card for it (carousels + list)

      function hook(el, p) {
        (cardsOf.get(p.id) || cardsOf.set(p.id, []).get(p.id)).push(el);
        if (!nodes.has(p.id)) nodes.set(p.id, el);
        if (el.classList.contains("up-row")) return el; // P.row wires its own hover
        el.addEventListener("pointerenter", () => { map.highlight(p.id); el.classList.add("hb-hot"); });
        el.addEventListener("pointerleave", () => { map.highlight(null); el.classList.remove("hb-hot"); });
        el.addEventListener("focusin", () => { map.highlight(p.id); el.classList.add("hb-hot"); });
        el.addEventListener("focusout", (e) => { if (!el.contains(e.relatedTarget)) { map.highlight(null); el.classList.remove("hb-hot"); } });
        return el;
      }
      function paintItems() {
        for (const [id, els] of cardsOf) for (const el of els) {
          const row = el.classList.contains("up-row");
          el.classList.toggle(row ? "is-hot" : "hb-hot", id === hotId);
          if (row) el.classList.toggle("is-selected", id === selId);
        }
      }
      function revealItem(id) {
        const li = (cardsOf.get(id) || []).find((el) => el.classList.contains("up-row")) || nodes.get(id);
        if (!li) return;
        if (mobile) { if (sheet.state === "full") P.scrollIntoFrame(li, sheet.body); return; }
        P.scrollIntoFrame(li, ctx.scroller, { padTop: 64 + (filtersWrap ? filtersWrap.offsetHeight : 0), smooth: true });
      }
      const tile = (p) => hook(K.storeCard(ctx, p, { heading: 4 }), p);

      function render(announce, refit) {
        const list = pool();
        const vis = list.slice(0, shown);
        const recent = list.slice().sort((a, b) => b.inspected.localeCompare(a.inspected)).slice(0, 8);
        const followed = K.data.following().filter((p) => P.matches(p, f));
        hello.textContent = area ? "In " + area : "Near " + K.data.here.area;
        sub.textContent = mobile ? P.plural(list.length, "kitchen") + " · latest City results"
          : P.plural(list.length, "kitchen") + " within " + (area ? area : "1.6 mi") + ", each with its latest City inspection. Results as of " + K.data.asOfLabel + ".";
        count.replaceChildren(h("span", null, "Showing ", h("b", null, String(vis.length)), " of ", h("b", null, String(list.length))), h("span", null, "Nearest first"));
        nodes.clear();
        cardsOf.clear();
        const carousels = [
          K.carousel(ctx, { title: "Recently inspected", sub: "Newest City results " + where(), seeAll: { href: ctx.href("search") }, items: recent.map(tile),
            empty: K.empty({ icon: "search", title: "No recent results match", compact: true }) }),
          K.carousel(ctx, { title: "Places you follow", sub: followed.length ? "Any distance · we tell you when a result changes" : null, seeAll: followed.length ? { href: ctx.href("following") } : null, items: followed.map(tile),
            empty: K.empty({ icon: "follow", title: "Follow places you love", body: "Tap the bookmark on any place to keep it here.", compact: true }) }),
        ];
        items.replaceChildren(...vis.map((p) => hook(P.row(ctx, p, { map }), p)));
        if (!list.length) items.replaceChildren(h("li", null, K.empty({ icon: "search", title: "No kitchens match these filters", body: "Try fewer filters, or another neighborhood.", action: { label: "Clear filters", onClick: () => { P.clear(f); bar.paint(); render(true, true); } }, compact: true })));
        more.replaceChildren(list.length > shown ? K.button({ label: "Show " + Math.min(12, list.length - shown) + " more", variant: "secondary", onClick: () => {
          const first = shown;
          shown += 12;
          render(false, true);
          const link = items.querySelectorAll(".uk-card__link")[first];
          if (link) link.focus();
        } }) : null);
        rows.replaceChildren(...carousels);
        // pins: every kitchen in the feed that is in this area (followed places elsewhere have no pin here)
        const pins = new Map();
        for (const p of vis.concat(recent, followed)) if (inArea(p)) pins.set(p.id, p);
        const pinList = P.sort(Array.from(pins.values()), "near");
        if (selId && !pins.has(selId)) { selId = null; showPreview(null); }
        map.setPlaces(pinList, { fit: false });
        if (refit) map.fit(vis.slice(0, mobile ? 10 : 20), { animate: !!announce });
        paintItems();
        if (announce) app.announce(P.plural(list.length, "kitchen") + " " + where());
      }

      // ---------------------------------------------------------------- selected-place preview on the map
      let prev = null;
      function showPreview(p, animate) {
        if (prev) { prev.remove(); prev = null; }
        if (!p) { if (mobile) mprevWrap.hidden = true; map.setInsets({ bottom: mobile ? mapBottom : 0 }); return; }
        const card = P.preview(ctx, p, { onClose: () => { map.select(null); selId = null; paintItems(); showPreview(null); } });
        if (mobile) {
          mprevWrap.replaceChildren(card);
          mprevWrap.hidden = false;
          mprevWrap.classList.toggle("is-in", !!animate && !ctx.reducedMotion);
          if (sheet.state !== "peek") sheet.set("peek");
          placeMobilePreview();
          prev = card;
          map.setInsets({ bottom: mapBottom + card.offsetHeight + 16 });
          map.select(p.id);
        } else {
          prev = h("div", { class: "hb-prev" + (animate && !ctx.reducedMotion ? " is-in" : "") }, card);
          map.overlay.append(prev);
          map.setInsets({ bottom: prev.offsetHeight + 32 });
          map.select(p.id);
        }
      }

      // ---------------------------------------------------------------- layout
      let sheet = null, mprevWrap = null, mapBottom = 0, filtersWrap = null, lastState = null;
      function placeMobilePreview() {
        const t = sheet.tops();
        const bottomGap = sheet.el.offsetHeight - t.peek;
        mprevWrap.style.bottom = "calc(var(--ui-tabs-h) + var(--ui-safe-bottom) + " + (bottomGap + 10) + "px)";
      }
      const allHead = K.sectionHead({ title: "All places " + (area ? "in " + area : "near you"), id: allId, sub: mobile ? null : "Nearest first, with the date of each result" });
      if (!mobile) {
        const listCol = h("div", { class: "hb-list" }, hello, sub);
        const alert = K.data.alerts().find((a) => !a.isRead && a.kind === "result");
        if (alert) {
          const unread = K.data.unread();
          listCol.append(h("div", { class: "uk-banner hb-banner" },
            h("span", { class: "uk-banner__icon", "aria-hidden": "true" }, K.icon("bell")),
            h("div", { class: "uk-banner__text" },
              h("p", { class: "uk-banner__title" }, "New result for a place you follow"),
              h("p", { class: "uk-banner__line" }, h("span", null, alert.businessName), K.status(alert.result, alert.inspectionDate, { size: "sm" }))),
            K.button({ label: unread > 1 ? "See " + unread + " alerts" : "See alert", variant: "secondary", size: "sm", href: ctx.href("following") })));
        }
        filtersWrap = h("div", { class: "hb-filters" }, bar, count);
        listCol.append(rows, h("section", { class: "hb-all" }, allHead, filtersWrap, items, more), K.credit());
        main.append(h("div", { class: "hb-split" }, listCol, h("div", { class: "hb-mapcol" }, map.el)));
      } else {
        map.el.classList.add("hb-map");
        const top = h("div", { class: "hb-top" },
          h("div", { class: "hb-searchrow" }, K.searchField(ctx),
            K.iconButton({ icon: "bell", label: "Alerts", href: ctx.href("following"), badge: ctx, variant: "surface" })),
          bar);
        mprevWrap = h("div", { class: "hb-mprev", hidden: true });
        sheet = M.sheet(ctx, {
          title: h("div", null, hello, sub),
          body: h("div", null, rows, h("section", { class: "hb-all" }, allHead, items, more), K.credit()),
          state: "half",
          fullTop: () => top.offsetTop + top.offsetHeight + 4,
          onChange: (state, visible) => {
            const was = lastState;
            lastState = state;
            mapBottom = state === "full" ? 0 : visible;
            if (prev && state !== "peek") { selId = null; map.select(null); paintItems(); showPreview(null); return; }
            map.setInsets({ top: top.offsetTop + top.offsetHeight, bottom: prev ? mapBottom + prev.offsetHeight + 16 : mapBottom });
            if (prev) placeMobilePreview();
            // the visible map changed size: fit the nearest pins to it again (not while a pin is selected)
            else if (was && was !== state && state !== "full") map.fit(pool().slice(0, 10), { animate: true, max: 720 });
          },
        });
        main.append(map.el, top, sheet.el, mprevWrap);
        map.setInsets({ top: 150, bottom: 380 });
      }

      // keyboard focus never hides under the sticky filters (WCAG 2.4.11): pad the frame's scroller while mounted
      let ro = null;
      if (!mobile) {
        const pad = () => { ctx.scroller.style.scrollPaddingTop = 64 + filtersWrap.offsetHeight + 12 + "px"; };
        ro = new ResizeObserver(pad);
        ro.observe(filtersWrap);
      }
      render(false, true);
      return { destroy() { map.destroy(); if (ro) ro.disconnect(); ctx.scroller.style.removeProperty("scroll-padding-top"); } };
    },
  });
})();
