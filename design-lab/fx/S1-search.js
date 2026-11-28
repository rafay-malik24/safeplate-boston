/* S1 Search + filters · app screen. The search field is the page's headline; filters sit in a sticky
   rail on desktop and in a bottom sheet on phones (one DOM, two layouts). Filters: latest result
   (with live counts), risk range (dual slider over a histogram of the matching kitchens), neighborhood,
   cuisine, last inspected (any / 12 / 6 / 3 months). Results: list or grid, each row a link to the
   detail screen (S2) with its dated status sticker, risk estimate on a 0–100 ruler and violation
   count; sort by best match / lowest risk / most recent / name. Every change re-orders the rows with
   a FLIP on the Vitra curve from effect 21 (1000 ms, cubic-bezier(0.42, 0, 0.21, 1); arrivals settle
   on cubic-bezier(0.19, 1, 0.22, 1)); transform + opacity only. The count is announced politely
   (debounced). States: results, loading (skeleton, aria-busy), no matches (+ clear filters).
   Names come from the canonical roster (LAB.mock.places). Reduced motion: instant. */
(function () {
  "use strict";
  const h = LAB.h;
  const MOVE = 1.0, SETTLE = 0.6, PAGE = 20;
  const SORTS = [["best", "Best match"], ["risk", "Lowest risk first"], ["recent", "Most recently inspected"], ["name", "Name, A to Z"]];
  const RECENCY = [[0, "Any time"], [12, "Last 12 months"], [6, "Last 6 months"], [3, "Last 3 months"]];
  const RESULTS = [["pass", "Pass"], ["conditional", "Conditional"], ["fail", "Fail"]];
  const DEFAULT_HOODS = ["Charlestown", "Mission Hill"]; // first frame: a neutral-named conditional, then a fail further down (never a cuisine-coded name alone)
  const STATES = [{ id: "results", label: "Results" }, { id: "loading", label: "Loading" }, { id: "empty", label: "No matches" }];
  let seq = 0;

  const CSS = `
.s1{--rail:284px;padding:28px 0 56px}
.s1-head{display:grid;gap:12px;padding-bottom:24px;border-bottom:1px solid var(--line)}
.s1-kicker{display:flex;flex-wrap:wrap;gap:4px 16px;justify-content:space-between}
.s1-kicker .lab-label:first-child{color:var(--ink)}
.s1-q{position:relative;display:flex;align-items:center;gap:14px;min-height:72px;padding:0 8px 0 20px;border:1px solid var(--line-strong);border-radius:20px;background:var(--surface);transition:border-color .2s}
.s1-q:focus-within{border-color:var(--lime);outline:3px solid var(--focus);outline-offset:3px}
.s1-q>.lab-icon{width:26px;height:26px;color:var(--muted);flex:none}
.s1-q input{flex:1 1 auto;min-width:0;height:70px;border:0;background:none;outline:none;color:var(--ink);font-family:var(--font-display);font-weight:var(--display-weight);letter-spacing:var(--display-tracking);font-stretch:var(--display-stretch);font-variation-settings:var(--display-variation);font-size:clamp(26px,3.1cqw,40px)}
.s1-q input::placeholder{color:var(--muted);opacity:1}
.s1-q input::-webkit-search-cancel-button{-webkit-appearance:none;appearance:none}
.s1-qclear{flex:none}
.s1-body{display:grid;grid-template-columns:var(--rail) minmax(0,1fr);gap:clamp(24px,3.4cqw,48px);align-items:start;padding-top:24px}
.s1-rail{position:sticky;top:calc(var(--app-top) + 20px);max-height:calc(var(--stage-h) - var(--app-top) - 40px);overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:var(--line-strong) transparent;padding-right:6px}
.s1-fhead{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:44px}
.s1-fhead h4{font-size:18px;font-weight:700}
.s1-fclose,.s1-ffoot,.s1-fbtn,.s1-scrim{display:none}
.s1-fs{margin:0;padding:18px 0 20px;border:0;border-top:1px solid var(--line);min-width:0}
.s1-fs legend{float:left;width:100%;padding:0;margin-bottom:12px;font-size:14px;font-weight:700}
.s1-fs legend+*{clear:both}
.s1-chips{display:flex;flex-wrap:wrap;gap:6px}
.s1-chip{position:relative;display:inline-flex;align-items:center;gap:7px;min-height:44px;padding:0 14px;border:1px solid var(--line-strong);border-radius:999px;font-size:14px;font-weight:600;cursor:pointer;user-select:none;transition:background-color .2s,color .2s,border-color .2s}
.s1-chip:hover{border-color:var(--lime)}
.s1-chip input{position:absolute;opacity:0;width:1px;height:1px;pointer-events:none}
.s1-chip .lab-icon{width:17px;height:17px}
.s1-chip .s1-n{font-family:var(--font-mono);font-size:12px;font-weight:400;color:var(--muted)}
.s1-chip:has(input:checked){background:var(--lime);border-color:var(--lime);color:var(--on-lime)}
.s1-chip:has(input:checked) .s1-n{color:inherit}
.s1-chip:has(input:focus-visible),.s1-check:has(input:focus-visible){outline:3px solid var(--focus);outline-offset:2px}
.s1-chip--zero:not(:has(input:checked)){color:var(--muted)}
.s1-checks{list-style:none;margin:0;padding:0;display:grid}
.s1-check{position:relative;display:flex;align-items:center;gap:12px;min-height:44px;padding:0 4px;border-radius:10px;cursor:pointer;font-size:14.5px}
.s1-check:hover{background:var(--surface)}
.s1-check input{position:absolute;opacity:0;width:1px;height:1px}
.s1-box{display:grid;place-items:center;flex:none;width:22px;height:22px;border-radius:6px;border:1.5px solid var(--line-strong);color:transparent}
.s1-box .lab-icon{width:15px;height:15px}
.s1-check:has(input:checked) .s1-box{background:var(--lime);border-color:var(--lime);color:var(--on-lime)}
.s1-check .s1-n{margin-left:auto;font-family:var(--font-mono);font-size:12px;color:var(--muted)}
.s1-more{margin-top:4px}
.s1-rv{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin:-4px 0 10px}
.s1-rv b{font-family:var(--font-mono);font-weight:400;font-size:20px;font-variant-numeric:tabular-nums}
.s1-hist{display:block;width:100%;height:52px;overflow:visible}
.s1-hist rect{fill:var(--line-strong);transition:fill .3s}
.s1-hist rect.on{fill:var(--lime)}
.s1-range{position:relative;height:44px;margin-top:-6px}
.s1-track{position:absolute;left:11px;right:11px;top:20px;height:4px;border-radius:2px;background:var(--surface-2)}
.s1-track i{position:absolute;top:0;bottom:0;left:var(--a);right:calc(100% - var(--b));background:var(--lime);border-radius:2px}
.s1-range input{position:absolute;inset:0;width:100%;height:44px;margin:0;background:none;appearance:none;-webkit-appearance:none;pointer-events:none}
.s1-range input::-webkit-slider-runnable-track{height:44px;background:none}
.s1-range input::-moz-range-track{background:none}
.s1-range input::-webkit-slider-thumb{-webkit-appearance:none;pointer-events:auto;width:22px;height:22px;margin-top:11px;border-radius:50%;background:var(--bg);border:3px solid var(--lime);cursor:grab}
.s1-range input::-moz-range-thumb{pointer-events:auto;width:16px;height:16px;border-radius:50%;background:var(--bg);border:3px solid var(--lime);cursor:grab}
.s1-range input:focus-visible{outline:none}
.s1-range input:focus-visible::-webkit-slider-thumb{box-shadow:0 0 0 3px var(--bg),0 0 0 6px var(--focus)}
.s1-ends{display:flex;justify-content:space-between;margin-top:-2px}
.s1-seg{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.s1-seg .s1-chip{justify-content:center}
.s1-results{min-width:0}
.s1-bar{display:flex;flex-wrap:wrap;align-items:center;gap:10px 16px;min-height:44px}
.s1-count{margin:0 auto 0 0;font-size:15px;color:var(--muted)}
.s1-count b{font-family:var(--font-display);font-weight:var(--display-weight);letter-spacing:var(--display-tracking);font-stretch:var(--display-stretch);color:var(--ink);font-size:26px;font-variant-numeric:tabular-nums;margin-right:6px}
.s1-sort{display:inline-flex;align-items:center;gap:10px}
.s1-view{display:inline-flex;padding:3px;gap:2px;border:1px solid var(--line-strong);border-radius:999px}
.s1-view button{min-height:38px;min-width:44px;padding:0 14px;border:0;border-radius:999px;background:none;color:var(--muted);font-size:14px;font-weight:650;cursor:pointer;display:inline-flex;align-items:center;gap:6px}
.s1-view button .lab-icon{width:16px;height:16px}
.s1-view button[aria-pressed="true"]{background:var(--surface-2);color:var(--ink)}
.s1-active{list-style:none;margin:14px 0 0;padding:0;display:flex;flex-wrap:wrap;align-items:center;gap:6px}
.s1-active:empty{display:none}
.s1-tag{display:inline-flex;align-items:center;gap:2px;min-height:36px;padding:0 4px 0 14px;border-radius:999px;background:var(--surface-2);font-size:13.5px;font-weight:600}
.s1-tag button{display:grid;place-items:center;width:36px;height:36px;margin:-4px -2px -4px 0;padding:0;border:0;border-radius:50%;background:none;color:var(--ink);cursor:pointer}
.s1-tag button::after{content:"";position:absolute;inset:-4px}
.s1-tag button{position:relative}
.s1-tag button:hover{background:var(--surface)}
.s1-tag .lab-icon{width:15px;height:15px}
.s1-cols{display:grid;grid-template-columns:var(--cols);gap:16px;padding:22px 12px 10px;border-bottom:1px solid var(--line-strong)}
.s1-cols span:last-child{grid-column:span 2}
.s1{--cols:minmax(0,2.3fr) 196px minmax(150px,1.1fr) 118px 44px}
.s1-list{list-style:none;margin:0;padding:0;position:relative}
.s1-row{position:relative;display:grid;grid-template-columns:var(--cols);grid-template-areas:"name res risk viol fol";align-items:center;gap:6px 16px;min-height:84px;padding:12px;border-bottom:1px solid var(--line);will-change:transform}
.s1-row:hover{background:var(--surface)}
.s1-row:focus-within{background:var(--surface)}
.s1-name{grid-area:name;display:grid;gap:4px;min-width:0}
.s1-name h5{font-size:18px;font-weight:700;line-height:1.2}
.s1-link{text-decoration:none}
.s1-link::after{content:"";position:absolute;inset:0;z-index:1}
.s1-link:hover{text-decoration:underline;text-underline-offset:4px;text-decoration-thickness:1px}
.s1-link:focus-visible{outline:none}
.s1-link:focus-visible::after{outline:3px solid var(--focus);outline-offset:-3px;border-radius:10px}
.s1-meta{color:var(--muted);font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.s1-res{grid-area:res}
.s1-risk{grid-area:risk;display:grid;grid-template-columns:auto 1fr;align-items:baseline;gap:4px 8px}
.s1-risk b{font-family:var(--font-mono);font-weight:400;font-size:20px;font-variant-numeric:tabular-nums;line-height:1}
.s1-risk .s1-band{font-size:13px;color:var(--muted);white-space:nowrap}
.s1-ruler{grid-column:1/-1;position:relative;height:4px;margin-top:4px;border-radius:2px;background:var(--surface-2);max-width:150px}
.s1-ruler i{position:absolute;top:-3px;left:var(--v);width:10px;height:10px;margin-left:-5px;border-radius:50%;background:var(--lime);box-shadow:0 0 0 2px var(--bg)}
.s1-row:hover .s1-ruler i,.s1-row:focus-within .s1-ruler i{box-shadow:0 0 0 2px var(--surface)}
.s1-viol{grid-area:viol;font-size:13.5px;color:var(--muted);line-height:1.35}
.s1-viol b{display:block;font-weight:650;color:var(--ink);font-size:14px}
.s1-fol{grid-area:fol;position:relative;z-index:2;justify-self:end}
.s1-list.is-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px;padding-top:18px}
.s1-list.is-grid .s1-row{grid-template-columns:minmax(0,1fr) auto;grid-template-areas:"name fol" "res res" "risk viol";align-items:end;gap:14px 12px;min-height:0;padding:18px;border:1px solid var(--line);border-radius:16px}
.s1-list.is-grid .s1-row:hover{border-color:var(--line-strong)}
.s1-list.is-grid .s1-name{align-self:start}
.s1-list.is-grid .s1-risk b{font-family:var(--font-display);font-weight:var(--display-weight);letter-spacing:var(--display-tracking);font-size:44px;line-height:.85}
.s1-list.is-grid .s1-viol{text-align:right}
.s1-list.is-grid .s1-link:focus-visible::after{border-radius:16px}
.s1-results.is-grid .s1-cols{display:none}
.s1-pager{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;padding:22px 12px 0}
.s1-pager[hidden]{display:none}
.s1-empty{display:grid;justify-items:start;gap:12px;padding:56px 12px 40px;max-width:560px}
.s1-empty[hidden]{display:none}
.s1-empty .s1-ring{display:grid;place-items:center;width:56px;height:56px;border-radius:50%;border:1px solid var(--line-strong);margin-bottom:6px}
.s1-empty .s1-ring .lab-icon{width:24px;height:24px}
.s1-empty h5{font-family:var(--font-display);font-weight:var(--display-weight);letter-spacing:var(--display-tracking);font-stretch:var(--display-stretch);font-size:clamp(24px,2.4cqw,32px);line-height:1.1;overflow-wrap:anywhere}
.s1-empty p{margin:0;color:var(--muted);max-width:46ch}
.s1-empty div{display:flex;flex-wrap:wrap;gap:8px;margin-top:6px}
.s1-skel{list-style:none;margin:0;padding:0}
.s1-skel[hidden]{display:none}
.s1-skel li{display:grid;grid-template-columns:var(--cols);align-items:center;gap:16px;min-height:84px;padding:12px;border-bottom:1px solid var(--line)}
.s1-skel i{display:block;height:12px;border-radius:6px;background:var(--surface-2);animation:s1-pulse 1.4s ease-in-out infinite}
.s1-skel i.t{height:18px;width:70%;margin-bottom:8px}
.s1-skel i.s{width:84%;height:26px;border-radius:999px}
.s1-skel i.c{width:44px;height:44px;border-radius:50%}
.s1.is-reduced .s1-skel i{animation:none}
@keyframes s1-pulse{50%{opacity:.45}}
@container (max-width: 999px){
  .s1{--rail:240px;--cols:minmax(0,2fr) 180px minmax(120px,1fr) 44px}
  .s1-viol,.s1-cols span:nth-child(4){display:none}
  .s1-row{grid-template-areas:"name res risk fol"}
  .s1-list.is-grid .s1-viol{display:block}
}
@container (max-width: 699px){
  .s1{padding:16px 0 32px}
  .s1-head{gap:10px;padding-bottom:16px}
  .s1-kicker .lab-label:last-child{display:none}
  .s1-q{min-height:56px;padding-left:14px;border-radius:16px}
  .s1-q input{height:54px;font-size:clamp(18px,5.8cqw,22px)}
  .s1-q>.lab-icon{width:22px;height:22px}
  .s1-body{display:block;padding-top:14px}
  .s1-bar{gap:8px}
  .s1-count{flex:1 0 100%;order:-1}
  .s1-count span{display:none}
  .s1-fbtn{display:inline-flex}
  .s1-sort{flex:1 1 auto}
  .s1-sort .lab-label{display:none}
  .s1-sort select{width:100%}
  .s1-view{display:none}
  .s1-cols{display:none}
  .s1-row{grid-template-columns:minmax(0,1fr) auto;grid-template-areas:"name fol" "res risk";gap:10px 10px;min-height:0;padding:14px 4px}
  .s1-viol{display:none}
  .s1-name h5{font-size:17px}
  .s1-risk{justify-self:end;display:flex;flex-wrap:wrap;justify-content:flex-end;align-items:baseline;gap:4px 6px;width:96px}
  .s1-risk .s1-ruler{flex:0 0 100%}
  .s1-ruler{width:84px}
  .s1-list.is-grid{display:block;padding-top:0}
  .s1-list.is-grid .s1-row{grid-template-columns:minmax(0,1fr) auto;grid-template-areas:"name fol" "res risk";padding:14px 4px;border:0;border-bottom:1px solid var(--line);border-radius:0}
  .s1-list.is-grid .s1-risk b{font-family:var(--font-mono);font-weight:400;font-size:20px;line-height:1}
  .s1-skel li{grid-template-columns:minmax(0,1fr) 44px;padding:14px 4px}
  .s1-skel li i:nth-child(3),.s1-skel li i:nth-child(4){display:none}
  .s1-pager{padding:18px 4px 0}
  .s1-empty{padding:36px 4px 24px}
  /* the rail becomes a bottom sheet */
  .s1-scrim{display:block;position:fixed;z-index:40;inset:0;background:color-mix(in srgb,var(--bg) 72%,transparent);opacity:0;visibility:hidden;transition:opacity .3s,visibility 0s linear .3s}
  .s1-rail{position:fixed;z-index:41;left:0;right:0;bottom:0;top:auto;max-height:calc(var(--stage-h) - 40px);display:flex;flex-direction:column;padding:0;overflow:hidden;border-radius:20px 20px 0 0;border-top:1px solid var(--line-strong);background:var(--bg);transform:translateY(102%);visibility:hidden;transition:transform .55s var(--settle),visibility 0s linear .55s}
  .s1-fhead{flex:none;padding:10px 8px 6px 20px;border-bottom:1px solid var(--line)}
  .s1-fclose{display:grid}
  .s1-fbody{flex:1 1 auto;min-height:0;overflow:auto;overscroll-behavior:contain;padding:0 20px 8px}
  .s1-fbody .s1-fs:first-child{border-top:0}
  .s1-ffoot{display:flex;gap:8px;flex:none;padding:12px 16px 16px;border-top:1px solid var(--line)}
  .s1-ffoot .app-btn--primary{flex:1 1 auto}
  .s1.is-sheet .s1-rail{transform:none;visibility:visible;transition:transform .55s var(--settle),visibility 0s}
  .s1.is-sheet .s1-scrim{opacity:1;visibility:visible;transition:opacity .3s,visibility 0s}
  .s1.is-reduced .s1-rail,.s1.is-reduced .s1-scrim{transition:none}
}
`;

  LAB.register({
    id: "S1",
    slug: "search",
    name: "Search + filters",
    category: "screen",
    idea: 2,
    url: "/search",
    summary: "Search by name, street or license no.; filter by result, risk range, neighborhood, cuisine and last inspection; sort; list or grid. Rows re-order on the Vitra curve from 21; phones get a filter sheet.",
    states: STATES,
    mount(root, ctx) {
      const reduced = ctx.reducedMotion;
      const A = LAB.app;
      const uid = "s1-" + ++seq;
      const ALL = A.places();
      const HOODS = Array.from(new Set(ALL.map((p) => p.neighborhood))).sort();
      const cutoff = (months) => A.iso(new Date(A.now.getTime() - months * 30.44 * 86400000));

      const F = { q: "", results: new Set(), hoods: new Set(DEFAULT_HOODS), lo: 0, hi: 100, cuisines: new Set(), recency: 12, sort: "best", view: "list", limit: PAGE };

      const shell = A.shell(root, ctx, { active: "search" });
      const wrap = h("div", { class: "s1" + (reduced ? " is-reduced" : "") }, h("style", null, CSS));
      shell.main.append(wrap);

      /* ---------- search field ---------- */
      const q = h("input", { id: uid + "-q", type: "search", placeholder: "Name, street or license no.", autocomplete: "off", spellcheck: "false", enterkeyhint: "search" });
      const qClear = h("button", { type: "button", class: "app-ib s1-qclear", "aria-label": "Clear search", hidden: true }, LAB.icon("close"));
      const head = h("div", { class: "s1-head" },
        h("h3", { class: "sr-only" }, "Search kitchens"),
        h("div", { class: "s1-kicker" },
          h("label", { class: "lab-label", for: uid + "-q" }, "Search " + ALL.length + " Boston kitchens"),
          h("span", { class: "lab-label" }, "City data as of " + LAB.copy.asOf)),
        h("form", { class: "s1-q", role: "search", onsubmit: (e) => { e.preventDefault(); q.blur(); } }, LAB.icon("search"), q, qClear));

      /* ---------- filters (rail on desktop, sheet on phones) ---------- */
      const chip = (type, name, value, label, icon) => {
        const input = h("input", { type, name, value });
        const n = h("span", { class: "s1-n" });
        const el = h("label", { class: "s1-chip" }, input, icon ? LAB.icon(icon) : null, h("span", null, label), n);
        return { el, input, n, value };
      };
      const resultChips = RESULTS.map(([k, label]) => chip("checkbox", uid + "-res", k, label, k));
      const cuisineChips = A.CUISINE_GROUPS.map((g) => chip("checkbox", uid + "-cui", g.id, g.label));
      const recencyChips = RECENCY.map(([m, label]) => chip("radio", uid + "-rec", String(m), label));
      const hoodRows = HOODS.map((name) => {
        const input = h("input", { type: "checkbox", value: name });
        const n = h("span", { class: "s1-n" });
        const li = h("li", null, h("label", { class: "s1-check" }, input, h("span", { class: "s1-box", "aria-hidden": "true" }, LAB.icon("check")), h("span", null, name), n));
        return { li, input, n, name, count: 0 };
      });
      let hoodsOpen = false;
      const hoodList = h("ul", { class: "s1-checks", id: uid + "-hoods" });
      const hoodMore = h("button", { type: "button", class: "app-btn app-btn--text s1-more", "aria-expanded": "false", "aria-controls": uid + "-hoods" });

      // risk: histogram + two sliders
      const hist = h("svg:svg", { class: "s1-hist", viewBox: "0 0 100 40", preserveAspectRatio: "none", "aria-hidden": "true" });
      const bars = [];
      for (let i = 0; i < 20; i++) { const r = h("svg:rect", { x: String(i * 5 + 0.5), width: "4", y: "40", height: "0", rx: "0.8" }); bars.push(r); hist.append(r); }
      const loIn = h("input", { type: "range", min: "0", max: "100", step: "1", value: "0", "aria-label": "Lowest risk estimate" });
      const hiIn = h("input", { type: "range", min: "0", max: "100", step: "1", value: "100", "aria-label": "Highest risk estimate" });
      const track = h("div", { class: "s1-track", "aria-hidden": "true" }, h("i"));
      const rv = h("b"), rvWord = h("span", { class: "lab-label" });

      const fs = (legend, ...kids) => h("fieldset", { class: "s1-fs" }, h("legend", null, legend), ...kids);
      const fClear = h("button", { type: "button", class: "app-btn app-btn--text" }, "Clear all");
      const fClose = h("button", { type: "button", class: "app-ib s1-fclose", "aria-label": "Close filters" }, LAB.icon("close"));
      const applyBtn = h("button", { type: "button", class: "app-btn app-btn--primary" });
      const rail = h("aside", { class: "s1-rail", id: uid + "-filters", "aria-labelledby": uid + "-fh", "data-lenis-prevent": "" },
        h("div", { class: "s1-fhead" }, h("h4", { id: uid + "-fh" }, "Filters"), h("span", { style: { marginLeft: "auto" } }, fClear), fClose),
        h("div", { class: "s1-fbody" },
          fs("Latest result", h("div", { class: "s1-chips" }, resultChips.map((c) => c.el))),
          fs("Risk estimate",
            h("div", { class: "s1-rv" }, rv, rvWord),
            hist,
            h("div", { class: "s1-range" }, track, loIn, hiIn),
            h("div", { class: "s1-ends lab-label", "aria-hidden": "true" }, h("span", null, "0 · lower is better"), h("span", null, "100"))),
          fs("Neighborhood", hoodList, hoodMore),
          fs("Cuisine", h("div", { class: "s1-chips" }, cuisineChips.map((c) => c.el))),
          fs("Last inspected", h("div", { class: "s1-seg" }, recencyChips.map((c) => c.el)))),
        h("div", { class: "s1-ffoot" }, applyBtn));
      const scrim = h("div", { class: "s1-scrim", "aria-hidden": "true" });

      /* ---------- results ---------- */
      const countVis = h("p", { class: "s1-count", "aria-hidden": "true" });
      const live = h("p", { class: "sr-only", role: "status", "aria-atomic": "true" });
      const fBtnCount = h("span", { class: "app-count" });
      const fBtn = h("button", { type: "button", class: "app-btn s1-fbtn", "aria-expanded": "false", "aria-controls": uid + "-filters" }, LAB.icon("filter"), "Filters ", fBtnCount, h("span", { class: "sr-only" }, " on"));
      const sortSel = h("select", { class: "app-select", id: uid + "-sort", "aria-label": "Sort by" }, SORTS.map(([v, l]) => h("option", { value: v }, l)));
      const viewBtns = [["list", "List", "list"], ["grid", "Grid", "chart"]].map(([v, l]) => h("button", { type: "button", "aria-pressed": String(v === "list"), "data-view": v }, l));
      const active = h("ul", { class: "s1-active", "aria-label": "Active filters" });
      const cols = h("div", { class: "s1-cols lab-label", "aria-hidden": "true" }, h("span", null, "Kitchen"), h("span", null, "Latest City result"), h("span", null, "Risk estimate"), h("span", null, "Latest visit"), h("span"));
      const list = h("ul", { class: "s1-list", "aria-label": "Kitchens", "aria-describedby": uid + "-sortnote" });
      const sortNote = h("span", { class: "sr-only", id: uid + "-sortnote" });
      const skel = h("ul", { class: "s1-skel", "aria-hidden": "true", hidden: true },
        Array.from({ length: 6 }, () => h("li", null, h("span", null, h("i", { class: "t" }), h("i", { style: { width: "48%" } })), h("i", { class: "s" }), h("i", { style: { width: "60%" } }), h("i", { style: { width: "70%" } }), h("i", { class: "c" }))));
      const emptyTitle = h("h5"), emptyLine = h("p");
      const empty = h("div", { class: "s1-empty", hidden: true },
        h("span", { class: "s1-ring", "aria-hidden": "true" }, LAB.icon("search")),
        emptyTitle, emptyLine,
        h("div", null,
          h("button", { type: "button", class: "app-btn app-btn--primary", onclick: () => { clearFilters(); } }, "Clear filters"),
          h("button", { type: "button", class: "app-btn", onclick: () => { setQuery(""); q.focus(); } }, "Clear search")));
      const pagerText = h("span", { class: "lab-label" });
      const moreBtn = h("button", { type: "button", class: "app-btn" }, LAB.icon("plus"), "Show 20 more");
      const pager = h("div", { class: "s1-pager" }, pagerText, moreBtn);
      const results = h("section", { class: "s1-results", "aria-labelledby": uid + "-rh" },
        h("h4", { class: "sr-only", id: uid + "-rh" }, "Results"),
        h("div", { class: "s1-bar" }, countVis, fBtn,
          h("label", { class: "s1-sort", for: uid + "-sort" }, h("span", { class: "lab-label" }, "Sort"), sortSel),
          h("div", { class: "s1-view", role: "group", "aria-label": "Show results as" }, viewBtns)),
        active, cols, sortNote, list, skel, empty, pager, live);
      wrap.append(head, h("div", { class: "s1-body" }, rail, results), scrim);

      /* ---------- filtering ---------- */
      const lower = (s) => s.toLowerCase();
      const hay = new Map(ALL.map((p) => { const a = A.address(p); return [p.id, lower([p.name, a.street, p.neighborhood, p.id, A.cuisineOf(p)].join(" "))]; }));
      function pass(p, skip) {
        if (F.q && hay.get(p.id).indexOf(lower(F.q.trim())) === -1) return false;
        if (skip !== "results" && F.results.size && !F.results.has(p.result)) return false;
        if (skip !== "hoods" && F.hoods.size && !F.hoods.has(p.neighborhood)) return false;
        if (skip !== "risk" && (p.risk < F.lo || p.risk > F.hi)) return false;
        if (skip !== "cuisines" && F.cuisines.size && !F.cuisines.has(A.cuisineGroup(p))) return false;
        if (skip !== "recency" && F.recency && p.inspected < cutoff(F.recency)) return false;
        return true;
      }
      function relevance(p) {
        const t = lower(F.q.trim());
        if (!t) return 0;
        const n = lower(p.name);
        return n.startsWith(t) ? 0 : n.split(" ").some((w) => w.startsWith(t)) ? 1 : n.indexOf(t) !== -1 ? 2 : 3;
      }
      function compute() {
        const out = ALL.filter((p) => pass(p));
        const recent = (a, b) => b.inspected.localeCompare(a.inspected) || a.name.localeCompare(b.name);
        if (F.sort === "best") out.sort((a, b) => relevance(a) - relevance(b) || recent(a, b));
        else if (F.sort === "risk") out.sort((a, b) => a.risk - b.risk || a.name.localeCompare(b.name));
        else if (F.sort === "recent") out.sort(recent);
        else out.sort((a, b) => a.name.localeCompare(b.name));
        return out;
      }

      /* ---------- rows ---------- */
      const rows = new Map();
      function rowOf(p) {
        let li = rows.get(p.id);
        if (li) return li;
        const a = A.address(p), band = A.band(p.risk);
        const link = h("a", { class: "s1-link", href: "#eS2", onclick: () => A.open(p) }, p.name);
        li = h("li", { class: "s1-row", "data-id": p.id },
          h("div", { class: "s1-name" }, h("h5", null, link), h("p", { class: "s1-meta" }, a.street + " · " + p.neighborhood + " · " + A.cuisineOf(p))),
          h("div", { class: "s1-res" }, h("span", { class: "sr-only" }, "Latest City result: "), LAB.status(p.result, p.inspected, { size: "sm" })),
          h("div", { class: "s1-risk" },
            h("b", null, h("span", { class: "sr-only" }, "Risk estimate "), String(p.risk)),
            h("span", { class: "s1-band" }, h("span", { class: "sr-only" }, " out of 100, "), band.word),
            h("span", { class: "s1-ruler", "aria-hidden": "true" }, h("i", { style: { "--v": p.risk + "%" } }))),
          h("p", { class: "s1-viol" }, h("b", null, p.violations ? p.violations + (p.violations === 1 ? " violation" : " violations") : "No violations"), p.violations ? (p.critical ? p.critical + " critical" : "none critical") : "recorded"),
          h("div", { class: "s1-fol" }, A.followButton(p, { class: "app-follow--icon", signal: ctx.signal })));
        rows.set(p.id, li);
        return li;
      }

      /* FLIP: rows glide from where they are (even mid-glide) to their new slot; arrivals settle in */
      let moving = [];
      function flip(mutate, animate) {
        const before = new Map();
        if (animate) list.querySelectorAll(".s1-row").forEach((li) => { const r = li.getBoundingClientRect(); before.set(li, { x: r.left, y: r.top }); });
        moving.forEach((tw) => tw.kill());
        moving = [];
        const cur = list.querySelectorAll(".s1-row");
        if (cur.length) gsap.set(cur, { clearProps: "transform,opacity" });
        mutate();
        if (!animate) return;
        const lis = Array.from(list.querySelectorAll(".s1-row"));
        const bottom = (results.getBoundingClientRect().bottom + ctx.scroller.clientHeight);
        ctx.add(() => {
          lis.forEach((li) => {
            const b = before.get(li);
            const r = li.getBoundingClientRect();
            if (b) {
              const dx = b.x - r.left, dy = b.y - r.top;
              if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;
              moving.push(gsap.fromTo(li, { x: dx, y: dy }, { x: 0, y: 0, duration: MOVE, ease: "fx-vitra", overwrite: true }));
            } else if (r.top < bottom) {
              moving.push(gsap.fromTo(li, { opacity: 0, scale: 0.97 }, { opacity: 1, scale: 1, duration: SETTLE, delay: 0.18, ease: "fx-settle", overwrite: true }));
            }
          });
        });
      }

      let mode = ctx.state || "results";
      let shown = [];
      function render(animate) {
        const all = compute();
        shown = all.slice(0, F.limit);
        const anim = animate && !reduced && mode === "results";
        flip(() => { list.replaceChildren(...shown.map(rowOf)); }, anim);
        list.classList.toggle("is-grid", F.view === "grid");
        results.classList.toggle("is-grid", F.view === "grid");
        const loading = mode === "loading";
        list.hidden = loading || !all.length;
        cols.hidden = loading || !all.length;
        skel.hidden = !loading;
        results.setAttribute("aria-busy", String(loading));
        empty.hidden = loading || all.length > 0;
        pager.hidden = loading || all.length <= PAGE;
        moreBtn.hidden = shown.length >= all.length;
        pagerText.textContent = "Showing " + shown.length + " of " + all.length;
        const where = F.hoods.size ? Array.from(F.hoods).join(", ") : "all of Boston";
        countVis.replaceChildren(h("b", null, loading ? "–" : String(all.length)), all.length === 1 ? "kitchen" : "kitchens", h("span", null, " · " + where));
        if (!all.length) {
          emptyTitle.textContent = F.q ? "No kitchens match “" + F.q.trim() + "”" : "No kitchens match these filters";
          emptyLine.textContent = (activeList().length ? "With " + activeList().map((x) => x.label).join(", ") + ". " : "") + "Try a street name or a license no., or widen the filters.";
        }
        sortNote.textContent = "Sorted by " + SORTS.find((s) => s[0] === F.sort)[1].toLowerCase() + ".";
        facets(all.length);
        paintActive();
        ctx.setUrl(urlOf());
        announce(loading ? "Loading kitchens." : all.length ? all.length + (all.length === 1 ? " kitchen matches." : " kitchens match.") : "No kitchens match. Clear filters to see more.");
      }
      let liveT = 0;
      function announce(text) { clearTimeout(liveT); liveT = setTimeout(() => { if (!ctx.signal.aborted) live.textContent = text; }, 600); }
      ctx.signal.addEventListener("abort", () => clearTimeout(liveT));

      function urlOf() {
        const s = (x) => lower(x).replace(/[^a-z0-9]+/g, "-");
        const parts = [];
        if (F.q) parts.push("q=" + encodeURIComponent(F.q.trim()));
        if (F.hoods.size) parts.push("hood=" + Array.from(F.hoods).map(s).join("+"));
        if (F.results.size) parts.push("result=" + Array.from(F.results).join("+"));
        if (F.lo > 0 || F.hi < 100) parts.push("risk=" + F.lo + "-" + F.hi);
        if (F.cuisines.size) parts.push("cuisine=" + Array.from(F.cuisines).join("+"));
        if (F.recency) parts.push("inspected=" + F.recency + "mo");
        if (F.sort !== "best") parts.push("sort=" + F.sort);
        return "/search" + (parts.length ? "?" + parts.join("&") : "");
      }

      /* ---------- facet counts, histogram, active chips ---------- */
      function facets(total) {
        const base = (skip) => ALL.filter((p) => pass(p, skip));
        const r = base("results");
        resultChips.forEach((c) => { const n = r.filter((p) => p.result === c.value).length; c.n.textContent = String(n); c.input.checked = F.results.has(c.value); c.el.classList.toggle("s1-chip--zero", !n); });
        const hb = base("hoods");
        hoodRows.forEach((row) => { row.count = hb.filter((p) => p.neighborhood === row.name).length; row.n.textContent = String(row.count); row.input.checked = F.hoods.has(row.name); });
        const ordered = hoodRows.slice().sort((a, b) => (F.hoods.has(b.name) - F.hoods.has(a.name)) || b.count - a.count || a.name.localeCompare(b.name));
        const visible = hoodsOpen ? ordered : ordered.slice(0, Math.max(6, F.hoods.size));
        hoodList.replaceChildren(...visible.map((row) => row.li));
        hoodMore.setAttribute("aria-expanded", String(hoodsOpen));
        hoodMore.textContent = hoodsOpen ? "Show fewer" : "Show all " + HOODS.length + " neighborhoods";
        const cb = base("cuisines");
        cuisineChips.forEach((c) => { const n = cb.filter((p) => A.cuisineGroup(p) === c.value).length; c.n.textContent = String(n); c.input.checked = F.cuisines.has(c.value); c.el.classList.toggle("s1-chip--zero", !n); });
        const rb = base("recency");
        recencyChips.forEach((c) => { const m = +c.value; c.n.textContent = String(m ? rb.filter((p) => p.inspected >= cutoff(m)).length : rb.length); c.input.checked = F.recency === m; });
        // histogram of everything that passes the other filters; bars inside the range are lit
        const rk = base("risk");
        const bins = new Array(20).fill(0);
        rk.forEach((p) => { bins[Math.min(19, Math.floor(p.risk / 5))]++; });
        const max = Math.max(1, ...bins);
        bars.forEach((b, i) => {
          const hgt = bins[i] ? Math.max(1.5, (bins[i] / max) * 38) : 0;
          b.setAttribute("y", String(40 - hgt));
          b.setAttribute("height", String(hgt));
          b.classList.toggle("on", i * 5 + 4 >= F.lo && i * 5 <= F.hi);
        });
        loIn.value = String(F.lo); hiIn.value = String(F.hi);
        track.style.setProperty("--a", F.lo + "%");
        track.style.setProperty("--b", F.hi + "%");
        const any = F.lo === 0 && F.hi === 100;
        rv.textContent = F.lo + " – " + F.hi;
        rvWord.textContent = any ? "Any" : A.band(F.lo).word === A.band(F.hi).word ? A.band(F.lo).word : A.band(F.lo).word + " to " + lower(A.band(F.hi).word);
        loIn.setAttribute("aria-valuetext", F.lo + ", " + A.band(F.lo).word);
        hiIn.setAttribute("aria-valuetext", F.hi + ", " + A.band(F.hi).word);
        applyBtn.textContent = "Show " + total + (total === 1 ? " kitchen" : " kitchens");
        const n = activeList().length;
        fBtnCount.textContent = String(n);
        fBtnCount.hidden = !n;
        fBtn.lastChild.hidden = !n;
      }
      function activeList() {
        const out = [];
        F.results.forEach((k) => out.push({ label: RESULTS.find((r) => r[0] === k)[1], off: () => F.results.delete(k) }));
        if (F.lo > 0 || F.hi < 100) out.push({ label: "Risk " + F.lo + "–" + F.hi, off: () => { F.lo = 0; F.hi = 100; } });
        F.hoods.forEach((n) => out.push({ label: n, off: () => F.hoods.delete(n) }));
        F.cuisines.forEach((c) => out.push({ label: A.CUISINE_GROUPS.find((g) => g.id === c).label, off: () => F.cuisines.delete(c) }));
        if (F.recency) out.push({ label: "Inspected in the last " + F.recency + " months", off: () => { F.recency = 0; } });
        return out;
      }
      function paintActive() {
        const items = activeList();
        active.replaceChildren(...items.map((it) => h("li", { class: "s1-tag" }, it.label,
          h("button", { type: "button", "aria-label": "Remove filter: " + it.label, onclick: (e) => {
            const li = e.currentTarget.closest("li"), next = li.nextElementSibling || li.previousElementSibling;
            const idx = Array.from(active.children).indexOf(li);
            it.off(); change();
            const btns = active.querySelectorAll("button");
            (btns[Math.min(idx, btns.length - 1)] || q).focus({ preventScroll: true });
            void next;
          } }, LAB.icon("close")))),
          items.length > 1 ? h("li", null, h("button", { type: "button", class: "app-btn app-btn--text", onclick: () => { clearFilters(); q.focus({ preventScroll: true }); } }, "Clear all")) : null);
      }

      function change() { F.limit = PAGE; render(true); }
      function clearFilters() { F.results.clear(); F.hoods.clear(); F.cuisines.clear(); F.lo = 0; F.hi = 100; F.recency = 0; change(); }
      let qT = 0;
      function setQuery(v) { q.value = v; F.q = v; qClear.hidden = !v; change(); }

      /* ---------- wiring ---------- */
      q.addEventListener("input", () => { qClear.hidden = !q.value; clearTimeout(qT); qT = setTimeout(() => { F.q = q.value; change(); }, 160); });
      ctx.signal.addEventListener("abort", () => clearTimeout(qT));
      qClear.addEventListener("click", () => { setQuery(""); q.focus(); });
      resultChips.forEach((c) => c.input.addEventListener("change", () => { if (c.input.checked) F.results.add(c.value); else F.results.delete(c.value); change(); }));
      cuisineChips.forEach((c) => c.input.addEventListener("change", () => { if (c.input.checked) F.cuisines.add(c.value); else F.cuisines.delete(c.value); change(); }));
      recencyChips.forEach((c) => c.input.addEventListener("change", () => { if (c.input.checked) { F.recency = +c.value; change(); } }));
      hoodRows.forEach((row) => row.input.addEventListener("change", () => { if (row.input.checked) F.hoods.add(row.name); else F.hoods.delete(row.name); change(); row.input.focus({ preventScroll: true }); }));
      hoodMore.addEventListener("click", () => { hoodsOpen = !hoodsOpen; facets(compute().length); });
      let rT = 0;
      const onRange = (which) => () => {
        let lo = +loIn.value, hi = +hiIn.value;
        if (which === "lo" && lo > hi) lo = hi;
        if (which === "hi" && hi < lo) hi = lo;
        F.lo = lo; F.hi = hi;
        loIn.style.zIndex = which === "lo" ? "2" : "1";
        clearTimeout(rT);
        facets(compute().length);
        rT = setTimeout(change, 220);
      };
      loIn.addEventListener("input", onRange("lo"));
      hiIn.addEventListener("input", onRange("hi"));
      ctx.signal.addEventListener("abort", () => clearTimeout(rT));
      sortSel.addEventListener("change", () => { F.sort = sortSel.value; render(true); });
      viewBtns.forEach((b) => b.addEventListener("click", () => {
        F.view = b.dataset.view;
        viewBtns.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        render(false);
        if (!reduced) ctx.add(() => gsap.fromTo(list.querySelectorAll(".s1-row"), { opacity: 0 }, { opacity: 1, duration: 0.35, ease: "power1.out", stagger: 0.012 }));
      }));
      moreBtn.addEventListener("click", () => {
        const first = shown.length;
        F.limit += PAGE;
        render(false);
        const fresh = Array.from(list.children).slice(first);
        if (fresh[0]) fresh[0].querySelector(".s1-link").focus({ preventScroll: false });
        if (!reduced) ctx.add(() => gsap.fromTo(fresh, { opacity: 0 }, { opacity: 1, duration: SETTLE, ease: "fx-settle", stagger: 0.02 }));
      });
      fClear.addEventListener("click", () => clearFilters());

      /* phone sheet */
      const outside = () => [shell.top, shell.el.querySelector(".app-tabs"), head, results];
      function openSheet() {
        wrap.classList.add("is-sheet");
        fBtn.setAttribute("aria-expanded", "true");
        rail.setAttribute("role", "dialog");
        rail.setAttribute("aria-modal", "true");
        outside().forEach((el) => { if (el) el.inert = true; });
        setTimeout(() => { if (!ctx.signal.aborted) fClose.focus({ preventScroll: true }); }, reduced ? 0 : 60);
      }
      function closeSheet(focusBack) {
        if (!wrap.classList.contains("is-sheet")) return;
        wrap.classList.remove("is-sheet");
        fBtn.setAttribute("aria-expanded", "false");
        rail.removeAttribute("role");
        rail.removeAttribute("aria-modal");
        outside().forEach((el) => { if (el) el.inert = false; });
        if (focusBack !== false) fBtn.focus({ preventScroll: true });
      }
      fBtn.addEventListener("click", openSheet);
      fClose.addEventListener("click", () => closeSheet());
      applyBtn.addEventListener("click", () => closeSheet());
      scrim.addEventListener("click", () => closeSheet());
      rail.addEventListener("keydown", (e) => { if (e.key === "Escape" && wrap.classList.contains("is-sheet")) { e.stopPropagation(); closeSheet(); } });
      const ro = new ResizeObserver(() => { if (wrap.clientWidth >= 700 - 2 * 20 && wrap.classList.contains("is-sheet")) closeSheet(false); });
      ro.observe(shell.el);

      /* ---------- states ---------- */
      function setState(sid) {
        mode = sid;
        if (sid === "empty") { q.value = "rooftop"; F.q = "rooftop"; qClear.hidden = false; }
        else if (F.q === "rooftop") { q.value = ""; F.q = ""; qClear.hidden = true; }
        F.limit = PAGE;
        render(false);
      }
      setState(mode);
      sortSel.value = F.sort;

      return {
        state(sid) { closeSheet(false); setState(sid); },
        destroy() { ro.disconnect(); moving.forEach((t) => t.kill()); },
      };
    },
  });

  if (!CustomEase.get("fx-vitra")) CustomEase.create("fx-vitra", "M0,0 C0.42,0 0.21,1 1,1");
  if (!CustomEase.get("fx-settle")) CustomEase.create("fx-settle", "M0,0 C0.19,1 0.22,1 1,1");
})();
