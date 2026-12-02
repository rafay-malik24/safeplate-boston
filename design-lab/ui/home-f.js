/* Home · F My Places. Personal and list-based (Beli's Been / Want to Try tabs, Resy's "Add to List", Michelin's
   "My Lists"; research/app-ui/restaurant-apps.md Dir-4), clearly not a delivery feed:
   - three tabs at the top: Following · Nearby · Boston, each a clean list of rows: round initial avatar, name,
     neighborhood · cuisine, the dated result sticker and a thin 0–100 risk bar with the number (lower is better);
     never a score disc, never a rank;
   - Following opens with "Changes since you followed" (new City results and risk-estimate moves, dated), then your
     lists as chips (Following · Lunch near campus · Date night · New list) that switch the list below;
   - "+" on any row opens one sheet: Follow (switch) + which of your lists it's in (checkboxes) + New list;
   - signed out (Preview at the end of the page) and nothing-followed states explain following calmly with a CTA.
   Desktop: rail + top bar, the lists in a centre column, a sticky right panel with the selected place (summary,
   what changed, your lists, Follow, Open) above a drawn map of the same list (row ↔ pin). Phone: header, sticky
   tabs, rows that zoom into the place page.

   NEW SHARED PIECE (this file): UI.myPlaces, used by ui/restaurant-f.js (loaded after this file):
   user lists (localStorage "safeplate-ui-f-lists", try/catch, seeded), the signed-in preview flag, "what changed
   since" (dated inspections after a date + a mock estimate history), avatar, thin risk bar, gauge, change lines,
   the Save sheet and the list-membership chips. Lists and estimate history aren't in shared/src/schemas.ts yet:
   the app would need user_list / user_list_item tables and a risk_score_history (or snapshot) table. */
(function () {
  "use strict";
  const K = UI.kit, A = LAB.app, O = UI.overlays, M = UI.map, R = UI.rd;
  if (!K || !O || !M || !R || !A) { console.error("[ui] home-f.js needs ui/kit.js, ui/overlays.js, ui/map.js and ui/restaurant-parts.js first"); return; }
  const h = K.h;
  const DAY = 86400000;
  const fmt = K.formatDate;
  const WORD = { pass: "Pass", conditional: "Conditional", fail: "Fail" };
  const plural = (n, one, many) => n + " " + (n === 1 ? one : many || one + "s");
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const seedOf = (p) => parseInt(String(p.id).replace(/\D/g, ""), 10) || 1;

  /* ================================================================== UI.myPlaces (shared with restaurant-f) */

  const MP = (UI.myPlaces = {});
  const KEY = "safeplate-ui-f-lists";
  const MAXLEN = 40;
  const SEED = [
    { id: "l1", name: "Lunch near campus", items: [["Harbor Pho", "2026-03-02"], ["Harbor Bagel Co.", "2026-03-02"], ["Tidewater Diner", "2026-05-14"], ["Marigold Taqueria", "2026-06-20"]] },
    { id: "l2", name: "Date night", items: [["Wharf Oyster Bar", "2026-04-03"], ["Ferry Café", "2026-02-11"], ["Harbor Tea Room", "2026-08-09"]] },
  ];
  let lists = null;
  let signedIn = true; // prototype preview only (Preview control at the end of Home F); a real app reads the session
  const seedLists = () => SEED.map((l) => ({ id: l.id, name: l.name, items: l.items.map(([n, at]) => { const p = A.place(n); return p ? { id: p.id, at } : null; }).filter(Boolean) }));
  function load() {
    if (lists) return lists;
    let raw = null;
    try { raw = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { raw = null; }
    const ok = raw && raw.v === 1 && Array.isArray(raw.lists) && raw.lists.every((l) => l && typeof l.id === "string" && typeof l.name === "string" && Array.isArray(l.items));
    lists = ok
      ? raw.lists.slice(0, 20).map((l) => ({ id: l.id.slice(0, 24), name: l.name.slice(0, MAXLEN), items: l.items.filter((it) => it && typeof it.id === "string" && A.place(it.id)).map((it) => ({ id: it.id, at: /^\d{4}-\d{2}-\d{2}$/.test(it.at) ? it.at : K.data.asOf })) }))
      : seedLists();
    return lists;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify({ v: 1, lists })); } catch (e) { /* storage blocked: lists last for this page view */ } }
  const emit = (d) => A.emit("f-lists", d || {});
  /** MP.on(fn, signal): lists changed (in either frame) */
  MP.on = (fn, signal) => A.on("f-lists", fn, signal);
  MP.lists = () => load().slice();
  MP.list = (id) => load().find((l) => l.id === id) || null;
  MP.places = (id) => { const l = MP.list(id); return l ? l.items.map((it) => A.place(it.id)).filter(Boolean) : []; };
  MP.has = (id, p) => { const l = MP.list(id); return !!(l && l.items.some((it) => it.id === p.id)); };
  MP.listsFor = (p) => load().filter((l) => l.items.some((it) => it.id === p.id));
  /** MP.set(listId, place, on): add (newest first, dated as of the data's Nov 1, 2026) or remove */
  MP.set = function (id, p, on, from) {
    const l = MP.list(id);
    if (!l) return;
    const i = l.items.findIndex((it) => it.id === p.id);
    if (on && i === -1) l.items.unshift({ id: p.id, at: K.data.asOf });
    else if (!on && i !== -1) l.items.splice(i, 1);
    else return;
    save();
    emit({ list: id, id: p.id, on, from });
  };
  /** MP.create(name) → { id } | { error } (trimmed, 1–40 characters, unique) */
  MP.create = function (name, from) {
    const n = String(name || "").replace(/\s+/g, " ").trim();
    if (!n) return { error: "Give the list a name." };
    if (n.length > MAXLEN) return { error: "Keep the name to " + MAXLEN + " characters or fewer." };
    if (load().some((l) => l.name.toLowerCase() === n.toLowerCase())) return { error: "You already have a list called " + n + "." };
    if (load().length >= 20) return { error: "You can keep up to 20 lists." };
    const id = "l" + Date.now().toString(36);
    lists.push({ id, name: n, items: [] });
    save();
    emit({ list: id, created: true, from });
    return { id };
  };
  /** the earliest list entry for a place: { at, list } | null */
  MP.savedAt = function (p) {
    let best = null;
    load().forEach((l) => l.items.forEach((it) => { if (it.id === p.id && (!best || it.at < best.at)) best = { at: it.at, list: l }; }));
    return best;
  };
  MP.signedIn = () => signedIn;
  MP.setSignedIn = (v, from) => { if (signedIn === !!v) return; signedIn = !!v; A.emit("f-account", { from }); };
  MP.onAccount = (fn, signal) => A.on("f-account", fn, signal);
  MP.followOf = (p) => A.follows().find((f) => f.place === p) || null;

  /* ---------- what changed since a date (mock estimate history: the app needs a score-history table) ---------- */
  const EFFECT = { pass: -5, conditional: 9, fail: 24 }; // how one new visit moved the estimate in this mock
  /**
   * MP.changes(place, sinceIso) → { items (newest first), riskThen, results, updates }
   * items: { kind: "result", date, result, visit, prev, riskFrom, riskTo } | { kind: "risk", date, from, to }
   */
  MP.changes = function (p, since) {
    const d = A.detail(p);
    const sc = A.scoreChange(p);
    const items = [];
    d.inspections.forEach((v, i) => { if (v.date > since) items.push({ kind: "result", date: v.date, result: v.result, visit: v, prev: d.inspections[i + 1] || null, i }); });
    if (sc && R.capDate(sc.at.slice(0, 10)) > since) items.push({ kind: "risk", date: R.capDate(sc.at.slice(0, 10)), from: sc.from, to: sc.to });
    items.sort((a, b) => b.date.localeCompare(a.date) || (a.kind === "risk" ? -1 : 1));
    let cur = p.risk;
    for (const e of items) {
      if (e.kind === "risk") { cur = e.from; continue; }
      const eff = EFFECT[e.result] + ((seedOf(p) + e.i) % 3) - 1;
      e.riskTo = cur;
      e.riskFrom = clamp(cur - eff, 1, 99);
      cur = e.riskFrom;
    }
    return { items, riskThen: cur, results: items.filter((e) => e.kind === "result").length, updates: items.filter((e) => e.kind === "risk").length };
  };
  /** MP.since(place) → the "you" reference date: since you followed · since you saved it · the last 12 months */
  MP.since = function (p) {
    const f = signedIn ? MP.followOf(p) : null;
    if (f) return { kind: "follow", date: f.followedAt.slice(0, 10), title: "What changed since you followed", start: "You followed", line: "You followed on " + fmt(f.followedAt) };
    const s = signedIn ? MP.savedAt(p) : null;
    if (s) return { kind: "saved", date: s.at, list: s.list, title: "What changed since you saved it", start: "Saved to " + s.list.name, line: "Saved to " + s.list.name + " on " + fmt(s.at) };
    const y = A.iso(new Date(A.parse(K.data.asOf).getTime() - 365 * DAY));
    return { kind: "year", date: y, title: "What changed in the last 12 months", start: "12 months ago", line: "Follow to keep track from today" };
  };

  /* ---------- small pieces ---------- */
  /** keep focus on the "same" control across a re-render (matched by an attribute, default data-fk) */
  MP.keep = function (box, fn, attr) {
    attr = attr || "data-fk";
    const a = document.activeElement;
    const key = a && box.contains(a) ? a.getAttribute(attr) : null;
    fn();
    if (key != null) { const n = box.querySelector("[" + attr + '="' + CSS.escape(key) + '"]'); if (n) n.focus({ preventScroll: true }); }
  };
  MP.initials = (p) => { const w = p.name.replace(/[^A-Za-zÀ-ÿ ]/g, "").split(/\s+/).filter((x) => x && !/^(co|the|and)$/i.test(x)); return ((w[0] || "?")[0] + (w[1] ? w[1][0] : "")).toUpperCase(); };
  /** round initial avatar (decorative; the name carries the meaning) */
  MP.avatar = (p, cls) => h("span", { class: "mp-av mp-av--" + (seedOf(p) % 4) + (cls ? " " + cls : ""), "aria-hidden": "true" }, MP.initials(p));
  /** thin 0–100 bar + number ("Risk ━━ 20"); neutral ink, the meaning in screen-reader text and the title */
  MP.bar = function (score, o) {
    o = o || {};
    if (score == null) return h("span", { class: "mp-bar mp-bar--none" }, h("span", { class: "mp-bar__k" }, "Risk"), h("b", { class: "mp-bar__v" }, "–"), h("span", { class: "sr-only" }, " not estimated: not enough recent inspections"));
    const b = A.band(score);
    return h("span", { class: "mp-bar" + (o.class ? " " + o.class : ""), title: "SafePlate risk estimate: " + score + " of 100 (" + b.word.toLowerCase() + "). Lower is better." },
      h("span", { class: "mp-bar__k" }, "Risk"),
      h("span", { class: "mp-bar__t", "aria-hidden": "true" }, h("i", { style: { "--v": clamp(score, 3, 100) + "%" } })),
      h("b", { class: "mp-bar__v" }, String(score)),
      h("span", { class: "sr-only" }, " of 100, " + b.word.toLowerCase() + ". SafePlate estimate, lower is better."));
  };
  /** the big thin bar: figure + band word, 6 px track, a ring where it was (then), ticks */
  MP.gauge = function (p, o) {
    o = o || {};
    const s = p.risk;
    if (s == null) return h("p", { class: "mp-gauge__none" }, "Not enough recent inspections for an estimate.");
    const b = A.band(s);
    const then = o.then && o.then.v !== s ? o.then : null;
    return h("div", { class: "mp-gauge" + (o.compact ? " mp-gauge--compact" : "") },
      h("p", { class: "mp-gauge__fig" }, h("b", null, String(s)), h("span", { class: "mp-gauge__of", "aria-hidden": "true" }, "/100"), h("span", { class: "sr-only" }, " out of 100, "),
        h("span", { class: "mp-gauge__band" }, b.word), o.compact ? h("span", { class: "sr-only" }, ". SafePlate risk estimate, lower is better.") : null),
      h("div", { class: "mp-gauge__track", "aria-hidden": "true" },
        h("i", { style: { "--v": clamp(s, 2, 100) + "%" } }),
        then ? h("span", { class: "mp-gauge__then", style: { "--t": clamp(then.v, 0, 100) + "%" } }) : null,
        h("span", { class: "mp-gauge__now", style: { "--v": clamp(s, 0, 100) + "%" } })),
      h("div", { class: "mp-gauge__ticks", "aria-hidden": "true" }, h("span", null, "0"), h("span", null, "lower is better"), h("span", null, "100")),
      then ? h("p", { class: "mp-gauge__was" }, h("span", { class: "mp-gauge__ring", "aria-hidden": "true" }), h("span", null, then.label + ": ", h("b", null, String(then.v)), " · now ", h("b", null, String(s)))) : null,
      o.caption === false ? null : h("p", { class: "mp-gauge__cap" }, "SafePlate's estimate, built from recent City inspections. Not a City grade."));
  };
  /** "Risk 23 → 32 · up 9" */
  MP.move = (from, to) => h("span", { class: "mp-move" }, h("span", { class: "mp-move__k" }, "Risk"), h("b", null, String(from)), h("span", { class: "sr-only" }, " to "), K.icon("arrow-right"), h("b", null, String(to)),
    h("span", { class: "mp-move__d" }, to > from ? "up " + (to - from) : to < from ? "down " + (from - to) : "no change"));
  MP.visitLine = (v) => { const n = v.violations.length, c = v.violations.filter((x) => x.severity === 3).length; return n ? plural(n, "violation") + (c ? " · " + c + " critical" : " · none critical") : "No violations"; };
  MP.changeKind = (e) => (e.kind === "risk" ? "Risk estimate updated" : e.visit && e.visit.reinspection ? "Follow-up inspection" : "New inspection result");
  /** the lines that describe one change (dated sticker + what it was before, or the estimate move) */
  MP.changeLines = function (e) {
    if (e.kind === "risk") return [
      h("p", { class: "mp-chg__what" }, MP.move(e.from, e.to), h("span", { class: "mp-chg__date" }, fmt(e.date))),
      h("p", { class: "mp-chg__more" }, "No new inspection: an older visit left the 24-month window the estimate uses.")];
    return [
      h("p", { class: "mp-chg__what" }, K.status(e.result, e.date, { size: "sm" }), h("span", { class: "mp-chg__sum" }, MP.visitLine(e.visit))),
      e.prev || e.riskFrom !== e.riskTo ? h("p", { class: "mp-chg__more" },
        e.prev ? h("span", { class: "mp-chg__prev" }, "Before:", K.icon(e.prev.result), WORD[e.prev.result] + ", " + fmt(e.prev.date)) : null,
        e.riskFrom !== e.riskTo ? MP.move(e.riskFrom, e.riskTo) : null) : null];
  };
  /** Follow / Following button (static: the caller repaints on "follows") */
  MP.followBtn = function (p, o) {
    o = o || {};
    const on = A.isFollowing(p);
    const b = h("button", { type: "button", class: "uk-btn uk-btn--" + (o.size || "md") + (o.full ? " uk-btn--full" : "") + (on ? " uk-btn--secondary" : " uk-btn--primary") + " mp-follow", "aria-pressed": String(on), "data-fk": "follow" },
      K.icon(on ? "check" : "follow"), h("span", null, on ? "Following" : "Follow"), h("span", { class: "sr-only" }, " " + p.name));
    b.addEventListener("click", () => { const v = !A.isFollowing(p); A.setFollow(p, v); if (o.announce) o.announce(v ? "Following " + p.name + ". We'll tell you when a new result comes in." : "Unfollowed " + p.name + "."); });
    return b;
  };
  /** which of your lists a place is in: one toggle chip per list + New list (static: repaint on MP.on) */
  MP.membership = function (ctx, p, o) {
    o = o || {};
    const chips = load().map((l) => {
      const on = MP.has(l.id, p);
      const c = K.chip({ label: l.name, icon: on ? "check" : "plus", pressed: on, onClick: () => {
        const v = !MP.has(l.id, p);
        MP.set(l.id, p, v, ctx);
        if (o.announce) o.announce(v ? "Added " + p.name + " to " + l.name + "." : "Removed " + p.name + " from " + l.name + ".");
      } });
      c.setAttribute("data-fk", "list-" + l.id);
      c.append(h("span", { class: "sr-only" }, ", list"));
      return c;
    });
    const add = K.chip({ label: "New list", icon: "plus", class: "mp-member__new", onClick: () => { if (o.onNew) o.onNew(add); } });
    add.setAttribute("data-fk", "list-new");
    add.setAttribute("aria-haspopup", "dialog");
    return h("div", { class: "mp-member", role: "group", "aria-label": o.label || "Your lists for " + p.name }, chips, add);
  };

  /**
   * MP.sheet(ctx, host, { announce }) → { save(place, opener), create(opener, done(id)) }
   * One sheet per screen instance (bottom sheet on the phone, right panel on desktop): Follow switch + your lists as
   * checkboxes + New list (save), or just a name field (create). Signed out: why to sign in, and a way to do it.
   */
  MP.sheet = function (ctx, host, o) {
    o = o || {};
    let s = null, place = null, ab = null, opener = null, openerKey = null;
    const say = (t) => { if (o.announce) o.announce(t); };
    // the opener may have been re-rendered while the sheet was open: return focus to its replacement (same data-fk)
    const refocus = () => {
      if (!openerKey || (opener && opener.isConnected)) return;
      const n = Array.from(host.querySelectorAll('[data-fk="' + CSS.escape(openerKey) + '"]')).find((x) => x.getClientRects().length && !x.closest("[inert]"));
      if (n) n.focus({ preventScroll: true });
    };
    const get = () => s || (s = O.sheet(ctx, host, { title: "", onClose: () => { if (ab) ab.abort(); ab = null; place = null; refocus(); } }));
    const remember = (el) => { opener = el || null; openerKey = el && el.getAttribute ? el.getAttribute("data-fk") : null; };
    function form(addTo, onDone) {
      const id = ctx.uid("newlist"), err = ctx.uid("newlist-err");
      const input = h("input", { id, class: "mp-input", type: "text", maxlength: String(MAXLEN), autocomplete: "off", enterkeyhint: "done", "aria-describedby": err + "-hint " + err });
      const msg = h("p", { class: "mp-err", id: err, hidden: true });
      const f = h("form", { class: "mp-new", novalidate: true },
        h("label", { class: "mp-new__l", for: id }, addTo ? "Or start a new list" : "List name"),
        h("p", { class: "mp-new__hint", id: err + "-hint" }, "Up to " + MAXLEN + " characters, like Coffee near work."),
        h("div", { class: "mp-new__row" }, input, K.button({ label: addTo ? "Create and add" : "Create list", variant: addTo ? "secondary" : "primary", type: "submit" })), msg);
      f.addEventListener("submit", (e) => {
        e.preventDefault();
        const r = MP.create(input.value, ctx);
        if (r.error) { msg.replaceChildren(K.icon("info"), r.error); msg.hidden = false; input.setAttribute("aria-invalid", "true"); input.focus(); say(r.error); return; }
        input.value = ""; msg.hidden = true; input.removeAttribute("aria-invalid");
        onDone(r.id, MP.list(r.id));
      });
      return { form: f, input };
    }
    function signedOutNote() {
      return h("div", { class: "mp-sheet-out" },
        h("p", null, "Lists and following need an account, so your places stay yours on every device. Searching and browsing stay open to everyone."),
        K.button({ label: "Sign in or create an account", variant: "primary", size: "lg", full: true, href: ctx.href("account"), onClick: () => get().close(false) }));
    }
    function save(p, from) {
      const sh = get();
      remember(from);
      if (ab) ab.abort();
      ab = new AbortController();
      place = p;
      if (!signedIn) {
        sh.setTitle("Save " + p.name);
        sh.body.replaceChildren(signedOutNote());
        sh.foot.replaceChildren(K.button({ label: "Not now", variant: "tertiary", onClick: () => sh.close(true) }));
        sh.open(from);
        return;
      }
      sh.setTitle("Save " + p.name);
      const sw = h("button", { type: "button", role: "switch", class: "mp-switch", "aria-checked": String(A.isFollowing(p)) },
        h("span", { class: "mp-switch__t" }, h("b", null, "Follow", h("span", { class: "sr-only" }, " " + p.name)), h("small", null, "Get an alert when the City posts a new result")),
        h("span", { class: "mp-switch__track", "aria-hidden": "true" }, h("i")));
      sw.addEventListener("click", () => { const v = !A.isFollowing(p); A.setFollow(p, v); sw.setAttribute("aria-checked", String(v)); say(v ? "Following " + p.name + "." : "Unfollowed " + p.name + "."); });
      const legendId = ctx.uid("lists");
      const box = h("div", { class: "mp-checks" });
      const paint = () => MP.keep(box, () => box.replaceChildren(...load().map((l) => {
        const inp = h("input", { type: "checkbox", class: "mp-check__in", "data-list": l.id });
        inp.checked = MP.has(l.id, p);
        inp.addEventListener("change", () => { MP.set(l.id, p, inp.checked, ctx); say((inp.checked ? "Added to " : "Removed from ") + l.name + "."); });
        return h("label", { class: "mp-check" }, inp, h("span", { class: "mp-check__box", "aria-hidden": "true" }, K.icon("check")),
          h("span", { class: "mp-check__t" }, h("b", null, l.name), h("small", null, plural(l.items.length, "place"))));
      })), "data-list");
      paint();
      const nf = form(p, (id, l) => {
        MP.set(id, p, true, ctx);
        const n = box.querySelector('[data-list="' + id + '"]');
        if (n) n.focus({ preventScroll: true });
        say("Created " + l.name + " and added " + p.name + ".");
      });
      sh.body.replaceChildren(sw,
        h("fieldset", { class: "mp-fs", "aria-labelledby": legendId }, h("legend", { class: "mp-fs__l", id: legendId }, "Your lists"), box),
        nf.form, h("p", { class: "mp-note" }, K.icon("lock"), "Lists are private: only you see them."));
      sh.foot.replaceChildren(K.button({ label: "Done", variant: "primary", size: "lg", full: true, onClick: () => sh.close(true) }));
      MP.on(paint, ab.signal);
      A.on("follows", () => { if (place) sw.setAttribute("aria-checked", String(A.isFollowing(place))); }, ab.signal);
      sh.open(from);
    }
    function create(from, done) {
      const sh = get();
      remember(from);
      if (ab) ab.abort();
      ab = null;
      place = null;
      sh.setTitle("New list");
      const nf = form(null, (id, l) => { sh.close(false); say("Created " + l.name + "."); if (done) done(id); });
      sh.body.replaceChildren(h("p", { class: "mp-note mp-note--lead" }, "Group places your own way. Lists are private: only you see them."), nf.form);
      sh.foot.replaceChildren(K.button({ label: "Cancel", variant: "tertiary", onClick: () => sh.close(true) }));
      sh.open(from);
      requestAnimationFrame(() => nf.input.focus({ preventScroll: true }));
    }
    return { save, create, close: () => s && s.close(false) };
  };

  const SHARED_CSS = `
.mp-av{display:inline-grid;place-items:center;flex:none;width:44px;height:44px;border-radius:50%;background:var(--mp-av);color:var(--ui-text);font-family:var(--ui-font-head);font-weight:700;font-size:15px;line-height:1;letter-spacing:.02em;font-variation-settings:var(--display-variation);user-select:none}
.mp-av--0{--mp-av:color-mix(in srgb,var(--ui-primary) 20%,var(--ui-surface))}
.mp-av--1{--mp-av:var(--ui-surface-2)}
.mp-av--2{--mp-av:color-mix(in srgb,var(--ui-text) 11%,var(--ui-surface))}
.mp-av--3{--mp-av:color-mix(in srgb,var(--ui-primary) 10%,var(--ui-surface-2))}
.mp-av--sm{width:32px;height:32px;font-size:12px}
.mp-av--lg{width:56px;height:56px;font-size:19px}
.mp-av--xl{width:72px;height:72px;font-size:24px}
.mp-bar{display:inline-flex;align-items:center;gap:7px;font-size:13px;line-height:16px;white-space:nowrap;color:var(--ui-text)}
.mp-bar__k{color:var(--ui-muted)}
.mp-bar__t{position:relative;display:block;width:64px;height:4px;border-radius:2px;background:color-mix(in srgb,var(--ui-text) 15%,transparent);overflow:hidden}
.mp-bar__t i{position:absolute;left:0;top:0;bottom:0;width:var(--v);border-radius:2px;background:var(--ui-text)}
.mp-bar__v{min-width:2ch;font-weight:700;font-variant-numeric:tabular-nums;text-align:right}
.mp-gauge{display:grid;gap:8px;min-width:0}
.mp-gauge__fig{display:flex;align-items:baseline;flex-wrap:wrap;gap:2px 8px;line-height:1}
.mp-gauge__fig b{font-size:40px;font-weight:700;letter-spacing:-.03em;font-variant-numeric:tabular-nums}
.mp-gauge__of{margin-left:-4px;color:var(--ui-muted);font-size:var(--ui-fs-sm);font-weight:600}
.mp-gauge__band{font-size:var(--ui-fs-md);font-weight:700}
.mp-gauge--compact .mp-gauge__fig b{font-size:28px}
.mp-gauge__track{position:relative;height:6px;margin:6px 0 0;border-radius:3px;background:color-mix(in srgb,var(--ui-text) 15%,transparent)}
.mp-gauge__track>i{position:absolute;left:0;top:0;bottom:0;width:var(--v);border-radius:3px;background:var(--ui-text)}
.mp-gauge__now{position:absolute;top:50%;left:var(--v);width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;background:var(--ui-text);box-shadow:0 0 0 3px var(--mp-ring,var(--ui-surface))}
.mp-gauge__then{position:absolute;top:50%;left:var(--t);width:12px;height:12px;margin:-6px 0 0 -6px;border-radius:50%;border:2px solid var(--ui-text);background:var(--mp-ring,var(--ui-surface))}
.mp-gauge__ticks{display:flex;justify-content:space-between;color:var(--ui-muted);font-size:12px;line-height:16px;font-variant-numeric:tabular-nums}
.mp-gauge__was{display:flex;align-items:center;gap:8px;font-size:13px;line-height:18px;color:var(--ui-muted)}
.mp-gauge__was b{color:var(--ui-text);font-variant-numeric:tabular-nums}
.mp-gauge__ring{flex:none;width:12px;height:12px;border-radius:50%;border:2px solid var(--ui-text)}
.mp-gauge__cap{font-size:13px;line-height:18px;color:var(--ui-muted)}
.mp-move{display:inline-flex;align-items:center;gap:5px;white-space:nowrap;font-variant-numeric:tabular-nums}
.mp-move__k{color:var(--ui-muted)}
.mp-move .lab-icon{width:14px;height:14px}
.mp-move__d{color:var(--ui-muted)}
.mp-chg__what,.mp-chg__more{display:flex;flex-wrap:wrap;align-items:center;gap:4px 12px;font-size:13px;line-height:18px}
.mp-chg__what{margin-top:4px}
.mp-chg__more{margin-top:4px;color:var(--ui-muted)}
.mp-chg__sum{color:var(--ui-muted)}
.mp-chg__date{color:var(--ui-muted)}
.mp-chg__prev{display:inline-flex;align-items:center;gap:5px}
.mp-chg__prev .lab-icon{width:15px;height:15px;color:var(--ui-text)}
.mp-chg .uk-status,.mp-row .uk-status,.rf .uk-status,.hf-sum .uk-status{font-size:12.5px}
.mp-chg .uk-status time,.mp-row .uk-status time,.rf .uk-status time,.hf-sum .uk-status time{font-family:var(--ui-font);font-variant-numeric:tabular-nums;letter-spacing:0;padding-left:.5em}
.mp-member{display:flex;flex-wrap:wrap;gap:8px}
.mp-member .uk-chip{height:36px;padding:0 14px}
.mp-member .uk-chip::after{inset:-4px 0}
.mp-member__new{background:transparent;border:1px dashed var(--ui-line-strong)}
.mp-follow{min-width:132px}
.mp-switch{display:flex;align-items:center;gap:16px;width:100%;min-height:64px;padding:10px 0 14px;border:0;border-bottom:1px solid var(--ui-line);background:none;color:var(--ui-text);text-align:left;cursor:pointer}
.mp-switch__t{display:grid;flex:1 1 auto;min-width:0}
.mp-switch__t b{font-size:var(--ui-fs-md);line-height:22px}
.mp-switch__t small{color:var(--ui-muted);font-size:var(--ui-fs-sm);line-height:20px}
.mp-switch__track{position:relative;flex:none;width:48px;height:28px;border-radius:999px;background:var(--ui-surface-2);box-shadow:inset 0 0 0 1px var(--ui-line-strong);transition:background-color var(--ui-dur-ui)}
.mp-switch__track i{position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:var(--ui-surface);box-shadow:0 1px 3px rgb(0 0 0/.3);transition:transform var(--ui-dur-ui) var(--ui-ease)}
.mp-switch[aria-checked="true"] .mp-switch__track{background:var(--ui-inverse);box-shadow:none}
.mp-switch[aria-checked="true"] .mp-switch__track i{transform:translateX(20px);background:var(--ui-on-inverse)}
.mp-fs{margin:16px 0 0;padding:0;border:0;min-width:0}
.mp-fs__l{padding:0;margin-bottom:4px;font-weight:700;font-size:var(--ui-fs-sm)}
.mp-checks{display:grid}
.mp-check{position:relative;display:flex;align-items:center;gap:14px;min-height:56px;padding:6px 10px;margin:0 -10px;border-radius:var(--ui-r-md);cursor:pointer}
.mp-check:hover{background:var(--ui-tint)}
.mp-check__in{position:absolute;opacity:0;width:1px;height:1px;margin:0;pointer-events:none}
.mp-check__box{display:grid;place-items:center;flex:none;width:24px;height:24px;border-radius:7px;border:2px solid var(--ui-line-strong);background:var(--ui-surface);color:transparent;transition:background-color var(--ui-dur-press),border-color var(--ui-dur-press)}
.mp-check__box .lab-icon{width:16px;height:16px}
.mp-check:has(.mp-check__in:checked) .mp-check__box{background:var(--ui-inverse);border-color:var(--ui-inverse);color:var(--ui-on-inverse)}
.mp-check:has(.mp-check__in:focus-visible){outline:3px solid var(--ui-focus);outline-offset:2px}
.mp-check__t{display:grid;min-width:0}
.mp-check__t b{font-weight:600;font-size:var(--ui-fs-md);line-height:22px}
.mp-check__t small{color:var(--ui-muted);font-size:13px;line-height:18px}
.mp-new{display:grid;gap:4px;margin-top:18px;padding-top:16px;border-top:1px solid var(--ui-line)}
.mp-new__l{font-weight:700;font-size:var(--ui-fs-sm)}
.mp-new__hint{color:var(--ui-muted);font-size:13px;line-height:18px}
.mp-new__row{display:flex;flex-wrap:wrap;gap:8px;margin-top:4px}
.mp-input{flex:1 1 180px;min-width:0;height:48px;padding:0 14px;border-radius:var(--ui-r-md);border:1px solid var(--ui-line-strong);background:var(--ui-surface);color:var(--ui-text);font:inherit;font-size:var(--ui-fs-md)}
.mp-input:hover{border-color:var(--ui-text)}
.mp-input[aria-invalid="true"]{border-color:var(--fail,var(--ui-text));border-width:2px}
.mp-new__row .uk-btn{min-height:48px}
.mp-err{display:flex;align-items:center;gap:6px;font-size:var(--ui-fs-sm);line-height:20px;font-weight:600}
.mp-err[hidden]{display:none}
.mp-err .lab-icon{width:16px;height:16px;flex:none}
.mp-note{display:flex;align-items:center;gap:6px;margin-top:14px;color:var(--ui-muted);font-size:13px;line-height:18px}
.mp-note .lab-icon{width:15px;height:15px;flex:none}
.mp-note--lead{margin-top:0;font-size:var(--ui-fs-sm);line-height:20px}
.mp-sheet-out{display:grid;gap:16px;font-size:var(--ui-fs-md);line-height:var(--ui-lh-md)}
.mp-skrow{display:grid;grid-template-columns:44px minmax(0,1fr) 44px;gap:8px 12px;align-items:center;padding:12px 0}
.mp-skrow + .mp-skrow{border-top:1px solid var(--ui-line)}
.mp-skrow__lines{display:grid;gap:7px;min-width:0}
`;
  MP.css = () => K.css("my-places", SHARED_CSS);
  /** a skeleton row in the final row's shape (round avatar, two lines, sticker + thin bar) */
  MP.skRows = (n) => {
    const b = (w, hh, r) => h("span", { class: "uk-skel", style: { width: typeof w === "number" ? w + "px" : w, height: hh + "px", borderRadius: (r == null ? 6 : r) + "px" } });
    return h("div", { class: "mp-skrows", "aria-hidden": "true" }, Array.from({ length: n || 6 }, (_, i) => h("div", { class: "mp-skrow" }, b(44, 44, 999),
      h("span", { class: "mp-skrow__lines" }, b((58 + (i * 7) % 24) + "%", 16), b((38 + (i * 11) % 20) + "%", 12), h("span", { class: "uk-sk-row" }, b(150, 22, 999), b(96, 6, 3))), b(40, 40, 999))));
  };

  /* ================================================================== Home F */

  const CSS = `
.hf-mhead{display:flex;align-items:center;gap:2px;min-height:var(--ui-top-h)}
.hf-title{flex:1 1 auto;min-width:0;margin:0;font-size:var(--ui-fs-2xl);line-height:var(--ui-lh-2xl)}
.hf-head{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:6px 24px;margin-bottom:12px}
.hf-head__t{display:grid;gap:2px;min-width:0}
.hf-sub{color:var(--ui-muted);font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm)}
.hf-grid{display:grid;grid-template-columns:minmax(0,1fr) 392px;gap:32px;align-items:start}
.hf-col{min-width:0}
.hf-tabs{position:sticky;z-index:12;top:0;display:flex;gap:4px;margin:0 calc(-1 * var(--ui-gutter));padding:0 var(--ui-gutter);background:var(--ui-bg);border-bottom:1px solid var(--ui-line)}
.uk-app.is-desktop .hf-tabs{top:var(--ui-top-h);margin:0;padding:0 2px}
.hf-tab{position:relative;display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:50px;padding:0 16px;border:0;background:none;color:var(--ui-muted);font-size:var(--ui-fs-md);font-weight:700;cursor:pointer;transition:color var(--ui-dur-press)}
.hf-tab:hover{color:var(--ui-text)}
.hf-tab[aria-selected="true"]{color:var(--ui-text)}
.hf-tab::after{content:"";position:absolute;left:12px;right:12px;bottom:-1px;height:3px;border-radius:3px 3px 0 0;background:var(--ui-primary);transform:scaleX(0);transition:transform var(--ui-dur-ui) var(--ui-ease)}
.hf-tab[aria-selected="true"]::after{transform:scaleX(1)}
.hf-tab:focus-visible{outline-offset:-3px;border-radius:var(--ui-r-md)}
.hf-tab__n{min-width:22px;height:20px;padding:0 7px;border-radius:999px;background:var(--ui-surface-2);color:var(--ui-text);font-size:12px;font-weight:600;line-height:20px;text-align:center;font-variant-numeric:tabular-nums}
.hf-tab__n[hidden]{display:none}
.uk-app.is-mobile .hf-tab{flex:1 1 0;min-width:0;padding:0 4px}
@container (max-width: 379px){.hf-tab__n{display:none}}
.uk-app.is-mobile .hf-tab::after{left:18%;right:18%}
.hf-legend{display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;margin:10px 0 0;color:var(--ui-muted);font-size:12px;line-height:16px}
.hf-legend .mp-bar__t{width:28px}
.hf-legend__k{display:inline-flex;align-items:center;gap:6px}
.hf-panel[hidden]{display:none}
.hf-panel:focus{outline:none}
.hf-panel:focus-visible{outline:3px solid var(--ui-focus);outline-offset:4px;border-radius:var(--ui-r-md)}
.hf-sec{margin-top:20px}
.hf-sechead{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:2px 12px;margin-bottom:2px}
.hf-sechead h3{margin:0;font-size:var(--ui-fs-lg);line-height:var(--ui-lh-lg)}
.hf-sechead p{color:var(--ui-muted);font-size:13px;line-height:18px}
.hf-lists{margin-top:14px}
.hf-lists .uk-chip[aria-pressed="false"]{background:var(--ui-surface);border-color:var(--ui-line-strong)}
.hf-lists .mp-member__new{border-style:dashed}
.hf-sort{margin-top:6px}
.hf-sort .uk-chip{height:36px}
.hf-sort .uk-chip::after{inset:-4px 0}
.uk-app.is-desktop .hf-box{margin-top:8px;padding:0 16px;border:1px solid var(--ui-line);border-radius:var(--ui-r-lg);background:var(--ui-surface)}
.mp-list{list-style:none;margin:0;padding:0}
.mp-list>li+li{border-top:1px solid var(--ui-line)}
.mp-row{position:relative;display:grid;grid-template-columns:44px minmax(0,1fr) 44px;grid-template-areas:"av body end" "av facts facts";gap:2px 12px;align-items:center;padding:14px 0}
.mp-row>.mp-av{grid-area:av;align-self:start;margin-top:2px}
.mp-row__body{grid-area:body;display:grid;gap:1px;min-width:0}
.mp-row__title{margin:0;font-size:var(--ui-fs-md);line-height:22px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mp-row__link{text-decoration:none}
.mp-row__link:hover{text-decoration:underline;text-underline-offset:3px;text-decoration-thickness:1px}
.mp-row--link .mp-row__link::after{content:"";position:absolute;inset:0;z-index:1}
.mp-row--link .mp-row__link:focus-visible{outline:none}
.mp-row--link .mp-row__link:focus-visible::after{outline:3px solid var(--ui-focus);outline-offset:-2px;border-radius:var(--ui-r-md)}
.mp-row__meta{color:var(--ui-muted);font-size:var(--ui-fs-sm);line-height:20px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mp-row__tags{display:flex;flex-wrap:wrap;gap:2px 10px;color:var(--ui-muted);font-size:12px;line-height:16px}
.mp-tag{display:inline-flex;align-items:center;gap:4px;white-space:nowrap}
.mp-tag .lab-icon{width:13px;height:13px;color:var(--ui-text)}
.mp-row__facts{grid-area:facts;display:flex;flex-wrap:wrap;align-items:center;gap:6px 16px;margin-top:6px;min-width:0}
.mp-row__end{grid-area:end;position:relative;z-index:2;justify-self:end}
.mp-add{width:40px;height:40px}
.mp-add::after{content:"";position:absolute;inset:-2px}
.mp-add .lab-icon{width:20px;height:20px}
.uk-app.is-mobile .mp-row .mp-bar__t{width:36px}
.uk-app.is-mobile .mp-row__facts{gap:6px 12px}
.uk-app.is-desktop .mp-row{grid-template-columns:44px minmax(0,1fr) 198px 108px 44px;grid-template-areas:"av body res risk end";gap:0 14px;padding:12px 10px;margin:0 -10px;border-radius:var(--ui-r-md);cursor:pointer;transition:background-color var(--ui-dur-press)}
.uk-app.is-desktop .mp-row>.mp-av{align-self:center;margin:0}
.uk-app.is-desktop .mp-row__facts{display:contents}
.uk-app.is-desktop .mp-row__res{grid-area:res}
.uk-app.is-desktop .mp-row__risk{grid-area:risk;justify-self:end}
.uk-app.is-desktop .mp-row:hover{background:var(--ui-tint)}
.uk-app.is-desktop .mp-row.is-sel{background:color-mix(in srgb,var(--ui-text) 6%,var(--ui-surface));box-shadow:inset 3px 0 0 var(--ui-text)}
.hf-chg{position:relative;margin-top:16px;padding:16px 18px 6px;border:1px solid var(--ui-line);border-radius:var(--ui-r-lg);background:var(--ui-surface)}
.hf-chg__head{display:grid;grid-template-columns:40px minmax(0,1fr);gap:0 12px;align-items:center}
.hf-chg__ic{display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:var(--ui-primary-ground);color:var(--ui-on-primary-ground)}
.hf-chg__ic .lab-icon{width:20px;height:20px}
.hf-chg__t{margin:0;font-size:var(--ui-fs-lg);line-height:var(--ui-lh-lg)}
.hf-chg__sub{color:var(--ui-muted);font-size:13px;line-height:18px}
.mp-chgs{list-style:none;margin:10px 0 0;padding:0}
.mp-chg{position:relative;display:grid;grid-template-columns:32px minmax(0,1fr);gap:0 12px;padding:12px 0;border-top:1px solid var(--ui-line)}
.mp-chg[hidden]{display:none}
.mp-chg>.mp-av{margin-top:1px}
.mp-chg__body{min-width:0}
.mp-chg__top{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 8px;font-size:var(--ui-fs-sm);line-height:20px}
.mp-chg__name{font-weight:700;text-decoration:none}
.mp-chg__name:hover{text-decoration:underline;text-underline-offset:3px}
.mp-chg__kind{color:var(--ui-muted);font-size:13px}
.hf-chg__more{display:flex;justify-content:flex-start;border-top:1px solid var(--ui-line)}
.hf-chg__none{margin-top:10px;padding:12px 0 10px;border-top:1px solid var(--ui-line);color:var(--ui-muted);font-size:var(--ui-fs-sm);line-height:20px}
.hf-intro{display:grid;gap:12px;justify-items:start;margin-top:18px;padding:24px;border-radius:var(--ui-r-lg);background:var(--ui-primary-ground);color:var(--ui-on-primary-ground)}
.hf-intro__ic{display:grid;place-items:center;width:48px;height:48px;border-radius:50%;background:var(--ui-surface);color:var(--ui-text)}
.hf-intro__ic .lab-icon{width:24px;height:24px}
.hf-intro__t{margin:0;font-size:var(--ui-fs-xl);line-height:var(--ui-lh-xl)}
.hf-intro__p{max-width:52ch;font-size:var(--ui-fs-md);line-height:var(--ui-lh-md)}
.hf-intro__pts{list-style:none;margin:4px 0 0;padding:0;display:grid;gap:8px;width:100%}
.hf-intro__pts li{display:grid;grid-template-columns:36px minmax(0,1fr);gap:0 12px;align-items:center;padding:10px 12px;border-radius:var(--ui-r-md);background:var(--ui-surface);color:var(--ui-text)}
.hf-intro__pts span{grid-row:span 2;display:grid;place-items:center;width:36px;height:36px;border-radius:50%;background:var(--ui-surface-2)}
.hf-intro__pts .lab-icon{width:18px;height:18px}
.hf-intro__pts b{font-size:var(--ui-fs-sm);line-height:20px}
.hf-intro__pts small{color:var(--ui-muted);font-size:13px;line-height:18px}
.hf-intro__acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:4px}
.uk-app.is-desktop .hf-intro__pts{grid-template-columns:repeat(3,minmax(0,1fr))}
.hf-count{margin-top:6px;color:var(--ui-muted);font-size:13px;line-height:18px}
.hf-more{display:flex;justify-content:center;padding:16px 0 6px}
.hf-proto{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin-top:32px;padding:12px 14px;border:1px dashed var(--ui-line-strong);border-radius:var(--ui-r-md);color:var(--ui-muted);font-size:13px;line-height:18px}
.hf-proto__k{font-weight:700;color:var(--ui-text)}
.hf-seg{display:inline-flex;gap:2px;padding:3px;border-radius:999px;background:var(--ui-surface-2)}
.hf-seg button{min-height:40px;padding:0 14px;border:0;border-radius:999px;background:none;color:var(--ui-text);font-size:var(--ui-fs-sm);font-weight:600;cursor:pointer}
.hf-seg button[aria-pressed="true"]{background:var(--ui-surface);box-shadow:var(--ui-shadow-1);font-weight:700}
.hf-aside{position:sticky;top:calc(var(--ui-top-h) + 16px);display:flex;flex-direction:column;gap:12px;height:calc(100cqh - var(--ui-top-h) - 40px);min-height:0}
.hf-sum{flex:none;display:grid;gap:12px;padding:16px 20px 18px;border:1px solid var(--ui-line);border-radius:var(--ui-r-lg);background:var(--ui-surface);--mp-ring:var(--ui-surface)}
.hf-sum__head{display:grid;grid-template-columns:auto minmax(0,1fr);gap:0 14px;align-items:center}
.hf-sum__k{color:var(--ui-muted);font-size:12px;line-height:16px;font-weight:600}
.hf-sum__t{margin:0;font-size:var(--ui-fs-lg);line-height:24px;overflow-wrap:anywhere}
.hf-sum__t a{text-decoration:none}
.hf-sum__t a:hover{text-decoration:underline;text-underline-offset:3px}
.hf-sum__meta{color:var(--ui-muted);font-size:13px;line-height:18px}
.hf-sum__res{display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;font-size:13px;line-height:18px;color:var(--ui-muted)}
.hf-sum__res .uk-status{font-size:13px}
.hf-sum__since{display:grid;gap:2px;padding-top:12px;border-top:1px solid var(--ui-line)}
.hf-sum__since h4{font-family:var(--ui-font);font-size:13px;line-height:18px;letter-spacing:0}
.hf-sum__since .mp-chg__what{margin-top:2px}
.hf-sum__none{color:var(--ui-muted);font-size:13px;line-height:18px}
.hf-sum__lists{display:grid;gap:6px}
.hf-sum__lists h4{font-family:var(--ui-font);font-size:13px;line-height:18px;letter-spacing:0}
.hf-sum__acts{display:grid;grid-template-columns:auto minmax(0,1fr);gap:8px}
.hf-sum__acts .mp-follow{min-width:0}
.hf-sum .mp-member{gap:6px}
.hf-sum .mp-member .uk-chip{height:32px;padding:0 12px;font-size:13px}
.hf-sum .mp-member .uk-chip::after{inset:-6px 0}
.hf-sum .mp-gauge{gap:6px}
.hf-map{position:relative;flex:1 1 auto;min-height:220px;border-radius:var(--ui-r-lg);overflow:hidden;border:1px solid var(--ui-line)}
.hf-map .um{position:absolute;inset:0}
`;

  /** the page skeleton: the real layout in grey (header, tabs, the changes card, avatar rows; desktop: the side panel) */
  function skeleton(root, ctx) {
    const m = ctx.isMobile;
    const b = (w, hh, r) => h("span", { class: "uk-skel", style: { width: typeof w === "number" ? w + "px" : w, height: hh + "px", borderRadius: (r == null ? 8 : r) + "px" } });
    const row = (...k) => h("div", { class: "uk-sk-row" }, k);
    const col = h("div", { style: { display: "grid", gap: "14px", alignContent: "start", minWidth: "0" } },
      row(b(m ? "33%" : 120, 26, 6), b(m ? "33%" : 110, 26, 6), b(m ? "33%" : 100, 26, 6)),
      b("100%", m ? 196 : 176, 16), row(b(132, 36, 999), b(160, 36, 999), b(112, 36, 999)), MP.skRows(m ? 4 : 6));
    const content = m
      ? h("div", { class: "uk-sk-pad" }, col)
      : h("div", { class: "uk-sk-pad" }, h("div", { style: { display: "grid", gap: "6px", marginBottom: "6px" } }, b(200, 30, 6), b(300, 14, 6)),
        h("div", { style: { display: "grid", gridTemplateColumns: "minmax(0,1fr) 392px", gap: "32px" } }, col,
          h("div", { style: { display: "grid", gap: "12px", alignContent: "start" } }, b("100%", 330, 16), b("100%", 400, 16))));
    const lead = m ? h("div", { class: "uk-sk-mhead" }, b(150, 26, 6), h("span", { class: "uk-sk-row" }, b(32, 32, 999), b(32, 32, 999))) : null;
    root.append(h("div", { class: "uk-sk-page uk-sk-page--content " + (m ? "is-mobile" : "is-desktop" + (K.railCollapsed() ? " is-rail-collapsed" : "")), "aria-hidden": "true" },
      m ? [lead, content] : h("div", { class: "uk-sk-main" }, content)));
  }

  UI.register({
    id: "home-f",
    screen: "home",
    option: "f",
    name: "My Places",
    skeleton,
    note: "Beli-style and personal: Following · Nearby · Boston tabs of clean rows (initial avatar, dated result, a thin 0–100 risk bar, lower is better), \"Changes since you followed\" on top, your own lists as chips (Lunch near campus, Date night, New list) and + on any row to follow / save to lists. Desktop: lists in the centre, the selected place and a map on the right (row ↔ pin). Preview signed out at the end of the page; lists are remembered in this browser.",
    mount(root, ctx) {
      K.css("home-f", CSS);
      MP.css();
      ctx.setUrl("/");
      const mobile = ctx.isMobile;
      const app = K.app(root, ctx, { active: "home" });
      const main = app.main;
      main.classList.add("hf");
      // focus never hides under the sticky tabs (WCAG 2.4.11): this page's own scroller pads for them
      ctx.scroller.style.scrollPaddingTop = mobile ? "68px" : "136px";
      const sheet = MP.sheet(ctx, app.el, { announce: app.announce });
      const st = {
        tab: MP.signedIn() ? "following" : "nearby", list: "follow", nearSort: "near", hood: "all", cityShown: mobile ? 12 : 20,
        built: {}, expanded: false, sel: null,
      };
      let mounting = true; // ctx.loading stays as it was at mount; later first visits to a tab get their own short load
      const nearAll = K.data.nearby(400, 1.6);
      const city = K.data.places().slice().sort((a, b) => b.inspected.localeCompare(a.inspected) || (a.name < b.name ? -1 : 1));

      /* ---------------------------------------------------------------- header + tabs */
      const sub = h("p", { class: "hf-sub" });
      const head = mobile
        ? h("div", { class: "hf-mhead" }, h("h2", { class: "hf-title" }, "My places"),
          K.iconButton({ icon: "search", label: "Search restaurants", href: ctx.href("search") }),
          K.iconButton({ icon: "bell", label: "Alerts", href: ctx.href("following"), badge: ctx }))
        : h("div", { class: "hf-head" }, h("div", { class: "hf-head__t" }, h("h2", { class: "hf-title" }, "My places"), sub));
      const TABS = [{ id: "following", label: "Following" }, { id: "nearby", label: "Nearby" }, { id: "boston", label: "Boston" }];
      const panels = {};
      const tabBtns = TABS.map((t, i) => {
        const tid = ctx.uid("tab-" + t.id), pid = ctx.uid("panel-" + t.id);
        const n = h("span", { class: "hf-tab__n", "aria-hidden": "true" });
        const sr = h("span", { class: "sr-only" });
        const b = h("button", { type: "button", role: "tab", class: "hf-tab", id: tid, "aria-controls": pid, "aria-selected": "false", tabindex: "-1", "data-tab": t.id, "data-ui-action": "" }, h("span", null, t.label), n, sr);
        b.n = n; b.sr = sr;
        panels[t.id] = { el: h("div", { class: "hf-panel", role: "tabpanel", id: pid, "aria-labelledby": tid, tabindex: "0", hidden: true }), body: null };
        b.addEventListener("click", () => selectTab(t.id, false, b));
        b.addEventListener("keydown", (e) => {
          const k = e.key, N = TABS.length;
          const j = k === "ArrowRight" ? (i + 1) % N : k === "ArrowLeft" ? (i - 1 + N) % N : k === "Home" ? 0 : k === "End" ? N - 1 : -1;
          if (j < 0) return;
          e.preventDefault();
          selectTab(TABS[j].id, true, tabBtns[j]);
        });
        return b;
      });
      const tabs = h("div", { class: "hf-tabs", role: "tablist", "aria-label": "My places lists" }, tabBtns);
      const legend = h("p", { class: "hf-legend" },
        h("span", { class: "hf-legend__k" }, K.icon("pass"), "Latest City result, dated"),
        h("span", { class: "hf-legend__k" }, h("span", { class: "mp-bar", "aria-hidden": "true" }, h("span", { class: "mp-bar__t" }, h("i", { style: { "--v": "30%" } }))), "Risk: SafePlate's estimate, 0–100, lower is better"));
      function paintCounts() {
        const counts = { following: MP.signedIn() ? A.follows().length : null, nearby: nearAll.length, boston: city.length };
        tabBtns.forEach((b) => { const c = counts[b.dataset.tab]; b.n.textContent = c == null ? "" : String(c); b.n.hidden = c == null; b.sr.textContent = c == null ? "" : ", " + c + " places"; });
        const nl = MP.lists().length;
        sub.textContent = MP.signedIn() ? plural(A.follows().length, "place") + " followed · " + plural(nl, "list") + " · results as of " + K.data.asOfLabel : "Browsing signed out · results as of " + K.data.asOfLabel;
      }

      /* ---------------------------------------------------------------- rows */
      let map = null;
      const rowsByList = new Map(); // tab → the places it shows (for the map)
      function row(p, o) {
        o = o || {};
        const link = h("a", { class: "mp-row__link", href: ctx.href("restaurant") }, p.name);
        link.addEventListener("click", () => A.open(p));
        link.setAttribute("data-fk", "row-" + p.id);
        const add = h("button", { type: "button", class: "uk-ib uk-ib--outline mp-add", "aria-label": "Save " + p.name + " to a list", "aria-haspopup": "dialog", title: "Follow or save to a list", "data-fk": "add-" + p.id }, K.icon("plus"));
        add.addEventListener("click", (e) => { e.stopPropagation(); sheet.save(p, add); });
        const tags = [];
        if (o.tags !== false && MP.signedIn()) {
          if (o.tagFollow && A.isFollowing(p)) tags.push(h("span", { class: "mp-tag" }, K.icon("follow", { filled: true }), "Following"));
          MP.listsFor(p).filter((l) => l.id !== o.inList).slice(0, 2).forEach((l) => tags.push(h("span", { class: "mp-tag" }, K.icon("list"), l.name)));
        }
        const meta = o.meta ? o.meta(p) : [p.neighborhood, A.cuisineOf(p), K.data.distanceLabel(p)];
        const art = h("article", { class: "mp-row" + (mobile ? " mp-row--link" : "") + (st.sel === p ? " is-sel" : ""), "data-license": p.id, "data-ui-origin": "" },
          MP.avatar(p),
          h("div", { class: "mp-row__body" }, h("h4", { class: "mp-row__title" }, link), h("p", { class: "mp-row__meta" }, meta.join(" · ")), tags.length ? h("p", { class: "mp-row__tags" }, tags) : null),
          h("div", { class: "mp-row__facts" }, h("span", { class: "mp-row__res" }, K.status(p.result, p.inspected, { size: "sm" })), h("span", { class: "mp-row__risk" }, MP.bar(p.risk))),
          h("div", { class: "mp-row__end" }, add));
        if (!mobile) {
          // desktop: the row previews in the side panel (click, or focus its name); the name link opens the place page
          art.addEventListener("click", (e) => { if (!e.target.closest("a, button")) select(p, true); });
          link.addEventListener("focus", () => select(p, false));
          art.addEventListener("pointerenter", () => { if (map) map.highlight(p.id); });
          art.addEventListener("pointerleave", () => { if (map) map.highlight(null); });
        }
        return h("li", { "data-id": p.id }, art);
      }
      const list = (places, o) => h("ul", { class: "mp-list", role: "list" }, places.map((p) => row(p, o)));
      const box = (...kids) => h("div", { class: "hf-box" }, kids);
      const secHead = (title, line) => h("div", { class: "hf-sechead" }, h("h3", null, title), line ? h("p", null, line) : null);

      /* ---------------------------------------------------------------- Following */
      function changesCard(follows) {
        const all = [];
        follows.forEach((f) => MP.changes(f.place, f.followedAt.slice(0, 10)).items.forEach((e) => all.push(Object.assign({ place: f.place }, e))));
        all.sort((a, b) => b.date.localeCompare(a.date));
        const nRes = all.filter((e) => e.kind === "result").length, nRisk = all.length - nRes;
        const head = h("div", { class: "hf-chg__head" }, h("span", { class: "hf-chg__ic", "aria-hidden": "true" }, K.icon("history")),
          h("div", null, h("h3", { class: "hf-chg__t" }, "Changes since you followed"),
            h("p", { class: "hf-chg__sub" }, (all.length ? [plural(nRes, "new result"), nRisk ? plural(nRisk, "risk update") : null].filter(Boolean).join(" · ") : "Nothing new") + " · as of " + K.data.asOfLabel)));
        const card = h("section", { class: "hf-chg" }, head);
        if (!all.length) { card.append(h("p", { class: "hf-chg__none" }, "No new City results for the places you follow since you started following them.")); return card; }
        const N = mobile ? 2 : 4;
        const id = ctx.uid("chg");
        const items = all.map((e, i) => {
          const link = h("a", { class: "mp-chg__name", href: ctx.href("restaurant") }, e.place.name);
          link.addEventListener("click", () => A.open(e.place));
          return h("li", { class: "mp-chg", "data-license": e.place.id, "data-ui-origin": "", hidden: i >= N && !st.expanded },
            MP.avatar(e.place, "mp-av--sm"),
            h("div", { class: "mp-chg__body" }, h("p", { class: "mp-chg__top" }, link, h("span", { class: "mp-chg__kind" }, MP.changeKind(e))), MP.changeLines(e)));
        });
        card.append(h("ul", { class: "mp-chgs", id }, items));
        if (all.length > N) {
          const more = h("button", { type: "button", class: "uk-link", "aria-expanded": String(st.expanded), "aria-controls": id }, h("span"), K.icon("chevron-down"));
          const paint = () => { more.firstChild.textContent = st.expanded ? "Show fewer" : "Show all " + all.length + " changes"; more.lastChild.style.transform = st.expanded ? "rotate(180deg)" : ""; more.setAttribute("aria-expanded", String(st.expanded)); };
          more.addEventListener("click", () => {
            st.expanded = !st.expanded;
            items.forEach((li, i) => { if (i >= N) li.hidden = !st.expanded; });
            paint();
            if (st.expanded) { const a = items[N].querySelector("a"); if (a) a.focus({ preventScroll: false }); }
          });
          paint();
          card.append(h("div", { class: "hf-chg__more" }, more));
        }
        return card;
      }
      function signedOutState() {
        const pt = (icon, t, s) => h("li", null, h("span", { "aria-hidden": "true" }, K.icon(icon)), h("b", null, t), h("small", null, s));
        return h("div", { class: "hf-intro" },
          h("span", { class: "hf-intro__ic", "aria-hidden": "true" }, K.icon("follow")),
          h("h3", { class: "hf-intro__t" }, "Keep track of the places you go"),
          h("p", { class: "hf-intro__p" }, "Follow a kitchen and its new City inspection results show up here, each with its date. Keep your own lists too, like Lunch near campus. Searching and browsing stay open to everyone."),
          h("ul", { class: "hf-intro__pts", "aria-label": "What following gives you" },
            pt("bell", "New results, dated", "When the City posts one for a place you follow."),
            pt("history", "What changed", "Results and risk estimate moves since you followed."),
            pt("list", "Your own lists", "Private to you, on every device.")),
          h("div", { class: "hf-intro__acts" },
            K.button({ label: "Sign in or create an account", variant: "primary", href: ctx.href("account") }),
            K.button({ label: "Browse nearby", variant: "secondary", onClick: () => selectTab("nearby", true) })));
      }
      function noFollows() {
        return h("div", { class: "hf-intro" },
          h("span", { class: "hf-intro__ic", "aria-hidden": "true" }, K.icon("follow")),
          h("h3", { class: "hf-intro__t" }, "You're not following any places yet"),
          h("p", { class: "hf-intro__p" }, "Follow a place with + on any row, or from its page. When the City posts a new inspection result for it, you'll see it here with its date, and what changed since you followed."),
          h("div", { class: "hf-intro__acts" },
            K.button({ label: "Browse nearby", variant: "primary", onClick: () => selectTab("nearby", true) }),
            K.button({ label: "Search", variant: "secondary", icon: "search", href: ctx.href("search") })));
      }
      function listChips() {
        const items = [{ id: "follow", label: "Following", n: A.follows().length }].concat(MP.lists().map((l) => ({ id: l.id, label: l.name, n: l.items.length })));
        const btns = items.map((it) => {
          const c = K.chip({ id: it.id, label: it.label, count: it.n, pressed: it.id === st.list, onClick: () => {
            if (st.list === it.id) return;
            st.list = it.id;
            btns.forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.id === st.list)));
            K.load(ctx, listSlot, { trigger: c, skeleton: () => MP.skRows(4), render: () => { renderList(); app.announce(listLabel()); } });
          } });
          c.setAttribute("data-fk", "chip-" + it.id);
          return c;
        });
        const add = K.chip({ label: "New list", icon: "plus", class: "mp-member__new", onClick: () => sheet.create(add, (id) => {
          st.list = id;
          renderFollowing();
          const c = panels.following.el.querySelector('[data-fk="chip-' + id + '"]');
          if (c) c.focus({ preventScroll: true });
        }) });
        add.setAttribute("aria-haspopup", "dialog");
        add.setAttribute("data-fk", "chip-new");
        return K.chipRow(ctx, { label: "Your lists", class: "hf-lists", children: [btns, add] });
      }
      const listLabel = () => {
        if (st.list === "follow") return "Places you follow, " + plural(A.follows().length, "place");
        const l = MP.list(st.list);
        return l ? l.name + ", " + plural(l.items.length, "place") : "";
      };
      let listSlot = h("div");
      function renderList() {
        let places, kids;
        if (st.list === "follow") {
          const follows = A.follows();
          places = follows.map((f) => f.place);
          kids = places.length
            ? [secHead("Places you follow", "Newest result first"), box(list(places, {}))]
            : [noFollows()];
        } else {
          const l = MP.list(st.list);
          if (!l) { st.list = "follow"; return renderList(); }
          places = MP.places(l.id);
          kids = [secHead(l.name, plural(places.length, "place") + " · newest saved first · only you see this list"),
            places.length ? box(list(places, { tagFollow: true, inList: l.id })) : K.empty({ icon: "list", title: "Nothing in " + l.name + " yet", body: "Use + on any place, or its page, to add it to this list.", compact: true })];
        }
        listSlot.replaceChildren(...kids);
        rowsByList.set("following", places);
        syncMap();
      }
      function renderFollowing() {
        const el = panels.following.el;
        MP.keep(el, () => {
          if (!MP.signedIn()) { el.replaceChildren(signedOutState()); rowsByList.set("following", []); syncMap(); return; }
          const follows = A.follows();
          listSlot = h("div", { class: "hf-sec" });
          el.replaceChildren(...[follows.length ? changesCard(follows) : null, listChips(), listSlot].filter(Boolean));
          renderList();
        });
      }

      /* ---------------------------------------------------------------- Nearby */
      const SORTS = { near: (a, b) => K.data.miles(a) - K.data.miles(b), recent: (a, b) => b.inspected.localeCompare(a.inspected), risk: (a, b) => a.risk - b.risk || K.data.miles(a) - K.data.miles(b) };
      function renderNearby(first) {
        const el = panels.nearby.el;
        const slot = h("div");
        const paint = () => {
          const places = nearAll.slice().sort(SORTS[st.nearSort]);
          slot.replaceChildren(box(list(places, { tagFollow: true, meta: (p) => [K.data.distanceLabel(p), p.neighborhood, A.cuisineOf(p)] })));
          rowsByList.set("nearby", places);
          syncMap();
        };
        const sort = K.chips(ctx, { label: "Sort places near you", class: "hf-sort", value: st.nearSort,
          items: [{ id: "near", label: "Nearest" }, { id: "recent", label: "Newest result" }, { id: "risk", label: "Risk, low to high" }],
          onChange: (v) => { st.nearSort = v; K.load(ctx, slot, { skeleton: () => MP.skRows(5), render: () => { paint(); app.announce(plural(nearAll.length, "place") + ", sorted " + (v === "near" ? "nearest first" : v === "recent" ? "by newest result" : "by risk, low to high")); } }); } });
        el.replaceChildren(h("div", { class: "hf-sec" }, secHead("Near " + K.data.here.area, "Within 1.6 mi of you, " + K.data.here.near + " · location used for this list only"), sort, slot));
        if (first) K.load(ctx, slot, { skeleton: () => MP.skRows(6), render: paint }); else paint();
      }

      /* ---------------------------------------------------------------- Boston */
      function renderBoston(first) {
        const el = panels.boston.el;
        const slot = h("div");
        const hoods = [{ id: "all", label: "All neighborhoods" }].concat(K.data.neighborhoods().map((n) => ({ id: n.id, label: n.label, count: n.count })));
        const paint = (focusFrom) => {
          const places = st.hood === "all" ? city : city.filter((p) => p.neighborhood === st.hood);
          const shown = places.slice(0, st.cityShown);
          const kids = [h("p", { class: "hf-count" }, plural(places.length, "kitchen") + (st.hood === "all" ? " in Boston" : " in " + st.hood) + " · newest City result first"),
            box(list(shown, { tagFollow: true, meta: (p) => [p.neighborhood, A.cuisineOf(p)] }))];
          if (places.length > shown.length) {
            kids.push(h("div", { class: "hf-more" }, K.button({ label: "Show more places", variant: "secondary", onClick: () => {
              const from = st.cityShown;
              st.cityShown += mobile ? 12 : 20;
              paint(from);
            } })));
          }
          slot.replaceChildren(...kids);
          rowsByList.set("boston", shown);
          syncMap();
          if (focusFrom != null) { const a = slot.querySelectorAll(".mp-row__link")[focusFrom]; if (a) a.focus(); }
        };
        const chips = K.chips(ctx, { label: "Neighborhood", class: "hf-sort", value: st.hood, items: hoods,
          onChange: (v) => { st.hood = v; st.cityShown = mobile ? 12 : 20; K.load(ctx, slot, { skeleton: () => MP.skRows(5), render: () => { paint(); const n = st.hood === "all" ? city.length : city.filter((p) => p.neighborhood === st.hood).length; app.announce(plural(n, "kitchen") + (st.hood === "all" ? " in Boston" : " in " + st.hood)); } }); } });
        el.replaceChildren(h("div", { class: "hf-sec" }, secHead("All of Boston", "Every licensed kitchen in the City's data · " + city.length + " in this preview"), chips, slot));
        if (first) K.load(ctx, slot, { skeleton: () => MP.skRows(6), render: () => paint() }); else paint();
      }

      const RENDER = { following: renderFollowing, nearby: renderNearby, boston: renderBoston };
      function selectTab(id, focus, trigger) {
        const was = st.tab;
        st.tab = id;
        tabBtns.forEach((b) => { const on = b.dataset.tab === id; b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus(); });
        Object.keys(panels).forEach((k) => { panels[k].el.hidden = k !== id; });
        const first = !st.built[id];
        if (first) { st.built[id] = true; RENDER[id](id !== "following" && !mounting && was !== id); }
        else syncMap();
        // keep the list's start in view: if the page scrolled past the tabs, come back to them
        const sc = ctx.scroller, t = R.topOf(ctx, col) - (mobile ? 0 : 64);
        if (was !== id && sc.scrollTop > t) sc.scrollTop = t;
        if (was !== id && !ctx.reducedMotion) panels[id].el.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 200, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
        if (was !== id && trigger) app.announce(TABS.find((t2) => t2.id === id).label + " tab");
      }

      /* ---------------------------------------------------------------- desktop: selected place + map */
      let sum = null, sumAb = null, panT = 0;
      function select(p, fromClick) {
        if (!p || st.sel === p) return;
        st.sel = p;
        main.querySelectorAll(".mp-row.is-sel").forEach((r) => r.classList.remove("is-sel"));
        main.querySelectorAll('.hf-panel:not([hidden]) .mp-row[data-license="' + p.id + '"]').forEach((r) => r.classList.add("is-sel"));
        if (map) map.select(p.id, { pan: true });
        renderSummary();
        if (fromClick === "map") {
          const r = main.querySelector('.hf-panel:not([hidden]) .mp-row[data-license="' + p.id + '"]');
          if (r && UI.places) UI.places.scrollIntoFrame(r, ctx.scroller, { padTop: 140, padBottom: 24, smooth: true });
        }
      }
      function renderSummary() {
        if (!sum) return;
        const p = st.sel;
        MP.keep(sum, () => {
          if (sumAb) sumAb.abort();
          sumAb = new AbortController();
          if (!p) { sum.replaceChildren(h("p", { class: "hf-sum__none" }, "Pick a place in the list to see it here.")); return; }
          const link = h("a", { href: ctx.href("restaurant") }, p.name);
          link.addEventListener("click", () => A.open(p));
          const since = MP.since(p);
          const ch = MP.changes(p, since.date);
          const kids = [
            h("div", { class: "hf-sum__head" }, MP.avatar(p, "mp-av--lg"),
              h("div", null, h("p", { class: "hf-sum__k" }, "Selected place"), h("h3", { class: "hf-sum__t" }, link), h("p", { class: "hf-sum__meta" }, [A.cuisineOf(p), p.neighborhood, K.data.distanceLabel(p)].join(" · ")))),
            h("p", { class: "hf-sum__res" }, K.status(p.result, p.inspected), h("span", null, "Latest City result · " + R.ago(p.inspected).toLowerCase())),
            MP.gauge(p, { compact: true, caption: false, then: since.kind !== "year" ? { v: ch.riskThen, label: since.start + ", " + fmt(since.date) } : null }),
          ];
          // what changed lives in the centre column (Following) and on the place page; the gauge keeps "since" as a ring
          if (MP.signedIn()) {
            kids.push(h("div", { class: "hf-sum__lists" }, h("h4", null, "In your lists"),
              MP.membership(ctx, p, { announce: app.announce, onNew: (b) => sheet.create(b, (id) => { MP.set(id, p, true, ctx); const c = sum.querySelector('[data-fk="list-' + id + '"]'); if (c) c.focus({ preventScroll: true }); }) })));
          }
          const open = K.button({ label: "Open place page", variant: "secondary", iconEnd: "chevron-right", href: ctx.href("restaurant") });
          open.addEventListener("click", () => A.open(p));
          kids.push(h("div", { class: "hf-sum__acts" }, MP.signedIn() ? MP.followBtn(p, { announce: app.announce }) : K.button({ label: "Sign in to follow", variant: "primary", icon: "follow", href: ctx.href("account") }), open));
          sum.replaceChildren(...kids);
        }, "data-fk");
      }
      function syncMap() {
        if (mobile) return;
        const places = rowsByList.get(st.tab) || [];
        if (map) {
          map.setHere(st.tab === "nearby" ? K.data.here : null);
          // fit with room for the selected pin's tag, the key and the attribution along the edges
          map.setPlaces(places.slice(0, 40), { fit: false });
          if (places.length) map.fit(places.slice(0, 40), { pad: 64, animate: false });
          // once the fit has run (it waits for the map's size), bring the selected pin into view
          clearTimeout(panT);
          panT = setTimeout(() => { if (!ctx.signal.aborted && st.sel && map) map.select(st.sel.id, { pan: true }); }, 80);
        }
        if (!places.length) { st.sel = null; renderSummary(); return; }
        if (!st.sel || places.indexOf(st.sel) === -1) { st.sel = null; select(places[0], false); }
        else { if (map) map.select(st.sel.id, { pan: false }); main.querySelectorAll('.hf-panel:not([hidden]) .mp-row[data-license="' + st.sel.id + '"]').forEach((r) => r.classList.add("is-sel")); }
      }

      /* ---------------------------------------------------------------- preview control (prototype only) */
      const proto = h("div", { class: "hf-proto", role: "group", "aria-label": "Preview state (prototype only)" },
        h("span", { class: "hf-proto__k", "aria-hidden": "true" }, "Preview"));
      const seg = h("div", { class: "hf-seg" });
      const paintProto = () => seg.replaceChildren(...[[true, "Signed in"], [false, "Signed out"]].map(([v, label]) => {
        const b = h("button", { type: "button", "aria-pressed": String(MP.signedIn() === v), "data-fk": "proto-" + v }, label);
        b.addEventListener("click", () => { if (MP.signedIn() === v) return; MP.setSignedIn(v, ctx); refreshAll(); app.announce(v ? "Previewing signed in." : "Previewing signed out."); });
        return b;
      }));
      paintProto();
      proto.append(seg, h("span", null, "Lists are kept in this browser; follows are shared with the other screens."));

      /* ---------------------------------------------------------------- layout */
      Object.keys(panels).forEach((k) => { panels[k].body = panels[k].el; });
      const col = h("div", { class: "hf-col" }, mobile ? null : head, tabs, legend, panels.following.el, panels.nearby.el, panels.boston.el, proto, K.credit());
      if (mobile) main.append(head, col);
      else {
        sum = h("div", { class: "hf-sum" });
        const mapBox = h("div", { class: "hf-map" });
        map = M(ctx, {
          places: [], label: "Map of the places in this list", here: null, fit: true, fitMax: 1350, onLocate: false, legend: "key",
          onSelect: (q) => { if (q) select(q, "map"); else if (st.sel) map.select(st.sel.id, { pan: false }); },
        });
        mapBox.append(map.el);
        main.append(h("div", { class: "hf-grid" }, col, h("aside", { class: "hf-aside", "aria-label": K.label(ctx, "Selected place and map") }, sum, mapBox)));
      }

      function refreshAll() {
        paintCounts();
        paintProto();
        Object.keys(st.built).forEach((k) => { if (st.built[k]) RENDER[k](false); });
        renderSummary();
      }
      // shared state: follows (any screen), lists and the preview (either frame)
      A.on("follows", () => { paintCounts(); if (st.built.following) renderFollowing(); if (st.tab !== "following" && st.built[st.tab]) RENDER[st.tab](false); renderSummary(); }, ctx.signal);
      MP.on(() => { paintCounts(); if (st.built.following) renderFollowing(); if (st.tab !== "following" && st.built[st.tab]) RENDER[st.tab](false); renderSummary(); }, ctx.signal);
      MP.onAccount((d) => { if (d && d.from === ctx) return; if (!MP.signedIn() && st.tab === "following") st.list = "follow"; refreshAll(); }, ctx.signal);

      paintCounts();
      selectTab(st.tab, false);
      mounting = false;
      return { destroy() { if (sumAb) sumAb.abort(); clearTimeout(panT); } };
    },
  });
})();
