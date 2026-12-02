/* Search · Search + filters (one design). The food-delivery search pattern in SafePlate terms:
   - a search field (desktop: the top bar's pill; phone: a sticky field under the "Search" title) that suggests as you
     type: recent searches, cuisines and nearby neighborhoods when empty; "Search for …", restaurants (with their dated
     result), neighborhoods and cuisines once you type (combobox + listbox, arrow keys, Enter, Escape);
   - filter pills (Result, Risk, Neighborhood, Cuisine, Inspected) and Sort (Nearest, Lowest risk, Most recently
     inspected): desktop pills open popovers and "All filters" opens a side panel; on the phone every pill opens a
     bottom sheet (UI.overlays: focus trapped, Escape closes, focus returns). Counts on every option;
   - results as store cards (desktop grid) / rows (phone) with the dated result sticker, risk estimate and distance; the
     count is announced politely; loading skeletons; an empty state with Clear filters; results re-order with a short
     FLIP (UI.overlays.flip, transform/opacity, none under reduced motion).
   Data: LAB.mock roster via UI.kit.data; distances from the mock location (Fenway). */
(function () {
  "use strict";
  const K = UI.kit, h = K.h, A = LAB.app, O = UI.overlays;
  if (!O) { console.error("[ui] search.js needs ui/overlays.js (UI_FILES order)"); return; }

  const SORTS = [
    { id: "near", label: "Nearest", line: "Closest to you first", short: "nearest first" },
    { id: "risk", label: "Lowest risk", line: "SafePlate's estimate, lowest first", short: "lowest risk first" },
    { id: "recent", label: "Most recently inspected", line: "Newest City result first", short: "newest result first" },
  ];
  const RESULTS = [["pass", "Pass"], ["conditional", "Conditional"], ["fail", "Fail"]];
  const WITHIN = [{ id: 0, label: "Any time" }, { id: 30, label: "Last 30 days" }, { id: 90, label: "Last 3 months" }, { id: 180, label: "Last 6 months" }];
  const PRESETS = [{ lo: 0, hi: 100, label: "Any" }, { lo: 0, hi: 19, label: "Under 20" }, { lo: 0, hi: 39, label: "Under 40" }, { lo: 0, hi: 59, label: "Under 60" }];
  const FACETS = [
    { id: "result", pill: "Result", title: "Latest result", help: "Each kitchen's most recent City inspection." },
    { id: "risk", pill: "Risk", title: "Risk estimate", help: "SafePlate's estimate, 0–100. Lower is better." },
    { id: "hood", pill: "Neighborhood", title: "Neighborhood", help: "Nearest to you first." },
    { id: "cuisine", pill: "Cuisine", title: "Cuisine", help: null },
    { id: "within", pill: "Inspected", title: "Inspected within", help: "How recent the latest City result is." },
  ];
  const DAY = 86400000;

  // recent searches: one list for both frames during this page view (a real app keeps them on the device)
  let recents = null;
  function getRecents() {
    if (!recents) {
      const p = A.place("Wharf Oyster Bar");
      recents = [{ kind: "q", value: "dumplings", label: "dumplings" }, { kind: "hood", value: "South End", label: "South End" }].concat(p ? [{ kind: "place", value: p.id, label: p.name }] : []);
    }
    return recents;
  }
  function addRecent(r) { recents = [r].concat(getRecents().filter((x) => !(x.kind === r.kind && x.value === r.value))).slice(0, 5); }

  const CSS = `
.sr-head{display:grid;gap:4px;padding-top:4px}
.sr-title{font-size:var(--ui-fs-2xl);line-height:var(--ui-lh-2xl);overflow-wrap:anywhere}
.sr-sub{color:var(--ui-muted);font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm)}
.sr-bar{position:sticky;z-index:12;top:var(--ui-top-h);display:flex;align-items:center;gap:8px;margin:12px calc(-1 * var(--ui-gutter)) 0;padding:12px var(--ui-gutter);background:var(--ui-bg);border-bottom:1px solid var(--ui-line)}
.sr-bar__sep{flex:none;width:1px;height:24px;margin:0 4px;background:var(--ui-line-strong)}
.sr-bar__end{display:flex;align-items:center;gap:8px;margin-left:auto}
.sr-pill.is-on{background:var(--ui-inverse);border-color:var(--ui-inverse);color:var(--ui-on-inverse)}
.sr-pill[aria-expanded="true"]:not(.is-on){border-color:var(--ui-text);box-shadow:inset 0 0 0 1px var(--ui-text)}
.sr-pill[aria-expanded="true"] .uk-pill__chev{transform:rotate(180deg)}
.sr-pill .uk-pill__chev{transition:transform var(--ui-dur-ui) var(--ui-ease)}
.sr-pill__n{min-width:20px;height:20px;padding:0 6px;border-radius:999px;background:var(--ui-primary);color:var(--ui-on-primary);font-size:12px;font-weight:700;line-height:20px;text-align:center}
.sr-pill__n[hidden]{display:none}
.sr-clear{min-height:44px;padding:0 8px;border:0;background:none;color:var(--ui-text);font-size:var(--ui-fs-sm);font-weight:700;text-decoration:underline;text-underline-offset:3px;cursor:pointer;white-space:nowrap}
.sr-clear[hidden]{display:none}
.sr-results{position:relative}
.sr-count{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 8px;margin:24px 0 16px;font-size:var(--ui-fs-lg);line-height:var(--ui-lh-lg)}
.sr-count__s{font-family:var(--ui-font);font-weight:400;font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm);color:var(--ui-muted);letter-spacing:0}
.sr-grid{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:28px 16px}
.sr-rows{list-style:none;margin:0;padding:0}
.sr-rows > li + li{border-top:1px solid var(--ui-line)}
@container (max-width: 359px){.sr-rows .uk-card--row{grid-template-columns:72px minmax(0,1fr) auto}}
.sr-grid[hidden],.sr-rows[hidden]{display:none}
.sr-more{display:flex;flex-direction:column;align-items:center;gap:10px;margin-top:32px}
.sr-more[hidden]{display:none}
.sr-more__t{color:var(--ui-muted);font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm)}
.sr-empty{display:grid;justify-items:center;gap:8px;max-width:560px;margin:8px auto 0;padding:40px 24px;text-align:center;border:1px dashed var(--ui-line-strong);border-radius:var(--ui-r-lg)}
.sr-empty[hidden]{display:none}
.sr-empty__ic{display:grid;place-items:center;width:56px;height:56px;border-radius:50%;background:var(--ui-surface-2);margin-bottom:4px}
.sr-empty__ic .lab-icon{width:26px;height:26px}
.sr-empty__t{font-size:var(--ui-fs-xl);line-height:var(--ui-lh-xl);overflow-wrap:anywhere}
.sr-empty__b{color:var(--ui-muted);font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm);max-width:44ch}
.sr-empty__acts{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-top:8px}
.sr-empty__try{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:8px;margin-top:12px;color:var(--ui-muted);font-size:var(--ui-fs-sm)}

/* phone header + sticky search */
.sr-mhead{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:56px}
.sr-mbar{position:sticky;z-index:15;top:0;margin-inline:calc(-1 * var(--ui-gutter));padding:4px var(--ui-gutter) 0;background:var(--ui-bg);border-bottom:1px solid var(--ui-line)}
.sr-mbar.is-open{border-bottom-color:transparent;padding-bottom:8px}
.sr-qrow{display:flex;align-items:center;gap:4px}
.sr-qrow .uk-search{flex:1 1 auto;min-width:0}
.sr-cancel{flex:none;min-height:44px;padding:0 6px 0 10px;border:0;background:none;color:var(--ui-text);font-size:var(--ui-fs-md);font-weight:600;cursor:pointer}
.sr-cancel[hidden]{display:none}
.sr-mpills{padding-top:10px;padding-bottom:10px}
.sr-mpills[hidden]{display:none}
.sr-body[hidden]{display:none}
.uk-search .sr-qclear{width:40px;height:40px;margin-right:-10px}
.uk-search .sr-qclear .lab-icon{width:18px;height:18px}
.uk-search .sr-qclear[hidden]{display:none}

/* suggestions (combobox listbox) */
.sr-sug[hidden]{display:none}
.sr-sug--drop{position:absolute;z-index:40;top:calc(100% + 8px);left:-1px;right:-1px;max-height:calc(100cqh - 96px);overflow:auto;overscroll-behavior:contain;padding:6px 0 8px;border:1px solid var(--ui-line);border-radius:var(--ui-r-lg);background:var(--ui-surface);color:var(--ui-text);box-shadow:var(--ui-shadow-2);scrollbar-width:thin;scrollbar-color:var(--ui-line-strong) transparent;cursor:default}
.sr-sug--inline{margin:0 calc(-1 * var(--ui-gutter));padding:0 0 24px}
.sr-sug__h{padding:14px 16px 6px;font-family:var(--ui-font-head);font-weight:700;font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm);font-variation-settings:var(--display-variation)}
.sr-sug--inline .sr-sug__h{padding-inline:var(--ui-gutter)}
.sr-sug__opt{display:grid;grid-template-columns:40px minmax(0,1fr) auto;align-items:center;gap:12px;min-height:56px;padding:6px 16px;cursor:pointer;color:var(--ui-text)}
.sr-sug--inline .sr-sug__opt{padding-inline:var(--ui-gutter)}
.sr-sug--drop .sr-sug__opt{margin:0 8px;padding-inline:8px;border-radius:var(--ui-r-md)}
.sr-sug--drop .sr-sug__h{padding-inline:16px}
.sr-sug__opt:hover{background:var(--ui-tint)}
.sr-sug__opt.is-active{background:var(--ui-tint);outline:2px solid var(--ui-focus);outline-offset:-2px}
.sr-sug--drop .sr-sug__opt.sr-sug__tile{margin:0}
.sr-sug__disc{display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:var(--ui-surface-2)}
.sr-sug__disc .lab-icon{width:20px;height:20px}
.sr-sug__thumb{display:block;width:40px;height:40px;border-radius:var(--ui-r-sm);overflow:hidden;background:var(--ui-surface-2)}
.sr-sug__thumb img,.sr-sug__ph img,.sr-chip__ph img{width:100%;height:100%;object-fit:cover;display:block}
.sr-sug__txt{display:grid;min-width:0}
.sr-sug__main{font-size:var(--ui-fs-md);line-height:22px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sr-sug__main b{font-weight:700}
.sr-sug__line{color:var(--ui-muted);font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sr-sug__end .uk-status{font-size:12px}
.sr-sug__end .uk-status time{font-family:var(--ui-font);font-variant-numeric:tabular-nums;letter-spacing:0;padding-left:.5em}
.sr-sug--inline .sr-sug__opt--place{grid-template-columns:40px minmax(0,1fr)}
.sr-sug--inline .sr-sug__opt--place .sr-sug__end{grid-column:2;margin-top:-2px}
.sr-sug__grp--tiles .sr-sug__items{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:2px;padding:2px 8px 4px}
.sr-sug--inline .sr-sug__grp--tiles .sr-sug__items{padding-inline:calc(var(--ui-gutter) - 8px)}
.sr-sug__opt.sr-sug__tile{grid-template-columns:none;justify-items:center;align-content:start;gap:6px;min-height:0;padding:8px 2px 10px;border-radius:var(--ui-r-md);text-align:center;font-size:13px;line-height:16px;font-weight:500}
.sr-sug__ph{display:block;width:56px;height:56px;border-radius:50%;overflow:hidden;background:var(--ui-surface-2)}
@container (max-width: 359px){.sr-sug__ph{width:48px;height:48px}}
.sr-sug__foot{margin:6px 0 0;padding:6px 8px 0;border-top:1px solid var(--ui-line)}
.sr-sug--inline .sr-sug__foot{padding-inline:calc(var(--ui-gutter) - 8px)}
.sr-sug__foot[hidden]{display:none}

/* facet controls (popovers, sheets) */
.sr-fs{margin:0;padding:0;border:0;min-width:0}
.sr-all .sr-fs{padding:20px 0;border-top:1px solid var(--ui-line)}
.sr-all .sr-fs:first-child{border-top:0;padding-top:12px}
.sr-legend{float:left;width:100%;padding:0;margin:0 0 2px;font-family:var(--ui-font-head);font-weight:700;font-size:var(--ui-fs-md);line-height:var(--ui-lh-md);font-variation-settings:var(--display-variation)}
.sr-legend + *{clear:both}
.sr-help{margin:0 0 10px;color:var(--ui-muted);font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm)}
.sr-hide{position:absolute;left:0;top:0;opacity:0;width:1px;height:1px;margin:0;pointer-events:none}
.sr-checks{display:grid}
.sr-check{position:relative;display:flex;align-items:center;gap:12px;min-height:48px;padding:0 8px;margin:0 -8px;border-radius:var(--ui-r-sm);cursor:pointer;font-size:var(--ui-fs-md)}
.sr-check:hover{background:var(--ui-tint)}
.sr-check .uk-status{font-size:13px}
.sr-check__t{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sr-box{flex:none;display:grid;place-items:center;width:22px;height:22px;border-radius:6px;border:2px solid var(--ui-line-strong);background:var(--ui-surface);color:transparent;transition:background-color var(--ui-dur-press),border-color var(--ui-dur-press)}
.sr-box .lab-icon{width:16px;height:16px;stroke-width:2.6}
.sr-check:has(input:checked) .sr-box{background:var(--ui-inverse);border-color:var(--ui-inverse);color:var(--ui-on-inverse)}
.sr-check:has(input:focus-visible),.sr-chip:has(input:focus-visible),.sr-radio:has(input:focus-visible){outline:3px solid var(--ui-focus);outline-offset:2px}
.sr-n{margin-left:auto;color:var(--ui-muted);font-size:var(--ui-fs-sm);font-variant-numeric:tabular-nums}
.sr-more-hoods{margin:4px 0 0 -8px}
.sr-chips{display:flex;flex-wrap:wrap;gap:8px}
.sr-chip{position:relative;display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 14px;border:1px solid var(--ui-line-strong);border-radius:var(--ui-r-pill);background:var(--ui-surface);color:var(--ui-text);font-size:var(--ui-fs-sm);font-weight:600;cursor:pointer;transition:background-color var(--ui-dur-ui),color var(--ui-dur-ui),border-color var(--ui-dur-ui)}
.sr-chip:hover{border-color:var(--ui-text)}
.sr-chip .sr-n{margin-left:0;font-weight:400}
.sr-chip:has(input:checked){background:var(--ui-inverse);border-color:var(--ui-inverse);color:var(--ui-on-inverse)}
.sr-chip:has(input:checked) .sr-n{color:inherit}
.sr-chip__ph{flex:none;width:30px;height:30px;margin-left:-8px;border-radius:50%;overflow:hidden;background:var(--ui-surface-2)}
.sr-radio{position:relative;display:flex;align-items:center;gap:12px;min-height:60px;padding:6px 8px;margin:0 -8px;border-radius:var(--ui-r-sm);cursor:pointer}
.sr-radio:hover{background:var(--ui-tint)}
.sr-radio__t{display:grid;flex:1 1 auto;min-width:0}
.sr-radio__t b{font-weight:600;font-size:var(--ui-fs-md);line-height:22px}
.sr-radio__t small{color:var(--ui-muted);font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm)}
.sr-box--radio{border-radius:50%}
.sr-radio:has(input:checked) .sr-box--radio{border-color:var(--ui-inverse);background:radial-gradient(circle,var(--ui-inverse) 0 5px,var(--ui-surface) 5.5px)}
.sr-rv{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 10px}
.sr-rv b{font-family:var(--ui-font-head);font-size:var(--ui-fs-xl);line-height:var(--ui-lh-xl);font-variant-numeric:tabular-nums}
.sr-rv span{color:var(--ui-muted);font-size:var(--ui-fs-sm)}
.sr-hist{display:block;width:100%;height:44px;margin-top:10px}
.sr-hist rect{fill:var(--ui-line-strong);transition:fill var(--ui-dur-ui)}
.sr-hist rect.on{fill:color-mix(in srgb,var(--ui-text) 82%,transparent)}
.sr-range{position:relative;height:44px;margin-top:-6px}
.sr-track{position:absolute;left:12px;right:12px;top:20px;height:4px;border-radius:2px;background:var(--ui-surface-2);box-shadow:inset 0 0 0 1px var(--ui-line)}
.sr-track i{position:absolute;top:0;bottom:0;left:var(--a);right:calc(100% - var(--b));border-radius:2px;background:var(--ui-text)}
.sr-range input{position:absolute;inset:0;width:100%;height:44px;margin:0;background:none;-webkit-appearance:none;appearance:none;pointer-events:none}
.sr-range input::-webkit-slider-runnable-track{height:44px;background:none}
.sr-range input::-moz-range-track{background:none}
.sr-range input::-webkit-slider-thumb{-webkit-appearance:none;pointer-events:auto;width:24px;height:24px;margin-top:10px;border-radius:50%;background:var(--ui-surface);border:2px solid var(--ui-text);box-shadow:var(--ui-shadow-1);cursor:grab}
.sr-range input::-moz-range-thumb{pointer-events:auto;width:20px;height:20px;border-radius:50%;background:var(--ui-surface);border:2px solid var(--ui-text);cursor:grab}
.sr-range input:focus-visible{outline:none}
.sr-range input:focus-visible::-webkit-slider-thumb{box-shadow:0 0 0 2px var(--ui-surface),0 0 0 5px var(--ui-focus)}
.sr-ends{display:flex;justify-content:space-between;margin-top:-4px;color:var(--ui-muted);font-size:12px;line-height:16px}
.sr-presets{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-top:14px}
.sr-presets .uk-chip{justify-content:center;height:40px;padding:0 6px}
`;

  UI.register({
    id: "search",
    screen: "search",
    name: "Search + filters",
    note: "Food-delivery style search: suggestions as you type (recent searches, restaurants with their dated result, neighborhoods, cuisines), filter pills that open popovers (desktop) or a bottom sheet (phone), Sort, and results as cards or rows that re-order smoothly. Try typing \"pho\", pressing a pill, or a filter with no matches.",
    mount(root, ctx) {
      K.css("search", CSS);
      const mobile = ctx.isMobile;
      const ALL = K.data.places();
      const DIST = new Map(ALL.map((p) => [p.id, K.data.miles(p)]));
      const HOODS = K.data.neighborhoods();
      const GROUPS = K.data.cuisineGroups;
      const groupLabel = (id) => (GROUPS.find((g) => g.id === id) || { label: id }).label;
      const norm = (s) => String(s).toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
      const HAY = new Map(ALL.map((p) => [p.id, norm([p.name, p.neighborhood, A.cuisineOf(p), groupLabel(K.data.cuisineGroup(p)), A.address(p).street].join(" "))]));
      const since = (days) => A.iso(new Date(A.now.getTime() - days * DAY));
      const plural = (n, one, many) => n + " " + (n === 1 ? one : many || one + "s");

      const F = { q: "", results: new Set(), lo: 0, hi: 100, hoods: new Set(), cuisines: new Set(), within: 0, sort: "near", only: null };
      // "See all" from a Home row: that row's list as a removable context (title + chip), inside the tab you came from
      const preset = ctx.params && ctx.params.preset && K.data.preset ? K.data.preset(ctx.params.preset) : null;
      if (preset) { F.only = new Set(preset.ids); if (preset.sort) F.sort = preset.sort; }
      let tokens = [];
      const PAGE = mobile ? 10 : 12;
      let limit = PAGE, loading = true;

      /* ---------------------------------------------------------------- filtering */
      function match(p, skip, tk) {
        if (F.only && !F.only.has(p.id)) return false;
        const tt = tk || tokens;
        if (tt.length) { const hay = HAY.get(p.id); for (const t of tt) if (hay.indexOf(t) === -1) return false; }
        if (skip !== "result" && F.results.size && !F.results.has(p.result)) return false;
        if (skip !== "risk" && (p.risk < F.lo || p.risk > F.hi)) return false;
        if (skip !== "hood" && F.hoods.size && !F.hoods.has(p.neighborhood)) return false;
        if (skip !== "cuisine" && F.cuisines.size && !F.cuisines.has(K.data.cuisineGroup(p))) return false;
        if (skip !== "within" && F.within && p.inspected < since(F.within)) return false;
        return true;
      }
      const pool = (skip) => ALL.filter((p) => match(p, skip));
      const dist = (p) => DIST.get(p.id);
      function results() {
        const out = pool(null);
        if (F.sort === "risk") out.sort((a, b) => a.risk - b.risk || dist(a) - dist(b));
        else if (F.sort === "recent") out.sort((a, b) => b.inspected.localeCompare(a.inspected) || dist(a) - dist(b));
        else out.sort((a, b) => dist(a) - dist(b));
        return out;
      }
      const isOn = (f) => (f === "result" ? F.results.size > 0 : f === "risk" ? F.lo > 0 || F.hi < 100 : f === "hood" ? F.hoods.size > 0 : f === "cuisine" ? F.cuisines.size > 0 : F.within > 0);
      const activeFacets = () => FACETS.map((f) => f.id).filter(isOn);
      function clearFacet(f) {
        if (f === "result") F.results.clear();
        else if (f === "risk") { F.lo = 0; F.hi = 100; }
        else if (f === "hood") F.hoods.clear();
        else if (f === "cuisine") F.cuisines.clear();
        else if (f === "within") F.within = 0;
      }
      function pillText(f) {
        const list = (set, label) => { const a = Array.from(set); return a.length === 1 ? label(a[0]) : label(a[0]) + " +" + (a.length - 1); };
        if (f === "result") return F.results.size === 0 ? "Result" : F.results.size === 1 ? RESULTS.find((r) => F.results.has(r[0]))[1] : "Result · " + F.results.size;
        if (f === "risk") return !isOn("risk") ? "Risk" : F.lo === 0 ? "Risk under " + (F.hi + 1) : "Risk " + F.lo + "–" + F.hi;
        if (f === "hood") return F.hoods.size ? list(F.hoods, (x) => x) : "Neighborhood";
        if (f === "cuisine") return F.cuisines.size ? list(F.cuisines, groupLabel) : "Cuisine";
        return F.within ? WITHIN.find((w) => w.id === F.within).label : "Inspected";
      }
      const sortOf = () => SORTS.find((s) => s.id === F.sort);

      /* ---------------------------------------------------------------- shell + layout */
      const app = K.app(root, ctx, { active: "search", searchOpts: { placeholder: "Search restaurants, cuisines, neighborhoods", label: "Search restaurants, cuisines, neighborhoods", onSubmit: (q) => submitQuery(q) } });
      const main = app.main;
      const form = mobile
        ? K.searchField(ctx, { placeholder: "Name, cuisine or neighborhood", label: "Search restaurants, cuisines, neighborhoods", onSubmit: (q) => submitQuery(q) })
        : app.top.querySelector("form.uk-search");
      const input = form.input;
      const qClear = K.iconButton({ icon: "close", label: "Clear search text", class: "sr-qclear" });
      qClear.hidden = true;
      form.append(qClear);

      const title = h("h2", { class: "sr-title" }, "Search");
      const countH = h("h3", { class: "sr-count" });
      const list = h("ul", { class: mobile ? "sr-rows" : "sr-grid", role: "list" });
      const skel = h("ul", { class: mobile ? "sr-rows" : "sr-grid", "aria-hidden": "true" },
        Array.from({ length: mobile ? 6 : 8 }, () => h("li", null, K.skeleton.card({ layout: mobile ? "row" : "tile" }))));
      const busy = h("p", { class: "sr-only" }, "Loading kitchens");
      const empty = h("div", { class: "sr-empty", hidden: true });
      const moreLine = h("p", { class: "sr-more__t" });
      const moreBtn = K.button({ label: "Show more kitchens", variant: "secondary", onClick: () => showMore() });
      const more = h("div", { class: "sr-more", hidden: true }, moreLine, moreBtn);
      const resultsEl = h("div", { class: "sr-results" }, countH, busy, skel, list, empty, more);

      // pills (+ Sort, + Clear all)
      const pills = {};
      function pill(id, icon, chevron) {
        const b = h("button", { type: "button", class: "uk-pill sr-pill", "data-facet": id }, icon ? K.icon(icon) : null, h("span", { class: "sr-pill__t" }),
          id === "all" ? h("span", { class: "sr-pill__n", hidden: true, "aria-hidden": "true" }) : null,
          chevron ? K.icon("chevron-down", { class: "uk-pill__chev" }) : null);
        if (mobile) { b.setAttribute("aria-haspopup", "dialog"); b.setAttribute("aria-expanded", "false"); }
        pills[id] = b;
        return b;
      }
      pill("all", "sliders", false);
      FACETS.forEach((f) => pill(f.id, null, true));
      pill("sort", null, true);
      const clearAllBtn = h("button", { type: "button", class: "sr-clear", hidden: true, onclick: () => { clearAll(); pills.all.focus({ preventScroll: true }); } }, "Clear all");

      let bar = null, pillRow = null, sugHost = null, body = null, cancelBtn = null;
      if (mobile) {
        cancelBtn = h("button", { type: "button", class: "sr-cancel", hidden: true }, "Cancel");
        pillRow = K.chipRow(ctx, { label: "Filters and sort", class: "sr-mpills", children: [pills.all, pills.sort, FACETS.map((f) => pills[f.id])] });
        bar = h("div", { class: "sr-mbar" }, h("div", { class: "sr-qrow" }, form, cancelBtn), pillRow);
        sugHost = h("div");
        body = h("div", { class: "sr-body" }, resultsEl, K.credit());
        main.append(
          h("div", { class: "sr-mhead" }, title, K.iconButton({ icon: "bell", label: "Alerts", href: ctx.href("following"), badge: ctx })),
          bar, sugHost, body);
      } else {
        bar = h("div", { class: "sr-bar", role: "group", "aria-label": "Filters and sort" },
          pills.all, h("span", { class: "sr-bar__sep", "aria-hidden": "true" }), FACETS.map((f) => pills[f.id]), clearAllBtn,
          h("div", { class: "sr-bar__end" }, pills.sort));
        main.append(
          h("div", { class: "sr-head" }, title, h("p", { class: "sr-sub" }, "Find a kitchen by name, cuisine or neighborhood. City results as of " + K.data.asOfLabel + ".")),
          bar, resultsEl, K.credit());
      }
      // focus never hides under the sticky bars (WCAG 2.4.11)
      ctx.scroller.style.scrollPaddingTop = mobile ? "150px" : "156px";
      ctx.signal.addEventListener("abort", () => { ctx.scroller.style.scrollPaddingTop = ""; });

      /* ---------------------------------------------------------------- facet controls */
      const mounted = new Set();   // facet UIs currently in a popover/sheet: synced on every change
      const showBtns = new Set();  // "Show 48 kitchens" buttons
      const fieldset = (f, single, ...kids) => h("fieldset", { class: "sr-fs" },
        h("legend", { class: single ? "sr-only" : "sr-legend" }, f.title), f.help ? h("p", { class: "sr-help" }, f.help) : null, ...kids);
      function box(type) { return h("span", { class: "sr-box" + (type === "radio" ? " sr-box--radio" : ""), "aria-hidden": "true" }, type === "radio" ? null : K.icon("check")); }
      const countSpan = () => h("span", { class: "sr-n" });
      const setCount = (el, n) => el.replaceChildren(String(n), h("span", { class: "sr-only" }, n === 1 ? " kitchen" : " kitchens"));
      function input_(type, name, onChange) { const i = h("input", { type, name, class: "sr-hide" }); i.addEventListener("change", () => onChange(i.checked)); return i; }

      const UIS = {
        result(single) {
          const f = FACETS[0], name = ctx.uid("res");
          const rows = RESULTS.map(([k]) => {
            const n = countSpan();
            const inp = input_("checkbox", name, (on) => { on ? F.results.add(k) : F.results.delete(k); change(); });
            return { k, n, inp, el: h("label", { class: "sr-check" }, inp, box("checkbox"), K.status(k, null, { size: "sm" }), n) };
          });
          return { el: fieldset(f, single, h("div", { class: "sr-checks" }, rows.map((r) => r.el))),
            sync() { const base = pool("result"); rows.forEach((r) => { r.inp.checked = F.results.has(r.k); setCount(r.n, base.filter((p) => p.result === r.k).length); }); } };
        },
        risk(single) {
          const f = FACETS[1];
          const val = h("b"), word = h("span");
          const svg = h("svg:svg", { class: "sr-hist", viewBox: "0 0 100 40", preserveAspectRatio: "none", "aria-hidden": "true" });
          const bars = Array.from({ length: 20 }, (_, i) => { const r = h("svg:rect", { x: String(i * 5 + 0.6), width: "3.8", y: "40", height: "0", rx: "0.8" }); svg.append(r); return r; });
          const lo = h("input", { type: "range", min: "0", max: "100", step: "1", "aria-label": "Lowest risk estimate" });
          const hi = h("input", { type: "range", min: "0", max: "100", step: "1", "aria-label": "Highest risk estimate" });
          const track = h("span", { class: "sr-track", "aria-hidden": "true" }, h("i"));
          const presets = PRESETS.map((p) => K.chip({ label: p.label, onClick: () => { F.lo = p.lo; F.hi = p.hi; change(); } }));
          let t = 0;
          const onRange = (which) => () => {
            let a = +lo.value, b = +hi.value;
            if (which === "lo" && a > b) a = b;
            if (which === "hi" && b < a) b = a;
            F.lo = a; F.hi = b;
            lo.style.zIndex = which === "lo" ? "2" : "1";
            mounted.forEach((u) => u.sync());
            clearTimeout(t);
            t = setTimeout(() => { if (!ctx.signal.aborted) change(); }, 220);
          };
          lo.addEventListener("input", onRange("lo"));
          hi.addEventListener("input", onRange("hi"));
          ctx.signal.addEventListener("abort", () => clearTimeout(t));
          const el = fieldset(f, single,
            h("p", { class: "sr-rv", "aria-live": "off" }, val, word), svg,
            h("div", { class: "sr-range" }, track, lo, hi),
            h("p", { class: "sr-ends", "aria-hidden": "true" }, h("span", null, "0 · lower is better"), h("span", null, "100")),
            h("div", { class: "sr-presets", role: "group", "aria-label": "Quick ranges" }, presets));
          return { el, sync() {
            const base = pool("risk"), bins = new Array(20).fill(0);
            base.forEach((p) => { bins[Math.min(19, Math.floor(p.risk / 5))]++; });
            const max = Math.max(1, ...bins);
            bars.forEach((r, i) => { const v = bins[i] ? Math.max(2, (bins[i] / max) * 38) : 0; r.setAttribute("y", String(40 - v)); r.setAttribute("height", String(v)); r.classList.toggle("on", i * 5 + 4 >= F.lo && i * 5 <= F.hi); });
            lo.value = String(F.lo); hi.value = String(F.hi);
            track.style.setProperty("--a", F.lo + "%"); track.style.setProperty("--b", F.hi + "%");
            val.textContent = F.lo + "–" + F.hi;
            const a = A.band(F.lo).word, b = A.band(F.hi).word;
            word.textContent = !isOn("risk") ? "Any estimate · " + plural(base.length, "kitchen") : (a === b ? a : a + " to " + b.toLowerCase()) + " · " + plural(base.filter((p) => p.risk >= F.lo && p.risk <= F.hi).length, "kitchen");
            lo.setAttribute("aria-valuetext", F.lo + ", " + a.toLowerCase());
            hi.setAttribute("aria-valuetext", F.hi + ", " + b.toLowerCase());
            presets.forEach((c, i) => c.setAttribute("aria-pressed", String(PRESETS[i].lo === F.lo && PRESETS[i].hi === F.hi)));
          } };
        },
        hood(single) {
          const f = FACETS[2], name = ctx.uid("hood");
          let all = false;
          const rows = HOODS.map((n) => {
            const c = countSpan();
            const inp = input_("checkbox", name, (on) => { on ? F.hoods.add(n.id) : F.hoods.delete(n.id); change(); });
            return { id: n.id, c, inp, el: h("label", { class: "sr-check" }, inp, box("checkbox"), h("span", { class: "sr-check__t" }, n.label), c) };
          });
          const wrap = h("div", { class: "sr-checks" });
          const more = K.button({ label: "", variant: "tertiary", size: "sm", class: "sr-more-hoods", onClick: () => { all = !all; paint(); } });
          function paint() {
            wrap.replaceChildren(...rows.filter((r, i) => all || i < 6 || F.hoods.has(r.id)).map((r) => r.el));
            more.querySelector("span").textContent = all ? "Show fewer" : "Show all " + rows.length + " neighborhoods";
            more.setAttribute("aria-expanded", String(all));
          }
          paint();
          return { el: fieldset(f, single, wrap, more),
            sync() { const base = pool("hood"); rows.forEach((r) => { r.inp.checked = F.hoods.has(r.id); setCount(r.c, base.filter((p) => p.neighborhood === r.id).length); }); } };
        },
        cuisine(single) {
          const f = FACETS[3], name = ctx.uid("cui");
          const chips = GROUPS.map((g) => {
            const c = countSpan();
            const inp = input_("checkbox", name, (on) => { on ? F.cuisines.add(g.id) : F.cuisines.delete(g.id); change(); });
            return { id: g.id, c, inp, el: h("label", { class: "sr-chip" }, inp, h("span", { class: "sr-chip__ph", "aria-hidden": "true" }, K.photo(K.groupPhotoId(g.id), { sizes: "30px" })), h("span", null, g.label), c) };
          });
          return { el: fieldset(f, single, h("div", { class: "sr-chips" }, chips.map((x) => x.el))),
            sync() { const base = pool("cuisine"); chips.forEach((x) => { x.inp.checked = F.cuisines.has(x.id); setCount(x.c, base.filter((p) => K.data.cuisineGroup(p) === x.id).length); }); } };
        },
        within(single) {
          const f = FACETS[4], name = ctx.uid("within");
          const chips = WITHIN.map((w) => {
            const c = countSpan();
            const inp = input_("radio", name, (on) => { if (on) { F.within = w.id; change(); } });
            return { id: w.id, c, inp, el: h("label", { class: "sr-chip" }, inp, h("span", null, w.label), c) };
          });
          return { el: fieldset(f, single, h("div", { class: "sr-chips" }, chips.map((x) => x.el))),
            sync() { const base = pool("within"); chips.forEach((x) => { x.inp.checked = F.within === x.id; setCount(x.c, x.id ? base.filter((p) => p.inspected >= since(x.id)).length : base.length); }); } };
        },
        sort(single, onPick) {
          const name = ctx.uid("sort");
          const rows = SORTS.map((s) => {
            const inp = input_("radio", name, (on) => { if (on && F.sort !== s.id) { F.sort = s.id; change(); } });
            const el = h("label", { class: "sr-radio" }, inp, h("span", { class: "sr-radio__t" }, h("b", null, s.label), h("small", null, s.id === "near" ? "Closest to " + K.data.here.area + " first" : s.line)), box("radio"));
            el.addEventListener("click", (e) => { if (e.detail > 0 && onPick) setTimeout(onPick, 120); }); // pointer picks close; keys keep it open
            return { id: s.id, inp, el };
          });
          return { el: h("fieldset", { class: "sr-fs" }, h("legend", { class: "sr-only" }, "Sort by"), h("div", { class: "sr-checks" }, rows.map((r) => r.el))),
            sync() { rows.forEach((r) => { r.inp.checked = F.sort === r.id; }); } };
        },
      };
      function mountUI(id, single, onPick) { const u = UIS[id](single, onPick); u.sync(); mounted.add(u); return u; }
      function showButton(close) {
        const b = K.button({ label: "", variant: "primary", size: mobile ? "lg" : "sm", onClick: close });
        showBtns.add(b);
        paintShow(b);
        return b;
      }
      function paintShow(b) { const n = pool(null).length; b.querySelector("span").textContent = n ? "Show " + plural(n, "kitchen") : "No matches"; }

      /* desktop: one popover per pill; "All filters" opens the side panel. Phone: every pill opens the bottom sheet. */
      const sheet = O.sheet(ctx, app.el, { onClose: () => { mounted.clear(); showBtns.clear(); Object.values(pills).forEach((p) => { if (mobile || p === pills.all) p.setAttribute("aria-expanded", "false"); }); } });
      sheet.el.classList.add("sr-sheet");
      function openSheet(kind, from) {
        mounted.clear(); showBtns.clear();
        const close = () => sheet.close(true);
        if (kind === "sort") {
          sheet.setTitle("Sort by");
          sheet.body.replaceChildren(mountUI("sort", true, close).el);
          sheet.foot.replaceChildren();
        } else if (kind === "all") {
          sheet.setTitle(mobile ? "Filters" : "All filters");
          sheet.body.replaceChildren(h("div", { class: "sr-all" }, FACETS.map((f) => mountUI(f.id, false).el)));
          sheet.foot.replaceChildren(K.button({ label: "Clear all", variant: "tertiary", onClick: () => clearAll() }), showButton(close));
        } else {
          const f = FACETS.find((x) => x.id === kind);
          sheet.setTitle(f.title);
          sheet.body.replaceChildren(mountUI(kind, true).el);
          sheet.foot.replaceChildren(K.button({ label: "Clear", variant: "tertiary", onClick: () => { clearFacet(kind); change(); } }), showButton(close));
        }
        from.setAttribute("aria-expanded", "true");
        sheet.open(from);
      }
      const pops = [];
      if (mobile) {
        Object.keys(pills).forEach((id) => pills[id].addEventListener("click", () => openSheet(id, pills[id])));
      } else {
        pills.all.setAttribute("aria-haspopup", "dialog");
        pills.all.setAttribute("aria-expanded", "false");
        pills.all.addEventListener("click", () => { pops.forEach((p) => p.close(false)); openSheet("all", pills.all); });
        FACETS.concat([{ id: "sort", title: "Sort by" }]).forEach((f) => {
          let ui = null, shown = null;
          const pop = O.popover(ctx, pills[f.id], bar, {
            title: f.title,
            width: f.id === "cuisine" ? 400 : f.id === "sort" ? 340 : 360,
            onOpen() {
              pops.forEach((p) => { if (p !== pop) p.close(false); });
              ui = mountUI(f.id, true, f.id === "sort" ? () => pop.close(true) : null);
              pop.body.replaceChildren(ui.el);
              if (f.id === "sort") pop.foot.replaceChildren();
              else { shown = showButton(() => pop.close(true)); pop.foot.replaceChildren(K.button({ label: "Clear", variant: "tertiary", size: "sm", onClick: () => { clearFacet(f.id); change(); } }), shown); }
            },
            onClose() { if (ui) mounted.delete(ui); if (shown) showBtns.delete(shown); ui = shown = null; },
          });
          pops.push(pop);
        });
      }

      /* ---------------------------------------------------------------- results */
      const cards = new Map();
      function cardLi(p) {
        let li = cards.get(p.id);
        if (!li) { li = h("li", { class: "sr-item", "data-id": p.id }, K.storeCard(ctx, p, { heading: 4, layout: mobile ? "row" : "tile", meta: [K.data.distanceLabel(p), p.neighborhood, A.cuisineOf(p)] })); cards.set(p.id, li); }
        return li;
      }
      if (preset) {
        const chip = h("button", { type: "button", class: "uk-chip sr-preset", "aria-pressed": "true", "aria-label": "Showing " + preset.title + ". Remove to search every kitchen" },
          h("span", null, preset.title), K.icon("close"));
        chip.addEventListener("click", () => { F.only = null; chip.remove(); paintTitle(); change(); (pills.all || input).focus({ preventScroll: true }); });
        (mobile ? pillRow : bar).prepend(chip);
      }
      function paintPills() {
        const n = activeFacets().length;
        const allT = pills.all.querySelector(".sr-pill__t"), allN = pills.all.querySelector(".sr-pill__n");
        allT.textContent = mobile ? "Filters" : "All filters";
        allN.textContent = String(n); allN.hidden = !n;
        pills.all.classList.toggle("is-on", n > 0);
        pills.all.setAttribute("aria-label", (mobile ? "Filters" : "All filters") + (n ? ", " + n + " on" : ""));
        FACETS.forEach((f) => {
          const on = isOn(f.id), t = pillText(f.id);
          pills[f.id].querySelector(".sr-pill__t").textContent = t;
          pills[f.id].classList.toggle("is-on", on);
          pills[f.id].setAttribute("aria-label", f.pill + " filter" + (on ? ": " + t : ""));
        });
        pills.sort.querySelector(".sr-pill__t").textContent = mobile ? sortOf().label : "Sort: " + sortOf().label;
        pills.sort.setAttribute("aria-label", "Sort: " + sortOf().label);
        clearAllBtn.hidden = n < 1;
      }
      function paintTitle() {
        title.textContent = !mobile && F.q ? "Results for “" + F.q + "”" : F.only && preset ? preset.title : "Search";
      }
      function paintEmpty() {
        const on = activeFacets();
        const desc = on.map(pillText).join(", ");
        const nearest = HOODS.filter((n) => !F.hoods.has(n.id)).slice(0, 2);
        const tryChip = (label, apply) => K.chip({ label, onClick: () => { setQ(""); FACETS.forEach((f) => clearFacet(f.id)); apply(); change(); } });
        empty.replaceChildren(
          h("span", { class: "sr-empty__ic", "aria-hidden": "true" }, K.icon("search")),
          h("h4", { class: "sr-empty__t" }, F.q ? "No kitchens match “" + F.q + "”" : "No kitchens match these filters"),
          h("p", { class: "sr-empty__b" }, (desc ? "Filters on: " + desc + ". " : "") + (F.q ? "Check the spelling, or try a neighborhood or a cuisine." : "Widen the risk range or the time window, or clear a filter.")),
          h("div", { class: "sr-empty__acts" },
            on.length ? K.button({ label: "Clear filters", variant: "primary", onClick: () => { clearAll(); focusTop(); } }) : null,
            F.q ? K.button({ label: "Clear search", variant: "secondary", onClick: () => { submitQuery(""); input.focus({ preventScroll: true }); } }) : null),
          h("div", { class: "sr-empty__try" }, h("span", null, "Try"),
            nearest.map((n) => tryChip(n.label, () => F.hoods.add(n.id))),
            tryChip("Pizza", () => F.cuisines.add("pizza"))));
      }
      const focusTop = () => pills.all.focus({ preventScroll: true });

      function render(anim) {
        const res = loading ? [] : results();
        const vis = res.slice(0, limit);
        countH.replaceChildren(h("span", null, loading ? "Searching…" : plural(res.length, "kitchen")),
          h("span", { class: "sr-count__s" }, loading ? "" : "· " + (F.q ? "for “" + F.q + "” · " : "") + sortOf().short));
        resultsEl.setAttribute("aria-busy", String(loading));
        busy.hidden = !loading;
        skel.hidden = !loading;
        list.hidden = loading || !res.length;
        empty.hidden = loading || res.length > 0;
        if (!loading && !res.length) paintEmpty();
        more.hidden = loading || res.length <= limit;
        moreLine.textContent = "Showing " + vis.length + " of " + res.length;
        const mutate = () => list.replaceChildren(...vis.map(cardLi));
        if (anim && !loading) O.flip(ctx, list, mutate); else mutate();
        paintPills();
        paintTitle();
        mounted.forEach((u) => u.sync());
        showBtns.forEach(paintShow);
        ctx.setUrl(urlOf());
        return res;
      }
      function urlOf() {
        const s = (x) => norm(x).replace(/[^a-z0-9]+/g, "-");
        const parts = [];
        if (F.q) parts.push("q=" + encodeURIComponent(F.q));
        if (F.results.size) parts.push("result=" + Array.from(F.results).join(","));
        if (isOn("risk")) parts.push("risk=" + F.lo + "-" + F.hi);
        if (F.hoods.size) parts.push("hood=" + Array.from(F.hoods).map(s).join(","));
        if (F.cuisines.size) parts.push("cuisine=" + Array.from(F.cuisines).join(","));
        if (F.within) parts.push("inspected=" + F.within + "d");
        if (F.sort !== "near") parts.push("sort=" + F.sort);
        return "/search" + (parts.length ? "?" + parts.join("&") : "");
      }
      let annT = 0;
      function announce(res) {
        clearTimeout(annT);
        annT = setTimeout(() => {
          if (ctx.signal.aborted) return;
          const n = res.length, on = activeFacets().length;
          app.announce(n ? plural(n, "kitchen") + (n === 1 ? " matches" : " match") + (F.q ? " “" + F.q + "”" : "") + (on ? " with " + plural(on, "filter") : "") + ", " + sortOf().short + "."
            : "No kitchens match" + (F.q ? " “" + F.q + "”" : " these filters") + ". Clear filters to see more.");
        }, 500);
      }
      ctx.signal.addEventListener("abort", () => clearTimeout(annT));

      /* keep the results in view when a change happens far down the list */
      function toResults() {
        const sc = ctx.scroller, s = O.scale(ctx);
        const top = (countH.getBoundingClientRect().top - sc.getBoundingClientRect().top) / s + sc.scrollTop - (mobile ? 132 : 150);
        if (sc.scrollTop > top + 4) sc.scrollTop = Math.max(0, top);
      }
      // filter / sort changes are a short simulated fetch too: skeleton rows + the desktop progress bar (shell)
      function change() {
        limit = PAGE;
        if (!loading) toResults();
        first = false;
        load(UI.loadMs ? UI.loadMs() : 400);
      }
      function clearAll() { FACETS.forEach((f) => clearFacet(f.id)); change(); }
      function showMore() {
        const first = limit;
        limit += PAGE;
        render(true);
        const li = list.children[first];
        const link = li && li.querySelector(".uk-card__link");
        if (link) link.focus();
      }

      /* loading: a short simulated fetch (first paint, and after each submitted search) */
      let loadT = 0, first = true;
      let loadDone = null;
      function load(delay) {
        loading = true;
        limit = PAGE;
        render(false);
        if (UI.kit && UI.kit.skeleton.sync) requestAnimationFrame(() => UI.kit.skeleton.sync(skel));
        clearTimeout(loadT);
        if (!loadDone && ctx.progress) loadDone = ctx.progress.start(document.activeElement && ctx.page && ctx.page.contains(document.activeElement) ? document.activeElement : null);
        loadT = setTimeout(() => {
          if (loadDone) { loadDone(); loadDone = null; }
          if (ctx.signal.aborted) return;
          loading = false;
          const res = render(true);
          if (!first) announce(res);
          first = false;
        }, delay);
      }
      ctx.signal.addEventListener("abort", () => { clearTimeout(loadT); if (loadDone) { loadDone(); loadDone = null; } });

      /* ---------------------------------------------------------------- search field + suggestions */
      const lbId = ctx.uid("sug");
      input.setAttribute("role", "combobox");
      input.setAttribute("aria-autocomplete", "list");
      input.setAttribute("aria-expanded", "false");
      input.setAttribute("aria-controls", lbId);
      const listbox = h("div", { class: "sr-sug__lb", role: "listbox", id: lbId, "aria-label": "Search suggestions" });
      const sugFoot = h("div", { class: "sr-sug__foot", hidden: true });
      const sug = h("div", { class: "sr-sug " + (mobile ? "sr-sug--inline" : "sr-sug--drop"), hidden: true }, listbox, sugFoot);
      if (mobile) sugHost.append(sug); else form.append(sug);
      sug.addEventListener("pointerdown", (e) => { if (!e.target.closest("button")) e.preventDefault(); });
      let sugOpen = false, opts = [], active = -1, suppress = false;

      function setQ(v) { F.q = v.trim(); tokens = norm(F.q).split(/\s+/).filter(Boolean); input.value = F.q; qClear.hidden = !input.value; }
      function submitQuery(q) {
        q = String(q || "").trim();
        if (q) addRecent({ kind: "q", value: q.toLowerCase(), label: q });
        setQ(q);
        closeSug();
        load(380);
      }
      function pickFilter(kind, v) {
        addRecent({ kind, value: v, label: kind === "hood" ? v : groupLabel(v) });
        setQ("");
        FACETS.forEach((f) => clearFacet(f.id));
        (kind === "hood" ? F.hoods : F.cuisines).add(v);
        closeSug();
        load(300);
      }
      function choose(kind, v) {
        if (kind === "query") return submitQuery(v);
        if (kind === "hood" || kind === "cuisine") return pickFilter(kind, v);
        if (kind === "place") { addRecent({ kind: "place", value: v.id, label: v.name }); closeSug(); ctx.go("restaurant", { place: v }); return; }
        if (kind === "recent") {
          if (v.kind === "q") return submitQuery(v.label);
          if (v.kind === "place") { const p = A.place(v.value); if (p) return choose("place", p); }
          return pickFilter(v.kind, v.value);
        }
      }
      const disc = (icon) => h("span", { class: "sr-sug__disc", "aria-hidden": "true" }, K.icon(icon));
      const txt = (main, line) => h("span", { class: "sr-sug__txt" }, h("span", { class: "sr-sug__main" }, main), line ? h("span", { class: "sr-sug__line" }, line) : null);
      function hl(text, t) {
        const i = norm(text).indexOf(t);
        if (!t || i < 0) return text;
        return [text.slice(0, i), h("b", null, text.slice(i, i + t.length)), text.slice(i + t.length)];
      }
      function option(kind, v, kids, cls) {
        const item = { kind, v };
        item.el = h("div", { class: "sr-sug__opt" + (cls ? " " + cls : ""), role: "option", id: lbId + "-" + opts.length, "aria-selected": "false" }, kids);
        item.el.addEventListener("click", () => choose(kind, v));
        item.el.addEventListener("pointermove", () => { const i = opts.indexOf(item); if (i !== active) setActive(i, false); });
        opts.push(item);
        return item.el;
      }
      const group = (label, items, cls) => h("div", { class: "sr-sug__grp" + (cls ? " " + cls : ""), role: "group", "aria-label": label },
        h("div", { class: "sr-sug__h", "aria-hidden": "true" }, label), h("div", { class: "sr-sug__items" }, items));

      function paintSug() {
        opts = []; active = -1;
        input.removeAttribute("aria-activedescendant");
        const q = input.value.trim(), t = norm(q);
        const kids = [];
        if (!t) {
          const rec = getRecents();
          if (rec.length) kids.push(group("Recent searches", rec.map((r) => option("recent", r, [disc("history"), txt(r.label, r.kind === "hood" ? "Neighborhood" : r.kind === "cuisine" ? "Cuisine" : r.kind === "place" ? "Restaurant" : null)]))));
          kids.push(group("Cuisines", GROUPS.map((g) => option("cuisine", g.id, [h("span", { class: "sr-sug__ph", "aria-hidden": "true" }, K.photo(K.groupPhotoId(g.id), { sizes: "56px" })), h("span", null, g.label)], "sr-sug__tile")), "sr-sug__grp--tiles"));
          kids.push(group("Neighborhoods near you", HOODS.slice(0, 4).map((n) => option("hood", n.id, [disc("pin"), txt(n.label, plural(n.count, "kitchen"))]))));
        } else {
          const toks = t.split(/\s+/).filter(Boolean);
          const n = ALL.filter((p) => match(p, null, toks)).length;
          kids.push(option("query", q, [disc("search"), txt(["Search for “", h("b", null, q), "”"], plural(n, "kitchen"))]));
          const rank = (p) => { const nm = norm(p.name); return nm.startsWith(t) ? 0 : nm.split(" ").some((w) => w.startsWith(t)) ? 1 : nm.indexOf(t) !== -1 ? 2 : 9; };
          const places = ALL.map((p) => [p, rank(p)]).filter((x) => x[1] < 9).sort((a, b) => a[1] - b[1] || dist(a[0]) - dist(b[0])).slice(0, 5).map((x) => x[0]);
          if (places.length) kids.push(group("Restaurants", places.map((p) => option("place", p, [
            disc("store"),
            txt(hl(p.name, t), [p.neighborhood, A.cuisineOf(p), K.data.distanceLabel(p)].join(" · ")),
            h("span", { class: "sr-sug__end" }, K.status(p.result, p.inspected, { size: "sm" }))], "sr-sug__opt--place"))));
          const hoods = HOODS.filter((x) => norm(x.label).indexOf(t) !== -1).sort((a, b) => norm(b.label).startsWith(t) - norm(a.label).startsWith(t)).slice(0, 3);
          if (hoods.length) kids.push(group("Neighborhoods", hoods.map((x) => option("hood", x.id, [disc("pin"), txt(hl(x.label, t), plural(x.count, "kitchen"))]))));
          const cuis = GROUPS.filter((g) => norm(g.label).indexOf(t) !== -1 || g.has.some((c) => norm(c).startsWith(t))).slice(0, 3);
          if (cuis.length) kids.push(group("Cuisines", cuis.map((g) => option("cuisine", g.id, [disc("utensils"), txt(hl(g.label, t), plural(ALL.filter((p) => K.data.cuisineGroup(p) === g.id).length, "kitchen"))]))));
        }
        listbox.replaceChildren(...kids);
        const showClear = !t && getRecents().length > 0;
        sugFoot.replaceChildren(showClear ? K.button({ label: "Clear recent searches", variant: "tertiary", size: "sm", onClick: () => { recents = []; paintSug(); input.focus({ preventScroll: true }); app.announce("Recent searches cleared."); } }) : null);
        sugFoot.hidden = !showClear;
      }
      function ensureVisible(el) {
        const sc = mobile ? ctx.scroller : sug, s = O.scale(ctx);
        const r = el.getBoundingClientRect(), c = sc.getBoundingClientRect();
        const padTop = mobile ? bar.offsetHeight * s + 8 : 8, padBot = mobile ? 90 * s : 8;
        if (r.top < c.top + padTop) sc.scrollTop -= (c.top + padTop - r.top) / s;
        else if (r.bottom > c.bottom - padBot) sc.scrollTop += (r.bottom - (c.bottom - padBot)) / s;
      }
      function setActive(i, scroll) {
        if (opts[active]) { opts[active].el.classList.remove("is-active"); opts[active].el.setAttribute("aria-selected", "false"); }
        active = i;
        const o = opts[i];
        if (!o) { input.removeAttribute("aria-activedescendant"); return; }
        o.el.classList.add("is-active");
        o.el.setAttribute("aria-selected", "true");
        input.setAttribute("aria-activedescendant", o.el.id);
        if (scroll) ensureVisible(o.el);
      }
      function openSug() {
        paintSug();
        if (sugOpen) return;
        sugOpen = true;
        sug.hidden = false;
        input.setAttribute("aria-expanded", "true");
        if (mobile) {
          cancelBtn.hidden = false;
          pillRow.hidden = true;
          body.hidden = true;
          bar.classList.add("is-open");
          const sc = ctx.scroller, s = O.scale(ctx);
          const top = (bar.getBoundingClientRect().top - sc.getBoundingClientRect().top) / s + sc.scrollTop;
          if (sc.scrollTop > top) sc.scrollTop = top;
        } else pops.forEach((p) => p.close(false));
      }
      function closeSug() {
        if (!sugOpen) return;
        sugOpen = false;
        setActive(-1);
        sug.hidden = true;
        input.setAttribute("aria-expanded", "false");
        if (mobile) { cancelBtn.hidden = true; pillRow.hidden = false; body.hidden = false; bar.classList.remove("is-open"); }
      }
      input.addEventListener("focus", () => { if (!suppress) openSug(); suppress = false; });
      input.addEventListener("click", () => { if (!sugOpen) openSug(); });
      input.addEventListener("input", () => { qClear.hidden = !input.value; openSug(); });
      input.addEventListener("keydown", (e) => {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          if (!sugOpen) openSug();
          const n = opts.length;
          if (!n) return;
          let i = active + (e.key === "ArrowDown" ? 1 : -1);
          if (i >= n) i = 0;
          if (i < 0) i = n - 1;
          setActive(i, true);
        } else if (e.key === "Enter") {
          e.preventDefault();
          if (sugOpen && opts[active]) choose(opts[active].kind, opts[active].v);
          else submitQuery(input.value);
        } else if (e.key === "Escape") {
          if (sugOpen) { e.preventDefault(); closeSug(); }
          else if (input.value || F.q) { e.preventDefault(); submitQuery(""); }
        }
      });
      const zone = mobile ? [bar, sug] : [form];
      const inZone = (el) => !!el && zone.some((z) => z.contains(el));
      (mobile ? bar : form).addEventListener("focusout", (e) => { if (!inZone(e.relatedTarget)) closeSug(); });
      sug.addEventListener("focusout", (e) => { if (!inZone(e.relatedTarget)) closeSug(); });
      ctx.frame.addEventListener("pointerdown", (e) => { if (sugOpen && !inZone(e.target) && !mobile) closeSug(); }, { signal: ctx.signal });
      qClear.addEventListener("click", () => {
        const had = !!F.q;
        setQ("");
        input.focus({ preventScroll: true });
        openSug();
        if (had) load(250);
      });
      if (cancelBtn) cancelBtn.addEventListener("click", () => { input.value = F.q; qClear.hidden = !input.value; closeSug(); suppress = true; input.focus({ preventScroll: true }); });

      // first paint at once: the shell's skeleton covers a first visit and a revisit is instant; the in-page skeleton is
      // for submitted searches and filter / sort changes
      loading = false;
      render(false);
      first = false;
      return { destroy() { clearTimeout(loadT); clearTimeout(annT); } };
    },
  });
})();
