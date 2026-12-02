/* Restaurant · E Guide (Phase 1D, direction 2 "Guide", after the Michelin Guide app's entry page).
   A guide entry on paper: an editorial header (the latest result as a small dated mark, the name large in the
   serif, cuisine · neighborhood, the address line), then "What the inspector found" written as a short guide
   paragraph in plain language from the latest visit (+ the inspector's own note as a quote, and every cited item
   on request), "The record" (every visit, compact, grouped by year, each one opens), "How it compares" (one plain
   sentence and three aligned dots: this kitchen, the neighborhood median, the Boston median) and "About".
   Desktop: a narrow sticky facts column ("At a glance": result, risk estimate, visits, address, license,
   followers, Follow, a small map). Phone: a sticky back row, three outlined action tiles (Follow, On the map,
   The record), facts after the paragraph, the floating pill tab bar. It describes, never ranks.
   Chrome, paper tokens, marks and skeleton blocks come from UI.guide (ui/home-e.js); facts and violation
   groups from UI.rd (ui/restaurant-parts.js). */
(function () {
  "use strict";
  const K = UI.kit, R = UI.rd;
  if (!K || !R) { console.error("[ui] restaurant-e.js needs ui/kit.js and ui/restaurant-parts.js"); return; }
  const h = K.h;
  const A = LAB.app;

  const CSS = `
.re-bar{position:sticky;z-index:8;top:var(--ui-safe-top);display:flex;align-items:center;gap:4px;height:56px;margin:0 calc(-1 * var(--ui-gutter));padding:0 6px;background:var(--ge-paper);border-bottom:1px solid transparent;transition:border-color var(--ui-dur-ui)}
.re-bar.is-on{border-bottom-color:var(--ge-rule)}
.re-bar__name{flex:1 1 auto;min-width:0;margin:0;font-family:var(--ge-serif);font-size:21px;line-height:26px;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;opacity:0;transform:translateY(4px);transition:opacity var(--ui-dur-ui),transform var(--ui-dur-ui) var(--ui-ease)}
.re-bar.is-on .re-bar__name{opacity:1;transform:none}
.re-back{display:inline-flex;align-items:center;gap:4px;min-height:44px;margin-left:-8px;padding:0 10px 0 4px;border-radius:999px;color:var(--ui-text);font-size:14px;font-weight:700;text-decoration:none}
.re-back:hover{background:var(--ui-tint)}
.re-back .lab-icon{width:18px;height:18px}
.re-head{display:grid;gap:6px;justify-items:start;padding-top:10px}
.re-mark{order:-1;margin:0 0 6px}
.ge-app .re-name{margin:0;font-family:var(--ge-serif);font-weight:400;font-synthesis:none;font-variation-settings:normal;font-size:48px;line-height:50px;letter-spacing:-0.01em;overflow-wrap:anywhere;text-wrap:balance}
.re-name:focus{outline:none}
.re-where{font-size:17px;line-height:24px;font-weight:600}
.re-addr{display:flex;flex-wrap:wrap;gap:2px 14px;color:var(--ui-muted);font-size:14px;line-height:20px}
.re-addr span{display:inline-flex;align-items:center;gap:6px}
.re-addr .lab-icon{width:15px;height:15px;color:var(--ui-text)}
.re-riskline{display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;margin-top:6px;font-size:14px;line-height:20px}
.re-riskline b{font-size:16px;font-variant-numeric:tabular-nums}
.re-riskline__k{color:var(--ui-muted)}
.re-mini{position:relative;display:inline-block;width:64px;height:4px;border-radius:2px;background:color-mix(in srgb,var(--ui-text) 16%,transparent);overflow:hidden}
.re-mini i{position:absolute;left:0;top:0;bottom:0;width:var(--v);border-radius:2px;background:var(--ui-text)}
.re-acts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:20px}
.re-act{display:grid;justify-items:center;align-content:center;gap:5px;min-height:70px;padding:8px 4px;border:1px solid var(--ui-line-strong);border-radius:10px;background:transparent;color:var(--ui-text);font-size:13px;line-height:16px;font-weight:600;text-align:center;text-decoration:none;cursor:pointer;transition:background-color var(--ui-dur-press),color var(--ui-dur-press),border-color var(--ui-dur-press),transform var(--ui-dur-press)}
.re-act .lab-icon{width:22px;height:22px}
.re-act:hover{background:var(--ui-tint)}
.re-act:active{transform:scale(.97)}
.re-act[aria-pressed="true"]{background:var(--ui-inverse);border-color:var(--ui-inverse);color:var(--ui-on-inverse)}
.re-fol{margin-top:10px;color:var(--ui-muted);font-size:13px;line-height:18px;text-align:center}
.re-prose{display:grid;gap:14px}
.re-prose>p{margin:0;font-size:17px;line-height:28px;max-width:62ch;text-wrap:pretty}
.ge-d .re-prose>p{font-size:18px;line-height:30px}
.re-lead{font-weight:700;font-variant-caps:all-small-caps;letter-spacing:.04em;font-size:1.06em}
.re-quote{margin:8px 0 0;padding:2px 0 2px 18px;border-left:2px solid var(--ui-text)}
.re-quote p{margin:0;font-family:var(--ge-serif);font-style:italic;font-size:24px;line-height:30px}
.re-quote footer{margin-top:6px;color:var(--ui-muted);font-size:13px;line-height:18px}
.re-items{margin-top:6px;border-top:1px solid var(--ge-rule);border-bottom:1px solid var(--ge-rule)}
.re-items summary{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:52px;cursor:pointer;list-style:none;font-size:15px;font-weight:700}
.re-items summary::-webkit-details-marker{display:none}
.re-items summary .lab-icon{width:18px;height:18px;transition:transform var(--ui-dur-ui) var(--ui-ease)}
.re-items[open] summary .lab-icon{transform:rotate(180deg)}
.re-items summary:hover span{text-decoration:underline;text-underline-offset:3px}
.re-items__body{padding:4px 0 20px}
/* the record */
.re-rec__year+.re-rec__year{margin-top:18px}
.ge-app .re-rec__yh{margin:0 0 6px;font-family:var(--ge-serif);font-weight:400;font-synthesis:none;font-variation-settings:normal;font-size:24px;line-height:28px;letter-spacing:0}
.re-rec__rows{list-style:none;margin:0;padding:0;border-top:1px solid var(--ui-text)}
.re-rec__row{border-bottom:1px solid var(--ge-rule)}
.ge-app .re-rec__h{margin:0;font:inherit;letter-spacing:0}
.re-rec__btn,.re-rec__static{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:6px 12px;width:100%;min-height:60px;padding:12px 0;border:0;background:none;color:var(--ui-text);font:inherit;text-align:left}
.re-rec__btn{cursor:pointer;border-radius:4px;transition:background-color var(--ui-dur-press)}
.re-rec__btn:hover{background:var(--ui-tint)}
.re-rec__main{display:flex;flex-wrap:wrap;align-items:center;gap:4px 16px;min-width:0}
.ge-d .re-rec__main{display:grid;grid-template-columns:250px minmax(0,1fr);align-items:baseline}
.re-rec__sum{font-size:15px;line-height:22px;font-weight:600}
.ge-m .re-rec__sum{flex-basis:100%}
.re-rec__note{flex-basis:100%;color:var(--ui-muted);font-size:13px;line-height:18px}
.ge-d .re-rec__note{grid-column:2}
.re-rec__chev{display:grid;place-items:center;width:32px;height:32px;border-radius:50%;border:1px solid var(--ui-line-strong);transition:transform var(--ui-dur-ui) var(--ui-ease)}
.re-rec__chev .lab-icon{width:16px;height:16px}
.re-rec__btn[aria-expanded="true"] .re-rec__chev{transform:rotate(180deg)}
.re-rec__body{padding:4px 0 20px}
.ge-d .re-rec__body{padding-left:266px}
.re-rec__body[hidden]{display:none}
/* how it compares */
.re-cmp{display:grid;gap:14px}
.re-cmp__say{font-family:var(--ge-serif);font-size:25px;line-height:31px;max-width:32ch;text-wrap:pretty}
.re-cmp__say b{font-weight:400;font-style:italic}
.re-cmp__rows{display:grid;gap:6px;margin:6px 0 0}
.re-cmp__row,.re-cmp__axis{display:grid;grid-template-columns:150px minmax(0,1fr) 40px;align-items:center;gap:14px}
.ge-m .re-cmp__row,.ge-m .re-cmp__axis{grid-template-columns:112px minmax(0,1fr) 30px;gap:10px}
.re-cmp__row{min-height:32px}
.re-cmp__row dt{font-size:14px;line-height:18px;color:var(--ui-muted)}
.re-cmp__row.is-me dt{color:var(--ui-text);font-weight:700}
.re-cmp__row dd{display:contents}
.re-cmp__track{position:relative;height:2px;background:var(--ui-line-strong)}
.re-cmp__track i{position:absolute;top:50%;left:var(--v);width:12px;height:12px;margin:-6px 0 0 -6px;border-radius:50%;background:var(--ge-paper);border:2px solid var(--ui-muted)}
.re-cmp__row.is-me .re-cmp__track i{width:16px;height:16px;margin:-8px 0 0 -8px;background:var(--ui-text);border:0;box-shadow:0 0 0 3px var(--ge-paper)}
.re-cmp__v{font-size:15px;font-weight:700;font-variant-numeric:tabular-nums;text-align:right}
.re-cmp__row:not(.is-me) .re-cmp__v{font-weight:500;color:var(--ui-muted)}
.re-cmp__axis{color:var(--ui-muted);font-size:12px;line-height:16px;font-variant-numeric:tabular-nums}
.re-cmp__axis span{grid-column:2;display:flex;justify-content:space-between}
.re-cmp__axis i{font-style:normal}
.re-cmp__note{color:var(--ui-muted);font-size:14px;line-height:21px;max-width:62ch}
/* facts */
.re-facts{display:grid;margin:0}
.re-facts>div{display:grid;gap:3px;padding:12px 0;border-top:1px solid var(--ge-rule)}
.re-facts>div:last-child{border-bottom:1px solid var(--ge-rule)}
.re-facts dt{color:var(--ui-muted);font-size:12px;line-height:16px;font-weight:600;letter-spacing:.08em;text-transform:uppercase}
.re-facts dd{margin:0;font-size:15px;line-height:22px;overflow-wrap:anywhere}
.re-facts .rd-followers{color:var(--ui-text);font-size:15px}
.ge-m .re-facts{grid-template-columns:repeat(2,minmax(0,1fr));column-gap:16px}
.ge-m .re-facts>div{border-bottom:0}
.ge-m .re-facts>div:nth-last-child(-n+2){border-bottom:1px solid var(--ge-rule)}
.re-risk{display:grid;gap:6px}
.re-risk__top b{font-size:22px;line-height:24px;font-variant-numeric:tabular-nums}
.re-risk__meter{position:relative;display:block;height:4px;border-radius:2px;background:color-mix(in srgb,var(--ui-text) 16%,transparent);overflow:hidden;max-width:220px}
.re-risk__meter i{position:absolute;left:0;top:0;bottom:0;width:var(--v);background:var(--ui-text);border-radius:2px}
.re-risk__k{color:var(--ui-muted);font-size:13px;line-height:18px}
/* desktop: entry column + narrow facts column */
.re-cols{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:72px;align-items:start}
.re-col{min-width:0;max-width:720px}
.ge-d .re-head{padding:6px 0 30px;border-bottom:1px solid var(--ui-text)}
.ge-d .re-name{font-size:72px;line-height:74px}
.ge-d .re-where{font-size:18px}
.re-aside{position:sticky;top:calc(var(--ui-top-h) + 28px);display:grid;gap:16px}
.ge-app .re-aside__t{margin:0;font-family:var(--ge-serif);font-weight:400;font-synthesis:none;font-variation-settings:normal;font-size:28px;line-height:32px;letter-spacing:0}
.re-aside .rd-follow{width:100%}
.re-map{position:relative;height:150px;border-radius:10px;overflow:hidden;border:1px solid var(--ge-rule);background:var(--ge-well)}
.re-map .um{position:absolute;inset:0}
.re-aside__links{display:flex;flex-wrap:wrap;gap:0 16px;margin-top:-8px}
.re-about{display:grid;gap:20px}
.re-about .rd-chain{padding:16px 0 0;border-top:1px solid var(--ge-rule)}
.re-key{border-top:1px solid var(--ge-rule);border-bottom:1px solid var(--ge-rule)}
.re-key summary{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:52px;cursor:pointer;list-style:none;font-size:15px;font-weight:700}
.re-key summary::-webkit-details-marker{display:none}
.re-key summary .lab-icon{width:18px;height:18px;transition:transform var(--ui-dur-ui) var(--ui-ease)}
.re-key[open] summary .lab-icon{transform:rotate(180deg)}
.re-key .rd-key{padding:4px 0 20px}
.re-sk-rule{height:1px;background:var(--ui-text);opacity:.6;margin:8px 0 4px}
`;

  UI.register({
    id: "restaurant-e",
    screen: "restaurant",
    option: "e",
    name: "Guide",
    note: "A guide entry: paper ground, an editorial header (the latest result as a small dated mark above the name, cuisine · neighborhood, address), what the inspector found written as a short plain-language paragraph, then The record (every visit, compact, by year) and How it compares (one sentence, three aligned dots). Desktop keeps a narrow At a glance column with Follow and a small map. Describes, never ranks.",
    skeleton(root, ctx) {
      const G = UI.guide;
      G.css();
      const m = ctx.isMobile, sk = G.sk, p = A.current;
      const name = h("p", { class: "ge-sk-name" }, p ? p.name : "");
      const lines = (n) => Array.from({ length: n }, (_, i) => sk(i === n - 1 ? "58%" : "100%", 15));
      const head = [m ? h("div", { class: "ge-sk-row" }, sk(44, 44, 999), h("span", { class: "ge-sk-grow" }), sk(44, 44, 999)) : sk(84, 18, 4),
        sk(178, 20, 4), name, sk(m ? "66%" : "38%", 17), sk(m ? "84%" : "44%", 14)];
      const sec = h("div", { class: "ge-sk-sec" }, sk(m ? "72%" : "44%", m ? 30 : 36, 6), ...lines(m ? 6 : 4));
      const rec = h("div", { class: "ge-sk-sec" }, sk(m ? "50%" : "28%", m ? 30 : 36, 6), ...Array.from({ length: 4 }, () => sk("100%", 44, 4)));
      const inner = m
        ? [...head, sk("60%", 16), h("div", { class: "ge-sk-tiles", style: { gridTemplateColumns: "repeat(3, 1fr)" } }, sk("100%", 70, 10), sk("100%", 70, 10), sk("100%", 70, 10)), sec, rec]
        : [h("div", { class: "re-cols" },
          h("div", { class: "ge-sk-col", style: { gap: "10px" } }, ...head, h("div", { class: "re-sk-rule" }), sec, rec),
          h("div", { class: "ge-sk-col", style: { gap: "12px" } }, sk(150, 28, 6), ...Array.from({ length: 5 }, () => sk("100%", 40, 4)), sk("100%", 48, 999), sk("100%", 150, 10)))];
      root.append(h("div", { class: "ge-sk " + (m ? "is-m" : "is-d") }, h("div", { class: "ge-sk__in" }, inner)));
    },
    mount(root, ctx) {
      const G = UI.guide;
      if (!G) throw new Error("restaurant-e needs UI.guide from ui/home-e.js");
      K.css("restaurant-e", CSS);
      const mobile = ctx.isMobile;
      const tab = R.tab(ctx) || "home";
      const app = G.app(root, ctx, { active: tab });
      const main = app.main;
      const announce = app.announce;
      let ab = null, map = null;
      const backHref = ctx.href(tab);
      const backLabel = R.tabLabel(ctx) || "Home";

      function render(p) {
        if (ab) ab.abort();
        if (map) { try { map.destroy(); } catch (e) { /* gone */ } map = null; }
        ab = new AbortController();
        const signal = AbortSignal.any ? AbortSignal.any([ctx.signal, ab.signal]) : ab.signal;
        const rc = Object.assign({}, ctx, { signal });
        const F = R.facts(p);
        const d = F.d, L = F.latest;
        ctx.setUrl(R.path(F));
        const ids = { record: ctx.uid("re-record") };

        /* ---------- header ---------- */
        const name = h("h2", { class: "re-name" }, p.name);
        // the mark shows above the name; in the DOM it follows it, so the heading leads for screen readers
        const head = h("header", { class: "re-head" },
          name,
          h("p", { class: "re-mark" }, G.mark(L.result, L.date)),
          h("p", { class: "re-where" }, [d.cuisine, d.neighborhood, K.data.distanceLabel(p) + " from you"].join(" · ")),
          h("p", { class: "re-addr" }, h("span", null, K.icon("pin"), d.address + ", Boston, MA " + d.zip), h("span", null, "License " + d.licenseNo)),
          mobile ? riskLine(F) : null);

        /* ---------- what the inspector found ---------- */
        const found = section("found", "What the inspector found", "From the " + K.formatDate(L.date) + " visit, in plain language.", findings(F));

        /* ---------- the record ---------- */
        const passes = F.visits.filter((v) => v.result === "pass").length;
        const record = section("record", "The record",
          R.plural(F.visits.length, "City inspection") + " since " + G.monthYear(F.since) + " · " + passes + " passed · newest first. Open a visit for what was cited.",
          recordList(rc, F), ids.record);

        /* ---------- how it compares ---------- */
        const compare = section("compare", "How it compares", null, comparison(F));

        /* ---------- about ---------- */
        const keyBox = h("details", { class: "re-key" }, h("summary", null, h("span", null, "How to read the marks"), K.icon("chevron-down")), R.key({ level: 4 }));
        const about = section("about", "About this kitchen", null, h("div", { class: "re-about" }, mobile ? null : h("p", { class: "re-cmp__note" }, d.licenseCategory + " license, " + d.licenseStatus.toLowerCase() + ". " + R.plural(F.visits.length, "City inspection") + " on file since " + K.formatDate(F.since) + "."), R.chain(rc, F, { level: 4 }), keyBox));

        if (mobile) {
          const bar = h("div", { class: "re-bar" },
            h("a", { class: "uk-ib", href: backHref, "aria-label": "Back to " + backLabel, "data-ui-back": "" }, K.icon("chevron-left")),
            h("p", { class: "re-bar__name", "aria-hidden": "true" }, p.name),
            h("a", { class: "uk-ib", href: ctx.href("nearby"), "aria-label": "View " + p.name + " on the map", "data-ui-nav": "tab" }, K.icon("map")));
          const recordTile = h("a", { class: "re-act", href: "#" + ids.record }, K.icon("history"), h("span", null, "The record"));
          recordTile.addEventListener("click", (e) => { e.preventDefault(); const t = document.getElementById(ids.record); if (t) R.scrollTo(ctx, t, (parseFloat(getComputedStyle(ctx.frame).getPropertyValue("--ui-safe-top")) || 44) + 68, t); });
          const acts = h("div", { class: "re-acts" }, followTile(rc, p),
            h("a", { class: "re-act", href: ctx.href("nearby"), "data-ui-nav": "tab" }, K.icon("map"), h("span", null, "On the map"), h("span", { class: "sr-only" }, ", " + p.name)),
            recordTile);
          // the phone's header already carries the mark, the risk estimate and the address, so no separate facts block
          main.replaceChildren(bar, head, acts, h("p", { class: "re-fol" }, R.followers(rc, F, { word: "person", suffix: " follow this kitchen" })), found, record, compare, about, K.credit());
          R.onScroll(rc, (top) => { const on = top > R.bottomOf(ctx, name) - 60; bar.classList.toggle("is-on", on); });
        } else {
          const back = h("a", { class: "re-back", href: backHref, "aria-label": "Back to " + backLabel, "data-ui-back": "" }, K.icon("chevron-left"), backLabel);
          map = UI.map ? UI.map(ctx, { interactive: false, places: [p], center: { lat: p.lat, lng: p.lng }, ppm: 900, fit: false, here: K.data.here, label: "Map: " + p.name + ", " + d.address + ", " + p.neighborhood }) : null;
          const aside = h("aside", { class: "re-aside", "aria-label": K.label(ctx, "At a glance") },
            h("h3", { class: "re-aside__t" }, "At a glance"),
            factList(rc, F),
            R.follow(rc, p, { size: "lg", full: true, announce }),
            map ? h("div", { class: "re-map" }, map.el) : null,
            h("p", { class: "re-aside__links" }, K.textLink({ label: "Show on the map", href: ctx.href("nearby"), sr: p.name })));
          main.replaceChildren(h("div", { class: "re-cols" },
            h("div", { class: "re-col" }, back, head, found, record, compare, about, K.credit()),
            aside));
        }
      }

      function section(key, title, dek, body, id) {
        return h("section", { class: "ge-sec", "data-sec": key }, G.sechead({ id: id || ctx.uid("re-" + key), title, dek }), body);
      }
      function riskLine(F) {
        const p = F.p, v = Math.max(3, Math.min(100, p.risk));
        return h("p", { class: "re-riskline" },
          h("span", { class: "re-riskline__k" }, "Risk estimate"), h("b", null, String(p.risk)), h("span", null, "of 100 · " + F.band.word.toLowerCase()),
          h("span", { class: "re-mini", "aria-hidden": "true" }, h("i", { style: { "--v": v + "%" } })),
          h("span", { class: "re-riskline__k" }, "SafePlate's estimate, lower is better"));
      }
      function followTile(rc, p) {
        const btn = h("button", { type: "button", class: "re-act" });
        const paint = () => {
          const on = A.isFollowing(p);
          btn.setAttribute("aria-pressed", String(on));
          btn.replaceChildren(K.icon(on ? "check" : "follow"), h("span", null, on ? "Following" : "Follow"), h("span", { class: "sr-only" }, " " + p.name));
        };
        btn.addEventListener("click", () => {
          const on = !A.isFollowing(p);
          A.setFollow(p, on);
          announce(on ? "Following " + p.name + ". We'll tell you when a new result comes in." : "Unfollowed " + p.name + ".");
        });
        paint();
        A.on("follows", paint, rc.signal);
        return btn;
      }

      /* the latest visit as a short guide paragraph: what happened, what was found, what's next */
      function findings(F) {
        const p = F.p, L = F.latest;
        const RESULT = {
          pass: "and the kitchen passed: it met the food code at this visit.",
          conditional: "and gave it a Conditional result: violations to fix by a set date, after which the City checks again.",
          fail: "and gave it a Fail: serious violations, so the City requires a follow-up visit.",
        };
        const vs = L.violations.slice().sort((a, b) => b.severity - a.severity);
        const n = vs.length, crit = L.counts[3];
        const out = [h("p", null, h("span", { class: "re-lead" }, "On " + G.longDate(L.date) + ","), " a City inspector visited " + p.name + " " + RESULT[L.result])];
        if (!n) out.push(h("p", null, "The inspector recorded no violations."));
        else {
          let s = "The inspector recorded " + G.word(n) + (n === 1 ? " violation" : " violations");
          if (n === 1) s += crit ? ", a critical one." : ", a " + A.SEVERITY[vs[0].severity].toLowerCase() + " one.";
          else s += crit === n ? ", all of them critical." : crit ? ", " + G.word(crit) + " of them critical." : ", none of them critical.";
          const shown = vs.slice(0, 3).map((x) => G.clause(x.plain));
          let list = n === 1 ? " They noted that " + shown[0] + "." : " They noted that " + shown.slice(0, -1).join("; that ") + (n > 3 ? "; that " + shown[shown.length - 1] + "; and " + G.word(n - 3) + " more, listed below." : "; and that " + shown[shown.length - 1] + ".");
          const c = L.corrected;
          const fixed = !c ? "" : n === 1 ? " It was fixed during the visit." : c === n ? " All " + G.word(n) + " were fixed during the visit." : " " + G.Word(c) + " of the " + G.word(n) + (c === 1 ? " was" : " were") + " fixed during the visit.";
          out.push(h("p", null, s + list + fixed));
        }
        if (L.reinspection) out.push(h("p", null, "This was the follow-up visit, " + L.gap + " days after a failed inspection on " + K.formatDate(L.prev.date) + "."));
        else if (L.result !== "pass") out.push(h("p", null, "The City's follow-up result isn't posted yet, as of " + G.longDate(K.data.asOf) + "."));
        const noted = vs.find((x) => x.comments);
        if (noted) out.push(h("blockquote", { class: "re-quote" }, h("p", null, "“" + noted.comments + "”"), h("footer", null, "The inspector's note, " + K.formatDate(L.date))));
        if (n) out.push(h("details", { class: "re-items" }, h("summary", null, h("span", null, "Each item, as the City recorded it (" + n + ")"), K.icon("chevron-down")),
          h("div", { class: "re-items__body" }, R.groups(L, { level: 4, lines: true }))));
        return h("div", { class: "re-prose" }, out);
      }

      /* every visit, compact, grouped by year; a visit with violations opens to show them */
      function recordList(rc, F) {
        const years = new Map();
        F.visits.forEach((vs) => { if (!years.has(vs.year)) years.set(vs.year, []); years.get(vs.year).push(vs); });
        return h("div", { class: "re-rec" }, Array.from(years, ([y, list]) => h("div", { class: "re-rec__year" },
          h("h4", { class: "re-rec__yh" }, String(y)),
          h("ol", { class: "re-rec__rows" }, list.map((vs) => recordRow(rc, vs))))));
      }
      function recordRow(rc, vs) {
        const note = vs.reinspection ? "Follow-up visit, " + vs.gap + " days after a fail" : vs.i === 0 ? "Latest visit · " + R.ago(vs.date).toLowerCase() : vs.corrected ? vs.corrected + " corrected during the visit" : null;
        const main = h("span", { class: "re-rec__main" },
          h("span", { class: "re-rec__mark" }, G.mark(vs.result, vs.date)),
          h("span", { class: "re-rec__sum" }, R.visitSummary(vs)),
          note ? h("span", { class: "re-rec__note" }, note) : null);
        if (!vs.total) return h("li", { class: "re-rec__row" }, h("h5", { class: "re-rec__h" }, h("span", { class: "re-rec__static" }, main)));
        const id = rc.uid("re-visit");
        const body = h("div", { class: "re-rec__body", id, hidden: true }, R.groups(vs, { level: 6 }));
        const btn = h("button", { type: "button", class: "re-rec__btn", "aria-expanded": "false", "aria-controls": id }, main, h("span", { class: "re-rec__chev", "aria-hidden": "true" }, K.icon("chevron-down")));
        btn.addEventListener("click", () => {
          const open = body.hidden;
          body.hidden = !open;
          btn.setAttribute("aria-expanded", String(open));
          if (open && !ctx.reducedMotion && window.gsap) ctx.add(() => gsap.fromTo(body, { opacity: 0, y: -6 }, { opacity: 1, y: 0, duration: 0.24, ease: "power2.out", clearProps: "transform,opacity" }));
        });
        return h("li", { class: "re-rec__row" }, h("h5", { class: "re-rec__h" }, btn), body);
      }

      /* one honest sentence + three aligned dots on one 0–100 scale */
      function comparison(F) {
        const p = F.p, city = F.scopes[0], hood = F.scopes[1];
        const passHood = hood.list.filter((q) => q.result === "pass").length;
        const row = (label, v, me) => h("div", { class: "re-cmp__row" + (me ? " is-me" : "") },
          h("dt", null, label),
          h("dd", null, h("span", { class: "re-cmp__track", "aria-hidden": "true" }, h("i", { style: { "--v": Math.max(0, Math.min(100, v)) + "%" } })), h("span", { class: "re-cmp__v" }, String(v))));
        return h("div", { class: "re-cmp" },
          h("p", { class: "re-cmp__say" }, ...R.compareLine(F, city)),
          h("dl", { class: "re-cmp__rows" }, row("This kitchen", p.risk, true), row(hood.label + " median", hood.median), row("Boston median", city.median)),
          h("div", { class: "re-cmp__axis", "aria-hidden": "true" }, h("span", null, h("i", null, "0"), h("i", null, "50"), h("i", null, "100"))),
          h("p", { class: "re-cmp__note" }, "Risk is SafePlate's estimate, 0–100, lower is better, built from the last 24 months of City inspections. It reads the City's data; it isn't a City grade."),
          h("p", { class: "re-cmp__note" }, "In " + hood.label + ", " + passHood + " of " + hood.list.length + " kitchens passed their latest inspection."));
      }

      function factList(rc, F) {
        const d = F.d, p = F.p, v = Math.max(3, Math.min(100, p.risk));
        const row = (k, val) => h("div", null, h("dt", null, k), h("dd", null, val));
        return h("dl", { class: "re-facts" },
          row("Latest result", G.mark(p.result, p.inspected)),
          row("Risk estimate", h("span", { class: "re-risk" },
            h("span", { class: "re-risk__top" }, h("b", null, String(p.risk)), " of 100 · " + F.band.word),
            h("span", { class: "re-risk__meter", "aria-hidden": "true" }, h("i", { style: { "--v": v + "%" } })),
            h("span", { class: "re-risk__k" }, "SafePlate's estimate · lower is better"))),
          row("City inspections", R.plural(F.visits.length, "visit") + " since " + K.formatDate(F.since)),
          row("License", d.licenseCategory + " · " + d.licenseStatus),
          row("Followers", R.followers(rc, F, { word: "person", suffix: " following" })));
      }

      render(A.current);
      A.on("open", () => { ctx.scroller.scrollTop = 0; render(A.current); }, ctx.signal);
      return { destroy() { if (ab) ab.abort(); if (map) { try { map.destroy(); } catch (e) { /* gone */ } } } };
    },
  });
})();
