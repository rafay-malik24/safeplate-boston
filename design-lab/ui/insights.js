/* Insights · Boston-wide insights (one design). The food-delivery card language applied to the City's numbers:
   - a neighborhood filter (chip row of the largest neighborhoods + "All 23" menu: popover on desktop, sheet on the
     phone) that scopes every number below it; a re-filter keeps the frame (dims, then repaints; no skeleton);
   - four KPI cards (inspections · share passed · licensed food establishments · neighborhoods / change vs the year
     before), a horizontal-scroll row on the phone;
   - results over time (Nov 2025 – Oct 2026): share passed (line + 12-month reference) or inspections (area), with a
     crosshair tooltip, arrow-key reading, direct labels on the end / high / low, and "Show the numbers" (a table);
   - how inspections ended: a segmented bar in the status hues + Pass / Conditional / Fail stickers, counts and shares;
   - most common violations in plain language with the City's wording and severity (Critical · Major · Minor);
   - most improved neighborhoods (careful wording, small neighborhoods not ranked) and places that passed again after
     a failed inspection (store cards);
   - neighborhoods compared: a sortable table whose "Passed" column is the bar chart (Boston-wide tick on each bar).
   Canonical numbers (data as of Nov 1, 2026): 9,412 inspections in the 12 months ending Oct 31, 2026, 71 % passed
   (6,683 · Conditional 1,882 · Fail 847), 3,184 active licensed food establishments, 23 neighborhoods. Monthly and
   neighborhood splits are mock and sum to those totals. Data: City of Boston, Analyze Boston. */
(function () {
  "use strict";
  const K = UI.kit, h = K.h, A = LAB.app, O = UI.overlays;
  if (!O) { console.error("[ui] insights.js needs ui/overlays.js (UI_FILES order)"); return; }
  const S = LAB.copy.stats;
  const SVG = "http://www.w3.org/2000/svg";

  /* ------------------------------------------------------------------ data (mock; sums match the canonical totals) */

  const TOTAL = S.inspectionsLastYear; // 9,412
  const PASS = 6683, FAIL = 847, COND = TOTAL - PASS - FAIL; // 1,882
  const PERIOD = "Nov 2025 – Oct 2026";
  const PREV_PERIOD = "Nov 2024 – Oct 2025";
  // month, year, inspections, passed, failed (sums: 9,412 · 6,683 · 847)
  const MONTHS = [
    ["Nov", 2025, 640, 462, 55], ["Dec", 2025, 560, 410, 45], ["Jan", 2026, 470, 349, 36], ["Feb", 2026, 520, 381, 42],
    ["Mar", 2026, 690, 498, 59], ["Apr", 2026, 820, 588, 73], ["May", 2026, 960, 674, 89], ["Jun", 2026, 1104, 753, 111],
    ["Jul", 2026, 1010, 683, 102], ["Aug", 2026, 930, 648, 89], ["Sep", 2026, 880, 631, 78], ["Oct", 2026, 828, 606, 68],
  ];
  const FULL_MONTH = { Jan: "January", Feb: "February", Mar: "March", Apr: "April", May: "May", Jun: "June", Jul: "July", Aug: "August", Sep: "September", Oct: "October", Nov: "November", Dec: "December" };
  // neighborhood, licensed places, inspections, passed, failed, share passed the year before (%)
  // sums: 3,184 places · 9,412 inspections · 6,683 passed · 847 failed
  const HOODS = [
    ["Allston", 160, 468, 323, 45, 66], ["Back Bay", 278, 830, 614, 67, 73], ["Bay Village", 13, 35, 26, 3, 74], ["Beacon Hill", 60, 167, 127, 12, 75],
    ["Brighton", 137, 393, 275, 37, 68], ["Charlestown", 77, 216, 162, 17, 73], ["Chinatown", 164, 538, 344, 60, 60], ["Dorchester", 257, 752, 518, 73, 67],
    ["Downtown", 324, 1005, 723, 87, 71], ["East Boston", 172, 503, 342, 50, 63], ["Fenway", 183, 557, 390, 52, 69], ["Hyde Park", 67, 184, 134, 16, 72],
    ["Jamaica Plain", 147, 422, 308, 35, 72], ["Mattapan", 50, 139, 97, 13, 66], ["Mission Hill", 54, 155, 108, 15, 69], ["North End", 147, 447, 317, 40, 70],
    ["Roslindale", 75, 211, 156, 17, 71], ["Roxbury", 174, 509, 346, 51, 66], ["South Boston", 158, 462, 332, 40, 71], ["South End", 203, 594, 433, 50, 72],
    ["West End", 48, 136, 98, 12, 73], ["West Roxbury", 66, 182, 140, 13, 76], ["Seaport", 170, 507, 370, 42, 74],
  ].map(([name, places, ins, pass, fail, prev]) => {
    const share = (pass / ins) * 100;
    const jitter = (Array.from(name).reduce((s, c) => s + c.charCodeAt(0), 0) % 5) - 2;
    return { name, places, ins, pass, fail, cond: ins - pass - fail, share, prev, change: share - prev, risk: Math.round(24 + (71 - share) * 1.6 + jitter) };
  });
  const PREV_BOSTON = HOODS.reduce((s, x) => s + x.ins * x.prev, 0) / TOTAL;
  const MIN_RANKED = 100; // inspections: smaller neighborhoods aren't ranked as "most improved"
  // plain-language name first, the City's wording second; severity 3 critical · 2 major · 1 minor; citations in 12 months
  // (critical citations sum to 1,260 = LAB.copy.stats.criticalLastYear)
  const VIOL = [
    { id: "floors", name: "Floors, walls or ceilings need cleaning or repair", city: "Floors, walls, or ceilings in disrepair", sev: 1, n: 2140 },
    { id: "sanitize", name: "Food surfaces not sanitized between uses", city: "Food-contact surfaces not sanitized", sev: 2, n: 1610 },
    { id: "cloths", name: "Wiping cloths left out of sanitizer", city: "Wiping cloths not stored in sanitizer", sev: 1, n: 1380 },
    { id: "dateMark", name: "Prepared food missing a date label", city: "Ready-to-eat food missing date marks", sev: 2, n: 980 },
    { id: "handSink", name: "Hand sink blocked or out of soap", city: "Hand sink blocked or missing soap", sev: 2, n: 870 },
    { id: "thermo", name: "No thermometer in a fridge", city: "Thermometer missing from cooler", sev: 1, n: 760 },
    { id: "cooler", name: "A fridge not keeping food cold enough", city: "Refrigeration unit not holding temperature", sev: 2, n: 640 },
    { id: "allergen", name: "Allergen notice not posted", city: "Allergen awareness notice not posted", sev: 1, n: 590 },
    { id: "coldHold", name: "Cold food kept warmer than 41°F", city: "Cold-held food above 41°F", sev: 3, n: 520 },
    { id: "manager", name: "No certified food-safety manager on duty", city: "Certified food protection manager not on site", sev: 2, n: 450 },
    { id: "pests", name: "Signs of mice or insects", city: "Evidence of rodent or insect activity", sev: 3, n: 410 },
    { id: "lighting", name: "Prep area too dim to work safely", city: "Inadequate lighting in food preparation area", sev: 1, n: 330 },
    { id: "hotHold", name: "Hot food cooled below 135°F", city: "Hot-held food below 135°F", sev: 3, n: 160 },
    { id: "crossCont", name: "Raw meat stored above ready-to-eat food", city: "Raw animal food stored above ready-to-eat food", sev: 3, n: 110 },
    { id: "bareHand", name: "Ready-to-eat food touched with bare hands", city: "Bare-hand contact with ready-to-eat food", sev: 3, n: 60 },
  ];
  const SEV = { 3: "Critical", 2: "Major", 1: "Minor" };
  const RESULT = [
    { kind: "pass", label: "Pass", line: "The kitchen met the food code on the day of the inspection." },
    { kind: "conditional", label: "Conditional", line: "Problems were found that must be fixed by a set date, then checked again." },
    { kind: "fail", label: "Fail", line: "Serious problems were found. The City re-inspects, and the result can change." },
  ];

  const sum = (a) => a.reduce((s, x) => s + x, 0);
  /** largest-remainder split of `total` in proportion to `weights` (integers that add up exactly) */
  function alloc(total, weights) {
    const W = sum(weights) || 1;
    const raw = weights.map((w) => (w * total) / W);
    const out = raw.map(Math.floor);
    const rem = total - sum(out);
    raw.map((x, i) => [x - out[i], i]).sort((a, b) => b[0] - a[0]).slice(0, rem).forEach(([, i]) => { out[i]++; });
    return out;
  }
  const cache = new Map();
  /** the numbers for Boston (null) or one neighborhood */
  function model(hood) {
    const key = hood || "";
    if (cache.has(key)) return cache.get(key);
    let m;
    if (!hood) {
      m = { hood: null, where: "Boston", inBoston: "in Boston", ins: TOTAL, pass: PASS, cond: COND, fail: FAIL, places: S.establishments, prev: PREV_BOSTON,
        months: MONTHS.map(([mo, y, t, p, f]) => ({ mo, y, t, p, f })), viol: VIOL.map((v) => Object.assign({}, v)) };
    } else {
      const H = HOODS.find((x) => x.name === hood);
      const t = alloc(H.ins, MONTHS.map((x) => x[2]));
      const p = alloc(H.pass, MONTHS.map((x) => x[3]));
      const f = alloc(H.fail, MONTHS.map((x) => x[4]));
      m = { hood, where: hood, inBoston: "in " + hood, ins: H.ins, pass: H.pass, cond: H.cond, fail: H.fail, places: H.places, prev: H.prev, H,
        months: MONTHS.map(([mo, y], i) => ({ mo, y, t: t[i], p: Math.min(p[i], t[i]), f: Math.min(f[i], t[i] - Math.min(p[i], t[i])) })),
        viol: VIOL.map((v) => Object.assign({}, v, { n: Math.round((v.n * H.ins) / TOTAL) })) };
    }
    m.share = (m.pass / m.ins) * 100;
    m.change = m.share - m.prev;
    cache.set(key, m);
    return m;
  }

  const fmt = (n) => Math.round(n).toLocaleString("en-US");
  const pct = (v) => Math.round(v) + "%";
  const pts = (v) => (v > 0.04 ? "+" : v < -0.04 ? "−" : "") + Math.abs(v).toFixed(1);
  const ptsWords = (v) => (Math.abs(v) < 0.05 ? "no change" : (v > 0 ? "up " : "down ") + Math.abs(v).toFixed(1) + " points");
  const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const s = (tag, attrs) => { const e = document.createElementNS(SVG, tag); if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
  /** a clean axis: 3–5 ticks over [lo, hi] */
  function niceStep(span) {
    const raw = span / 4, mag = Math.pow(10, Math.floor(Math.log10(raw)));
    return [1, 2, 2.5, 5, 10].map((x) => x * mag).find((x) => span / x <= 4.5) || 10 * mag;
  }

  /* ------------------------------------------------------------------ styles */

  const CSS = `
.in-head{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:8px 24px;padding-top:4px}
.uk-app.is-mobile .in-head{padding-top:12px}
.in-head__t{display:grid;gap:4px;min-width:0}
.in-eyebrow{display:inline-flex;align-items:center;gap:6px;width:max-content;max-width:100%;height:28px;padding:0 10px 0 8px;border-radius:999px;background:var(--ui-surface-2);font-size:13px;line-height:18px;font-weight:600}
.in-eyebrow .lab-icon{width:16px;height:16px}
.in-title{font-size:var(--ui-fs-2xl);line-height:var(--ui-lh-2xl);margin-top:6px}
.in-title:focus{outline:none}
.in-sub{color:var(--ui-muted);font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm)}
.in-filter{margin-top:12px}
.in-filter:not(.uk-sticky){position:relative}
.in-filter .uk-hscroll{padding-top:6px}
.uk-app.is-mobile .in-filter{margin-top:4px;padding-top:0;padding-bottom:0}
.in-body{transition:opacity var(--ui-dur-ui) var(--ui-ease)}
.in-body.is-busy{opacity:.45}
html[data-reduced-motion] .in-body{transition:none}
.in-scope{display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;margin-top:6px;color:var(--ui-muted);font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm)}
.in-scope b{color:var(--ui-text)}

/* KPI cards */
.in-kpis{list-style:none;margin:12px 0 0;padding:0;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}
.in-kpis.uk-hscroll{display:flex;gap:12px;margin-top:4px;padding-bottom:12px}
.in-kpis.uk-hscroll > li{width:232px}
.in-kpis > li{display:flex}
.in-kpi{flex:1 1 auto;display:flex;flex-direction:column;gap:2px;min-width:0;min-height:176px;padding:18px 20px 16px;border:1px solid var(--ui-line);border-radius:var(--ui-r-lg);background:var(--ui-surface)}
.uk-app.is-mobile .in-kpi{min-height:168px;padding:16px}
.in-kpi__top{display:flex;align-items:center;gap:10px;min-height:36px}
.in-kpi__ic{display:grid;place-items:center;flex:none;width:36px;height:36px;border-radius:50%;background:var(--ui-surface-2)}
.in-kpi__ic .lab-icon{width:20px;height:20px}
.in-kpi__k{font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm);font-weight:600}
.in-kpi__v{margin-top:10px;font-family:var(--ui-font);font-size:40px;line-height:44px;font-weight:700;letter-spacing:-0.02em;white-space:nowrap}
.uk-app.is-mobile .in-kpi__v{font-size:34px;line-height:40px}
.in-kpi__v small{margin-left:4px;font-size:18px;font-weight:600;letter-spacing:0}
.in-kpi__s{color:var(--ui-muted);font-size:13px;line-height:18px}
.in-kpi__viz{margin-top:auto;padding-top:12px}
.in-spark{display:block;width:100%;height:34px;overflow:visible}
.in-spark path{fill:none;stroke:var(--ui-primary-text);stroke-width:2;stroke-linejoin:round;stroke-linecap:round}
.in-spark .in-spark__area{fill:var(--ui-primary-text);stroke:none;opacity:.1}
.in-spark circle{fill:var(--ui-primary-text);stroke:var(--ui-surface);stroke-width:2}

/* status bar (thin segmented) */
.in-segbar{display:flex;gap:2px;height:8px}
.in-segbar > span{flex:1 1 0;min-width:2px;border-radius:2px}
.in-segbar > span:first-child{border-radius:999px 2px 2px 999px}
.in-segbar > span:last-child{border-radius:2px 999px 999px 2px}
.in-segbar--lg{height:16px}
.in-segbar--lg > span{border-radius:4px}
.in-segbar--lg > span:first-child{border-radius:999px 4px 4px 999px}
.in-segbar--lg > span:last-child{border-radius:4px 999px 999px 4px}
.in-c-pass{background:var(--pass)}
.in-c-conditional{background:var(--cond)}
.in-c-fail{background:var(--fail)}

/* card grid */
.in-grid{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:24px;margin-top:24px;align-items:start}
.in-card{display:flex;flex-direction:column;min-width:0;padding:20px 24px 24px;border:1px solid var(--ui-line);border-radius:var(--ui-r-lg);background:var(--ui-surface)}
.in-card > .in-note:last-child{margin-top:auto;padding-top:14px}
.in-s12{grid-column:span 12}.in-s8{grid-column:span 8}.in-s7{grid-column:span 7}.in-s5{grid-column:span 5}.in-s4{grid-column:span 4}
.in-grid > .in-stretch{align-self:stretch}
.uk-app.is-mobile .in-grid{grid-template-columns:minmax(0,1fr);gap:16px;margin-top:16px}
.uk-app.is-mobile .in-grid > *{grid-column:auto}
.uk-app.is-mobile .in-card{padding:16px}
.in-card__head{display:flex;flex-wrap:wrap;align-items:flex-start;justify-content:space-between;gap:10px 16px}
.in-card__t{display:grid;gap:2px;min-width:0}
.in-card__title{font-size:var(--ui-fs-xl);line-height:var(--ui-lh-xl)}
.in-card__sub{color:var(--ui-muted);font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm)}
.in-say{margin-top:12px;max-width:62ch;font-size:var(--ui-fs-md);line-height:var(--ui-lh-md)}
.in-note{margin-top:14px;color:var(--ui-muted);font-size:13px;line-height:18px}
.in-card .uk-chiprow{flex:none}

/* segmented toggle */
.in-seg{display:inline-grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:2px;padding:3px;border-radius:var(--ui-r-pill);background:var(--ui-surface-2)}
.in-seg button{min-height:40px;padding:0 14px;border:0;border-radius:var(--ui-r-pill);background:none;color:var(--ui-text);font-size:var(--ui-fs-sm);font-weight:600;white-space:nowrap;cursor:pointer;transition:background-color var(--ui-dur-ui),box-shadow var(--ui-dur-ui)}
.in-seg button[aria-pressed="true"]{background:var(--ui-surface);box-shadow:var(--ui-shadow-1);font-weight:700}
.in-seg button:focus-visible{outline-offset:-3px}
html[data-theme="dark"] .in-seg button[aria-pressed="true"]{background:var(--ui-inverse);color:var(--ui-on-inverse);box-shadow:none}
.uk-app.is-mobile .in-card__head .in-seg{width:100%}

/* line / area chart */
.in-plot{position:relative;margin-top:12px;border-radius:var(--ui-r-md);touch-action:pan-y}
.in-plot:focus{outline:none}
.in-plot:focus-visible{outline:3px solid var(--ui-focus);outline-offset:4px}
.in-plot svg{display:block;width:100%;overflow:visible}
.in-gl{stroke:var(--ui-line);stroke-width:1;shape-rendering:crispEdges}
.in-base{stroke:var(--ui-line-strong);stroke-width:1;shape-rendering:crispEdges}
.in-tick{fill:var(--ui-muted);font-size:12px;font-family:var(--ui-font);font-variant-numeric:tabular-nums}
.in-line{fill:none;stroke:var(--ui-primary-text);stroke-width:2;stroke-linejoin:round;stroke-linecap:round}
.in-area{fill:var(--ui-primary-text);opacity:.1}
.in-ref{stroke:var(--ui-text);stroke-width:1;opacity:.6;shape-rendering:crispEdges}
.in-dot{fill:var(--ui-primary-text);stroke:var(--ui-surface);stroke-width:2}
.in-dlab{fill:var(--ui-text);font-size:12px;font-weight:700;font-family:var(--ui-font);font-variant-numeric:tabular-nums}
.in-cross{stroke:var(--ui-text);stroke-width:1;shape-rendering:crispEdges}
.in-hover{opacity:0;transition:opacity 120ms}
.in-plot.is-hover .in-hover{opacity:1}
.in-tip{position:absolute;z-index:3;top:0;left:0;display:grid;gap:1px;min-width:150px;padding:8px 12px;border-radius:var(--ui-r-md);border:1px solid var(--ui-line);background:var(--ui-surface);box-shadow:var(--ui-shadow-2);pointer-events:none;font-size:13px;line-height:18px;white-space:nowrap}
.in-tip strong{font-size:var(--ui-fs-md);line-height:22px;font-variant-numeric:tabular-nums}
.in-tip span{color:var(--ui-muted)}
.in-tip span.in-tip__m{color:var(--ui-text);font-weight:600}
.in-tip[hidden]{display:none}
.in-legend{display:flex;flex-wrap:wrap;gap:6px 20px;margin-top:10px;padding:0;list-style:none;color:var(--ui-text);font-size:13px;line-height:18px}
.in-legend li{display:inline-flex;align-items:center;gap:8px}
.in-key{display:inline-block;width:18px;height:2px;border-radius:1px;background:var(--ui-primary-text)}
.in-key--ref{height:1px;background:var(--ui-text);opacity:.6}
.in-key--area{height:10px;border-radius:2px;background:color-mix(in srgb,var(--ui-primary-text) 22%,transparent);box-shadow:inset 0 2px 0 var(--ui-primary-text)}
.in-more{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:12px}
.in-toggle{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 12px 0 10px;margin-left:-10px;border:0;border-radius:var(--ui-r-pill);background:none;color:var(--ui-text);font-size:var(--ui-fs-sm);font-weight:700;cursor:pointer}
.in-toggle:hover{background:var(--ui-tint)}
.in-toggle .lab-icon{width:18px;height:18px;transition:transform var(--ui-dur-ui) var(--ui-ease)}
.in-toggle[aria-expanded="true"] .lab-icon{transform:rotate(180deg)}

/* tables */
.in-tablewrap{margin-top:8px;border:1px solid var(--ui-line);border-radius:var(--ui-r-md);overflow:hidden}
.in-tablewrap[hidden]{display:none}
.in-table{width:100%;border-collapse:collapse;font-size:var(--ui-fs-sm);line-height:20px}
.in-table caption{padding:0;text-align:left}
.in-table thead th{padding:8px 12px;background:var(--ui-surface-2);font-size:12px;line-height:16px;font-weight:700;text-align:left;white-space:nowrap;vertical-align:bottom}
.in-table th.n,.in-table td.n{text-align:right}
.in-table tbody th,.in-table tbody td{padding:10px 12px;border-top:1px solid var(--ui-line);text-align:left;vertical-align:middle}
.in-table tbody th{font-weight:600;white-space:nowrap}
.in-table td.n{font-variant-numeric:tabular-nums;white-space:nowrap}
.uk-app.is-mobile .in-table thead th,.uk-app.is-mobile .in-table tbody th,.uk-app.is-mobile .in-table tbody td{padding-inline:8px}

/* how inspections ended */
.in-share{margin-top:16px}
.in-share__list{list-style:none;margin:16px 0 0;padding:0;display:grid}
.in-share__row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 12px;align-items:center;padding:12px 0;border-top:1px solid var(--ui-line)}
.in-share__row:first-child{border-top:0;padding-top:0}
.in-share__row .uk-status{justify-self:start;font-size:13px}
.in-share__v{display:flex;align-items:baseline;gap:8px;font-variant-numeric:tabular-nums}
.in-share__v b{font-size:var(--ui-fs-xl);line-height:var(--ui-lh-xl)}
.in-share__v span{color:var(--ui-muted);font-size:13px}
.in-share__row p{grid-column:1 / -1;color:var(--ui-muted);font-size:13px;line-height:18px}

/* violations */
.in-chips{margin-top:8px}
.in-vlist{list-style:none;margin:4px 0 0;padding:0}
.in-v{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px 16px;align-items:start;padding:12px 0;border-top:1px solid var(--ui-line)}
.in-v:first-child{border-top:0}
.in-v-skel{list-style:none}
.in-v--skel{gap:8px 16px}
.in-v--skel:first-child{border-top:0}
.in-v__t{display:grid;gap:2px;min-width:0}
.in-v__t b{font-size:var(--ui-fs-md);line-height:22px;font-weight:600}
.in-v__t small{color:var(--ui-muted);font-size:13px;line-height:18px}
.in-v__bar{grid-column:1 / -1;display:grid;grid-template-columns:minmax(0,1fr) 64px;align-items:center;gap:12px}
.in-v__bar b{text-align:right;font-variant-numeric:tabular-nums;font-size:var(--ui-fs-sm)}
.in-bar{position:relative;display:block;height:8px;border-radius:999px;background:color-mix(in srgb,var(--ui-text) 9%,transparent)}
.in-bar > i{position:absolute;left:0;top:0;bottom:0;border-radius:0 4px 4px 0;background:var(--ui-primary-text)}
.in-bar > i.is-start{border-radius:999px 4px 4px 999px}
.in-sev{display:inline-flex;align-items:center;gap:6px;height:24px;padding:0 9px 0 8px;border-radius:999px;background:var(--ui-surface-2);font-size:12px;line-height:16px;font-weight:700;white-space:nowrap}
.in-pips{display:inline-flex;gap:3px}
.in-pips i{width:7px;height:7px;border-radius:50%;background:currentColor}
.in-pips i.is-off{background:none;box-shadow:inset 0 0 0 1.5px currentColor;opacity:.5}

/* most improved */
.in-imp{list-style:none;margin:12px 0 0;padding:0;display:grid;gap:8px}
.in-imp li{display:grid;grid-template-columns:32px minmax(0,1fr) auto;align-items:center;gap:12px;padding:12px 14px;border-radius:var(--ui-r-md);background:var(--ui-bg)}
.in-imp li.is-sel{box-shadow:inset 0 0 0 2px var(--ui-text)}
.in-imp__n{display:grid;place-items:center;width:32px;height:32px;border-radius:50%;background:var(--ui-surface);font-weight:700;font-size:var(--ui-fs-sm);font-variant-numeric:tabular-nums}
.in-imp__t{display:grid;min-width:0}
.in-imp__t b{font-size:var(--ui-fs-md);line-height:22px}
.in-imp__t small{color:var(--ui-muted);font-size:13px;line-height:18px}
.in-delta{display:inline-flex;align-items:center;gap:4px;height:28px;padding:0 10px;border-radius:999px;background:var(--ui-primary-ground);color:var(--ui-on-primary-ground);font-size:13px;font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap}
.in-hoodline{display:grid;grid-template-columns:20px minmax(0,1fr);align-items:start;gap:10px;margin-top:12px;padding:12px 14px;border-radius:var(--ui-r-md);border:1px solid var(--ui-line);font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm)}
.in-hoodline .lab-icon{width:18px;height:18px;margin-top:1px}

/* neighborhoods compared */
.in-cmp{margin-top:12px}
.in-cmp .in-table tbody tr.is-sel > *{background:var(--ui-tint)}
.in-cmp .in-table tbody tr.is-sel th{box-shadow:inset 3px 0 0 var(--ui-text)}
.in-sort{display:inline-flex;align-items:center;gap:4px;min-height:44px;margin:-10px -8px;padding:0 8px;border:0;border-radius:var(--ui-r-sm);background:none;color:inherit;font:inherit;white-space:nowrap;cursor:pointer}
.in-sort:hover{background:var(--ui-tint)}
.in-sort .lab-icon{width:14px;height:14px;opacity:.35;transition:transform var(--ui-dur-ui)}
th[aria-sort] .in-sort .lab-icon{opacity:1}
th[aria-sort="ascending"] .in-sort .lab-icon{transform:rotate(180deg)}
.in-table th.n .in-sort{flex-direction:row-reverse}
.in-cmp td.in-passcell{width:34%}
.uk-app.is-mobile .in-cmp td.in-passcell{width:50%}
.in-pbar{display:grid;grid-template-columns:minmax(0,1fr) 40px;align-items:center;gap:10px}
.in-pbar b{text-align:right;font-variant-numeric:tabular-nums}
.in-pbar .in-bar > i{background:color-mix(in srgb,var(--ui-text) 58%,var(--ui-surface))}
.in-cmp tr.is-sel .in-pbar .in-bar > i{background:var(--ui-primary-text)}
.in-bar > u{position:absolute;top:-3px;bottom:-3px;width:2px;margin-left:-1px;border-radius:1px;background:var(--ui-text);text-decoration:none}
.in-cmp tbody th small{display:block;color:var(--ui-muted);font-size:12px;line-height:16px;font-weight:500}
.in-chg{font-weight:700}
.in-cmp__foot{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 16px;margin-top:8px}
.in-tick-key{display:inline-flex;align-items:center;gap:8px;color:var(--ui-muted);font-size:13px;line-height:18px}
.in-tick-key i{width:2px;height:14px;border-radius:1px;background:var(--ui-text)}

/* about */
.in-about{list-style:none;margin:12px 0 0;padding:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 32px}
.uk-app.is-mobile .in-about{grid-template-columns:minmax(0,1fr)}
.in-about li{display:grid;grid-template-columns:40px minmax(0,1fr);gap:12px;align-items:start}
.in-about__ic{display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:var(--ui-surface-2)}
.in-about__ic .lab-icon{width:20px;height:20px}
.in-about b{display:block;font-size:var(--ui-fs-md);line-height:22px}
.in-about p{color:var(--ui-muted);font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm)}

/* neighborhood menu */
.in-hoodlist{list-style:none;margin:0;padding:0;display:grid}
.in-hoodopt{display:flex;align-items:center;gap:12px;width:100%;min-height:52px;padding:6px 10px;margin:0 -10px;border:0;border-radius:var(--ui-r-md);background:none;color:var(--ui-text);text-align:left;cursor:pointer;width:calc(100% + 20px)}
.in-hoodopt:hover{background:var(--ui-tint)}
.in-hoodopt > span{display:grid;flex:1 1 auto;min-width:0}
.in-hoodopt b{font-weight:600;font-size:var(--ui-fs-md);line-height:22px}
.in-hoodopt small{color:var(--ui-muted);font-size:13px;line-height:18px}
.in-hoodopt .lab-icon{width:20px;height:20px;flex:none}
.in-hoodopt[aria-pressed="true"] b{font-weight:700}

/* page skeleton (shown by the shell before mount) */
.in-sk{display:grid;gap:12px;align-content:start;padding:28px var(--ui-gutter) 120px}
.uk-sk-page.is-mobile .in-sk{padding-top:16px;overflow:hidden}
.in-sk-row{display:flex;gap:8px;margin-top:6px;overflow:hidden}
.in-sk-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px;margin-top:6px}
.uk-sk-page.is-mobile .in-sk-kpis{display:flex;gap:12px;overflow:hidden;margin-right:calc(-1 * var(--ui-gutter))}
.in-sk-grid{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr);gap:24px;margin-top:12px}
.uk-sk-page.is-mobile .in-sk-grid{grid-template-columns:minmax(0,1fr)}
.uk-sk-page.is-mobile .in-sk-grid > :last-child{display:none}
`;

  /* ------------------------------------------------------------------ small pieces */

  function sparkline(values) {
    const W = 200, H = 34, n = values.length, max = Math.max(...values), min = 0;
    const x = (i) => (i / (n - 1)) * W, y = (v) => H - ((v - min) / (max - min || 1)) * (H - 4) - 2;
    const d = values.map((v, i) => (i ? "L" : "M") + x(i).toFixed(1) + " " + y(v).toFixed(1)).join(" ");
    const svg = s("svg", { class: "in-spark", viewBox: "0 0 " + W + " " + H, preserveAspectRatio: "none", "aria-hidden": "true", focusable: "false" });
    svg.append(s("path", { class: "in-spark__area", d: d + " L" + W + " " + H + " L0 " + H + " Z" }), s("path", { d, "vector-effect": "non-scaling-stroke" }));
    return svg;
  }
  /** thin or tall segmented bar, Pass · Conditional · Fail (identity also in the legend / text beside it) */
  function segbar(m, lg) {
    return h("div", { class: "in-segbar" + (lg ? " in-segbar--lg" : ""), "aria-hidden": "true" },
      RESULT.map((r) => h("span", { class: "in-c-" + r.kind, style: { flexGrow: String(m[r.kind === "conditional" ? "cond" : r.kind]) }, title: r.label + ": " + fmt(m[r.kind === "conditional" ? "cond" : r.kind]) })));
  }
  function sevTag(sev) {
    return h("span", { class: "in-sev" }, h("span", { class: "in-pips", "aria-hidden": "true" }, [1, 2, 3].map((i) => h("i", { class: i <= sev ? null : "is-off" }))), SEV[sev]);
  }
  function bar(v, max, tick) {
    const w = Math.max(0, Math.min(100, (v / max) * 100));
    return h("span", { class: "in-bar", "aria-hidden": "true" }, h("i", { class: "is-start", style: { width: w + "%" } }), tick != null ? h("u", { style: { left: tick + "%" } }) : null);
  }

  /* ------------------------------------------------------------------ line / area chart */

  /**
   * lineChart(ctx, { live }) → { el, set(spec) }
   * spec: { points: [{ x, full, v, lines: [] }], fmt(v), lo, hi, ticks, ref: { v } | null, area, label }
   * Crosshair + tooltip on pointer; on keyboard focus the arrow keys move it and the value is read out politely.
   */
  function lineChart(ctx, o) {
    const svg = s("svg", { "aria-hidden": "true", focusable: "false" });
    const tip = h("div", { class: "in-tip", hidden: true, "aria-hidden": "true" });
    const el = h("div", { class: "in-plot", tabindex: "0", role: "group", "aria-roledescription": "chart" }, svg, tip);
    const HGT = ctx.isMobile ? 220 : 260;
    const M = { l: 40, r: 40, t: 22, b: 44 };
    let spec = null, W = 0, idx = -1, geo = null, cross = null, hdot = null;

    function draw() {
      if (!spec || !W) return;
      const n = spec.points.length;
      const pw = W - M.l - M.r, ph = HGT - M.t - M.b;
      const x = (i) => M.l + (i / (n - 1)) * pw;
      const y = (v) => M.t + (1 - (v - spec.lo) / (spec.hi - spec.lo)) * ph;
      geo = { x, y, n, pw };
      svg.setAttribute("viewBox", "0 0 " + W + " " + HGT);
      svg.setAttribute("height", HGT);
      svg.replaceChildren();
      // grid + y ticks
      spec.ticks.forEach((t, i) => {
        const yy = Math.round(y(t)) + 0.5;
        svg.append(s("line", { class: i === 0 && spec.area ? "in-base" : "in-gl", x1: M.l, x2: W - M.r + 8, y1: yy, y2: yy }));
        const lab = s("text", { class: "in-tick", x: M.l - 8, y: yy + 4, "text-anchor": "end" });
        lab.textContent = spec.tickFmt(t);
        svg.append(lab);
      });
      // x labels (every other month on the phone)
      spec.points.forEach((p, i) => {
        if (ctx.isMobile && i % 2) return;
        const anchor = i === 0 ? "start" : i === n - 1 ? "end" : "middle";
        const lab = s("text", { class: "in-tick", x: i === 0 ? x(i) - 6 : x(i), y: HGT - 22, "text-anchor": anchor });
        lab.textContent = p.x;
        svg.append(lab);
        if (p.year) {
          const yr = s("text", { class: "in-tick", x: i === 0 ? x(i) - 6 : x(i), y: HGT - 6, "text-anchor": anchor });
          yr.textContent = p.year;
          svg.append(yr);
        }
      });
      const d = spec.points.map((p, i) => (i ? "L" : "M") + x(i).toFixed(1) + " " + y(p.v).toFixed(1)).join(" ");
      if (spec.area) svg.append(s("path", { class: "in-area", d: d + " L" + x(n - 1).toFixed(1) + " " + y(spec.lo) + " L" + x(0) + " " + y(spec.lo) + " Z" }));
      if (spec.ref) { const ry = Math.round(y(spec.ref.v)) + 0.5; svg.append(s("line", { class: "in-ref", x1: M.l, x2: W - M.r + 8, y1: ry, y2: ry })); }
      svg.append(s("path", { class: "in-line", d }));
      // direct labels: the end, the high and the low (selective)
      const vals = spec.points.map((p) => p.v);
      const hi = vals.indexOf(Math.max(...vals)), lo = vals.lastIndexOf(Math.min(...vals));
      const mark = (i, where) => {
        svg.append(s("circle", { class: "in-dot", cx: x(i), cy: y(vals[i]), r: 4 }));
        const t = s("text", { class: "in-dlab", x: where === "end" ? x(i) + 9 : x(i), y: where === "end" ? y(vals[i]) + 4 : where === "above" ? y(vals[i]) - 10 : y(vals[i]) + 19, "text-anchor": where === "end" ? "start" : "middle" });
        t.textContent = spec.fmt(vals[i]);
        svg.append(t);
      };
      if (hi !== n - 1) mark(hi, "above");
      if (lo !== n - 1 && lo !== hi) mark(lo, "below");
      mark(n - 1, "end");
      // hover layer
      const g = s("g", { class: "in-hover" });
      cross = s("line", { class: "in-cross", y1: M.t - 6, y2: HGT - M.b });
      hdot = s("circle", { class: "in-dot", r: 5 });
      g.append(cross, hdot);
      svg.append(g);
      if (idx >= 0) show(idx, false);
    }
    function show(i, speak) {
      if (!geo || !spec) return;
      idx = Math.max(0, Math.min(geo.n - 1, i));
      const p = spec.points[idx];
      const cx = geo.x(idx), cy = geo.y(p.v);
      cross.setAttribute("x1", cx); cross.setAttribute("x2", cx);
      hdot.setAttribute("cx", cx); hdot.setAttribute("cy", cy);
      tip.replaceChildren(h("strong", null, spec.fmt(p.v) + (spec.unit ? " " + spec.unit : "")), h("span", { class: "in-tip__m" }, p.full), ...p.lines.map((l) => h("span", null, l)));
      tip.hidden = false;
      el.classList.add("is-hover");
      const tw = tip.offsetWidth, th = tip.offsetHeight;
      const left = Math.max(0, Math.min(W - tw, cx - tw / 2));
      const top = cy - th - 16 >= -8 ? cy - th - 16 : cy + 16;
      tip.style.transform = "translate(" + Math.round(left) + "px," + Math.round(top) + "px)";
      if (speak && o.live) { o.live.textContent = ""; o.live.textContent = p.full + ": " + spec.fmt(p.v) + (spec.unit ? " " + spec.unit : "") + ". " + p.lines.join(". ") + "."; }
    }
    function hide() { tip.hidden = true; el.classList.remove("is-hover"); }
    el.addEventListener("pointermove", (e) => {
      if (!geo) return;
      const r = el.getBoundingClientRect(), sc = O.scale(ctx);
      const lx = (e.clientX - r.left) / sc;
      show(Math.round(((lx - M.l) / geo.pw) * (geo.n - 1)), false);
    });
    el.addEventListener("pointerleave", () => { if (document.activeElement !== el) hide(); });
    el.addEventListener("focus", () => { if (el.matches(":focus-visible")) show(idx >= 0 ? idx : spec.points.length - 1, true); });
    el.addEventListener("blur", hide);
    el.addEventListener("keydown", (e) => {
      const n = spec.points.length;
      const j = e.key === "ArrowRight" ? idx + 1 : e.key === "ArrowLeft" ? idx - 1 : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : null;
      if (e.key === "Escape") { hide(); return; }
      if (j == null) return;
      e.preventDefault();
      show(j < 0 ? 0 : j, true);
    });
    const ro = new ResizeObserver(() => { const w = el.clientWidth; if (w && w !== W) { W = w; draw(); } });
    ro.observe(el);
    ctx.signal.addEventListener("abort", () => ro.disconnect());
    return {
      el,
      set(next) { spec = next; idx = -1; hide(); el.setAttribute("aria-label", next.label + " Use the left and right arrow keys to read each month."); W = el.clientWidth || W; draw(); },
    };
  }

  /* the page skeleton (shell's simulated load): header, chip row, KPI cards, the first two cards */
  function skeletonContent(ctx) {
    const m = ctx.isMobile;
    const b = (w, hgt, r) => h("span", { class: "uk-skel", style: { width: typeof w === "number" ? w + "px" : w, height: hgt + "px", borderRadius: (r == null ? 8 : r) + "px", flex: "none" } });
    const row = (...k) => h("div", { class: "in-sk-row" }, k);
    return h("div", { class: "in-sk", "aria-hidden": "true" },
      b(170, 28, 999), b(m ? 260 : 340, m ? 30 : 34, 8), b(m ? "86%" : 440, 14, 6),
      row(b(m ? 96 : 190, 40, 999), b(118, 40, 999), b(98, 40, 999), b(90, 40, 999), b(100, 40, 999), b(110, 40, 999)),
      h("div", { class: "in-sk-kpis" }, Array.from({ length: 4 }, () => b(m ? 232 : "100%", m ? 168 : 176, 16))),
      h("div", { class: "in-sk-grid" }, b("100%", m ? 380 : 470, 16), b("100%", 470, 16)));
  }

  /* ------------------------------------------------------------------ the screen */

  UI.register({
    id: "insights",
    screen: "insights",
    name: "Boston-wide insights",
    skeleton(layer, ctx) {
      K.css("insights", CSS);
      const page = K.skeleton.page(ctx, "grid");
      const pad = page.querySelector(".uk-sk-pad");
      if (pad) pad.replaceWith(skeletonContent(ctx));
      const mh = page.querySelector(".uk-sk-mhead"); // this screen has no phone header row
      if (mh) mh.remove();
      layer.append(page);
    },
    note: "City numbers in the app's card language: KPI cards (a scroll row on the phone), results over time (share passed or inspections, crosshair + arrow keys + a table), how inspections ended (status hues with stickers), the most common violations in plain words with severity, most improved neighborhoods (worded with care) and places back to a pass, and a sortable neighborhood table that is also the bar chart. The neighborhood filter scopes every number. Mock splits sum to the canonical totals.",
    mount(root, ctx) {
      K.css("insights", CSS);
      const mobile = ctx.isMobile;
      const app = K.app(root, ctx, { active: "insights", searchOpts: { placeholder: "Search restaurants, cuisines, neighborhoods" } });
      const main = app.main;
      const f = { hood: null, mode: "share", sev: 0, allViol: false, sort: { key: "share", dir: "desc" }, allHoods: false };
      ctx.setUrl("/insights");

      /* ---------------------------------------------------------------- header + filter */
      const title = h("h2", { class: "in-title", tabindex: "-1" }, "Boston-wide insights");
      const sub = h("p", { class: "in-sub" });
      const head = h("div", { class: "in-head" }, h("div", { class: "in-head__t" },
        h("p", { class: "in-eyebrow" }, K.icon("calendar"), "Data as of " + K.data.asOfLabel), title, sub));
      main.append(head);

      const byPlaces = HOODS.slice().sort((a, b) => b.places - a.places);
      const QUICK = byPlaces.slice(0, mobile ? 4 : 7).map((x) => x.name);
      const menuPill = K.pill({ label: mobile ? "All 23" : "All 23 neighborhoods", icon: "pin", menu: true, srLabel: mobile ? "neighborhoods" : null });
      const chipsRow = h("div", { class: "uk-hscroll uk-chiprow", role: "group", "aria-label": "Neighborhood" });
      const filterHost = h("div", { class: "in-filter" + (mobile ? " uk-sticky" : "") }, chipsRow);
      main.append(filterHost);

      function paintChips(keepFocus) {
        const focusedId = keepFocus && chipsRow.contains(document.activeElement) ? document.activeElement.dataset.id : null;
        const names = QUICK.slice();
        if (f.hood && names.indexOf(f.hood) === -1) names.unshift(f.hood);
        const all = K.chip({ id: "all", label: "All of Boston", pressed: !f.hood, onClick: (e) => setHood(null, e.currentTarget) });
        const chips = names.map((n) => K.chip({ id: n, label: n, pressed: f.hood === n, onClick: (e) => setHood(f.hood === n ? null : n, e.currentTarget) }));
        chipsRow.replaceChildren(menuPill, h("span", { class: "uk-chiprow__sep", "aria-hidden": "true" }), all, ...chips);
        if (focusedId) { const b = chipsRow.querySelector('[data-id="' + CSS_ESC(focusedId) + '"]'); if (b) b.focus({ preventScroll: true }); }
      }
      const CSS_ESC = (v) => (window.CSS && CSS.escape ? CSS.escape(v) : v.replace(/"/g, '\\"'));

      // the full list: popover under the pill (desktop) or a bottom sheet (phone)
      const listBody = () => {
        const opts = [{ name: null }].concat(HOODS.slice().sort((a, b) => a.name.localeCompare(b.name)));
        return h("ul", { class: "in-hoodlist" }, opts.map((x) => {
          const m = model(x.name);
          const on = f.hood === x.name;
          return h("li", null, h("button", { type: "button", class: "in-hoodopt", "aria-pressed": String(on), onclick: () => { menu.close(true); setHood(x.name, menuPill); } },
            K.icon(x.name ? "pin" : "map"),
            h("span", null, h("b", null, x.name || "All of Boston"), h("small", null, fmt(m.places) + " places · " + pct(m.share) + " passed")),
            on ? K.icon("check") : null));
        }));
      };
      let menu;
      if (mobile) {
        menu = O.sheet(ctx, app.el, { title: "Neighborhood" });
        menuPill.setAttribute("aria-haspopup", "dialog");
        menuPill.addEventListener("click", () => { menu.body.replaceChildren(listBody()); menu.open(menuPill); });
      } else {
        menu = O.popover(ctx, menuPill, filterHost, { title: "Neighborhood", onOpen: () => menu.body.replaceChildren(listBody()) });
      }

      /* ---------------------------------------------------------------- body */
      const body = h("div", { class: "in-body" });
      main.append(body);
      const snack = O.snackHost();
      main.append(snack, K.credit());

      const live = h("p", { class: "sr-only", "aria-live": "polite" });
      const chart = lineChart(ctx, { live });

      function render() {
        const m = model(f.hood);
        sub.textContent = (f.hood ? "City inspection results in " + f.hood : "City inspection results across Boston") + ", for the 12 months ending Oct 31, 2026.";
        ctx.setUrl("/insights" + (f.hood ? "?neighborhood=" + slug(f.hood) : ""));
        body.replaceChildren(
          kpis(m),
          h("div", { class: "in-grid" },
            trendCard(m), shareCard(m),
            violationsCard(m), improvedCard(m),
            compareCard(m)),
          backToPass(m),
          aboutCard());
      }

      /* KPI cards */
      /** v: visible value; srv: what a screen reader hears instead of it (when they differ) */
      function kpi(icon, k, v, sVal, viz, srv) {
        return h("li", null, h("article", { class: "in-kpi" },
          h("div", { class: "in-kpi__top" }, h("span", { class: "in-kpi__ic", "aria-hidden": "true" }, K.icon(icon)), h("h3", { class: "in-kpi__k" }, k)),
          srv ? h("p", { class: "in-kpi__v" }, h("span", { "aria-hidden": "true" }, v), h("span", { class: "sr-only" }, srv)) : h("p", { class: "in-kpi__v" }, v),
          h("p", { class: "in-kpi__s" }, sVal),
          viz ? h("div", { class: "in-kpi__viz" }, viz) : null));
      }
      function kpis(m) {
        const items = [
          kpi("calendar", "Inspections", fmt(m.ins), PERIOD + ", visits and re-checks", sparkline(m.months.map((x) => x.t))),
          kpi("pass", "Passed", pct(m.share), fmt(m.pass) + " of " + fmt(m.ins) + " inspections", segbar(m),
            pct(m.share) + ". Conditional " + pct((m.cond / m.ins) * 100) + ", fail " + pct((m.fail / m.ins) * 100) + "."),
          kpi("store", "Food establishments", fmt(m.places), "Active and licensed, as of " + K.data.asOfLabel, null),
          m.hood
            ? kpi("history", "Passed, vs the year before", h("span", null, pts(m.change), h("small", null, "pts")), "From " + pct(m.prev) + " in " + PREV_PERIOD, null, ptsWords(m.change))
            : kpi("map", "Neighborhoods", String(S.neighborhoods), "From East Boston to West Roxbury", null),
        ];
        return h("ul", { class: "in-kpis" + (mobile ? " uk-hscroll" : ""), role: "list", tabindex: mobile ? "0" : null, "aria-label": "Key numbers" + (m.hood ? ", " + m.hood : ", Boston") }, items);
      }

      /* results over time */
      function trendCard(m) {
        const mk = (id, label) => h("button", { type: "button", "data-ui-action": "", "aria-pressed": String(f.mode === id), onclick: () => { if (f.mode === id) return; f.mode = id; paintTrend(m, seg); } }, label);
        const seg = h("div", { class: "in-seg", role: "group", "aria-label": "Show" }, mk("share", "Share passed"), mk("count", "Inspections"));
        const say = h("p", { class: "in-say" });
        const legend = h("ul", { class: "in-legend", role: "list" });
        const tblId = ctx.uid("months");
        const tableWrap = h("div", { class: "in-tablewrap", id: tblId, hidden: true });
        const tgl = h("button", { type: "button", class: "in-toggle", "aria-expanded": "false", "aria-controls": tblId }, h("span", null, "Show the numbers"), K.icon("chevron-down"));
        tgl.addEventListener("click", () => { const open = tableWrap.hidden; tableWrap.hidden = !open; tgl.setAttribute("aria-expanded", String(open)); tgl.firstChild.textContent = open ? "Hide the numbers" : "Show the numbers"; });
        tableWrap.append(monthTable(m));
        const card = h("section", { class: "in-card in-s8 in-stretch" },
          h("div", { class: "in-card__head" }, h("div", { class: "in-card__t" }, h("h3", { class: "in-card__title" }, "Results over time"), h("p", { class: "in-card__sub" }, "Each month, " + PERIOD)), seg),
          say, chart.el, legend, h("div", { class: "in-more" }, tgl), tableWrap, live);
        card.say = say; card.legend = legend;
        trendParts = { say, legend };
        paintTrend(m, seg);
        return card;
      }
      let trendParts = null;
      function paintTrend(m, seg) {
        seg.querySelectorAll("button").forEach((b, i) => b.setAttribute("aria-pressed", String((i === 0) === (f.mode === "share"))));
        const months = m.months;
        const label = (x) => x.mo;
        const year = (x, i) => (i === 0 || x.mo === "Jan" ? String(x.y) : "");
        const full = (x) => FULL_MONTH[x.mo] + " " + x.y;
        if (f.mode === "share") {
          const vals = months.map((x) => (x.t ? (x.p / x.t) * 100 : 0));
          const loV = Math.min(...vals), hiV = Math.max(...vals);
          let lo = Math.max(0, Math.floor((loV - 4) / 5) * 5), hi = Math.min(100, Math.ceil((hiV + 4) / 5) * 5);
          if (hi - lo < 15) hi = Math.min(100, lo + 15);
          const step = niceStep(hi - lo), ticks = [];
          for (let t = lo; t <= hi + 0.001; t += step) ticks.push(t);
          const iLo = vals.indexOf(loV), iHi = vals.indexOf(hiV);
          chart.set({
            points: months.map((x, i) => ({ x: label(x), year: year(x, i), full: full(x), v: vals[i], lines: [fmt(x.p) + " of " + fmt(x.t) + " inspections passed"] })),
            fmt: (v) => pct(v), unit: "passed", tickFmt: (t) => t + "%", lo, hi, ticks, area: false, ref: { v: m.share },
            label: "Line chart, share of inspections that passed each month " + m.inBoston + ", " + PERIOD + ". Between " + pct(loV) + " in " + full(months[iLo]) + " and " + pct(hiV) + " in " + full(months[iHi]) + "; " + pct(m.share) + " over the 12 months.",
          });
          const summer = ["Jun", "Jul", "Aug"].indexOf(months[iLo].mo) !== -1;
          trendParts.say.replaceChildren("Each month, between ", h("b", null, pct(loV)), " and ", h("b", null, pct(hiV)), " of inspections passed. The share was lowest in " + FULL_MONTH[months[iLo].mo] + (summer ? ", in the busy summer months." : "."));
          trendParts.legend.replaceChildren(h("li", null, h("i", { class: "in-key", "aria-hidden": "true" }), "Share passed, each month"), h("li", null, h("i", { class: "in-key in-key--ref", "aria-hidden": "true" }), "12 months overall: " + pct(m.share)));
        } else {
          const vals = months.map((x) => x.t);
          const maxV = Math.max(...vals), step = niceStep(maxV * 1.08), ticks = [];
          for (let t = 0; t <= maxV * 1.08 + step * 0.01; t += step) ticks.push(t);
          if (ticks[ticks.length - 1] < maxV) ticks.push(ticks[ticks.length - 1] + step);
          const iHi = vals.indexOf(maxV), iLo = vals.indexOf(Math.min(...vals));
          chart.set({
            points: months.map((x, i) => ({ x: label(x), year: year(x, i), full: full(x), v: x.t, lines: [fmt(x.p) + " passed · " + fmt(x.t - x.p - x.f) + " conditional · " + fmt(x.f) + " fail"] })),
            fmt: (v) => fmt(v), unit: "inspections", tickFmt: (t) => fmt(t), lo: 0, hi: ticks[ticks.length - 1], ticks, area: true, ref: null,
            label: "Area chart, inspections each month " + m.inBoston + ", " + PERIOD + ". Most in " + full(months[iHi]) + " (" + fmt(maxV) + "), fewest in " + full(months[iLo]) + " (" + fmt(vals[iLo]) + "); " + fmt(m.ins) + " in all.",
          });
          trendParts.say.replaceChildren("Inspections peaked in ", FULL_MONTH[months[iHi].mo], " (", h("b", null, fmt(maxV)), ") and were fewest in ", FULL_MONTH[months[iLo].mo], " (", h("b", null, fmt(vals[iLo])), "). ", fmt(m.ins), " in all.");
          trendParts.legend.replaceChildren(h("li", null, h("i", { class: "in-key in-key--area", "aria-hidden": "true" }), "Inspections, each month"));
        }
      }
      function monthTable(m) {
        const cols = mobile ? ["Month", "Inspections", "Passed", "Share"] : ["Month", "Inspections", "Passed", "Conditional", "Fail", "Share passed"];
        return h("table", { class: "in-table" },
          h("caption", { class: "sr-only" }, "Inspections and results each month " + m.inBoston + ", " + PERIOD),
          h("thead", null, h("tr", null, cols.map((c, i) => h("th", { scope: "col", class: i ? "n" : null }, c)))),
          h("tbody", null, m.months.map((x) => {
            const c = x.t - x.p - x.f;
            const cells = mobile ? [fmt(x.t), fmt(x.p), pct((x.p / x.t) * 100)] : [fmt(x.t), fmt(x.p), fmt(c), fmt(x.f), pct((x.p / x.t) * 100)];
            return h("tr", null, h("th", { scope: "row" }, x.mo + " " + x.y), cells.map((v) => h("td", { class: "n" }, v)));
          })));
      }

      /* how inspections ended */
      function shareCard(m) {
        const n = { pass: m.pass, conditional: m.cond, fail: m.fail };
        return h("section", { class: "in-card in-s4 in-stretch" },
          h("div", { class: "in-card__t" }, h("h3", { class: "in-card__title" }, "How inspections ended"), h("p", { class: "in-card__sub" }, fmt(m.ins) + " inspections " + m.inBoston + ", " + PERIOD)),
          h("div", { class: "in-share" }, segbar(m, true),
            h("ul", { class: "in-share__list", role: "list" }, RESULT.map((r) => h("li", { class: "in-share__row" },
              K.status(r.kind),
              h("span", { class: "in-share__v" }, h("b", null, pct((n[r.kind] / m.ins) * 100)), h("span", null, fmt(n[r.kind]))),
              h("p", null, r.line))))));
      }

      /* most common violations */
      function violationsCard(m) {
        const listEl = h("ol", { class: "in-vlist", role: "list" });
        const moreBtn = h("button", { type: "button", class: "in-toggle", "aria-expanded": String(f.allViol) });
        const chips = K.chips(ctx, {
          label: "Severity", class: "in-chips", value: f.sev,
          items: [{ id: 0, label: "All" }, { id: 3, label: "Critical" }, { id: 2, label: "Major" }, { id: 1, label: "Minor" }],
          onChange: (v) => {
            f.sev = v;
            const t = chips.querySelector('[aria-pressed="true"]');
            const after = () => { paint(); app.announce(shownCount() + " violation types shown"); };
            if (!K.load) { after(); return; }
            K.load(ctx, listEl, { trigger: t, render: after, skeleton: () => h("li", { class: "in-v-skel", "aria-hidden": "true" },
              Array.from({ length: Math.min(5, listEl.children.length || 5) }, () => h("div", { class: "in-v in-v--skel" },
                h("span", { class: "uk-skel", style: { width: "62%", height: "16px" } }), h("span", { class: "uk-skel", style: { width: "72px", height: "24px", borderRadius: "999px" } }),
                h("span", { class: "uk-skel", style: { width: "44%", height: "12px", gridColumn: "1 / -1" } }), h("span", { class: "uk-skel", style: { width: "100%", height: "8px", borderRadius: "999px", gridColumn: "1 / -1" } })))) });
          },
        });
        let shownCount = () => 0;
        function paint() {
          const all = m.viol.filter((v) => !f.sev || v.sev === f.sev).sort((a, b) => b.n - a.n);
          const LIMIT = 5;
          const list = f.allViol ? all : all.slice(0, LIMIT);
          const max = Math.max(1, ...all.map((v) => v.n));
          shownCount = () => list.length;
          listEl.replaceChildren(...list.map((v) => h("li", { class: "in-v" },
            h("div", { class: "in-v__t" }, h("b", null, v.name), h("small", null, "City wording: " + v.city)),
            sevTag(v.sev),
            h("div", { class: "in-v__bar" }, bar(v.n, max), h("b", null, fmt(v.n), h("span", { class: "sr-only" }, " citations"))))));
          moreBtn.hidden = all.length <= LIMIT;
          moreBtn.setAttribute("aria-expanded", String(f.allViol));
          moreBtn.replaceChildren(h("span", null, f.allViol ? "Show fewer" : "Show all " + all.length + " types"), K.icon("chevron-down"));
        }
        moreBtn.addEventListener("click", () => {
          const first = listEl.children.length;
          f.allViol = !f.allViol;
          paint();
          if (f.allViol && listEl.children[first]) app.announce((listEl.children.length - first) + " more violation types shown");
        });
        paint();
        return h("section", { class: "in-card in-s7 in-stretch" },
          h("div", { class: "in-card__t" }, h("h3", { class: "in-card__title" }, "Most common violations"),
            h("p", { class: "in-card__sub" }, "Citations " + m.inBoston + ", " + PERIOD + ". One inspection can cite several.")),
          chips, listEl, h("div", { class: "in-more" }, moreBtn),
          h("p", { class: "in-note" }, "Severity is the City's: critical issues can make someone sick directly (like food held at the wrong temperature); major and minor ones raise the risk or are about upkeep."));
      }

      /* most improved (careful wording; small neighborhoods are not ranked) */
      function improvedCard(m) {
        const ranked = HOODS.filter((x) => x.ins >= MIN_RANKED && x.change > 0.04).sort((a, b) => b.change - a.change).slice(0, 5);
        const sel = m.hood ? HOODS.find((x) => x.name === m.hood) : null;
        const kids = [
          h("div", { class: "in-card__t" }, h("h3", { class: "in-card__title" }, "Most improved"),
            h("p", { class: "in-card__sub" }, "Biggest rise in the share of inspections that passed, compared with " + PREV_PERIOD)),
          h("ol", { class: "in-imp", role: "list" }, ranked.map((x, i) => h("li", { class: sel && sel.name === x.name ? "is-sel" : null },
            h("span", { class: "in-imp__n", "aria-hidden": "true" }, String(i + 1)),
            h("span", { class: "in-imp__t" }, h("b", null, x.name), h("small", null, "From " + pct(x.prev) + " to " + pct(x.share) + " passed · " + fmt(x.ins) + " inspections")),
            h("span", { class: "in-delta" }, h("span", { "aria-hidden": "true" }, pts(x.change) + " pts"), h("span", { class: "sr-only" }, ptsWords(x.change)))))),
        ];
        if (sel && !ranked.includes(sel)) {
          kids.push(h("p", { class: "in-hoodline" }, K.icon("pin"), h("span", null, h("b", null, sel.name), ": " + pct(sel.share) + " passed, " + ptsWords(sel.change) + " from the year before" + (sel.ins < MIN_RANKED ? " (too few inspections to rank)" : "") + ".")));
        }
        const b = model(null);
        kids.push(h("p", { class: "in-hoodline" }, K.icon("map"), h("span", null, h("b", null, "All of Boston"), ": from " + pct(b.prev) + " to " + pct(b.share) + " passed, " + ptsWords(b.change) + ".")));
        kids.push(h("p", { class: "in-note" }, "Neighborhoods with fewer than " + MIN_RANKED + " inspections in either year aren't ranked: a few visits can swing their share."));
        return h("section", { class: "in-card in-s5 in-stretch" }, kids);
      }

      /* neighborhoods compared: sortable table, the Passed column is the bar chart */
      function compareCard(m) {
        const COLS = [
          { key: "name", label: "Neighborhood", num: false },
          { key: "places", label: "Places", num: true, desk: true },
          { key: "ins", label: "Inspections", num: true, desk: true },
          { key: "share", label: "Passed", num: false },
          { key: "fail", label: "Failed", num: true, desk: true },
          { key: "change", label: mobile ? "Change" : "Change, pts", num: true },
          { key: "risk", label: "Avg. risk", num: true, desk: true },
        ].filter((c) => !(mobile && c.desk));
        const val = (x, k) => (k === "fail" ? x.fail / x.ins : x[k]);
        const tbody = h("tbody");
        const ths = COLS.map((c) => {
          const btn = h("button", { type: "button", class: "in-sort", "data-ui-action": "" }, h("span", null, c.label), K.icon("chevron-down"));
          const th = h("th", { scope: "col", class: c.num ? "n" : null }, btn);
          btn.addEventListener("click", () => {
            const s0 = f.sort;
            f.sort = { key: c.key, dir: s0.key === c.key ? (s0.dir === "desc" ? "asc" : "desc") : c.key === "name" || c.key === "risk" ? "asc" : "desc" };
            O.flip(ctx, tbody, () => paint());
            app.announce("Sorted by " + c.label.toLowerCase() + ", " + (f.sort.key === "name" ? (f.sort.dir === "asc" ? "A to Z" : "Z to A") : f.sort.dir === "desc" ? "highest first" : "lowest first"));
          });
          th.btn = btn; th.col = c;
          return th;
        });
        const moreBtn = h("button", { type: "button", class: "in-toggle", "aria-expanded": String(f.allHoods) });
        function paint() {
          const { key, dir } = f.sort;
          const rows = HOODS.slice().sort((a, b) => {
            const va = val(a, key), vb = val(b, key);
            const c = typeof va === "string" ? va.localeCompare(vb) : va - vb;
            return (dir === "asc" ? c : -c) || a.name.localeCompare(b.name);
          });
          let list = f.allHoods ? rows : rows.slice(0, mobile ? 8 : 10);
          if (m.hood && list.every((x) => x.name !== m.hood)) list = list.concat(rows.filter((x) => x.name === m.hood));
          ths.forEach((th) => { if (th.col.key === key) th.setAttribute("aria-sort", dir === "asc" ? "ascending" : "descending"); else th.removeAttribute("aria-sort"); });
          tbody.replaceChildren(...list.map((x) => {
            const cells = COLS.slice(1).map((c) => {
              if (c.key === "share") return h("td", { class: "in-passcell" }, h("span", { class: "in-pbar" }, bar(x.share, 100, (PASS / TOTAL) * 100), h("b", null, pct(x.share))));
              if (c.key === "change") return h("td", { class: "n in-chg" }, h("span", { "aria-hidden": "true" }, pts(x.change)), h("span", { class: "sr-only" }, ptsWords(x.change)));
              if (c.key === "fail") return h("td", { class: "n" }, pct((x.fail / x.ins) * 100));
              return h("td", { class: "n" }, fmt(x[c.key]));
            });
            return h("tr", { class: m.hood === x.name ? "is-sel" : null, "data-id": x.name },
              h("th", { scope: "row" }, x.name, mobile ? h("small", null, fmt(x.ins) + " inspections") : null, m.hood === x.name ? h("span", { class: "sr-only" }, " (selected)") : null), cells);
          }));
          moreBtn.replaceChildren(h("span", null, f.allHoods ? "Show fewer" : "Show all " + HOODS.length + " neighborhoods"), K.icon("chevron-down"));
          moreBtn.setAttribute("aria-expanded", String(f.allHoods));
        }
        moreBtn.addEventListener("click", () => {
          const before = tbody.children.length;
          f.allHoods = !f.allHoods;
          paint();
          if (f.allHoods) { const r = tbody.children[before]; const th = r && r.querySelector("th"); app.announce((tbody.children.length - before) + " more neighborhoods shown"); if (th) th.scrollIntoView({ block: "nearest" }); }
        });
        const table = h("table", { class: "in-table" },
          h("caption", { class: "sr-only" }, "Neighborhoods compared, " + PERIOD + ". Passed = share of inspections that passed; Boston-wide is " + pct((PASS / TOTAL) * 100) + ". Change is in percentage points, compared with " + PREV_PERIOD + ". Avg. risk is SafePlate's estimate, 0 to 100, lower is better. Column headers sort the table."),
          h("thead", null, h("tr", null, ths)), tbody);
        paint();
        return h("section", { class: "in-card in-s12 in-cmp" },
          h("div", { class: "in-card__head" },
            h("div", { class: "in-card__t" }, h("h3", { class: "in-card__title" }, "Neighborhoods compared"),
              h("p", { class: "in-card__sub" }, "All " + HOODS.length + " neighborhoods, " + PERIOD + (m.hood ? " · " + m.hood + " highlighted" : "") + ". Tap a column to sort."))),
          h("div", { class: "in-tablewrap" }, table),
          h("div", { class: "in-cmp__foot" },
            h("span", { class: "in-tick-key" }, h("i", { "aria-hidden": "true" }), "Boston-wide: " + pct((PASS / TOTAL) * 100) + " passed"),
            moreBtn),
          h("p", { class: "in-note" }, "Differences partly reflect the mix of places in each neighborhood and when they were inspected. " + (mobile ? "" : "Avg. risk is SafePlate's estimate, 0–100, lower is better.")));
      }

      /* places back to a pass (store cards) */
      function backToPass(m) {
        const list = K.data.improved(80).filter((x) => !m.hood || x.place.neighborhood === m.hood).slice(0, 10);
        const monthYear = (d) => { const t = A.parse(d); return A.MONTHS[t.getMonth()] + " " + t.getFullYear(); };
        return K.carousel(ctx, {
          title: mobile ? "Passed again after a fail" : "Passed again after a failed inspection",
          sub: (m.hood ? "In " + m.hood : "Across Boston") + " · their latest City result is a pass",
          seeAll: { href: ctx.href("search"), label: "See all" },
          items: list.map((x) => K.storeCard(ctx, x.place, { heading: 4, extra: h("span", { class: "uk-card__extra" }, K.icon("history"), h("span", null, "Passed again " + x.daysToRecover + " days after a " + monthYear(x.failDate) + " fail")) })),
          empty: K.empty({ icon: "info", title: "None in " + (m.hood || "Boston") + " right now", body: "No place here has gone from a failed inspection to a pass in the last two years.", compact: true }),
        });
      }

      function aboutCard() {
        const row = (icon, t, p) => h("li", null, h("span", { class: "in-about__ic", "aria-hidden": "true" }, K.icon(icon)), h("div", null, h("b", null, t), h("p", null, p)));
        return h("section", { class: "in-card", style: { marginTop: "var(--ui-section-gap)" } },
          h("div", { class: "in-card__t" }, h("h3", { class: "in-card__title" }, "About these numbers")),
          h("ul", { class: "in-about", role: "list" },
            row("database", "Where they come from", "The City of Boston's food inspection records, published on Analyze Boston. Data as of " + K.data.asOfLabel + "."),
            row("calendar", "What's counted", "Every inspection in the 12 months ending Oct 31, 2026, re-checks included. A place inspected three times counts three times."),
            row("shield", "What a result means", "What the inspector saw on that day. It describes the visit, not every meal served."),
            row("chart", "Neighborhoods and estimates", "The City's 23 neighborhoods. Risk is SafePlate's estimate from recent inspections, 0–100, lower is better.")));
      }

      /* ---------------------------------------------------------------- filter changes keep the frame */
      let busyT = 0;
      function setHood(name, trigger) {
        if (name === f.hood) { paintChips(true); return; }
        f.hood = name;
        f.allHoods = false;
        paintChips(true); // rebuilt chips: the pressed state follows the chip that keeps focus
        const t = trigger && trigger.isConnected ? trigger : chipsRow.contains(document.activeElement) ? document.activeElement : menuPill;
        const done = () => {
          body.classList.remove("is-busy");
          body.removeAttribute("aria-busy");
          render();
          const m = model(f.hood);
          app.announce("Showing " + (f.hood || "all of Boston") + ": " + fmt(m.ins) + " inspections, " + pct(m.share) + " passed.");
        };
        // a re-filter keeps the frame: the current numbers dim while the (simulated) request runs, then repaint
        // (no skeleton over charts, no layout jump); K.load runs the desktop progress bar on the chip
        body.classList.add("is-busy");
        if (K.load) { K.load(ctx, body, { render: done, trigger: t }); return; }
        clearTimeout(busyT);
        body.setAttribute("aria-busy", "true");
        busyT = setTimeout(() => { if (!ctx.signal.aborted) done(); }, 320);
      }
      ctx.signal.addEventListener("abort", () => clearTimeout(busyT));

      paintChips(false);
      render();
      return { destroy() {} };
    },
  });
})();
