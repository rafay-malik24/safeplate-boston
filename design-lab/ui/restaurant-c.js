/* Restaurant · C Record. Compact and document-like: a record header (name, address, Follow), a summary
   block of labelled cells (latest result, risk estimate, latest violations, visits on file, license,
   category, address, chain), then the inspection log as a real table: date (sortable), result, critical /
   major / minor counts, and a Details button per row that opens the visit's violations in plain language
   in the row below. Filters by year and severity (the count is announced). Desktop: two columns, the log
   beside the risk estimate, a histogram of how it compares (Boston / neighborhood, table view), and the
   key to results. Phone: stacked, the table narrows to date · result · violations · details.
   Content from UI.rd (ui/restaurant-parts.js). */
(function () {
  "use strict";
  const K = UI.kit, R = UI.rd;
  if (!K || !R) { console.error("[ui] restaurant-c.js needs ui/kit.js and ui/restaurant-parts.js"); return; }
  const h = K.h;
  const A = LAB.app;

  const CSS = `
.rc{--rc-mono:var(--ui-font-mono)}
.uk-app.is-desktop .rc{padding-top:var(--ui-s4)}
.rc-crumbs ol{list-style:none;margin:0 0 var(--ui-s2);padding:0;display:flex;flex-wrap:wrap;align-items:center;gap:2px 6px;font-size:var(--ui-fs-sm);line-height:20px;color:var(--ui-muted)}
.rc-crumbs li{display:inline-flex;align-items:center;gap:6px}
.rc-crumbs a{display:inline-flex;align-items:center;min-height:44px;color:var(--ui-text);font-weight:600;text-decoration:none}
.rc-crumbs a:hover{text-decoration:underline;text-underline-offset:3px}
.rc-crumbs .lab-icon{width:14px;height:14px}
.rc-head{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:var(--ui-s4) var(--ui-s8);padding-bottom:var(--ui-s5)}
.rc-id{display:grid;gap:4px;min-width:0}
.rc-eyebrow{display:inline-flex;align-items:center;gap:8px;color:var(--ui-muted);font-size:var(--ui-fs-sm);line-height:20px;font-weight:600}
.rc-eyebrow .lab-icon{width:16px;height:16px}
.rc-name{margin:0;font-size:var(--ui-fs-3xl);line-height:var(--ui-lh-3xl);overflow-wrap:anywhere}
.rc-addr{color:var(--ui-muted);font-size:var(--ui-fs-md);line-height:22px}
.rc-follow{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px}
.rc-sum{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));border:1px solid var(--ui-line-strong);border-radius:var(--ui-r-lg);background:var(--ui-surface);overflow:hidden}
.rc-cell{display:grid;align-content:start;gap:6px;min-width:0;padding:14px 18px 16px;border-right:1px solid var(--ui-line);border-bottom:1px solid var(--ui-line)}
.rc-cell:nth-child(4n){border-right:0}
.rc-cell:nth-last-child(-n+4){border-bottom:0}
.rc-cell dt{font-size:12px;line-height:16px;font-weight:600;color:var(--ui-muted)}
.rc-cell dd{margin:0;display:grid;gap:4px;justify-items:start;min-width:0;font-size:var(--ui-fs-md);line-height:22px;font-weight:700;overflow-wrap:anywhere}
.rc-cell dd small{font-size:13px;line-height:18px;font-weight:500;color:var(--ui-muted)}
.rc-cell .uk-status{font-size:13px}
.rc-mono{font-family:var(--rc-mono);font-weight:500;font-size:15px;letter-spacing:0}
.rc-cell .uk-link{min-height:44px;margin:-8px 0 -10px -4px;font-size:13px}
.rc-mini{display:flex;align-items:center;gap:8px}
.rc-mini .uk-risk__meter{width:48px}
.rc-line{margin-top:var(--ui-s3);font-size:var(--ui-fs-sm);line-height:20px;max-width:90ch}
.rc-cols{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:var(--ui-s8);align-items:start;margin-top:var(--ui-s8)}
.rc-main,.rc-side{min-width:0}
.rc-side{display:grid;gap:var(--ui-s4)}
.rc-h3{margin:0;font-size:var(--ui-fs-xl);line-height:var(--ui-lh-xl)}
.rc-loghead{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:8px 16px;margin-bottom:var(--ui-s2)}
.rc-filters{display:grid;gap:2px;margin-bottom:var(--ui-s2)}
.rc-filters .uk-hscroll{padding-block:4px 6px}
.rc-flabel{flex:none;align-self:center;min-width:64px;font-size:13px;font-weight:600;color:var(--ui-muted)}
.rc-count{min-height:36px;margin:2px 0 var(--ui-s2);font-size:var(--ui-fs-sm);line-height:20px;color:var(--ui-muted)}
.rc-count b{color:var(--ui-text);font-variant-numeric:tabular-nums}
.rc-count .uk-link{display:inline-flex;min-height:36px;vertical-align:middle}
.rc-tablewrap{border:1px solid var(--ui-line-strong);border-radius:var(--ui-r-lg);background:var(--ui-surface);overflow-x:auto}
.rc-table{width:100%;border-collapse:collapse;font-size:var(--ui-fs-sm);line-height:20px}
.rc-table caption{text-align:left}
.rc-table thead th{padding:10px 12px;background:var(--ui-surface-2);color:var(--ui-text);font-size:12px;line-height:16px;font-weight:700;text-align:left;white-space:nowrap;border-bottom:1px solid var(--ui-line-strong)}
.rc-table thead th.n{text-align:right}
.rc-table thead th .rd-sev{margin-right:6px;vertical-align:-1px}
.rc-th{display:inline-flex;align-items:center}
.rc-sort{display:inline-flex;align-items:center;gap:4px;min-height:44px;margin:-14px -6px;padding:0 6px;border:0;border-radius:var(--ui-r-sm);background:none;color:inherit;font:inherit;cursor:pointer}
.rc-sort:hover{background:var(--ui-tint)}
.rc-sort .lab-icon{width:14px;height:14px;transition:transform var(--ui-dur-ui)}
.rc-sort[data-dir="asc"] .lab-icon{transform:rotate(180deg)}
.rc-table tbody th,.rc-table tbody td{padding:12px;border-top:1px solid var(--ui-line);vertical-align:middle;text-align:left}
.rc-table tbody tr:first-child th,.rc-table tbody tr:first-child td{border-top:0}
.rc-table tbody th{font-weight:700;white-space:nowrap}
.rc-table tbody th small{display:block;font-size:12px;line-height:16px;font-weight:500;color:var(--ui-muted);white-space:normal}
.rc-table td.n{text-align:right;font-variant-numeric:tabular-nums;font-weight:700;font-size:var(--ui-fs-md)}
.rc-table td.n.is-zero{color:var(--ui-muted);font-weight:400}
.rc-table td.rc-btncell{width:1%;padding:6px 10px 6px 4px;text-align:right}
.rc-table tr.rc-row:hover>*{background:var(--ui-tint)}
.rc-table tr.rc-row.is-open>*{background:var(--ui-surface-2)}
.rc-table tr.rc-row.is-open>th,.rc-table tr.rc-row.is-open>td{border-bottom:0}
.rc-det{display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:0 12px 0 14px;border:1px solid var(--ui-line-strong);border-radius:999px;background:var(--ui-surface);color:var(--ui-text);font-size:13px;font-weight:700;white-space:nowrap;cursor:pointer}
.rc-det::after{content:"";position:absolute;inset:-2px 0}
.rc-det{position:relative}
.rc-det:hover{border-color:var(--ui-text)}
.rc-det .lab-icon{width:16px;height:16px;transition:transform var(--ui-dur-ui) var(--ui-ease)}
.rc-det[aria-expanded="true"] .lab-icon{transform:rotate(180deg)}
.rc-none{color:var(--ui-muted);font-size:13px;padding-right:8px}
.rc-detail[hidden]{display:none}
.rc-detail>td{padding:4px 16px 20px!important;border-top:0!important;background:var(--ui-surface-2)}
.rc-detail__in{padding:16px 18px;border-radius:var(--ui-r-md);background:var(--ui-surface);border:1px solid var(--ui-line)}
.rc-only{margin:0 0 10px;font-size:13px;color:var(--ui-muted)}
.rc-viol b{display:block;font-size:var(--ui-fs-md);font-variant-numeric:tabular-nums}
.rc-viol small{display:block;font-size:12px;line-height:16px;color:var(--ui-muted)}
.rc-empty td{padding:0!important}
.rc-empty .uk-empty{border:0;border-radius:0}
.rc-side .rd-card{padding:var(--ui-s5)}
.rc-hist{display:grid;gap:10px;min-width:0}
.rc-hist__plot{position:relative}
.rc-hist svg{display:block;width:100%;overflow:visible}
.rc-hist .hb{fill:color-mix(in srgb,var(--ui-text) 24%,transparent)}
.rc-hist .hb.is-this{fill:var(--ui-text)}
.rc-hist .hb.is-hot{fill:color-mix(in srgb,var(--ui-text) 55%,transparent)}
.rc-hist .hb.is-this.is-hot{fill:var(--ui-text)}
.rc-hist .axis{stroke:var(--ui-line-strong);stroke-width:1}
.rc-hist .grid{stroke:var(--ui-line);stroke-width:1}
.rc-hist .med{stroke:var(--ui-text);stroke-width:1.5}
.rc-hist .stem{stroke:var(--ui-text);stroke-width:1}
.rc-hist .tick{stroke:var(--ui-primary);stroke-width:3;stroke-linecap:round}
.rc-hist text{fill:var(--ui-muted);font-family:var(--ui-font);font-size:12px}
.rc-hist text.ink{fill:var(--ui-text);font-weight:700;font-size:13px}
.rc-hist .hit{fill:transparent;cursor:default}
.rc-hist .uk-hscroll{margin-inline:0;padding:2px 2px 4px;scroll-padding-inline:0}
.rc-say{font-size:var(--ui-fs-md);line-height:22px;font-weight:500}
.rc-say b{font-weight:700}
.rc-src p{font-size:var(--ui-fs-sm);line-height:20px;color:var(--ui-muted)}
.rc-src h3{margin:0 0 6px;font-family:var(--ui-font);font-size:var(--ui-fs-sm);line-height:20px;letter-spacing:0}
/* phone */
.uk-app.is-mobile .rc{padding-top:0}
.uk-app.is-mobile .rc-head{padding:var(--ui-s2) 0 var(--ui-s4);align-items:stretch}
.uk-app.is-mobile .rc-name{font-size:var(--ui-fs-2xl);line-height:var(--ui-lh-2xl)}
.uk-app.is-mobile .rc-addr{font-size:var(--ui-fs-sm);line-height:20px}
.uk-app.is-mobile .rc-follow{width:100%;display:grid;grid-template-columns:auto minmax(0,1fr);gap:8px 12px}
.uk-app.is-mobile .rc-sum{grid-template-columns:minmax(0,1fr)}
.rc-more{margin-top:8px;border:1px solid var(--ui-line-strong);border-radius:var(--ui-r-lg);background:var(--ui-surface);overflow:hidden}
.rc-more summary{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:48px;padding:0 14px;cursor:pointer;font-size:var(--ui-fs-sm);font-weight:700;list-style:none}
.rc-more summary::-webkit-details-marker{display:none}
.rc-more summary .lab-icon{width:18px;height:18px;transition:transform var(--ui-dur-ui)}
.rc-more[open] summary .lab-icon{transform:rotate(180deg)}
.rc-more .rc-sum{border:0;border-top:1px solid var(--ui-line);border-radius:0}
.uk-app.is-mobile .rc-cell{grid-template-columns:minmax(84px,28%) minmax(0,1fr);gap:2px 12px;padding:12px 14px;border-right:0!important;border-bottom:1px solid var(--ui-line)!important}
.uk-app.is-mobile .rc-cell:last-child{border-bottom:0!important}
.uk-app.is-mobile .rc-cell dt{padding-top:3px}
.uk-app.is-mobile .rc-cell dd{font-size:var(--ui-fs-sm);line-height:20px}
.rc-cell .uk-status{overflow-wrap:normal}
@container (max-width: 380px){.uk-app.is-mobile .rc-cell.is-stack{grid-template-columns:minmax(0,1fr)}}
.uk-app.is-mobile .rc-cols{grid-template-columns:minmax(0,1fr);gap:var(--ui-s6);margin-top:var(--ui-s6)}
.uk-app.is-mobile .rc-table tbody th,.uk-app.is-mobile .rc-table tbody td{padding:10px 8px}
.uk-app.is-mobile .rc-table thead th{padding:10px 8px}
.uk-app.is-mobile .rc-table tbody th{white-space:normal}
.rc-mst{display:flex!important;width:fit-content;margin-top:6px}
.uk-app.is-mobile .rc-table .uk-status{white-space:normal}
.uk-app.is-mobile .rc-table td.rc-btncell{padding:4px 6px 4px 0}
.uk-app.is-mobile .rc-detail>td{padding:4px 8px 14px!important}
.uk-app.is-mobile .rc-detail__in{padding:14px}
.rc-ib{display:inline-grid;place-items:center;width:44px;height:44px;padding:0;border:1px solid var(--ui-line-strong);border-radius:50%;background:var(--ui-surface);color:var(--ui-text);cursor:pointer}
.rc-ib .lab-icon{width:18px;height:18px;transition:transform var(--ui-dur-ui) var(--ui-ease)}
.rc-ib[aria-expanded="true"] .lab-icon{transform:rotate(180deg)}
`;

  /**
   * hist(ctx, F) — how it compares: kitchens per 5-point risk bin (one hue; this kitchen's bin in ink with an accent tick),
   * the scope's median as a line, Boston ↔ neighborhood chips, hover/focus a bar for its count, "Show as a table".
   */
  function hist(ctx, F) {
    const p = F.p;
    let scope = 0, W = 0;
    const say = h("p", { class: "rc-say" });
    const chips = K.chips(ctx, { label: "Compare with", items: F.scopes.map((s, i) => ({ id: String(i), label: i ? s.label : "All of Boston" })), value: "0", onChange: (v) => { scope = +v; draw(); } });
    const svg = h("svg:svg", { role: "img" });
    const tip = h("div", { class: "rd-tip", "aria-hidden": "true" });
    const plot = h("div", { class: "rc-hist__plot" }, svg, tip);
    const caption = h("caption"), tbody = h("tbody");
    const el = h("div", { class: "rc-hist" }, say, chips, plot,
      h("details", { class: "rd-table" }, h("summary", null, h("span", null, "Show as a table"), K.icon("chevron-down")),
        h("div", { class: "rd-table__wrap" }, h("table", null, caption, h("thead", null, h("tr", null, h("th", { scope: "col" }, "Risk band"), h("th", { scope: "col", class: "n" }, "Kitchens"))), tbody))));
    let bars = [];
    function draw() {
      W = plot.clientWidth;
      if (!W) return;
      const s = F.scopes[scope];
      const bins = Array.from({ length: 20 }, (_, i) => ({ from: i * 5, to: i === 19 ? 100 : i * 5 + 4, n: 0 }));
      s.list.forEach((q) => { bins[Math.min(19, Math.floor(q.risk / 5))].n++; });
      const mine = Math.min(19, Math.floor(p.risk / 5));
      const max = Math.max(...bins.map((b) => b.n));
      const top = 44, ph = 112, axisY = top + ph, H = axisY + 24, PAD = 2;
      const bw = (W - PAD * 2) / 20;
      const x = (v) => PAD + (v / 100) * (W - PAD * 2);
      const nodes = [];
      nodes.push(h("svg:line", { class: "grid", x1: String(PAD), x2: String(W - PAD), y1: String(top), y2: String(top) }));
      nodes.push(h("svg:text", { x: String(W - PAD), y: String(top + 14), "text-anchor": "end" }, "Tallest bar: " + max));
      bars = bins.map((b, i) => {
        const bh = b.n ? Math.max(3, (b.n / max) * ph) : 0;
        const x0 = PAD + i * bw + 1, w = Math.min(24, bw - 2), y0 = axisY - bh, r = Math.min(3, w / 2, bh);
        const d = bh ? "M" + x0 + " " + axisY + "V" + (y0 + r) + "q0 -" + r + " " + r + " -" + r + "H" + (x0 + w - r) + "q" + r + " 0 " + r + " " + r + "V" + axisY + "Z" : "";
        const bar = h("svg:path", { class: "hb" + (i === mine ? " is-this" : ""), d });
        bar.__b = b; bar.__x = x0 + w / 2; bar.__y = y0;
        return bar;
      });
      nodes.push(h("svg:g", null, bars));
      // this kitchen: accent tick on the axis + its name above
      const fx = x(p.risk);
      const anchor = fx > W - 110 ? "end" : fx < 110 ? "start" : "middle";
      nodes.push(h("svg:line", { class: "tick", x1: String(fx), x2: String(fx), y1: String(axisY + 1), y2: String(axisY + 1) }));
      nodes.push(h("svg:text", { class: "ink", x: String(fx), y: "14", "text-anchor": anchor }, p.name + " · " + p.risk));
      const stem = h("svg:line", { class: "stem", x1: String(fx), x2: String(fx), y1: "20", y2: String(bars[mine].__y - 4) });
      nodes.push(stem);
      const mx = x(s.median);
      // short label beside the median line, on the side away from this kitchen (placed once rendered)
      const mt = h("svg:text", { y: "34" }, "Median " + s.median);
      nodes.push(h("svg:g", { transform: "translate(" + mx.toFixed(1) + " 0)" }, h("svg:line", { class: "med", x1: "0", x2: "0", y1: "38", y2: String(axisY) }), mt));
      nodes.push(h("svg:line", { class: "axis", x1: String(PAD), x2: String(W - PAD), y1: String(axisY), y2: String(axisY) }));
      [0, 20, 40, 60, 80, 100].forEach((t) => nodes.push(h("svg:text", { x: String(x(t)), y: String(axisY + 18), "text-anchor": t === 0 ? "start" : t === 100 ? "end" : "middle" }, String(t))));
      svg.setAttribute("viewBox", "0 0 " + W + " " + H);
      svg.setAttribute("width", String(W));
      svg.setAttribute("height", String(H));
      svg.replaceChildren(...nodes);
      R.placeLabel(mt, mx, fx, W, stem);
      const where = (s.id === "city" ? "Boston" : s.label) + " kitchens";
      say.replaceChildren(...R.compareLine(F, s));
      svg.setAttribute("aria-label", "Histogram of risk estimates for " + s.list.length + " " + where + " in 5-point bins. " + p.name + " is at " + p.risk + "; the median is " + s.median + ".");
      caption.textContent = s.list.length + " " + where + " by risk band. " + p.name + ": " + p.risk + " (" + F.band.word.toLowerCase() + ").";
      tbody.replaceChildren(...R.bandRows(F, s.list));
    }
    let hot = null;
    plot.addEventListener("pointermove", (e) => {
      const rb = svg.getBoundingClientRect();
      if (!rb.width) return;
      const k = W / rb.width, mx = (e.clientX - rb.left) * k;
      const i = Math.max(0, Math.min(19, Math.floor(((mx - 2) / (W - 4)) * 20)));
      const bar = bars[i];
      if (hot && hot !== bar) hot.classList.remove("is-hot");
      hot = bar;
      if (!bar) return;
      bar.classList.add("is-hot");
      tip.replaceChildren(h("b", null, "Risk " + bar.__b.from + "–" + bar.__b.to), R.plural(bar.__b.n, "kitchen"));
      const tw = tip.offsetWidth;
      tip.style.left = Math.max(tw / 2, Math.min(W - tw / 2, bar.__x)) + "px";
      tip.style.top = Math.min(bar.__y, 150) + "px";
      tip.classList.remove("is-below");
      tip.style.opacity = "1";
    }, { signal: ctx.signal });
    plot.addEventListener("pointerleave", () => { tip.style.opacity = "0"; if (hot) hot.classList.remove("is-hot"); hot = null; }, { signal: ctx.signal });
    const ro = new ResizeObserver(() => { if (Math.abs(plot.clientWidth - W) > 1) draw(); });
    ro.observe(plot);
    ctx.signal.addEventListener("abort", () => ro.disconnect());
    return el;
  }

  UI.register({
    id: "restaurant-c",
    screen: "restaurant",
    option: "c",
    name: "Record",
    note: "Compact and document-like: a summary block of labelled cells, then the inspection log as a real table (date, result, critical / major / minor) with a Details row per visit and filters by year and severity. Desktop puts the risk estimate, a histogram of how it compares and the key beside the log; the phone stacks them and narrows the table.",
    mount(root, ctx) {
      K.css("restaurant-c", CSS);
      R.css();
      const mobile = ctx.isMobile;
      // a pushed page keeps the tab of the stack it was opened from (the shell owns that); never hard-code one here
      const app = K.app(root, ctx, { active: R.tab(ctx) || undefined });
      const main = app.main;
      main.classList.add("rc", "rd-root");
      let ab = null;

      function render(p) {
        if (ab) ab.abort();
        ab = new AbortController();
        const signal = AbortSignal.any ? AbortSignal.any([ctx.signal, ab.signal]) : ab.signal;
        const rc = Object.assign({}, ctx, { signal });
        const F = R.facts(p);
        const d = F.d;
        const L = F.latest;
        ctx.setUrl(R.path(F));
        const announce = app.announce;

        /* ---------- header + summary ---------- */
        const head = h("header", { class: "rc-head" },
          h("div", { class: "rc-id" },
            h("p", { class: "rc-eyebrow" }, K.icon("database"), "Food establishment record"),
            h("h2", { class: "rc-name" }, p.name),
            h("p", { class: "rc-addr" }, d.address + ", Boston, MA " + d.zip + " · " + d.neighborhood)),
          h("div", { class: "rc-follow" }, R.follow(rc, p, { announce }), R.followers(rc, F)));

        const cell = (k, v, wide, stack) => h("div", { class: "rc-cell" + (wide ? " is-wide" : "") + (stack ? " is-stack" : "") }, h("dt", null, k), h("dd", null, v));
        const b = F.band;
        // two short lines per cell; the phone shows the four that matter and folds the license details away
        const main4 = [
          cell("Latest result", [K.status(L.result, L.date, { size: "sm" }), h("small", null, R.ago(L.date))], false, true),
          cell("Risk estimate", [h("span", { class: "rc-mini" }, h("span", { class: "uk-risk__meter", "aria-hidden": "true" }, h("i", { style: { "--v": Math.max(4, p.risk) + "%" } })), p.risk + " · " + b.word), h("small", null, "0–100, lower is better")]),
          cell("Latest visit", [R.visitSummary(L), h("small", null, L.total ? [2, 1].map((s) => L.counts[s] + " " + A.SEVERITY[s].toLowerCase()).join(" · ") : "Nothing to correct")]),
          cell("On file", [R.plural(F.visits.length, "visit"), h("small", null, "since " + K.formatDate(F.since))])];
        const more4 = [
          cell("License", [d.licenseNo, h("small", null, d.licenseStatus)]),
          cell("Category", [d.licenseCategory, h("small", null, d.cuisine + " (SafePlate tag)")]),
          cell("Address", [d.address, h("small", null, "Boston, MA " + d.zip)], true),
          cell("Chain", d.chain ? [d.chain.locationCount + " Boston locations", K.textLink({ label: "See all", href: ctx.href("search"), sr: d.chain.locationCount + " locations of " + p.name })] : ["Not part of a chain"], true)];
        const sum = mobile
          ? h("div", { class: "rc-sumwrap" }, h("dl", { class: "rc-sum" }, main4),
            h("details", { class: "rc-more" }, h("summary", null, h("span", null, "License, address and chain"), K.icon("chevron-down")), h("dl", { class: "rc-sum" }, more4)))
          : h("dl", { class: "rc-sum" }, main4, more4);
        const fails = F.visits.filter((v) => v.result === "fail");
        const lastFail = fails[0];
        const recovered = lastFail ? F.visits.find((v) => v.reinspection && v.prev === lastFail.v) : null;
        const line = h("p", { class: "rc-line" },
          R.plural(F.visits.length, "City inspection") + " since " + K.formatDate(F.since) + ". ",
          lastFail ? "Last failed on " + K.formatDate(lastFail.date) + (recovered ? ", and passed a follow-up visit " + recovered.gap + " days later. " : ". ") : "No failed inspections on file. ",
          "Latest result: " + R.RESULT_WORD[L.result] + " on " + K.formatDate(L.date) + ".");

        /* ---------- inspection log ---------- */
        const years = Array.from(new Set(F.visits.map((v) => v.year)));
        const f = { year: "all", sev: "any", dir: "desc" };
        const yearChips = K.chips(rc, { label: "Year", items: [{ id: "all", label: "All years" }].concat(years.map((y) => ({ id: String(y), label: String(y) }))), value: "all",
          lead: [h("span", { class: "rc-flabel", "aria-hidden": "true" }, "Year")], onChange: (v) => { f.year = v; paint(true); } });
        const sevChips = K.chips(rc, { label: "Severity", items: [{ id: "any", label: "Any" }].concat(R.SEV.map((s) => ({ id: String(s), label: A.SEVERITY[s] }))), value: "any",
          lead: [h("span", { class: "rc-flabel", "aria-hidden": "true" }, "Severity")], onChange: (v) => { f.sev = v; paint(true); } });
        const count = h("p", { class: "rc-count" });
        const sortBtn = h("button", { type: "button", class: "rc-sort", "data-dir": "desc" }, h("span", null, "Date"), K.icon("chevron-down"));
        const dateTh = h("th", { scope: "col", "aria-sort": "descending" }, sortBtn);
        sortBtn.addEventListener("click", () => { f.dir = f.dir === "desc" ? "asc" : "desc"; sortBtn.dataset.dir = f.dir; dateTh.setAttribute("aria-sort", f.dir === "desc" ? "descending" : "ascending"); paint(false); announce("Sorted by date, " + (f.dir === "desc" ? "newest" : "oldest") + " first"); });
        const sevTh = (s) => h("th", { scope: "col", class: "n" }, h("span", { class: "rc-th" }, R.sevGlyph(s), A.SEVERITY[s]));
        const cols = mobile ? 3 : 6;
        if (mobile) sortBtn.firstChild.textContent = "Visit";
        const thead = h("thead", null, h("tr", null,
          dateTh,
          mobile ? null : h("th", { scope: "col" }, "Result"),
          mobile ? h("th", { scope: "col" }, "Violations") : [sevTh(3), sevTh(2), sevTh(1)],
          h("th", { scope: "col" }, h("span", { class: "sr-only" }, "Details"))));
        const tbody = h("tbody");
        const capId = ctx.uid("cap");
        const table = h("table", { class: "rc-table" },
          h("caption", { class: "sr-only", id: capId }, "Inspection log for " + p.name + ". Each row is one City inspection; Details shows its violations."),
          thead, tbody);
        const open = new Set([0]);
        const rowsFor = (vs) => {
          const did = ctx.uid("det");
          const isOpen = open.has(vs.i);
          const when = vs.i === 0 ? "Latest" : vs.reinspection ? "Follow-up, " + vs.gap + " days after a fail" : null;
          const sevOnly = f.sev === "any" ? null : +f.sev;
          let btn = null;
          if (vs.total) {
            btn = mobile
              ? h("button", { type: "button", class: "rc-ib", "aria-expanded": String(isOpen), "aria-controls": did, "aria-label": "Details, " + K.formatDate(vs.date) }, K.icon("chevron-down"))
              : h("button", { type: "button", class: "rc-det", "aria-expanded": String(isOpen), "aria-controls": did }, h("span", null, "Details"), h("span", { class: "sr-only" }, ", " + K.formatDate(vs.date)), K.icon("chevron-down"));
          }
          const n = (s) => h("td", { class: "n" + (vs.counts[s] ? "" : " is-zero") }, String(vs.counts[s]));
          const row = h("tr", { class: "rc-row" + (isOpen && vs.total ? " is-open" : "") },
            h("th", { scope: "row" }, h("time", { datetime: vs.date }, K.formatDate(vs.date)), when ? h("small", null, when) : null, mobile ? K.status(vs.result, null, { size: "sm", class: "rc-mst" }) : null),
            mobile ? null : h("td", null, K.status(vs.result, null, { size: "sm" })),
            mobile ? h("td", { class: "rc-viol" }, h("b", null, String(vs.total)), h("small", null, vs.total ? (vs.counts[3] ? vs.counts[3] + " critical" : "none critical") : "none")) : [n(3), n(2), n(1)],
            h("td", { class: "rc-btncell" }, btn || h("span", { class: "rc-none" }, "None")));
          if (!btn) return [row];
          const detail = h("tr", { class: "rc-detail", id: did, hidden: !isOpen }, h("td", { colspan: String(cols) },
            h("div", { class: "rc-detail__in" },
              sevOnly ? h("p", { class: "rc-only" }, "Showing " + A.SEVERITY[sevOnly].toLowerCase() + " violations only. ", K.textLink({ label: "Show all", icon: false, onClick: () => { sevChips.set("any"); f.sev = "any"; paint(true); } })) : null,
              R.groups(vs, { level: 4, only: sevOnly }))));
          btn.addEventListener("click", () => {
            const on = detail.hidden;
            detail.hidden = !on;
            btn.setAttribute("aria-expanded", String(on));
            row.classList.toggle("is-open", on);
            if (on) open.add(vs.i); else open.delete(vs.i);
          });
          row.addEventListener("click", (e) => { if (!e.target.closest("button,a")) btn.click(); });
          return [row, detail];
        };
        function paint(announceIt) {
          const list = F.visits.filter((v) => (f.year === "all" || String(v.year) === f.year) && (f.sev === "any" || v.counts[+f.sev] > 0));
          if (f.dir === "asc") list.reverse();
          tbody.replaceChildren(...(list.length ? list.flatMap(rowsFor) : [h("tr", { class: "rc-empty" }, h("td", { colspan: String(cols) },
            K.empty({ icon: "filter", title: "No visits match these filters", body: "Try another year, or any severity.", compact: true, action: { label: "Clear filters", onClick: clear } })))]));
          const any = f.year !== "all" || f.sev !== "any";
          count.replaceChildren(...["Showing ", h("b", null, String(list.length)), " of " + R.plural(F.visits.length, "visit") + (f.dir === "asc" ? ", oldest first" : ", newest first"), any ? " · " : null, any ? K.textLink({ label: "Clear filters", icon: false, onClick: clear }) : null].filter((x) => x != null));
          if (announceIt) announce("Showing " + list.length + " of " + F.visits.length + " visits");
        }
        function clear() { f.year = "all"; f.sev = "any"; yearChips.set("all"); sevChips.set("any"); paint(true); }
        const expandAll = K.textLink({ label: "Open all", icon: false, onClick: () => {
          const btns = Array.from(tbody.querySelectorAll("button[aria-expanded]"));
          const allOpen = btns.every((x) => x.getAttribute("aria-expanded") === "true");
          btns.forEach((x) => { if ((x.getAttribute("aria-expanded") === "true") === allOpen) x.click(); });
          expandAll.firstChild.textContent = allOpen ? "Open all" : "Close all";
        } });
        paint(false);
        const log = h("div", { class: "rc-main" },
          h("div", { class: "rc-loghead" }, h("h3", { class: "rc-h3" }, "Inspection log"), expandAll),
          h("div", { class: "rc-filters" }, yearChips, sevChips),
          count,
          h("div", { class: "rc-tablewrap" }, table));

        /* ---------- side ---------- */
        const side = h("div", { class: "rc-side" },
          h("div", { class: "rd-card" }, R.risk(rc, F, { level: 3, size: "sm" })),
          h("div", { class: "rd-card" }, h("h3", { class: "rd-card__t", style: { marginBottom: "8px" } }, "How it compares"), hist(rc, F)),
          h("div", { class: "rd-card" }, R.key({ level: 3 })),
          h("div", { class: "rd-card rc-src" }, h("h3", null, "Where this comes from"),
            h("p", null, "Food Establishment Inspections and Active Food Establishment Licenses, City of Boston. We show the City's records as published and never edit them.")));

        const crumbs = mobile
          ? h("div", { style: { marginLeft: "-10px" } }, K.mobileHeader(ctx, { back: { href: ctx.href(R.tab(ctx) || "search"), label: "Back" }, title: null }))
          : h("nav", { class: "rc-crumbs", "aria-label": K.label(ctx, "Breadcrumb") }, h("ol", null,
            R.tabLabel(ctx) ? h("li", null, h("a", { href: ctx.href(R.tab(ctx)) }, R.tabLabel(ctx)), K.icon("chevron-right")) : null,
            h("li", null, h("a", { href: ctx.href("search") }, d.neighborhood), K.icon("chevron-right")),
            h("li", { "aria-current": "page" }, p.name)));
        main.replaceChildren(crumbs, head, sum, line, h("div", { class: "rc-cols" }, log, side), K.credit());
      }

      render(A.current);
      A.on("open", () => { ctx.scroller.scrollTop = 0; render(A.current); }, ctx.signal);
      return { destroy() { if (ab) ab.abort(); } };
    },
  });
})();
