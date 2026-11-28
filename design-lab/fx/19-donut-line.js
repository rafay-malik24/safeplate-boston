/* 19 Donut + line · after Spectra by Emote Agency (REF-SF6). Boston-wide insights as a small,
   uneven dashboard: a hero inspection count, a lime results plate and a monthly line. Each block
   plays once as it scrolls into view, like the shot: the results ring sweeps clockwise from
   12 o'clock in one continuous head (0 → 356°, 1.6 s, cubic-bezier(0.41, 0.23, 0.30, 0.80)) and
   changes colour per segment (Pass → Conditional → Fail, the D1 status set on a lime plate, each
   segment named by an icon + label sticker in the legend) while the pass share counts up linearly
   (2.13 s, so it lands ~0.5 s after the ring); the monthly line draws left → right on an ease-out
   (1.5 s, cubic-bezier(0, 0, 0.58, 1)) past a peak marker that is already in place; the KPI counts
   up linearly. Every chart has its numbers as text (legend, sr-only table). Reduced motion: the
   finished dashboard. Mock numbers, as of Nov 2026. */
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
  const R = 80, SW = 11;   // ring radius / stroke in a 200 viewBox (shot: r 79, ~10 px stroke)
  const CIRC = 2 * Math.PI * R;
  const CAP = ((SW / 2) / R) * (180 / Math.PI); // round cap, in degrees

  const TOTAL = S.inspectionsLastYear; // 9,412
  const RESULTS = [
    { kind: "pass", label: "Pass", n: 6683 },
    { kind: "conditional", label: "Conditional", n: 1882 },
    { kind: "fail", label: "Fail", n: 847 },
  ];
  RESULTS.forEach((r) => { r.pct = Math.round((r.n / TOTAL) * 100); });
  const MONTHS = [ // Dec 2025 → Nov 2026, sums to 9,412
    ["Dec", 2025, 560], ["Jan", 2026, 470], ["Feb", 2026, 520], ["Mar", 2026, 690], ["Apr", 2026, 820], ["May", 2026, 960],
    ["Jun", 2026, 1104], ["Jul", 2026, 1010], ["Aug", 2026, 930], ["Sep", 2026, 880], ["Oct", 2026, 790], ["Nov", 2026, 678],
  ];
  const PEAK = MONTHS.reduce((b, m, i) => (m[2] > MONTHS[b][2] ? i : b), 0);
  const Y_MAX = 1200, Y_TICKS = [0, 400, 800, 1200];
  const fmt = (n) => Math.round(n).toLocaleString("en-US");

  const CSS = `
.fx19{position:relative;container-type:inline-size;color:var(--ink);min-height:var(--stage-h)}
.fx19-grid{height:max(var(--stage-h),640px);display:grid;grid-template-columns:repeat(12,minmax(0,1fr));grid-template-rows:auto minmax(0,1fr);gap:clamp(22px,2.4cqw,36px) clamp(16px,1.7cqw,28px);padding:clamp(26px,3cqw,46px) var(--gutter) clamp(22px,2.6cqw,40px)}
.fx19-head{grid-column:1/8;grid-row:1;display:grid;align-content:start;gap:14px}
.fx19-title{margin:0;font-size:clamp(40px,4.9cqw,80px)}
.fx19-title span{display:block}
.fx19-copy{margin:0;max-width:44ch;font-size:clamp(16px,1.35cqw,19px);line-height:1.4}
.fx19-kpi{grid-column:8/13;grid-row:1;align-self:end;justify-self:end;display:grid;justify-items:end;gap:8px;text-align:right}
.fx19-kpi__num{margin:0;font-size:clamp(76px,10.4cqw,168px);line-height:.82;color:var(--lime);font-variant-numeric:tabular-nums;white-space:nowrap}
.fx19-kpi__sub{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:6px 22px;margin:8px 0 0;padding:0;list-style:none}
.fx19-kpi__sub li{display:flex;align-items:baseline;gap:8px}
.fx19-kpi__sub strong{font-family:var(--font-mono);font-weight:400;font-size:15px;color:var(--ink)}
/* lime results plate */
.fx19-donut{grid-column:1/6;grid-row:2;margin:0;min-height:0;display:grid;grid-template-rows:auto minmax(0,1fr) auto;gap:14px;padding:clamp(20px,2.1cqw,30px);border-radius:var(--radius);background:var(--lime);color:var(--on-lime)}
.fx19-donut .lab-label,.fx19-line .lab-label{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap}
.fx19-donut .lab-label{color:var(--on-lime)}
.fx19-ring{position:relative;min-height:0;display:grid;place-items:center}
.fx19-ring svg{width:auto;height:100%;max-height:min(330px,32cqw);aspect-ratio:1;overflow:visible}
.fx19-track{fill:none;stroke:color-mix(in srgb,var(--on-lime) 9%,transparent);stroke-width:${SW}}
.fx19-seg{fill:none;stroke-width:${SW};stroke-linecap:round}
.fx19-segg{transition:opacity .25s}
.fx19-seg--pass{stroke:var(--pass)}
.fx19-seg--conditional{stroke:var(--cond)}
.fx19-seg--fail{stroke:var(--fail)}
.fx19-donut[data-hi] .fx19-segg{opacity:.22}
.fx19-donut[data-hi="pass"] .fx19-segg--pass,.fx19-donut[data-hi="conditional"] .fx19-segg--conditional,.fx19-donut[data-hi="fail"] .fx19-segg--fail{opacity:1}
.fx19-center{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:6px;pointer-events:none}
.fx19-pct{margin:0;font-size:clamp(54px,6cqw,96px);line-height:.85;font-variant-numeric:tabular-nums;white-space:nowrap}
.fx19-pct small{font-size:.46em;margin-left:.04em;vertical-align:.62em}
.fx19-legend{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:0;padding:0;list-style:none}
.fx19-legend li{display:grid;justify-items:start;gap:8px;padding-top:12px;border-top:1px solid color-mix(in srgb,var(--on-lime) 22%,transparent);cursor:default}
.fx19-key{display:flex;align-items:center;gap:10px}
.fx19-key i{width:16px;height:5px;border-radius:3px;flex:none}
.fx19-key--pass i{background:var(--pass)}
.fx19-key--conditional i{background:var(--cond)}
.fx19-key--fail i{background:var(--fail)}
.fx19-share{display:flex;align-items:baseline;gap:8px;margin:0}
.fx19-share b{font-family:var(--font-display);font-weight:var(--display-weight);letter-spacing:var(--display-tracking);font-size:clamp(26px,2.3cqw,36px);line-height:1}
.fx19-share span{font-family:var(--font-mono);font-size:13px}
/* monthly line */
.fx19-line{grid-column:6/13;grid-row:2;margin:0;min-height:0;display:grid;grid-template-rows:auto auto minmax(0,1fr);gap:6px;padding:clamp(18px,1.8cqw,26px) 0 0 clamp(8px,1.4cqw,24px);border-top:1px solid var(--line-strong)}
.fx19-peak{margin:0;display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}
.fx19-peak b{font-family:var(--font-display);font-weight:var(--display-weight);letter-spacing:var(--display-tracking);font-size:clamp(26px,2.3cqw,36px);line-height:1;color:var(--ink)}
.fx19-plot{position:relative;min-height:0;margin-top:6px}
.fx19-plot svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.fx19-grid-l{stroke:var(--line);stroke-width:1}
.fx19-axis{stroke:var(--line-strong);stroke-width:1}
.fx19-t{font-family:var(--font-mono);font-size:11px;letter-spacing:.06em;fill:var(--muted)}
.fx19-t--x{text-anchor:middle;text-transform:uppercase}
.fx19-t--y{text-anchor:end;dominant-baseline:middle}
.fx19-t--yr{text-anchor:start;fill:var(--ink)}
.fx19-path{fill:none;stroke:var(--lime);stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.fx19-area{fill:var(--lime);opacity:.1}
.fx19-dot{fill:var(--lime);stroke:var(--bg);stroke-width:2}
.fx19-hair{stroke:var(--line-strong);stroke-width:1}
.fx19-hover{opacity:0;transition:opacity .15s;pointer-events:none}
.fx19-plot.is-hover .fx19-hover{opacity:1}
.fx19-tip{position:absolute;top:0;left:0;padding:6px 10px;border-radius:8px;background:var(--bg);border:1px solid var(--line-strong);font-family:var(--font-mono);font-size:12px;white-space:nowrap;color:var(--ink);opacity:0;pointer-events:none;transition:opacity .15s}
.fx19-plot.is-hover .fx19-tip{opacity:1}
.fx19-credit{grid-column:1/13;margin:0;margin-top:-10px}
@container (max-width: 699px){
  .fx19-grid{height:auto;min-height:var(--stage-h);grid-template-columns:minmax(0,1fr);grid-template-rows:none;gap:18px;padding:28px var(--gutter) 30px}
  .fx19-head,.fx19-kpi,.fx19-donut,.fx19-line,.fx19-credit{grid-column:1;grid-row:auto}
  .fx19-title{font-size:12cqw}
  .fx19-copy{font-size:16px}
  .fx19-donut{order:2;gap:16px}
  .fx19-ring svg{height:auto;width:min(270px,72cqw);max-height:none}
  .fx19-pct{font-size:16cqw}
  .fx19-donut .lab-label span+span{display:none}
  .fx19-legend{grid-template-columns:minmax(0,1fr);gap:0}
  .fx19-legend li{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 0}
  .fx19-share b{font-size:28px}
  .fx19-kpi{order:3;justify-self:stretch;justify-items:start;text-align:left;padding:18px 0 4px;border-top:1px solid var(--line)}
  .fx19-kpi__num{font-size:23cqw}
  .fx19-kpi__sub{justify-content:flex-start}
  .fx19-line{order:4}
  .fx19-plot{height:230px}
  .fx19-credit{order:5;margin-top:0}
  .fx19.is-pv .fx19-copy{display:none}
  .fx19.is-pv .fx19-grid{gap:14px;padding-top:20px}
  .fx19.is-pv .fx19-title{font-size:10cqw}
}
`;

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

      /* ---- KPI ---- */
      const kpiNum = h("span", { "aria-hidden": "true" }, "0");
      const kpi = h("div", { class: "fx19-kpi" },
        h("p", { class: "lab-label" }, "Inspections · last 12 months"),
        h("p", { class: "fx19-kpi__num lab-display" }, kpiNum, h("span", { class: "sr-only" }, fmt(TOTAL))),
        h("ul", { class: "fx19-kpi__sub" },
          h("li", null, h("strong", null, fmt(S.establishments)), h("span", { class: "lab-label" }, "kitchens")),
          h("li", null, h("strong", null, String(S.neighborhoods)), h("span", { class: "lab-label" }, "neighborhoods"))));

      /* ---- results plate ---- */
      let a = 0;
      const span = SWEEP_END - GAP * (RESULTS.length - 1);
      const segs = RESULTS.map((r, i) => {
        const s = { kind: r.kind, a, b: i === RESULTS.length - 1 ? SWEEP_END : a + (span * r.n) / TOTAL };
        a = s.b + GAP;
        s.el = h("svg:circle", { class: "fx19-seg fx19-seg--" + r.kind, cx: "100", cy: "100", r: String(R), "stroke-dasharray": "0 " + CIRC });
        return s;
      });
      const ringSvg = h("svg:svg", { viewBox: "0 0 200 200", "aria-hidden": "true", focusable: "false" },
        h("svg:circle", { class: "fx19-track", cx: "100", cy: "100", r: String(R) }), segs.map((s) => h("svg:g", { class: "fx19-segg fx19-segg--" + s.kind }, s.el)));
      const pctNum = h("span", null, "0");
      const legend = h("ul", { class: "fx19-legend" }, RESULTS.map((r) => h("li", { "data-kind": r.kind },
        h("span", { class: "fx19-key fx19-key--" + r.kind }, h("i", { "aria-hidden": "true" }), LAB.status(r.kind, null, { size: "sm" })),
        h("p", { class: "fx19-share" }, h("b", null, r.pct + "%"), h("span", null, fmt(r.n))))));
      const donut = h("figure", { class: "fx19-donut" },
        h("p", { class: "lab-label" }, h("span", null, "Results · last 12 months"), h("span", null, "share of inspections")),
        h("div", { class: "fx19-ring" }, ringSvg,
          h("div", { class: "fx19-center" },
            h("p", { class: "fx19-pct lab-display", "aria-hidden": "true" }, pctNum, h("small", null, "%")),
            h("p", { class: "lab-label", "aria-hidden": "true" }, "passed"))),
        legend,
        h("figcaption", { class: "sr-only" }, "Inspection results in the last 12 months, as of " + LAB.copy.asOf + ": " +
          RESULTS.map((r) => r.label + " " + r.pct + " percent, " + fmt(r.n)).join("; ") + "."));
      legend.addEventListener("pointerover", (e) => { const li = e.target.closest("li"); if (li) donut.dataset.hi = li.dataset.kind; });
      legend.addEventListener("pointerleave", () => { delete donut.dataset.hi; });

      /* ---- monthly line ---- */
      const plotSvg = h("svg:svg", { "aria-hidden": "true", focusable: "false" });
      const tip = h("div", { class: "fx19-tip", "aria-hidden": "true" });
      const plot = h("div", { class: "fx19-plot" }, plotSvg, tip);
      const pk = MONTHS[PEAK];
      const line = h("figure", { class: "fx19-line" },
        h("p", { class: "lab-label" }, h("span", null, "Inspections per month"), h("span", null, "Dec 2025 – Nov 2026")),
        h("p", { class: "fx19-peak" }, h("b", null, fmt(pk[2])), h("span", { class: "lab-label" }, "busiest · " + pk[0] + " " + pk[1])),
        plot,
        h("table", { class: "sr-only" },
          h("caption", null, "Inspections per month, December 2025 to November 2026"),
          h("thead", null, h("tr", null, h("th", { scope: "col" }, "Month"), h("th", { scope: "col" }, "Inspections"))),
          h("tbody", null, MONTHS.map((m) => h("tr", null, h("th", { scope: "row" }, m[0] + " " + m[1]), h("td", null, fmt(m[2])))))));

      const head = h("header", { class: "fx19-head" },
        h("p", { class: "lab-label" }, "Boston-wide · as of " + LAB.copy.asOf),
        h("h3", { class: "fx19-title lab-display" }, IDEA.headline.split(/(?<=kitchens) /).map((t) => h("span", null, t + " "))),
        h("p", { class: "fx19-copy" }, "Pass rates and inspections, updated with every release."));
      const grid = h("div", { class: "fx19-grid" }, head, kpi, donut, line, h("p", { class: "fx19-credit lab-label" }, LAB.copy.credit + " Mock numbers until Phase 3."));
      root.append(h("div", { class: "fx19" + (ctx.mode === "preview" ? " is-pv" : "") }, h("style", null, CSS), grid));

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
          s.el.setAttribute("transform", "rotate(" + (-90 + s.a + CAP).toFixed(2) + " 100 100)");
        }
      }
      const renderPct = () => { pctNum.textContent = String(Math.round(st.pct)); };
      const renderKpi = () => { kpiNum.textContent = fmt(st.kpi); };

      let geo = null; // plot geometry, rebuilt on resize
      function buildPlot() {
        const W = plot.clientWidth, H = plot.clientHeight;
        if (W < 40 || H < 40) return;
        const narrow = W < 520;
        const L = narrow ? 34 : 44, Rt = 8, Tp = 28, B = 30;
        const x = (i) => L + ((W - L - Rt) * i) / (MONTHS.length - 1);
        const y = (v) => Tp + (H - Tp - B) * (1 - v / Y_MAX);
        const pts = MONTHS.map((m, i) => ({ x: x(i), y: y(m[2]) }));
        const d = monotone(pts);
        const base = y(0);
        const px = pts[PEAK].x, py = pts[PEAK].y;
        const kids = [
          h("svg:defs", null,
            h("svg:linearGradient", { id: ID + "-glow", x1: "0", y1: "0", x2: "0", y2: "1" },
              h("svg:stop", { offset: "0", style: { "stop-color": "var(--lime)", "stop-opacity": "0.34" } }),
              h("svg:stop", { offset: "1", style: { "stop-color": "var(--lime)", "stop-opacity": "0" } })),
            h("svg:clipPath", { id: ID + "-clip" }, h("svg:rect", { x: "0", y: "0", width: "0", height: String(H) }))),
          Y_TICKS.map((v) => [
            h("svg:line", { class: v === 0 ? "fx19-axis" : "fx19-grid-l", x1: String(L), x2: String(W - Rt), y1: y(v).toFixed(1), y2: y(v).toFixed(1) }),
            h("svg:text", { class: "fx19-t fx19-t--y", x: String(L - 10), y: y(v).toFixed(1) }, v >= 1000 ? (v / 1000).toFixed(1).replace(".0", "") + "K" : String(v)),
          ]),
          MONTHS.map((m, i) => h("svg:text", { class: "fx19-t fx19-t--x", x: x(i).toFixed(1), y: String(H - 8) }, narrow ? m[0][0] : m[0])),
          h("svg:rect", { class: "fx19-peakbar", fill: "url(#" + ID + "-glow)", x: (px - 6).toFixed(1), y: py.toFixed(1), width: "12", height: (base - py).toFixed(1), rx: "6" }),
          h("svg:path", { class: "fx19-area", d: d + "L" + pts[pts.length - 1].x.toFixed(2) + "," + base.toFixed(2) + "L" + pts[0].x.toFixed(2) + "," + base.toFixed(2) + "Z", "clip-path": "url(#" + ID + "-clip)" }),
          h("svg:path", { class: "fx19-path", d }),
          h("svg:circle", { class: "fx19-dot", cx: px.toFixed(1), cy: py.toFixed(1), r: "5" }),
          h("svg:g", { class: "fx19-hover" },
            h("svg:line", { class: "fx19-hair", x1: "0", x2: "0", y1: String(Tp - 8), y2: base.toFixed(1) }),
            h("svg:circle", { class: "fx19-dot", cx: "0", cy: "0", r: "4.5" })),
        ];
        plotSvg.setAttribute("viewBox", "0 0 " + W + " " + H);
        plotSvg.replaceChildren(...kids.flat(2));
        const path = plotSvg.querySelector(".fx19-path");
        geo = { W, H, pts, base, path, len: path.getTotalLength(), clip: plotSvg.querySelector("clipPath rect"), hover: plotSvg.querySelector(".fx19-hover"), x };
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
      }

      // hover layer (fine pointers): nearest month, crosshair + tooltip; values are also in the table
      plot.addEventListener("pointermove", (e) => {
        if (!geo || e.pointerType !== "mouse") return;
        const r = plot.getBoundingClientRect();
        const mx = ((e.clientX - r.left) / r.width) * geo.W;
        let i = 0;
        for (let k = 1; k < geo.pts.length; k++) if (Math.abs(geo.pts[k].x - mx) < Math.abs(geo.pts[i].x - mx)) i = k;
        const p = geo.pts[i];
        geo.hover.querySelector("line").setAttribute("x1", p.x.toFixed(1));
        geo.hover.querySelector("line").setAttribute("x2", p.x.toFixed(1));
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
      const kpiTl = (paused) => gsap.timeline({ paused })
        .fromTo(st, { kpi: 0 }, { kpi: TOTAL, duration: T.kpi, ease: "none", onUpdate: renderKpi, onStart: renderKpi });
      const ringTl = (paused) => gsap.timeline({ paused })
        .fromTo(st, { sweep: 0 }, { sweep: SWEEP_END, duration: T.sweep, ease: E_SWEEP, onUpdate: renderRing, onStart: renderRing }, 0)
        .fromTo(st, { pct: 0 }, { pct: RESULTS[0].pct, duration: T.pct, ease: "none", onUpdate: renderPct }, 0);
      const lineTl = (paused) => gsap.timeline({ paused })
        .fromTo(st, { draw: 0 }, { draw: 1, duration: T.draw, ease: E_DRAW, onUpdate: renderDraw, onStart: renderDraw });

      function setState(done) {
        st.sweep = done ? SWEEP_END : 0; st.pct = done ? RESULTS[0].pct : 0; st.draw = done ? 1 : 0; st.kpi = done ? TOTAL : 0;
        renderRing(); renderPct(); renderDraw(); renderKpi();
      }

      if (reduced) {
        setState(true);
        return { destroy() { ro.disconnect(); } };
      }
      setState(false);

      if (ctx.mode === "preview") {
        // index card: all three blocks play together, hold, and start over
        const loop = gsap.timeline({ paused: true, repeat: -1, repeatDelay: 1.6 })
          .add(kpiTl(false), 0.1).add(ringTl(false), 0.2).add(lineTl(false), 0.35);
        return { play: () => loop.play(0), destroy() { ro.disconnect(); } };
      }

      // full: each block plays once when it scrolls into view (≥ 45 % visible above the picks bar)
      const blocks = [{ el: kpi, tl: kpiTl(true) }, { el: donut, tl: ringTl(true) }, { el: line, tl: lineTl(true) }];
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
