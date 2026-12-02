/* Home · B Map + list. The Home screen built around a map of nearby kitchens.
   Desktop: left rail + top bar; a scrolling list of nearby kitchens on the left (row cards: photo, name,
   neighborhood · cuisine · distance, dated result sticker, risk estimate) under sticky filter pills, and a
   sticky drawn map on the right (≈ 60 %). Hovering or focusing a card raises its pin; hovering a pin lights
   its card; clicking a pin selects it (card scrolled into view + a preview card on the map).
   Phone: full-screen map under a floating search pill and filter pills, with a bottom sheet (peek / half /
   full via Map · Both · List buttons or a drag) holding the same list; tapping a pin shows its card above
   the sheet. The list is always the map's text equivalent: every pin has a row.
   Data: LAB.mock roster via UI.kit.data; map + sheet: ui/map.js; filters + preview: ui/places.js. */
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
.hb-title{font-size:var(--ui-fs-2xl);line-height:var(--ui-lh-2xl)}
.hb-sub{margin-top:4px;color:var(--ui-muted);font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm)}
.hb-banner{margin-top:var(--ui-s4);padding:var(--ui-s3) var(--ui-s4)}
.hb-banner .uk-status{font-size:13px}
.hb-filters{position:sticky;z-index:6;top:var(--ui-top-h);margin:var(--ui-s3) calc(-1 * var(--ui-s2)) 0;padding:var(--ui-s2) var(--ui-s2) var(--ui-s1);background:var(--ui-bg)}
.hb-filters .uk-hscroll{scroll-padding-inline:48px}
.hb-count{display:flex;align-items:center;justify-content:space-between;gap:var(--ui-s3);margin-top:var(--ui-s1);color:var(--ui-muted);font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm)}
.hb-count b{color:var(--ui-text);font-variant-numeric:tabular-nums}
.hb-items{list-style:none;margin:var(--ui-s2) 0 0;padding:0;display:grid;gap:2px}
.hb-item{margin:0 calc(-1 * var(--ui-s3));padding:2px var(--ui-s3);border-radius:var(--ui-r-lg);transition:background-color var(--ui-dur-ui),box-shadow var(--ui-dur-ui)}
.hb-item + .hb-item{border-top:1px solid var(--ui-line)}
.hb-item.is-hot,.hb-item.is-selected{background:var(--ui-surface);border-top-color:transparent}
.hb-item.is-hot + .hb-item,.hb-item.is-selected + .hb-item{border-top-color:transparent}
.hb-item.is-selected{box-shadow:inset 0 0 0 2px var(--ui-text)}
.hb-item .uk-card:hover .uk-card__media{transform:none;box-shadow:none}
.hb-more{display:flex;justify-content:center;margin-top:var(--ui-s5)}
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
.hb.is-mobile .hb-items{margin-top:var(--ui-s1)}
.hb.is-mobile .hb-item{margin:0 calc(-1 * var(--ui-s2));padding:0 var(--ui-s2)}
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
    note: "Home built around a map: nearby kitchens as a list beside a drawn map (desktop) or under a bottom sheet with Map · Both · List sizes (phone). Card hover raises its pin; pin hover lights its card; tapping a pin shows a preview. Every pin has a list row.",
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

      const pool = () => {
        const base = area ? K.data.places().filter((p) => p.neighborhood === area) : K.data.nearby(400, 1.6);
        return P.sort(base.filter((p) => P.matches(p, f)), "near");
      };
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

      // ---------------------------------------------------------------- list (shared by the column and the sheet)
      const titleId = ctx.uid("list");
      const title = h("h3", { class: mobile ? "hb-sheet-title" : "hb-title", id: titleId });
      const sub = h("p", { class: mobile ? "hb-sheet-sub" : "hb-sub" });
      const count = h("p", { class: "hb-count" });
      const items = h("ul", { class: "hb-items", "aria-labelledby": titleId });
      const more = h("div", { class: "hb-more" });
      const bar = P.bar(ctx, f, { label: "Filter kitchens", floating: mobile, arrows: !mobile, onChange: () => { shown = 20; render(true, true); } });
      const nodes = new Map();

      function item(p) {
        const li = h("li", { class: "hb-item", "data-id": p.id }, K.storeCard(ctx, p, { layout: "row", heading: 4 }));
        li.addEventListener("pointerenter", () => { map.highlight(p.id); li.classList.add("is-hot"); });
        li.addEventListener("pointerleave", () => { map.highlight(null); li.classList.remove("is-hot"); });
        li.addEventListener("focusin", () => { map.highlight(p.id); li.classList.add("is-hot"); });
        li.addEventListener("focusout", (e) => { if (!li.contains(e.relatedTarget)) { map.highlight(null); li.classList.remove("is-hot"); } });
        return li;
      }
      function paintItems() {
        for (const [id, li] of nodes) {
          li.classList.toggle("is-hot", id === hotId);
          li.classList.toggle("is-selected", id === selId);
        }
      }
      function revealItem(id) {
        const li = nodes.get(id);
        if (!li) return;
        if (mobile) { if (sheet.state === "full") P.scrollIntoFrame(li, sheet.body); return; }
        P.scrollIntoFrame(li, ctx.scroller, { padTop: 64 + (filtersWrap ? filtersWrap.offsetHeight : 0), smooth: true });
      }

      function render(announce, refit) {
        const list = pool();
        const vis = list.slice(0, shown);
        title.textContent = mobile ? (area ? "In " + area : "Near " + K.data.here.area) : "Kitchens " + where();
        sub.textContent = mobile ? P.plural(list.length, "kitchen") + " · nearest first" : "Each with its latest City inspection result, nearest first. Results as of " + K.data.asOfLabel + ".";
        count.replaceChildren(h("span", null, "Showing ", h("b", null, String(vis.length)), " of ", h("b", null, String(list.length))), h("span", null, "Nearest first"));
        nodes.clear();
        items.replaceChildren(...vis.map((p) => { const li = item(p); nodes.set(p.id, li); return li; }));
        if (!list.length) items.replaceChildren(h("li", null, K.empty({ icon: "search", title: "No kitchens match these filters", body: "Try fewer filters, or another neighborhood.", action: { label: "Clear filters", onClick: () => { P.clear(f); bar.paint(); render(true, true); } }, compact: true })));
        more.replaceChildren(list.length > shown ? K.button({ label: "Show " + Math.min(12, list.length - shown) + " more", variant: "secondary", onClick: () => {
          const first = shown;
          shown += 12;
          render(false, true);
          const link = items.querySelectorAll(".uk-card__link")[first];
          if (link) link.focus();
        } }) : null);
        if (selId && !vis.some((p) => p.id === selId)) { selId = null; showPreview(null); }
        map.setPlaces(vis, { fit: !!refit });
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
      if (!mobile) {
        const listCol = h("div", { class: "hb-list" });
        const alert = K.data.alerts().find((a) => !a.isRead && a.kind === "result");
        listCol.append(title, sub);
        if (alert) {
          listCol.append(h("div", { class: "uk-banner hb-banner" },
            h("span", { class: "uk-banner__icon", "aria-hidden": "true" }, K.icon("bell")),
            h("div", { class: "uk-banner__text" },
              h("p", { class: "uk-banner__title" }, "New result for " + alert.businessName),
              h("p", { class: "uk-banner__line" }, K.status(alert.result, alert.inspectionDate, { size: "sm" }), h("span", null, "A place you follow"))),
            K.button({ label: "See alert", variant: "secondary", size: "sm", href: ctx.href("following") })));
        }
        filtersWrap = h("div", { class: "hb-filters" }, bar, count);
        listCol.append(filtersWrap, items, more, K.credit());
        const mapCol = h("div", { class: "hb-mapcol" }, map.el);
        main.append(h("div", { class: "hb-split" }, listCol, mapCol));
      } else {
        map.el.classList.add("hb-map", "um--key-top");
        const top = h("div", { class: "hb-top" },
          h("div", { class: "hb-searchrow" }, K.searchField(ctx, { placeholder: "Search kitchens" }),
            K.iconButton({ icon: "bell", label: "Alerts", href: ctx.href("following"), badge: ctx, variant: "surface" })),
          bar);
        mprevWrap = h("div", { class: "hb-mprev", hidden: true });
        sheet = M.sheet(ctx, {
          title: h("div", null, title, sub),
          body: h("div", null, items, more, K.credit()),
          state: "half",
          fullTop: () => top.offsetTop + top.offsetHeight + 4,
          onChange: (state, visible) => {
            const was = lastState;
            lastState = state;
            mapBottom = state === "full" ? 0 : visible;
            if (prev && state !== "peek") { selId = null; map.select(null); paintItems(); showPreview(null); return; }
            map.setInsets({ top: top.offsetTop + top.offsetHeight, bottom: prev ? mapBottom + prev.offsetHeight + 16 : mapBottom });
            if (prev) placeMobilePreview();
            // the visible map changed size: fit the pins to it again (not while a pin is selected)
            else if (was && was !== state && state !== "full") map.fit(null, { animate: true, max: 720 });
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
