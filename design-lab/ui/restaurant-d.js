/* Restaurant · D Timeline rows. A reservation-app venue page (Resy patterns) in SafePlate terms: a compact header
   (name, neighborhood · cuisine · distance, address, Follow), then the inspection timeline as the main column:
   every City visit as a dated slot across the top, grouped under its year, newest first (tabs: arrows move, one
   tab stop); the selected visit (accent mark + ink ring) shows its result, what changed since the visit before and
   its violations grouped Critical / Major / Minor in plain language, with Older / Newer buttons. Desktop: a small
   map, the risk estimate and the facts on file beside it. Phone: stacked, the slot row sticks under the status bar.
   A slot tapped on Home D opens here on that visit (ctx.params.visit). Content from UI.rd (restaurant-parts.js);
   chrome, slot and type from UI.dt (ui/home-d.js). */
(function () {
  "use strict";
  const K = UI.kit, R = UI.rd, D = UI.dt, M = UI.map;
  if (!K || !R || !D || !M) { console.error("[ui] restaurant-d.js needs ui/kit.js, ui/restaurant-parts.js, ui/map.js and ui/home-d.js (UI.dt)"); return; }
  const h = K.h;
  const A = LAB.app;

  const CSS = `
.uk-app.hd.is-desktop .hdv{max-width:1200px;margin:0 auto;padding:20px 48px 48px}
.uk-app.hd.is-mobile .hdv{padding-bottom:calc(var(--ui-tabs-h) + var(--ui-safe-bottom) + 32px)}
.hdv-back{display:inline-flex;align-items:center;gap:4px;min-height:44px;margin-left:-8px;padding:0 10px 0 6px;border-radius:999px;color:var(--ui-text);font-size:14px;font-weight:500;text-decoration:none}
.hdv-back .lab-icon{width:18px;height:18px}
.hdv-back:hover{background:var(--ui-tint)}
.hdv-head{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:16px 40px;padding:8px 0 28px;border-bottom:1px solid var(--ui-line)}
.hdv-id{display:grid;gap:4px;min-width:0}
.uk-app.hd .hdv-name{margin:0;font-size:44px;line-height:50px;font-weight:300;letter-spacing:-.03em;overflow-wrap:anywhere}
.hdv-meta{margin-top:4px;font-size:16px;line-height:24px}
.hdv-addr{color:var(--ui-muted);font-size:14px;line-height:20px}
.hdv-act{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px}
.hdv-cols{display:grid;grid-template-columns:minmax(0,1fr) 352px;gap:56px;align-items:start;margin-top:32px}
.hdv-main{min-width:0}
.hdv-sechead{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:4px 16px}
.uk-app.hd .hdv-sec__t{margin:0;font-size:22px;line-height:28px;font-weight:400;letter-spacing:-.015em}
.hdv-sec__sub{color:var(--ui-muted);font-size:14px;line-height:20px}
/* the timeline: year groups of visit slots; sticky under the top bar (desktop) or the status bar (phone) */
.hdv-tl{position:sticky;z-index:8;top:var(--ui-top-h);margin:10px -8px 0;padding:6px 8px 8px;background:var(--hd-ground);border-bottom:1px solid var(--ui-line)}
.hdv-tl__list{position:relative;display:flex;gap:22px;overflow-x:auto;overflow-y:hidden;overscroll-behavior-x:contain;scrollbar-width:none;padding:6px 6px 14px}
.hdv-tl__list::-webkit-scrollbar{display:none}
.hdv-tl__g{display:grid;gap:8px;flex:none}
.hdv-tl__y{display:flex;align-items:center;gap:8px;font-size:12px;line-height:16px;font-weight:600;letter-spacing:.07em;color:var(--ui-muted);font-variant-numeric:tabular-nums}
.hdv-tl__y::after{content:"";flex:1 1 auto;min-width:12px;height:1px;background:var(--ui-line-strong)}
.hdv-tl__chips{display:flex;gap:8px}
.hdv-tl .hd-slot{min-width:96px}
.hdv-panel{padding-top:28px;outline-offset:6px;border-radius:4px}
.hdv-v__head{display:grid;gap:8px;justify-items:start;padding-bottom:22px;border-bottom:1px solid var(--ui-line)}
.uk-app.hd .hdv-v__date{margin:0;font-size:30px;line-height:36px;font-weight:300;letter-spacing:-.02em}
.hdv-v__line{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px}
.hdv-v__line .uk-status{font-size:14px}
.hdv-v__sum{font-size:15px;line-height:22px;font-weight:600}
.hdv-v__what{color:var(--ui-muted);font-size:14px;line-height:20px;max-width:62ch}
.hdv-sev{list-style:none;margin:6px 0 0;padding:0;display:flex;flex-wrap:wrap;gap:6px 22px}
.hdv-sev li{display:inline-flex;align-items:center;gap:8px;font-size:14px;line-height:20px}
.hdv-sev b{font-weight:600;font-variant-numeric:tabular-nums}
.hdv-sev li.is-zero{color:var(--ui-muted)}
.hdv-v__chg{display:flex;align-items:center;gap:8px;margin-top:2px;font-size:13px;line-height:18px;color:var(--ui-muted)}
.hdv-v__chg .lab-icon{width:16px;height:16px;flex:none;color:var(--ui-text)}
.hdv-v__body{padding-top:22px}
.hdv-v__body .rd-group__h{font-size:15px;line-height:22px;font-weight:600}
.hdv-v__body .rd-groups{gap:28px}
.hdv-v__nav{display:flex;justify-content:space-between;gap:12px;margin-top:28px;padding-top:20px;border-top:1px solid var(--ui-line)}
/* aside: no cards, sections divided by hairlines */
.hdv-aside{display:grid;--rd-ring:var(--hd-ground)}
.hdv-as{display:grid;gap:12px;padding:22px 0;border-top:1px solid var(--ui-line)}
.hdv-as:first-child{padding-top:0;border-top:0}
.uk-app.hd .hdv-as h3,.uk-app.hd .hdv-aside .rd-risk__t{margin:0;font-size:12px;line-height:16px;font-weight:600;letter-spacing:.07em;text-transform:uppercase;color:var(--ui-muted)}
.hdv-map{position:relative;height:196px;border-radius:12px;overflow:hidden;border:1px solid var(--ui-line)}
.hdv-map .um{position:absolute;inset:0}
.hdv-where{font-size:14px;line-height:20px}
.hdv-where b{display:block;font-weight:600}
.hdv-as .uk-link{justify-self:start;margin-left:-4px}
.hdv-aside .rd-risk__num b{font-weight:300;font-size:44px}
.hdv-aside .rd-about{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
.hdv-key summary{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:44px;cursor:pointer;list-style:none;font-size:14px;font-weight:600}
.hdv-key summary::-webkit-details-marker{display:none}
.hdv-key summary .lab-icon{width:18px;height:18px;transition:transform var(--ui-dur-ui)}
.hdv-key[open] summary .lab-icon{transform:rotate(180deg)}
.hdv-key .rd-key{padding-top:6px}
/* phone */
.uk-app.is-mobile .hdv-mhead{margin-left:-6px}
.uk-app.is-mobile .hdv-head{display:grid;padding:4px 0 22px;gap:14px}
.uk-app.hd.is-mobile .hdv-name{font-size:30px;line-height:36px}
.uk-app.is-mobile .hdv-meta{font-size:15px;line-height:22px}
.uk-app.is-mobile .hdv-act{display:grid;grid-template-columns:minmax(0,1fr);justify-items:center;gap:8px}
.hdv-facts{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}
.uk-app.is-mobile .hdv-cols{display:block;margin-top:24px}
.uk-app.is-mobile .hdv-tl{top:var(--ui-safe-top);margin:8px calc(-1 * var(--ui-gutter)) 0;padding:4px calc(var(--ui-gutter) - 6px) 6px}
.uk-app.is-mobile .hdv-tl__list{gap:18px}
.uk-app.is-mobile .hdv-tl .hd-slot{min-width:90px}
.uk-app.is-mobile .hdv-panel{padding-top:22px}
.uk-app.hd.is-mobile .hdv-v__date{font-size:24px;line-height:30px}
.uk-app.is-mobile .hdv-v__nav .uk-btn{padding:0 12px}
.uk-app.is-mobile .hdv-aside{margin-top:32px;padding-top:24px;border-top:1px solid var(--ui-line)}
.uk-app.is-mobile .hdv-aside .rd-about{grid-template-columns:minmax(0,1fr)}
/* skeleton */
.hdv-sk{display:grid;gap:10px;align-content:start;max-width:1200px;margin:0 auto;padding:20px 48px}
.hdv-sk-head{display:flex;justify-content:space-between;align-items:flex-end;gap:24px;padding:8px 0 28px;border-bottom:1px solid var(--ui-line)}
.hdv-sk-id{display:grid;gap:10px;min-width:0;flex:1 1 auto}
.hdv-sk-cols{display:grid;grid-template-columns:minmax(0,1fr) 352px;gap:56px;margin-top:22px}
.hdv-sk-col{display:grid;gap:12px;align-content:start}
.hdv-sk-slots{display:flex;gap:8px;overflow:hidden;padding:6px 0 10px}
.hdv-sk-name{margin:0;font-family:'Chivo',var(--font-body);font-size:44px;line-height:50px;font-weight:300;letter-spacing:-.03em;color:var(--ui-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hd-sk.is-mobile .hdv-sk-name{font-size:30px;line-height:36px}
`;

  const changeLine = (vs, pv) => {
    if (!pv) return "The first visit on file.";
    const d = vs.total - pv.total, when = " than the visit before (" + D.short(pv.date, true) + ")";
    if (d < 0) return R.plural(-d, "fewer violation", "fewer violations") + when + ".";
    if (d > 0) return R.plural(d, "more violation", "more violations") + when + ".";
    return "The same number of violations as the visit before (" + D.short(pv.date, true) + ").";
  };

  function skeleton(root, ctx) {
    D.css();
    K.css("restaurant-d", CSS);
    const m = ctx.isMobile, b = D.sk;
    const p = A.current;
    const name = p ? h("p", { class: "hdv-sk-name" }, p.name) : b(m ? "70%" : 420, m ? 34 : 48, 8);
    const slots = h("div", { class: "hdv-sk-slots" }, Array.from({ length: m ? 4 : 6 }, () => b(96, 52, 8)));
    const panel = [b(110, 12, 6), b(m ? "70%" : 300, m ? 28 : 34, 8), b(m ? "86%" : 380, 28, 999), b("80%", 14, 6), b("100%", 1, 0), b(140, 18, 6), b("92%", 16, 6), b("70%", 13, 6), b("88%", 16, 6), b("60%", 13, 6)];
    if (m) {
      root.append(h("div", { class: "uk-sk-page hd-sk is-mobile" },
        h("div", { class: "hd-sk-mhead" }, b(36, 36, 999), b(36, 36, 999)),
        h("div", { class: "hd-sk-pad" }, name, b("72%", 16, 6), b("58%", 14, 6), b(150, 30, 999), b("100%", 48, 999), b(130, 22, 6, "hd-sk-gap"), slots, panel)));
      return;
    }
    root.append(h("div", { class: "uk-sk-page hd-sk is-desktop" }, h("div", { class: "hdv-sk" },
      b(130, 18, 6),
      h("div", { class: "hdv-sk-head" }, h("div", { class: "hdv-sk-id" }, name, b(320, 16, 6), b(260, 14, 6)), b(140, 44, 999)),
      h("div", { class: "hdv-sk-cols" },
        h("div", { class: "hdv-sk-col" }, b(220, 24, 6), slots, panel),
        h("div", { class: "hdv-sk-col" }, b(80, 12, 6), b("100%", 196, 12), b("70%", 14, 6), b("100%", 1, 0), b(120, 12, 6), b(150, 46, 8), b("100%", 10, 5), b("80%", 14, 6))))));
  }

  UI.register({
    id: "restaurant-d",
    screen: "restaurant",
    option: "d",
    name: "Timeline rows",
    skeleton,
    note: "Reservation-app venue page (Resy): a compact header (name, neighborhood · cuisine, address, Follow), then the inspection timeline as the main column: every City visit as a dated slot under its year, newest first; the selected visit shows its result, what changed since the visit before and its violations grouped Critical / Major / Minor in plain language, with Older / Newer. Desktop: a small map, the risk estimate and the facts beside it; phone: stacked, with the slot row sticky. A slot tapped on Home D opens here on that visit.",
    mount(root, ctx) {
      D.css();
      K.css("restaurant-d", CSS);
      R.css();
      const mobile = ctx.isMobile;
      if (mobile) ctx.statusBar("overlay");
      // a pushed page keeps the tab of the stack it was opened from (the shell owns that); never hard-code one here
      const app = D.app(root, ctx, { active: R.tab(ctx) || undefined });
      const main = app.main;
      main.classList.add("hdv", "rd-root");
      let ab = null, firstRender = true, ro = null;

      function render(p) {
        if (ab) ab.abort();
        ab = new AbortController();
        const signal = AbortSignal.any ? AbortSignal.any([ctx.signal, ab.signal]) : ab.signal;
        const rc = Object.assign({}, ctx, { signal });
        const F = R.facts(p);
        const d = F.d;
        const n = F.visits.length;
        ctx.setUrl(R.path(F));
        const announce = app.announce;
        let sel = 0;
        if (firstRender && ctx.params && ctx.params.visit) {
          const i = F.visits.findIndex((v) => v.date === ctx.params.visit);
          if (i > 0) sel = i;
        }
        firstRender = false;

        /* ---------- header ---------- */
        const tab = R.tab(ctx) || "home";
        const backHref = ctx.href(tab);
        const back = mobile
          ? h("div", { class: "hdv-mhead" }, K.mobileHeader(ctx, { back: { href: backHref, label: "Back" } }))
          : h("a", { class: "hdv-back", href: backHref, "data-ui-back": "" }, K.icon("chevron-left"), h("span", null, "Back to " + (R.tabLabel(ctx) || "Home")));
        const head = h("header", { class: "hdv-head" },
          h("div", { class: "hdv-id" },
            h("h2", { class: "hdv-name" }, p.name),
            h("p", { class: "hdv-meta" }, [d.neighborhood, d.cuisine, K.data.distanceLabel(p) + " from you"].join(" · ")),
            h("p", { class: "hdv-addr" }, d.address + ", Boston, MA " + d.zip + " · License " + d.licenseNo),
            mobile ? h("div", { class: "hdv-facts" }, K.risk(p.risk, { size: "md", band: true })) : null),
          h("div", { class: "hdv-act" }, R.follow(rc, p, { announce, size: mobile ? "lg" : "md", full: mobile }), R.followers(rc, F, { suffix: mobile ? " · alerts when a new result comes in" : "" })));

        /* ---------- timeline: visit slots (tabs) grouped by year ---------- */
        const panelId = ctx.uid("visit");
        const tabs = F.visits.map((vs, i) => {
          const b = D.slot(rc, p, vs, {
            tag: "button", year: false,
            sr: (i === 0 ? ", latest visit" : "") + (vs.reinspection ? ", follow-up visit" : ""),
            attrs: { role: "tab", id: ctx.uid("tab"), "aria-controls": panelId, "aria-selected": "false", tabindex: "-1" },
          });
          b.addEventListener("click", () => select(i, { user: true }));
          b.addEventListener("keydown", (e) => {
            let j = -1;
            if (e.key === "ArrowRight") j = Math.min(n - 1, i + 1);
            else if (e.key === "ArrowLeft") j = Math.max(0, i - 1);
            else if (e.key === "Home") j = 0;
            else if (e.key === "End") j = n - 1;
            if (j < 0) return;
            e.preventDefault();
            select(j, { user: true, focus: true });
          });
          return b;
        });
        const groups = [];
        F.visits.forEach((vs, i) => {
          let g = groups[groups.length - 1];
          if (!g || g.y !== vs.year) groups.push((g = { y: vs.year, items: [] }));
          g.items.push(tabs[i]);
        });
        const tablist = h("div", { class: "hdv-tl__list", role: "tablist", "aria-label": "City inspections of " + p.name + ", newest first" },
          groups.map((g) => h("div", { class: "hdv-tl__g", role: "none" }, h("span", { class: "hdv-tl__y", "aria-hidden": "true" }, String(g.y)), h("div", { class: "hdv-tl__chips", role: "none" }, g.items))));
        const tl = h("div", { class: "hdv-tl" }, tablist);
        const panel = h("div", { class: "hdv-panel", role: "tabpanel", id: panelId, tabindex: "0" });
        const timeline = h("section", { class: "hdv-main" },
          h("div", { class: "hdv-sechead" }, h("h3", { class: "hdv-sec__t" }, "Inspection timeline"),
            h("p", { class: "hdv-sec__sub" }, R.plural(n, "City visit") + " since " + K.formatDate(F.since) + " · newest first")),
          tl, panel);

        function visitBody(vs) {
          const kick = vs.i === 0 ? "Latest visit · " + R.ago(vs.date) : vs.reinspection ? "Follow-up visit · " + vs.gap + " days after a fail" : "Visit " + (n - vs.i) + " of " + n + " · " + R.ago(vs.date);
          const sum = R.visitSummary(vs) + (vs.corrected ? " · " + vs.corrected + " corrected during the visit" : "");
          const pv = F.visits[vs.i + 1] || null;
          const older = pv ? K.button({ label: "Older visit", icon: "chevron-left", variant: "secondary", size: "sm", srLabel: D.long(pv.date), onClick: () => select(vs.i + 1, { user: true, focus: true }) }) : h("span");
          const nv = F.visits[vs.i - 1] || null;
          const newer = nv ? K.button({ label: "Newer visit", iconEnd: "chevron-right", variant: "secondary", size: "sm", srLabel: D.long(nv.date), onClick: () => select(vs.i - 1, { user: true, focus: true }) }) : h("span");
          return [
            h("div", { class: "hdv-v__head" },
              h("p", { class: "hd-cap" }, kick),
              h("h4", { class: "hdv-v__date" }, D.long(vs.date)),
              h("div", { class: "hdv-v__line" }, K.status(vs.result, vs.date), h("span", { class: "hdv-v__sum" }, sum)),
              h("p", { class: "hdv-v__what" }, R.RESULT_LINE[vs.result]),
              vs.total ? h("ul", { class: "hdv-sev", "aria-label": "Violations at this visit by severity" }, R.SEV.map((s) => h("li", { class: vs.counts[s] ? null : "is-zero" }, R.sevGlyph(s), h("span", null, A.SEVERITY[s]), h("b", null, String(vs.counts[s]))))) : null,
              h("p", { class: "hdv-v__chg" }, K.icon("history"), changeLine(vs, pv))),
            h("div", { class: "hdv-v__body" }, R.groups(vs, { level: 5, lines: true })),
            n > 1 ? h("div", { class: "hdv-v__nav" }, older, newer) : null,
          ].filter(Boolean);
        }

        const stickyTop = () => (mobile ? parseFloat(getComputedStyle(app.el).getPropertyValue("--ui-safe-top")) || 44 : 64);
        function revealTab(t, smooth) {
          const L = tablist, x = t.offsetLeft, w = t.offsetWidth;
          let to = null;
          if (x < L.scrollLeft + 8) to = Math.max(0, x - 28);
          else if (x + w > L.scrollLeft + L.clientWidth - 8) to = x + w - L.clientWidth + 28;
          if (to != null) L.scrollTo({ left: to, behavior: smooth && !ctx.reducedMotion ? "smooth" : "auto" });
        }
        function select(i, o) {
          o = o || {};
          sel = i;
          tabs.forEach((t, j) => { t.setAttribute("aria-selected", String(j === i)); t.tabIndex = j === i ? 0 : -1; });
          panel.setAttribute("aria-labelledby", tabs[i].id);
          panel.replaceChildren(...visitBody(F.visits[i]));
          if (o.focus) tabs[i].focus({ preventScroll: true });
          revealTab(tabs[i], o.user);
          if (!o.user) return;
          // reading further down a long visit: bring the new visit's top back under the sticky slot row
          const off = stickyTop() + tl.offsetHeight + 8;
          if (R.topOf(ctx, panel) - off < ctx.scroller.scrollTop - 1) R.scrollTo(ctx, panel, off);
          if (!ctx.reducedMotion) ctx.add(() => gsap.fromTo(panel, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.22, ease: "power2.out", clearProps: "transform,opacity" }));
          announce(D.long(F.visits[i].date) + ": " + R.RESULT_WORD[F.visits[i].result] + ", " + R.visitSummary(F.visits[i]).toLowerCase());
        }

        /* ---------- aside: map, risk, facts, key ---------- */
        const map = M(rc, { places: [p], here: null, interactive: false, fitMax: 600, label: "Map: " + p.name + ", " + d.address + ", " + d.neighborhood });
        signal.addEventListener("abort", () => map.destroy());
        const row = (k, v) => h("div", null, h("dt", null, k), h("dd", null, v));
        const keyBox = h("details", { class: "hdv-key" }, h("summary", null, h("span", null, "How to read a result"), K.icon("chevron-down")), R.key({ level: 4 }));
        const chain = R.chain(rc, F, { level: 4 });
        const aside = h(mobile ? "div" : "aside", { class: "hdv-aside", "aria-label": mobile ? null : K.label(ctx, "About " + p.name) },
          h("div", { class: "hdv-as" }, h("h3", null, "Where"),
            h("div", { class: "hdv-map" }, map.el),
            h("p", { class: "hdv-where" }, h("b", null, d.address), "Boston, MA " + d.zip + " · " + d.neighborhood),
            K.textLink({ label: "See it on the Nearby map", href: ctx.href("nearby"), icon: "map" })),
          h("div", { class: "hdv-as" }, R.risk(rc, F, { level: 3, size: "sm" })),
          h("div", { class: "hdv-as" }, h("h3", null, "On file"),
            h("dl", { class: "rd-about" },
              row("License", d.licenseNo + " · " + d.licenseStatus),
              row("Category", d.licenseCategory),
              row("City inspections", R.plural(n, "visit") + " since " + K.formatDate(F.since)),
              row("Followers", R.followers(rc, F, { word: "person", suffix: " following" })))),
          chain ? h("div", { class: "hdv-as" }, chain) : null,
          h("div", { class: "hdv-as" }, keyBox));

        main.replaceChildren(back, head, h("div", { class: "hdv-cols" }, timeline, aside), K.credit());
        select(sel, { user: false });

        // keyboard focus never hides under the sticky slot row (WCAG 2.4.11)
        if (ro) ro.disconnect();
        const pad = () => { ctx.scroller.style.scrollPaddingTop = stickyTop() + tl.offsetHeight + 16 + "px"; };
        ro = new ResizeObserver(pad);
        ro.observe(tl);
        requestAnimationFrame(() => revealTab(tabs[sel], false));
      }

      render(A.current);
      A.on("open", () => { ctx.scroller.scrollTop = 0; render(A.current); }, ctx.signal);
      return { destroy() { if (ab) ab.abort(); if (ro) ro.disconnect(); ctx.scroller.style.removeProperty("scroll-padding-top"); } };
    },
  });
})();
