/* 19 Donut + line · after Spectra by Emote Agency (REF-SF6). Boston-wide insights, laid out as an
   editorial page rather than a dashboard: the headline, one sentence that says what the numbers mean,
   a round "result plate" and a bare monthly line. Each block plays once as it scrolls into view, as
   in the shot: the plate's ring sweeps clockwise from 12 o'clock in one continuous head (0 → 356°,
   1.6 s, cubic-bezier(0.41, 0.23, 0.30, 0.80)) and changes colour per segment (Pass → Conditional →
   Fail, the status set, each named by its icon + label sticker below) while the pass share counts up
   linearly (2.13 s, landing ~0.5 s after the ring); the line draws left → right on an ease-out
   (1.5 s, cubic-bezier(0, 0, 0.58, 1)) past a peak marker already in place while the 12-month total
   counts up linearly at its end. The plate is whichever of the palette's ground and ink is lighter,
   so the status arcs keep ≥ 3:1 in every palette. Canonical numbers: 9,412 inspections in the
   12 months ending Oct 31, 2026 (data as of Nov 1, 2026), 71 % of them Pass. Reduced motion: the
   finished page. Every chart has its numbers as text. */
(function () {
  "use strict";
  const h = LAB.h;

  const IDEA = LAB.copy.ideas[6];
  const S = LAB.copy.stats;
  const E_SWEEP = CustomEase.create("fx19-sweep", "M0,0 C0.41,0.23 0.3,0.8 1,1"); // REF-SF6 ring, rmse 0.003
  const E_DRAW = CustomEase.create("fx19-draw", "M0,0 C0,0 0.58,1 1,1");          // REF-SF6 line, ease-out
  const T = { sweep: 1.6, pct: 2.13, draw: 1.5, kpi: 2.1 };                        // seconds, REF-SF6
  const SWEEP_END = 356;   // the head stops 4° short of a full turn
  const GAP = 5;           // visible gap between segments (≈ 139 → 144° in the shot)
  const R = 90, SW = 12;   // ring radius / stroke in a 220 viewBox (shot: r 79, ~10 px stroke on a 240 card)
  const CIRC = 2 * Math.PI * R;
  const CAP = ((SW / 2) / R) * (180 / Math.PI); // round cap, in degrees
  const PERIOD = "Nov 2025 – Oct 2026";

  const TOTAL = S.inspectionsLastYear; // 9,412 inspections, 12 months ending Oct 31, 2026
  const RESULTS = [
    { kind: "pass", label: "Pass", n: 6683 },
    { kind: "conditional", label: "Conditional", n: 1882 },
    { kind: "fail", label: "Fail", n: 847 },
  ];
  RESULTS.forEach((r) => { r.pct = Math.round((r.n / TOTAL) * 100); });
  const MONTHS = [ // Nov 2025 → Oct 2026, sums to 9,412
    ["Nov", 2025, 640], ["Dec", 2025, 560], ["Jan", 2026, 470], ["Feb", 2026, 520], ["Mar", 2026, 690], ["Apr", 2026, 820],
    ["May", 2026, 960], ["Jun", 2026, 1104], ["Jul", 2026, 1010], ["Aug", 2026, 930], ["Sep", 2026, 880], ["Oct", 2026, 828],
  ];
  const PEAK = MONTHS.reduce((b, m, i) => (m[2] > MONTHS[b][2] ? i : b), 0);
  const LOW = MONTHS.reduce((b, m, i) => (m[2] < MONTHS[b][2] ? i : b), 0);
  const LAST = MONTHS.length - 1;
  const Y_MAX = 1250;
  const fmt = (n) => Math.round(n).toLocaleString("en-US");

  const CSS = `
.fx19{position:relative;container-type:inline-size;color:var(--ink);min-height:var(--stage-h)}
.fx19-grid{height:max(var(--stage-h),660px);display:grid;grid-template-columns:repeat(12,minmax(0,1fr));grid-template-rows:auto auto minmax(0,1fr) auto;gap:clamp(18px,2cqw,30px) clamp(16px,1.7cqw,28px);padding:clamp(26px,3cqw,46px) var(--gutter) clamp(18px,2cqw,30px)}
.fx19-head{grid-column:1/8;grid-row:1;display:grid;align-content:start;gap:14px}
.fx19-title{margin:0;font-size:clamp(40px,5.2cqw,84px)}
.fx19-title span{display:block}
.fx19-say{grid-column:1/7;grid-row:2;margin:0;max-width:30ch;font-size:clamp(18px,1.7cqw,25px);line-height:1.35;text-wrap:pretty}
.fx19-say b{font-weight:650}
/* the result plate: a round plate in the lighter of ground/ink, the ring on its rim */
.fx19-plate{grid-column:8/13;grid-row:1/4;margin:0;min-height:0;display:grid;grid-template-rows:minmax(0,1fr) auto;gap:clamp(14px,1.6cqw,24px);align-items:center}
.fx19-disc{position:relative;width:100%;height:100%;max-height:520px;align-self:stretch;container-type:size}
.fx19-disc svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.fx19-face{fill:var(--plate);stroke:var(--plate-rim);stroke-width:1}
.fx19-track{fill:none;stroke:color-mix(in srgb,var(--plate-ink) 10%,transparent);stroke-width:${SW}}
.fx19-seg{fill:none;stroke-width:${SW};stroke-linecap:round}
.fx19-segg{transition:opacity .25s}
.fx19-seg--pass{stroke:var(--pass)}
.fx19-seg--conditional{stroke:var(--cond)}
.fx19-seg--fail{stroke:var(--fail)}
.fx19-plate[data-hi] .fx19-segg{opacity:.22}
.fx19-plate[data-hi="pass"] .fx19-segg--pass,.fx19-plate[data-hi="conditional"] .fx19-segg--conditional,.fx19-plate[data-hi="fail"] .fx19-segg--fail{opacity:1}
.fx19-center{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:2.4cqmin;color:var(--plate-ink);pointer-events:none}
.fx19-center .lab-label{color:var(--plate-ink);font-size:max(11px,2.8cqmin)}
.fx19-pct{margin:0;font-size:30cqmin;line-height:.8;font-variant-numeric:tabular-nums;white-space:nowrap}
.fx19-pct small{font-size:.4em;margin-left:.04em;vertical-align:.95em}
.fx19-legend{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:0;padding:0;list-style:none}
.fx19-legend li{display:grid;justify-items:start;gap:8px;padding-top:12px;border-top:1px solid var(--line-strong);cursor:default}
.fx19-share{display:flex;align-items:baseline;gap:8px;margin:0}
.fx19-share b{font-family:var(--font-display);font-weight:var(--display-weight);letter-spacing:var(--display-tracking);font-size:clamp(26px,2.3cqw,36px);line-height:1}
.fx19-share span{font-family:var(--font-mono);font-size:13px;color:var(--muted)}
/* the monthly line: a bare baseline, three direct labels, the 12-month total counting at its end */
.fx19-line{grid-column:1/8;grid-row:3;margin:0;min-height:0;display:grid;grid-template-rows:auto minmax(0,1fr);gap:10px;padding-top:clamp(14px,1.4cqw,20px);border-top:1px solid var(--line-strong)}
.fx19-line__top{display:flex;justify-content:space-between;align-items:flex-end;gap:8px 24px;flex-wrap:wrap}
.fx19-line__top .lab-label{display:grid;gap:4px}
.fx19-kpi{display:grid;justify-items:end;gap:4px;margin:0;text-align:right}
.fx19-kpi__num{font-family:var(--font-display);font-weight:var(--display-weight);letter-spacing:var(--display-tracking);font-size:clamp(48px,5.4cqw,88px);line-height:.85;color:var(--accent-text);font-variant-numeric:tabular-nums;white-space:nowrap}
.fx19-plot{position:relative;min-height:150px}
.fx19-plot svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.fx19-axis{stroke:var(--line-strong);stroke-width:1}
.fx19-t{font-family:var(--font-mono);font-size:11px;letter-spacing:.06em;fill:var(--muted)}
.fx19-t--x{text-anchor:middle;text-transform:uppercase}
.fx19-lbl{font-family:var(--font-mono);font-size:12px;fill:var(--muted);text-anchor:middle}
.fx19-lbl tspan:first-child{fill:var(--ink);font-size:14px}
.fx19-path{fill:none;stroke:var(--accent-text);stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.fx19-area{fill:var(--lime);opacity:.1}
.fx19-dot{fill:var(--accent-text);stroke:var(--bg);stroke-width:2}
.fx19-hair{stroke:var(--line-strong);stroke-width:1}
.fx19-hover{opacity:0;transition:opacity .15s;pointer-events:none}
.fx19-plot.is-hover .fx19-hover{opacity:1}
.fx19-tip{position:absolute;top:0;left:0;padding:6px 10px;border-radius:8px;background:var(--bg);border:1px solid var(--line-strong);font-family:var(--font-mono);font-size:12px;white-space:nowrap;color:var(--ink);opacity:0;pointer-events:none;transition:opacity .15s}
.fx19-plot.is-hover .fx19-tip{opacity:1}
.fx19-credit{grid-column:1/13;grid-row:4;margin:0}
@container (max-width: 699px){
  .fx19-grid{height:auto;min-height:var(--stage-h);grid-template-columns:minmax(0,1fr);grid-template-rows:none;gap:18px;padding:28px var(--gutter) 30px}
  .fx19-head,.fx19-say,.fx19-plate,.fx19-line,.fx19-credit{grid-column:1;grid-row:auto}
  .fx19-title{font-size:12cqw}
  .fx19-say{font-size:18px}
  .fx19-plate{grid-template-rows:auto auto;gap:18px}
  .fx19-disc{justify-self:center;width:min(320px,84cqw);height:auto;aspect-ratio:1;max-height:none}
  .fx19-legend{grid-template-columns:minmax(0,1fr);gap:0}
  .fx19-legend li{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 0}
  .fx19-share b{font-size:28px}
  .fx19-line__top{align-items:flex-start;flex-direction:column}
  .fx19-kpi{justify-items:start;text-align:left}
  .fx19-kpi__num{font-size:18cqw}
  .fx19-plot{height:230px;min-height:0}
  .fx19.is-pv .fx19-say{display:none}
  .fx19.is-pv .fx19-grid{gap:14px;padding-top:20px}
  .fx19.is-pv .fx19-title{font-size:10cqw}
}`;

  /* Fritsch–Carlson monotone cubic: smooth, never overshoots the data */
  function monotone(pts) {
    const n = pts.length, m = [], t = [];
    for (let i = 0; i < n - 1; i++) m[i] = (pts[i + 1].y - pts[i].y) / (pts[i + 1].x - pts[i].x);
    t[0] = m[0]; t[n - 1] = m[n - 2];
    for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2;
    for (let i = 0; i < n - 1; i++) {
      if (m[i] === 0) { t[i] = t[i + 1] = 0; continue; }
      const a = t[i] / m[i], b = t[i + 1] / m[i], s = a * a + b * b;
      if (s > 9) { const k = 3 / Math.sqrt(s); t[i] = k * a * m[i]; t[i + 1] = k * b * m[i]; }
    }
    let d = "M" + pts[0].x.toFixed(2) + "," + pts[0].y.toFixed(2);
    for (let i = 0; i < n - 1; i++) {
      const dx = (pts[i + 1].x - pts[i].x) / 3;
      d += "C" + (pts[i].x + dx).toFixed(2) + "," + (pts[i].y + t[i] * dx).toFixed(2) + " " + (pts[i + 1].x - dx).toFixed(2) + "," + (pts[i + 1].y - t[i + 1] * dx).toFixed(2) + " " + pts[i + 1].x.toFixed(2) + "," + pts[i + 1].y.toFixed(2);
    }
    return d;
  }

  /* relative luminance of any CSS colour (normalised through a 2D canvas) */
  let probe = null;
  function luminance(css) {
    probe = probe || document.createElement("canvas").getContext("2d");
    probe.fillStyle = "#000";
    probe.fillStyle = css;
    const hex = String(probe.fillStyle);
    if (hex[0] !== "#") return 0;
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }

  let uid = 0;

  LAB.register({
    id: "19",
    slug: "donut-line",
    name: "Donut + line",
    category: "data",
    idea: 6,
    inspiredBy: {
      site: "Spectra · Analytics Dashboard (Dribbble)", designer: "Emote Agency", award: "Dribbble popular", year: 2026, url: "https://dribbble.com/shots/27424504-Spectra-Analytics-Dashboard",
      effect: "segmented donut sweeps clockwise while its % counts up; the line chart draws left to right; the KPI counts up; each block plays once as it scrolls in",
      measured: "ring 0 → 356° from 12 o'clock in 1.6 s, cubic-bezier(0.41, 0.23, 0.30, 0.80), colour per segment, ~5° gaps; % counter linear ~2.13 s (lands ~470 ms after the ring); line draw ease-out cubic-bezier(0, 0, 0.58, 1) ~1.5 s with the highlight point already in place; KPI linear",
    },
    scroll: false,
    frame: "page",
    height: 1,
    mount(root, ctx) {
      const reduced = ctx.reducedMotion;
      const ID = "fx19-" + ++uid; // gradient / clip ids, unique per mount (section + preview can coexist)

      /* ---- the plate's colours: the lighter of ground and ink, so status arcs keep contrast ---- */
      const rs = getComputedStyle(root);
      const bg = rs.getPropertyValue("--bg").trim(), ink = rs.getPropertyValue("--ink").trim();
      const darkUI = luminance(bg) < luminance(ink);
      const plateVars = darkUI
        ? { "--plate": "var(--ink)", "--plate-ink": "var(--bg)", "--plate-rim": "transparent" }
        : { "--plate": "var(--surface)", "--plate-ink": "var(--ink)", "--plate-rim": "var(--line-strong)" };

      /* ---- the result plate ---- */
      let a = 0;
      const span = SWEEP_END - GAP * (RESULTS.length - 1);
      const segs = RESULTS.map((r, i) => {
        const s = { kind: r.kind, a, b: i === RESULTS.length - 1 ? SWEEP_END : a + (span * r.n) / TOTAL };
        a = s.b + GAP;
        s.el = h("svg:circle", { class: "fx19-seg fx19-seg--" + r.kind, cx: "110", cy: "110", r: String(R), "stroke-dasharray": "0 " + CIRC });
        return s;
      });
      const ringSvg = h("svg:svg", { viewBox: "0 0 220 220", "aria-hidden": "true", focusable: "false" },
        h("svg:circle", { class: "fx19-face", cx: "110", cy: "110", r: "109.5" }),
        h("svg:circle", { class: "fx19-track", cx: "110", cy: "110", r: String(R) }),
        segs.map((s) => h("svg:g", { class: "fx19-segg fx19-segg--" + s.kind }, s.el)));
      const pctNum = h("span", null, "0");
      const legend = h("ul", { class: "fx19-legend" }, RESULTS.map((r) => h("li", { "data-kind": r.kind },
        LAB.status(r.kind, null, { size: "sm" }),
        h("p", { class: "fx19-share" }, h("b", null, r.pct + "%"), h("span", null, fmt(r.n))))));
      const plate = h("figure", { class: "fx19-plate" },
        h("div", { class: "fx19-disc" }, ringSvg,
          h("div", { class: "fx19-center", "aria-hidden": "true" },
            h("p", { class: "fx19-pct lab-display" }, pctNum, h("small", null, "%")),
            h("p", { class: "lab-label" }, "passed"))),
        legend,
        h("figcaption", { class: "sr-only" }, "Results of " + fmt(TOTAL) + " inspections, " + PERIOD + ": " +
          RESULTS.map((r) => r.label + " " + r.pct + " percent, " + fmt(r.n)).join("; ") + "."));
      legend.addEventListener("pointerover", (e) => { const li = e.target.closest("li"); if (li) plate.dataset.hi = li.dataset.kind; });
      legend.addEventListener("pointerleave", () => { delete plate.dataset.hi; });

      /* ---- the monthly line ---- */
      const plotSvg = h("svg:svg", { "aria-hidden": "true", focusable: "false" });
      const tip = h("div", { class: "fx19-tip", "aria-hidden": "true" });
      const plot = h("div", { class: "fx19-plot" }, plotSvg, tip);
      const kpiNum = h("span", { class: "fx19-kpi__num", "aria-hidden": "true" }, "0");
      const line = h("figure", { class: "fx19-line" },
        h("div", { class: "fx19-line__top" },
          h("p", { class: "lab-label" }, h("span", null, "Inspections per month"), h("span", null, PERIOD)),
          h("p", { class: "fx19-kpi" }, kpiNum, h("span", { class: "sr-only" }, fmt(TOTAL) + " inspections in 12 months"), h("span", { class: "lab-label", "aria-hidden": "true" }, "inspections in 12 months"))),
        plot,
        h("div", { class: "sr-only" }, h("table", { "aria-label": "Inspections per month, November 2025 to October 2026" }, // named, not captioned: a caption box escapes the 1 px clip
          h("thead", null, h("tr", null, h("th", { scope: "col" }, "Month"), h("th", { scope: "col" }, "Inspections"))),
          h("tbody", null, MONTHS.map((m) => h("tr", null, h("th", { scope: "row" }, m[0] + " " + m[1]), h("td", null, fmt(m[2]))))))));

      const pass = RESULTS[0];
      const head = h("header", { class: "fx19-head" },
        h("p", { class: "lab-label" }, "Boston-wide · " + PERIOD),
        h("h3", { class: "fx19-title lab-display" }, IDEA.headline.split(/(?<=kitchens) /).map((t) => h("span", null, t + " "))));
      const say = h("p", { class: "fx19-say" }, "Of ", h("b", null, fmt(TOTAL) + " inspections"), " in the last 12 months, ", h("b", null, pass.pct + "% ended in a pass"), ".");
      const grid = h("div", { class: "fx19-grid" }, head, say, plate, line,
        h("p", { class: "fx19-credit lab-label" }, LAB.copy.credit + " Data as of " + LAB.formatDate(S.asOfIso) + ". Mock numbers until Phase 3."));
      const wrap = h("div", { class: "fx19" + (ctx.mode === "preview" ? " is-pv" : ""), style: plateVars }, h("style", null, CSS), grid);
      root.append(wrap);

      /* ---- renderers (state objects are what the tweens move) ---- */
      const st = { sweep: 0, pct: 0, draw: 0, kpi: 0 };
      function renderRing() {
        const th = st.sweep;
        for (const s of segs) {
          if (th <= s.a + 0.01) { s.el.style.opacity = "0"; continue; }
          const vis = Math.min(th, s.b) - s.a;
          const len = (Math.max(0.0001, vis - 2 * CAP) / 360) * CIRC;
          s.el.style.opacity = "";
          s.el.setAttribute("stroke-dasharray", len.toFixed(2) + " " + CIRC.toFixed(2));
          s.el.setAttribute("transform", "rotate(" + (-90 + s.a + CAP).toFixed(2) + " 110 110)");
        }
      }
      const renderPct = () => { pctNum.textContent = String(Math.round(st.pct)); };
      const renderKpi = () => { kpiNum.textContent = fmt(st.kpi); };

      let geo = null; // plot geometry, rebuilt on resize
      function buildPlot() {
        const W = plot.clientWidth, H = plot.clientHeight;
        if (W < 40 || H < 40) return;
        const narrow = W < 520;
        const L = 8, Rt = 8, Tp = 34, B = 26;
        const x = (i) => L + ((W - L - Rt) * i) / (MONTHS.length - 1);
        const y = (v) => Tp + (H - Tp - B) * (1 - v / Y_MAX);
        const pts = MONTHS.map((m, i) => ({ x: x(i), y: y(m[2]) }));
        const d = monotone(pts);
        const base = y(0);
        const pk = pts[PEAK];
        const label = (i, above, anchor) => h("svg:text", { class: "fx19-lbl", x: pts[i].x.toFixed(1), y: (pts[i].y + (above ? -14 : 24)).toFixed(1), style: anchor ? { "text-anchor": anchor } : null },
          h("svg:tspan", null, fmt(MONTHS[i][2])), h("svg:tspan", { dx: "6" }, MONTHS[i][0]));
        const kids = [
          h("svg:defs", null,
            h("svg:linearGradient", { id: ID + "-glow", x1: "0", y1: "0", x2: "0", y2: "1" },
              h("svg:stop", { offset: "0", style: { "stop-color": "var(--lime)", "stop-opacity": "0.34" } }),
              h("svg:stop", { offset: "1", style: { "stop-color": "var(--lime)", "stop-opacity": "0" } })),
            h("svg:clipPath", { id: ID + "-clip" }, h("svg:rect", { x: "0", y: "0", width: "0", height: String(H) }))),
          h("svg:line", { class: "fx19-axis", x1: "0", x2: String(W), y1: base.toFixed(1), y2: base.toFixed(1) }),
          MONTHS.map((m, i) => h("svg:text", { class: "fx19-t fx19-t--x", x: x(i).toFixed(1), y: String(H - 6) }, narrow ? m[0][0] : m[0])),
          h("svg:rect", { fill: "url(#" + ID + "-glow)", x: (pk.x - 6).toFixed(1), y: pk.y.toFixed(1), width: "12", height: (base - pk.y).toFixed(1), rx: "6" }),
          h("svg:path", { class: "fx19-area", d: d + "L" + pts[LAST].x.toFixed(2) + "," + base.toFixed(2) + "L" + pts[0].x.toFixed(2) + "," + base.toFixed(2) + "Z", "clip-path": "url(#" + ID + "-clip)" }),
          h("svg:path", { class: "fx19-path", d }),
          h("svg:circle", { class: "fx19-dot", cx: pk.x.toFixed(1), cy: pk.y.toFixed(1), r: "5" }),
          h("svg:g", { class: "fx19-direct" }, label(PEAK, true), label(LOW, false), label(LAST, true, "end")),
          h("svg:g", { class: "fx19-hover" },
            h("svg:line", { class: "fx19-hair", x1: "0", x2: "0", y1: String(Tp - 8), y2: base.toFixed(1) }),
            h("svg:circle", { class: "fx19-dot", cx: "0", cy: "0", r: "4.5" })),
        ];
        plotSvg.setAttribute("viewBox", "0 0 " + W + " " + H);
        plotSvg.replaceChildren(...kids.flat(2));
        const path = plotSvg.querySelector(".fx19-path");
        geo = { W, H, pts, base, path, len: path.getTotalLength(), clip: plotSvg.querySelector("clipPath rect"), hover: plotSvg.querySelector(".fx19-hover"), direct: [...plotSvg.querySelectorAll(".fx19-lbl")] };
        path.style.strokeDasharray = geo.len.toFixed(2) + " " + (geo.len + 2).toFixed(2);
        renderDraw();
      }
      function renderDraw() {
        if (!geo) return;
        const p = st.draw;
        geo.path.style.strokeDashoffset = (geo.len * (1 - p)).toFixed(2);
        geo.path.style.opacity = p > 0.001 ? "" : "0";
        const head = p >= 1 ? geo.W : geo.path.getPointAtLength(geo.len * p).x;
        geo.clip.setAttribute("width", Math.max(0, head).toFixed(1));
        // direct labels appear as the head passes their point (the peak marker is already in place)
        geo.direct.forEach((t) => { t.style.opacity = +t.getAttribute("x") <= head + 1 ? "1" : "0"; });
      }

      // hover layer (fine pointers): nearest month, crosshair + tooltip; values are also in the table
      plot.addEventListener("pointermove", (e) => {
        if (!geo || e.pointerType !== "mouse") return;
        const r = plot.getBoundingClientRect();
        const mx = ((e.clientX - r.left) / r.width) * geo.W;
        let i = 0;
        for (let k = 1; k < geo.pts.length; k++) if (Math.abs(geo.pts[k].x - mx) < Math.abs(geo.pts[i].x - mx)) i = k;
        const p = geo.pts[i];
        const hl = geo.hover.querySelector("line");
        hl.setAttribute("x1", p.x.toFixed(1)); hl.setAttribute("x2", p.x.toFixed(1));
        const c = geo.hover.querySelector("circle");
        c.setAttribute("cx", p.x.toFixed(1)); c.setAttribute("cy", p.y.toFixed(1));
        tip.textContent = MONTHS[i][0] + " " + MONTHS[i][1] + " · " + fmt(MONTHS[i][2]);
        const tw = tip.offsetWidth;
        const left = Math.min(Math.max(0, (p.x / geo.W) * r.width - tw / 2), r.width - tw);
        tip.style.transform = "translate(" + left.toFixed(0) + "px," + Math.max(0, (p.y / geo.H) * r.height - 44).toFixed(0) + "px)";
        plot.classList.add("is-hover");
      });
      plot.addEventListener("pointerleave", () => plot.classList.remove("is-hover"));

      const ro = new ResizeObserver(buildPlot);
      ro.observe(plot);

      /* ---- timelines: one per block ---- */
      const ringTl = (paused) => gsap.timeline({ paused })
        .fromTo(st, { sweep: 0 }, { sweep: SWEEP_END, duration: T.sweep, ease: E_SWEEP, onUpdate: renderRing, onStart: renderRing }, 0)
        .fromTo(st, { pct: 0 }, { pct: pass.pct, duration: T.pct, ease: "none", onUpdate: renderPct }, 0);
      const lineTl = (paused) => gsap.timeline({ paused })
        .fromTo(st, { draw: 0 }, { draw: 1, duration: T.draw, ease: E_DRAW, onUpdate: renderDraw, onStart: renderDraw }, 0)
        .fromTo(st, { kpi: 0 }, { kpi: TOTAL, duration: T.kpi, ease: "none", onUpdate: renderKpi, onStart: renderKpi }, 0);

      function setState(done) {
        st.sweep = done ? SWEEP_END : 0; st.pct = done ? pass.pct : 0; st.draw = done ? 1 : 0; st.kpi = done ? TOTAL : 0;
        renderRing(); renderPct(); renderDraw(); renderKpi();
      }

      if (reduced) {
        setState(true);
        return { destroy() { ro.disconnect(); } };
      }
      setState(false);

      if (ctx.mode === "preview") {
        // index card: both blocks play together, hold, and start over
        const loop = gsap.timeline({ paused: true, repeat: -1, repeatDelay: 1.6 })
          .add(ringTl(false), 0.15).add(lineTl(false), 0.3);
        return { play: () => loop.play(0), destroy() { ro.disconnect(); } };
      }

      // full: each block plays once when it scrolls into view (≥ 45 % visible above the picks bar)
      const blocks = [{ el: plate, tl: ringTl(true) }, { el: line, tl: lineTl(true) }];
      const bar = document.getElementById("bar");
      const io = new IntersectionObserver((entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const b = blocks.find((x) => x.el === e.target);
          if (!b || b.played) continue;
          b.played = true;
          io.unobserve(b.el);
          b.tl.play(0);
        }
      }, { threshold: 0.45, rootMargin: "0px 0px -" + ((bar && bar.offsetHeight) || 64) + "px 0px" });
      const arm = () => blocks.forEach((b) => { b.played = false; b.tl.pause(0); io.observe(b.el); });
      arm();

      return {
        replay() { io.disconnect(); setState(false); arm(); },
        destroy() { io.disconnect(); ro.disconnect(); },
      };
    },
  });
})();
