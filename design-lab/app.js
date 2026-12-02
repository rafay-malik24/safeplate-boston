/* SafePlate lab: the app kit behind the "App screens" band (S1–S6). Classic script, loaded by lab.js
   before the fx files. Every screen is the same product, so the chrome and the mock app state live
   here, not in each screen:
   - LAB.app.shell(root, ctx, { active }) → the app's top bar (desktop) or top bar + tab bar (phone,
     screen < 700 px), fixed inside the device screen. Nav links jump to the matching lab screen.
   - LAB.app.detail(place) expands a LAB.mock.places() roster place into the fields the API returns
     (EstablishmentDetail + Inspection[] with violations, shared/src/schemas.ts). Deterministic per
     license no.: the latest visit is always the roster's result, date, violation and critical counts.
   - follows, alerts and the open place are shared in memory, so S1/S2/S3 agree as you click around.
   Lab "now" is Nov 28, 2026 (mock data, as of Nov 2026). Written from scratch. */
(function () {
  "use strict";
  const LAB = window.LAB;
  if (!LAB || !LAB.h) return;
  const h = LAB.h;

  let NOW = new Date(2026, 10, 28, 9, 30); // the lab's clock; app-ui.html moves it with LAB.app.setNow()
  const DAY = 86400000;
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const parse = (d) => { if (d instanceof Date) return d; const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(String(d)); return m ? new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0)) : new Date(d); };
  const iso = (d) => { const x = parse(d); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); };
  const dayStart = (d) => { const x = parse(d); return new Date(x.getFullYear(), x.getMonth(), x.getDate()); };

  /* ------------------------------------------------------------------ the roster, indexed */

  let index = null;
  function roster() {
    if (!index) {
      const list = LAB.mock.places(360);
      index = { list, byId: new Map(list.map((p) => [p.id, p])), byName: new Map(list.map((p) => [p.name, p])) };
    }
    return index;
  }
  const place = (key) => roster().byId.get(key) || roster().byName.get(key) || null;

  /* Cuisine is not a City field: the mock derives it from the name (the app needs a tag table for it). */
  const CUISINE = [["Noodle House", "Noodles"], ["Dumpling Room", "Dumplings"], ["Pho", "Vietnamese"], ["Sushi Counter", "Sushi"], ["Curry House", "Indian"], ["Taqueria", "Mexican"], ["Slice", "Pizza"], ["Oyster Bar", "Seafood"], ["Chowder Hall", "Seafood"], ["Bagel Co.", "Bakery"], ["Bakery", "Bakery"], ["Cannoli Shop", "Bakery"], ["Café", "Café"], ["Tea Room", "Café"], ["Diner", "Diner"], ["Grill", "Grill"], ["Kitchen", "American"], ["Market", "Market"]];
  const CUISINE_GROUPS = [
    { id: "bakery", label: "Bakery & café", has: ["Bakery", "Café"] },
    { id: "noodles", label: "Noodles & dumplings", has: ["Noodles", "Dumplings", "Vietnamese"] },
    { id: "seafood", label: "Seafood & sushi", has: ["Seafood", "Sushi"] },
    { id: "grill", label: "Grill & diner", has: ["Grill", "Diner", "American"] },
    { id: "pizza", label: "Pizza", has: ["Pizza"] },
    { id: "mexican", label: "Mexican", has: ["Mexican"] },
    { id: "indian", label: "Indian", has: ["Indian"] },
    { id: "market", label: "Market", has: ["Market"] },
  ];
  const cuisineOf = (p) => { const hit = CUISINE.find((c) => p.name.endsWith(" " + c[0])); return hit ? hit[1] : "Restaurant"; };
  const cuisineGroup = (p) => { const c = cuisineOf(p); const g = CUISINE_GROUPS.find((x) => x.has.indexOf(c) !== -1); return g ? g.id : null; };

  const STREETS = {
    "Back Bay": ["02116", ["Newbury St", "Boylston St", "Dartmouth St", "Exeter St"]],
    Downtown: ["02108", ["Washington St", "Summer St", "Franklin St", "School St"]],
    "North End": ["02113", ["Hanover St", "Salem St", "Richmond St", "Prince St"]],
    Fenway: ["02215", ["Peterborough St", "Boylston St", "Brookline Ave", "Jersey St"]],
    Seaport: ["02210", ["Seaport Blvd", "Northern Ave", "Congress St", "Fan Pier Blvd"]],
    "East Boston": ["02128", ["Meridian St", "Bennington St", "Border St", "Chelsea St"]],
    "Jamaica Plain": ["02130", ["Centre St", "South St", "Washington St", "Green St"]],
    Roxbury: ["02119", ["Warren St", "Dudley St", "Blue Hill Ave", "Malcolm X Blvd"]],
    "South Boston": ["02127", ["Broadway", "E Broadway", "L St", "Dorchester St"]],
    Allston: ["02134", ["Harvard Ave", "Brighton Ave", "Cambridge St", "Commonwealth Ave"]],
    "Beacon Hill": ["02114", ["Charles St", "Cambridge St", "River St", "Myrtle St"]],
    "South End": ["02118", ["Tremont St", "Washington St", "Columbus Ave", "Shawmut Ave"]],
    Chinatown: ["02111", ["Beach St", "Tyler St", "Kneeland St", "Harrison Ave"]],
    Charlestown: ["02129", ["Main St", "Bunker Hill St", "Medford St", "City Sq"]],
    Dorchester: ["02125", ["Dorchester Ave", "Adams St", "Savin Hill Ave", "Bowdoin St"]],
    Brighton: ["02135", ["Washington St", "Market St", "Chestnut Hill Ave", "Cambridge St"]],
    "Mission Hill": ["02120", ["Tremont St", "Huntington Ave", "Parker Hill Ave", "Mission St"]],
  };
  const seedOf = (p) => parseInt(String(p.id).replace(/\D/g, ""), 10) || 1;
  function addressOf(p) {
    const r = LAB.mock.rng(seedOf(p) * 7 + 3);
    const s = STREETS[p.neighborhood] || ["02101", ["Main St"]];
    return { street: (8 + Math.floor(r() * 1180)) + " " + s[1][Math.floor(r() * s[1].length)], zip: s[0] };
  }

  /* risk bands: the same five words as effect 16 */
  const BANDS = [
    { from: 0, to: 19, word: "Very low" }, { from: 20, to: 39, word: "Low" }, { from: 40, to: 59, word: "Moderate" },
    { from: 60, to: 79, word: "Elevated" }, { from: 80, to: 100, word: "High" },
  ];
  const bandOf = (n) => BANDS[Math.max(0, BANDS.findIndex((b) => n <= b.to))];

  /* ------------------------------------------------------------------ violations + inspection history */

  // code, the City's wording, the plain-language line we show first, severity (1 minor · 2 major · 3 critical), category
  const VT = {
    coldHold: ["V-301", "Cold-held food above 41°F", "Some cold food was warmer than 41°F, where bacteria grow quickly.", 3, "temperature"],
    hotHold: ["V-302", "Hot-held food below 135°F", "Some hot food had cooled below 135°F while it waited to be served.", 3, "temperature"],
    pests: ["V-110", "Evidence of rodent or insect activity", "The inspector found signs of mice or insects.", 3, "pests"],
    bareHand: ["V-120", "Bare-hand contact with ready-to-eat food", "Staff handled food that won't be cooked again without gloves or utensils.", 3, "hygiene"],
    crossCont: ["V-140", "Raw animal food stored above ready-to-eat food", "Raw meat was stored where it could drip onto food that won't be cooked.", 3, "storage"],
    handSink: ["V-205", "Hand sink blocked or missing soap", "A hand sink was blocked or had no soap, so staff couldn't wash properly.", 2, "hygiene"],
    sanitize: ["V-410", "Food-contact surfaces not sanitized", "Surfaces that touch food weren't sanitized between uses.", 2, "hygiene"],
    dateMark: ["V-330", "Ready-to-eat food missing date marks", "Prepared food had no date label, so its age couldn't be checked.", 2, "storage"],
    cooler: ["V-512", "Refrigeration unit not holding temperature", "A fridge wasn't keeping food cold enough.", 2, "equipment"],
    manager: ["V-705", "Certified food protection manager not on site", "No certified food-safety manager was on duty.", 2, "documentation"],
    cloths: ["V-210", "Wiping cloths not stored in sanitizer", "Wiping cloths were left out instead of kept in sanitizer.", 1, "hygiene"],
    thermo: ["V-515", "Thermometer missing from cooler", "A fridge had no thermometer to check its temperature.", 1, "equipment"],
    floors: ["V-620", "Floors, walls, or ceilings in disrepair", "Floors, walls or ceilings needed cleaning or repair.", 1, "facility"],
    allergen: ["V-703", "Allergen awareness notice not posted", "The allergen notice for customers wasn't posted.", 1, "documentation"],
    lighting: ["V-630", "Inadequate lighting in food preparation area", "Lighting in a prep area was too dim to work safely.", 1, "facility"],
  };
  const NOTES = {
    coldHold: ["Prepared sauces held at 48°F.", "Cut tomatoes at 46°F in the prep cooler."],
    hotHold: ["Rice held at 118°F on the line.", "Soup at 121°F in the steam well."],
    pests: ["Droppings observed in dry storage.", "Fruit flies near the bar drain."],
    crossCont: ["Raw chicken stored above cut vegetables in the walk-in."],
    cooler: ["Reach-in cooler at 45°F; serviced the same day."],
    dateMark: ["Two containers of cooked rice unlabeled."],
    sanitize: ["Slicer not sanitized between uses."],
  };
  const POOL = { 3: ["coldHold", "hotHold", "pests", "bareHand", "crossCont"], 2: ["handSink", "sanitize", "dateMark", "cooler", "manager"], 1: ["cloths", "thermo", "floors", "allergen", "lighting"] };
  const RESULT_LABEL = { pass: "Pass", conditional: "Conditional pass", fail: "Fail" };
  const SEVERITY = { 3: "Critical", 2: "Major", 1: "Minor" };

  function violationsFor(r, total, critical, result) {
    const rest = Math.max(0, total - critical);
    const major = result === "pass" ? 0 : result === "conditional" ? Math.ceil(rest / 2) : Math.ceil(rest * 0.6);
    const counts = { 3: Math.min(critical, 5), 2: Math.min(major, 5), 1: Math.min(rest - major, 5) };
    const out = [];
    let vid = 1;
    for (const sev of [3, 2, 1]) {
      const pool = POOL[sev].slice();
      for (let i = 0; i < counts[sev] && pool.length; i++) {
        const key = pool.splice(Math.floor(r() * pool.length), 1)[0];
        const t = VT[key];
        const notes = NOTES[key];
        const corrected = sev < 3 ? r() < 0.35 : r() < 0.5;
        out.push({ id: vid++, code: t[0], description: t[1], plain: t[2], severity: sev, category: t[4], status: corrected ? "Corrected" : "Cited", comments: notes && r() < 0.75 ? notes[Math.floor(r() * notes.length)] : null });
      }
    }
    return out;
  }

  const CHAINS = { "Juniper Grill": 3, "Bramble Bagel Co.": 3, "Copper Café": 4 };
  const detailCache = new Map();
  /** EstablishmentDetail + inspections, newest first. */
  function detail(p) {
    p = typeof p === "string" ? place(p) : p;
    if (!p) return null;
    if (detailCache.has(p.id)) return detailCache.get(p.id);
    const r = LAB.mock.rng(seedOf(p));
    const addr = addressOf(p);
    const inspections = [{ date: p.inspected, result: p.result, violations: violationsFor(r, p.violations, p.critical, p.result) }];
    const prevCount = 2 + Math.floor(r() * 3);
    let d = parse(p.inspected).getTime();
    for (let i = 0; i < prevCount; i++) {
      d -= (150 + Math.floor(r() * 220)) * DAY;
      const roll = r();
      const result = roll < 0.66 ? "pass" : roll < 0.9 ? "conditional" : "fail";
      const total = result === "pass" ? Math.floor(r() * 3) : result === "conditional" ? 2 + Math.floor(r() * 3) : 4 + Math.floor(r() * 4);
      const crit = result === "fail" ? 1 + Math.floor(r() * 2) : result === "conditional" ? Math.floor(r() * 2) : 0;
      const visit = { date: iso(new Date(d)), result, violations: violationsFor(r, total, crit, result) };
      // a failed visit is followed by a re-inspection two to three weeks later
      if (result === "fail") {
        const re = d + (14 + Math.floor(r() * 8)) * DAY;
        inspections.push({ date: iso(new Date(re)), result: "pass", violations: violationsFor(r, Math.floor(r() * 2), 0, "pass"), reinspection: true });
      }
      inspections.push(visit);
    }
    inspections.sort((a, b) => b.date.localeCompare(a.date));
    inspections.forEach((v, i) => { v.inspectionId = seedOf(p) * 10 + (inspections.length - i); v.label = RESULT_LABEL[v.result]; });
    const chainCount = CHAINS[p.name] || 0;
    const out = {
      licenseNo: p.id, businessName: p.name, dbaName: null, address: addr.street, zip: addr.zip, neighborhood: p.neighborhood,
      latitude: p.lat, longitude: p.lng, cuisine: cuisineOf(p),
      licenseCategory: /(Market|Bakery|Bagel Co\.|Cannoli Shop)$/.test(p.name) ? "Retail Food" : "Eating & Drinking", licenseStatus: "Active",
      chain: chainCount ? { id: 1 + Object.keys(CHAINS).indexOf(p.name), name: p.name, locationCount: chainCount } : null,
      followerCount: 9 + Math.floor(r() * 80),
      latestResult: { category: p.result, label: RESULT_LABEL[p.result], date: p.inspected },
      riskScore: p.risk, inspections,
    };
    detailCache.set(p.id, out);
    return out;
  }

  /* ------------------------------------------------------------------ shared app state */

  const listeners = new Map();
  function on(name, fn, signal) {
    if (!listeners.has(name)) listeners.set(name, new Set());
    listeners.get(name).add(fn);
    const off = () => listeners.get(name).delete(fn);
    if (signal) signal.addEventListener("abort", off);
    return off;
  }
  function emit(name, detail) { (listeners.get(name) || []).forEach((fn) => { try { fn(detail); } catch (e) { console.error("[lab] app listener " + name + " threw:", e); } }); }

  const FOLLOWS0 = [["Ferry Grill", "2026-06-12"], ["Wharf Oyster Bar", "2026-04-03"], ["Juniper Grill", "2026-09-30"], ["Sparrow Grill", "2026-02-18"], ["Ferry Café", "2025-12-07"], ["Cobble Market", "2026-05-21"]];
  // kind "result" = a new City result for a followed place; "score" = SafePlate's estimate moved (needs a kind field on Alert)
  const ALERTS0 = [
    { alertId: 6, kind: "result", name: "Wharf Oyster Bar", createdAt: "2026-11-28T07:02", isRead: false },
    { alertId: 5, kind: "score", name: "Juniper Grill", from: 52, to: 61, createdAt: "2026-11-27T07:01", isRead: false },
    { alertId: 4, kind: "result", name: "Ferry Café", createdAt: "2026-10-29T07:00", isRead: true },
    { alertId: 3, kind: "result", name: "Sparrow Grill", createdAt: "2026-08-25T07:00", isRead: true },
    { alertId: 2, kind: "result", name: "Cobble Market", createdAt: "2026-07-21T07:00", isRead: true },
  ];
  /** the alert that arrives live in S3 (toast) */
  const INCOMING = { alertId: 7, kind: "result", name: "Ferry Grill", createdAt: "2026-11-28T09:30", isRead: false };

  const state = { follows: new Map(), alerts: [], current: "Juniper Grill", arrived: false };
  function reset() {
    state.follows = new Map(FOLLOWS0.map(([n, at]) => [place(n).id, at]));
    state.alerts = ALERTS0.map((a) => ({ ...a }));
    state.arrived = false;
  }

  function alertView(a) {
    const p = place(a.name);
    const d = detail(p);
    const visit = d.inspections[0];
    const prev = d.inspections[1] || null;
    return { ...a, place: p, detail: d, licenseNo: p.id, businessName: p.name, inspectionDate: visit.date, result: visit.result, visit, prev };
  }

  /** "Just now" · "12 min ago" · "2 h ago" · "Yesterday" · "Oct 29" */
  function relTime(t) {
    const x = parse(t), ms = NOW - x;
    if (ms < 60000) return "Just now";
    if (ms < 3600000) return Math.round(ms / 60000) + " min ago";
    const days = Math.round((dayStart(NOW) - dayStart(x)) / DAY);
    if (days === 0) return Math.round(ms / 3600000) + " h ago";
    if (days === 1) return "Yesterday";
    return MONTHS[x.getMonth()] + " " + x.getDate() + (x.getFullYear() !== NOW.getFullYear() ? ", " + x.getFullYear() : "");
  }
  /** "Today" · "3 days ago" · "2 weeks ago" · "2 months ago" · "1 year ago" (for inspection dates) */
  function ago(t) {
    const days = Math.round((dayStart(NOW) - dayStart(t)) / DAY);
    if (days <= 0) return "Today";
    if (days === 1) return "Yesterday";
    if (days < 14) return days + " days ago";
    if (days < 60) return Math.round(days / 7) + " weeks ago";
    if (days < 730) { const m = Math.round(days / 30.44); return m + (m === 1 ? " month ago" : " months ago"); }
    const y = Math.floor(days / 365.25);
    return y + (y === 1 ? " year ago" : " years ago");
  }
  /** "Today" · "Yesterday" · "Thu, Oct 29" (grouping heading) */
  function dayLabel(t) {
    const x = parse(t), days = Math.round((dayStart(NOW) - dayStart(x)) / DAY);
    if (days === 0) return "Today";
    if (days === 1) return "Yesterday";
    return WEEKDAYS[x.getDay()] + ", " + MONTHS[x.getMonth()] + " " + x.getDate() + (x.getFullYear() !== NOW.getFullYear() ? ", " + x.getFullYear() : "");
  }
  const clock = (t) => { const x = parse(t); const hh = x.getHours(), mm = String(x.getMinutes()).padStart(2, "0"); return (hh % 12 || 12) + ":" + mm + (hh < 12 ? " AM" : " PM"); };

  /* ------------------------------------------------------------------ chrome */

  const NAV = [
    { id: "nearby", label: "Nearby", icon: "map", target: null },
    { id: "search", label: "Search", icon: "search", target: "eS1" },
    { id: "insights", label: "Insights", icon: "chart", target: "eS4" },
    { id: "following", label: "Following", icon: "follow", target: "eS3" },
  ];
  const linkTo = (target) => (target && document.getElementById(target) ? "#" + target : null);

  /**
   * LAB.app.shell(root, ctx, { active: "search" | "following" | …, label })
   * → { el, main, top, setCompact(node | null) }. The main area is a div (the lab page already has <main>).
   */
  function shell(root, ctx, opts) {
    opts = opts || {};
    const unread = () => state.alerts.filter((a) => !a.isRead).length;
    const counts = [];
    const navItem = (n, cls) => {
      const href = linkTo(n.target);
      const count = n.id === "following" ? h("span", { class: "app-count", "aria-hidden": "true" }) : null;
      if (count) counts.push(count);
      const a = h("a", { class: cls, href, "aria-current": n.id === opts.active ? "page" : null, "aria-disabled": href ? null : "true", title: href ? null : n.label + " is not part of this lab band" },
        cls === "app-tab" ? h("span", { class: "app-tab__pill", "aria-hidden": "true" }, LAB.icon(n.icon)) : null,
        h("span", { class: "app-tab__label" }, n.label), count, count ? h("span", { class: "sr-only app-count-sr" }) : null);
      return a;
    };
    const bellDot = h("span", { class: "app-dot", "aria-hidden": "true" });
    const bell = h("a", { class: "app-ib app-bell", href: linkTo("eS3") }, LAB.icon("bell"), bellDot);
    const compact = h("div", { class: "app-compact", "aria-hidden": "true" });
    const top = h("header", { class: "app-top" },
      h("a", { class: "app-brand lab-display", href: linkTo("eS1"), "aria-label": "SafePlate Boston, search" }, "SafePlate", h("i", { "aria-hidden": "true" })),
      compact,
      h("nav", { class: "app-nav", "aria-label": "SafePlate" }, NAV.map((n) => navItem(n, "app-nav__a"))),
      h("div", { class: "app-tools" }, bell));
    const tabs = h("nav", { class: "app-tabs", "aria-label": "SafePlate" }, NAV.map((n) => navItem(n, "app-tab")));
    const main = h("div", { class: "app-main" });
    const el = h("div", { class: "app" + (opts.class ? " " + opts.class : "") }, top, main, tabs);
    root.append(el);

    let override = null;
    function paintCount() {
      const n = override != null ? override : unread();
      counts.forEach((c) => { c.textContent = String(n); c.hidden = n === 0; });
      el.querySelectorAll(".app-count-sr").forEach((s) => { s.textContent = n ? ", " + n + " unread alert" + (n === 1 ? "" : "s") : ""; });
      bellDot.hidden = n === 0;
      bell.setAttribute("aria-label", "Alerts" + (n ? ", " + n + " unread" : ""));
    }
    paintCount();
    on("alerts", paintCount, ctx.signal);
    on("alerts-pop", () => {
      if (ctx.reducedMotion) return;
      ctx.add(() => {
        gsap.fromTo(bellDot, { scale: 0 }, { scale: 1, duration: 0.5, ease: "back.out(3)" });
        gsap.fromTo(counts, { scale: 0.6 }, { scale: 1, duration: 0.5, ease: "back.out(3)" });
      });
    }, ctx.signal);
    return {
      el, main, top,
      /** show this unread count instead of the shared one (null = shared); e.g. a new account's empty state */
      overrideUnread(n) { override = n; paintCount(); },
      /** a compact title (e.g. the place name) shown in the phone top bar while the page title is scrolled away */
      setCompact(node) { compact.replaceChildren(...(node ? [node] : [])); el.classList.toggle("has-compact", !!node); },
    };
  }

  /** Follow toggle (heart): aria-pressed + label, writes the shared follows. */
  function followButton(p, opts) {
    opts = opts || {};
    const btn = h("button", { type: "button", class: "app-follow" + (opts.class ? " " + opts.class : "") });
    const paint = () => {
      const on = state.follows.has(p.id);
      btn.setAttribute("aria-pressed", String(on));
      if (opts.text) btn.replaceChildren(LAB.icon(on ? "check" : "follow"), h("span", null, on ? "Following" : "Follow"), h("span", { class: "sr-only" }, " " + p.name));
      else { btn.replaceChildren(LAB.icon("follow")); btn.setAttribute("aria-label", "Follow " + p.name); }
    };
    btn.addEventListener("click", () => { setFollow(p, !state.follows.has(p.id)); });
    paint();
    if (opts.signal) on("follows", paint, opts.signal);
    btn.paint = paint;
    return btn;
  }
  function setFollow(p, v, at) {
    if (v) state.follows.set(p.id, at || iso(NOW)); else state.follows.delete(p.id);
    emit("follows", { id: p.id, on: v });
  }

  /** Open a place on the detail screen (S2). Pair with href="#eS2" so the lab jumps there. */
  function open(p) {
    p = typeof p === "string" ? place(p) : p;
    if (!p) return;
    state.current = p.name;
    emit("open", { id: p.id });
  }

  reset();

  LAB.app = {
    get now() { return NOW; }, parse, iso, relTime, ago, dayLabel, clock, MONTHS,
    /**
     * setNow(date): move the mock clock (app-ui.html sets Nov 1, 2026, the data's as-of). Alert times shift by the
     * same amount, so "Today", "Yesterday" and score-change dates stay consistent and never pass the new now.
     */
    setNow(d) {
      const delta = d - NOW;
      if (!delta) return;
      const shift = (t) => { const x = new Date(parse(t).getTime() + delta); return iso(x) + "T" + String(x.getHours()).padStart(2, "0") + ":" + String(x.getMinutes()).padStart(2, "0"); };
      ALERTS0.forEach((a) => { a.createdAt = shift(a.createdAt); });
      INCOMING.createdAt = shift(INCOMING.createdAt);
      NOW = d;
      state.alerts = ALERTS0.map((a) => ({ ...a }));
      state.arrived = false;
      emit("alerts");
    },
    places: () => roster().list, place, detail, cuisineOf, cuisineGroup, CUISINE_GROUPS, address: addressOf,
    BANDS, band: bandOf, SEVERITY, RESULT_LABEL,
    shell, followButton, open, on, emit, reset,
    get current() { return place(state.current); },
    follows: () => Array.from(state.follows, ([id, at]) => ({ place: place(id), followedAt: at })).sort((a, b) => b.place.inspected.localeCompare(a.place.inspected)),
    isFollowing: (p) => state.follows.has((typeof p === "string" ? place(p) : p).id),
    setFollow,
    alerts: () => state.alerts.map(alertView),
    /** the latest risk-estimate change for a place, if an alert recorded one */
    scoreChange: (p) => { const a = state.alerts.find((x) => x.kind === "score" && place(x.name) === p); return a ? { from: a.from, to: a.to, at: a.createdAt } : null; },
    unread: () => state.alerts.filter((a) => !a.isRead).length,
    markRead(ids) { let n = 0; state.alerts.forEach((a) => { if ((ids == null || ids.indexOf(a.alertId) !== -1) && !a.isRead) { a.isRead = true; n++; } }); if (n) emit("alerts"); },
    /** S3: the live alert (once per page view unless reset) */
    arrive() { if (state.arrived) return null; state.arrived = true; state.alerts.unshift({ ...INCOMING }); emit("alerts"); emit("alerts-pop"); return alertView(state.alerts[0]); },
    get arrived() { return state.arrived; },
    resetAlerts() { state.alerts = ALERTS0.map((a) => ({ ...a })); state.arrived = false; emit("alerts"); },
    clearFollows() { state.follows.clear(); emit("follows", {}); },
    restoreFollows() { state.follows = new Map(FOLLOWS0.map(([n, at]) => [place(n).id, at])); emit("follows", {}); },
  };
})();
