/* Home · A Feed (first pass). The food-delivery "home feed" pattern in SafePlate terms: location + search
   up top, cuisine tiles and a filter/neighborhood chip row, a quiet banner when a followed place has a
   new result, then carousels of store cards (photo, name, neighborhood · cuisine · distance, dated result
   sticker, risk estimate): "Recently inspected near you", "Places you follow", "Most improved", and an
   "All nearby" list. Desktop: left rail + top bar; phone: header, sticky search, bottom tab bar.
   Chips filter every row; the count is announced politely. Data: LAB.mock roster via UI.kit.data. */
(function () {
  "use strict";
  const K = UI.kit;
  const h = K.h;
  const A = LAB.app;
  const NINETY = 90 * 86400000;

  const CSS = `
.ha-cats{margin-top:var(--ui-s4)}
.uk-app.is-desktop .ha-cats{margin-top:0}
.ha-chips{margin-top:var(--ui-s1)}
.ha-alert{position:relative;display:flex;align-items:center;gap:var(--ui-s3);margin-top:var(--ui-s4);padding:var(--ui-s3) var(--ui-s4);border:1px solid var(--ui-line);border-radius:var(--ui-r-lg);background:var(--ui-surface);text-decoration:none;color:var(--ui-text)}
.ha-alert:hover{border-color:var(--ui-line-strong)}
.ha-alert__icon{position:relative;display:grid;place-items:center;flex:none;width:36px;height:36px;border-radius:50%;background:var(--ui-surface-2)}
.ha-alert__icon .lab-icon{width:20px;height:20px}
.ha-alert__icon i{position:absolute;top:2px;right:2px;width:9px;height:9px;border-radius:50%;background:var(--ui-primary);box-shadow:0 0 0 2px var(--ui-surface)}
.ha-alert__text{display:flex;flex-wrap:wrap;align-items:center;gap:2px 10px;flex:1 1 auto;min-width:0;font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm)}
.ha-alert__text b{font-weight:700}
.ha-alert .uk-status{font-size:12.5px}
.ha-alert__more{flex:none;color:var(--ui-muted);font-size:var(--ui-fs-xs)}
.ha-alert>.lab-icon{flex:none;width:18px;height:18px;color:var(--ui-muted)}
.uk-app.is-mobile .ha-alert__more{display:none}
.ha-fs{margin:0;padding:0 0 var(--ui-s5);border:0;min-width:0}
.ha-fs legend{padding:0;margin-bottom:var(--ui-s2);font-weight:700;font-size:var(--ui-fs-sm)}
.ha-fs .uk-chiprow{flex-wrap:wrap;margin-inline:0!important;padding-inline:2px!important}
.ha-imp{display:grid;gap:0}
.ha-chips .uk-pill.is-on{background:var(--ui-inverse);border-color:var(--ui-inverse);color:var(--ui-on-inverse)}
.ha-count{display:flex;align-items:center;flex-wrap:wrap;gap:0 6px;min-height:28px;margin-top:var(--ui-s1);color:var(--ui-muted);font-size:var(--ui-fs-sm)}
.ha-count .uk-link{min-height:28px}
.ha-count b{color:var(--ui-text);font-variant-numeric:tabular-nums}
.ha-all .uk-grid{margin-top:var(--ui-s1)}
.ha-more{display:flex;justify-content:center;margin-top:var(--ui-s6)}
.ha-city{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:var(--ui-s4);margin-top:var(--ui-section-gap);padding:var(--ui-s5);border-radius:var(--ui-r-lg);background:var(--ui-surface);border:1px solid var(--ui-line)}
.ha-city__k{font-size:var(--ui-fs-sm);color:var(--ui-muted)}
.ha-city__n{font-family:var(--ui-font-head);font-weight:700;font-size:var(--ui-fs-2xl);line-height:var(--ui-lh-2xl);font-variant-numeric:tabular-nums}
.ha-city__t{font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm)}
.uk-app.is-mobile .ha-city{grid-template-columns:1fr}
.uk-app.is-mobile .ha-city .uk-btn{justify-self:start}

`;

  UI.register({
    id: "home-a",
    screen: "home",
    option: "a",
    name: "Feed",
    skeleton: "feed",
    note: "Food-delivery style home: location and search, cuisine tiles, a filter + neighborhood chip row, then carousels of store cards with the dated result and risk estimate. First pass; refine against the pattern study.",
    mount(root, ctx) {
      K.css("home-a", CSS);
      ctx.setUrl("/");
      const mobile = ctx.isMobile;
      const app = K.app(root, ctx, { active: "home" });
      const main = app.main;

      const O = UI.overlays;
      const f = { group: null, hood: "near", results: new Set(), lowRisk: false, recent: false };
      const near = new Set(K.data.nearby(400, 1.6).map((p) => p.id));
      const since90 = A.iso(new Date(A.now.getTime() - 90 * 86400000));
      const matchesWith = (p, x) =>
        (!x.group || K.data.cuisineGroup(p) === x.group) &&
        (x.hood === "near" ? near.has(p.id) : p.neighborhood === x.hood) &&
        (!x.results.size || x.results.has(p.result)) && (!x.lowRisk || p.risk < 40) && (!x.recent || p.inspected >= since90);
      const matches = (p) => matchesWith(p, f);
      const sheetCount = () => (f.results.size ? 1 : 0) + (f.lowRisk ? 1 : 0) + (f.recent ? 1 : 0);
      const anyFilter = () => !!(f.group || sheetCount() || f.hood !== "near");
      const passOnly = () => f.results.size === 1 && f.results.has("pass");

      main.append(h("h2", { class: "sr-only" }, "Home"));
      if (mobile) {
        main.append(K.mobileHeader(ctx, { location: true }));
        main.append(h("div", { class: "uk-sticky" }, K.searchField(ctx)));
      }

      const cats = K.categories(ctx, {
        label: "Cuisines",
        items: K.data.cuisineGroups.map((g) => ({ id: g.id, label: g.label })),
        onChange: (v) => { f.group = v; reload(); },
      });
      cats.classList.add("ha-cats");

      const passPill = K.pill({ label: "Pass only", icon: "pass", pressed: false, onClick: () => { f.results = passOnly() ? new Set() : new Set(["pass"]); paintPills(); reload(passPill); } });
      // Filters opens in place (a sheet: bottom on the phone, right on desktop), like the food-delivery apps
      const filtersPill = K.pill({ label: "Filters", icon: "sliders", onClick: () => openFilters() });
      filtersPill.setAttribute("aria-haspopup", "dialog");
      filtersPill.setAttribute("aria-expanded", "false");
      const fN = h("span", { class: "uk-pill__n", hidden: true });
      filtersPill.append(fN);
      function paintPills() {
        passPill.setAttribute("aria-pressed", String(passOnly()));
        const n = sheetCount();
        fN.textContent = String(n); fN.hidden = !n;
        filtersPill.classList.toggle("is-on", n > 0);
        filtersPill.setAttribute("aria-label", "Filters" + (n ? ", " + n + " on" : ""));
      }
      let sheet = null;
      function openFilters() {
        if (!O) return;
        if (!sheet) sheet = O.sheet(ctx, app.el, { title: "Filters", onClose: () => filtersPill.setAttribute("aria-expanded", "false") });
        const d = { group: f.group, hood: f.hood, results: new Set(f.results), lowRisk: f.lowRisk, recent: f.recent };
        const showBtn = K.button({ label: "Show places", variant: "primary", size: "lg", full: true, onClick: () => {
          f.results = d.results; f.lowRisk = d.lowRisk; f.recent = d.recent;
          paintPills(); sheet.close(true); reload(filtersPill);
        } });
        const paintShow = () => { const n = K.data.places().filter((p) => matchesWith(p, d)).length; showBtn.querySelector("span").textContent = n ? "Show " + n + (n === 1 ? " place" : " places") : "No places match"; showBtn.disabled = !n; };
        const res = K.chips(ctx, { label: "Latest result", multi: true, value: Array.from(d.results),
          items: [{ id: "pass", label: "Pass", icon: "pass" }, { id: "conditional", label: "Conditional", icon: "conditional" }, { id: "fail", label: "Fail", icon: "fail" }],
          onChange: (v) => { d.results = new Set(v); paintShow(); } });
        const toggle = (label, key) => { const c = K.chip({ label, pressed: d[key], onClick: () => { d[key] = !d[key]; c.setAttribute("aria-pressed", String(d[key])); paintShow(); } }); return c; };
        const risk = toggle("Under 40 (very low or low)", "lowRisk"), recent = toggle("Inspected in the last 90 days", "recent");
        const fs = (legend, kid) => h("fieldset", { class: "ha-fs" }, h("legend", null, legend), kid);
        sheet.body.replaceChildren(fs("Latest result", res), fs("Risk estimate", K.chipRow(ctx, { label: "Risk estimate", children: [risk] })), fs("Last inspected", K.chipRow(ctx, { label: "Last inspected", children: [recent] })));
        sheet.foot.replaceChildren(K.button({ label: "Clear", variant: "tertiary", onClick: () => {
          d.results = new Set(); d.lowRisk = false; d.recent = false; res.set([]); risk.setAttribute("aria-pressed", "false"); recent.setAttribute("aria-pressed", "false"); paintShow();
        } }), showBtn);
        paintShow();
        filtersPill.setAttribute("aria-expanded", "true");
        sheet.open(filtersPill);
      }
      const hoods = [{ id: "near", label: "Near you" }].concat(K.data.neighborhoods(7).map((n) => ({ id: n.id, label: n.label })));
      const chipRow = K.chips(ctx, {
        label: "Filters and neighborhood",
        class: "ha-chips",
        items: hoods,
        value: "near",
        lead: [filtersPill, passPill, h("span", { class: "uk-chiprow__sep", "aria-hidden": "true" })],
        onChange: (v) => { f.hood = v; reload(); },
      });
      const count = h("p", { class: "ha-count" }); // always there, so a filter never pushes the page down
      main.append(cats, chipRow, count);

      // a new result for a followed place: one calm row (surface ground, the accent only as a dot); opens the Following tab
      const alert = K.data.alerts().find((a) => !a.isRead && a.kind === "result");
      if (alert) {
        const unread = K.data.unread();
        main.append(h("a", { class: "ha-alert", href: ctx.href("following"), "data-ui-nav": "tab" },
          h("span", { class: "ha-alert__icon", "aria-hidden": "true" }, K.icon("bell"), h("i")),
          h("span", { class: "ha-alert__text" }, h("span", null, "New result for ", h("b", null, alert.businessName)), K.status(alert.result, alert.inspectionDate, { size: "sm" })),
          unread > 1 ? h("span", { class: "ha-alert__more" }, unread + " new") : null,
          K.icon("chevron-right")));
      }

      const rows = h("div", { class: "ha-rows" });
      // a filter change is a short simulated fetch: skeleton carousels + the desktop progress bar, then the rows
      const reload = (trigger) => K.load(ctx, rows, {
        trigger,
        skeleton: () => h("div", null, K.skeleton.carousel(ctx, { title: "Recently inspected", n: mobile ? 2 : 5 }), K.skeleton.carousel(ctx, { title: "Places you follow", n: mobile ? 2 : 5 })),
        render: () => render(true),
      });
      main.append(rows);
      let shown = mobile ? 6 : 8;

      const card = (p, extra) => K.storeCard(ctx, p, { heading: 4, extra });
      const clearAction = { label: "Clear filters", onClick: () => clearFilters() };
      function clearFilters() {
        f.group = null; f.hood = "near"; f.results = new Set(); f.lowRisk = false; f.recent = false;
        cats.set(null);
        paintPills();
        chipRow.set("near");
        reload();
      }
      const noMatch = (what) => K.empty({ icon: "search", title: "No " + what + " match these filters", body: "Try another cuisine or neighborhood.", action: clearAction, compact: true });

      function render(announce) {
        const all = K.data.places().filter(matches);
        const recent = all.slice().sort((a, b) => b.inspected.localeCompare(a.inspected)).slice(0, 10);
        const followed = K.data.following();
        const improved = K.data.improved(40).filter((x) => matches(x.place)).slice(0, 10);
        const nearest = all.slice().sort((a, b) => K.data.miles(a) - K.data.miles(b));
        const where = f.hood === "near" ? "near you" : "in " + f.hood;

        rows.replaceChildren(
          K.carousel(ctx, {
            title: "Recently inspected",
            sub: (f.hood === "near" ? "Near you" : "In " + f.hood) + " · newest City results first",
            seeAll: { href: ctx.href("search"), params: { preset: "recent" } },
            items: recent.map((p) => card(p)),
            empty: noMatch("recent inspections"),
          }),
          K.carousel(ctx, {
            title: "Places you follow",
            sub: followed.length ? "We tell you when a new result comes in" : null,
            seeAll: followed.length ? { href: ctx.href("search"), params: { preset: "following" } } : null,
            items: followed.map((p) => card(p)),
            empty: K.empty({ icon: "follow", title: "Follow places you love", body: "Tap the bookmark on any place to get an alert when a new result comes in.", compact: true }),
          }),
          K.carousel(ctx, {
            title: "Most improved",
            sub: "Passed again after a failed inspection",
            seeAll: { href: ctx.href("search"), params: { preset: "improved" } },
            // both dates come from the same inspection record as the card's sticker, with their years
            items: improved.map((x) => card(x.place, h("span", { class: "uk-card__extra" }, K.icon("check"),
              h("span", { class: "ha-imp" }, h("span", null, "Failed " + K.formatDate(x.failDate)), h("span", null, "Passed again " + K.formatDate(x.nextPassDate) + " · " + x.daysToRecover + " days later"))))),
            empty: noMatch("improved places"),
          }),
          allNearby(nearest, where),
          cityCard());
        count.replaceChildren(...[h("span", null, h("b", null, String(all.length)), anyFilter() ? (all.length === 1 ? " place matches" : " places match") : " places " + where),
          anyFilter() ? h("span", { "aria-hidden": "true" }, "·") : null, anyFilter() ? K.textLink({ label: "Clear filters", onClick: clearFilters, icon: false }) : null].filter(Boolean));
        if (announce) app.announce(all.length + (all.length === 1 ? " place matches" : " places match"));
      }

      function allNearby(list, where) {
        const id = ctx.uid("all");
        const sec = h("section", { class: "uk-row ha-all" },
          K.sectionHead({ title: "All places " + where, sub: list.length + " kitchens, nearest first", id, action: { label: "Map", href: ctx.href("nearby"), sr: "of places " + where, icon: "map" } }));
        if (!list.length) { sec.append(noMatch("places")); return sec; }
        const grid = K.grid(ctx, { min: 250, class: mobile ? "uk-grid--rows" : "", items: list.slice(0, shown).map((p) => K.storeCard(ctx, p, { heading: 4, layout: mobile ? "row" : "tile" })) });
        sec.append(grid);
        if (list.length > shown) {
          sec.append(h("div", { class: "ha-more" }, K.button({ label: "Show more places", variant: "secondary", onClick: () => {
            const firstNew = shown;
            shown += mobile ? 6 : 8;
            render(false);
            const link = rows.querySelectorAll(".ha-all .uk-card__link")[firstNew];
            if (link) link.focus();
          } })));
        }
        return sec;
      }

      function cityCard() {
        const s = LAB.copy.stats;
        return h("div", { class: "ha-city" },
          h("div", null,
            h("p", { class: "ha-city__k" }, "Boston · as of " + K.data.asOfLabel),
            h("p", { class: "ha-city__n" }, Math.round(s.passRate * 100) + "% passed"),
            h("p", { class: "ha-city__t" }, "their latest inspection, across " + s.establishments.toLocaleString("en-US") + " licensed kitchens.")),
          K.button({ label: "See insights", variant: "secondary", href: ctx.href("insights"), iconEnd: "chevron-right" }));
      }

      render(false);
      main.append(K.credit());
      return { destroy() {} };
    },
  });
})();
