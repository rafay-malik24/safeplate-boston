/* Restaurant · A Store page. The food-delivery store page in SafePlate terms: a wide photo, a rounded
   info card overlapping it (name, cuisine · neighborhood · distance, address, license, the dated result
   sticker and the risk estimate), a sticky anchor nav (Overview · Inspections · Violations · Compare)
   over stacked sections. Desktop: left rail + top bar, and a sticky right panel where a store page keeps
   its cart: the latest City result, SafePlate's risk estimate and Follow. Phone: full-width photo under
   the status bar, a centred sheet-style card, and a compact header (back, name, Follow) once the photo
   scrolls away. Content and data from UI.rd (ui/restaurant-parts.js). */
(function () {
  "use strict";
  const K = UI.kit, R = UI.rd;
  if (!K || !R) { console.error("[ui] restaurant-a.js needs ui/kit.js and ui/restaurant-parts.js"); return; }
  const h = K.h;
  const A = LAB.app;
  const SECTIONS = [
    { id: "overview", label: "Overview" },
    { id: "inspections", label: "Inspections" },
    { id: "violations", label: "Violations" },
    { id: "compare", label: "Compare" },
  ];

  const CSS = `
.ra{--ra-tabs-h:52px}
.uk-app.is-desktop .ra{padding-top:var(--ui-s4)}
.ra-crumbs ol{list-style:none;margin:0 0 var(--ui-s3);padding:0;display:flex;flex-wrap:wrap;align-items:center;gap:2px 6px;font-size:var(--ui-fs-sm);line-height:20px;color:var(--ui-muted)}
.ra-crumbs li{display:inline-flex;align-items:center;gap:6px}
.ra-crumbs a{display:inline-flex;align-items:center;min-height:44px;color:var(--ui-text);font-weight:600;text-decoration:none}
.ra-crumbs a:hover{text-decoration:underline;text-underline-offset:3px}
.ra-crumbs .lab-icon{width:14px;height:14px}
.ra-hero{position:relative;height:300px;border-radius:var(--ui-r-lg);overflow:hidden;background:var(--ui-surface-2)}
.ra-hero img{display:block;width:100%;height:100%;object-fit:cover}
.ra-hero::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgb(0 0 0/.28) 0,rgb(0 0 0/0) 32%,rgb(0 0 0/0) 70%,rgb(0 0 0/.16))}
.uk-app.is-desktop .ra-hero::after{background:linear-gradient(180deg,rgb(0 0 0/0) 55%,rgb(0 0 0/.16))}
.uk-app.is-mobile .ra-hero::after{background:linear-gradient(180deg,rgb(0 0 0/.5) 0,rgb(0 0 0/.22) 64px,rgb(0 0 0/0) 128px)}
.ra-hero__cap{position:absolute;z-index:2;right:12px;bottom:12px;padding:2px 8px;border-radius:6px;background:color-mix(in srgb,var(--ui-surface) 86%,transparent);color:var(--ui-text);font-size:12px;line-height:16px}
.uk-app.is-desktop .ra-hero__cap{bottom:auto;top:12px}
.uk-app.is-mobile .ra-hero__cap{bottom:40px}
.ra-hero__end{display:flex;gap:8px}
.ra-hero__btns{position:absolute;z-index:2;top:calc(var(--ui-safe-top) + 6px);left:12px;right:12px;display:flex;justify-content:space-between}
.ra-layout{position:relative;z-index:1;display:grid;grid-template-columns:minmax(0,1fr) 360px;gap:0 var(--ui-s6);align-items:start;margin-top:-104px;padding-inline:var(--ui-s6)}
.ra-col{min-width:0}
.ra-card{display:grid;grid-template-columns:auto minmax(0,1fr);gap:6px 20px;align-items:start;padding:var(--ui-s6) 28px;border-radius:var(--ui-r-lg);background:var(--ui-surface);border:1px solid var(--ui-line);box-shadow:var(--ui-shadow-1)}
.ra-logo{display:grid;place-items:center;width:80px;height:80px;border-radius:50%;background:var(--ui-surface-2);box-shadow:0 0 0 4px var(--ui-surface)}
.ra-logo .lab-icon{width:34px;height:34px}
.ra-id{display:grid;gap:4px;min-width:0}
.ra-name{margin:0;font-size:var(--ui-fs-3xl);line-height:var(--ui-lh-3xl);overflow-wrap:anywhere}
.ra-meta{font-size:var(--ui-fs-md);line-height:22px;font-weight:500}
.ra-addr{display:flex;flex-wrap:wrap;align-items:center;gap:2px 10px;color:var(--ui-muted);font-size:var(--ui-fs-sm);line-height:20px}
.ra-addr>span{display:inline-flex;align-items:center;gap:6px}
.ra-addr .lab-icon{width:16px;height:16px;color:var(--ui-text)}
.ra-facts{display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px;margin-top:10px}
.uk-app.is-desktop .ra-facts{margin-top:8px}
.ra-facts__f{display:inline-flex;align-items:center;gap:6px;margin-left:4px}
.ra-facts__f .lab-icon{width:18px;height:18px}
.ra-facts .uk-status{font-size:14px}
.ra-tabs{position:sticky;z-index:6;top:var(--ui-top-h);margin-top:var(--ui-s4);background:var(--ui-bg);border-bottom:1px solid var(--ui-line)}
.ra-tabs__list{list-style:none;margin:0;padding:0;display:flex;gap:2px;overflow-x:auto;scrollbar-width:none}
.ra-tabs__list::-webkit-scrollbar{display:none}
.ra-tab{--pad:14px;position:relative;display:inline-flex;align-items:center;height:var(--ra-tabs-h);padding:0 var(--pad);color:var(--ui-muted);font-size:var(--ui-fs-md);font-weight:700;text-decoration:none;white-space:nowrap;transition:color var(--ui-dur-press)}
.ra-tab:hover{color:var(--ui-text)}
.ra-tab::after{content:"";position:absolute;left:var(--pad);right:var(--pad);bottom:-1px;height:3px;border-radius:3px 3px 0 0;background:var(--ui-primary);transform:scaleX(0);transition:transform var(--ui-dur-ui) var(--ui-ease)}
.ra-tab[aria-current="true"]{color:var(--ui-text)}
.ra-tab[aria-current="true"]::after{transform:scaleX(1)}
.ra-tab:focus-visible{outline-offset:-3px;border-radius:var(--ui-r-sm)}
.ra-sec{padding-top:var(--ui-s8)}
.ra-sec__head{display:grid;gap:2px;margin-bottom:var(--ui-s3)}
.ra-sec__t{margin:0;font-size:var(--ui-fs-xl);line-height:var(--ui-lh-xl)}
.ra-sec__sub{color:var(--ui-muted);font-size:var(--ui-fs-sm);line-height:20px}
.ra-stack{display:grid;gap:var(--ui-s4)}
.ra-latest{display:grid;gap:var(--ui-s3);justify-items:start}
.ra-latest .uk-status{font-size:16px}
.ra-latest .rd-sevtiles{width:100%}
.ra-when{font-size:var(--ui-fs-sm);line-height:20px;color:var(--ui-muted)}
.ra-when b{color:var(--ui-text);font-weight:600}
.ra-found{display:grid;gap:var(--ui-s4)}
.ra-found .rd-card__head{margin-bottom:0}
.ra-about{display:grid;gap:var(--ui-s5)}
.ra-about .rd-chain{padding-top:var(--ui-s5);border-top:1px solid var(--ui-line)}
.ra-keybox{margin-top:var(--ui-s2);border-top:1px solid var(--ui-line)}
.ra-keybox>.rd-key{padding:var(--ui-s2) 0 var(--ui-s1)}
.ra-vgroup+.ra-vgroup{margin-top:var(--ui-s6);padding-top:var(--ui-s5);border-top:1px solid var(--ui-line)}
.ra-vgroup .rd-group__h{font-size:var(--ui-fs-md);line-height:22px}
.ra-aside{position:sticky;top:calc(var(--ui-top-h) + var(--ui-s6));display:grid;gap:var(--ui-s3)}
.ra-panel{padding:0;box-shadow:var(--ui-shadow-1)}
.ra-panel__sec{display:grid;gap:var(--ui-s3);padding:18px 22px}
.ra-panel__sec+.ra-panel__sec{border-top:1px solid var(--ui-line)}
.ra-panel .ra-latest .uk-status{font-size:15px}
.ra-panel__t{margin:0;font-size:var(--ui-fs-lg);line-height:var(--ui-lh-lg)}
.ra-panel__note{color:var(--ui-muted);font-size:13px;line-height:18px;text-align:center}
.ra-aside__credit{padding:0 var(--ui-s2);color:var(--ui-muted);font-size:12px;line-height:16px}
.ra-bar{position:fixed;z-index:25;top:0;left:0;right:0;display:flex;align-items:center;gap:4px;height:calc(var(--ui-safe-top) + 56px);padding:var(--ui-safe-top) 8px 0 4px;background:var(--ui-surface);border-bottom:1px solid var(--ui-line);opacity:0;transform:translateY(-6px);visibility:hidden;transition:opacity var(--ui-dur-ui),transform var(--ui-dur-ui) var(--ui-ease),visibility 0s linear var(--ui-dur-ui)}
.ra-bar.is-on{opacity:1;transform:none;visibility:visible;transition:opacity var(--ui-dur-ui),transform var(--ui-dur-ui) var(--ui-ease)}
.ra-bar__name{flex:1 1 auto;min-width:0;font-weight:700;font-size:var(--ui-fs-md);line-height:22px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
/* phone */
.uk-app.is-mobile .ra-hero{height:252px;margin-inline:calc(-1 * var(--ui-gutter));border-radius:0}
.uk-app.is-mobile .ra-layout{display:block;margin:0;padding:0}
.uk-app.is-mobile .ra-card{position:relative;grid-template-columns:minmax(0,1fr);justify-items:center;gap:4px;margin:-28px calc(-1 * var(--ui-gutter)) 0;padding:48px var(--ui-gutter) var(--ui-s5);border:0;border-bottom:1px solid var(--ui-line);border-radius:var(--ui-r-xl) var(--ui-r-xl) 0 0;box-shadow:none;text-align:center}
.uk-app.is-mobile .ra-logo{position:absolute;top:-36px;left:50%;width:72px;height:72px;margin-left:-36px}
.uk-app.is-mobile .ra-logo .lab-icon{width:30px;height:30px}
.uk-app.is-mobile .ra-id{justify-items:center}
.uk-app.is-mobile .ra-name{font-size:var(--ui-fs-2xl);line-height:var(--ui-lh-2xl)}
.uk-app.is-mobile .ra-addr,.uk-app.is-mobile .ra-facts{justify-content:center}
.uk-app.is-mobile .ra-facts .uk-status{font-size:13px}
.ra-mfollow{display:grid;justify-items:center;gap:6px;width:100%;margin-top:var(--ui-s4)}
.uk-app.is-mobile .ra-tabs{top:calc(var(--ui-safe-top) + 56px);margin:0 calc(-1 * var(--ui-gutter));padding:0 calc(var(--ui-gutter) - 9px);--ra-tabs-h:48px}
.uk-app.is-mobile .ra-tab{--pad:9px;font-size:var(--ui-fs-sm)}
.uk-app.is-mobile .ra-sec{padding-top:var(--ui-s6)}
.uk-app.is-mobile .ra-sec__t{font-size:var(--ui-fs-xl)}
`;

  UI.register({
    id: "restaurant-a",
    screen: "restaurant",
    option: "a",
    name: "Store page",
    note: "Food-delivery store page: wide photo with a rounded info card over it, a sticky Overview · Inspections · Violations · Compare nav, sections stacked. Desktop keeps the latest result, risk estimate and Follow in a sticky right panel (where a store keeps its cart); the phone gets a compact header with the name and Follow once the photo scrolls away.",
    mount(root, ctx) {
      K.css("restaurant-a", CSS);
      R.css();
      const mobile = ctx.isMobile;
      if (mobile) ctx.statusBar("overlay-light");
      // a pushed page keeps the tab of the stack it was opened from (the shell owns that); never hard-code one here
      const app = K.app(root, ctx, { active: R.tab(ctx) || undefined });
      const main = app.main;
      main.classList.add("ra", "rd-root");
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
        const ids = {};
        SECTIONS.forEach((s) => { ids[s.id] = ctx.uid("ra-" + s.id); });

        /* ---------- hero + identity card ---------- */
        const backHref = ctx.href(R.tab(ctx) || "home");
        // cuisine imagery only beside a pass; any other result gets a neutral room or kitchen detail. Captioned either way.
        const hero = h("div", { class: "ra-hero" }, K.photo(R.heroPhotoId(p), { sizes: mobile ? "390px" : "1140px", eager: true }),
          h("p", { class: "ra-hero__cap" }, mobile ? "Stock photo" : "Stock photo, not this kitchen"),
          mobile ? h("div", { class: "ra-hero__btns" },
            h("a", { class: "uk-ib uk-ib--surface", href: backHref, "aria-label": "Back", "data-ui-back": "true" }, K.icon("chevron-left")),
            h("span", { class: "ra-hero__end" },
              h("a", { class: "uk-ib uk-ib--surface", href: ctx.href("nearby"), "aria-label": "View " + p.name + " on the map" }, K.icon("map")),
              h("a", { class: "uk-ib uk-ib--surface", href: ctx.href("search"), "aria-label": "Search restaurants" }, K.icon("search")))) : null);
        const name = h("h2", { class: "ra-name" }, p.name);
        // the result is shown once above the fold: in the phone card, or in the desktop side panel
        const facts = mobile
          ? h("div", { class: "ra-facts" }, K.status(p.result, p.inspected), K.risk(p.risk, { size: "md", band: true }))
          : h("div", { class: "ra-facts" }, h("span", { class: "ra-facts__f" }, K.icon("follow"), R.followers(rc, F)),
            K.button({ label: "View on map", icon: "map", variant: "secondary", size: "sm", href: ctx.href("nearby") }));
        const card = h("div", { class: "ra-card" },
          h("span", { class: "ra-logo", "aria-hidden": "true" }, K.icon("utensils")),
          h("div", { class: "ra-id" },
            name,
            h("p", { class: "ra-meta" }, [d.cuisine, d.neighborhood, K.data.distanceLabel(p) + " from you"].join(" · ")),
            h("p", { class: "ra-addr" }, h("span", null, K.icon("pin"), d.address + ", Boston, MA " + d.zip), h("span", null, "License " + d.licenseNo)),
            facts,
            mobile ? h("div", { class: "ra-mfollow" }, R.follow(rc, p, { size: "lg", full: true, announce }), R.followers(rc, F, { word: "person", suffix: " following" })) : null));

        /* ---------- sticky section nav ---------- */
        const links = SECTIONS.map((s) => {
          const a = h("a", { class: "ra-tab", href: "#" + ids[s.id], "data-sec": s.id }, s.label);
          a.addEventListener("click", (e) => { e.preventDefault(); jump(s.id); });
          return a;
        });
        const tabs = h("nav", { class: "ra-tabs", "aria-label": K.label(ctx, "Sections") }, h("ul", { class: "ra-tabs__list" }, links.map((a) => h("li", null, a))));

        /* ---------- sections ---------- */
        const heads = {};
        const section = (id, title, sub, ...kids) => {
          heads[id] = h("h3", { class: "ra-sec__t", id: ids[id], tabindex: "-1" }, title);
          return h("section", { class: "ra-sec", "data-sec": id }, h("div", { class: "ra-sec__head" }, heads[id], sub ? h("p", { class: "ra-sec__sub" }, sub) : null), ...kids);
        };
        const L = F.latest;

        // the desktop side panel owns the latest result and the risk estimate
        const latestCard = () => h("div", { class: "ra-latest" },
          h("h3", { class: "ra-panel__t" }, "Latest City result"),
          K.status(L.result, L.date),
          h("p", { class: "ra-when" }, "Inspected ", h("b", null, R.ago(L.date).toLowerCase()), " · " + R.visitSummary(L) + (L.corrected ? " · " + L.corrected + " corrected on site" : "")),
          L.total ? R.sevTiles(L.counts, "Violations at the latest visit by severity") : null,
          L.total ? K.textLink({ label: "What the inspector found", onClick: () => jump("overview") }) : null);

        // Overview opens with what the inspector found (the result itself is already above it)
        const overviewKids = [h("div", { class: "rd-card ra-found" },
          h("div", { class: "rd-card__head" }, h("h4", { class: "rd-card__t" }, "What the inspector found"), h("p", { class: "rd-card__sub" }, K.formatDate(L.date) + " visit · " + R.visitSummary(L))),
          mobile && L.total ? R.sevTiles(L.counts, "Violations at the latest visit by severity") : null,
          R.groups(L, { level: 5 }))];
        if (mobile) overviewKids.push(h("div", { class: "rd-card" }, R.risk(rc, F, { level: 4 })));
        overviewKids.push(h("div", { class: "rd-card ra-about" },
          h("h4", { class: "rd-card__t" }, "About this kitchen"),
          R.about(rc, F),
          R.chain(rc, F, { level: 5 })));
        const overview = section("overview", "Overview", mobile ? null : "The latest visit in plain language, and the license on file.", h("div", { class: "ra-stack" }, overviewKids));

        const visitList = h("ul", { class: "rd-visits" }, F.visits.map((vs) => R.visitRow(rc, vs, { level: 4 })));
        const keyId = ctx.uid("key");
        const keyBox = h("div", { class: "ra-keybox" });
        const keyBody = h("div", { id: keyId, hidden: true }, R.key({ level: 5 }));
        const keyBtn = h("button", { type: "button", class: "uk-link", "aria-expanded": "false", "aria-controls": keyId }, K.icon("info"), h("span", null, "How to read these results"));
        keyBtn.addEventListener("click", () => { const open = keyBody.hidden; keyBody.hidden = !open; keyBtn.setAttribute("aria-expanded", String(open)); });
        keyBox.append(keyBtn, keyBody);
        const inspections = section("inspections", "Inspections", R.plural(F.visits.length, "visit") + " since " + K.formatDate(F.since) + " · newest first",
          h("div", { class: "rd-card" }, visitList, keyBox));

        const vgroups = R.allViolations(F).filter((g) => g.list.length);
        const vCount = vgroups.reduce((n, g) => n + g.list.length, 0);
        const violations = section("violations", "Violations",
          vCount ? "Everything the City recorded at these " + F.visits.length + " visits, most serious first." : null,
          h("div", { class: "rd-card" }, vCount ? vgroups.map((g) => h("div", { class: "ra-vgroup" },
            h("h4", { class: "rd-group__h" }, R.sevGlyph(g.s), A.SEVERITY[g.s], h("span", { class: "sr-only" }, ", "), h("span", { class: "rd-group__n" }, String(g.list.length))),
            h("p", { class: "rd-group__line" }, R.SEV_LINE[g.s]),
            h("ul", { class: "rd-vlist" }, g.list.map((e) => {
              const last = e.seen[0];
              const seen = h("p", { class: "rd-v__seen" }, e.seen.length > 1 ? "Seen at " + e.seen.length + " visits: " + e.seen.map((s) => K.formatDate(s.date)).join(", ") : "Seen " + K.formatDate(last.date));
              const tags = e.seen.length > 1 ? h("span", { class: "rd-v__repeat" }, K.icon("history"), "Repeat") : null;
              return R.violation({ code: e.code, description: e.description, plain: e.plain, comments: e.seen.map((s) => s.comments).find(Boolean) || null, status: last.status }, { seen, tags });
            })))) : h("p", { class: "rd-none" }, K.icon("check"), "No violations recorded at any of these visits.")));

        const swarm = R.swarm(rc, F);
        const compare = section("compare", "Compare", "Each dot is one licensed kitchen · as of " + K.data.asOfLabel, h("div", { class: "rd-card" }, swarm));

        const col = h("div", { class: "ra-col" }, card, tabs, overview, inspections, violations, compare, K.credit());
        const layout = h("div", { class: "ra-layout" }, col);
        if (!mobile) {
          layout.append(h("aside", { class: "ra-aside", "aria-label": K.label(ctx, "Latest result and Follow") },
            h("div", { class: "rd-card ra-panel" },
              h("div", { class: "ra-panel__sec" }, latestCard()),
              h("div", { class: "ra-panel__sec" }, R.risk(rc, F, { level: 3, size: "sm" })),
              h("div", { class: "ra-panel__sec" },
                R.follow(rc, p, { size: "lg", full: true, announce }),
                h("p", { class: "ra-panel__note" }, R.followers(rc, F), " · we send an alert when the City posts a new result")))));
        }

        const crumbs = mobile ? null : h("nav", { class: "ra-crumbs", "aria-label": K.label(ctx, "Breadcrumb") }, h("ol", null,
          R.tabLabel(ctx) ? h("li", null, h("a", { href: backHref }, R.tabLabel(ctx)), K.icon("chevron-right")) : null,
          h("li", null, h("a", { href: ctx.href("search") }, d.neighborhood), K.icon("chevron-right")),
          h("li", { "aria-current": "page" }, p.name)));

        // phone: compact header once the photo has scrolled away
        let bar = null;
        if (mobile) {
          bar = h("div", { class: "ra-bar", "aria-hidden": "true" },
            h("a", { class: "uk-ib", href: backHref, "aria-label": "Back", "data-ui-back": "true" }, K.icon("chevron-left")),
            h("p", { class: "ra-bar__name" }, p.name),
            R.follow(rc, p, { variant: "icon", announce, keepIcon: true }));
          bar.inert = true;
        }
        main.replaceChildren(...[crumbs, hero, layout, bar].filter(Boolean));

        /* ---------- behaviour ---------- */
        const secEls = Array.from(main.querySelectorAll(".ra-sec"));
        const offset = () => (mobile ? 56 + (parseFloat(getComputedStyle(ctx.frame).getPropertyValue("--ui-status-h")) || 44) : 64) + tabs.offsetHeight + 12;
        function jump(id) {
          if (heads[id]) R.scrollTo(ctx, heads[id], offset(), heads[id]);
        }
        let current = null, barOn = false;
        function setCurrent(id) {
          if (id === current) return;
          current = id;
          links.forEach((a) => { if (a.dataset.sec === id) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
          const a = links.find((x) => x.dataset.sec === id);
          const list = tabs.firstChild;
          if (a && list.scrollWidth > list.clientWidth) list.scrollTo({ left: Math.max(0, a.offsetLeft - 24), behavior: ctx.reducedMotion ? "auto" : "smooth" });
        }
        R.onScroll(rc, (top) => {
          const sc = ctx.scroller;
          const off = offset();
          let id = SECTIONS[0].id;
          if (top >= sc.scrollHeight - sc.clientHeight - 2) id = SECTIONS[SECTIONS.length - 1].id;
          else for (const s of secEls) if (R.topOf(ctx, heads[s.dataset.sec]) - off <= top + 8) id = s.dataset.sec;
          setCurrent(id);
          if (bar) {
            const on = R.bottomOf(ctx, hero) - top <= 100;
            if (on !== barOn) {
              barOn = on;
              bar.classList.toggle("is-on", on);
              bar.inert = !on;
              if (on) bar.removeAttribute("aria-hidden"); else bar.setAttribute("aria-hidden", "true");
              ctx.statusBar(on ? "overlay" : "overlay-light");
            }
          }
        });
        if (mobile) ctx.statusBar("overlay-light");
      }

      render(A.current);
      A.on("open", () => { ctx.scroller.scrollTop = 0; render(A.current); }, ctx.signal);
      return { destroy() { if (ab) ab.abort(); } };
    },
  });
})();
