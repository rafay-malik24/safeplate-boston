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
.ha-banner{margin-top:var(--ui-s6)}
.ha-banner .uk-status{font-size:13px}
.ha-banner__name{font-weight:600}
.ha-count{margin-top:var(--ui-s2);color:var(--ui-muted);font-size:var(--ui-fs-sm)}
.ha-count b{color:var(--ui-text);font-variant-numeric:tabular-nums}
.ha-all .uk-grid{margin-top:var(--ui-s1)}
.ha-more{display:flex;justify-content:center;margin-top:var(--ui-s6)}
.ha-city{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:var(--ui-s4);margin-top:var(--ui-section-gap);padding:var(--ui-s5);border-radius:var(--ui-r-lg);background:var(--ui-surface);border:1px solid var(--ui-line)}
.ha-city__k{font-size:var(--ui-fs-sm);color:var(--ui-muted)}
.ha-city__n{font-family:var(--ui-font-head);font-weight:700;font-size:var(--ui-fs-2xl);line-height:var(--ui-lh-2xl);font-variant-numeric:tabular-nums}
.ha-city__t{font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm)}
.uk-app.is-mobile .ha-city{grid-template-columns:1fr}
.uk-app.is-mobile .ha-city .uk-btn{justify-self:start}
.uk-app.is-mobile .ha-banner{align-items:flex-start;padding:var(--ui-s4)}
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

      const f = { group: null, hood: "near", pass: false };
      const near = new Set(K.data.nearby(400, 1.6).map((p) => p.id));
      const matches = (p) =>
        (!f.group || K.data.cuisineGroup(p) === f.group) &&
        (f.hood === "near" ? near.has(p.id) : p.neighborhood === f.hood) &&
        (!f.pass || p.result === "pass");
      const anyFilter = () => !!(f.group || f.pass || f.hood !== "near");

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

      const passPill = K.pill({ label: "Pass only", icon: "pass", pressed: false, onClick: () => { f.pass = !f.pass; passPill.setAttribute("aria-pressed", String(f.pass)); reload(passPill); } });
      const hoods = [{ id: "near", label: "Near you" }].concat(K.data.neighborhoods(7).map((n) => ({ id: n.id, label: n.label })));
      const chipRow = K.chips(ctx, {
        label: "Filters and neighborhood",
        class: "ha-chips",
        items: hoods,
        value: "near",
        lead: [K.pill({ label: "Filters", icon: "sliders", href: ctx.href("search"), srLabel: "(opens Search)" }), passPill, h("span", { class: "uk-chiprow__sep", "aria-hidden": "true" })],
        onChange: (v) => { f.hood = v; reload(); },
      });
      const count = h("p", { class: "ha-count", hidden: true });
      main.append(cats, chipRow, count);

      // a new result for a followed place: calm banner (accent ground, never a red alarm)
      const alert = K.data.alerts().find((a) => !a.isRead && a.kind === "result");
      if (alert) {
        const unread = K.data.unread();
        main.append(h("div", { class: "uk-banner ha-banner" },
          h("span", { class: "uk-banner__icon", "aria-hidden": "true" }, K.icon("bell")),
          h("div", { class: "uk-banner__text" },
            h("p", { class: "uk-banner__title" }, "New result for a place you follow"),
            h("p", { class: "uk-banner__line" }, h("span", { class: "ha-banner__name" }, alert.businessName), K.status(alert.result, alert.inspectionDate, { size: "sm" }))),
          K.button({ label: unread > 1 ? "See " + unread + " alerts" : "See alert", variant: "secondary", size: mobile ? "sm" : "md", href: ctx.href("following") })));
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
        f.group = null; f.hood = "near"; f.pass = false;
        cats.set(null);
        passPill.setAttribute("aria-pressed", "false");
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
            seeAll: { href: ctx.href("search") },
            items: recent.map((p) => card(p)),
            empty: noMatch("recent inspections"),
          }),
          K.carousel(ctx, {
            title: "Places you follow",
            sub: followed.length ? "We tell you when a new result comes in" : null,
            seeAll: followed.length ? { href: ctx.href("following") } : null,
            items: followed.map((p) => card(p)),
            empty: K.empty({ icon: "follow", title: "Follow places you love", body: "Tap the bookmark on any place to get an alert when a new result comes in.", compact: true }),
          }),
          K.carousel(ctx, {
            title: "Most improved",
            sub: "Passed again after a failed inspection",
            seeAll: { href: ctx.href("insights") },
            items: improved.map((x) => card(x.place, h("span", { class: "uk-card__extra" }, K.icon("trend-down"),
              h("span", null, "Pass " + x.daysToRecover + " days after a " + K.formatDate(x.failDate).replace(/, \d{4}$/, "") + " fail")))),
            empty: noMatch("improved places"),
          }),
          allNearby(nearest, where),
          cityCard());
        count.hidden = !anyFilter();
        count.replaceChildren(h("b", null, String(all.length)), all.length === 1 ? " place matches" : " places match", anyFilter() ? " · " : "", anyFilter() ? K.textLink({ label: "Clear filters", onClick: clearFilters, icon: false }) : null);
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
