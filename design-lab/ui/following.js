/* Following · Following + alerts (one design). The food-delivery "orders" page in SafePlate terms:
   - an alerts inbox: a new City result (or a risk-estimate update) for a place you follow, grouped by day, unread dot +
     tint + "Unread" for screen readers, relative time, the dated result sticker, what it was before; mark one or all
     as read (focus moves to the next unread);
   - the places you follow as cards: latest result + date, risk estimate, a strip of the last five results (oldest to
     newest), Unfollow with an 8 s Undo snackbar (UI.overlays.snackbar; rows close up with a short FLIP);
   - email alert settings (only when a place fails / every new result / never), saved on change;
   - a new-account state (no follows): how following works in three steps, Search / Nearby, and places to follow.
   Desktop: inbox beside the followed list + settings. Phone: segmented tabs (Alerts · Following · Settings).
   Follows and alerts are LAB.app's shared state, so the tab bar / rail badge and every other screen stay in sync. */
(function () {
  "use strict";
  const K = UI.kit, h = K.h, A = LAB.app, O = UI.overlays;
  if (!O) { console.error("[ui] following.js needs ui/overlays.js (UI_FILES order)"); return; }

  const LABEL = { pass: "Pass", conditional: "Conditional", fail: "Fail" };
  const EMAIL = [
    { id: "fail", title: "Only when a place fails", line: "One email per failed inspection, with its date and what was found." },
    { id: "any", title: "Every new result", line: "Pass, conditional or fail, as soon as the City posts it." },
    { id: "off", title: "Don't email me", line: "Alerts still show up here and on the bell." },
  ];
  const prefs = { email: "fail" }; // shared by both frames for this page view (a real app saves it to the account)

  const CSS = `
.fo-head{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:12px 24px;padding-top:4px}
.fo-head__t{display:grid;gap:4px;min-width:0}
.fo-title{font-size:var(--ui-fs-2xl);line-height:var(--ui-lh-2xl)}
.fo-sub{color:var(--ui-muted);font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm)}
.fo-grid{display:grid;grid-template-columns:minmax(0,1fr) 420px;gap:40px;align-items:start;margin-top:24px}
.fo-side{display:grid;gap:36px;min-width:0}
.fo-sec{min-width:0}
.fo-sechead{display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;min-height:44px;margin-bottom:4px}
.fo-sechead h3{font-size:var(--ui-fs-xl);line-height:var(--ui-lh-xl)}
.fo-sechead h3:focus{outline:none}
.fo-sechead__meta{color:var(--ui-muted);font-size:var(--ui-fs-sm)}
.fo-sechead__end{display:flex;align-items:center;gap:4px;margin-left:auto}
.fo-new{display:inline-block;height:24px;padding:0 9px;border-radius:999px;background:var(--ui-primary);color:var(--ui-on-primary);font-size:12px;font-weight:700;line-height:24px;white-space:nowrap}
.fo-new[hidden]{display:none}
.fo-markall{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 10px;border:0;border-radius:var(--ui-r-pill);background:none;color:var(--ui-text);font-size:var(--ui-fs-sm);font-weight:700;cursor:pointer;white-space:nowrap}
.fo-markall:hover{background:var(--ui-tint)}
.fo-markall .lab-icon{width:18px;height:18px}
.fo-markall[hidden]{display:none}
.fo-day{margin:24px 0 8px;font-family:var(--ui-font);font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm);font-weight:700;color:var(--ui-muted);letter-spacing:0}
.fo-group:first-child .fo-day{margin-top:8px}
.fo-alist{list-style:none;margin:0;padding:0;border:1px solid var(--ui-line);border-radius:var(--ui-r-lg);background:var(--ui-surface);overflow:hidden}
.fo-al{position:relative;display:grid;grid-template-columns:56px minmax(0,1fr) auto;gap:14px;align-items:start;padding:16px 16px 16px 30px;transition:background-color var(--ui-dur-ui)}
.fo-al + .fo-al{border-top:1px solid var(--ui-line)}
.fo-al:hover{background:var(--ui-tint)}
.fo-al.is-unread{background:color-mix(in srgb,var(--ui-primary) 8%,var(--ui-surface))}
html[data-theme="dark"] .fo-al.is-unread{background:color-mix(in srgb,var(--ui-primary) 5%,var(--ui-surface))}
.fo-al__dot{position:absolute;left:11px;top:39px;width:10px;height:10px;border-radius:50%;background:var(--ui-primary)}
.fo-al__media{display:grid;place-items:center;width:56px;height:56px;border-radius:var(--ui-r-md);overflow:hidden;background:var(--ui-surface-2)}
.fo-al__media img{width:100%;height:100%;object-fit:cover}
.fo-al__media .lab-icon{width:24px;height:24px}
.fo-al__body{display:grid;gap:3px;min-width:0}
.fo-al__top{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 8px;color:var(--ui-muted);font-size:13px;line-height:18px}
.fo-al__kind{color:var(--ui-text);font-weight:500}
.fo-al__top time::before{content:"·";margin-right:8px}
.fo-al.is-unread .fo-al__kind{font-weight:700}
.fo-al__name{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 8px;font-size:var(--ui-fs-md);line-height:22px}
.fo-al__link{font-weight:700;text-decoration:none}
.fo-al__link::after{content:"";position:absolute;inset:0;z-index:1}
.fo-al:hover .fo-al__link{text-decoration:underline;text-underline-offset:3px;text-decoration-thickness:1px}
.fo-al__link:focus-visible{outline:none}
.fo-al__link:focus-visible::after{outline:3px solid var(--ui-focus);outline-offset:-3px}
.fo-al__where{color:var(--ui-muted);font-size:var(--ui-fs-sm)}
.fo-al__facts{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;margin-top:4px;color:var(--ui-muted);font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm)}
.fo-al__prev{display:flex;flex-wrap:wrap;align-items:center;gap:2px 6px;color:var(--ui-muted);font-size:13px;line-height:18px}
.fo-al__prev .lab-icon{width:15px;height:15px;color:var(--ui-text)}
.fo-al__end{position:relative;z-index:2;align-self:center}
.fo-move{display:inline-flex;align-items:center;gap:6px}
.fo-move > .lab-icon{width:16px;height:16px;color:var(--ui-text)}
.fo-al .uk-status,.fo-card .uk-status{font-size:13px}
.fo-al .uk-status time,.fo-card .uk-status time{font-family:var(--ui-font);font-variant-numeric:tabular-nums;letter-spacing:0;padding-left:.5em}
.fo-flist{list-style:none;margin:0;padding:0;display:grid;gap:12px}
.fo-card{position:relative;display:grid;grid-template-columns:72px minmax(0,1fr);grid-template-areas:"media body" "strip strip";gap:14px;align-items:start;padding:16px;border:1px solid var(--ui-line);border-radius:var(--ui-r-lg);background:var(--ui-surface);transition:box-shadow var(--ui-dur-ui) var(--ui-ease)}
.fo-card:hover{box-shadow:var(--ui-shadow-1)}
.fo-card__media{grid-area:media;width:72px;height:72px;border-radius:var(--ui-r-md);overflow:hidden;background:var(--ui-surface-2)}
.fo-card__media img{width:100%;height:100%;object-fit:cover}
.fo-card__body{grid-area:body;display:grid;gap:2px;min-width:0}
.fo-card__title{font-size:var(--ui-fs-md);line-height:22px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fo-card__link{text-decoration:none}
.fo-card__link::after{content:"";position:absolute;inset:0;z-index:1;border-radius:var(--ui-r-lg)}
.fo-card:hover .fo-card__link{text-decoration:underline;text-underline-offset:3px;text-decoration-thickness:1px}
.fo-card__link:focus-visible{outline:none}
.fo-card__link:focus-visible::after{outline:3px solid var(--ui-focus);outline-offset:2px}
.fo-card__meta{color:var(--ui-muted);font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fo-card__since{color:var(--ui-muted);font-size:12px;line-height:16px}
.fo-card__facts{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:6px}
.fo-strip{grid-area:strip;display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px;padding-top:12px;border-top:1px solid var(--ui-line);color:var(--ui-muted);font-size:12px;line-height:16px}
.fo-marks{display:flex;gap:4px}
.fo-marks > span{display:grid;place-items:center;width:26px;height:26px;border-radius:7px;background:var(--ui-surface-2);color:var(--ui-text)}
.fo-marks .lab-icon{width:16px;height:16px}
.fo-marks > span.is-last{box-shadow:inset 0 0 0 1.5px var(--ui-text)}
.fo-strip__end{position:relative;z-index:2;margin-left:auto}
.fo-set{padding:20px;border:1px solid var(--ui-line);border-radius:var(--ui-r-lg);background:var(--ui-surface)}
.fo-set__head{display:grid;grid-template-columns:44px minmax(0,1fr) auto;gap:2px 12px;align-items:center;margin-bottom:8px}
.fo-set__head .fo-saved{grid-column:3;grid-row:1 / span 2;margin:0}
.fo-set__ic{grid-row:span 2;display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:var(--ui-surface-2)}
.fo-set__ic .lab-icon{width:22px;height:22px}
.fo-set__head h3{font-size:var(--ui-fs-lg);line-height:var(--ui-lh-lg)}
.fo-set__head p{color:var(--ui-muted);font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm)}
.fo-fs{margin:0;padding:0;border:0;min-width:0}
.fo-hide{position:absolute;left:0;top:0;opacity:0;width:1px;height:1px;margin:0;pointer-events:none}
.fo-radio{position:relative;display:flex;align-items:center;gap:12px;min-height:64px;padding:10px 12px;margin:0 -12px;border-radius:var(--ui-r-md);cursor:pointer}
.fo-radio:hover{background:var(--ui-tint)}
.fo-radio + .fo-radio::before{content:"";position:absolute;left:12px;right:12px;top:0;border-top:1px solid var(--ui-line)}
.fo-radio__t{display:grid;flex:1 1 auto;min-width:0}
.fo-radio__t b{font-weight:600;font-size:var(--ui-fs-md);line-height:22px}
.fo-radio__t small{color:var(--ui-muted);font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm)}
.fo-rdot{flex:none;width:22px;height:22px;border-radius:50%;border:2px solid var(--ui-line-strong);background:var(--ui-surface);transition:border-color var(--ui-dur-press)}
.fo-radio:has(input:checked) .fo-rdot{border-color:var(--ui-inverse);background:radial-gradient(circle,var(--ui-inverse) 0 5px,var(--ui-surface) 5.5px)}
.fo-radio:has(input:focus-visible){outline:3px solid var(--ui-focus);outline-offset:2px}
.fo-saved{display:flex;align-items:center;gap:6px;font-size:var(--ui-fs-sm);font-weight:600}
.fo-saved .lab-icon{width:18px;height:18px}
.fo-note{margin-top:6px;color:var(--ui-muted);font-size:13px;line-height:18px}
.fo-onb{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:32px;align-items:center;margin-top:24px;padding:32px;border-radius:var(--ui-r-lg);background:var(--ui-primary-ground);color:var(--ui-on-primary-ground)}
.fo-onb__t{font-size:var(--ui-fs-2xl);line-height:var(--ui-lh-2xl)}
.fo-onb__p{margin-top:10px;max-width:46ch;font-size:var(--ui-fs-md);line-height:var(--ui-lh-md)}
.fo-onb__acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:20px}
.fo-steps{display:grid;gap:8px;margin:0;padding:0;list-style:none}
.fo-step{display:grid;grid-template-columns:44px minmax(0,1fr);gap:0 14px;align-items:center;padding:12px 16px;border-radius:var(--ui-r-md);background:var(--ui-surface);color:var(--ui-text)}
.fo-step__ic{grid-row:span 2;display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:var(--ui-surface-2)}
.fo-step__ic .lab-icon{width:22px;height:22px}
.fo-step b{font-size:var(--ui-fs-md);line-height:22px}
.fo-step small{color:var(--ui-muted);font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm)}
.fo-onb-empty{margin-top:4px}

/* phone */
.fo-mhead{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:56px}
.fo-seg{position:sticky;top:0;z-index:15;margin:0 calc(-1 * var(--ui-gutter));padding:6px var(--ui-gutter) 10px;background:var(--ui-bg)}
.fo-seg__track{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:2px;padding:3px;border-radius:var(--ui-r-pill);background:var(--ui-surface-2)}
.fo-seg [role="tab"]{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-width:0;min-height:44px;padding:0 6px;border:0;border-radius:var(--ui-r-pill);background:none;color:var(--ui-text);font-size:var(--ui-fs-sm);font-weight:600;cursor:pointer;transition:background-color var(--ui-dur-ui),box-shadow var(--ui-dur-ui)}
.fo-seg [role="tab"][aria-selected="true"]{background:var(--ui-surface);box-shadow:var(--ui-shadow-1);font-weight:700}
.fo-seg [role="tab"]:focus-visible{outline-offset:-3px}
.fo-seg__n{min-width:20px;height:20px;padding:0 6px;border-radius:999px;background:var(--ui-primary);color:var(--ui-on-primary);font-size:12px;font-weight:700;line-height:20px;text-align:center}
.fo-seg__n--plain{background:color-mix(in srgb,var(--ui-text) 12%,transparent);color:var(--ui-text)}
.fo-seg__n[hidden]{display:none}
.fo-panel[hidden]{display:none}
.fo-panel:focus{outline:none}
.fo-panel:focus-visible{outline:3px solid var(--ui-focus);outline-offset:4px;border-radius:var(--ui-r-md)}
.uk-app.is-mobile .fo-sechead{margin-top:4px}
.uk-app.is-mobile .fo-day{margin-top:12px}
.uk-app.is-mobile .fo-alist{margin-inline:calc(-1 * var(--ui-gutter));border-radius:0;border-inline:0}
.uk-app.is-mobile .fo-al{grid-template-columns:48px minmax(0,1fr) auto;gap:12px;padding:14px 12px 14px 30px}
.uk-app.is-mobile .fo-al__media{width:48px;height:48px}
.uk-app.is-mobile .fo-al__dot{top:33px}
.uk-app.is-mobile .fo-al__end{align-self:start;margin-top:-4px}
.uk-app.is-mobile .fo-sechead.is-collapsed{min-height:0;margin:0}
.uk-app.is-mobile .fo-card{grid-template-columns:64px minmax(0,1fr);grid-template-areas:"media body" "strip strip";gap:12px;padding:14px}
.uk-app.is-mobile .fo-card__media{width:64px;height:64px}
.uk-app.is-mobile .fo-set{padding:16px}
.uk-app.is-mobile .fo-onb{grid-template-columns:1fr;gap:20px;margin-top:4px;padding:20px}
.uk-app.is-mobile .fo-onb__t{font-size:var(--ui-fs-xl);line-height:var(--ui-lh-xl)}
`;

  UI.register({
    id: "following",
    screen: "following",
    name: "Following + alerts",
    note: "Alerts inbox (new City result for a place you follow; unread dot, relative time, grouped by day, mark read / all read), followed places with their latest result and last five results, Unfollow with Undo, and email settings. Phone: segmented tabs. Unfollow all six (Reset frames restores them) to see the new-account state.",
    mount(root, ctx) {
      K.css("following", CSS);
      ctx.setUrl("/following");
      const mobile = ctx.isMobile;
      const app = K.app(root, ctx, { active: "following" });
      const main = app.main;
      const plural = (n, one, many) => n + " " + (n === 1 ? one : many || one + "s");
      const sevLine = (v) => { const n = v.violations.length, c = v.violations.filter((x) => x.severity === 3).length; return n ? plural(n, "violation") + (c ? ", " + c + " critical" : ", none critical") : "No violations recorded"; };
      const monthYear = (d) => { const x = A.parse(d); return A.MONTHS[x.getMonth()] + " " + x.getFullYear(); };

      /* ---------------------------------------------------------------- skeleton of the page */
      const sub = h("p", { class: "fo-sub" });
      const alertsH = h("h3", { id: ctx.uid("alerts"), tabindex: "-1", class: mobile ? "sr-only" : null }, "Alerts");
      const newPill = h("span", { class: "fo-new" });
      const markAll = h("button", { type: "button", class: "fo-markall" }, K.icon("check"), "Mark all read");
      const inbox = h("div", { class: "fo-inbox" });
      const alertsSec = h("section", { class: "fo-sec fo-alerts" }, h("div", { class: "fo-sechead" }, alertsH, newPill, h("div", { class: "fo-sechead__end" }, markAll)), inbox);

      const followsH = h("h3", { id: ctx.uid("follows"), tabindex: "-1", class: mobile ? "sr-only" : null }, "Places you follow");
      const followsMeta = h("span", { class: "fo-sechead__meta" });
      const flist = h("ul", { class: "fo-flist", role: "list", "aria-labelledby": followsH.id });
      const followsBody = h("div", null, flist);
      const followsSec = h("section", { class: "fo-sec fo-follows" }, h("div", { class: "fo-sechead" }, followsH, followsMeta), followsBody);

      const settingsSec = h("section", { class: "fo-sec" }, settingsCard());
      const onbSlot = h("div");
      const snackHost = O.snackHost();

      let tabs = null, panels = null, tab = null;
      if (mobile) {
        const defs = [["alerts", "Alerts", alertsSec], ["follows", "Following", followsSec], ["settings", "Settings", settingsSec]];
        panels = {};
        tabs = defs.map(([id, label, sec]) => {
          const tid = ctx.uid("tab-" + id), pid = ctx.uid("panel-" + id);
          const n = h("span", { class: "fo-seg__n" + (id === "follows" ? " fo-seg__n--plain" : ""), "aria-hidden": "true", hidden: true });
          const sr = h("span", { class: "sr-only" });
          const b = h("button", { type: "button", role: "tab", id: tid, "aria-controls": pid, "aria-selected": "false", tabindex: "-1", "data-tab": id }, h("span", null, label), n, sr);
          b.n = n; b.sr = sr;
          panels[id] = h("div", { class: "fo-panel", role: "tabpanel", id: pid, "aria-labelledby": tid, tabindex: "0", hidden: true }, sec);
          return b;
        });
        tabs.forEach((b, i) => {
          b.addEventListener("click", () => select(b.dataset.tab, false));
          b.addEventListener("keydown", (e) => {
            const n = tabs.length, k = e.key;
            const j = k === "ArrowRight" ? (i + 1) % n : k === "ArrowLeft" ? (i - 1 + n) % n : k === "Home" ? 0 : k === "End" ? n - 1 : -1;
            if (j < 0) return;
            e.preventDefault();
            select(tabs[j].dataset.tab, true);
          });
        });
        main.append(
          h("div", { class: "fo-mhead" }, h("h2", { class: "fo-title" }, "Following"), K.iconButton({ icon: "search", label: "Find places to follow", href: ctx.href("search") })),
          h("div", { class: "fo-seg" }, h("div", { class: "fo-seg__track", role: "tablist", "aria-label": "Following sections" }, tabs)),
          panels.alerts, panels.follows, panels.settings, snackHost, K.credit());
      } else {
        main.append(
          h("div", { class: "fo-head" }, h("div", { class: "fo-head__t" }, h("h2", { class: "fo-title" }, "Following"), sub),
            K.button({ label: "Find places to follow", variant: "secondary", icon: "search", href: ctx.href("search") })),
          onbSlot,
          h("div", { class: "fo-grid" }, alertsSec, h("div", { class: "fo-side" }, followsSec, settingsSec)),
          snackHost, K.credit());
      }
      function select(id, focus) {
        if (!tabs) return;
        tab = id;
        tabs.forEach((b) => { const on = b.dataset.tab === id; b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus(); });
        Object.keys(panels).forEach((k) => { panels[k].hidden = k !== id; });
      }

      /* ---------------------------------------------------------------- alerts */
      let quiet = false; // this frame is already re-rendering for its own change
      function alertItem(a) {
        const unread = !a.isRead;
        const link = h("a", { class: "fo-al__link", href: ctx.href("restaurant") }, a.businessName);
        link.addEventListener("click", () => { A.markRead([a.alertId]); A.open(a.place); });
        const score = a.kind === "score";
        let facts, prev;
        if (score) {
          facts = h("div", { class: "fo-al__facts" }, h("span", { class: "fo-move" }, K.risk(a.from), K.icon("arrow-right"), K.risk(a.to)),
            h("span", null, A.band(a.from).word + " to " + A.band(a.to).word.toLowerCase()));
          prev = h("p", { class: "fo-al__prev" }, "No new inspection: an older visit left the 24-month window the estimate uses.");
        } else {
          facts = h("div", { class: "fo-al__facts" }, K.status(a.result, a.inspectionDate, { size: "sm" }), h("span", null, sevLine(a.visit)));
          prev = a.prev ? h("p", { class: "fo-al__prev" }, "Before:", K.icon(a.prev.result), LABEL[a.prev.result] + ", " + K.formatDate(a.prev.date)) : null;
        }
        let end = null;
        if (unread) {
          const btn = mobile
            ? K.iconButton({ icon: "check", label: "Mark read: " + a.businessName, variant: "outline", class: "fo-read" })
            : K.button({ label: "Mark read", variant: "secondary", size: "sm", icon: "check", srLabel: a.businessName, class: "fo-read" });
          if (mobile) btn.title = "Mark read";
          btn.addEventListener("click", () => markOne(a, btn));
          end = h("div", { class: "fo-al__end" }, btn);
        }
        return h("li", { class: "fo-al" + (unread ? " is-unread" : ""), "data-alert": String(a.alertId) },
          unread ? h("span", { class: "fo-al__dot", "aria-hidden": "true" }) : null,
          h("span", { class: "fo-al__media", "aria-hidden": "true" }, score ? K.icon("chart") : K.photo(a.place, { sizes: "56px" })),
          h("div", { class: "fo-al__body" },
            h("p", { class: "fo-al__top" }, unread ? h("span", { class: "sr-only" }, "Unread. ") : null,
              h("span", { class: "fo-al__kind" }, score ? "Risk estimate updated" : "New inspection result"),
              h("time", { datetime: a.createdAt }, A.relTime(a.createdAt))),
            h("p", { class: "fo-al__name" }, link, h("span", { class: "fo-al__where" }, a.place.neighborhood)),
            facts, prev),
          end);
      }
      function renderAlerts() {
        const list = A.alerts();
        const groups = [];
        list.forEach((a) => { const d = A.dayLabel(a.createdAt); let g = groups.find((x) => x.d === d); if (!g) { g = { d, items: [] }; groups.push(g); } g.items.push(a); });
        if (!list.length) {
          inbox.replaceChildren(K.empty({ icon: "bell", title: "No alerts yet", body: "When a place you follow gets a new City inspection result, it shows up here with its date.", compact: true }));
        } else {
          inbox.replaceChildren(...groups.map((g) => h("div", { class: "fo-group" },
            h("h4", { class: "fo-day" }, g.d), h("ul", { class: "fo-alist", role: "list" }, g.items.map(alertItem)))));
        }
        const n = A.unread();
        newPill.textContent = n + " new";
        newPill.hidden = !n;
        markAll.hidden = !n;
        paintCounts();
      }
      function markOne(a, btn) {
        const before = Array.from(inbox.querySelectorAll(".fo-read"));
        const i = before.indexOf(btn);
        quiet = true;
        try { A.markRead([a.alertId]); } finally { quiet = false; }
        renderAlerts();
        const after = Array.from(inbox.querySelectorAll(".fo-read"));
        (after[Math.min(i, after.length - 1)] || alertsH).focus({ preventScroll: false });
        const n = A.unread();
        app.announce("Marked as read: " + a.businessName + ". " + (n ? plural(n, "unread alert") + " left." : "No unread alerts."));
      }
      markAll.addEventListener("click", () => {
        quiet = true;
        try { A.markRead(null); } finally { quiet = false; }
        renderAlerts();
        alertsH.focus({ preventScroll: true });
        app.announce("All alerts marked as read.");
      });

      /* ---------------------------------------------------------------- follows */
      const cards = new Map();
      function followCard(f) {
        const p = f.place;
        let li = cards.get(p.id);
        if (li) return li;
        const link = h("a", { class: "fo-card__link", href: ctx.href("restaurant") }, p.name);
        link.addEventListener("click", () => A.open(p));
        const unf = K.button({ label: "Unfollow", variant: "secondary", size: "sm", srLabel: p.name, class: "fo-unf" });
        unf.addEventListener("click", () => unfollow(p, f.followedAt));
        const past = A.detail(p).inspections.slice(0, 5).reverse();
        const strip = h("div", { class: "fo-strip" },
          h("span", { "aria-hidden": "true" }, "Last " + past.length),
          h("span", { class: "fo-marks", role: "img", "aria-label": "Last " + past.length + " results, oldest to newest: " + past.map((v) => LABEL[v.result] + " " + K.formatDate(v.date)).join(", ") },
            past.map((v, i) => h("span", { class: i === past.length - 1 ? "is-last" : null, title: LABEL[v.result] + " · " + K.formatDate(v.date) }, K.icon(v.result)))),
          h("span", { class: "fo-strip__end" }, unf));
        li = h("li", { class: "fo-f", "data-id": p.id }, h("article", { class: "fo-card" },
          h("div", { class: "fo-card__media", "aria-hidden": "true" }, K.photo(p, { sizes: "72px" })),
          h("div", { class: "fo-card__body" },
            h("h4", { class: "fo-card__title" }, link),
            h("p", { class: "fo-card__meta" }, [p.neighborhood, A.cuisineOf(p), K.data.distanceLabel(p)].join(" · ")),
            mobile ? null : h("p", { class: "fo-card__since" }, "Following since " + monthYear(f.followedAt)),
            h("div", { class: "fo-card__facts" }, K.status(p.result, p.inspected, { size: "sm" }), K.risk(p.risk))),
          strip));
        cards.set(p.id, li);
        return li;
      }
      let onbBuilt = null;
      function onboarding() {
        if (onbBuilt) return onbBuilt;
        const step = (icon, t, s) => h("li", { class: "fo-step" }, h("span", { class: "fo-step__ic", "aria-hidden": "true" }, K.icon(icon)), h("b", null, t), h("small", null, s));
        const hero = h("div", { class: "fo-onb" },
          h("div", null,
            h("h3", { class: "fo-onb__t" }, "Follow places to see their new results"),
            h("p", { class: "fo-onb__p" }, "When the City posts a new inspection for a place you follow, it shows up here with its date. You choose whether we email you too."),
            h("div", { class: "fo-onb__acts" },
              K.button({ label: "Search kitchens", variant: "primary", icon: "search", href: ctx.href("search") }),
              K.button({ label: "See what's nearby", variant: "secondary", icon: "map", href: ctx.href("nearby") }))),
          h("ol", { class: "fo-steps", "aria-label": "How following works" },
            step("search", "Find a place", "By name, cuisine or neighborhood."),
            step("follow", "Tap Follow", "On any card or restaurant page."),
            step("bell", "Get the new result", "Here, and by email if you like.")));
        const row = K.carousel(ctx, { title: "Recently inspected near you", sub: "Tap the bookmark to follow a place", items: K.data.recent(8).map((p) => K.storeCard(ctx, p, { heading: 4 })) });
        onbBuilt = h("div", { class: "fo-onb-wrap" }, hero, row);
        return onbBuilt;
      }
      function renderFollows() {
        const list = A.follows();
        const empty = !list.length;
        flist.replaceChildren(...list.map(followCard));
        followsMeta.textContent = empty ? "" : plural(list.length, "place") + " · newest result first";
        if (mobile) {
          followsBody.replaceChildren(empty ? onboarding() : flist);
          followsSec.firstElementChild.classList.toggle("is-collapsed", empty);
        } else {
          onbSlot.replaceChildren(empty ? onboarding() : "");
          followsSec.hidden = empty;
        }
        paintCounts();
      }
      function paintCounts() {
        const n = A.unread(), f = A.follows().length;
        sub.textContent = (f ? plural(f, "place") + " you follow" : "Not following any places yet") + " · " + (n ? plural(n, "unread alert") : "no unread alerts");
        if (tabs) {
          const t = (id) => tabs.find((b) => b.dataset.tab === id);
          const a = t("alerts"), fo = t("follows");
          a.n.textContent = String(n); a.n.hidden = !n; a.sr.textContent = n ? ", " + n + " unread" : "";
          fo.n.textContent = String(f); fo.n.hidden = !f; fo.sr.textContent = f ? ", " + plural(f, "place") : "";
        }
      }
      function unfollow(p, at) {
        const li = cards.get(p.id);
        const items = Array.from(flist.children);
        const i = items.indexOf(li);
        const finish = () => {
          if (ctx.signal.aborted) return;
          quiet = true;
          try { O.flip(ctx, flist, () => { A.setFollow(p, false); renderFollows(); }); } finally { quiet = false; }
          gsapClear(li);
          const rest = Array.from(flist.children);
          const next = rest[Math.min(i, rest.length - 1)];
          const target = next ? next.querySelector(".fo-unf") : (mobile ? followsBody.querySelector("a, button") : onbSlot.querySelector("a, button"));
          if (target) target.focus({ preventScroll: false });
          O.snackbar(ctx, snackHost, { text: "Unfollowed " + p.name, icon: "check", duration: 8000,
            action: { label: "Undo", sr: "unfollow " + p.name, onClick: () => undo(p, at) } });
          app.announce("Unfollowed " + p.name + ". Undo is available for 8 seconds.");
        };
        if (ctx.reducedMotion || !window.gsap) finish();
        else ctx.add(() => gsap.to(li, { opacity: 0, scale: 0.98, duration: 0.16, ease: "power1.in", onComplete: finish }));
      }
      function gsapClear(el) { if (window.gsap) gsap.set(el, { clearProps: "opacity,transform" }); }
      function undo(p, at) {
        quiet = true;
        try { O.flip(ctx, flist, () => { A.setFollow(p, true, at); renderFollows(); }); } finally { quiet = false; }
        const back = cards.get(p.id);
        const btn = back && back.querySelector(".fo-unf");
        if (btn && btn.getClientRects().length) btn.focus({ preventScroll: false });
        app.announce("Following " + p.name + " again.");
      }

      /* ---------------------------------------------------------------- settings */
      function settingsCard() {
        const name = ctx.uid("email");
        const saved = h("p", { class: "fo-saved", "aria-hidden": "true" });
        const rows = EMAIL.map((o) => {
          const inp = h("input", { type: "radio", name, value: o.id, class: "fo-hide" });
          inp.checked = prefs.email === o.id;
          inp.addEventListener("change", () => {
            if (!inp.checked) return;
            prefs.email = o.id;
            A.emit("ui-prefs", { from: ctx });
            saved.replaceChildren(K.icon("check"), "Saved");
            clearTimeout(savedT);
            savedT = setTimeout(() => { if (!ctx.signal.aborted) saved.replaceChildren(); }, 3000);
            app.announce("Saved. Email: " + o.title.toLowerCase() + ".");
          });
          return { o, inp, el: h("label", { class: "fo-radio" }, inp, h("span", { class: "fo-radio__t" }, h("b", null, o.title), h("small", null, o.line)), h("span", { class: "fo-rdot", "aria-hidden": "true" })) };
        });
        let savedT = 0;
        ctx.signal.addEventListener("abort", () => clearTimeout(savedT));
        A.on("ui-prefs", (d) => { if (d && d.from !== ctx) rows.forEach((r) => { r.inp.checked = prefs.email === r.o.id; }); }, ctx.signal);
        const hid = ctx.uid("set");
        return h("div", { class: "fo-set" },
          h("div", { class: "fo-set__head" }, h("span", { class: "fo-set__ic", "aria-hidden": "true" }, K.icon("mail")),
            h("h3", { id: hid }, "Email alerts"), saved, h("p", null, "Sent to the address on your account.")),
          h("fieldset", { class: "fo-fs", "aria-labelledby": hid }, rows.map((r) => r.el)),
          h("p", { class: "fo-note" }, "Alerts for places you follow always appear here. Results come from the City's inspection data as it is published."));
      }

      /* ---------------------------------------------------------------- shared state from every screen */
      A.on("alerts", () => { if (!quiet) renderAlerts(); }, ctx.signal);
      A.on("follows", (d) => {
        if (quiet) return;
        // following from the new-account suggestions: keep focus on the list that replaces them
        const fromOnb = onbBuilt && onbBuilt.contains(document.activeElement);
        renderFollows();
        if (fromOnb && A.follows().length) {
          followsH.focus({ preventScroll: true });
          const p = d && d.id ? A.place(d.id) : null;
          if (p) app.announce("Following " + p.name + ".");
        }
      }, ctx.signal);

      renderAlerts();
      renderFollows();
      if (mobile) select(A.follows().length ? "alerts" : "follows", false);
      return { destroy() {} };
    },
  });
})();
