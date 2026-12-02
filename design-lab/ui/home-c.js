/* Home · C Compact. Filter-first and dense: a "Filter this list" field in the page (the top bar keeps the
   app-wide search, as on every screen), filter pills and a Sort menu sit on top, then one compact line per kitchen (name, neighborhood, dated result sticker,
   risk estimate, distance) in groups: "Inspected this week" (the latest week in the data), "Near you"
   (within ½ mile) and "Places you follow". Each group folds.
   Desktop: two panes; rows select (click, or ↑/↓) and the right pane previews the selected place: a small
   map, address, result, risk with its band, the last inspections, Follow and a link to the full history.
   Phone: one dense list under sticky search + filters; a row opens the Restaurant screen.
   Data: LAB.mock roster via UI.kit.data; filters: ui/places.js; mini map: ui/map.js (static). */
(function () {
  "use strict";
  const K = UI.kit, P = UI.places, M = UI.map;
  const h = K.h;
  const A = LAB.app;
  if (!K || !P || !M) { console.error("[ui] home-c needs ui/map.js and ui/places.js"); return; }

  const CSS = `
.hc-wrap{display:grid;grid-template-columns:minmax(0,1fr) 360px;gap:var(--ui-s8);align-items:start}
.hc-list{min-width:0}
.hc-head{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:var(--ui-s2) var(--ui-s4)}
.hc-title{font-size:var(--ui-fs-xl);line-height:var(--ui-lh-xl)}
.hc-sum{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:0;padding:0;list-style:none}
.hc-sum .uk-status{font-size:12px}
.hc-sum__total{margin-right:4px;color:var(--ui-muted);font-size:var(--ui-fs-sm)}
.hc-sum__total b{color:var(--ui-text);font-variant-numeric:tabular-nums}
.hc-tools{position:sticky;z-index:6;top:var(--ui-top-h);margin:var(--ui-s3) calc(-1 * var(--ui-s2)) 0;padding:var(--ui-s2) var(--ui-s2) 0;background:var(--ui-bg)}
.hc-tools .uk-hscroll{flex-wrap:wrap;overflow:visible;row-gap:var(--ui-s2)}
.hc-tools__top{display:flex;align-items:center;gap:var(--ui-s3);margin-bottom:var(--ui-s1)}
.hc-filter{flex:0 1 340px;height:44px}
.hc-tools__top .uk-pill{margin-left:auto}
.hc-cols{display:grid;grid-template-columns:var(--hc-cols);gap:var(--ui-s3);align-items:center;margin-top:var(--ui-s2);padding:6px var(--ui-s3);border-bottom:1px solid var(--ui-line-strong);color:var(--ui-muted);font-size:12px;line-height:16px;font-weight:600;letter-spacing:.04em;text-transform:uppercase}
.hc-cols span:last-child{text-align:right}
.hc{--hc-cols:44px minmax(0,1.6fr) minmax(0,.9fr) 192px 64px 52px}
.hc-cols span:first-child{grid-column:1 / 3;padding-left:56px}
.hc-group{margin-top:var(--ui-s5)}
.hc-group:first-of-type{margin-top:var(--ui-s3)}
.hc-ghead{display:flex;align-items:center;gap:var(--ui-s2);margin:0}
.hc-gh{margin:0;font-size:inherit}
.hc-gbtn{display:inline-flex;align-items:center;gap:var(--ui-s2);min-height:44px;margin-left:calc(-1 * var(--ui-s2));padding:0 var(--ui-s2);border:0;border-radius:var(--ui-r-sm);background:none;color:var(--ui-text);font:inherit;font-size:var(--ui-fs-lg);line-height:var(--ui-lh-lg);font-weight:700;cursor:pointer;text-align:left}
.hc-gbtn:hover{background:var(--ui-tint)}
.hc-gbtn .lab-icon{width:18px;height:18px;transition:transform var(--ui-dur-ui) var(--ui-ease)}
.hc-gbtn[aria-expanded="false"] .hc-chev{transform:rotate(-90deg)}
.hc-gicon{display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:var(--ui-primary-ground);color:var(--ui-on-primary-ground)}
.hc-gicon .lab-icon{width:17px;height:17px}
.hc-gn{min-width:24px;height:22px;padding:0 7px;border-radius:999px;background:var(--ui-surface-2);font-size:12px;line-height:22px;font-weight:700;text-align:center;font-variant-numeric:tabular-nums}
.hc-gsub{color:var(--ui-muted);font-size:13px;line-height:18px;margin-left:auto;text-align:right}
.hc-rows{list-style:none;margin:var(--ui-s1) 0 0;padding:var(--ui-s1) 0;border-radius:var(--ui-r-lg);background:var(--ui-surface);border:1px solid var(--ui-line)}
.hc-rows[hidden]{display:none}
.hc-row{position:relative;padding:0 var(--ui-s1)}
.hc-row + .hc-row::before{content:"";position:absolute;top:0;left:68px;right:var(--ui-s3);height:1px;background:var(--ui-line)}
.hc-btn{position:relative;display:grid;grid-template-columns:var(--hc-cols);gap:var(--ui-s3);align-items:center;width:100%;min-height:58px;padding:7px var(--ui-s2);border:0;border-radius:var(--ui-r-md);background:none;color:var(--ui-text);font:inherit;text-align:left;text-decoration:none;cursor:pointer;transition:background-color var(--ui-dur-press)}
.hc-btn:hover{background:color-mix(in srgb,var(--ui-surface-2) 40%,var(--ui-surface))}
.hc-row:has(.hc-btn:hover)::before,.hc-row:has(.hc-btn:hover) + .hc-row::before,.hc-row:has([aria-pressed="true"])::before,.hc-row:has([aria-pressed="true"]) + .hc-row::before{display:none}
.hc-btn:focus-visible{outline-offset:-3px}
.hc-btn[aria-pressed="true"]{background:color-mix(in srgb,var(--ui-surface-2) 45%,var(--ui-surface));box-shadow:inset 0 0 0 2px var(--ui-text)}
.hc-btn[aria-pressed="true"]::before{content:"";position:absolute;left:-4px;top:12px;bottom:12px;width:4px;border-radius:0 4px 4px 0;background:var(--ui-primary)}
.hc-thumb{display:block;width:44px;height:44px;border-radius:10px;overflow:hidden;background:var(--ui-surface-2)}
.hc-thumb img{width:100%;height:100%;object-fit:cover}
.hc-who{display:grid;min-width:0}
.hc-cuisine{color:var(--ui-muted);font-size:13px;line-height:18px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hc-name{font-weight:700;font-size:15px;line-height:20px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hc-hood{color:var(--ui-muted);font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hc-st{min-width:0}
.hc-st .uk-status{font-size:12px}
.hc-st .uk-status time,.hc-mline .uk-status time,.hcp .uk-status time{font-family:var(--ui-font);font-variant-numeric:tabular-nums;letter-spacing:0;padding-left:.5em}
.hc-dist{text-align:right;font-variant-numeric:tabular-nums;font-size:var(--ui-fs-sm);font-weight:600}
.hc-none{padding:var(--ui-s3) var(--ui-s4);color:var(--ui-muted);font-size:var(--ui-fs-sm)}
.hc-more{display:flex;justify-content:center;padding:var(--ui-s1) 0}
.hc-more .uk-link{min-height:40px}
/* preview pane */
.hcp{position:sticky;top:calc(var(--ui-top-h) + var(--ui-s6));display:grid;border-radius:var(--ui-r-lg);background:var(--ui-surface);border:1px solid var(--ui-line);overflow:hidden}
.hcp .um{height:168px;border-bottom:1px solid var(--ui-line)}
.hcp__body{display:grid;gap:var(--ui-s3);padding:var(--ui-s4) var(--ui-s5) var(--ui-s5)}
.hcp__k{color:var(--ui-muted);font-size:12px;line-height:16px;font-weight:600;letter-spacing:.04em;text-transform:uppercase}
.hcp__name{font-size:var(--ui-fs-xl);line-height:var(--ui-lh-xl);overflow-wrap:anywhere}
.hcp__addr{color:var(--ui-muted);font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm)}
.hcp__facts{display:flex;flex-wrap:wrap;align-items:center;gap:var(--ui-s2)}
.hcp__facts .uk-status{font-size:14px}
.hcp__line{font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm)}
.hcp__hist{list-style:none;margin:0;padding:0;display:grid;gap:2px;border-top:1px solid var(--ui-line);padding-top:var(--ui-s3)}
.hcp__hist li{display:flex;align-items:center;justify-content:space-between;gap:var(--ui-s2);min-height:30px;font-size:13px}
.hcp__hist .uk-status{font-size:12px}
.hcp__hist .hcp__n{color:var(--ui-muted);white-space:nowrap}
.hcp__acts{display:flex;flex-wrap:wrap;gap:var(--ui-s2)}
.hcp__acts .uk-btn{flex:1 1 auto}
.hcp__note{color:var(--ui-muted);font-size:12px;line-height:16px}
/* phone */
.hc.is-mobile .hc-sticky{padding-bottom:0;box-shadow:0 1px 0 var(--ui-line)}
.hc.is-mobile .hc-sticky .up-bar{margin-top:var(--ui-s1)}
.hc.is-mobile .hc-head{margin-top:var(--ui-s4);display:grid;gap:var(--ui-s2)}
.hc.is-mobile .hc-sum{gap:4px}
.hc.is-mobile .hc-rows{border-radius:var(--ui-r-md)}
.hc.is-mobile .hc-btn{display:grid;grid-template-columns:48px minmax(0,1fr) auto;row-gap:3px;column-gap:var(--ui-s3);min-height:64px;padding:8px var(--ui-s2)}
.hc.is-mobile .hc-thumb{grid-row:1 / 3;width:48px;height:48px}
.hc.is-mobile .hc-row + .hc-row::before{left:72px}
.hc-mline{display:flex;align-items:center;gap:6px;min-width:0;grid-column:2 / -1;overflow:hidden;white-space:nowrap}
.hc-mline .uk-status{font-size:12px;flex:none}
.hc-mline .uk-risk{height:22px;font-size:12px;flex:none}
.hc-mline .hc-hood{min-width:0;font-size:13px}
.hc.is-mobile .hc-gsub{display:none}
.hc.is-mobile .hc-gbtn{font-size:var(--ui-fs-md)}
`;

  const asOfWeek = "Oct 26 – Nov 1";
  const GICON = { week: "calendar", near: "locate", follow: "follow" };

  UI.register({
    id: "home-c",
    screen: "home",
    option: "c",
    name: "Compact",
    note: "Filter-first and dense: search filters as you type, filter pills + Sort, then one line per kitchen in groups (inspected this week, near you, places you follow). Desktop adds a preview pane for the selected row (↑/↓ move); on the phone a row opens the place.",
    mount(root, ctx) {
      K.css("home-c", CSS);
      ctx.setUrl("/");
      const mobile = ctx.isMobile;
      const f = P.filters();
      const sort = { value: "near" };
      const open = { week: true, near: true, follow: true };
      let nearAll = false;
      let selId = null;
      let pane = null, paneMap = null, tools = null;

      const app = K.app(root, ctx, { active: "home" });
      app.el.classList.add("hc");
      const main = app.main;

      Object.assign(sort, { onChange: () => render(true) });
      const bar = P.bar(ctx, f, { label: "Filter kitchens", sort: mobile ? sort : null, sortAt: "start", onChange: () => render(true) });
      // the list filter lives in the page; the top bar's field stays the app-wide search
      const filterField = () => K.searchField(ctx, { placeholder: "Filter this list", label: "Filter this list by name, cuisine, street or neighborhood", region: "Filter this list", class: "hc-filter",
        onInput: (q) => { f.q = q; render(true); }, onSubmit: (q) => { f.q = q; render(true); } });
      const titleEl = h("h2", { class: "hc-title" }, "Kitchens near " + K.data.here.area);
      const sum = h("ul", { class: "hc-sum", "aria-label": "Results near you" });
      const groupsEl = h("div", { class: "hc-groups" });

      if (mobile) {
        main.append(K.mobileHeader(ctx, { location: true }));
        main.append(h("div", { class: "uk-sticky hc-sticky" }, filterField(), bar));
        main.append(h("div", { class: "hc-head" }, titleEl, sum), groupsEl, K.credit());
      } else {
        const cols = h("div", { class: "hc-cols", "aria-hidden": "true" }, h("span", null, "Kitchen"), h("span", null, "Neighborhood"), h("span", null, "Latest result"), h("span", null, "Risk"), h("span", null, "Distance"));
        const topRow = h("div", { class: "hc-tools__top" }, filterField());
        tools = h("div", { class: "hc-tools" }, topRow, bar, cols);
        const sortMenu = P.menu(ctx, tools, {
          title: "Sort by", value: sort.value, icon: "sliders", isSet: () => false,
          text: (v) => "Sort: " + (P.SORTS.find((x) => x.id === v) || P.SORTS[0]).short,
          items: P.SORTS.map((x) => ({ id: x.id, label: x.label })),
          onChange: (v) => { sort.value = v; render(true); },
        });
        topRow.append(sortMenu.pill);
        const list = h("div", { class: "hc-list" }, h("div", { class: "hc-head" }, titleEl, sum), tools, groupsEl, K.credit());
        pane = h("aside", { class: "hcp-wrap", "aria-label": K.label(ctx, "Selected place") });
        main.append(h("div", { class: "hc-wrap" }, list, pane));
      }

      /* ------------------------------------------------------------ rows */
      // compact risk chip for dense rows: the band and "lower is better" live in the column head and the pane
      const risk = (p) => h("span", { class: "uk-risk", title: "SafePlate risk estimate: " + p.risk + " of 100. Lower is better." },
        h("span", { class: "uk-risk__k" }, "Risk"), h("b", { class: "uk-risk__v" }, String(p.risk)), h("span", { class: "sr-only" }, " of 100,"));
      function row(p) {
        if (mobile) {
          const a = h("a", { class: "hc-btn", href: ctx.href("restaurant") },
            h("span", { class: "hc-thumb" }, K.photo(p, { sizes: "48px" })),
            h("span", { class: "hc-name" }, p.name), h("span", { class: "hc-dist" }, K.data.distanceLabel(p)),
            h("span", { class: "hc-mline" }, K.status(p.result, p.inspected, { size: "sm" }), risk(p), h("span", { class: "hc-hood" }, p.neighborhood)));
          a.addEventListener("click", () => A.open(p));
          return h("li", { class: "hc-row" }, a);
        }
        const b = h("button", { type: "button", class: "hc-btn", "aria-pressed": String(p.id === selId), "data-id": p.id },
          h("span", { class: "hc-thumb" }, K.photo(p, { sizes: "44px" })),
          h("span", { class: "hc-who" }, h("span", { class: "hc-name" }, p.name), h("span", { class: "hc-cuisine" }, A.cuisineOf(p))),
          h("span", { class: "hc-hood" }, p.neighborhood),
          h("span", { class: "hc-st" }, K.status(p.result, p.inspected, { size: "sm" })),
          h("span", null, risk(p)),
          h("span", { class: "hc-dist" }, K.data.distanceLabel(p)));
        b.addEventListener("click", () => choose(p, false));
        return h("li", { class: "hc-row" }, b);
      }
      groupsEl.addEventListener("keydown", (e) => {
        if (mobile || (e.key !== "ArrowDown" && e.key !== "ArrowUp")) return;
        const btns = Array.from(groupsEl.querySelectorAll(".hc-btn"));
        const i = btns.indexOf(document.activeElement);
        if (i < 0) return;
        e.preventDefault();
        const j = Math.max(0, Math.min(btns.length - 1, i + (e.key === "ArrowDown" ? 1 : -1)));
        btns[j].focus();
        P.scrollIntoFrame(btns[j], ctx.scroller, { padTop: 64 + (tools ? tools.offsetHeight : 0) + 8, padBottom: 8 });
        const p = K.data.place(btns[j].dataset.id);
        if (p) choose(p, true);
      });

      function group(key, title, sub, list, extra) {
        const id = ctx.uid("g-" + key);
        const rows = h("ul", { class: "hc-rows", id, hidden: !open[key] }, list.length ? list.map(row) : h("li", { class: "hc-none" }, extra && extra.empty || "None match these filters."));
        const btn = h("button", { type: "button", class: "hc-gbtn", "aria-expanded": String(open[key]), "aria-controls": id, onclick: () => {
          open[key] = !open[key];
          btn.setAttribute("aria-expanded", String(open[key]));
          rows.hidden = !open[key];
        } }, K.icon("chevron-down", { class: "hc-chev" }), h("span", { class: "hc-gicon", "aria-hidden": "true" }, K.icon(GICON[key])), h("span", null, title), h("span", { class: "hc-gn" }, String(extra && extra.total != null ? extra.total : list.length)), h("span", { class: "sr-only" }, " kitchens"));
        const sec = h("section", { class: "hc-group" }, h("div", { class: "hc-ghead" }, h("h3", { class: "hc-gh" }, btn), sub ? h("p", { class: "hc-gsub" }, sub) : null), rows);
        if (extra && extra.more) rows.append(h("li", { class: "hc-more" }, extra.more));
        return sec;
      }

      /* ------------------------------------------------------------ preview pane (desktop) */
      function choose(p, fromKeys) {
        selId = p.id;
        groupsEl.querySelectorAll(".hc-btn").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.id === selId)));
        paintPane(p);
        if (!fromKeys) app.announce("Showing " + p.name);
      }
      function paintPane(p) {
        if (!pane) return;
        if (paneMap) { paneMap.destroy(); paneMap = null; }
        if (!p) { pane.replaceChildren(K.empty({ icon: "info", title: "Pick a kitchen", body: "Its latest result, risk estimate and recent inspections show here." })); return; }
        const d = A.detail(p);
        const last = d.inspections[0];
        const crit = last.violations.filter((v) => v.severity === 3).length;
        paneMap = M(ctx, { interactive: false, places: [p], center: { lat: p.lat, lng: p.lng }, ppm: 900, fit: false, here: K.data.here, label: "Map: " + p.name + ", " + d.address + ", " + p.neighborhood });
        const b = A.band(p.risk);
        const link = K.button({ label: "Full inspection history", variant: "primary", href: ctx.href("restaurant"), iconEnd: "chevron-right" });
        link.addEventListener("click", () => A.open(p));
        pane.replaceChildren(h("article", { class: "hcp" }, paneMap.el,
          h("div", { class: "hcp__body" },
            h("div", null, h("p", { class: "hcp__k" }, A.cuisineOf(p) + " · " + d.licenseCategory), h("h3", { class: "hcp__name" }, p.name), h("p", { class: "hcp__addr" }, d.address + ", " + p.neighborhood + " " + d.zip + " · " + K.data.distanceLabel(p))),
            h("div", { class: "hcp__facts" }, K.status(p.result, p.inspected), K.risk(p.risk, { size: "md", band: true })),
            h("p", { class: "hcp__line" }, "Latest inspection: " + P.plural(last.violations.length, "violation") + (crit ? ", " + crit + " critical" : "") + ". Risk " + p.risk + " is " + b.word.toLowerCase() + " (SafePlate's estimate, lower is better)."),
            h("ul", { class: "hcp__hist", "aria-label": "Recent inspections" }, d.inspections.slice(0, 4).map((v) => h("li", null, K.status(v.result, v.date, { size: "sm" }), h("span", { class: "hcp__n" }, v.reinspection ? "Re-inspection" : P.plural(v.violations.length, "violation"))))),
            h("div", { class: "hcp__acts" }, link, K.followButton(ctx, p, { variant: "text" })),
            h("p", { class: "hcp__note" }, "Data: City of Boston, Analyze Boston"))));
      }

      /* ------------------------------------------------------------ render */
      const nearPool = K.data.nearby(400, 1.6);
      function render(announce) {
        const ok = (p) => P.matches(p, f);
        const week = P.sort(K.data.places().filter((p) => p.inspected >= P.WEEK_FROM && ok(p)), sort.value);
        const nearAllList = P.sort(nearPool.filter((p) => K.data.miles(p) <= 0.5 && ok(p)), sort.value);
        const near = nearAll ? nearAllList : nearAllList.slice(0, mobile ? 10 : 12);
        const follow = P.sort(K.data.following().filter(ok), sort.value);
        const inArea = nearPool.filter(ok);
        // summary: totals within 1.6 mi by result (stickers carry icon + word)
        const c = { pass: 0, conditional: 0, fail: 0 };
        inArea.forEach((p) => c[p.result]++);
        sum.replaceChildren(h("li", { class: "hc-sum__total" }, h("b", null, String(inArea.length)), mobile ? " nearby" : " within 1.6 mi"),
          ...["pass", "conditional", "fail"].map((k) => h("li", null, K.status(k, null, { size: "sm", label: c[k] + " " + (k === "conditional" ? "conditional" : k) }))));
        const moreBtn = nearAllList.length > near.length || nearAll
          ? K.textLink({ label: nearAll ? "Show fewer" : "Show all " + nearAllList.length, icon: nearAll ? "chevron-down" : "chevron-right", onClick: () => { nearAll = !nearAll; render(false); } })
          : null;
        groupsEl.replaceChildren(
          group("week", "Inspected this week", asOfWeek + " · newest City results", week, { empty: "No inspections this week match these filters." }),
          group("near", "Near you", "Within ½ mile of " + K.data.here.area, near, { total: nearAllList.length, more: moreBtn }),
          group("follow", "Places you follow", "Any distance", follow, { empty: K.data.following().length ? "None of your places match these filters." : "Follow a place to keep it here." }));
        if (!mobile) {
          const all = week.concat(near, follow);
          const keep = all.find((p) => p.id === selId) || nearAllList[0] || all[0] || null;
          if (!keep) { selId = null; paintPane(null); }
          else if (keep.id !== selId || !pane.firstChild) { selId = keep.id; paintPane(keep); }
          groupsEl.querySelectorAll(".hc-btn").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.id === selId)));
        }
        if (announce) app.announce(P.plural(inArea.length, "kitchen") + " match near you");
      }
      // keyboard focus never hides under the sticky search/filters (WCAG 2.4.11): pad the frame's scroller while mounted
      const stickyEl = mobile ? main.querySelector(".hc-sticky") : tools;
      const pad = () => { ctx.scroller.style.scrollPaddingTop = (mobile ? 0 : 64) + stickyEl.offsetHeight + 12 + "px"; };
      const ro = new ResizeObserver(pad);
      ro.observe(stickyEl);
      render(false);
      return { destroy() { if (paneMap) paneMap.destroy(); ro.disconnect(); ctx.scroller.style.removeProperty("scroll-padding-top"); } };
    },
  });
})();
