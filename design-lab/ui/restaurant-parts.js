/* Restaurant detail parts (UI.rd), shared by ui/restaurant-a.js (Store page), -b.js (Map + sheet) and
   -c.js (Record). Same facts in every option, so the content lives here once and each option only lays
   it out: R.facts(place) (EstablishmentDetail + inspections from LAB.app.detail, visits with severity
   counts and follow-up flags, Boston + neighborhood scopes with medians), violation groups in plain
   language (Critical / Major / Minor, the City's code and wording, the inspector's note, corrected on
   site), a visit accordion row, the risk estimate (number + band word + a neutral 0–100 meter), Follow
   (primary when off, ink when on, shared follows) with the follower count, the beeswarm compare
   (every roster kitchen on one 0–100 axis, Boston ↔ neighborhood, hover names a dot, table view), the
   chain card and the "Reading a result" key. Content reused from the lab's S2 (fx/S2-detail.js); the
   styling is the app kit's (--ui-* tokens). Status colours only ever appear inside stickers. */
(function () {
  "use strict";
  const K = UI.kit;
  if (!K || !LAB.app) { console.error("[ui] restaurant-parts.js needs ui/kit.js first"); return; }
  const h = K.h;
  const A = LAB.app;
  const R = (UI.rd = {});
  const DAY = 86400000;
  const SEV = [3, 2, 1];
  R.SEV = SEV;
  R.SEV_LINE = {
    3: "Can make people sick directly, like food held at the wrong temperature.",
    2: "Can lead to a critical problem if it isn't fixed.",
    1: "Upkeep and paperwork.",
  };
  R.RESULT_LINE = {
    pass: "The kitchen met the food code at this visit.",
    conditional: "Violations to fix by a set date; the City checks again.",
    fail: "Serious violations; the City requires a follow-up visit.",
  };

  const CSS = `
.rd-root .uk-status time{font-family:var(--ui-font);font-variant-numeric:tabular-nums;letter-spacing:0;padding-left:.5em}
.rd-root dl,.rd-root dd{margin:0}
.rd-card{background:var(--ui-surface);border:1px solid var(--ui-line);border-radius:var(--ui-r-lg);padding:var(--ui-s6);--rd-ring:var(--ui-surface)}
.uk-app.is-mobile .rd-card{padding:var(--ui-s4) var(--ui-s4) var(--ui-s5)}
.rd-card__head{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:2px 16px;margin-bottom:var(--ui-s3)}
.rd-card__t{margin:0;font-size:var(--ui-fs-lg);line-height:var(--ui-lh-lg)}
.rd-card__sub{margin:0;color:var(--ui-muted);font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm)}
.rd-sev{color:var(--ui-text)}
.rd-sevtiles{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:var(--ui-s2)}
.rd-sevtiles li{display:grid;gap:2px;min-width:0;padding:10px 12px 11px;border-radius:var(--ui-r-md);background:var(--ui-surface-2)}
.rd-sevtiles b{font-size:22px;line-height:26px;font-weight:700}
.rd-sevtiles li>span{display:flex;align-items:center;gap:6px;min-width:0;font-size:var(--ui-fs-xs);line-height:16px;font-weight:500;white-space:nowrap}
.rd-sevtiles li.is-zero b{color:var(--ui-muted)}
.rd-groups{display:grid;gap:var(--ui-s5)}
.rd-group__h{display:flex;align-items:center;gap:8px;margin:0 0 2px;font-family:var(--ui-font);font-size:var(--ui-fs-sm);line-height:20px;letter-spacing:0}
.rd-group__n{display:inline-grid;place-items:center;min-width:22px;height:22px;padding:0 7px;border-radius:999px;background:var(--ui-surface-2);font-size:12px;font-weight:700;font-variant-numeric:tabular-nums}
.rd-group__line{margin:0 0 4px;color:var(--ui-muted);font-size:13px;line-height:18px}
.rd-vlist{list-style:none;margin:0;padding:0}
.rd-v{display:grid;gap:4px;padding:12px 0;border-top:1px solid var(--ui-line)}
.rd-v:first-child{border-top:0;padding-top:6px}
.rd-v:last-child{padding-bottom:0}
.rd-v__plain{font-size:var(--ui-fs-md);line-height:22px;font-weight:500;max-width:62ch}
.rd-v__code,.rd-v__note,.rd-v__seen{font-size:13px;line-height:18px;color:var(--ui-muted);max-width:68ch}
.rd-v__note q{color:var(--ui-text)}
.rd-v__tags{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px}
.rd-v__fixed,.rd-v__repeat{display:inline-flex;align-items:center;gap:6px;font-size:13px;line-height:18px;font-weight:600}
.rd-v__fixed .lab-icon,.rd-v__repeat .lab-icon{width:16px;height:16px}
.rd-v__repeat{padding:1px 8px 1px 6px;border-radius:999px;border:1px solid var(--ui-line-strong)}
.rd-none{display:flex;align-items:center;gap:8px;margin:0;font-size:var(--ui-fs-sm);color:var(--ui-muted)}
.rd-none .lab-icon{width:18px;height:18px;color:var(--ui-text)}

/* risk estimate: hero figure + neutral meter (ink fill, ink 16% track, 2px band gaps, ringed end marker) */
.rd-risk{display:grid;gap:10px;min-width:0}
.rd-risk__t{margin:0;font-size:var(--ui-fs-lg);line-height:var(--ui-lh-lg)}
.rd-risk__fig{display:flex;flex-wrap:wrap;align-items:flex-end;gap:6px 14px}
.rd-risk__num{display:flex;align-items:baseline;gap:3px;line-height:1}
.rd-risk__num b{font-family:var(--ui-font);font-size:52px;font-weight:700;letter-spacing:-0.03em}
.rd-risk__num span{font-size:var(--ui-fs-sm);font-weight:600;color:var(--ui-muted)}
.rd-risk--sm .rd-risk__num b{font-size:40px}
.rd-risk__band{display:grid;margin-bottom:3px}
.rd-risk__word{font-size:var(--ui-fs-lg);line-height:22px;font-weight:700}
.rd-risk__k{font-size:var(--ui-fs-xs);line-height:16px;color:var(--ui-muted)}
.rd-meter{position:relative;margin-top:4px}
.rd-meter__track{display:flex;gap:2px;height:10px}
.rd-meter__seg{position:relative;flex:1 1 0;overflow:hidden;border-radius:2px;background:color-mix(in srgb,var(--ui-text) 16%,transparent)}
.rd-meter__seg:first-child{border-radius:5px 2px 2px 5px}
.rd-meter__seg:last-child{border-radius:2px 5px 5px 2px}
.rd-meter__seg i{position:absolute;left:0;top:0;bottom:0;width:var(--f);background:var(--ui-text)}
.rd-meter__mark{position:absolute;top:-4px;left:var(--v);width:18px;height:18px;margin-left:-9px;border-radius:50%;background:var(--ui-text);box-shadow:0 0 0 3px var(--rd-ring,var(--ui-surface))}
.rd-ticks{position:relative;height:16px;margin-top:2px;font-size:12px;line-height:16px;color:var(--ui-muted);font-variant-numeric:tabular-nums}
.rd-ticks span{position:absolute;top:0;translate:-50% 0}
.rd-ticks span:first-child{translate:0 0}
.rd-ticks span:last-child{translate:-100% 0}
.rd-risk__cap{font-size:var(--ui-fs-sm);line-height:20px}
.rd-risk__chg{font-size:13px;line-height:18px;color:var(--ui-muted)}
.rd-howbtn{justify-self:start;margin-left:-4px;gap:6px}
.rd-how{padding:12px 14px;border-radius:var(--ui-r-md);background:var(--ui-surface-2);font-size:var(--ui-fs-sm);line-height:20px}
.rd-how[hidden]{display:none}
.rd-how p+p{margin-top:6px}

/* follow */
.rd-follow{min-width:132px}
.rd-follow-ib[aria-pressed="true"]{background:var(--ui-inverse);color:var(--ui-on-inverse);border-color:var(--ui-inverse)}
.rd-followers{color:var(--ui-muted);font-size:var(--ui-fs-sm);line-height:20px}

/* visit accordion row */
.rd-visits{list-style:none;margin:0;padding:0}
.rd-visit{border-top:1px solid var(--ui-line)}
.rd-visit:first-child{border-top:0}
.rd-visit__h{margin:0;font-family:var(--ui-font);font-size:inherit;font-weight:400;letter-spacing:0}
.rd-visit__btn{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:4px 12px;width:calc(100% + 16px);min-height:68px;margin:0 -8px;padding:12px 8px;border:0;border-radius:var(--ui-r-md);background:none;color:var(--ui-text);font-weight:400;text-align:left;cursor:pointer;transition:background-color var(--ui-dur-press)}
.rd-visit__btn:hover{background:var(--ui-tint)}
.rd-visit__main{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;min-width:0}
.rd-visit__sum{font-size:var(--ui-fs-sm);line-height:20px;font-weight:600}
.rd-visit__meta{flex-basis:100%;font-size:13px;line-height:18px;color:var(--ui-muted)}
.rd-visit__chev{display:grid;place-items:center;width:36px;height:36px;border-radius:50%;background:var(--ui-surface-2);transition:transform var(--ui-dur-ui) var(--ui-ease)}
.rd-visit__chev .lab-icon{width:18px;height:18px}
.rd-visit__btn[aria-expanded="true"] .rd-visit__chev{transform:rotate(180deg)}
.rd-visit__static{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;min-height:68px;padding:12px 0}
.rd-visit__body{padding:4px 0 20px}
.rd-visit__body[hidden]{display:none}

/* beeswarm compare */
.rd-swarm{display:grid;gap:10px;min-width:0}
.rd-swarm__top{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 16px}
.rd-say{font-size:var(--ui-fs-lg);line-height:var(--ui-lh-lg);font-weight:500;max-width:30ch;text-wrap:pretty}
.rd-say b{font-weight:700}
.rd-swarm .uk-hscroll,.rd-hist .uk-hscroll{margin-inline:0;padding:2px 2px 4px;scroll-padding-inline:0}
.rd-swarm__plot{position:relative;min-width:0}
.rd-swarm__svg{display:block;width:100%;overflow:visible}
.rd-swarm .dot{fill:var(--ui-line-strong);transition:transform 420ms var(--ui-ease),opacity 220ms}
.rd-swarm.is-still .dot{transition:none}
.rd-swarm .dot.is-hot{fill:var(--ui-text)}
.rd-swarm .axis{stroke:var(--ui-line-strong);stroke-width:1}
.rd-swarm .medg{transition:transform 420ms var(--ui-ease)}
.rd-swarm.is-still .medg{transition:none}
.rd-swarm .med{stroke:var(--ui-text);stroke-width:1.5}
.rd-swarm text{fill:var(--ui-muted);font-family:var(--ui-font);font-size:12px}
.rd-swarm text.ink{fill:var(--ui-text);font-weight:700;font-size:13px}
.rd-swarm .core{fill:var(--ui-primary);stroke:var(--ui-text);stroke-width:2}
.rd-swarm .halo{fill:var(--rd-ring,var(--ui-surface))}
.rd-swarm .stem{stroke:var(--ui-text);stroke-width:1.5}
.rd-tip{position:absolute;z-index:3;left:0;top:0;padding:8px 12px;border-radius:var(--ui-r-sm);background:var(--ui-surface);border:1px solid var(--ui-line-strong);box-shadow:var(--ui-shadow-1);font-size:13px;line-height:18px;white-space:nowrap;pointer-events:none;opacity:0;transform:translate(-50%,calc(-100% - 10px));transition:opacity 120ms}
.rd-tip.is-below{transform:translate(-50%,10px)}
.rd-tip b{display:block;font-weight:700}
.rd-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(96px,max-content));gap:8px 28px}
.rd-stats div{display:grid}
.rd-stats dt{font-size:12px;line-height:16px;color:var(--ui-muted)}
.rd-stats dd{font-size:var(--ui-fs-md);line-height:22px;font-weight:700;font-variant-numeric:tabular-nums}
.rd-table summary{display:inline-flex;align-items:center;gap:6px;min-height:44px;cursor:pointer;font-size:var(--ui-fs-sm);font-weight:700;list-style:none}
.rd-table summary::-webkit-details-marker{display:none}
.rd-table summary .lab-icon{width:18px;height:18px;transition:transform var(--ui-dur-ui)}
.rd-table[open] summary .lab-icon{transform:rotate(180deg)}
.rd-table summary:hover span{text-decoration:underline;text-underline-offset:3px}
.rd-table__wrap{overflow-x:auto}
.rd-table table{border-collapse:collapse;font-size:var(--ui-fs-sm);line-height:20px;min-width:min(100%,340px)}
.rd-table th,.rd-table td{text-align:left;padding:8px 20px 8px 0;border-bottom:1px solid var(--ui-line)}
.rd-table th{font-weight:600}
.rd-table td.n{text-align:right;font-variant-numeric:tabular-nums;padding-right:4px}
.rd-table caption{text-align:left;padding-bottom:6px;color:var(--ui-muted);font-size:13px;line-height:18px}

/* chain + key + about */
.rd-chain{display:grid;grid-template-columns:auto minmax(0,1fr);gap:2px 14px;align-items:start}
.rd-chain__icon{grid-row:span 3;display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:var(--ui-surface-2)}
.rd-chain__icon .lab-icon{width:22px;height:22px}
.rd-chain__t{margin:0;font-family:var(--ui-font);font-size:var(--ui-fs-md);line-height:22px;letter-spacing:0}
.rd-chain p{font-size:var(--ui-fs-sm);line-height:20px;color:var(--ui-muted)}
.rd-chain .uk-link{justify-self:start;margin-left:-4px;min-height:44px}
.rd-note{color:var(--ui-muted);font-size:12px;line-height:16px}
.rd-key{display:grid;gap:var(--ui-s3)}
.rd-key__t{margin:0;font-family:var(--ui-font);font-size:var(--ui-fs-sm);line-height:20px;letter-spacing:0}
.rd-key ul{list-style:none;margin:0;padding:0;display:grid;gap:10px}
.rd-key li{display:grid;gap:4px;justify-items:start;font-size:13px;line-height:18px;color:var(--ui-muted)}
.rd-key__sev{display:inline-flex;align-items:center;gap:8px;color:var(--ui-text);font-weight:700;font-size:var(--ui-fs-sm)}
.rd-about{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 24px}
.uk-app.is-mobile .rd-about{grid-template-columns:minmax(0,1fr)}
.rd-about div{display:grid;gap:1px;min-width:0}
.rd-about dt{font-size:12px;line-height:16px;color:var(--ui-muted);font-weight:500}
.rd-about dd{font-size:var(--ui-fs-sm);line-height:20px;font-weight:600;overflow-wrap:anywhere}
`;
  R.css = () => K.css("restaurant-parts", CSS);

  /* ------------------------------------------------------------------ data */

  const baseFollowers = new Map();
  const median = (list) => { const s = list.map((x) => x.risk).sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : null; };
  R.median = median;
  /**
   * R.facts(place) → { p, d, band, visits, latest, change, scopes: [{ id, label, list, median }], followers(), since }
   * visits (newest first): { v, i, date, result, violations, counts: {3,2,1}, total, corrected, year, reinspection, gap, prev }
   */
  R.facts = function (p) {
    const d = A.detail(p);
    // follower count without the mock user, so following / unfollowing moves it by one
    if (!baseFollowers.has(p.id)) baseFollowers.set(p.id, d.followerCount - (A.isFollowing(p) ? 1 : 0));
    const visits = d.inspections.map((v, i) => {
      const prev = d.inspections[i + 1] || null;
      const counts = { 3: 0, 2: 0, 1: 0 };
      v.violations.forEach((x) => { counts[x.severity]++; });
      const gap = prev ? Math.round((A.parse(v.date) - A.parse(prev.date)) / DAY) : null;
      return {
        v, i, date: v.date, result: v.result, violations: v.violations, counts, total: v.violations.length,
        corrected: v.violations.filter((x) => x.status === "Corrected").length,
        year: A.parse(v.date).getFullYear(), gap, prev,
        reinspection: !!(prev && prev.result === "fail" && gap <= 30),
      };
    });
    const all = A.places();
    const scope = (id, label, list) => ({ id, label, list, median: median(list) });
    return {
      p, d, band: A.band(p.risk), visits, latest: visits[0], change: A.scoreChange(p),
      scopes: [scope("city", "Boston", all), scope("hood", p.neighborhood, all.filter((x) => x.neighborhood === p.neighborhood))],
      followers: () => baseFollowers.get(p.id) + (A.isFollowing(p) ? 1 : 0),
      since: visits[visits.length - 1].date,
    };
  };
  /** "/r/L-282342/juniper-grill" */
  R.path = (F) => "/r/" + F.d.licenseNo + "/" + F.p.name.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/-$/, "");
  const plural = (n, one, many) => n + " " + (n === 1 ? one : many || one + "s");
  R.plural = plural;
  /** the app's one word per result, the same as the stickers: Pass · Conditional · Fail */
  R.RESULT_WORD = { pass: "Pass", conditional: "Conditional", fail: "Fail" };
  /** relative time from the data's as-of date (Nov 1, 2026), never from the mock clock */
  R.asOf = () => A.parse(K.data.asOf);
  R.ago = function (t) {
    const days = Math.round((R.asOf() - A.parse(t)) / DAY);
    if (days <= 0) return "On " + K.formatDate(K.data.asOf);
    if (days === 1) return "1 day earlier";
    if (days < 14) return days + " days ago";
    if (days < 60) return Math.round(days / 7) + " weeks ago";
    if (days < 730) { const m = Math.round(days / 30.44); return m + (m === 1 ? " month ago" : " months ago"); }
    const y = Math.floor(days / 365.25);
    return y + (y === 1 ? " year ago" : " years ago");
  };
  /** a date the data can vouch for: never later than the as-of date */
  R.capDate = (t) => (A.parse(t) > R.asOf() ? K.data.asOf : t);
  /** the tab this page was opened from, if the shell says so (pushed pages keep their stack's tab) */
  const TAB_LABEL = { home: "Home", nearby: "Nearby", search: "Search", following: "Following", insights: "Insights", account: "Account" };
  R.tab = (ctx) => ctx.tab || ctx.originTab || (ctx.slot && ctx.slot.tab) || null;
  R.tabLabel = (ctx) => TAB_LABEL[R.tab(ctx)] || null;
  /** hero photo: cuisine imagery for a pass; a neutral room or kitchen detail next to any other result (never appetising food beside a fail) */
  const NEUTRAL = ["ladles-steel-rack", "table-detail-wood", "teal-banquette", "canisters-labeled"];
  R.heroPhotoId = (p) => (p.result === "pass" ? K.photoId(p) : NEUTRAL[(parseInt(String(p.id).replace(/\D/g, ""), 10) || 0) % NEUTRAL.length]);
  /**
   * R.placeLabel(textEl, lineX, avoidX, W, stem) — put a median label beside its line on the side away from this kitchen,
   * flip it if it would leave the plot, and start this kitchen's stem below it if they would still touch.
   */
  R.placeLabel = function (t, mx, fx, W, stem) {
    let tw = 70;
    try { tw = t.getComputedTextLength() || tw; } catch (e) { /* not rendered yet */ }
    const sides = mx < fx ? ["end", "start"] : ["start", "end"];
    const box = (side) => (side === "end" ? [mx - 6 - tw, mx - 6] : [mx + 6, mx + 6 + tw]);
    const fits = (b) => b[0] >= 2 && b[1] <= W - 2;
    const clear = (b) => !(b[0] - 6 < fx && b[1] + 6 > fx);
    const side = sides.find((sd) => fits(box(sd)) && clear(box(sd))) || sides.find((sd) => fits(box(sd))) || sides[0];
    t.setAttribute("text-anchor", side);
    t.setAttribute("x", String(side === "end" ? -6 : 6));
    if (stem) stem.setAttribute("y1", clear(box(side)) ? "20" : "40");
  };
  /** "3 violations · 1 critical" | "No violations" */
  R.visitSummary = (vs) => (vs.total ? plural(vs.total, "violation") + (vs.counts[3] ? " · " + vs.counts[3] + " critical" : " · none critical") : "No violations");
  /** "Latest visit · 2 months ago" | "Follow-up, 21 days after a fail" | "1 year ago" */
  R.visitMeta = (vs) => (vs.reinspection ? "Follow-up visit, " + vs.gap + " days after a fail" : vs.i === 0 ? "Latest visit · " + R.ago(vs.date) : R.ago(vs.date));
  /** every violation across visits, deduplicated by City code, grouped by severity: [{ s, list: [{ code, description, plain, seen: [{ date, status, comments }] }] }] */
  R.allViolations = function (F) {
    const by = new Map();
    F.visits.forEach((vs) => vs.violations.forEach((x) => {
      let e = by.get(x.code);
      if (!e) by.set(x.code, (e = { code: x.code, description: x.description, plain: x.plain, severity: x.severity, category: x.category, seen: [] }));
      e.seen.push({ date: vs.date, status: x.status, comments: x.comments, result: vs.result });
    }));
    return SEV.map((s) => ({ s, list: Array.from(by.values()).filter((e) => e.severity === s).sort((a, b) => b.seen[0].date.localeCompare(a.seen[0].date) || b.seen.length - a.seen.length) }));
  };

  /* ------------------------------------------------------------------ scrolling inside the frame (the desktop frame is scaled) */

  const scaleOf = (ctx) => { const sc = ctx.scroller; return sc.getBoundingClientRect().height / sc.offsetHeight || 1; };
  /** element top in the scroller's content coordinates */
  R.topOf = (ctx, el) => (el.getBoundingClientRect().top - ctx.scroller.getBoundingClientRect().top) / scaleOf(ctx) + ctx.scroller.scrollTop;
  R.bottomOf = (ctx, el) => (el.getBoundingClientRect().bottom - ctx.scroller.getBoundingClientRect().top) / scaleOf(ctx) + ctx.scroller.scrollTop;
  /** scroll the frame so `el` sits `offset` px below its top; focus `focusEl` (tabindex -1) without a second jump */
  R.scrollTo = function (ctx, el, offset, focusEl) {
    const y = Math.max(0, R.topOf(ctx, el) - (offset || 0));
    if (ctx.reducedMotion) ctx.scroller.scrollTop = y; else ctx.scroller.scrollTo({ top: y, behavior: "smooth" });
    if (focusEl) focusEl.focus({ preventScroll: true });
  };
  /** rAF-throttled scroll listener on the frame's scroller (removed with the signal) */
  R.onScroll = function (ctx, fn) {
    let raf = 0;
    const run = () => { raf = 0; fn(ctx.scroller.scrollTop); };
    ctx.scroller.addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(run); }, { passive: true, signal: ctx.signal });
    ctx.signal.addEventListener("abort", () => cancelAnimationFrame(raf));
    requestAnimationFrame(run);
  };

  /* ------------------------------------------------------------------ small pieces */

  R.sevGlyph = (s) => h("span", { class: "app-sev rd-sev", "data-sev": String(s), "aria-hidden": "true" }, h("i"), h("i"), h("i"));
  /** three tiles: count + glyph + "Critical" */
  R.sevTiles = (counts, label) => h("ul", { class: "rd-sevtiles", "aria-label": label || "Violations by severity" },
    SEV.map((s) => h("li", { class: counts[s] ? null : "is-zero" }, h("b", null, String(counts[s])), h("span", null, R.sevGlyph(s), A.SEVERITY[s]))));

  /** one violation: plain language first, then the City's code + wording, the inspector's note, corrected on site */
  R.violation = function (x, o) {
    o = o || {};
    return h("li", { class: "rd-v" },
      h("p", { class: "rd-v__plain" }, x.plain),
      h("p", { class: "rd-v__code" }, "City code " + x.code + ": " + x.description),
      x.comments ? h("p", { class: "rd-v__note" }, "Inspector's note: ", h("q", null, x.comments)) : null,
      o.seen || null,
      x.status === "Corrected" || o.tags ? h("p", { class: "rd-v__tags" }, o.tags || null, x.status === "Corrected" ? h("span", { class: "rd-v__fixed" }, K.icon("check"), "Corrected during the visit") : null) : null);
  };
  /** a visit's violations grouped Critical / Major / Minor (heading level `level`, default 5) */
  R.groups = function (vs, o) {
    o = o || {};
    const Hn = "h" + (o.level || 5);
    const groups = SEV.map((s) => ({ s, list: vs.violations.filter((x) => x.severity === s) })).filter((g) => g.list.length && (!o.only || o.only === g.s));
    if (!vs.violations.length) return h("p", { class: "rd-none" }, K.icon("check"), "No violations recorded at this visit.");
    return h("div", { class: "rd-groups" }, groups.map((g) => h("div", { class: "rd-group" },
      h(Hn, { class: "rd-group__h" }, R.sevGlyph(g.s), A.SEVERITY[g.s], h("span", { class: "sr-only" }, ", "), h("span", { class: "rd-group__n" }, String(g.list.length))),
      o.lines ? h("p", { class: "rd-group__line" }, R.SEV_LINE[g.s]) : null,
      h("ul", { class: "rd-vlist" }, g.list.map((x) => R.violation(x))))));
  };

  /**
   * R.visitRow(ctx, vs, { level: 4, open }) → <li>: a heading button (dated sticker, summary, when) that opens the
   * visit's violations; a visit with none is a plain row.
   */
  R.visitRow = function (ctx, vs, o) {
    o = o || {};
    const Hn = "h" + (o.level || 4);
    const main = h("span", { class: "rd-visit__main" },
      K.status(vs.result, vs.date, { size: "sm" }),
      h("span", { class: "rd-visit__sum" }, R.visitSummary(vs)),
      h("span", { class: "rd-visit__meta" }, R.visitMeta(vs)));
    if (!vs.total) return h("li", { class: "rd-visit" }, h(Hn, { class: "rd-visit__h" }, h("span", { class: "rd-visit__static" }, main)));
    const id = ctx.uid("visit");
    const body = h("div", { class: "rd-visit__body", id, hidden: !o.open }, R.groups(vs, { level: (o.level || 4) + 1 }));
    const btn = h("button", { type: "button", class: "rd-visit__btn", "aria-expanded": String(!!o.open), "aria-controls": id },
      main, h("span", { class: "rd-visit__chev", "aria-hidden": "true" }, K.icon("chevron-down")));
    btn.addEventListener("click", () => {
      const open = body.hidden;
      body.hidden = !open;
      btn.setAttribute("aria-expanded", String(open));
      if (open && !ctx.reducedMotion) ctx.add(() => gsap.fromTo(body, { opacity: 0, y: -6 }, { opacity: 1, y: 0, duration: 0.24, ease: "power2.out", clearProps: "transform,opacity" }));
    });
    const li = h("li", { class: "rd-visit" }, h(Hn, { class: "rd-visit__h" }, btn), body);
    li.toggle = (v) => { if (body.hidden === !!v) btn.click(); };
    li.btn = btn;
    return li;
  };

  /**
   * R.follow(ctx, place, { variant: "button" | "icon", size, full, announce(text) })
   * Off: primary "Follow" (accent fill, graphite text). On: ink-filled "Following" (aria-pressed). Shared follows.
   */
  R.follow = function (ctx, p, o) {
    o = o || {};
    const icon = o.variant === "icon";
    const btn = h("button", { type: "button", class: icon ? "uk-ib uk-ib--outline rd-follow-ib" : "uk-btn uk-btn--" + (o.size || "md") + (o.full ? " uk-btn--full" : "") + " rd-follow" });
    const paint = () => {
      const on = A.isFollowing(p);
      btn.setAttribute("aria-pressed", String(on));
      if (icon) {
        btn.replaceChildren(K.icon(on && !o.keepIcon ? "check" : "follow"));
        btn.setAttribute("aria-label", "Follow " + p.name);
        return;
      }
      // pressed = ink fill (kit: .uk-btn--secondary[aria-pressed=true]); not following = the accent call to action
      btn.classList.toggle("uk-btn--primary", !on);
      btn.classList.toggle("uk-btn--secondary", on);
      btn.replaceChildren(K.icon(on ? "check" : "follow"), h("span", null, on ? "Following" : "Follow"), h("span", { class: "sr-only" }, " " + p.name));
    };
    btn.addEventListener("click", () => {
      const on = !A.isFollowing(p);
      A.setFollow(p, on);
      if (o.announce) o.announce(on ? "Following " + p.name + ". We'll tell you when a new result comes in." : "Unfollowed " + p.name + ".");
    });
    paint();
    A.on("follows", paint, ctx.signal);
    return btn;
  };
  /** "62 followers" (moves with Follow) */
  R.followers = function (ctx, F, o) {
    o = o || {};
    const el = h(o.tag || "span", { class: "rd-followers" + (o.class ? " " + o.class : "") });
    const paint = () => { const n = F.followers(); el.textContent = plural(n, o.word || "follower", o.word === "person" ? "people" : null) + (o.suffix || ""); };
    paint();
    A.on("follows", paint, ctx.signal);
    return el;
  };

  /**
   * R.risk(ctx, F, { level: 3, title: true, size: "md" | "sm", how: true }) — SafePlate's estimate: "61 /100", band word,
   * neutral meter (0–100, band gaps, ringed marker), "built from recent inspections", recent change, how we estimate it.
   */
  R.risk = function (ctx, F, o) {
    o = o || {};
    const p = F.p, b = F.band;
    const Hn = "h" + (o.level || 3);
    const howId = ctx.uid("how");
    const how = h("div", { class: "rd-how", id: howId, hidden: true },
      h("p", null, "We weigh every City inspection from the last 24 months. Recent visits count most, and critical violations count more than minor ones."),
      h("p", null, "It's our reading of the City's data, not a City grade. Kitchens with too few recent visits show no estimate."));
    const howBtn = h("button", { type: "button", class: "uk-link rd-howbtn", "aria-expanded": "false", "aria-controls": howId }, K.icon("info"), h("span", null, "How we estimate it"));
    howBtn.addEventListener("click", () => { const open = how.hidden; how.hidden = !open; howBtn.setAttribute("aria-expanded", String(open)); });
    const v = Math.max(0, Math.min(100, p.risk));
    const segs = A.BANDS.map((bb) => {
      const f = Math.max(0, Math.min(1, (v - bb.from) / (bb.to + 1 - bb.from)));
      return h("span", { class: "rd-meter__seg" }, h("i", { style: { "--f": (bb.to === 100 && v === 100 ? 100 : f * 100).toFixed(1) + "%" } }));
    });
    return h("div", { class: "rd-risk rd-risk--" + (o.size || "md") },
      o.title === false ? null : h(Hn, { class: "rd-risk__t" }, o.titleText || "Risk estimate"),
      h("div", { class: "rd-risk__fig" },
        h("p", { class: "rd-risk__num" }, h("b", null, String(p.risk)), h("span", { "aria-hidden": "true" }, "/100"), h("span", { class: "sr-only" }, " out of 100,")),
        h("p", { class: "rd-risk__band" }, h("span", { class: "rd-risk__word" }, b.word), h("span", { class: "rd-risk__k" }, "0–100 · lower is better"))),
      h("div", { class: "rd-meter", "aria-hidden": "true" },
        h("div", { class: "rd-meter__track" }, segs),
        h("span", { class: "rd-meter__mark", style: { "--v": v + "%" } })),
      h("div", { class: "rd-ticks", "aria-hidden": "true" }, [0, 20, 40, 60, 80, 100].map((t) => h("span", { style: { left: t + "%" } }, String(t)))),
      h("p", { class: "rd-risk__cap" }, "SafePlate's estimate, built from recent inspections."),
      F.change ? h("p", { class: "rd-risk__chg" }, (F.change.to >= F.change.from ? "Up from " : "Down from ") + F.change.from + " in the " + K.formatDate(R.capDate(F.change.at)) + " update: an older visit left the 24-month window.") : null,
      o.how === false ? null : howBtn, o.how === false ? null : how);
  };

  /** R.chain(ctx, F, { level }) → card body or null */
  R.chain = function (ctx, F, o) {
    o = o || {};
    const c = F.d.chain;
    if (!c) return null;
    const Hn = "h" + (o.level || 4);
    return h("div", { class: "rd-chain" },
      h("span", { class: "rd-chain__icon", "aria-hidden": "true" }, K.icon("store")),
      h(Hn, { class: "rd-chain__t" }, "Part of a chain"),
      h("p", null, F.p.name + " has " + c.locationCount + " locations in Boston. Each one has its own license and its own inspections."),
      K.textLink({ label: "See all " + c.locationCount + " locations", href: ctx.href("search"), sr: "of " + F.p.name }));
  };

  /** R.about(F) → <dl>: license no., license, address, neighborhood, inspected since, followers */
  R.about = function (ctx, F, o) {
    o = o || {};
    const d = F.d;
    const row = (k, v) => h("div", null, h("dt", null, k), h("dd", null, v));
    return h("dl", { class: "rd-about" + (o.class ? " " + o.class : "") },
      row("License no.", d.licenseNo),
      row("License", d.licenseCategory + " · " + d.licenseStatus),
      row("Address", d.address + ", Boston, MA " + d.zip),
      row("Neighborhood", d.neighborhood),
      row("City inspections", plural(F.visits.length, "visit") + " since " + K.formatDate(F.since)),
      row("Followers", R.followers(ctx, F, { word: "person", suffix: " following" })));
  };
  R.followerWord = (n) => (n === 1 ? "person" : "people");

  /** R.key({ level }) — "Reading a result" (stickers + one line each) and severity */
  R.key = function (o) {
    o = o || {};
    const Hn = "h" + (o.level || 4);
    return h("div", { class: "rd-key" },
      h(Hn, { class: "rd-key__t" }, "Reading a result"),
      h("ul", null, ["pass", "conditional", "fail"].map((k) => h("li", null, K.status(k, null, { size: "sm" }), h("span", null, R.RESULT_LINE[k])))),
      h(Hn, { class: "rd-key__t" }, "Violation severity"),
      h("ul", null, SEV.map((s) => h("li", null, h("span", { class: "rd-key__sev" }, R.sevGlyph(s), A.SEVERITY[s]), h("span", null, R.SEV_LINE[s])))));
  };

  /** the band table used by every compare view: rows = risk bands, count in `list` */
  R.bandRows = (F, list) => A.BANDS.map((bb) => h("tr", null,
    h("th", { scope: "row" }, bb.word + " (" + bb.from + "–" + bb.to + ")" + (bb === F.band ? " · " + F.p.name : "")),
    h("td", { class: "n" }, String(list.filter((x) => x.risk >= bb.from && x.risk <= bb.to).length))));
  /** "Higher than 71% of Boston kitchens" as nodes */
  R.compareLine = function (F, s) {
    const p = F.p;
    const others = s.list.filter((q) => q !== p);
    const n = Math.max(1, others.length);
    const where = (s.id === "city" ? "Boston" : s.label) + " kitchens";
    const lower = others.filter((q) => q.risk < p.risk).length, higher = others.filter((q) => q.risk > p.risk).length;
    if (p.risk > s.median) return [p.name + "'s estimate is higher than ", h("b", null, Math.round((lower / n) * 100) + "%"), " of " + where + "."];
    if (p.risk < s.median) return [p.name + "'s estimate is lower than ", h("b", null, Math.round((higher / n) * 100) + "%"), " of " + where + "."];
    return [p.name + "'s estimate is right at the median for " + where + "."];
  };

  /**
   * R.swarm(ctx, F, { compact }) — "How it compares": every kitchen in scope as a dot on one 0–100 axis (beeswarm),
   * this kitchen as a ringed accent marker with its name, the scope's median as a line. Boston ↔ neighborhood chips
   * re-lay the dots; hover (or touch) names the nearest dot; "Show as a table" is the text equivalent.
   */
  R.swarm = function (ctx, F, o) {
    o = o || {};
    const p = F.p;
    let scope = 0, W = 0, lays = null, mid = 0, still = true;
    const PAD = 12;
    const say = h("p", { class: "rd-say" });
    const chips = K.chips(ctx, { label: "Compare with", items: F.scopes.map((s, i) => ({ id: String(i), label: i ? s.label : "All of Boston" })), value: "0", onChange: (v) => { scope = +v; place(true); } });
    const svg = h("svg:svg", { class: "rd-swarm__svg", role: "img" });
    const tip = h("div", { class: "rd-tip", "aria-hidden": "true" });
    const plot = h("div", { class: "rd-swarm__plot" }, svg, tip);
    const caption = h("caption"), tbody = h("tbody");
    const stat = (k, v) => h("div", null, h("dt", null, k), h("dd", null, String(v)));
    const el = h("div", { class: "rd-swarm is-still" + (o.compact ? " is-compact" : "") },
      h("div", { class: "rd-swarm__top" }, say, chips),
      plot,
      h("p", { class: "rd-note" }, "Risk estimate, 0–100, lower is better. Only this kitchen is labelled; hover a dot for its name."),
      h("dl", { class: "rd-stats" }, stat(p.name, p.risk), F.scopes.map((s) => stat((s.id === "city" ? "Boston" : s.label) + " median", s.median))),
      h("details", { class: "rd-table" }, h("summary", null, h("span", null, "Show as a table"), K.icon("chevron-down")),
        h("div", { class: "rd-table__wrap" }, h("table", null, caption, h("thead", null, h("tr", null, h("th", { scope: "col" }, "Risk band"), h("th", { scope: "col", class: "n" }, "Kitchens"))), tbody))));

    function layout(list, width, r) {
      const x = (s) => PAD + (s / 100) * (width - 2 * PAD);
      const pts = list.filter((q) => q !== p).map((q) => ({ q, x: x(q.risk), y: 0 })).sort((a, b) => a.x - b.x || (a.q.name < b.q.name ? -1 : 1));
      const placed = [], gap = r * 2 + 1, step = gap * 0.6;
      let ext = 8;
      for (const pt of pts) {
        let best = 0;
        for (let k = 0; k < 90; k++) {
          const y = (k % 2 ? -1 : 1) * Math.ceil(k / 2) * step;
          let ok = true;
          for (let j = placed.length - 1; j >= 0 && placed[j].x > pt.x - gap; j--) {
            if (Math.hypot(placed[j].x - pt.x, placed[j].y - y) < gap) { ok = false; break; }
          }
          if (ok) { best = y; break; }
        }
        pt.y = best;
        placed.push(pt);
        ext = Math.max(ext, Math.abs(best));
      }
      return { pts, x, ext };
    }
    let dots = [], medG = null, medText = null, focusG = null, stem = null;
    function draw() {
      W = plot.clientWidth;
      if (!W) return;
      const maxExt = W < 480 ? 58 : 72;
      let r = W < 480 ? 2.4 : 3;
      lays = F.scopes.map((s) => layout(s.list, W, r));
      while (r > 1.7 && Math.max(...lays.map((l) => l.ext)) > maxExt) { r -= 0.2; lays = F.scopes.map((s) => layout(s.list, W, r)); }
      const ext = Math.max(...lays.map((l) => l.ext));
      const top = 44;
      mid = top + ext + r + 8;
      const axisY = mid + ext + r + 12, H = axisY + 24;
      svg.setAttribute("viewBox", "0 0 " + W + " " + H);
      svg.setAttribute("width", String(W));
      svg.setAttribute("height", String(H));
      const X = lays[0].x;
      const nodes = [h("svg:line", { class: "axis", x1: String(PAD), x2: String(W - PAD), y1: String(axisY), y2: String(axisY) })];
      [0, 20, 40, 60, 80, 100].forEach((t) => {
        nodes.push(h("svg:line", { class: "axis", x1: String(X(t)), x2: String(X(t)), y1: String(axisY), y2: String(axisY + 5) }));
        nodes.push(h("svg:text", { x: String(X(t)), y: String(axisY + 19), "text-anchor": t === 0 ? "start" : t === 100 ? "end" : "middle" }, String(t)));
      });
      medText = h("svg:text", { y: "34" });
      medG = h("svg:g", { class: "medg" }, h("svg:line", { class: "med", x1: "0", x2: "0", y1: "40", y2: String(axisY) }), medText);
      nodes.push(medG);
      dots = F.scopes[0].list.filter((q) => q !== p).map((q) => { const c = h("svg:circle", { class: "dot", r: String(r), cx: "0", cy: "0" }); c.__q = q; return c; });
      nodes.push(h("svg:g", { class: "dots" }, dots));
      const fx = X(p.risk);
      const anchor = fx > W - 130 ? "end" : fx < 130 ? "start" : "middle";
      focusG = h("svg:g", { class: "focus" },
        (stem = h("svg:line", { class: "stem", x1: String(fx), x2: String(fx), y1: "20", y2: String(mid - r * 3 - 2) })),
        h("svg:circle", { class: "halo", cx: String(fx), cy: String(mid), r: String(r * 3 + 3) }),
        h("svg:circle", { class: "core", cx: String(fx), cy: String(mid), r: String(r * 2.6) }),
        h("svg:text", { class: "ink", x: String(fx + (anchor === "start" ? -4 : anchor === "end" ? 4 : 0)), y: "14", "text-anchor": anchor }, p.name + " · " + p.risk));
      nodes.push(focusG);
      svg.replaceChildren(...nodes);
      place(false);
    }
    function place(animate) {
      if (!lays) return;
      still = !animate || ctx.reducedMotion;
      el.classList.toggle("is-still", still);
      const lay = lays[scope], s = F.scopes[scope];
      const pos = new Map(lay.pts.map((pt) => [pt.q, pt]));
      dots.forEach((c) => {
        const pt = pos.get(c.__q);
        const x = pt ? pt.x : lay.x(c.__q.risk), y = pt ? mid + pt.y : mid;
        c.__x = x; c.__y = y; c.__on = !!pt;
        c.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)";
        c.style.opacity = pt ? "1" : "0";
      });
      const mx = lay.x(s.median), fx = lay.x(p.risk);
      medG.style.transform = "translateX(" + mx.toFixed(1) + "px)";
      // short label beside the median line, on the side away from this kitchen (the stats below name the scope)
      medText.textContent = "Median " + s.median;
      R.placeLabel(medText, mx, fx, W, stem);
      say.replaceChildren(...R.compareLine(F, s));
      const where = (s.id === "city" ? "Boston" : s.label) + " kitchens";
      svg.setAttribute("aria-label", "Risk estimates of " + s.list.length + " " + where + " on a 0 to 100 scale. " + p.name + " is at " + p.risk + "; the median is " + s.median + ".");
      caption.textContent = s.list.length + " " + where + " by risk band. " + p.name + ": " + p.risk + " (" + F.band.word.toLowerCase() + ").";
      tbody.replaceChildren(...R.bandRows(F, s.list));
      if (animate && !ctx.reducedMotion) requestAnimationFrame(() => { /* transitions run on the new transforms */ });
    }
    // hover / touch names the nearest dot
    let hot = null;
    const onMove = (e) => {
      const rb = svg.getBoundingClientRect();
      if (!rb.width) return;
      const k = W / rb.width;
      const mx = (e.clientX - rb.left) * k, my = (e.clientY - rb.top) * k;
      let best = null, bd = 14;
      for (const c of dots) { if (!c.__on) continue; const dd = Math.hypot(c.__x - mx, c.__y - my); if (dd < bd) { bd = dd; best = c; } }
      if (hot && hot !== best) hot.classList.remove("is-hot");
      hot = best;
      if (!best) { tip.style.opacity = "0"; return; }
      best.classList.add("is-hot");
      const q = best.__q;
      tip.replaceChildren(h("b", null, q.name), q.neighborhood + " · risk " + q.risk + " · " + A.band(q.risk).word.toLowerCase());
      const tw = tip.offsetWidth;
      tip.style.left = Math.max(tw / 2, Math.min(W - tw / 2, best.__x)) + "px";
      tip.style.top = best.__y + "px";
      tip.classList.toggle("is-below", best.__y - tip.offsetHeight - 12 < 0);
      tip.style.opacity = "1";
    };
    const onLeave = () => { tip.style.opacity = "0"; if (hot) hot.classList.remove("is-hot"); hot = null; };
    plot.addEventListener("pointermove", onMove, { signal: ctx.signal });
    plot.addEventListener("pointerleave", onLeave, { signal: ctx.signal });
    const ro = new ResizeObserver(() => { if (Math.abs(plot.clientWidth - W) > 1) draw(); });
    ro.observe(plot);
    ctx.signal.addEventListener("abort", () => ro.disconnect());
    requestAnimationFrame(() => { if (!W) draw(); });
    el.redraw = draw;
    return el;
  };
})();
