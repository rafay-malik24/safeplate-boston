/* Restaurant · B Map + sheet. The detail as a sheet over a map of the place and its neighbours.
   Desktop: a sticky map on the left (this place as the accent pin with its name, the nearest kitchens as
   small result pins; pick one for a card with its dated result, risk estimate, distance and a View
   button), the detail panel on the right: name and facts, Follow, the latest City result with what the
   inspector found, the risk estimate, inspection history, how it compares, nearby alternatives (filter:
   all / passed / lower risk; the list is the map's text equivalent), chain, data credit.
   Phone: the map fills the screen; a bottom sheet peeks with the name, sticker and risk, and Details /
   Show map buttons (and the grab handle) move it between peek, half and full. The sheet scrolls with the
   frame, so the map stays put behind it. Content from UI.rd (ui/restaurant-parts.js).
   Map: the shared drawn map of Boston (UI.map, ui/map.js: water, parks, streets, status-shape pins with
   clusters, zoom, keyboard, legend, attribution) with this kitchen as the selected pin and a docked
   preview card for a picked neighbour. If ui/map.js isn't loaded, makeMap() below draws a local
   illustration with the same pins, card and list, so the option still works on its own. */
(function () {
  "use strict";
  const K = UI.kit, R = UI.rd;
  if (!K || !R) { console.error("[ui] restaurant-b.js needs ui/kit.js and ui/restaurant-parts.js"); return; }
  const h = K.h;
  const A = LAB.app;
  const ZOOMS = [0.55, 0.8, 1, 1.45, 2.1];
  // waterfront neighbourhoods: the side the water lies on (bearing, degrees) and its name; illustrative only
  const WATER = {
    Charlestown: [150, "Boston Harbor"], "East Boston": [235, "Boston Harbor"], "North End": [70, "Boston Harbor"],
    Seaport: [300, "Fort Point Channel"], "South Boston": [110, "Boston Harbor"], Downtown: [95, "Boston Harbor"],
    "Back Bay": [340, "Charles River"], "Beacon Hill": [300, "Charles River"], Allston: [0, "Charles River"], Brighton: [20, "Charles River"],
  };
  const NEAR_N = 8;

  const CSS = `
.rb{padding:0!important;max-width:none!important}
.rb-split{display:grid;grid-template-columns:minmax(0,1fr) 448px;align-items:start}
.rb-mapcol{position:sticky;top:var(--ui-top-h);height:calc(100cqh - var(--ui-top-h))}
.rb-map{position:relative;width:100%;height:100%;overflow:hidden;background:var(--rb-land);--rb-land:color-mix(in srgb,var(--ui-surface-2) 55%,var(--ui-bg));--rb-road:var(--ui-surface);--rb-water:color-mix(in srgb,var(--ui-text) 15%,var(--ui-bg));--rb-park:color-mix(in srgb,var(--ui-text) 6%,var(--rb-land))}
html[data-theme="dark"] .rb-map{--rb-land:var(--ui-bg);--rb-road:color-mix(in srgb,var(--ui-text) 10%,var(--ui-bg));--rb-water:color-mix(in srgb,var(--ui-surface-2) 40%,#000);--rb-park:color-mix(in srgb,var(--ui-text) 5%,var(--ui-bg))}
.rb-map__svg{position:absolute;inset:0;width:100%;height:100%}
.rb-map__svg .road{fill:none;stroke:var(--rb-road);stroke-linecap:round}
.rb-map__svg .edge{fill:none;stroke:color-mix(in srgb,var(--ui-text) 10%,transparent);stroke-linecap:round}
.rb-map__svg .water{fill:var(--rb-water)}
.rb-map__svg .wave{fill:none;stroke:color-mix(in srgb,var(--ui-text) 9%,transparent);stroke-width:1.2}
.rb-map__svg .park{fill:var(--rb-park)}
.rb-map__svg text{font-family:var(--ui-font);paint-order:stroke;stroke:var(--rb-land);stroke-width:3px;stroke-linejoin:round}
.rb-map__svg .hood{fill:var(--ui-muted);font-size:12px;font-weight:700;letter-spacing:.14em}
.rb-map__svg .wname{fill:var(--ui-muted);font-size:13px;font-style:italic;stroke:var(--rb-water)}
.rb-pins{position:absolute;inset:0}
.rb-pin{position:absolute;z-index:2;display:grid;place-items:center;width:44px;height:44px;margin:-22px 0 0 -22px;padding:0;border:0;border-radius:50%;background:none;color:inherit;cursor:pointer}
.rb-pin[hidden]{display:none}
.rb-pin .lab-status{width:30px;height:30px;padding:0;justify-content:center;gap:0;border-radius:50%;box-shadow:0 0 0 2px var(--ui-surface),0 0 0 3px var(--ui-line-strong),0 2px 6px rgb(0 0 0/.22);transition:box-shadow var(--ui-dur-press),transform var(--ui-dur-press)}
.rb-pin .lab-status .lab-icon{width:18px;height:18px}
.rb-pin .lab-status__label{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.rb-pin:hover .lab-status,.rb-pin.is-hot .lab-status{transform:scale(1.12)}
.rb-pin[aria-expanded="true"] .lab-status{box-shadow:0 0 0 2px var(--ui-surface),0 0 0 5px var(--ui-text),0 2px 6px rgb(0 0 0/.22)}
.rb-pin__tip{position:absolute;bottom:calc(100% - 4px);left:50%;transform:translateX(-50%);padding:3px 8px;border-radius:6px;background:var(--ui-surface);box-shadow:var(--ui-shadow-1);font-size:12px;line-height:16px;font-weight:700;white-space:nowrap;opacity:0;pointer-events:none;transition:opacity 120ms}
.rb-pin:hover .rb-pin__tip,.rb-pin:focus-visible .rb-pin__tip,.rb-pin.is-hot .rb-pin__tip{opacity:1}
.rb-pin[aria-expanded="true"] .rb-pin__tip{opacity:0!important}
.rb-pin:focus-visible{outline-offset:0}
.rb-self{position:absolute;z-index:3;width:0;height:0;pointer-events:none}
.rb-self__pin{position:absolute;left:-21px;bottom:9px;display:grid;place-items:center;width:42px;height:42px;border-radius:50% 50% 50% 6px;transform:rotate(-45deg);background:var(--ui-primary);border:2px solid var(--ui-text);box-shadow:0 4px 12px rgb(0 0 0/.25)}
.rb-self__pin .lab-icon{width:20px;height:20px;transform:rotate(45deg);color:var(--ui-on-primary)}
.rb-self__name{position:absolute;top:6px;left:0;transform:translateX(-50%);padding:3px 10px;border-radius:999px;background:var(--ui-surface);box-shadow:var(--ui-shadow-1);font-size:13px;line-height:18px;font-weight:700;white-space:nowrap}
.rb-ctrl{position:absolute;z-index:4;right:16px;bottom:16px;display:grid;gap:8px}
.rb-attr{position:absolute;z-index:4;left:12px;bottom:10px;padding:2px 8px;border-radius:6px;background:color-mix(in srgb,var(--ui-surface) 86%,transparent);color:var(--ui-muted);font-size:12px;line-height:16px}
.rb-legend{position:absolute;z-index:4;left:12px;top:12px;display:grid;gap:6px;padding:10px 12px;border-radius:var(--ui-r-md);background:var(--ui-surface);box-shadow:var(--ui-shadow-1);font-size:12px;line-height:16px}
.rb-legend p{display:flex;align-items:center;gap:8px}
.rb-legend .lab-status{font-size:11px}
.rb-legend__self{width:14px;height:14px;border-radius:50% 50% 50% 2px;transform:rotate(-45deg);background:var(--ui-primary);border:1.5px solid var(--ui-text)}
.rb-pop{position:absolute;z-index:6;width:272px;display:grid;gap:8px;padding:14px 14px 12px 16px;border-radius:var(--ui-r-lg);background:var(--ui-surface);border:1px solid var(--ui-line);box-shadow:var(--ui-shadow-2)}
.rb-pop[hidden]{display:none}
.rb-pop:focus{outline:none}
.rb-pop:focus-visible{outline:3px solid var(--ui-focus);outline-offset:2px}
.rb-pop__head{display:flex;align-items:flex-start;gap:8px}
.rb-pop__name{flex:1 1 auto;min-width:0;padding-top:4px;font-weight:700;font-size:var(--ui-fs-md);line-height:22px}
.rb-pop__close{margin:-6px -6px 0 0}
.rb-pop__facts{display:flex;flex-wrap:wrap;gap:6px}
.rb-pop__meta{color:var(--ui-muted);font-size:13px;line-height:18px}
.rb-pop .uk-btn{justify-self:start;margin-top:2px}
/* desktop panel */
.rb-panel{min-height:calc(100cqh - var(--ui-top-h));padding:var(--ui-s5) 28px var(--ui-s12);background:var(--ui-surface);border-left:1px solid var(--ui-line);--rd-ring:var(--ui-surface)}
.rb-back{display:inline-flex;align-items:center;gap:4px;min-height:44px;margin:0 0 4px -8px;padding:0 12px 0 6px;border-radius:999px;font-size:var(--ui-fs-sm);font-weight:700;text-decoration:none}
.rb-back:hover{background:var(--ui-tint)}
.rb-back .lab-icon{width:18px;height:18px}
.rb-name{margin:0;font-size:var(--ui-fs-2xl);line-height:var(--ui-lh-2xl);overflow-wrap:anywhere}
.rb-meta{margin-top:2px;font-size:var(--ui-fs-md);line-height:22px;font-weight:500}
.rb-addr{margin-top:2px;color:var(--ui-muted);font-size:var(--ui-fs-sm);line-height:20px}
.rb-facts{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:var(--ui-s3)}
.rb-facts .uk-status{font-size:13px}
.rb-acts{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;margin-top:var(--ui-s4)}
.rb-sec{padding-top:var(--ui-s6);margin-top:var(--ui-s6);border-top:1px solid var(--ui-line)}
.rb-sec__t{margin:0 0 var(--ui-s3);font-size:var(--ui-fs-xl);line-height:var(--ui-lh-xl)}
.rb-sec__sub{margin:-8px 0 var(--ui-s3);color:var(--ui-muted);font-size:var(--ui-fs-sm);line-height:20px}
.rb-latest{display:grid;gap:var(--ui-s3)}
.rb-latest>.uk-status{justify-self:start;font-size:15px}
.rb-when{font-size:var(--ui-fs-sm);line-height:20px;color:var(--ui-muted)}
.rb-when b{color:var(--ui-text);font-weight:600}
.rb-alts{display:grid;grid-template-columns:minmax(0,1fr);gap:var(--ui-s3)}
.rb-alts>*{min-width:0}
.rb-alts__list{list-style:none;margin:0;padding:0}
.rb-alts__list>li+li{border-top:1px solid var(--ui-line)}
.rb-alts__list .uk-card--row{grid-template-columns:72px minmax(0,1fr) auto}
.rb-alts__list li.is-hot .uk-card__title{text-decoration:underline;text-underline-offset:3px}
.rb-alts .uk-row{margin-top:0}
.rb-credit{margin-top:var(--ui-s8)}
/* phone: map behind a bottom sheet that scrolls with the frame */
.uk-app.is-mobile .rb{--rb-peek:212px;padding-bottom:0!important}
.uk-app.is-mobile .rb-split{display:block}
.uk-app.is-mobile .rb-mapcol{top:0;height:100cqh;margin-bottom:calc(-1 * (var(--ui-tabs-h) + var(--ui-safe-bottom) + var(--rb-peek)))}
.rb-mtop{position:absolute;z-index:5;top:calc(var(--ui-safe-top) + 8px);left:12px;right:12px;display:flex;justify-content:space-between;align-items:flex-start;pointer-events:none}
.rb-mtop>*{pointer-events:auto}
.rb-mapcol>.rb-um{position:absolute;inset:0}
.rb-um .um-node.is-selected .um-pin::before{content:"";position:absolute;inset:-6px;z-index:-1;border-radius:50%;background:color-mix(in srgb,var(--ui-primary) 26%,transparent);box-shadow:0 0 0 2.5px var(--ui-primary)}
.rb-pop--dock{left:16px;top:16px}
.uk-app.is-mobile .rb-pop--dock{left:12px;right:12px;top:auto;width:auto;bottom:calc(var(--ui-tabs-h) + var(--ui-safe-bottom) + var(--rb-peek) + 12px)}
.rb-mback{position:absolute;z-index:7;top:calc(var(--ui-safe-top) + 8px);left:12px}
.uk-app.is-mobile .rb-ctrl{position:static;display:grid;gap:8px}
.rb-sheet{position:relative;z-index:8;min-height:calc(100cqh - var(--ui-safe-top));padding:0 var(--ui-gutter) calc(var(--ui-tabs-h) + var(--ui-safe-bottom) + var(--ui-s8));border-radius:var(--ui-r-xl) var(--ui-r-xl) 0 0;background:var(--ui-surface);box-shadow:0 -8px 32px rgb(25 25 25 / .16);--rd-ring:var(--ui-surface)}
html[data-theme="dark"] .rb-sheet{box-shadow:0 -8px 32px rgb(0 0 0/.55),0 0 0 1px var(--ui-line)}
.rb-shead{position:sticky;z-index:4;top:var(--ui-safe-top);display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:0 8px;margin:0 calc(-1 * var(--ui-gutter));padding:0 var(--ui-gutter) 6px;border-radius:var(--ui-r-xl) var(--ui-r-xl) 0 0;background:var(--ui-surface)}
.rb-shead.is-stuck{border-radius:0;box-shadow:0 1px 0 var(--ui-line)}
.rb-grab{grid-column:1/-1;justify-self:center;display:grid;place-items:center;width:88px;height:44px;margin:-10px 0 -10px;padding:0;border:0;border-radius:12px;background:none;cursor:pointer}
.rb-grab i{display:block;width:40px;height:5px;border-radius:3px;background:var(--ui-line-strong)}
.rb-shead .rb-name{font-size:var(--ui-fs-xl);line-height:var(--ui-lh-xl);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.uk-app.is-mobile .rb-meta{font-size:var(--ui-fs-sm);line-height:20px;color:var(--ui-muted);margin-top:0}
.uk-app.is-mobile .rb-addr{display:none}
.uk-app.is-mobile .rb-facts{margin-top:10px}
.uk-app.is-mobile .rb-acts{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:var(--ui-s3)}
.uk-app.is-mobile .rb-acts .uk-btn{width:100%;min-width:0;padding-inline:12px}
.uk-app.is-mobile .rb-fol{margin-top:24px;text-align:center;font-size:13px}
.uk-app.is-mobile .rb-facts .uk-status{font-size:12px}
.uk-app.is-mobile .rb-sec{padding-top:var(--ui-s5);margin-top:var(--ui-s5)}
.rb-sfill{position:fixed;z-index:30;top:0;left:0;right:0;height:var(--ui-safe-top);background:var(--ui-surface);opacity:0;transition:opacity var(--ui-dur-ui)}
.rb-sfill.is-on{opacity:1}
`;

  const miles = (m) => { const mi = m / 1609.34; return (mi < 0.1 ? "0.1" : mi < 10 ? mi.toFixed(1) : Math.round(mi)) + " mi"; };
  function neighbours(p, n) {
    const mLat = 111320, mLng = 111320 * Math.cos((p.lat * Math.PI) / 180);
    return A.places().filter((q) => q !== p).map((q) => ({ q, m: Math.hypot((q.lat - p.lat) * mLat, (q.lng - p.lng) * mLng) }))
      .sort((a, b) => a.m - b.m).slice(0, n);
  }

  /**
   * makeMap(ctx, F, near, { mobile, focusY(H), visibleH(H), onPick(n), onView(q) }) → { el, controls, highlight(q), filter(set), redraw() }
   * Local illustration: street grid + one avenue, shoreline (waterfront neighbourhoods), a park; this place as the
   * accent pin, neighbours as small result pins (buttons) with a popover. Zoom buttons; no drag (no gesture-only UI).
   */
  function makeMap(ctx, F, near, o) {
    const p = F.p;
    const mLat = 111320, mLng = 111320 * Math.cos((p.lat * Math.PI) / 180);
    const seed = parseInt(String(p.id).replace(/\D/g, ""), 10) || 7;
    const rng = LAB.mock.rng(seed);
    const theta = ((10 + rng() * 28) * Math.PI) / 180;
    const water = WATER[p.neighborhood] || null;
    let zi = 2, W = 0, H = 0, picked = null;
    const waveId = ctx.uid("waves");
    const pos = (n) => [(n.q.lng - p.lng) * mLng, (n.q.lat - p.lat) * mLat];

    const svg = h("svg:svg", { class: "rb-map__svg", "aria-hidden": "true" });
    const self = h("div", { class: "rb-self" },
      h("span", { class: "rb-self__pin", "aria-hidden": "true" }, K.icon("utensils")),
      h("span", { class: "rb-self__name", "aria-hidden": "true" }, p.name));
    const popName = h("p", { class: "rb-pop__name" });
    const popBody = h("div", { class: "rb-pop__body" });
    const popClose = K.iconButton({ icon: "close", label: "Close", class: "rb-pop__close", onClick: () => closePop(true) });
    const pop = h("div", { class: "rb-pop", role: "group", tabindex: "-1", hidden: true }, h("div", { class: "rb-pop__head" }, popName, popClose), popBody);
    const pins = near.map((n) => {
      const b = h("button", { type: "button", class: "rb-pin", "aria-expanded": "false",
        "aria-label": n.q.name + ", " + R.RESULT_WORD[n.q.result] + " on " + K.formatDate(n.q.inspected) + ", " + miles(n.m) + " from " + p.name },
        K.status(n.q.result, null, { size: "sm" }), h("span", { class: "rb-pin__tip", "aria-hidden": "true" }, n.q.name));
      b.__n = n;
      b.addEventListener("click", () => (picked === n ? closePop(false) : openPop(n, b)));
      b.addEventListener("pointerenter", () => o.onHover && o.onHover(n.q, true));
      b.addEventListener("pointerleave", () => o.onHover && o.onHover(n.q, false));
      return b;
    });
    const pinsEl = h("div", { class: "rb-pins" }, pins, self);
    const zin = K.iconButton({ icon: "plus", label: "Zoom in", variant: "surface", onClick: () => setZoom(1) });
    const zout = K.iconButton({ icon: "minus", label: "Zoom out", variant: "surface", onClick: () => setZoom(-1) });
    const center = K.iconButton({ icon: "locate", label: "Center on " + p.name, variant: "surface", onClick: () => { zi = 2; closePop(false); draw(); } });
    const controls = h("div", { class: "rb-ctrl" }, center, zin, zout);
    const el = h("div", { class: "rb-map", role: "group", "aria-label": K.label(ctx, "Map of " + p.name + " and " + near.length + " kitchens nearby") },
      svg, pinsEl, pop,
      o.mobile ? null : controls,
      o.mobile ? null : h("div", { class: "rb-legend", "aria-hidden": "true" },
        h("p", null, h("span", { class: "rb-legend__self" }), "This kitchen"),
        h("p", null, K.status("pass", null, { size: "sm" }), K.status("conditional", null, { size: "sm" }), K.status("fail", null, { size: "sm" })),
        h("p", null, "Nearby kitchens, by latest result")),
      h("p", { class: "rb-attr" }, "Illustrative map · mock data"));

    function setZoom(d) {
      zi = Math.max(0, Math.min(ZOOMS.length - 1, zi + d));
      zin.disabled = zi === ZOOMS.length - 1;
      zout.disabled = zi === 0;
      draw();
    }
    function draw() {
      W = el.clientWidth; H = el.clientHeight;
      if (!W || !H) return;
      const visH = o.visibleH ? o.visibleH(H) : H;
      const cx = W / 2, cy = o.focusY ? o.focusY(H) : H / 2;
      const maxM = Math.max(160, ...near.map((n) => Math.hypot(...pos(n))));
      const s = ((Math.min(W, visH) * 0.4) / maxM) * ZOOMS[zi];
      const P = (x, y) => (cx + x * s).toFixed(1) + " " + (cy - y * s).toFixed(1);
      const Rm = Math.hypot(W, H) / s + 200;
      const rot = (u, v) => [u * Math.cos(theta) - v * Math.sin(theta), u * Math.sin(theta) + v * Math.cos(theta)];
      const sp = 118, N = Math.ceil(Rm / sp) + 1;
      let minor = "", major = "";
      for (let i = -N; i <= N; i++) {
        for (const fam of [0, 1]) {
          const a = fam ? rot(i * sp, -Rm) : rot(-Rm, i * sp), b = fam ? rot(i * sp, Rm) : rot(Rm, i * sp);
          const seg = "M" + P(a[0], a[1]) + "L" + P(b[0], b[1]);
          if ((i + (fam ? 1 : 2)) % 4 === 0) major += seg; else minor += seg;
        }
      }
      // one avenue across the grid
      const av = (theta + 0.62);
      const avA = [-Math.sin(av) * Rm + 60, -Math.cos(av) * Rm], avB = [Math.sin(av) * Rm + 60, Math.cos(av) * Rm];
      major += "M" + P(avA[0], avA[1]) + "L" + P(avB[0], avB[1]);
      const nodes = [];
      // park: two blocks away from every pin
      const inBlock = (x, y, u0, v0) => { const u = x * Math.cos(theta) + y * Math.sin(theta), v = -x * Math.sin(theta) + y * Math.cos(theta); return u > u0 && u < u0 + 2 * sp && v > v0 && v < v0 + sp; };
      const blocks = [[1, -3], [-3, 1], [2, 2], [-4, -2], [3, -1]];
      const park = blocks.find(([bi, bj]) => !inBlock(0, 0, bi * sp, bj * sp) && !near.some((n) => inBlock(...pos(n), bi * sp, bj * sp)));
      if (park) {
        const u0 = park[0] * sp + 8, v0 = park[1] * sp + 8, u1 = u0 + 2 * sp - 16, v1 = v0 + sp - 16;
        const c = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => { const r2 = [u * Math.cos(theta) - v * Math.sin(theta), u * Math.sin(theta) + v * Math.cos(theta)]; return P(r2[0], r2[1]); });
        nodes.push(h("svg:path", { class: "park", d: "M" + c.join("L") + "Z" }));
      }
      const wRoad = Math.max(3, 11 * s), wMajor = Math.max(6, 20 * s);
      nodes.push(h("svg:path", { class: "edge", d: major, "stroke-width": String(wMajor + 2) }));
      nodes.push(h("svg:path", { class: "road", d: minor, "stroke-width": String(wRoad) }));
      nodes.push(h("svg:path", { class: "road", d: major, "stroke-width": String(wMajor) }));
      let label = null;
      if (water) {
        const phi = (water[0] * Math.PI) / 180;
        const w = [Math.sin(phi), Math.cos(phi)], perp = [Math.cos(phi), -Math.sin(phi)];
        const reach = Math.max(0, ...near.map((n) => { const q = pos(n); return q[0] * w[0] + q[1] * w[1]; }));
        const D = reach + 150;
        const pts = [];
        for (let t = -Rm; t <= Rm; t += 50) {
          const off = D + 34 * Math.sin(t / 210 + seed) + 18 * Math.sin(t / 83);
          pts.push(P(w[0] * off + perp[0] * t, w[1] * off + perp[1] * t));
        }
        const far = D + Rm * 2;
        pts.push(P(w[0] * far + perp[0] * Rm, w[1] * far + perp[1] * Rm), P(w[0] * far - perp[0] * Rm, w[1] * far - perp[1] * Rm));
        const pid = waveId;
        nodes.push(h("svg:defs", null, h("svg:pattern", { id: pid, width: "28", height: "14", patternUnits: "userSpaceOnUse" },
          h("svg:path", { class: "wave", d: "M0 7c3.5-3 7-3 10.5 0s7 3 10.5 0 7-3 7 0" }))));
        nodes.push(h("svg:path", { class: "water", d: "M" + pts.join("L") + "Z" }));
        nodes.push(h("svg:path", { class: "waves", d: "M" + pts.join("L") + "Z", fill: "url(#" + pid + ")" }));
        // name the water where its shore is on screen
        for (const t of [0, 160, -160, 320, -320, 480, -480]) {
          const off = D + 110;
          const lx = cx + (w[0] * off + perp[0] * t) * s, ly = cy - (w[1] * off + perp[1] * t) * s;
          if (lx > 80 && lx < W - 80 && ly > (o.mobile ? 110 : 40) && ly < visH - 30) { nodes.push(h("svg:text", { class: "wname", x: lx.toFixed(1), y: ly.toFixed(1), "text-anchor": "middle" }, water[1])); break; }
        }
        label = [-w[0] * 300, -w[1] * 300];
      }
      const hl = label || [-220, 260];
      const hx = cx + hl[0] * s, hy = cy - hl[1] * s;
      if (hx > 70 && hx < W - 70 && hy > 50 && hy < visH - 30) nodes.push(h("svg:text", { class: "hood", x: hx.toFixed(1), y: hy.toFixed(1), "text-anchor": "middle" }, p.neighborhood.toUpperCase()));
      svg.setAttribute("viewBox", "0 0 " + W + " " + H);
      svg.replaceChildren(...nodes);
      // pins
      self.style.left = cx + "px";
      self.style.top = cy + "px";
      pins.forEach((b) => {
        const q = pos(b.__n), x = cx + q[0] * s, y = cy - q[1] * s;
        b.__x = x; b.__y = y;
        b.style.left = x.toFixed(1) + "px";
        b.style.top = y.toFixed(1) + "px";
        b.hidden = b.__filtered || x < 18 || x > W - 18 || y < (o.mobile ? 96 : 18) || y > visH - 18 || (o.mobile && x > W - 84 && y < 236); // phone: keep clear of the map buttons
      });
      if (picked) { const b = pins.find((x) => x.__n === picked); if (b && !b.hidden) placePop(b); else closePop(false); }
    }
    function placePop(b) {
      const pw = 272, ph = pop.offsetHeight || 170;
      const visH = o.visibleH ? o.visibleH(H) : H;
      if (o.mobile) {
        // phone: a preview card docked above the sheet, like a map app's place preview
        pop.style.left = "12px";
        pop.style.width = (W - 24) + "px";
        pop.style.top = Math.max(100, visH - ph - 14) + "px";
        return;
      }
      let left = Math.max(12, Math.min(W - pw - 12, b.__x - pw / 2));
      let top = b.__y - 30 - ph;
      if (top < (o.mobile ? 100 : 12)) top = Math.min(visH - ph - 12, b.__y + 30);
      pop.style.left = left + "px";
      pop.style.top = Math.max(12, top) + "px";
    }
    function openPop(n, b) {
      if (picked) { const prev = pins.find((x) => x.__n === picked); if (prev) prev.setAttribute("aria-expanded", "false"); }
      picked = n;
      b.setAttribute("aria-expanded", "true");
      const q = n.q;
      pop.setAttribute("aria-label", q.name);
      popName.textContent = q.name;
      const view = K.button({ label: "View details", variant: "secondary", size: "sm", iconEnd: "chevron-right", href: ctx.href("restaurant"), srLabel: "of " + q.name });
      view.addEventListener("click", () => A.open(q));
      popBody.replaceChildren(
        h("div", { class: "rb-pop__facts" }, K.status(q.result, q.inspected, { size: "sm" }), K.risk(q.risk, { band: true })),
        h("p", { class: "rb-pop__meta" }, [A.cuisineOf(q), miles(n.m) + " from " + p.name].join(" · ")),
        view);
      pop.hidden = false;
      placePop(b);
      if (o.onPick) o.onPick(q);
    }
    function closePop(focus) {
      if (!picked) return;
      const b = pins.find((x) => x.__n === picked);
      picked = null;
      pop.hidden = true;
      if (b) { b.setAttribute("aria-expanded", "false"); if (focus) b.focus(); }
      if (o.onPick) o.onPick(null);
    }
    el.addEventListener("keydown", (e) => { if (e.key === "Escape" && picked) { e.stopPropagation(); closePop(true); } }, { signal: ctx.signal });
    ctx.frame.addEventListener("pointerdown", (e) => { if (picked && !pop.contains(e.target) && !e.target.closest(".rb-pin")) closePop(false); }, { signal: ctx.signal });
    const ro = new ResizeObserver(() => { if (Math.abs(el.clientWidth - W) > 1 || Math.abs(el.clientHeight - H) > 1) draw(); });
    ro.observe(el);
    ctx.signal.addEventListener("abort", () => ro.disconnect());
    requestAnimationFrame(() => { if (!W) draw(); });
    return {
      el, controls,
      highlight(q, on) { const b = pins.find((x) => x.__n.q === q); if (b) b.classList.toggle("is-hot", !!on); },
      filter(keep) { pins.forEach((b) => { b.__filtered = !keep(b.__n.q); }); if (picked && !keep(picked.q)) closePop(false); draw(); },
      redraw: draw,
    };
  }

  /**
   * sharedMap(ctx, F, near, { mobile, peek, onHover(q, on) }) — the same interface as makeMap on top of UI.map:
   * this kitchen stays the selected pin (its tag shows name + risk); picking a neighbour opens a docked card.
   */
  function sharedMap(ctx, F, near, o) {
    const p = F.p;
    let cur = null, peekPx = o.peek || 212;
    const TABS = 76;
    const dist = new Map(near.map((n) => [n.q, n.m]));
    const nameEl = h("p", { class: "rb-pop__name" });
    const body = h("div", { class: "rb-pop__body" });
    const close = K.iconButton({ icon: "close", label: "Close", class: "rb-pop__close", onClick: () => closeCard(true) });
    const card = h("div", { class: "rb-pop rb-pop--dock", role: "group", tabindex: "-1", hidden: true }, h("div", { class: "rb-pop__head" }, nameEl, close), body);
    const insets = () => (o.mobile ? { top: 40, right: 0, left: 0, bottom: TABS + peekPx } : { top: 0, right: 0, bottom: 0, left: 0 });
    const um = UI.map(ctx, {
      places: [p].concat(near.map((n) => n.q)),
      label: "Map of " + p.name + " and the " + near.length + " nearest kitchens",
      // open zoomed out from the tightest fit, so streets and the neighbourhood name give context
      here: null, fit: true, fitMax: 900, selected: p.id, onLocate: false, insets: insets(),
      onSelect: (q) => { if (q && q !== p) openCard(q); else closeCard(false); um.select(p.id, { pan: false }); },
      onHover: (q) => { if (o.onHover) near.forEach((n) => o.onHover(n.q, n.q === q)); },
    });
    um.el.classList.add("rb-um");
    // the selected pin shows its tag ("Juniper Grill · Risk 61"); its accessible name must contain that text
    // (WCAG 2.5.3). TODO(map.js): pinLabel() could lead with name + risk for every pin; until then, patch ours.
    const fixLabel = () => {
      const b = um.el.querySelector(".um-node.is-selected .um-pin");
      if (!b || b.dataset.rbName || !(b.getAttribute("aria-label") || "").startsWith(p.name + ",")) return;
      b.dataset.rbName = "1";
      const tag = b.querySelector(".um-pin__tag");
      if (tag && tag.children.length === 2) tag.insertBefore(document.createTextNode(" "), tag.lastElementChild); // "Juniper Grill Risk 61", not "GrillRisk"
      b.setAttribute("aria-label", p.name + ", risk " + p.risk + " of 100, this kitchen. " + R.RESULT_WORD[p.result] + ", inspected " + K.formatDate(p.inspected));
    };
    const mo = new MutationObserver(fixLabel);
    mo.observe(um.el, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
    ctx.signal.addEventListener("abort", () => mo.disconnect());
    function openCard(q) {
      cur = q;
      nameEl.textContent = q.name;
      card.setAttribute("aria-label", q.name);
      const view = K.button({ label: "View details", variant: "secondary", size: "sm", iconEnd: "chevron-right", href: ctx.href("restaurant"), srLabel: "of " + q.name });
      view.addEventListener("click", () => A.open(q));
      body.replaceChildren(
        h("div", { class: "rb-pop__facts" }, K.status(q.result, q.inspected, { size: "sm" }), K.risk(q.risk, { band: true })),
        h("p", { class: "rb-pop__meta" }, [A.cuisineOf(q), miles(dist.get(q)) + " from " + p.name].join(" · ")),
        view);
      card.hidden = false;
      um.highlight(q.id);
      card.focus({ preventScroll: true });
    }
    function closeCard(focus) {
      if (!cur) return;
      const q = cur;
      cur = null;
      card.hidden = true;
      um.highlight(null);
      if (focus) um.focusPin(q.id);
    }
    card.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); closeCard(true); } });
    um.overlay.append(card);
    return {
      el: um.el, controls: null, overlay: um.overlay, shared: true,
      highlight(q, on) { um.highlight(on ? q.id : null); },
      filter(keep) {
        um.setPlaces([p].concat(near.filter((n) => keep(n.q)).map((n) => n.q)));
        um.select(p.id, { pan: false });
        if (cur && !keep(cur)) closeCard(false);
      },
      setPeek(px) { if (px === peekPx) return; peekPx = px; um.setInsets(insets()); um.fit(null, { animate: false }); },
      redraw() {},
    };
  }

  UI.register({
    id: "restaurant-b",
    screen: "restaurant",
    option: "b",
    name: "Map + sheet",
    note: "The detail as a sheet over a map: this place as the accent pin, its nearest kitchens as result pins (pick one for its result, risk and distance). Desktop: map left, detail panel right. Phone: the map fills the screen and a bottom sheet peeks with the name, sticker and risk; Details / Show map and the handle move it. Nearby alternatives list every pin with its result. Uses the shared map (ui/map.js).",
    mount(root, ctx) {
      K.css("restaurant-b", CSS);
      R.css();
      const mobile = ctx.isMobile;
      if (mobile) ctx.statusBar("overlay");
      // a pushed page keeps the tab of the stack it was opened from (the shell owns that); never hard-code one here
      const app = K.app(root, ctx, { active: R.tab(ctx) || undefined });
      const main = app.main;
      main.classList.add("rb", "rd-root");
      let ab = null;

      function render(p) {
        if (ab) ab.abort();
        ab = new AbortController();
        const signal = AbortSignal.any ? AbortSignal.any([ctx.signal, ab.signal]) : ab.signal;
        const rc = Object.assign({}, ctx, { signal });
        const F = R.facts(p);
        const d = F.d;
        ctx.setUrl(R.path(F));
        const announce = app.announce;
        const near = neighbours(p, NEAR_N);
        const L = F.latest;
        let peek = 212;
        const tabsH = () => 56 + 20;

        /* ---------- map ---------- */
        const rows = new Map();
        const map = (typeof UI.map === "function" ? sharedMap : makeMap)(rc, F, near, {
          mobile, peek,
          focusY: mobile ? (H) => (44 + (H - tabsH() - peek)) / 2 + 10 : null,
          visibleH: mobile ? (H) => H - tabsH() - peek : null,
          onHover: (q, on) => { const li = rows.get(q); if (li) li.classList.toggle("is-hot", on); },
        });

        /* ---------- identity ---------- */
        const name = h("h2", { class: "rb-name" }, p.name);
        const meta = h("p", { class: "rb-meta" }, [d.cuisine, d.neighborhood, K.data.distanceLabel(p) + " from you in " + K.data.here.area].join(" · "));
        const addr = h("p", { class: "rb-addr" }, d.address + ", Boston, MA " + d.zip + " · License " + d.licenseNo);
        const facts = h("div", { class: "rb-facts" }, K.status(p.result, p.inspected), K.risk(p.risk, { size: mobile ? "sm" : "md", band: true }));
        const follow = R.follow(rc, p, { announce });
        let detailsBtn = null;
        if (mobile) {
          detailsBtn = h("button", { type: "button", class: "uk-btn uk-btn--secondary uk-btn--md" });
          detailsBtn.addEventListener("click", () => snapTo(sheetState() === "peek" ? "full" : "peek"));
        }
        const followers = R.followers(rc, F, { word: "person", suffix: " following this kitchen", tag: "p", class: "rb-fol" });
        const acts = h("div", { class: "rb-acts" }, follow, detailsBtn, mobile ? null : followers);

        /* ---------- sections ---------- */
        const sec = (title, sub, ...kids) => h("section", { class: "rb-sec" }, h("h3", { class: "rb-sec__t" }, title), sub ? h("p", { class: "rb-sec__sub" }, sub) : null, ...kids);
        const latest = sec("Latest City result", null, h("div", { class: "rb-latest" },
          K.status(L.result, L.date),
          h("p", { class: "rb-when" }, "Inspected ", h("b", null, R.ago(L.date).toLowerCase()), " · " + R.visitSummary(L) + (L.corrected ? " · " + L.corrected + " corrected on site" : "")),
          L.total ? R.sevTiles(L.counts, "Violations at the latest visit by severity") : null,
          R.groups(L, { level: 4 })));
        const risk = h("section", { class: "rb-sec" }, R.risk(rc, F, { level: 3 }));
        const history = sec("Inspection history", R.plural(F.visits.length, "visit") + " since " + K.formatDate(F.since) + " · newest first",
          h("ul", { class: "rd-visits" }, F.visits.map((vs) => R.visitRow(rc, vs, { level: 4 }))));
        const compare = sec("How it compares", "Each dot is one licensed kitchen · as of " + K.data.asOfLabel, R.swarm(rc, F, { compact: true }));

        // nearby alternatives (the map's list equivalent)
        let mode = "all";
        const keep = (q) => (mode === "pass" ? q.result === "pass" : mode === "lower" ? q.risk < p.risk : true);
        const altsBody = h("div");
        const chips = K.chips(rc, { label: "Filter nearby kitchens", items: [{ id: "all", label: "All nearby" }, { id: "pass", label: "Passed" }, { id: "lower", label: "Lower risk" }], value: "all",
          onChange: (v) => { mode = v; paintAlts(); map.filter(keep); const n = near.filter((x) => keep(x.q)).length; announce(n + (n === 1 ? " kitchen" : " kitchens") + " nearby shown"); } });
        function paintAlts() {
          rows.clear();
          const list = near.filter((n) => keep(n.q));
          const card = (n, layout) => K.storeCard(rc, n.q, { layout, heading: 4, meta: [A.cuisineOf(n.q), miles(n.m) + " from " + p.name] });
          if (!list.length) { altsBody.replaceChildren(K.empty({ icon: "map", title: "None of the nearest kitchens match", body: "Show all nearby kitchens to see their results.", action: { label: "All nearby", onClick: () => { chips.set("all"); mode = "all"; paintAlts(); map.filter(keep); } }, compact: true })); return; }
          if (mobile) {
            const c = K.carousel(rc, { title: "Nearby alternatives", level: 4, items: list.map((n) => card(n, "tile")) });
            c.querySelector(".uk-sechead").classList.add("sr-only");
            altsBody.replaceChildren(c);
            return;
          }
          altsBody.replaceChildren(h("ul", { class: "rb-alts__list" }, list.map((n) => {
            const li = h("li", null, card(n, "row"));
            rows.set(n.q, li);
            li.addEventListener("pointerenter", () => map.highlight(n.q, true));
            li.addEventListener("pointerleave", () => map.highlight(n.q, false));
            li.addEventListener("focusin", () => map.highlight(n.q, true));
            li.addEventListener("focusout", () => map.highlight(n.q, false));
            return li;
          })));
        }
        paintAlts();
        const alts = sec("Nearby alternatives", "The " + near.length + " closest kitchens on the map, with their latest results", h("div", { class: "rb-alts" }, chips, altsBody));
        const chainEl = R.chain(rc, F, { level: 3 });
        const chain = chainEl ? h("section", { class: "rb-sec" }, chainEl) : null;
        const content = [latest, risk, history, compare, alts, chain, h("div", { class: "rb-credit" }, K.credit())];

        /* ---------- assemble ---------- */
        const mapcol = h("div", { class: "rb-mapcol" }, map.el);
        let sheet = null, shead = null, sfill = null, grab = null, toggle = null;
        if (mobile) {
          grab = h("button", { type: "button", class: "rb-grab" }, h("i", { "aria-hidden": "true" }));
          grab.addEventListener("click", () => { const s = sheetState(); snapTo(s === "peek" ? "half" : s === "half" ? "full" : "peek"); });
          toggle = h("button", { type: "button", class: "uk-ib uk-ib--outline" });
          toggle.addEventListener("click", () => snapTo(sheetState() === "full" ? "peek" : "full"));
          shead = h("div", { class: "rb-shead" }, grab, name, toggle);
          sheet = h("div", { class: "rb-sheet", role: "region", "aria-label": K.label(ctx, p.name + " details") }, shead, meta, facts, acts, followers, ...content);
          const back = h("a", { class: "uk-ib uk-ib--surface", href: ctx.href(R.tab(ctx) || "nearby"), "aria-label": "Back", "data-ui-back": "true" }, K.icon("chevron-left"));
          if (map.shared) { back.classList.add("rb-mback"); map.overlay.append(back); }
          else mapcol.append(h("div", { class: "rb-mtop" }, back, map.controls));
          sfill = h("div", { class: "rb-sfill", "aria-hidden": "true" });
          main.replaceChildren(h("div", { class: "rb-split" }, mapcol, sheet), sfill);
          // the peek shows the head, facts and the two buttons: measure it (fonts can change it) and size the map to it
          const measure = () => {
            if (signal.aborted) return;
            peek = Math.ceil(R.bottomOf(ctx, acts) - R.topOf(ctx, sheet) + 12);
            main.style.setProperty("--rb-peek", peek + "px");
            if (map.setPeek) map.setPeek(peek); else map.redraw();
          };
          requestAnimationFrame(measure);
          if (document.fonts) document.fonts.ready.then(measure);
          const pro = new ResizeObserver(() => requestAnimationFrame(measure));
          pro.observe(acts);
          pro.observe(facts);
          signal.addEventListener("abort", () => pro.disconnect());
        } else {
          const panel = h("div", { class: "rb-panel" },
            h("a", { class: "rb-back", href: ctx.href(R.tab(ctx) || "nearby"), "data-ui-back": "true" }, K.icon("chevron-left"), R.tabLabel(ctx) || "Back"),
            name, meta, addr, facts, acts, ...content);
          main.replaceChildren(h("div", { class: "rb-split" }, mapcol, panel));
        }

        /* ---------- phone sheet: peek / half / full ---------- */
        function sheetTop() { return R.topOf(ctx, sheet); }
        function snapY(state) {
          const full = Math.max(0, sheetTop() - 44);
          if (state === "full") return full;
          if (state === "half") return Math.max(0, full - ctx.scroller.clientHeight * 0.42);
          return 0;
        }
        function sheetState() {
          const y = ctx.scroller.scrollTop, full = snapY("full");
          return y >= full - 8 ? "full" : y > 24 ? "half" : "peek";
        }
        function snapTo(state) {
          const y = snapY(state);
          if (ctx.reducedMotion) ctx.scroller.scrollTop = y; else ctx.scroller.scrollTo({ top: y, behavior: "smooth" });
        }
        if (mobile) {
          let last = null;
          R.onScroll(rc, () => {
            const s = sheetState();
            const stuck = s === "full";
            shead.classList.toggle("is-stuck", stuck);
            sfill.classList.toggle("is-on", stuck);
            map.el.inert = s !== "peek";
            if (s === last) return;
            last = s;
            const word = s === "peek" ? "peek" : s === "half" ? "half open" : "open";
            grab.setAttribute("aria-label", "Details sheet, " + word + ". " + (s === "full" ? "Collapse to the map" : "Expand"));
            toggle.setAttribute("aria-label", s === "full" ? "Show map" : "Show details");
            toggle.replaceChildren(K.icon(s === "full" ? "chevron-down" : "chevron-down"));
            toggle.firstChild.style.transform = s === "full" ? "" : "rotate(180deg)";
            detailsBtn.replaceChildren(K.icon(s === "peek" ? "list" : "map"), h("span", null, s === "peek" ? "Details" : "Show map"));
          });
        }
      }

      render(A.current);
      A.on("open", () => { ctx.scroller.scrollTop = 0; render(A.current); }, ctx.signal);
      return { destroy() { if (ab) ab.abort(); } };
    },
  });
})();
