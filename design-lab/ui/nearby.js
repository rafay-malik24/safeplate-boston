/* Nearby: the dedicated "near you" screen (rail item on desktop, bottom tab on the phone).
   A radius control (¼ · ½ · 1 mi) around your location (used for this search only, never stored), result
   filters, and the kitchens inside the circle, nearest first. Move the map and "Search this area" re-runs
   the search around the map's centre; "Back to my location" returns.
   Desktop: a full-bleed drawn map with a floating list panel on the left (row cards; hover / focus raises
   the pin, a pin lights and scrolls to its row). Phone: a Map / List toggle; the map view keeps a swipeable
   row of cards at the bottom that follows the pins, and the List view is the full text equivalent.
   Data: LAB.mock roster via UI.kit.data; map: ui/map.js; filters: ui/places.js. */
(function () {
  "use strict";
  const K = UI.kit, P = UI.places, M = UI.map;
  const h = K.h;
  const A = LAB.app;
  if (!K || !P || !M) { console.error("[ui] nearby needs ui/map.js and ui/places.js"); return; }

  const CSS = `
.uk-app.nb .uk-main{max-width:none;margin:0;padding:0}
.nb.is-desktop .uk-main{position:relative;height:calc(100cqh - var(--ui-top-h))}
.nb.is-desktop .nb-map{position:absolute;inset:0}
.nb-panel{position:absolute;z-index:8;left:var(--ui-s4);top:var(--ui-s4);bottom:var(--ui-s4);width:440px;display:flex;flex-direction:column;border-radius:var(--ui-r-lg);background:var(--ui-surface);box-shadow:var(--ui-shadow-2)}
.nb-phead{flex:none;position:relative;z-index:2;display:grid;gap:var(--ui-s3);padding:var(--ui-s5) var(--ui-s5) var(--ui-s3);border-bottom:1px solid var(--ui-line)}
.nb-title{font-size:var(--ui-fs-2xl);line-height:var(--ui-lh-2xl)}
.nb-where{display:flex;align-items:flex-start;gap:var(--ui-s2);color:var(--ui-muted);font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm)}
.nb-where .lab-icon{width:18px;height:18px;margin-top:1px;color:var(--ui-text);flex:none}
.nb-where b{color:var(--ui-text);font-weight:600}
.nb-back{min-height:0;padding:0;font-size:inherit;text-decoration:underline;text-underline-offset:3px;font-weight:600}
.nb-back::after{content:"";position:absolute;inset:-12px -4px}
.nb-back{position:relative}
.nb-ctrl{display:flex;align-items:center;gap:var(--ui-s3);flex-wrap:wrap}
.nb-ctrl__k{font-size:var(--ui-fs-sm);font-weight:600}
.nb-seg{display:inline-flex;padding:3px;border-radius:999px;background:var(--ui-surface-2)}
.nb-seg button{position:relative;min-width:56px;height:38px;padding:0 14px;border:0;border-radius:999px;background:none;color:var(--ui-text);font:600 14px/1 var(--ui-font);cursor:pointer;transition:background-color var(--ui-dur-ui),color var(--ui-dur-ui)}
.nb-seg button::after{content:"";position:absolute;inset:-3px 0}
.nb-seg button[aria-pressed="true"]{background:var(--ui-inverse);color:var(--ui-on-inverse)}
.nb-phead .uk-hscroll{flex-wrap:wrap;overflow:visible;row-gap:var(--ui-s2);padding-bottom:2px}
.nb-count{display:flex;justify-content:space-between;gap:var(--ui-s2);color:var(--ui-muted);font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm)}
.nb-count b{color:var(--ui-text);font-variant-numeric:tabular-nums}
.nb-pbody{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:var(--ui-s1) var(--ui-s5) var(--ui-s4);scrollbar-width:thin;scrollbar-color:var(--ui-line-strong) transparent}
.nb-items{list-style:none;margin:0;padding:0;display:grid}
.nb-item{margin:0 calc(-1 * var(--ui-s3));padding:2px var(--ui-s3);border-radius:var(--ui-r-lg);transition:background-color var(--ui-dur-ui),box-shadow var(--ui-dur-ui)}
.nb-item + .nb-item{border-top:1px solid var(--ui-line)}
.nb-item.is-hot{background:color-mix(in srgb,var(--ui-surface-2) 70%,var(--ui-surface));border-top-color:transparent}
.nb-item.is-selected{box-shadow:inset 0 0 0 2px var(--ui-text);border-top-color:transparent}
.nb-item.is-hot + .nb-item,.nb-item.is-selected + .nb-item{border-top-color:transparent}
.nb-item .uk-card--row{grid-template-columns:72px minmax(0,1fr) auto}
.nb-item .uk-card:hover .uk-card__media{transform:none;box-shadow:none}
.nb-pbody .uk-credit{margin-top:var(--ui-s5)}
.nb-sta{position:absolute;top:calc(var(--um-t, 0px) + 14px);left:calc(var(--um-l, 0px) + (100% - var(--um-l, 0px) - var(--um-r, 0px)) / 2);transform:translateX(-50%);display:inline-flex;align-items:center;gap:var(--ui-s2);min-height:44px;padding:0 var(--ui-s5) 0 var(--ui-s4);border:0;border-radius:999px;background:var(--ui-inverse);color:var(--ui-on-inverse);font:700 var(--ui-fs-sm)/1 var(--ui-font);box-shadow:var(--ui-shadow-2);cursor:pointer;white-space:nowrap}
.nb-sta .lab-icon{width:18px;height:18px}
.nb-sta[hidden]{display:none}
.nb-sta.is-in{animation:nb-drop var(--ui-dur-ui) var(--ui-ease)}
@keyframes nb-drop{from{opacity:0;transform:translate(-50%,-8px)}}
/* phone */
.nb.is-mobile .uk-main{display:flex;flex-direction:column;min-height:calc(100cqh - var(--ui-status-h))}
.nb.is-mobile.is-mapview .uk-main{height:calc(100cqh - var(--ui-status-h));overflow:hidden}
.nb-mtop{position:sticky;z-index:14;top:0;flex:none;padding:0 var(--ui-gutter) var(--ui-s2);background:var(--ui-bg);box-shadow:0 1px 0 var(--ui-line)}
.nb-mhead{display:flex;align-items:center;justify-content:space-between;gap:var(--ui-s3);min-height:56px}
.nb-mhead .nb-title{font-size:var(--ui-fs-2xl);line-height:var(--ui-lh-2xl)}
.nb-mtop .nb-ctrl{gap:var(--ui-s2)}
.nb-mtop .nb-where{margin-top:6px;font-size:13px;line-height:18px;white-space:nowrap}
.nb-mtop .nb-where > span{overflow:hidden;text-overflow:ellipsis}
.nb-mtop .up-bar{margin-top:var(--ui-s1)}
.nb-mapview{position:relative;flex:1 1 auto;min-height:0;margin-bottom:calc(var(--ui-tabs-h) + var(--ui-safe-bottom))}
.nb-mapview .um{position:absolute;inset:0}
.nb-cards{position:absolute;z-index:7;left:0;right:0;bottom:30px;gap:var(--ui-s3);padding:4px var(--ui-gutter) 8px}
.nb-cards[hidden]{display:none}
.nb-card{width:min(300px,calc(100cqw - 56px))}
.nb-c{position:relative;display:grid;grid-template-columns:72px minmax(0,1fr);gap:var(--ui-s3);align-items:center;padding:10px;border-radius:var(--ui-r-lg);background:var(--ui-surface);box-shadow:var(--ui-shadow-1);transition:box-shadow var(--ui-dur-ui)}
.nb-card.is-selected .nb-c{box-shadow:inset 0 0 0 2px var(--ui-text),var(--ui-shadow-1)}
.nb-c__media{aspect-ratio:1;border-radius:var(--ui-r-md);overflow:hidden;background:var(--ui-surface-2)}
.nb-c__media img{width:100%;height:100%;object-fit:cover}
.nb-c__body{display:grid;gap:2px;min-width:0}
.nb-c__title{font-size:15px;line-height:20px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nb-c__title a{text-decoration:none}
.nb-c__title a::after{content:"";position:absolute;inset:0;border-radius:var(--ui-r-lg)}
.nb-c__title a:focus-visible{outline:none}
.nb-c__title a:focus-visible::after{outline:3px solid var(--ui-focus);outline-offset:2px}
.nb-c__meta{color:var(--ui-muted);font-size:13px;line-height:18px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nb-c__facts{display:flex;flex-wrap:wrap;align-items:center;gap:4px 6px;margin-top:4px;white-space:nowrap}
.nb-c__facts .uk-status{font-size:12px;flex:none}
.nb-c__facts .uk-status time{font-family:var(--ui-font);font-variant-numeric:tabular-nums;letter-spacing:0;padding-left:.5em}
.nb-c__facts .uk-risk{height:22px;font-size:12px;flex:none}
.nb-listview{padding:var(--ui-s3) var(--ui-gutter) calc(var(--ui-tabs-h) + var(--ui-safe-bottom) + var(--ui-s8))}
.nb-listview .nb-items{margin-top:var(--ui-s1)}
.nb-listview .nb-item{margin:0 calc(-1 * var(--ui-s2));padding:0 var(--ui-s2)}
.nb-listview .uk-card--row{grid-template-columns:64px minmax(0,1fr) auto;gap:var(--ui-s3)}
.nb-mtop .uk-hscroll{padding-bottom:4px}
@container (max-width: 359px){.nb-mhead .nb-title{font-size:var(--ui-fs-xl)}.nb-mtop .nb-ctrl__k{display:none}}
`;

  const RADII = [{ v: 0.25, label: "¼ mi", sr: "Quarter mile" }, { v: 0.5, label: "½ mi", sr: "Half a mile" }, { v: 1, label: "1 mi", sr: "One mile" }];
  const radiusWord = (r) => (r === 0.25 ? "¼ mile" : r === 0.5 ? "½ mile" : "1 mile");

  UI.register({
    id: "nearby",
    screen: "nearby",
    name: "Nearby",
    note: "Near you on a map: radius ¼ · ½ · 1 mi, result filters, Search this area after moving the map. Desktop: full map with a floating list panel (hover links rows and pins). Phone: Map / List toggle; the map keeps a swipeable card row tied to the pins.",
    mount(root, ctx) {
      K.css("nearby", CSS);
      ctx.setUrl("/nearby");
      const mobile = ctx.isMobile;
      const HERE = K.data.here;
      const f = P.filters();
      const st = { radius: 0.5, center: { lat: HERE.lat, lng: HERE.lng }, area: null, view: "map" };
      let hotId = null, selId = null;

      const app = K.app(root, ctx, { active: "nearby", locationOpts: { onChange: (v) => {
        if (v === HERE.area) toMe(); else { const ps = K.data.places().filter((p) => p.neighborhood === v); if (ps.length) searchAt(centroid(ps), v); }
      } } });
      app.el.classList.add("nb");
      const main = app.main;
      const centroid = (ps) => ({ lat: ps.reduce((a, p) => a + p.lat, 0) / ps.length, lng: ps.reduce((a, p) => a + p.lng, 0) / ps.length });

      const results = () => K.data.places().map((p) => [p, P.miles(st.center, p)]).filter((x) => x[1] <= st.radius && P.matches(x[0], f))
        .sort((a, b) => a[1] - b[1]).map((x) => x[0]);

      // ---------------------------------------------------------------- map
      const sta = h("button", { type: "button", class: "nb-sta", hidden: true, onclick: () => { const c = map.center(); searchAt(c, P.nearestArea(c), true); } }, K.icon("search"), "Search this area");
      const map = M(ctx, {
        places: [],
        label: "Map of kitchens near you",
        here: HERE, radius: st.radius, radiusCenter: st.center,
        onHover: (p) => { hotId = p ? p.id : null; paint(); },
        onSelect: (p) => { selId = p ? p.id : null; paint(); if (p) reveal(p.id); },
        onMove: (e) => {
          const off = P.miles(e.center, st.center);
          const show = off > st.radius * 0.6;
          if (show && sta.hidden) { sta.hidden = false; sta.classList.toggle("is-in", !ctx.reducedMotion); }
          else if (!show) sta.hidden = true;
        },
        onLocate: () => toMe(),
      });
      map.el.classList.add("nb-map");
      map.overlay.append(sta);

      // ---------------------------------------------------------------- shared controls
      const titleId = ctx.uid("nb");
      const where = h("p", { class: "nb-where" });
      const segBtns = RADII.map((r) => h("button", { type: "button", "aria-pressed": String(r.v === st.radius), onclick: () => { st.radius = r.v; segBtns.forEach((b, i) => b.setAttribute("aria-pressed", String(RADII[i].v === st.radius))); map.setRadius(st.radius, st.center); render(true, true); } },
        h("span", { "aria-hidden": "true" }, r.label), h("span", { class: "sr-only" }, r.sr)));
      const radiusCtl = h("div", { class: "nb-ctrl" }, h("span", { class: "nb-ctrl__k", "aria-hidden": "true" }, "Within"), h("div", { class: "nb-seg", role: "group", "aria-label": "Distance" }, segBtns));
      const bar = P.bar(ctx, f, { label: "Filter results", floating: false, onChange: () => render(true, false) });
      const count = h("p", { class: "nb-count" });
      const items = h("ul", { class: "nb-items", "aria-labelledby": titleId });
      const nodes = new Map();

      function paintWhere() {
        const mine = !st.area;
        where.replaceChildren(K.icon(mine ? "locate" : "pin"),
          mobile
            ? h("span", null, h("b", null, mine ? "Your location" : st.area + " (map area)"), mine ? ", used for this search only" : " · ",
              mine ? null : K.textLink({ label: "Back to me", onClick: () => toMe(), icon: false }))
            : h("span", null, "Within " + radiusWord(st.radius) + " of ", h("b", null, mine ? "your location" : st.area + " (map area)"),
              mine ? ". Used for this search only, never stored." : ". ",
              mine ? null : K.textLink({ label: "Back to my location", onClick: () => toMe(), icon: false })));
        const back = where.querySelector(".uk-link");
        if (back) back.classList.add("nb-back");
      }
      function toMe() { st.center = { lat: HERE.lat, lng: HERE.lng }; st.area = null; sta.hidden = true; map.setRadius(st.radius, st.center); render(true, true); }
      function searchAt(c, area, user) {
        st.center = { lat: c.lat, lng: c.lng };
        st.area = area || "this area";
        sta.hidden = true;
        map.setRadius(st.radius, st.center);
        render(true, true);
        if (user) app.announce("Searching " + radiusWord(st.radius) + " around " + st.area);
      }

      function rowItem(p) {
        const card = K.storeCard(ctx, p, { layout: "row", heading: 3, meta: [K.data.distanceLabel(p) + " from you", p.neighborhood, A.cuisineOf(p)] });
        const li = h("li", { class: "nb-item", "data-id": p.id }, card);
        li.addEventListener("pointerenter", () => { map.highlight(p.id); li.classList.add("is-hot"); });
        li.addEventListener("pointerleave", () => { map.highlight(null); li.classList.remove("is-hot"); });
        li.addEventListener("focusin", () => { map.highlight(p.id); li.classList.add("is-hot"); });
        li.addEventListener("focusout", (e) => { if (!li.contains(e.relatedTarget)) { map.highlight(null); li.classList.remove("is-hot"); } });
        return li;
      }
      function mini(p) {
        const link = h("a", { href: ctx.href("restaurant") }, p.name);
        link.addEventListener("click", () => A.open(p));
        const li = h("li", { class: "nb-card", "data-id": p.id }, h("article", { class: "nb-c" },
          h("div", { class: "nb-c__media" }, K.photo(p, { sizes: "72px" })),
          h("div", { class: "nb-c__body" },
            h("h3", { class: "nb-c__title" }, link),
            h("p", { class: "nb-c__meta" }, K.data.distanceLabel(p) + " · " + p.neighborhood + " · " + A.cuisineOf(p)),
            h("div", { class: "nb-c__facts" }, K.status(p.result, p.inspected, { size: "sm" }), K.risk(p.risk)))));
        li.addEventListener("focusin", () => { selId = p.id; paint(); map.select(p.id); });
        return li;
      }
      function paint() {
        for (const [id, li] of nodes) {
          li.classList.toggle("is-hot", id === hotId);
          li.classList.toggle("is-selected", id === selId);
        }
      }
      function reveal(id) {
        const li = nodes.get(id);
        if (!li) return;
        if (!mobile) P.scrollIntoFrame(li, pbody, { smooth: true });
        else if (cards && cards.contains(li)) cards.scrollTo({ left: li.offsetLeft - 16, behavior: ctx.reducedMotion ? "auto" : "smooth" });
      }

      // ---------------------------------------------------------------- layout
      let pbody = null, cards = null, mapView = null, listView = null, viewBtns = null;
      const title = h("h2", { class: "nb-title", id: titleId }, "Nearby");
      if (!mobile) {
        pbody = h("div", { class: "nb-pbody" }, items, K.credit());
        const panel = h("div", { class: "nb-panel" }, h("div", { class: "nb-phead" }, h("div", null, title, where), radiusCtl, bar, count), pbody);
        main.append(map.el, panel);
        map.setInsets({ left: 472 });
      } else {
        const views = [{ id: "map", label: "Map", icon: "map" }, { id: "list", label: "List", icon: "list" }];
        viewBtns = views.map((v) => h("button", { type: "button", "aria-pressed": String(st.view === v.id), onclick: () => setView(v.id) }, v.label));
        const top = h("div", { class: "nb-mtop" },
          h("div", { class: "nb-mhead" }, title, h("div", { class: "nb-seg", role: "group", "aria-label": "Show as" }, viewBtns)),
          radiusCtl, where, bar);
        cards = h("ul", { class: "uk-hscroll nb-cards", "aria-label": "Kitchens on the map, nearest first" });
        mapView = h("div", { class: "nb-mapview" }, map.el, cards);
        listView = h("div", { class: "nb-listview", hidden: true }, count, items, K.credit());
        main.append(top, mapView, listView);
        map.el.classList.add("um--key-top");
        map.setInsets({ bottom: 142 });
        // the card most in view follows the pins
        let t = 0;
        cards.addEventListener("scroll", () => {
          clearTimeout(t);
          t = setTimeout(() => {
            const lis = Array.from(cards.children);
            const x = cards.scrollLeft + 16;
            const cur = lis.reduce((best, li) => (Math.abs(li.offsetLeft - x) < Math.abs(best.offsetLeft - x) ? li : best), lis[0]);
            if (cur && cur.dataset.id !== selId) { selId = cur.dataset.id; paint(); map.select(selId); }
          }, 140);
        }, { passive: true, signal: ctx.signal });
        ctx.signal.addEventListener("abort", () => clearTimeout(t));
      }
      function setView(v) {
        st.view = v;
        viewBtns.forEach((b, i) => b.setAttribute("aria-pressed", String(["map", "list"][i] === v)));
        app.el.classList.toggle("is-mapview", v === "map");
        mapView.hidden = v !== "map";
        listView.hidden = v !== "list";
        ctx.scroller.scrollTop = 0;
        render(false, v === "map");
      }

      function render(announce, refit) {
        const list = results();
        paintWhere();
        count.replaceChildren(h("span", null, h("b", null, String(list.length)), list.length === 1 ? " kitchen" : " kitchens", " within " + radiusWord(st.radius)), h("span", null, "Nearest first"));
        nodes.clear();
        if (!mobile || st.view === "list") {
          items.replaceChildren(...list.map((p) => { const li = rowItem(p); nodes.set(p.id, li); return li; }));
          if (!list.length) items.replaceChildren(h("li", null, K.empty({ icon: "search", title: "No kitchens here match", body: "Try a wider distance or fewer filters.", action: { label: "Clear filters", onClick: () => { P.clear(f); bar.paint(); render(true, false); } }, compact: true })));
        }
        if (mobile && st.view === "map") {
          cards.replaceChildren(...list.map((p) => { const li = mini(p); nodes.set(p.id, li); return li; }));
          cards.hidden = !list.length;
          cards.scrollLeft = 0;
        }
        if (selId && !list.some((p) => p.id === selId)) selId = null;
        map.setPlaces(list, { fit: false });
        if (refit) map.fit(null, { animate: true, here: !st.area, pad: 28 });
        paint();
        if (announce) app.announce(P.plural(list.length, "kitchen") + " within " + radiusWord(st.radius) + (st.area ? " of " + st.area : " of you"));
      }
      if (mobile) app.el.classList.add("is-mapview");
      render(false, true);
      return { destroy() { map.destroy(); } };
    },
  });
})();
