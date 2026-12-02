/* Restaurant · F My Places. A place page centred on "you" (Beli / Michelin "My Lists" / Resy "Add to List"; research
   Dir-4), clearly not a store page: no photo hero, no stars, no prices, no rankings.
   - who: round initial avatar, name, cuisine · neighborhood · distance, address + license, the dated result sticker
     and the thin 0–100 risk bar;
   - you: follow state (since when) with Follow / Following, and which of your lists it's in as toggle chips
     (add / remove in place) + New list; signed out: why to sign in, calmly;
   - "What changed since you followed" (or since you saved it to a list, or the last 12 months): a dated mini
     timeline of new City results (what it was before) and estimate moves, ending at the day you started;
   - the latest inspection (plain-language result, severity tiles, what the inspector found on demand);
   - the risk estimate as the thin bar, with a ring where it was when you followed;
   - history as a compact list (expand a visit for its violations) with a "You followed" marker in place;
   - a small static map with the nearest kitchens, the license facts, the data credit.
   Desktop: two columns (the record left; you, risk and map in a sticky right column). Phone: one column.
   Data: UI.rd (ui/restaurant-parts.js) for the record; UI.myPlaces (ui/home-f.js) for lists and "since". */
(function () {
  "use strict";
  const K = UI.kit, R = UI.rd, MP = UI.myPlaces, M = UI.map, A = LAB.app;
  if (!K || !R || !MP || !M) { console.error("[ui] restaurant-f.js needs ui/kit.js, ui/restaurant-parts.js, ui/map.js and ui/home-f.js (UI.myPlaces) first"); return; }
  const h = K.h;
  const fmt = K.formatDate;

  const CSS = `
.rf{padding-top:2px;--mp-ring:var(--ui-surface)}
.rf-backlink{display:inline-flex;align-items:center;gap:4px;min-height:44px;margin:0 0 4px -8px;padding:0 12px 0 6px;border-radius:999px;color:var(--ui-text);font-size:var(--ui-fs-sm);font-weight:700;text-decoration:none}
.rf-backlink:hover{background:var(--ui-tint)}
.rf-backlink .lab-icon{width:18px;height:18px}
.rf-mhead{display:flex;align-items:center;gap:2px;min-height:56px}
.rf-back{margin-left:-10px}
.rf-grow{flex:1 1 auto}
.rf-grid{display:grid;grid-template-columns:minmax(0,1fr) 380px;gap:32px;align-items:start}
.rf-col{min-width:0}
.rf-aside{position:sticky;top:calc(var(--ui-top-h) + 16px);display:grid;gap:12px;min-width:0}
.rf-aside.is-static{position:static}
.rf-id{display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 20px;align-items:center}
.rf-id__t{display:grid;gap:3px;min-width:0}
.rf-name{margin:0;font-size:var(--ui-fs-3xl);line-height:var(--ui-lh-3xl);overflow-wrap:anywhere}
.rf-meta{font-size:var(--ui-fs-md);line-height:22px;font-weight:500}
.rf-addr{display:flex;flex-wrap:wrap;gap:2px 14px;color:var(--ui-muted);font-size:var(--ui-fs-sm);line-height:20px}
.rf-addr>span{display:inline-flex;align-items:center;gap:6px}
.rf-addr .lab-icon{width:16px;height:16px;color:var(--ui-text)}
.rf-idres{grid-column:2;display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px;margin-top:6px}
.rf .rf-idres .uk-status{font-size:14px}
.rf-card{padding:18px 20px 20px;border:1px solid var(--ui-line);border-radius:var(--ui-r-lg);background:var(--ui-surface)}
.rf-card__t{margin:0 0 12px;font-size:var(--ui-fs-lg);line-height:var(--ui-lh-lg)}
.rf-sec{margin-top:32px;min-width:0}
.rf-sec__head{display:grid;gap:2px;margin-bottom:12px}
.rf-sec__t{margin:0;font-size:var(--ui-fs-xl);line-height:var(--ui-lh-xl)}
.rf-sec__sub{color:var(--ui-muted);font-size:var(--ui-fs-sm);line-height:20px}
.rf-you__row{display:grid;grid-template-columns:40px minmax(0,1fr);gap:2px 12px;align-items:center}
.rf-you__ic{display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:var(--ui-surface-2);color:var(--ui-text)}
.rf-you__ic.is-on{background:var(--ui-inverse);color:var(--ui-on-inverse)}
.rf-you__ic .lab-icon{width:20px;height:20px}
.rf-you__state{font-weight:700;font-size:var(--ui-fs-md);line-height:22px}
.rf-you__line{color:var(--ui-muted);font-size:13px;line-height:18px}
.rf-you__row .mp-follow{grid-column:1 / -1;justify-self:start;margin-top:12px}
.rf-you__lists{display:grid;gap:8px;margin-top:16px;padding-top:14px;border-top:1px solid var(--ui-line)}
.rf-you__k{font-size:13px;line-height:18px;font-weight:700}
.rf-you__count{margin-top:14px;color:var(--ui-muted);font-size:12px;line-height:16px}
.rf-you__out{display:grid;gap:14px;justify-items:start}
.rf-you__out p{font-size:var(--ui-fs-sm);line-height:20px}
.rf-tl{list-style:none;margin:0;padding:0}
.rf-tl__i{position:relative;display:grid;grid-template-columns:20px minmax(0,1fr);gap:0 12px;padding-bottom:18px}
.rf-tl__i::before{content:"";position:absolute;left:9px;top:14px;bottom:-4px;width:2px;background:var(--ui-line-strong)}
.rf-tl__i:last-child{padding-bottom:0}
.rf-tl__i:last-child::before{display:none}
.rf-tl__dot{position:relative;z-index:1;width:12px;height:12px;margin:4px 0 0 4px;border-radius:50%;background:var(--ui-text);box-shadow:0 0 0 3px var(--ui-surface)}
.rf-tl__i.is-start .rf-tl__dot{background:var(--ui-surface);border:2px solid var(--ui-text)}
.rf-tl__i.is-none .rf-tl__dot{background:var(--ui-line-strong)}
.rf-tl__b{min-width:0}
.rf-tl__k{font-size:var(--ui-fs-sm);line-height:20px;font-weight:700}
.rf-tl__k span{font-weight:400;color:var(--ui-muted)}
.rf-tl__note{margin-top:2px;color:var(--ui-muted);font-size:13px;line-height:18px}
.rf-tl__then{display:flex;flex-wrap:wrap;align-items:center;gap:4px 12px;margin-top:4px;color:var(--ui-muted);font-size:13px;line-height:18px}
.rf-latest{display:grid;gap:12px}
.rf-latest__top{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;color:var(--ui-muted);font-size:var(--ui-fs-sm);line-height:20px}
.rf .rf-latest__top .uk-status{font-size:15px}
.rf-latest__line{font-size:var(--ui-fs-md);line-height:24px;max-width:60ch}
.rf-latest__line b{font-weight:700}
.rf-found__btn{justify-self:start;margin-left:-4px;gap:6px}
.rf-found__btn .lab-icon{transition:transform var(--ui-dur-ui) var(--ui-ease)}
.rf-found__btn[aria-expanded="true"] .lab-icon{transform:rotate(180deg)}
.rf-found[hidden]{display:none}
.rf-found{padding-top:8px;border-top:1px solid var(--ui-line)}
.rf-hist__list{list-style:none;margin:0;padding:0}
.rf-hist__list>li+li{border-top:1px solid var(--ui-line)}
.rf-hist__row{display:grid;grid-template-columns:auto minmax(0,1fr) auto 32px;gap:4px 14px;align-items:center;width:calc(100% + 16px);min-height:56px;margin:0 -8px;padding:8px;border:0;border-radius:var(--ui-r-md);background:none;color:var(--ui-text);font:inherit;text-align:left}
.rf-hist__btn{cursor:pointer;transition:background-color var(--ui-dur-press)}
.rf-hist__btn:hover{background:var(--ui-tint)}
.rf-hist__sum{font-size:var(--ui-fs-sm);line-height:20px}
.rf-hist__tag{justify-self:start;padding:1px 8px;border-radius:999px;border:1px solid var(--ui-line-strong);font-size:12px;line-height:18px;font-weight:600;white-space:nowrap}
.rf-hist__chev,.rf-hist__sp{grid-column:4}
.rf-hist__chev{display:grid;place-items:center;width:32px;height:32px;border-radius:50%;background:var(--ui-surface-2);transition:transform var(--ui-dur-ui) var(--ui-ease)}
.rf-hist__chev .lab-icon{width:16px;height:16px}
.rf-hist__btn[aria-expanded="true"] .rf-hist__chev{transform:rotate(180deg)}
.rf-hist__body{padding:6px 0 18px}
.rf-hist__body[hidden]{display:none}
.rf-hist__mark{display:flex;align-items:center;gap:10px;padding:12px 0;font-size:13px;line-height:18px;font-weight:700}
.rf-hist__mark::before,.rf-hist__mark::after{content:"";flex:1 1 auto;border-top:1.5px dashed var(--ui-line-strong)}
.rf-hist__mark>span{display:inline-flex;align-items:center;gap:6px;flex:none}
.rf-hist__mark .lab-icon{width:16px;height:16px}
.rf-keybox{margin-top:6px;border-top:1px solid var(--ui-line)}
.rf-keybox>.rd-key{padding:8px 0 4px}
.rf-map__box{position:relative;height:170px;border-radius:var(--ui-r-md);overflow:hidden;border:1px solid var(--ui-line)}
.rf-map__box .um{position:absolute;inset:0}
.rf-map__note{margin-top:8px;color:var(--ui-muted);font-size:12px;line-height:16px}
.rf-map__addr{display:flex;align-items:center;gap:6px;margin-top:10px;font-size:var(--ui-fs-sm);line-height:20px}
.rf-map__addr .lab-icon{width:16px;height:16px;flex:none}
.rf-map .uk-link{margin-left:-4px}
.rf-about{display:grid;gap:var(--ui-s5)}
.rf-about .rd-chain{padding-top:var(--ui-s5);border-top:1px solid var(--ui-line)}
/* phone */
.uk-app.is-mobile .rf-id{grid-template-columns:auto minmax(0,1fr);gap:4px 14px;align-items:start}
.uk-app.is-mobile .rf-id .mp-av{width:56px;height:56px;font-size:19px;margin-top:4px}
.uk-app.is-mobile .rf-name{font-size:var(--ui-fs-2xl);line-height:var(--ui-lh-2xl)}
.uk-app.is-mobile .rf-meta{font-size:var(--ui-fs-sm);line-height:20px}
.uk-app.is-mobile .rf-idres{grid-column:1 / -1;margin-top:8px}
.uk-app.is-mobile .rf-you,.uk-app.is-mobile .rf-risk,.uk-app.is-mobile .rf-map{margin-top:16px}
.uk-app.is-mobile .rf-card{padding:16px}
.uk-app.is-mobile .rf-sec{margin-top:28px}
.uk-app.is-mobile .rf-hist__row{grid-template-columns:minmax(0,1fr) 32px;grid-template-areas:"st chev" "sum chev" "tag chev"}
.uk-app.is-mobile .rf-hist__row>.uk-status{grid-area:st;justify-self:start}
.uk-app.is-mobile .rf-hist__sum{grid-area:sum}
.uk-app.is-mobile .rf-hist__tag{grid-area:tag}
.uk-app.is-mobile .rf-hist__chev,.uk-app.is-mobile .rf-hist__sp{grid-area:chev;grid-column:auto}
`;

  function skeleton(root, ctx) {
    const m = ctx.isMobile;
    const b = (w, hh, r) => h("span", { class: "uk-skel", style: { width: typeof w === "number" ? w + "px" : w, height: hh + "px", borderRadius: (r == null ? 8 : r) + "px" } });
    const idRow = h("div", { style: { display: "grid", gridTemplateColumns: "auto minmax(0,1fr)", gap: "8px 18px", alignItems: "center" } }, b(m ? 56 : 72, m ? 56 : 72, 999),
      h("div", { style: { display: "grid", gap: "8px" } }, b("62%", m ? 28 : 38, 8), b("46%", 16, 6), b("38%", 14, 6), h("span", { class: "uk-sk-row" }, b(170, 26, 999), b(100, 6, 3))));
    const content = m
      ? h("div", { class: "uk-sk-pad" }, h("span", { class: "uk-sk-row" }, b(36, 36, 999)), idRow, b("100%", 190, 16), b(220, 24, 6), b("100%", 230, 16), b("100%", 200, 16))
      : h("div", { class: "uk-sk-pad" }, b(90, 20, 999),
        h("div", { style: { display: "grid", gridTemplateColumns: "minmax(0,1fr) 380px", gap: "32px" } },
          h("div", { style: { display: "grid", gap: "16px", alignContent: "start" } }, idRow, b(280, 26, 6), b("100%", 220, 16), b(220, 26, 6), b("100%", 260, 16)),
          h("div", { style: { display: "grid", gap: "12px", alignContent: "start" } }, b("100%", 230, 16), b("100%", 200, 16), b("100%", 270, 16))));
    root.append(h("div", { class: "uk-sk-page uk-sk-page--content " + (m ? "is-mobile" : "is-desktop" + (K.railCollapsed() ? " is-rail-collapsed" : "")), "aria-hidden": "true" },
      m ? content : h("div", { class: "uk-sk-main" }, content)));
  }

  UI.register({
    id: "restaurant-f",
    screen: "restaurant",
    option: "f",
    name: "My Places",
    skeleton,
    note: "A place page centred on you: follow state and which of your lists it's in (toggle chips, New list), \"What changed since you followed\" (or since you saved it) as a dated mini timeline, the latest inspection, the thin risk bar with a ring where it was when you followed, history as a compact list with a \"You followed\" marker, a small map. Desktop: two columns. No photo, stars, prices or rankings.",
    mount(root, ctx) {
      K.css("restaurant-f", CSS);
      R.css();
      MP.css();
      const mobile = ctx.isMobile;
      // a pushed page keeps the tab of the stack it was opened from (the shell owns that)
      const app = K.app(root, ctx, { active: R.tab(ctx) || undefined });
      const main = app.main;
      main.classList.add("rf", "rd-root");
      const sheet = MP.sheet(ctx, app.el, { announce: app.announce });
      let ab = null;

      function render(p) {
        if (ab) ab.abort();
        ab = new AbortController();
        const signal = AbortSignal.any ? AbortSignal.any([ctx.signal, ab.signal]) : ab.signal;
        const rc = Object.assign({}, ctx, { signal });
        const F = R.facts(p);
        const d = F.d;
        ctx.setUrl(R.path(F));
        const backHref = ctx.href(R.tab(ctx) || "home");
        const backLabel = ctx.from && ctx.from.slot === "home-f" ? "My places" : R.tabLabel(ctx) || "Home";

        /* ---------- top + who ---------- */
        const top = mobile
          ? h("div", { class: "rf-mhead" },
            h("a", { class: "uk-ib uk-ib--plain rf-back", href: backHref, "aria-label": "Back to " + backLabel, "data-ui-back": "" }, K.icon("chevron-left")),
            h("span", { class: "rf-grow" }),
            K.iconButton({ icon: "map", label: "See " + p.name + " on the map", href: ctx.href("nearby") }),
            K.iconButton({ icon: "bell", label: "Alerts", href: ctx.href("following"), badge: rc }))
          : h("a", { class: "rf-backlink", href: backHref, "data-ui-back": "" }, K.icon("chevron-left"), h("span", null, backLabel));
        const who = h("div", { class: "rf-id" }, MP.avatar(p, "mp-av--xl"),
          h("div", { class: "rf-id__t" },
            h("h2", { class: "rf-name" }, p.name),
            h("p", { class: "rf-meta" }, [d.cuisine, d.neighborhood, K.data.distanceLabel(p) + " from you"].join(" · ")),
            h("p", { class: "rf-addr" }, h("span", null, K.icon("pin"), d.address + ", Boston, MA " + d.zip), h("span", null, "License " + d.licenseNo))),
          h("p", { class: "rf-idres" }, K.status(p.result, p.inspected), MP.bar(p.risk)));

        /* ---------- you ---------- */
        const you = h("section", { class: "rf-card rf-you" });
        function paintYou() {
          MP.keep(you, () => {
            if (!MP.signedIn()) {
              you.replaceChildren(h("h3", { class: "rf-card__t" }, "You and this place"),
                h("div", { class: "rf-you__out" },
                  h("p", null, "Sign in to follow " + p.name + " and keep it in your own lists. You'll see each new City result here, with its date, and what changed since."),
                  K.button({ label: "Sign in or create an account", variant: "primary", href: ctx.href("account"), full: mobile })));
              return;
            }
            const f = MP.followOf(p);
            const n = F.followers();
            you.replaceChildren(
              h("h3", { class: "rf-card__t" }, "You and this place"),
              h("div", { class: "rf-you__row" },
                h("span", { class: "rf-you__ic" + (f ? " is-on" : ""), "aria-hidden": "true" }, K.icon("follow", { filled: !!f })),
                h("div", null,
                  h("p", { class: "rf-you__state" }, f ? "You follow this place" : "You don't follow it yet"),
                  h("p", { class: "rf-you__line" }, f ? "Since " + fmt(f.followedAt) + " · we tell you when the City posts a new result" : "Follow to get an alert when the City posts a new result.")),
                MP.followBtn(p, { announce: app.announce, size: "md" })),
              h("div", { class: "rf-you__lists" }, h("p", { class: "rf-you__k", "aria-hidden": "true" }, "In your lists"),
                MP.membership(ctx, p, { announce: app.announce, label: "In your lists", onNew: (b) => sheet.create(b, (lid) => {
                  MP.set(lid, p, true, ctx);
                  const l = MP.list(lid);
                  if (l) app.announce("Added " + p.name + " to " + l.name + ".");
                  const c = you.querySelector('[data-fk="list-' + lid + '"]');
                  if (c) c.focus({ preventScroll: true });
                }) })),
              h("p", { class: "rf-you__count" }, n + " " + R.followerWord(n) + " follow this place · lists are private to you"));
          });
        }

        /* ---------- what changed since ---------- */
        const chg = h("section", { class: "rf-sec rf-chg" });
        function paintChanges() {
          const since = MP.since(p);
          const ch = MP.changes(p, since.date);
          const dot = () => h("span", { class: "rf-tl__dot", "aria-hidden": "true" });
          const items = ch.items.map((e) => h("li", { class: "rf-tl__i" }, dot(), h("div", { class: "rf-tl__b" }, h("p", { class: "rf-tl__k" }, MP.changeKind(e)), MP.changeLines(e))));
          if (!ch.items.length) items.push(h("li", { class: "rf-tl__i is-none" }, dot(), h("div", { class: "rf-tl__b" },
            h("p", { class: "rf-tl__k" }, "No new City inspection"), h("p", { class: "rf-tl__note" }, "Nothing new since " + fmt(since.date) + ". The latest visit on file is from " + fmt(p.inspected) + "."))));
          const thenVisit = F.d.inspections.find((v) => v.date <= since.date) || null;
          items.push(h("li", { class: "rf-tl__i is-start" }, dot(), h("div", { class: "rf-tl__b" },
            h("p", { class: "rf-tl__k" }, since.start, h("span", null, " · " + fmt(since.date))),
            h("p", { class: "rf-tl__then" }, thenVisit ? [h("span", null, "Latest result then:"), K.status(thenVisit.result, thenVisit.date, { size: "sm" })] : null,
              ch.riskThen != null ? h("span", null, "Risk estimate then: " + ch.riskThen) : null))));
          const n = ch.items.length;
          chg.replaceChildren(
            h("div", { class: "rf-sec__head" }, h("h3", { class: "rf-sec__t" }, since.title),
              h("p", { class: "rf-sec__sub" }, since.line + " · " + (n ? R.plural(ch.results, "new result") + (ch.updates ? " · " + R.plural(ch.updates, "risk update") : "") : "no changes") + " · as of " + K.data.asOfLabel)),
            h("div", { class: "rf-card" }, h("ol", { class: "rf-tl", "aria-label": since.title + ", newest first" }, items)));
        }

        /* ---------- latest inspection ---------- */
        const L = F.latest;
        const foundId = ctx.uid("found");
        const foundBtn = L.total ? h("button", { type: "button", class: "uk-link rf-found__btn", "aria-expanded": "false", "aria-controls": foundId }, h("span", null, "What the inspector found"), K.icon("chevron-down")) : null;
        const found = L.total ? h("div", { class: "rf-found", id: foundId, hidden: true }, R.groups(L, { level: 4, lines: true })) : null;
        if (foundBtn) foundBtn.addEventListener("click", () => {
          const open = found.hidden;
          found.hidden = !open;
          foundBtn.setAttribute("aria-expanded", String(open));
          if (open && !ctx.reducedMotion) found.animate([{ opacity: 0, transform: "translateY(-6px)" }, { opacity: 1, transform: "none" }], { duration: 220, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
        });
        const latest = h("section", { class: "rf-sec" },
          h("div", { class: "rf-sec__head" }, h("h3", { class: "rf-sec__t" }, "Latest City inspection"), h("p", { class: "rf-sec__sub" }, R.ago(L.date) + " · " + R.visitSummary(L))),
          h("div", { class: "rf-card rf-latest" },
            h("p", { class: "rf-latest__top" }, K.status(L.result, L.date), L.corrected ? h("span", null, R.plural(L.corrected, "violation") + " corrected during the visit") : null),
            h("p", { class: "rf-latest__line" }, R.RESULT_LINE[L.result]),
            L.total ? R.sevTiles(L.counts, "Violations at the latest visit by severity") : h("p", { class: "rd-none" }, K.icon("check"), "No violations recorded at this visit."),
            foundBtn, found));

        /* ---------- risk ---------- */
        const risk = h("section", { class: "rf-card rf-risk" });
        const howId = ctx.uid("how");
        const how = h("div", { class: "rd-how", id: howId, hidden: true },
          h("p", null, "We weigh every City inspection from the last 24 months. Recent visits count most, and critical violations count more than minor ones."),
          h("p", null, "It's our reading of the City's data, not a City grade. Kitchens with too few recent visits show no estimate."));
        const howBtn = h("button", { type: "button", class: "uk-link rd-howbtn", "aria-expanded": "false", "aria-controls": howId }, K.icon("info"), h("span", null, "How we estimate it"));
        howBtn.addEventListener("click", () => { const open = how.hidden; how.hidden = !open; howBtn.setAttribute("aria-expanded", String(open)); });
        function paintRisk() {
          const since = MP.since(p);
          const ch = MP.changes(p, since.date);
          risk.replaceChildren(h("h3", { class: "rf-card__t" }, "Risk estimate"),
            MP.gauge(p, { then: { v: ch.riskThen, label: since.kind === "year" ? "12 months ago" : since.start + ", " + fmt(since.date) } }),
            howBtn, how);
        }

        /* ---------- history ---------- */
        const hist = h("section", { class: "rf-sec rf-hist" });
        const open = new Set();
        const keyId = ctx.uid("key");
        const keyBody = h("div", { id: keyId, hidden: true }, R.key({ level: 4 }));
        const keyBtn = h("button", { type: "button", class: "uk-link", "aria-expanded": "false", "aria-controls": keyId }, K.icon("info"), h("span", null, "How to read these results"));
        keyBtn.addEventListener("click", () => { const o = keyBody.hidden; keyBody.hidden = !o; keyBtn.setAttribute("aria-expanded", String(o)); });
        const keyBox = h("div", { class: "rf-keybox" }, keyBtn, keyBody);
        function visitRow(vs) {
          const kids = [K.status(vs.result, vs.date, { size: "sm" }), h("span", { class: "rf-hist__sum" }, R.visitSummary(vs)),
            vs.reinspection ? h("span", { class: "rf-hist__tag" }, "Follow-up visit") : null];
          if (!vs.total) return h("li", null, h("div", { class: "rf-hist__row" }, kids, h("span", { class: "rf-hist__sp", "aria-hidden": "true" })));
          const bid = ctx.uid("visit");
          const isOpen = open.has(vs.date);
          const body = h("div", { class: "rf-hist__body", id: bid, hidden: !isOpen }, R.groups(vs, { level: 4 }));
          const btn = h("button", { type: "button", class: "rf-hist__row rf-hist__btn", "aria-expanded": String(isOpen), "aria-controls": bid, "data-fk": "v-" + vs.date },
            kids, h("span", { class: "rf-hist__chev", "aria-hidden": "true" }, K.icon("chevron-down")));
          btn.addEventListener("click", () => {
            const o = body.hidden;
            body.hidden = !o;
            btn.setAttribute("aria-expanded", String(o));
            if (o) open.add(vs.date); else open.delete(vs.date);
            if (o && !ctx.reducedMotion) body.animate([{ opacity: 0, transform: "translateY(-6px)" }, { opacity: 1, transform: "none" }], { duration: 220, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
          });
          return h("li", null, btn, body);
        }
        function paintHistory() {
          MP.keep(hist, () => {
            const since = MP.since(p);
            const mark = since.kind === "year" ? null : h("li", { class: "rf-hist__mark" }, h("span", null, K.icon(since.kind === "follow" ? "follow" : "list"), since.start + " · " + fmt(since.date)));
            const lis = [];
            let placed = !mark;
            F.visits.forEach((vs) => {
              if (!placed && vs.date <= since.date) { lis.push(mark); placed = true; }
              lis.push(visitRow(vs));
            });
            if (!placed) lis.push(mark);
            hist.replaceChildren(
              h("div", { class: "rf-sec__head" }, h("h3", { class: "rf-sec__t" }, "Inspection history"), h("p", { class: "rf-sec__sub" }, R.plural(F.visits.length, "visit") + " since " + fmt(F.since) + " · newest first")),
              h("div", { class: "rf-card" }, h("ul", { class: "rf-hist__list" }, lis), keyBox));
          });
        }

        /* ---------- map + about ---------- */
        const near = A.places().filter((q) => q !== p).map((q) => [q, (q.lat - p.lat) ** 2 + ((q.lng - p.lng) * 0.74) ** 2]).sort((a, b) => a[1] - b[1]).slice(0, 6).map((x) => x[0]);
        const um = M(rc, { places: [p].concat(near), label: "Map of " + p.name + " in " + d.neighborhood + " with the " + near.length + " nearest kitchens", interactive: false, fit: true, fitMax: 900, selected: p.id, here: null, onLocate: false });
        const mapCard = h("section", { class: "rf-card rf-map" }, h("h3", { class: "rf-card__t" }, "Where it is"),
          h("div", { class: "rf-map__box" }, um.el),
          h("p", { class: "rf-map__note" }, "The larger pin is " + p.name + "; the others are the " + near.length + " nearest kitchens."),
          h("p", { class: "rf-map__addr" }, K.icon("pin"), d.address + ", Boston, MA " + d.zip),
          K.textLink({ label: "Open in Nearby", href: ctx.href("nearby"), sr: "to see the kitchens around " + p.name }));
        const about = h("section", { class: "rf-sec" },
          h("div", { class: "rf-sec__head" }, h("h3", { class: "rf-sec__t" }, "About this license")),
          h("div", { class: "rf-card rf-about" }, R.about(rc, F), R.chain(rc, F, { level: 4 })));

        const paintAll = () => { paintYou(); paintChanges(); paintRisk(); paintHistory(); };
        paintAll();
        if (mobile) main.replaceChildren(top, who, you, chg, latest, risk, hist, mapCard, about, K.credit());
        else {
          const aside = h("aside", { class: "rf-aside", "aria-label": K.label(ctx, "You, risk estimate and map") }, you, risk, mapCard);
          main.replaceChildren(top, h("div", { class: "rf-grid" }, h("div", { class: "rf-col" }, who, chg, latest, hist, about, K.credit()), aside));
          // the right column sticks only while it fits under the top bar
          const fit = () => aside.classList.toggle("is-static", aside.offsetHeight > ctx.scroller.clientHeight - 64 - 32);
          const ro = new ResizeObserver(fit);
          ro.observe(aside);
          signal.addEventListener("abort", () => ro.disconnect());
        }
        // shared state: follows (any screen), your lists and the preview (either frame)
        A.on("follows", paintAll, signal);
        MP.on(paintAll, signal);
        MP.onAccount(paintAll, signal);
      }

      render(A.current);
      A.on("open", () => { ctx.scroller.scrollTop = 0; render(A.current); }, ctx.signal);
      return { destroy() { if (ab) ab.abort(); } };
    },
  });
})();
