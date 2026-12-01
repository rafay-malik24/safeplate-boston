/* SafePlate effects lab: the shell. Classic script, works from file:// (no ES-module imports).
   Registry, index + live previews, isolated effect sections, type/icon/motion/pause switchers,
   picks + notes + "Copy my picks", WebGL budget, QA hooks. Effect contract: README.md. */
(function () {
  "use strict";

  const LAB = (window.LAB = window.LAB || {});
  const doc = document;
  const html = doc.documentElement;
  const SVGNS = "http://www.w3.org/2000/svg";
  const params = new URLSearchParams(location.search);
  const QA = params.has("qa");
  const ONLY = (params.get("only") || "").split(",").map((s) => s.trim()).filter(Boolean);
  const WITH_FIXTURE = params.has("fixture");
  const MAX_GL = 3;
  LAB.version = "1C-shell-1";
  // app-ui.html sets window.LAB_CORE_ONLY: it gets the shared pieces (h, copy, mock roster, media, icons,
  // status, palettes/type data via LAB.core) and none of the effects-lab shell below them.
  const CORE_ONLY = !!window.LAB_CORE_ONLY;

  if (!CORE_ONLY) {
    if (!window.gsap || !window.ScrollTrigger || !window.Lenis) {
      const p = doc.createElement("p");
      p.className = "fx-error";
      p.textContent = "The lab's libraries (GSAP, Lenis) didn't load. It needs an internet connection for cdn.jsdelivr.net.";
      doc.body.prepend(p);
      return;
    }
    gsap.registerPlugin(ScrollTrigger, SplitText, Flip, Draggable, InertiaPlugin, CustomEase, DrawSVGPlugin, MorphSVGPlugin);
    ScrollTrigger.config({ ignoreMobileResize: true });
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  }

  /* ------------------------------------------------------------------ utilities */

  function append(el, kids) {
    for (const kid of kids) {
      if (kid == null || kid === false) continue;
      if (Array.isArray(kid)) append(el, kid);
      else el.append(kid instanceof Node ? kid : String(kid));
    }
    return el;
  }
  /** h("div", { class, text, style: {…, "--var": v}, dataset, onclick, …attrs }, ...children). "svg:path" for SVG. */
  function h(tag, props) {
    const el = tag.startsWith("svg:") ? doc.createElementNS(SVGNS, tag.slice(4)) : doc.createElement(tag);
    if (props) {
      for (const k in props) {
        const v = props[k];
        if (v == null || v === false) continue;
        if (k === "class") el.setAttribute("class", v);
        else if (k === "text") el.textContent = v;
        else if (k === "style" && typeof v === "object") {
          for (const s in v) if (s.indexOf("-") !== -1) el.style.setProperty(s, v[s]); else el.style[s] = v[s];
        } else if (k === "dataset") Object.assign(el.dataset, v);
        else if (k.length > 2 && k[0] === "o" && k[1] === "n" && typeof v === "function") el.addEventListener(k.slice(2).toLowerCase(), v);
        else if (k === "value") el.value = v;
        else if (typeof v === "boolean" && k in el) el[k] = v;
        else el.setAttribute(k, v === true ? "" : String(v));
      }
    }
    return append(el, Array.prototype.slice.call(arguments, 2));
  }
  LAB.h = h;
  const $ = (sel, root) => (root || doc).querySelector(sel);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const emit = (name, detail) => window.dispatchEvent(new CustomEvent(name, { detail }));

  function loadScript(src, ordered) {
    return new Promise((resolve) => {
      const s = doc.createElement("script");
      s.src = src;
      s.async = !ordered;
      s.onload = () => resolve(true);
      s.onerror = () => { s.remove(); resolve(false); };
      doc.body.append(s);
    });
  }
  const cssLoaded = new Set();
  function loadCss(urls) {
    for (const url of urls || []) {
      if (cssLoaded.has(url)) continue;
      cssLoaded.add(url);
      doc.head.append(h("link", { rel: "stylesheet", href: url }));
    }
  }

  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  function parseDate(d) {
    if (d instanceof Date) return d;
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(d || ""));
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date(d);
  }
  const pad = (n) => String(n).padStart(2, "0");
  const isoDate = (d) => { const x = parseDate(d); return isNaN(x) ? "" : x.getFullYear() + "-" + pad(x.getMonth() + 1) + "-" + pad(x.getDate()); };
  /** "2026-11-12" | Date → "Nov 12, 2026" */
  LAB.formatDate = (d) => { const x = parseDate(d); return isNaN(x) ? String(d == null ? "" : d) : MONTHS[x.getMonth()] + " " + x.getDate() + ", " + x.getFullYear(); };

  /* ------------------------------------------------------------------ storage */

  const STORE_KEY = "safeplate-lab-v1";
  const store = { picks: {}, notes: {}, type: null, icons: null };
  if (!QA && !CORE_ONLY) {
    try { Object.assign(store, JSON.parse(localStorage.getItem(STORE_KEY) || "{}")); } catch (e) { /* storage blocked */ }
  }
  let saveTimer = 0;
  function flush() { if (QA || CORE_ONLY) return; try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (e) { /* storage blocked */ } }
  function save() { clearTimeout(saveTimer); saveTimer = setTimeout(flush, 200); }
  window.addEventListener("pagehide", flush);
  function sessionGet(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function sessionSet(k, v) { try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch (e) { /* blocked */ } }

  /* ------------------------------------------------------------------ copy + mock data */

  LAB.copy = {
    brand: "SafePlate Boston",
    ideas: {
      1: { name: "Behind the kitchen door", short: "Behind the kitchen door", headline: "Know the kitchen before you order.", line: "Every inspection the City of Boston publishes, in plain language." },
      2: { name: "Safe near you, on a map", short: "Safe near you", headline: "What's safe to eat near you", line: "Open the map and see the latest result for every kitchen around you." },
      3: { name: "Every restaurant's inspection story", short: "Inspection story", headline: "Every kitchen has a story.", line: "Each visit, each violation, each fix, in order, with its date." },
      4: { name: "What the risk score means", short: "Risk score", headline: "One number, read plainly.", line: "A 0–100 estimate built from recent inspections. Lower is better." },
      5: { name: "Follow + alerts when a place fails", short: "Follow + alerts", headline: "Know when something changes.", line: "Follow the places you love. We tell you when a new result comes in." },
      6: { name: "Boston-wide insights", short: "Boston-wide insights", headline: "How Boston's kitchens are doing", line: "Pass rates, common violations and neighborhoods, updated with every release." },
      7: { name: "Data from the City of Boston", short: "City data", headline: "Public data, read carefully.", line: "Data: City of Boston, Analyze Boston. We show it; we never edit it." },
    },
    credit: "Data: City of Boston, Analyze Boston.",
    asOf: "Nov 2026",
    stats: { establishments: 3184, inspectionsLastYear: 9412, neighborhoods: 23, passRate: 0.71, criticalLastYear: 1260, asOfIso: "2026-11-01" },
    neighborhoods: ["Allston", "Back Bay", "Bay Village", "Beacon Hill", "Brighton", "Charlestown", "Chinatown", "Dorchester", "Downtown", "East Boston", "Fenway", "Hyde Park", "Jamaica Plain", "Mattapan", "Mission Hill", "North End", "Roslindale", "Roxbury", "South Boston", "South End", "West End", "West Roxbury", "Seaport"],
    steps: [
      { n: "01", title: "An inspector visits", body: "City of Boston inspectors check kitchens on a schedule and after complaints." },
      { n: "02", title: "Violations are recorded", body: "Each one is graded minor, major, or critical, with the inspector's notes." },
      { n: "03", title: "A result is published", body: "Pass, conditional pass, or fail, with the date. We show the date every time." },
      { n: "04", title: "We read the pattern", body: "SafePlate's risk estimate weighs the last 24 months, recent visits counting most." },
    ],
  };

  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const FIRST = ["Bramble", "Harbor", "Copper", "Juniper", "Lantern", "Saltbox", "Tidewater", "Fig & Fennel", "Granite", "Cobble", "Marigold", "Wharf", "Sparrow", "Kettle", "Ember", "Clover", "Beacon", "Orchard", "Ferry", "Larkspur"];
  const SECOND = ["Kitchen", "Noodle House", "Bagel Co.", "Taqueria", "Oyster Bar", "Dumpling Room", "Bakery", "Pho", "Slice", "Curry House", "Diner", "Café", "Sushi Counter", "Cannoli Shop", "Chowder Hall", "Grill", "Market", "Tea Room"];
  /** Cluster centres with the neighborhood they sit in (a place's label always matches its position). */
  const CENTERS = [[42.3505, -71.0763, "Back Bay"], [42.3601, -71.0589, "Downtown"], [42.3647, -71.0542, "North End"], [42.3398, -71.0892, "Fenway"], [42.3519, -71.0552, "Seaport"], [42.3736, -71.0395, "East Boston"], [42.3076, -71.1144, "Jamaica Plain"], [42.3188, -71.0846, "Roxbury"], [42.3324, -71.0465, "South Boston"], [42.3496, -71.1324, "Allston"], [42.3584, -71.0598, "Downtown"], [42.3601, -71.0705, "Beacon Hill"], [42.3410, -71.0770, "South End"], [42.3506, -71.0621, "Chinatown"], [42.3782, -71.0602, "Charlestown"], [42.3016, -71.0676, "Dorchester"], [42.3464, -71.1627, "Brighton"], [42.3296, -71.1062, "Mission Hill"]];
  /**
   * One canonical roster of fictional places (every FIRST × SECOND name once, ≈ 70 % pass / 20 %
   * conditional / 10 % fail): a name always has the same neighborhood, result, date and position in
   * every effect. places(n, seed) picks n distinct places from it (seed 7 = roster order); n above the
   * roster size repeats places (same facts) for dot clouds only.
   */
  let roster = null;
  function canon() {
    if (roster) return roster;
    const r = rng(7);
    const names = [];
    for (const a of FIRST) for (const b of SECOND) names.push(a + " " + b);
    for (let i = names.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = names[i]; names[i] = names[j]; names[j] = t; }
    roster = names.map((name) => {
      const c = CENTERS[Math.floor(r() * CENTERS.length)];
      const u = r(), v = r();
      const rad = Math.min(Math.sqrt(-2 * Math.log(u + 1e-9)), 2) * 0.004; // stays within its neighborhood
      const lat = c[0] + rad * Math.cos(2 * Math.PI * v);
      const lng = c[1] + rad * 1.35 * Math.sin(2 * Math.PI * v);
      const roll = r();
      const result = roll < 0.7 ? "pass" : roll < 0.9 ? "conditional" : "fail";
      const risk = Math.round(result === "pass" ? 5 + r() * 30 : result === "conditional" ? 30 + r() * 35 : 60 + r() * 38);
      const day = 1 + Math.floor(r() * 300);
      const inspected = new Date(Date.UTC(2026, 0, 1) + day * 86400000).toISOString().slice(0, 10);
      const violations = result === "pass" ? Math.floor(r() * 3) : result === "conditional" ? 2 + Math.floor(r() * 4) : 4 + Math.floor(r() * 6);
      return {
        id: "L-" + (100000 + Math.floor(r() * 899999)),
        name,
        neighborhood: c[2],
        lat: +lat.toFixed(5), lng: +lng.toFixed(5), result, risk, inspected, violations,
        critical: result === "fail" ? 1 + Math.floor(r() * 3) : result === "conditional" ? Math.floor(r() * 2) : 0,
      };
    });
    return roster;
  }
  function places(n, seed) {
    n = n == null ? 120 : n;
    const all = canon();
    const order = all.map((_, i) => i);
    if (seed != null && seed !== 7) {
      const r = rng(seed);
      for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = order[i]; order[i] = order[j]; order[j] = t; }
    }
    const out = [];
    for (let i = 0; i < n; i++) out.push({ ...all[order[i % all.length]] });
    return out;
  }
  LAB.mock = { rng, places };

  /* ------------------------------------------------------------------ media */

  const MEDIA = (LAB.media = window.LAB_MEDIA || {});
  const hidden = (obj, name, value) => Object.defineProperty(obj, name, { value, enumerable: false });
  hidden(MEDIA, "ids", (filter) => Object.keys(MEDIA).filter((id) => !filter || MEDIA[id].kind === filter || MEDIA[id].group === filter || (MEDIA[id].tags || []).indexOf(filter) !== -1));
  hidden(MEDIA, "url", (id, minWidth) => {
    const m = MEDIA[id];
    if (!m) return "";
    if (m.kind === "video") return m.poster;
    const w = m.widths.find((x) => x >= (minWidth || 960)) || m.widths[m.widths.length - 1];
    return m.stem + "-" + w + ".webp";
  });
  hidden(MEDIA, "img", (id, opts) => {
    opts = opts || {};
    const m = MEDIA[id];
    if (!m) throw new Error("LAB.media: unknown id " + id);
    const src = m.kind === "video" ? m.poster : m.src;
    return h("img", {
      src, srcset: m.srcset || null, sizes: m.srcset ? opts.sizes || "100vw" : null,
      alt: opts.alt != null ? opts.alt : m.alt, width: m.w, height: m.h,
      loading: opts.eager ? "eager" : "lazy", decoding: "async", draggable: "false", class: opts.class || null,
    });
  });
  hidden(MEDIA, "video", (id, opts) => {
    opts = opts || {};
    const m = MEDIA[id];
    if (!m || m.kind !== "video") throw new Error("LAB.media.video: not a video id " + id);
    const v = h("video", { src: m.src, poster: m.poster, preload: "metadata", width: m.w, height: m.h, class: opts.class || null, "aria-hidden": "true" });
    v.muted = true; v.defaultMuted = true; v.playsInline = true; v.loop = opts.loop !== false;
    return v;
  });
  const texCache = new Map();
  /** WebGL-safe image: Chrome refuses file:// images in texImage2D, so this loads a data-URI copy
      (textures/<id>-<480|960>.js, generated by qa/media.mjs). Resolves to a decoded HTMLImageElement. */
  hidden(MEDIA, "texture", (id, width) => {
    const w = (width || 960) <= 480 ? 480 : 960;
    const key = id + "-" + w;
    if (!texCache.has(key)) {
      texCache.set(key, loadScript("textures/" + key + ".js").then(() => {
        const uri = window.LAB_TEX && window.LAB_TEX[key];
        if (!uri) throw new Error("texture " + key + " missing: run node design-lab/qa/media.mjs");
        const img = new Image();
        img.src = uri;
        return img.decode().then(() => img);
      }));
    }
    return texCache.get(key);
  });

  /* ------------------------------------------------------------------ type + icons data */

  const TI = window.LAB_TYPE_ICONS || { type: [], icons: [] };
  /* The lab's own fallback glyphs (24 × 24 stroke, drawn for the lab): used when a set lacks a concept. */
  const BASE_ICONS = {
    pass: '<circle cx="12" cy="12" r="9"/><path d="m8.4 12.4 2.5 2.5 4.8-5"/>',
    conditional: '<path d="M10.6 4.3a1.6 1.6 0 0 1 2.8 0l7.4 13.4a1.6 1.6 0 0 1-1.4 2.3H4.6a1.6 1.6 0 0 1-1.4-2.3Z"/><path d="M12 9.5v4.2"/><path d="M12 16.8h.01"/>',
    fail: '<path d="M8.3 3h7.4L21 8.3v7.4L15.7 21H8.3L3 15.7V8.3Z"/><path d="m9.4 9.4 5.2 5.2m0-5.2-5.2 5.2"/>',
    pin: '<path d="M12 21.2s-6.6-5.7-6.6-11.1a6.6 6.6 0 0 1 13.2 0c0 5.4-6.6 11.1-6.6 11.1Z"/><circle cx="12" cy="10.1" r="2.4"/>',
    locate: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.2"/><path d="M12 2.5V5M12 19v2.5M2.5 12H5M19 12h2.5"/>',
    search: '<circle cx="10.8" cy="10.8" r="6.3"/><path d="m15.6 15.6 4.9 4.9"/>',
    filter: '<path d="M4 7.2h9.6M18 7.2h2M4 16.8h4M12.4 16.8H20"/><circle cx="15.8" cy="7.2" r="2.2"/><circle cx="10.2" cy="16.8" r="2.2"/>',
    map: '<path d="M9 4.5 3.5 6.8v12.7L9 17.2l6 2.3 5.5-2.3V4.5L15 6.8Z"/><path d="M9 4.5v12.7M15 6.8v12.7"/>',
    list: '<path d="M9 7h11M9 12h11M9 17h11"/><path d="M4.5 7h.01M4.5 12h.01M4.5 17h.01"/>',
    bell: '<path d="M6.2 16.6v-5.4a5.8 5.8 0 0 1 11.6 0v5.4l1.6 1.9H4.6Z"/><path d="M10 21.1h4"/>',
    follow: '<path d="M12 19.6 4.7 12.4a4.3 4.3 0 0 1 6.1-6.1L12 7.5l1.2-1.2a4.3 4.3 0 0 1 6.1 6.1Z"/>',
    kitchen: '<path d="M7 14.5V20h10v-5.5"/><path d="M7 14.5a4 4 0 0 1-.6-7.9 5.6 5.6 0 0 1 11.2 0 4 4 0 0 1-.6 7.9Z"/><path d="M7 17h10"/>',
    utensils: '<path d="M6 3.2v4.9a2.5 2.5 0 0 0 5 0V3.2"/><path d="M8.5 3.2v17.6"/><path d="M17.6 20.8V3.4c-2.3 1-3.4 3.7-3.4 7.2v2.8h3.4"/>',
    calendar: '<rect x="3.6" y="5.2" width="16.8" height="15.2" rx="2.2"/><path d="M3.6 9.8h16.8M8.2 3.2v4M15.8 3.2v4"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7.2V12l3.4 2.1"/>',
    chart: '<path d="M3.8 20.2h16.4"/><path d="M7.2 16.4v-5.2M12 16.4V6.2M16.8 16.4V9.4"/>',
    shield: '<path d="M12 3.2 5.2 5.9v5.3c0 4.3 2.9 7.9 6.8 9.6 3.9-1.7 6.8-5.3 6.8-9.6V5.9Z"/><path d="m9.2 12 2 2 3.8-3.9"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.6M12 7.9h.01"/>',
    external: '<path d="M13.5 4.5h6v6"/><path d="M19.5 4.5 11 13"/><path d="M17.5 13.5v5a1.5 1.5 0 0 1-1.5 1.5H6a1.5 1.5 0 0 1-1.5-1.5V8A1.5 1.5 0 0 1 6 6.5h5"/>',
    "arrow-right": '<path d="M4.4 12h15.2M13.6 6l6 6-6 6"/>',
    menu: '<path d="M4 7.4h16M4 12h16M4 16.6h16"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    check: '<path d="m4.8 12.6 4.6 4.6 9.8-10"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    play: '<path d="M7.6 4.9v14.2L19 12Z"/>',
    pause: '<path d="M8.6 5.2v13.6M15.4 5.2v13.6"/>',
    replay: '<path d="M4.6 12a7.4 7.4 0 1 0 2.2-5.2L4.6 9"/><path d="M4.6 4.6V9H9"/>',
    copy: '<rect x="8.6" y="8.6" width="11.4" height="11.4" rx="2"/><path d="M15.4 8.6V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7.4a2 2 0 0 0 2 2h2.6"/>',
    store: '<path d="M4 9.6 5.6 4h12.8L20 9.6"/><path d="M4 9.6a2.67 2.67 0 0 0 5.33 0 2.67 2.67 0 0 0 5.34 0 2.67 2.67 0 0 0 5.33 0"/><path d="M5.6 12v8.2h12.8V12"/><path d="M10.1 20.2v-4.8h3.8v4.8"/>',
    database: '<ellipse cx="12" cy="5.6" rx="7.4" ry="2.6"/><path d="M4.6 5.6v12.8c0 1.4 3.3 2.6 7.4 2.6s7.4-1.2 7.4-2.6V5.6"/><path d="M4.6 12c0 1.4 3.3 2.6 7.4 2.6s7.4-1.2 7.4-2.6"/>',
  };
  const ICON_ALIAS = { "map-pin": "pin", marker: "pin", navigate: "locate", gps: "locate", "arrow-up-right": "external", x: "close", heart: "follow", bookmark: "follow", "chef-hat": "kitchen", restaurant: "utensils", "circle-check": "pass", warning: "conditional", "octagon-x": "fail" };
  const TYPES = TI.type && TI.type.length ? TI.type : [{ id: "T1", name: "System", display: { stack: "system-ui, sans-serif", weight: 700 }, body: { stack: "system-ui, sans-serif" }, mono: { stack: "ui-monospace, monospace" }, css: [] }];
  const ICONSETS = TI.icons && TI.icons.length ? TI.icons : [{ id: "I1", name: "Base", style: "stroke", strokeWidth: 1.75, icons: {} }];
  const typeById = (id) => TYPES.find((t) => t.id === id);
  const iconsById = (id) => ICONSETS.find((s) => s.id === id);
  let activeType = typeById(store.type) || TYPES[0];
  let activeIcons = iconsById(store.icons) || ICONSETS[0];
  /** Palettes (palettes.js, generated from the app's palettes.ts): 7 palettes × light/dark. Default D1 dark. */
  const PALETTES = window.LAB_PALETTES && window.LAB_PALETTES.length ? window.LAB_PALETTES : [];
  let activePalette = PALETTES.find((p) => p.id === store.palette) || PALETTES.find((p) => p.id === "D1") || PALETTES[0] || null;
  let activeTheme = store.theme === "light" ? "light" : "dark";
  LAB.iconConcepts = Object.keys(BASE_ICONS);
  LAB.iconSafePlate = LAB.iconConcepts.slice(0, 22); // the SafePlate set; the rest are UI glyphs

  const parsedIcons = new Map();
  function iconNodes(markup) {
    let svg = parsedIcons.get(markup);
    if (!svg) {
      svg = new DOMParser().parseFromString('<svg xmlns="' + SVGNS + '">' + markup + "</svg>", "image/svg+xml").documentElement;
      parsedIcons.set(markup, svg);
    }
    return Array.from(svg.childNodes, (n) => doc.importNode(n, true));
  }
  function paintIcon(svg, concept, set) {
    const own = set.icons && set.icons[concept];
    const markup = own || BASE_ICONS[concept] || BASE_ICONS.info || "";
    svg.replaceChildren.apply(svg, iconNodes(markup));
    svg.setAttribute("viewBox", own && set.viewBox ? set.viewBox : "0 0 24 24");
    if (own && set.style === "fill") {
      svg.setAttribute("fill", "currentColor");
      svg.setAttribute("stroke", "none");
      ["stroke-width", "stroke-linecap", "stroke-linejoin"].forEach((a) => svg.removeAttribute(a));
    } else {
      svg.setAttribute("fill", "none");
      svg.setAttribute("stroke", "currentColor");
      svg.setAttribute("stroke-width", String(set.strokeWidth || 1.75));
      svg.setAttribute("stroke-linecap", set.linecap || "round");
      svg.setAttribute("stroke-linejoin", set.linejoin || "round");
    }
  }
  /** LAB.icon("bell", { size, label, class, set }) → <svg>. Follows the Icons switcher unless `set` pins one. */
  LAB.icon = function (concept, opts) {
    opts = opts || {};
    concept = ICON_ALIAS[concept] || concept;
    if (!BASE_ICONS[concept]) console.warn("[lab] LAB.icon: unknown concept '" + concept + "' (see LAB.iconConcepts)");
    const svg = doc.createElementNS(SVGNS, "svg");
    svg.setAttribute("class", "lab-icon" + (opts.class ? " " + opts.class : ""));
    svg.setAttribute("focusable", "false");
    svg.setAttribute("data-lab-icon", concept);
    if (opts.size) { svg.style.width = opts.size + "px"; svg.style.height = opts.size + "px"; }
    if (opts.label) { svg.setAttribute("role", "img"); svg.setAttribute("aria-label", opts.label); } else svg.setAttribute("aria-hidden", "true");
    const pinned = opts.set ? iconsById(opts.set) : null;
    if (pinned) svg.setAttribute("data-lab-icon-set", pinned.id);
    paintIcon(svg, concept, pinned || activeIcons);
    return svg;
  };

  const STATUS = { pass: "Pass", conditional: "Conditional", fail: "Fail" };
  /** LAB.status("pass" | "conditional" | "fail", "2026-11-12", { size: "sm" | "lg", label, set }) → sticker (icon + label + date). */
  LAB.status = function (kind, date, opts) {
    opts = opts || {};
    const k = kind === "cond" ? "conditional" : kind;
    if (!STATUS[k]) throw new Error("LAB.status: kind must be pass, conditional or fail");
    const el = h("span", { class: "lab-status lab-status--" + k + (opts.size ? " lab-status--" + opts.size : "") + (opts.class ? " " + opts.class : "") },
      LAB.icon(k, { set: opts.set }),
      h("span", { class: "lab-status__label" }, opts.label || STATUS[k]));
    if (date) el.append(h("span", { class: "sr-only" }, ", inspected "), h("time", { datetime: isoDate(date) }, LAB.formatDate(date)));
    return el;
  };

  function typeVars(t) {
    const d = t.display || {}, b = t.body || {}, m = t.mono || {};
    return {
      "--font-display": d.stack, "--font-body": b.stack, "--font-mono": m.stack, "--font-accent": (t.accent && t.accent.stack) || d.stack,
      "--display-weight": String(d.weight != null ? d.weight : 700),
      "--display-tracking": d.tracking || "-0.02em",
      "--display-leading": String(d.leading != null ? d.leading : 0.95),
      "--display-case": d.uppercase ? "uppercase" : "none",
      "--display-stretch": d.stretch || "100%",
      "--display-variation": d.variation || "normal",
      "--body-weight": String(b.weight || 400),
    };
  }
  function setVars(el, vars) { for (const k in vars) if (vars[k] != null) el.style.setProperty(k, vars[k]); }

  /* Shared pieces for other pages (app-ui.html). The effects lab itself doesn't use LAB.core. */
  LAB.core = {
    TYPES, ICONSETS, PALETTES, typeVars, setVars, loadCss, loadScript, isoDate,
    typeById, iconsById,
    /** extra fallback glyphs (24 × 24 stroke markup by concept); never replaces an existing one */
    addGlyphs(map) { for (const k in map) if (!BASE_ICONS[k]) BASE_ICONS[k] = map[k]; },
    get iconSet() { return activeIcons; },
    /** switch the active icon set and repaint every unpinned LAB.icon in the document */
    setIconSet(id) {
      activeIcons = iconsById(id) || ICONSETS[0];
      doc.querySelectorAll("svg[data-lab-icon]:not([data-lab-icon-set])").forEach((svg) => paintIcon(svg, svg.getAttribute("data-lab-icon"), activeIcons));
      return activeIcons;
    },
  };
  if (CORE_ONLY) return;

  /* ------------------------------------------------------------------ WebGL accounting */

  const glContexts = new Set();
  const nativeGetContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type) {
    const ctx = nativeGetContext.apply(this, arguments);
    if (ctx && typeof type === "string" && type.indexOf("webgl") !== -1) glContexts.add(ctx);
    return ctx;
  };
  function liveGL() {
    for (const c of glContexts) if (c.isContextLost()) glContexts.delete(c);
    return glContexts.size;
  }
  const glIn = (el) => Array.from(glContexts).filter((c) => !c.isContextLost() && el.contains(c.canvas));
  function loseGL(list) {
    for (const c of list) {
      try { if (!c.isContextLost()) { const ext = c.getExtension("WEBGL_lose_context"); if (ext) ext.loseContext(); } } catch (e) { /* already gone */ }
      glContexts.delete(c);
    }
  }

  /* ------------------------------------------------------------------ registry */

  const defs = new Map();
  const isScreen = (d) => d.category === "screen";
  /** LAB.register({ id: "07", slug, name, category, idea, inspiredBy, scroll, frame, height, mount }).
      App screens: { id: "S1", category: "screen", summary, url, states: [{ id, label }], mount } (README). */
  LAB.register = function (def) {
    try {
      if (!def || typeof def.mount !== "function") throw new Error("register() needs { id, name, mount(root, ctx) }");
      const screen = def.category === "screen";
      const raw = String(def.id == null ? "" : def.id);
      const id = screen ? raw.toUpperCase() : raw.padStart(2, "0");
      if (screen ? !/^S\d$/.test(id) : !/^\d\d$/.test(id)) throw new Error(screen ? "screen id must be S1–S9, got " + def.id : "id must be two digits, got " + def.id);
      if (defs.has(id)) console.warn("[lab] effect " + id + " registered twice; keeping the last one");
      const d = Object.assign({ slug: "", name: "Effect " + id, category: "", idea: null, inspiredBy: {}, scroll: false, frame: "page", height: null, reducedHeight: 1, webgl: false, previewDuration: 3.2, states: null, url: "/", summary: "" }, def, { id }, screen ? { frame: "device", scroll: false } : null);
      if (d.frame !== "page" && d.frame !== "device") throw new Error("frame must be 'page' or 'device' (effect " + id + ")");
      defs.set(id, d);
    } catch (e) {
      console.error("[lab] " + e.message);
    }
  };
  /** Number → that many screens (calc(var(--stage-h) * n)); string → any CSS length ("200svh", "1400px"). */
  function cssHeight(v, fallback) {
    if (v == null || v === "") return fallback;
    return typeof v === "number" ? "calc(var(--stage-h) * " + v + ")" : String(v);
  }

  /* ------------------------------------------------------------------ motion state, pause, Lenis */

  const mqReduce = matchMedia("(prefers-reduced-motion: reduce)");
  const savedMotion = sessionGet("safeplate-lab-motion");
  let reduced = savedMotion == null ? mqReduce.matches : savedMotion === "1";
  let paused = false;
  let built = false;
  Object.defineProperty(LAB, "reducedMotion", { get: () => reduced, enumerable: true });
  Object.defineProperty(LAB, "paused", { get: () => paused, enumerable: true });

  let lenis = null;
  function startLenis() {
    if (lenis || reduced) return;
    lenis = new Lenis({ autoRaf: false });
    lenis.on("scroll", ScrollTrigger.update);
  }
  function stopLenis() { if (lenis) { lenis.destroy(); lenis = null; } }
  gsap.ticker.add((time) => { if (lenis) lenis.raf(time * 1000); });
  gsap.ticker.lagSmoothing(0);
  Object.defineProperty(LAB, "lenis", { get: () => lenis, enumerable: true });

  function scrollToY(y) {
    y = Math.max(0, Math.round(y));
    if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
    else window.scrollTo(0, y);
  }

  /* one "screen" height for page-frame effects (var(--stage-h) resolved) */
  const probe = h("div", { "aria-hidden": "true", style: { position: "absolute", top: "0", left: "0", width: "1px", height: "var(--stage-h)", visibility: "hidden", pointerEvents: "none" } });
  doc.body.append(probe);
  const pageScreenH = () => probe.offsetHeight || innerHeight;

  /* ------------------------------------------------------------------ mounting */

  const live = new Set(); // every mounted instance (sections + preview)

  function mountEffect(def, rootEl, mode, scroller, opts) {
    rootEl.replaceChildren();
    rootEl.dataset.fx = def.id;
    rootEl.dataset.mode = mode;
    const m = { def, root: rootEl, mode, scroller, inst: null, dead: false, ab: new AbortController(), subs: new Set(), scrubAnim: null, gctx: gsap.context(() => {}, rootEl) };
    const ctx = {
      mode, frame: def.frame, reducedMotion: reduced, scroller, scale: (opts && opts.scale) || 1, signal: m.ab.signal,
      state: (opts && opts.state) || null,                       // screens: the state picked in the section head
      setUrl: (opts && opts.setUrl) || function () {},          // screens: path shown in the browser bar

      get paused() { return paused; },
      onPause(fn) { m.subs.add(fn); return () => m.subs.delete(fn); },
      add(fn) { let out; m.gctx.add(() => { out = fn(); }); return out; },
      screenHeight() { return mode === "full" && def.frame === "page" ? pageScreenH() : scroller.clientHeight; },
      scrub(anim, vars) {
        m.scrubAnim = anim || null;
        if (anim && anim.pause) anim.pause();
        if (mode !== "full" || reduced || !anim) return null;
        // ScrollTrigger renders the animation on create/refresh with callbacks suppressed, so state
        // drawn in the timeline's onUpdate (text, canvas, WebGL) would be stale until the next scroll.
        const kick = () => {
          if (m.dead) return;
          const cb = anim.eventCallback && anim.eventCallback("onUpdate");
          if (cb) { try { cb.apply(anim, (anim.vars && anim.vars.onUpdateParams) || []); } catch (e) { console.error("[lab] effect " + def.id + " onUpdate threw:", e); } }
        };
        const user = vars || {};
        let st = null;
        m.gctx.add(() => {
          st = ScrollTrigger.create(Object.assign({
            trigger: rootEl,
            scroller: def.frame === "device" ? scroller : window,
            start: "top top",
            end: () => "+=" + Math.max(1, rootEl.offsetHeight - ctx.screenHeight()),
            scrub: true,
            animation: anim,
            invalidateOnRefresh: true,
          }, user, { onRefresh: (self) => { kick(); if (user.onRefresh) user.onRefresh(self); } }));
        });
        requestAnimationFrame(kick);
        return st;
      },
    };
    m.ctx = ctx;
    live.add(m);
    let ret;
    try {
      m.gctx.add(() => { ret = def.mount(rootEl, ctx); });
    } catch (e) {
      failed(m, e);
      m.ready = Promise.resolve(null);
      return m;
    }
    const settle = (inst) => {
      if (m.dead) { try { inst && inst.destroy && inst.destroy(); } catch (e) { /* ignore */ } return null; }
      m.inst = inst || {};
      // reduced motion: scroll effects rest at their designed end state (opt out with reducedProgress: false)
      if (reduced && def.scroll && def.reducedProgress !== false) {
        const p = typeof def.reducedProgress === "number" ? def.reducedProgress : 1;
        try { if (m.inst.progress) m.inst.progress(p); else if (m.scrubAnim) m.scrubAnim.progress(p); } catch (e) { console.error("[lab] effect " + def.id + " progress() threw:", e); }
      }
      return m.inst;
    };
    m.ready = ret && typeof ret.then === "function" ? ret.then(settle, (e) => { failed(m, e); return null; }) : Promise.resolve(settle(ret));
    return m;
  }
  function failed(m, e) {
    console.error("[lab] effect " + m.def.id + " failed to mount:", e);
    m.root.append(h("p", { class: "fx-error" }, "Effect " + m.def.id + " didn't mount: " + (e && e.message ? e.message : e)));
  }
  function unmountEffect(m) {
    if (!m || m.dead) return;
    m.dead = true;
    live.delete(m);
    try { m.ab.abort(); } catch (e) { /* ignore */ }
    const gl = glIn(m.root);
    try { if (m.inst && m.inst.destroy) m.inst.destroy(); } catch (e) { console.error("[lab] effect " + m.def.id + " destroy() threw:", e); }
    try { m.gctx.revert(); } catch (e) { /* ignore */ }
    loseGL(gl);
    m.root.querySelectorAll("video").forEach((v) => { try { v.pause(); v.removeAttribute("src"); v.load(); } catch (e) { /* ignore */ } });
    m.root.replaceChildren();
    m.subs.clear();
  }

  /* keep at most MAX_GL live contexts: evict the WebGL section farthest from the viewport that isn't on screen */
  function ensureGLBudget(except) {
    let guard = 6;
    while (liveGL() >= MAX_GL && guard-- > 0) {
      const vh = innerHeight;
      const candidates = sections.filter((st) => st !== except && st.m && (st.def.webgl || st.usesGL) && glIn(st.root).length)
        .map((st) => ({ st, r: st.sec.getBoundingClientRect() }))
        .filter((x) => x.r.bottom < 0 || x.r.top > vh)
        .sort((a, b) => Math.abs(b.r.top - vh / 2) - Math.abs(a.r.top - vh / 2));
      if (!candidates.length) return;
      const st = candidates[0].st;
      unmountSection(st);
      st.blocked = true; // stays down until it leaves and re-enters the mount band
    }
  }

  /* ------------------------------------------------------------------ sections */

  const sections = [];
  const sectionByEl = new Map();
  const sectionById = (id) => sections.find((s) => s.def.id === id);

  function sizeRoot(st) {
    const d = st.def, r = st.root;
    r.dataset.mode = "full";
    st.locked = 0;
    if (d.scroll) {
      r.style.height = reduced ? cssHeight(d.reducedHeight, "var(--stage-h)") : cssHeight(d.height, "calc(var(--stage-h) * 2)");
      r.style.minHeight = "0px";
    } else {
      r.style.height = "";
      r.style.minHeight = cssHeight(d.height, "var(--stage-h)");
    }
  }
  /* Before unmounting, pin a content-sized section to its measured height so the page never shifts. */
  function lockHeight(st) {
    if (st.def.scroll || st.def.frame !== "page") return;
    const hgt = st.root.offsetHeight;
    if (hgt > st.locked) { st.locked = hgt; st.root.style.minHeight = hgt + "px"; }
  }
  function mountSection(st) {
    if (st.m) return;
    if (st.def.webgl) ensureGLBudget(st);
    st.m = mountEffect(st.def, st.root, "full", st.scroller, st.screen ? { state: st.state, setUrl: st.setUrl } : {});
    const m = st.m;
    m.ready.then(() => { if (!m.dead && glIn(st.root).length) st.usesGL = true; });
  }
  function unmountSection(st) {
    if (!st.m) return;
    lockHeight(st);
    unmountEffect(st.m);
    st.m = null;
  }
  function replay(st) {
    const m = st.m;
    if (st.screen) setScreenState(st, st.def.states ? st.def.states[0].id : null, false);
    if (st.def.scroll || st.def.frame === "device") {
      if (st.def.frame === "device") st.scroller.scrollTop = 0;
      else scrollToY(scrollY + st.root.getBoundingClientRect().top);
    }
    if (m && !m.dead && m.inst && typeof m.inst.replay === "function") {
      try { m.inst.replay(); } catch (e) { console.error("[lab] effect " + st.def.id + " replay() threw:", e); }
    } else {
      unmountSection(st);
      st.blocked = false;
      mountSection(st);
    }
  }

  let reconcileQueued = false;
  function schedule() {
    if (reconcileQueued) return;
    reconcileQueued = true;
    requestAnimationFrame(() => { reconcileQueued = false; reconcile(); });
  }
  function reconcile() {
    for (const st of sections) if (st.m && !st.far) unmountSection(st);
    const vh = innerHeight;
    const want = sections.filter((st) => st.near && !st.m && !st.blocked)
      .map((st) => ({ st, d: Math.abs(st.sec.getBoundingClientRect().top + st.sec.offsetHeight / 2 - vh / 2) }))
      .sort((a, b) => a.d - b.d);
    if (want.length) {
      mountSection(want[0].st);
      if (want.length > 1) schedule();
    }
  }

  function ideaTag(def) {
    const idea = LAB.copy.ideas[def.idea];
    return idea ? h("span", { class: "tag tag--idea" }, "Idea " + def.idea + " · " + idea.short) : null;
  }
  function inspiredLine(def) {
    const ib = def.inspiredBy || {};
    const p = h("p", { class: "fx-meta" }, "Inspired by ");
    p.append(ib.url ? h("a", { href: ib.url, target: "_blank", rel: "noopener noreferrer" }, ib.site || ib.url) : h("strong", null, ib.site || "(reference pending)"));
    const who = [ib.designer, [ib.award, ib.year].filter(Boolean).join(" ")].filter(Boolean).join(", ");
    if (who) p.append(" (" + who + ")");
    if (ib.effect) p.append(" · " + ib.effect);
    if (ib.measured) p.append(h("br"), "Measured: " + ib.measured);
    return p;
  }
  function pickControl(key, label, title) {
    const input = h("input", { type: "checkbox", "data-pick": key, onchange: (e) => setPick(key, e.target.checked) });
    input.checked = !!store.picks[key];
    return h("label", { class: "pick" }, input, h("span", { class: "pick__box", "aria-hidden": "true" }, LAB.icon("check")), h("span", null, label), h("span", { class: "sr-only" }, " " + title));
  }
  let noteSeq = 0;
  function notesControl(key, title, placeholder) {
    const id = "note-" + ++noteSeq;
    const ta = h("textarea", { id, rows: "2", "data-note": key, placeholder: placeholder || "What to keep, change, or combine", oninput: (e) => { setNote(key, e.target.value); } });
    ta.value = store.notes[key] || "";
    return h("div", { class: "notes" }, h("label", { class: "lab-label", for: id }, "Notes", h("span", { class: "sr-only" }, " on " + title)), ta);
  }

  function buildSection(def) {
    const id = def.id;
    const titleId = "e" + id + "-title";
    const root = h("div", { class: "fx-root" });
    let stage, scroller;
    if (def.frame === "device") {
      scroller = h("div", { class: "device__scroll", "data-lenis-prevent": "", tabindex: "0", role: "region", "aria-label": "Effect " + id + " screen" }, root);
      stage = h("div", { class: "fx-stage fx-stage--device" },
        h("div", { class: "device" },
          h("div", { class: "device__bar", "aria-hidden": "true" }, h("span", { class: "device__dot" }), h("span", { class: "device__dot" }), h("span", { class: "device__dot" }), h("span", { class: "device__url" }, "safeplate.boston")),
          h("div", { class: "device__screen" }, scroller)));
    } else {
      scroller = window;
      stage = h("div", { class: "fx-stage" }, root);
    }
    const tags = h("div", { class: "fx-tags" }, ideaTag(def),
      def.category ? h("span", { class: "tag" }, def.category) : null,
      def.scroll && def.category !== "scroll" ? h("span", { class: "tag" }, "scroll") : null,
      def.frame === "device" ? h("span", { class: "tag" }, "device") : null,
      def.webgl ? h("span", { class: "tag" }, "WebGL") : null);
    const st = { def, root, stage, scroller, m: null, near: false, far: false, blocked: false, locked: 0, usesGL: false };
    const sec = h("section", { class: "fx", id: "e" + id, "aria-labelledby": titleId, "data-frame": def.frame, "data-fx-id": id },
      h("header", { class: "fx-head" },
        h("div", { class: "fx-num", "aria-hidden": "true" }, id),
        h("div", { class: "fx-text" },
          h("h2", { class: "fx-title", id: titleId, tabindex: "-1" }, h("span", { class: "sr-only" }, id + " "), def.name),
          inspiredLine(def), tags),
        h("div", { class: "fx-actions" },
          h("button", { type: "button", class: "btn", onclick: () => replay(st) }, LAB.icon("replay"), "Replay", h("span", { class: "sr-only" }, " " + id)),
          h("a", { class: "btn", href: "#index" }, "Index"))),
      stage,
      h("div", { class: "fx-foot" }, pickControl("fx:" + id, "Pick", id + " " + def.name), notesControl("fx:" + id, id + " " + def.name)));
    st.sec = sec;
    sizeRoot(st);
    sections.push(st);
    sectionByEl.set(sec, st);
    return sec;
  }

  /* App screens (category "screen", ids S1–S9): a large browser frame at desktop widths and a
     full-width phone screen below 700 px; same lifecycle, pick + notes as effects, plus an optional
     state switcher (def.states) for empty / loading states. Never in the effects index. */
  function setScreenState(st, sid, apply) {
    st.state = sid;
    st.sec.querySelectorAll("[data-screen-state]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.screenState === sid)));
    if (apply === false) return;
    const inst = st.m && !st.m.dead && st.m.inst;
    if (inst && typeof inst.state === "function") {
      try { inst.state(sid); } catch (e) { console.error("[lab] screen " + st.def.id + " state() threw:", e); }
    } else { unmountSection(st); st.blocked = false; mountSection(st); }
  }
  function buildScreen(def) {
    const id = def.id;
    const titleId = "e" + id + "-title";
    const key = "screen:" + id;
    const root = h("div", { class: "fx-root" });
    const scroller = h("div", { class: "device__scroll", "data-lenis-prevent": "", tabindex: "0", role: "region", "aria-label": "Screen " + id + ", " + def.name }, root);
    const path = h("span", { class: "device__path" }, def.url || "/");
    const back = LAB.icon("arrow-right");
    back.classList.add("is-back");
    const stage = h("div", { class: "fx-stage fx-stage--device fx-stage--screen" },
      h("div", { class: "device device--browser" },
        h("div", { class: "device__bar", "aria-hidden": "true" },
          h("span", { class: "device__dots" }, h("span", { class: "device__dot" }), h("span", { class: "device__dot" }), h("span", { class: "device__dot" })),
          h("span", { class: "device__nav" }, back, LAB.icon("arrow-right"), LAB.icon("replay")),
          h("span", { class: "device__url" }, h("span", { class: "device__host" }, "safeplate.boston"), path),
          h("span", { class: "device__end" })),
        h("div", { class: "device__screen" }, scroller)));
    const states = def.states && def.states.length ? def.states : null;
    const st = { def, root, stage, scroller, m: null, near: false, far: false, blocked: false, locked: 0, usesGL: false, screen: true, state: states ? states[0].id : null };
    st.setUrl = (p) => { path.textContent = p || "/"; };
    const stateGroup = states ? h("div", { class: "seg", role: "group", "aria-label": "Screen state, " + id },
      h("span", { class: "lab-label seg__label", "aria-hidden": "true" }, "State"),
      states.map((s, i) => h("button", { type: "button", class: "seg__btn", "data-screen-state": s.id, "aria-pressed": String(i === 0), onclick: () => setScreenState(st, s.id) }, s.label))) : null;
    const sec = h("section", { class: "fx fx--screen", id: "e" + id, "aria-labelledby": titleId, "data-frame": "device", "data-fx-id": id, "data-screen": "" },
      h("header", { class: "fx-head" },
        h("div", { class: "fx-num", "aria-hidden": "true" }, id),
        h("div", { class: "fx-text" },
          h("h2", { class: "fx-title", id: titleId, tabindex: "-1" }, h("span", { class: "sr-only" }, "Screen " + id + " "), def.name),
          def.summary ? h("p", { class: "fx-meta" }, def.summary) : null,
          h("div", { class: "fx-tags" }, ideaTag(def), h("span", { class: "tag" }, "app screen"), h("span", { class: "tag" }, "1440 + 390"))),
        h("div", { class: "fx-actions" }, stateGroup,
          h("button", { type: "button", class: "btn", onclick: () => replay(st) }, LAB.icon("replay"), "Reset", h("span", { class: "sr-only" }, " screen " + id)))),
      stage,
      h("div", { class: "fx-foot" }, pickControl(key, "Pick", "screen " + id + " " + def.name), notesControl(key, "screen " + id + " " + def.name, "What works, what's missing, what to change")));
    st.sec = sec;
    sizeRoot(st);
    sections.push(st);
    sectionByEl.set(sec, st);
    return sec;
  }
  const SCREENS_PLANNED = [["S4", "Insights"], ["S5", "Chain comparison"], ["S6", "Sign in / create account"]];

  /* ------------------------------------------------------------------ index + previews */

  const canHover = matchMedia("(hover: hover) and (pointer: fine)");
  const POSTERS = new Set(window.LAB_POSTERS || []);
  let pv = null;
  let hoverTimer = 0;

  function cardPoster(id, def) {
    if (POSTERS.has(id)) return h("div", { class: "pv__poster" }, h("img", { src: "posters/" + id + ".webp", alt: "", loading: "lazy", decoding: "async" }));
    const flags = def ? [...new Set([def.category, def.scroll ? "scroll" : null, def.frame === "device" ? "device" : null, def.webgl ? "WebGL" : null].filter(Boolean))] : ["not built yet"];
    return h("div", { class: "pv__poster pv__css", "aria-hidden": "true" },
      h("div", { class: "pv__flags" }, flags.map((f) => h("span", { class: "pv__flag" }, f))),
      h("div", { class: "pv__num" }, id));
  }
  function buildCard(item) {
    const def = item.def, id = item.id;
    if (!def) {
      return h("li", { class: "card card--missing", "data-id": id },
        h("div", { class: "pv" }, cardPoster(id, null)),
        h("h3", { class: "card__title" }, h("span", { class: "card__num" }, id), h("span", { class: "card__name" }, item.name)),
        h("p", { class: "card__site" }, "Not built yet"));
    }
    const name = id + " " + def.name;
    const btn = h("button", { type: "button", class: "pv-btn", "aria-pressed": "false", "aria-label": "Preview " + name },
      h("span", { class: "pv-btn__chip", "aria-hidden": "true" }, LAB.icon("play"), "Preview"));
    const link = h("a", { class: "card__link", href: "#e" + id }, h("span", { class: "card__num" }, id), " ", h("span", { class: "card__name" }, def.name));
    // touch: the preview toggle sits in the title row (44 px), never over the effect; a tap on the preview also toggles it
    const box = h("div", { class: "pv" }, cardPoster(id, def), h("span", { class: "card__picked", "aria-hidden": "true" }, LAB.icon("check"), "Picked"));
    box.addEventListener("click", () => { if (!canHover.matches) btn.click(); });
    const card = h("li", { class: "card", "data-id": id },
      box,
      h("div", { class: "card__row" }, h("h3", { class: "card__title" }, link), btn),
      h("p", { class: "card__site" }, [def.inspiredBy && def.inspiredBy.site, def.category].filter(Boolean).join(" · ")));
    card.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse") return;
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(() => startPreview(card), 90);
    });
    card.addEventListener("pointerleave", (e) => {
      if (e.pointerType !== "mouse") return;
      clearTimeout(hoverTimer);
      if (pv && pv.card === card && !card.contains(doc.activeElement)) stopPreview();
    });
    link.addEventListener("focus", () => { if (link.matches(":focus-visible")) startPreview(card); });
    card.addEventListener("focusout", (e) => { if (!card.contains(e.relatedTarget) && !card.matches(":hover") && pv && pv.card === card) stopPreview(); });
    btn.addEventListener("click", () => { if (pv && pv.card === card) stopPreview(); else startPreview(card); });
    link.addEventListener("click", (e) => { e.preventDefault(); stopPreview(); jumpTo(id); });
    return card;
  }

  function startPreview(card) {
    const def = defs.get(card.dataset.id);
    if (!def || (pv && pv.card === card)) return;
    stopPreview();
    const box = $(".pv", card);
    const bw = box.clientWidth, bh = box.clientHeight;
    if (!bw || !bh) return;
    const vw = innerWidth < 700 ? 390 : 1280;
    const vh = Math.round((vw * bh) / bw);
    const scale = bw / vw;
    const root = h("div", { class: "fx-root" });
    const scroll = h("div", { class: "pv-scroll" }, root);
    const screen = h("div", { class: "pv-screen", "aria-hidden": "true", style: { width: vw + "px", height: vh + "px", transform: "scale(" + scale + ")" } }, scroll);
    screen.inert = true;
    box.insertBefore(screen, $(".card__picked", box));
    if (def.webgl) ensureGLBudget(null);
    const m = mountEffect(def, root, "preview", scroll, { scale });
    pv = { card, def, m, loop: null, screen };
    card.classList.add("is-previewing");
    setChip(card, true);
    m.ready.then((inst) => {
      if (!pv || pv.m !== m || !inst || reduced) return;
      const drive = inst.progress ? (p) => inst.progress(p) : m.scrubAnim ? (p) => m.scrubAnim.progress(p) : null;
      if ((def.scroll || !inst.play) && drive) {
        const s = { p: 0 };
        drive(0);
        pv.loop = gsap.to(s, { p: 1, duration: def.previewDuration, ease: "sine.inOut", repeat: -1, yoyo: true, repeatDelay: 0.4, delay: 0.15, onUpdate: () => drive(s.p) });
      } else if (inst.play) {
        try { inst.play(); } catch (e) { console.error("[lab] effect " + def.id + " play() threw:", e); }
      }
    });
  }
  function stopPreview() {
    if (!pv) return;
    const p = pv;
    pv = null;
    if (p.loop) p.loop.kill();
    unmountEffect(p.m);
    p.screen.remove();
    p.card.classList.remove("is-previewing");
    setChip(p.card, false);
  }
  function setChip(card, on) {
    const btn = $(".pv-btn", card);
    if (!btn) return;
    btn.setAttribute("aria-pressed", String(on));
    $(".pv-btn__chip", btn).replaceChildren(LAB.icon(on ? "pause" : "play"), on ? "Stop" : "Preview");
  }

  function jumpTo(id) {
    const st = sectionById(id);
    if (!st) return;
    scrollToY(scrollY + st.sec.getBoundingClientRect().top);
    try { history.replaceState(null, "", "#e" + id); } catch (e) { /* file:// quirk */ }
    $(".fx-title", st.sec).focus({ preventScroll: true });
  }

  /* ------------------------------------------------------------------ kept, type, icons */

  const KEPT = [
    { id: "E01", name: "Gauge preloader", what: "An inspection gauge fills, then hands off to the page." },
    { id: "F1a", name: "Nearby: map + photo list", what: "What's safe to eat near you, with a photo list." },
    { id: "F1b", name: "Nearby: full-bleed map", what: "The same screen as one full-bleed map." },
    { id: "E14", name: "Story wheel", what: "A restaurant's inspection story on a wheel." },
  ];
  function buildKept() {
    const list = $("#kept-list");
    for (const k of KEPT) {
      list.append(h("li", { class: "kept__item" },
        h("a", { href: keptHref(k.id), "data-kept-id": k.id, target: "_blank", rel: "noopener" },
          h("span", { class: "kept__id" }, k.id, LAB.icon("external")),
          h("span", { class: "kept__name" }, k.name),
          h("span", { class: "kept__what" }, k.what),
          h("span", { class: "sr-only" }, " (opens the React lab in a new tab; needs npm run dev)"))));
    }
  }

  function buildType() {
    $("#type-note").textContent = TI.status === "placeholder"
      ? "Placeholders in system fonts until R3's five options land. The Type menu at the top (or Use on page) applies one to the whole lab, effects included."
      : "Five options. The Type menu at the top (or Use on page) applies one to the whole lab, effects included.";
    const ideas = LAB.copy.ideas;
    const grid = $("#type-grid");
    // specimen fonts load only when the section comes near (the active option loads at start)
    new IntersectionObserver((entries, io) => {
      if (entries.some((e) => e.isIntersecting)) { TYPES.forEach((t) => loadCss(t.css)); io.disconnect(); }
    }, { rootMargin: "150% 0px" }).observe($("#type"));
    for (const t of TYPES) {
      const words = ideas[1].headline.split(" ");
      const last = words.pop();
      const headline = t.accent
        ? h("p", { class: "spec__display lab-display" }, words.join(" ") + " ", h("em", { style: { fontFamily: "var(--font-accent)", fontWeight: "400", fontStretch: "100%", letterSpacing: "-0.01em" } }, last))
        : h("p", { class: "spec__display lab-display" }, ideas[1].headline);
      const spec = h("div", { class: "spec" },
        h("p", { class: "spec__mono lab-mono" }, "Idea 1 · " + ideas[1].name),
        headline,
        h("p", { class: "spec__line" }, ideas[1].line),
        h("div", { class: "spec__row" },
          h("span", { class: "spec__num lab-display" }, "71%"),
          h("span", { class: "spec__mono lab-mono" }, "pass rate · as of " + LAB.copy.asOf)),
        h("div", { class: "spec__row" }, LAB.status("pass", "2026-11-12"), LAB.status("conditional", "2026-10-03"), LAB.status("fail", "2026-09-18")));
      setVars(spec, typeVars(t));
      spec.style.fontFamily = "var(--font-body)";
      const fam = [t.display && t.display.family, t.accent && t.accent.family + " (accent)", t.body && t.body.family !== t.display.family ? t.body.family : null, t.mono && t.mono.family].filter(Boolean).join(" + ");
      grid.append(h("li", { class: "opt", "data-type-id": t.id },
        h("div", { class: "opt__head" }, h("h3", { class: "opt__name" }, t.id + " · " + t.name), h("span", { class: "opt__meta" }, fam + (t.license ? " · " + t.license : ""))),
        spec,
        t.note ? h("p", { class: "opt__meta" }, t.note) : null,
        h("div", { class: "opt__foot" },
          h("button", { type: "button", class: "btn", "aria-pressed": "false", "data-use-type": t.id, onclick: () => applyType(t.id, true) }, "Use on page"),
          pickControl("type:" + t.id, "Pick", "type " + t.id + " " + t.name),
          notesControl("type:" + t.id, "type " + t.id + " " + t.name))));
    }
  }
  function buildIcons() {
    $("#icons-note").textContent = TI.status === "placeholder"
      ? "Placeholders (the lab's own set at five weights) until R3's five icon sets land. The Icons menu at the top (or Use on page) swaps every icon in the lab."
      : "Five sets, each with the status trio and the SafePlate icons. The Icons menu at the top (or Use on page) swaps every icon in the lab.";
    const grid = $("#icons-grid");
    for (const s of ICONSETS) {
      grid.append(h("li", { class: "opt", "data-icons-id": s.id },
        h("div", { class: "opt__head" }, h("h3", { class: "opt__name" }, s.id + " · " + s.name), h("span", { class: "opt__meta" }, [s.license, s.source].filter(Boolean).join(" · "))),
        h("div", { class: "spec__row" }, LAB.status("pass", "2026-11-12", { set: s.id }), LAB.status("conditional", "2026-10-03", { set: s.id }), LAB.status("fail", "2026-09-18", { set: s.id })),
        h("ul", { class: "icon-grid", "aria-label": s.name + " SafePlate icons" }, LAB.iconSafePlate.map((c) => h("li", null, LAB.icon(c, { set: s.id }), h("span", null, c)))),
        h("ul", { class: "icon-grid icon-grid--ui", "aria-label": s.name + " interface icons" }, LAB.iconConcepts.slice(22).map((c) => h("li", null, LAB.icon(c, { set: s.id }), h("span", null, c)))),
        s.note ? h("p", { class: "opt__meta" }, s.note) : null,
        h("div", { class: "opt__foot" },
          h("button", { type: "button", class: "btn", "aria-pressed": "false", "data-use-icons": s.id, onclick: () => applyIcons(s.id, true) }, "Use on page"),
          pickControl("icons:" + s.id, "Pick", "icon set " + s.id + " " + s.name),
          notesControl("icons:" + s.id, "icon set " + s.id + " " + s.name))));
    }
  }

  function fontsReady(t) {
    if (!doc.fonts || !doc.fonts.load) return Promise.resolve();
    const faces = [t.display, t.body, t.mono].filter((f) => f && f.family).map((f) => doc.fonts.load((f.weight || 400) + ' 32px "' + f.family + '"').catch(() => null));
    return Promise.race([Promise.all(faces), wait(2500)]);
  }
  function useLabel(btn, on) {
    btn.setAttribute("aria-pressed", String(on));
    if (on) btn.replaceChildren(LAB.icon("check"), "On the page"); else btn.replaceChildren("Use on page");
  }
  function applyType(id, user) {
    const t = typeById(id) || TYPES[0];
    activeType = t;
    store.type = t.id;
    if (user) save();
    loadCss(t.css);
    setVars(html, typeVars(t));
    $("#ctl-type").value = t.id;
    doc.querySelectorAll("[data-use-type]").forEach((b) => useLabel(b, b.dataset.useType === t.id));
    doc.querySelectorAll("[data-type-id]").forEach((li) => li.classList.toggle("is-active", li.dataset.typeId === t.id));
    if (user && built) fontsReady(t).then(() => { remountAll(); emit("lab:type", { id: t.id }); });
  }
  function applyIcons(id, user) {
    const s = iconsById(id) || ICONSETS[0];
    activeIcons = s;
    store.icons = s.id;
    if (user) save();
    doc.querySelectorAll("svg[data-lab-icon]:not([data-lab-icon-set])").forEach((svg) => paintIcon(svg, svg.getAttribute("data-lab-icon"), s));
    $("#ctl-icons").value = s.id;
    doc.querySelectorAll("[data-use-icons]").forEach((b) => useLabel(b, b.dataset.useIcons === s.id));
    doc.querySelectorAll("[data-icons-id]").forEach((li) => li.classList.toggle("is-active", li.dataset.iconsId === s.id));
    if (user) emit("lab:icons", { id: s.id });
  }

  function keptHref(id) {
    const p = activePalette ? activePalette.id : "D1";
    return "http://localhost:5173/fx/view/" + id + "?palette=" + p + "&type=1&theme=" + activeTheme;
  }
  function applyPalette(id, theme, user) {
    if (!PALETTES.length) return;
    const p = PALETTES.find((x) => x.id === id) || activePalette;
    activePalette = p;
    activeTheme = theme === "light" ? "light" : "dark";
    store.palette = p.id;
    store.theme = activeTheme;
    if (user) save();
    setVars(html, p[activeTheme]);
    html.dataset.palette = p.id;
    html.dataset.theme = activeTheme;
    html.style.colorScheme = activeTheme;
    $("#ctl-palette").value = p.id;
    $("#ctl-theme").value = activeTheme;
    doc.querySelectorAll("a[data-kept-id]").forEach((a) => a.setAttribute("href", keptHref(a.dataset.keptId)));
    if (user && built) { remountAll(); emit("lab:palette", { id: p.id, theme: activeTheme }); }
  }

  /* ------------------------------------------------------------------ motion + pause controls */

  function captureAnchor() {
    const els = doc.querySelectorAll(".lab-head, .lab-band, .fx");
    for (const el of els) { const r = el.getBoundingClientRect(); if (r.bottom > 0) return { el, top: r.top }; }
    return null;
  }
  function restoreAnchor(a) {
    if (!a) return;
    const d = a.el.getBoundingClientRect().top - a.top;
    if (Math.abs(d) > 1) scrollToY(scrollY + d);
  }
  function remountAll() {
    const anchor = captureAnchor();
    stopPreview();
    for (const st of sections) {
      if (st.m) { unmountEffect(st.m); st.m = null; }
      st.blocked = false;
      sizeRoot(st);
    }
    restoreAnchor(anchor);
    ScrollTrigger.refresh();
    schedule();
  }
  function setReduced(v, user) {
    v = !!v;
    if (user) sessionSet("safeplate-lab-motion", v ? "1" : "0");
    if (v === reduced && built) return;
    reduced = v;
    html.toggleAttribute("data-reduced-motion", reduced);
    const sw = $("#ctl-motion");
    sw.setAttribute("aria-checked", String(reduced));
    $(".switch__text", sw).textContent = reduced ? "On" : "Off";
    if (reduced) stopLenis(); else startLenis();
    if (built) { remountAll(); emit("lab:motion", { reducedMotion: reduced }); }
  }
  mqReduce.addEventListener("change", () => { if (sessionGet("safeplate-lab-motion") == null) setReduced(mqReduce.matches, false); });

  function renderPauseButtons() {
    doc.querySelectorAll("[data-pause]").forEach((b) => {
      b.setAttribute("aria-pressed", String(paused));
      const inBar = b.classList.contains("bar__pause");
      b.replaceChildren(LAB.icon(paused ? "play" : "pause"), h("span", { class: inBar ? "bar__pause-text" : null }, paused ? "Play autoplay" : "Pause autoplay"));
    });
  }
  function setPaused(v) {
    paused = !!v;
    html.classList.toggle("lab-paused", paused);
    if (paused) gsap.globalTimeline.pause(); else gsap.globalTimeline.resume();
    doc.querySelectorAll(".fx-root video").forEach((vid) => {
      if (paused) { vid.dataset.labWasPlaying = String(!vid.paused); vid.pause(); }
      else if (vid.dataset.labWasPlaying === "true") vid.play().catch(() => {});
    });
    for (const m of live) for (const fn of m.subs) { try { fn(paused); } catch (e) { console.error(e); } }
    renderPauseButtons();
    emit("lab:pause", { paused });
  }

  /* ------------------------------------------------------------------ picks */

  let ordered = [], effectsOrdered = [], screensOrdered = [];
  function setPick(key, on) {
    if (on) store.picks[key] = true; else delete store.picks[key];
    save();
    doc.querySelectorAll('input[data-pick="' + key + '"]').forEach((i) => { i.checked = !!on; });
    updatePicks();
  }
  function setNote(key, text) {
    if (text && text.trim()) store.notes[key] = text; else delete store.notes[key];
    save();
  }
  function updatePicks() {
    const n = effectsOrdered.filter((d) => store.picks["fx:" + d.id]).length;
    const sc = screensOrdered.filter((d) => store.picks["screen:" + d.id]).map((d) => d.id).join(", ") || "none";
    const t = TYPES.filter((x) => store.picks["type:" + x.id]).map((x) => x.id).join(", ") || "none";
    const i = ICONSETS.filter((x) => store.picks["icons:" + x.id]).map((x) => x.id).join(", ") || "none";
    $("#bar-count").replaceChildren(h("strong", null, String(n)), n === 1 ? " effect picked" : " effects picked", h("span", { class: "bar__count-extra" }, " · screens " + sc + " · type " + t + " · icons " + i));
    doc.querySelectorAll(".card[data-id]").forEach((c) => c.classList.toggle("is-picked", !!store.picks["fx:" + c.dataset.id]));
  }
  const noteOf = (key) => { const s = (store.notes[key] || "").replace(/\s*\n+\s*/g, " / ").replace(/\s+/g, " ").trim(); return s ? " — " + s : ""; };
  function picksText() {
    const today = isoDate(new Date());
    const out = ["SafePlate lab picks (" + today + ")"];
    if (activePalette) out.push("Palette viewed: " + activePalette.id + " " + activePalette.name + " · " + activeTheme);
    out.push("");
    const listed = (title, list, prefix, what) => {
      const picked = list.filter((d) => store.picks[prefix + d.id]);
      out.push(title + " (" + picked.length + "):");
      if (!picked.length) out.push("none");
      picked.forEach((d) => out.push(d.id + " " + d.name + noteOf(prefix + d.id)));
      const notesOnly = list.filter((d) => !store.picks[prefix + d.id] && noteOf(prefix + d.id));
      if (notesOnly.length) {
        out.push("", "Notes on " + what + " not picked:");
        notesOnly.forEach((d) => out.push(d.id + " " + d.name + noteOf(prefix + d.id)));
      }
    };
    listed("Effects picked", effectsOrdered, "fx:", "effects");
    if (screensOrdered.length) { out.push(""); listed("App screens picked", screensOrdered, "screen:", "screens"); }
    const section = (label, list, prefix) => {
      out.push("");
      const picked = list.filter((x) => store.picks[prefix + x.id]);
      if (!picked.length) out.push(label + ": none picked");
      picked.forEach((x) => out.push(label + ": " + x.id + " " + x.name + noteOf(prefix + x.id)));
      list.filter((x) => !store.picks[prefix + x.id] && noteOf(prefix + x.id)).forEach((x) => out.push(label + " (not picked): " + x.id + " " + x.name + noteOf(prefix + x.id)));
    };
    section("Type", TYPES, "type:");
    section("Icons", ICONSETS, "icons:");
    return out.join("\n");
  }
  let msgTimer = 0;
  function flash(text) {
    const el = $("#bar-msg");
    el.textContent = text;
    clearTimeout(msgTimer);
    msgTimer = setTimeout(() => { el.textContent = ""; }, 4000);
  }
  async function copyPicks() {
    const text = picksText();
    LAB.qa.lastCopied = text;
    try {
      if (!navigator.clipboard || !navigator.clipboard.writeText) throw new Error("no clipboard API");
      await navigator.clipboard.writeText(text);
      flash("Copied. Paste it into chat.");
    } catch (e) {
      const dlg = $("#copy-dialog"), ta = $("#copy-dialog-text");
      ta.value = text;
      if (!dlg.open) dlg.showModal();
      ta.focus();
      ta.select();
      try { if (doc.execCommand("copy")) flash("Copied. Paste it into chat."); } catch (err) { /* user copies by hand */ }
    }
  }

  /* ------------------------------------------------------------------ QA hooks */

  let readyResolve;
  LAB.ready = new Promise((r) => { readyResolve = r; });
  let missing = [];
  LAB.qa = {
    lastCopied: "",
    ids: () => ordered.map((d) => d.id),
    missing: () => missing.slice(),
    defs: () => ordered.map((d) => ({ id: d.id, slug: d.slug, name: d.name, frame: d.frame, scroll: !!d.scroll, webgl: !!d.webgl, category: d.category, states: d.states ? d.states.map((x) => x.id) : null })),
    /** App screens: switch the state picked in the section head (e.g. "empty", "loading"). */
    state(id, sid) { const st = sectionById(id); if (st && st.screen) setScreenState(st, sid); },
    mounted: () => sections.filter((s) => s.m && !s.m.dead).map((s) => s.def.id),
    previewing: () => (pv ? pv.def.id : null),
    liveGL,
    screenHeight: pageScreenH,
    isReady(id) { const st = sectionById(id); return !!(st && st.m && st.m.inst); },
    /** Scroll so effect `id` sits at "head" | "start" | "mid" | "end" | 0–1 of its scroll range. */
    jump(id, where) {
      const st = sectionById(id);
      if (!st) return null;
      if (st.def.frame === "device") {
        const r = st.stage.getBoundingClientRect();
        scrollToY(scrollY + r.top - (where === "head" ? st.stage.offsetTop : 0));
        const sc = st.scroller, max = Math.max(0, sc.scrollHeight - sc.clientHeight);
        const p = where === "mid" ? 0.5 : where === "end" ? 1 : typeof where === "number" ? where : 0;
        sc.scrollTop = max * p;
        return { y: scrollY, inner: sc.scrollTop };
      }
      if (where === "head") { scrollToY(scrollY + st.sec.getBoundingClientRect().top); return { y: scrollY }; }
      const top = scrollY + st.root.getBoundingClientRect().top;
      const range = Math.max(0, st.root.offsetHeight - pageScreenH());
      const p = where === "mid" ? 0.5 : where === "end" ? 1 : typeof where === "number" ? where : 0;
      scrollToY(top + range * p);
      return { y: top + range * p };
    },
    replay(id) { const st = sectionById(id); if (st) replay(st); },
    scrollTo: scrollToY,
    setReduced: (v) => setReduced(v, false),
    setPaused,
    picksText,
    copy: copyPicks,
    setPick,
    setNote,
    startPreview: (id) => { const c = doc.querySelector('.card[data-id="' + id + '"]'); if (c) startPreview(c); },
    stopPreview,
  };

  /* ------------------------------------------------------------------ build */

  function buildControls() {
    const selPal = $("#ctl-palette");
    PALETTES.forEach((p) => selPal.append(h("option", { value: p.id }, p.id + " · " + p.name)));
    selPal.addEventListener("change", () => applyPalette(selPal.value, activeTheme, true));
    $("#ctl-theme").addEventListener("change", (e) => applyPalette(activePalette.id, e.target.value, true));
    const selType = $("#ctl-type");
    TYPES.forEach((t) => selType.append(h("option", { value: t.id }, t.id + " · " + t.name)));
    selType.addEventListener("change", () => applyType(selType.value, true));
    const selIcons = $("#ctl-icons");
    ICONSETS.forEach((s) => selIcons.append(h("option", { value: s.id }, s.id + " · " + s.name)));
    selIcons.addEventListener("change", () => applyIcons(selIcons.value, true));
    $("#ctl-motion").addEventListener("click", () => setReduced(!reduced, true));
    doc.querySelectorAll("[data-pause]").forEach((b) => b.addEventListener("click", () => setPaused(!paused)));
    renderPauseButtons();
    $("#bar-copy").replaceChildren(LAB.icon("copy"), "Copy my picks");
    $("#bar-copy").addEventListener("click", copyPicks);
    // in-page anchors: instant jump (a smooth trip through 30 sections would mount every one on the way)
    doc.addEventListener("click", (e) => {
      const a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a || e.defaultPrevented) return;
      const target = doc.getElementById(a.getAttribute("href").slice(1));
      if (!target) return;
      e.preventDefault();
      stopPreview();
      scrollToY(scrollY + target.getBoundingClientRect().top);
      if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
    });
  }

  function build() {
    ordered = Array.from(defs.values()).filter((d) => !ONLY.length || ONLY.indexOf(d.id) !== -1).sort((a, b) => (isScreen(a) - isScreen(b)) || a.id.localeCompare(b.id));
    effectsOrdered = ordered.filter((d) => !isScreen(d));
    screensOrdered = ordered.filter(isScreen);
    html.toggleAttribute("data-reduced-motion", reduced);
    setVars(html, typeVars(activeType));
    loadCss(activeType.css);

    buildControls();
    if (activePalette) applyPalette(activePalette.id, activeTheme, false);
    buildKept();

    // index: built effects + planned-but-missing files, by number (app screens have their own band)
    const items = effectsOrdered.map((d) => ({ id: d.id, def: d }));
    for (const name of missing) {
      const id = name.slice(0, 2);
      if (!/^\d\d$/.test(id)) continue;
      if (!defs.has(id)) items.push({ id, name: name.slice(3).replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase()) });
    }
    items.sort((a, b) => a.id.localeCompare(b.id));
    const grid = $("#index-grid");
    items.forEach((it) => grid.append(buildCard(it)));
    const notBuilt = items.length - effectsOrdered.length;
    $("#index-note").textContent = effectsOrdered.length + (effectsOrdered.length === 1 ? " effect" : " effects") + (notBuilt ? " · " + notBuilt + " not built yet" : "") +
      ". Hover a card (tap Preview on touch) to play it; click to jump to its section.";

    const list = $("#fx-list");
    effectsOrdered.forEach((d) => list.append(buildSection(d)));
    const slist = $("#screens-list");
    if (slist) {
      screensOrdered.forEach((d) => slist.append(buildScreen(d)));
      const planned = ONLY.length ? [] : SCREENS_PLANNED.filter((p) => !defs.has(p[0]));
      $("#screens-note").textContent = (screensOrdered.length ? screensOrdered.length + (screensOrdered.length === 1 ? " screen" : " screens") : "No screens built yet") +
        ", each the working product at 1440 (browser) and 390 (phone). Links inside a screen jump between screens; State switches empty and loading states.";
      const pl = $("#screens-planned");
      if (pl) {
        planned.forEach((p) => pl.append(h("li", null, h("span", { class: "card__num" }, p[0]), " ", h("span", null, p[1]), h("span", { class: "card__site" }, "Not built yet"))));
        pl.hidden = !planned.length;
      }
    }
    buildType();
    buildIcons();
    applyType(activeType.id, false);
    applyIcons(activeIcons.id, false);
    setReduced(reduced, false);
    updatePicks();

    const nearIO = new IntersectionObserver((entries) => {
      for (const e of entries) { const st = sectionByEl.get(e.target); st.near = e.isIntersecting; if (!st.near) st.blocked = false; }
      schedule();
    }, { rootMargin: "100% 0px 100% 0px" });
    const farIO = new IntersectionObserver((entries) => {
      for (const e of entries) sectionByEl.get(e.target).far = e.isIntersecting;
      schedule();
    }, { rootMargin: "250% 0px 250% 0px" });
    sections.forEach((st) => { nearIO.observe(st.sec); farIO.observe(st.sec); });

    const cardIO = new IntersectionObserver((entries) => {
      for (const e of entries) if (!e.isIntersecting && pv && pv.card === e.target) stopPreview();
    });
    doc.querySelectorAll(".card[data-id]").forEach((c) => cardIO.observe(c));

    let refreshTimer = 0;
    new ResizeObserver(() => { clearTimeout(refreshTimer); refreshTimer = setTimeout(() => ScrollTrigger.refresh(), 250); }).observe(list);
    let lastW = innerWidth;
    window.addEventListener("resize", () => {
      if (innerWidth === lastW) return;
      lastW = innerWidth;
      stopPreview();
      sections.forEach((st) => { if (!st.def.scroll && st.def.frame === "page") { st.locked = 0; st.root.style.minHeight = cssHeight(st.def.height, "var(--stage-h)"); } });
    });

    built = true;
    const hash = /^#e(\d\d|S\d)$/.exec(location.hash);
    requestAnimationFrame(() => {
      if (hash) jumpTo(hash[1]);
      else if (location.hash && doc.getElementById(location.hash.slice(1))) scrollToY(scrollY + doc.getElementById(location.hash.slice(1)).getBoundingClientRect().top);
      schedule();
      readyResolve(true);
    });
  }

  const names = (window.LAB_FX || []).filter((n) => !ONLY.length || ONLY.indexOf(n.slice(0, 2)) !== -1);
  if (WITH_FIXTURE) names.push("_fixture");
  // app.js (LAB.app: the app screens' shared chrome + mock state) runs before any fx file (ordered scripts)
  Promise.all([loadScript("app.js", true)].concat(names.map((n) => loadScript("fx/" + n + ".js", true).then((ok) => ({ n, ok }))))).then((res) => {
    res = res.slice(1);
    missing = res.filter((r) => !r.ok && r.n !== "_fixture").map((r) => r.n);
    build();
  });
})();
