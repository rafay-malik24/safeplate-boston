/* SafePlate app UI: a drawn map of Boston (UI.map) and a three-state bottom sheet (UI.map.sheet).
   OpenStreetMap tiles don't load from file://, so the options page draws its own abstract map: water,
   parks, a block texture and the main streets, placed from approximate lat/lng (our own drawing, no
   copied map art). Pins sit on the roster's real lat/lng. In the app this is Leaflet + OSM tiles behind
   the same API, with the OSM attribution; the note in the corner says so.

   const map = UI.map(ctx, {
     places,                 // roster places (lat, lng, result, risk, name, inspected), in list order (nearest first)
     label,                  // what the map shows, e.g. "Map of kitchens near Fenway"
     here,                   // { lat, lng } "you" marker (location is used per request only), or null
     radius, radiusCenter,   // miles + { lat, lng } for a search circle (default center: here)
     fit: true,              // fit the view to places (+ radius) on first layout; or center + ppm
     insets: { top, right, bottom, left },   // px covered by screen overlays (fit/center use the rest)
     interactive: true,      // false = static thumbnail (role img, no controls)
     legend: "auto",         // "full" pill | "key" button that opens it | "auto" (key when the map is under 560 px wide)
     onSelect(place|null), onHover(place|null), onMove({ center, ppm, user }), onLocate(),
   });
   map.el · setPlaces(list, { fit }) · highlight(id|null) · select(id|null, { pan }) · setRadius(mi, center)
   map.fit(list?, { animate }) · zoomBy(±1) · panTo({ lat, lng }) · center() · setInsets({...}) · overlay (div for screen UI)
   Pins: status shape + colour (circle-check pass, triangle-! conditional, octagon-x fail), a tag with name + risk
   on hover / focus / select; close pins cluster into a count bubble (click zooms in). Pins are a list of buttons
   (nearest first, one tab stop, arrow keys move); the map surface pans with arrow keys and + / − zoom.

   const sheet = UI.map.sheet(ctx, { title, body, state: "half", fullTop: () => px, onChange(state, visiblePx) });
   sheet.el (absolute layer above the tab bar) · set("peek" | "half" | "full") · state · measure()
   Drag the handle, or use the Map / Both / List buttons (drag is never required). */
(function () {
  "use strict";
  const LAB = window.LAB, UI = window.UI;
  if (!LAB || !UI || !UI.kit) { console.error("[ui] map.js needs kit.js first"); return; }
  const K = UI.kit, h = K.h;
  const SVGNS = "http://www.w3.org/2000/svg";
  function s(tag, attrs) {
    const el = document.createElementNS(SVGNS, tag);
    for (const k in attrs || {}) if (attrs[k] != null) el.setAttribute(k, attrs[k]);
    for (let i = 2; i < arguments.length; i++) if (arguments[i]) el.append(arguments[i]);
    return el;
  }

  /* ------------------------------------------------------------------ projection (miles from Fenway) */

  const O = { lat: 42.3398, lng: -71.0892 };
  const MY = 69.05, MX = 69.17 * Math.cos((42.35 * Math.PI) / 180);
  const toXY = (lat, lng) => [(lng - O.lng) * MX, (O.lat - lat) * MY];
  const toLL = (x, y) => ({ lat: O.lat - y / MY, lng: O.lng + x / MX });
  const ZOOMS = [120, 180, 270, 400, 600, 900, 1350, 2000]; // px per mile
  const ZMIN = ZOOMS[0], ZMAX = ZOOMS[ZOOMS.length - 1];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const f4 = (p) => p[0].toFixed(4) + " " + p[1].toFixed(4);

  /** Catmull-Rom through lat/lng points → cubic path in miles */
  function curve(pts, closed) {
    const P = pts.map((q) => toXY(q[0], q[1]));
    const n = P.length;
    if (n < 3) return "M" + P.map(f4).join("L") + (closed ? "Z" : "");
    let d = "M" + f4(P[0]);
    const last = closed ? n : n - 1;
    for (let i = 0; i < last; i++) {
      const p0 = P[closed ? (i - 1 + n) % n : Math.max(0, i - 1)], p1 = P[i], p2 = P[(i + 1) % n], p3 = P[closed ? (i + 2) % n : Math.min(n - 1, i + 2)];
      d += "C" + f4([p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]) + " " + f4([p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]) + " " + f4(p2);
    }
    return d + (closed ? "Z" : "");
  }
  const poly = (pts) => "M" + pts.map((q) => f4(toXY(q[0], q[1]))).join("L") + "Z";

  /* ------------------------------------------------------------------ geography (approximate, abstract) */

  const G = {
    // harbor: the Boston shoreline (smoothed), then straight out to the drawing's edge. Shaped so that every roster
    // kitchen sits on land (checked against the roster lat/lng; no Fort Point Channel, the river mouth runs along the
    // empty band at 42.370 and the Inner Harbor / Mystic along the gap at -71.048)
    coast: [[42.4400, -71.0486], [42.3790, -71.0486], [42.3716, -71.0478], [42.3690, -71.0446], [42.3672, -71.0418], [42.3640, -71.0412], [42.3602, -71.0424],
      [42.3574, -71.0438], [42.3550, -71.0446], [42.3536, -71.0412], [42.3512, -71.0372], [42.3497, -71.0320], [42.3478, -71.0285], [42.3440, -71.0248], [42.3405, -71.0195],
      [42.3385, -71.0140], [42.3362, -71.0118], [42.3335, -71.0170], [42.3310, -71.0270], [42.3276, -71.0352], [42.3256, -71.0420], [42.3226, -71.0470], [42.3178, -71.0455],
      [42.3148, -71.0378], [42.3100, -71.0352], [42.3078, -71.0440], [42.3015, -71.0452], [42.2945, -71.0418], [42.2850, -71.0395], [42.2700, -71.0300]],
    coastOut: [[42.2400, -71.0300], [42.2400, -70.9000], [42.4400, -70.9000]],
    eastBoston: [[42.3950, -71.0476], [42.3870, -71.0476], [42.3790, -71.0476], [42.3712, -71.0470], [42.3700, -71.0435], [42.3696, -71.0400], [42.3680, -71.0362], [42.3660, -71.0330], [42.3620, -71.0290],
      [42.3580, -71.0215], [42.3565, -71.0120], [42.3600, -71.0030], [42.3680, -70.9960], [42.3800, -70.9930], [42.3890, -71.0000], [42.3930, -71.0150], [42.3945, -71.0300]],
    north: [[42.4400, -71.0900], [42.3990, -71.0900], [42.3940, -71.0760], [42.3925, -71.0620], [42.3930, -71.0520], [42.3955, -71.0420], [42.4400, -71.0420]],
    // the Charles (basin, then a narrow mouth along the gap between the North End and Charlestown kitchens) and the Mystic
    river: [
      { w: 0.075, pts: [[42.3725, -71.1700], [42.3702, -71.1480], [42.3692, -71.1300], [42.3660, -71.1225], [42.3610, -71.1195], [42.3572, -71.1168], [42.3550, -71.1110]] },
      { w: 0.19, pts: [[42.3550, -71.1110], [42.3556, -71.1030], [42.3566, -71.0950]] },
      { w: 0.29, pts: [[42.3564, -71.0990], [42.3570, -71.0920], [42.3586, -71.0866]] },
      { w: 0.2, pts: [[42.3586, -71.0866], [42.3618, -71.0838], [42.3654, -71.0818], [42.3682, -71.0800]] },
      { w: 0.05, pts: [[42.3682, -71.0800], [42.3698, -71.0768], [42.3700, -71.0700], [42.36995, -71.0612], [42.3700, -71.0567], [42.3701, -71.0520], [42.3701, -71.0484], [42.3697, -71.0458], [42.3686, -71.0432]] },
      { w: 0.07, pts: [[42.3702, -71.0484], [42.3760, -71.0482], [42.3822, -71.0486], [42.3868, -71.0500], [42.3896, -71.0572], [42.3908, -71.0700], [42.3926, -71.0850], [42.3950, -71.1000]] },
    ],
    pond: [[42.3205, -71.1215], [42.3190, -71.1170], [42.3160, -71.1155], [42.3125, -71.1180], [42.3118, -71.1225], [42.3140, -71.1255], [42.3180, -71.1250]],
    muddy: [[42.3452, -71.0930], [42.3425, -71.0948], [42.3395, -71.0985], [42.3365, -71.1025], [42.3330, -71.1065], [42.3290, -71.1095], [42.3240, -71.1120], [42.3200, -71.1165]],
    parks: [
      [[42.3468, -71.0925], [42.3462, -71.0893], [42.3430, -71.0892], [42.3402, -71.0905], [42.3382, -71.0935], [42.3378, -71.0975], [42.3398, -71.0992], [42.3430, -71.0978], [42.3455, -71.0955]], // Fens
      [[42.3572, -71.0712], [42.3578, -71.0650], [42.3560, -71.0618], [42.3527, -71.0640], [42.3522, -71.0712]], // Common + Public Garden
      [[42.3080, -71.1220], [42.3050, -71.1150], [42.2980, -71.1130], [42.2900, -71.1170], [42.2880, -71.1270], [42.2960, -71.1300], [42.3040, -71.1280]], // Arboretum
      [[42.3120, -71.0950], [42.3110, -71.0850], [42.3050, -71.0800], [42.2970, -71.0810], [42.2930, -71.0900], [42.2980, -71.0990], [42.3060, -71.1000]], // Franklin Park
      [[42.3365, -71.0140], [42.3352, -71.0108], [42.3332, -71.0120], [42.3338, -71.0152]], // Castle Island
    ],
    parkways: [
      { w: 0.05, pts: [[42.3395, -71.0985], [42.3365, -71.1025], [42.3330, -71.1065], [42.3290, -71.1095], [42.3240, -71.1120], [42.3200, -71.1165]] }, // Riverway, Olmsted Park
      { w: 0.032, pts: [[42.3664, -71.0790], [42.3628, -71.0809], [42.3592, -71.0830], [42.3560, -71.0872], [42.3543, -71.0930], [42.3533, -71.1000]] }, // Esplanade
      { w: 0.02, pts: [[42.3475, -71.0752], [42.3445, -71.0790], [42.3415, -71.0833], [42.3364, -71.0890], [42.3314, -71.0954], [42.3232, -71.0997], [42.3150, -71.1040], [42.3105, -71.1074], [42.3005, -71.1137]] }, // SW Corridor
    ],
    highways: [
      [[42.3556, -71.1600], [42.3552, -71.1300], [42.3522, -71.1160], [42.3498, -71.1020], [42.3480, -71.0940], [42.3474, -71.0850], [42.3470, -71.0760], [42.3478, -71.0680], [42.3472, -71.0600], [42.3462, -71.0500], [42.3478, -71.0405]], // I-90
      [[42.3980, -71.0720], [42.3800, -71.0662], [42.3685, -71.0612], [42.3630, -71.0580], [42.3570, -71.0562], [42.3510, -71.0586], [42.3460, -71.0600], [42.3400, -71.0612], [42.3320, -71.0622], [42.3230, -71.0602], [42.3130, -71.0556], [42.3020, -71.0546], [42.2900, -71.0500], [42.2700, -71.0440]], // I-93
    ],
    roads: [
      [[42.3672, -71.0782], [42.3630, -71.0802], [42.3590, -71.0825], [42.3556, -71.0880], [42.3536, -71.0960], [42.3524, -71.1040], [42.3530, -71.1130], [42.3555, -71.1190], [42.3600, -71.1232], [42.3660, -71.1262], [42.3700, -71.1400]], // Storrow
      [[42.3525, -71.0715], [42.3508, -71.0790], [42.3497, -71.0860], [42.3490, -71.0960], [42.3500, -71.1060], [42.3505, -71.1150], [42.3510, -71.1300], [42.3420, -71.1450], [42.3380, -71.1600]], // Comm Ave
      [[42.3570, -71.0640], [42.3545, -71.0780], [42.3512, -71.0895], [42.3488, -71.0955], [42.3440, -71.1050], [42.3420, -71.1200], [42.3390, -71.1400]], // Beacon St
      [[42.3525, -71.0630], [42.3500, -71.0760], [42.3482, -71.0855], [42.3462, -71.0905], [42.3440, -71.0965], [42.3410, -71.1020], [42.3380, -71.1100]], // Boylston
      [[42.3475, -71.0770], [42.3430, -71.0852], [42.3385, -71.0930], [42.3358, -71.0990], [42.3332, -71.1040], [42.3320, -71.1110], [42.3330, -71.1220]], // Huntington
      [[42.3600, -71.0940], [42.3550, -71.0915], [42.3485, -71.0880], [42.3430, -71.0852], [42.3370, -71.0800], [42.3320, -71.0740], [42.3290, -71.0690], [42.3240, -71.0620], [42.3210, -71.0570]], // Mass Ave
      [[42.3600, -71.0940], [42.3655, -71.1035], [42.3720, -71.1180]], // Mass Ave, Cambridge
      [[42.3626, -71.0785], [42.3632, -71.0900], [42.3655, -71.1035]], // Main St, Cambridge
      [[42.3505, -71.0690], [42.3450, -71.0760], [42.3400, -71.0822], [42.3350, -71.0890], [42.3290, -71.0950], [42.3230, -71.0996], [42.3160, -71.1002]], // Columbus
      [[42.3580, -71.0600], [42.3530, -71.0642], [42.3470, -71.0682], [42.3420, -71.0742], [42.3370, -71.0822], [42.3335, -71.0915], [42.3322, -71.0990]], // Tremont
      [[42.3570, -71.0582], [42.3500, -71.0628], [42.3430, -71.0690], [42.3380, -71.0742], [42.3320, -71.0810], [42.3200, -71.0900], [42.3100, -71.0980], [42.3000, -71.1120]], // Washington
      [[42.3488, -71.0955], [42.3440, -71.1000], [42.3390, -71.1060], [42.3350, -71.1112]], // Brookline Ave
      [[42.3462, -71.0890], [42.3425, -71.0902], [42.3392, -71.0940], [42.3380, -71.0998]], // the Fenway
      [[42.3365, -71.0820], [42.3322, -71.0742], [42.3310, -71.0680]], // Melnea Cass
      [[42.3290, -71.0840], [42.3180, -71.0842], [42.3050, -71.0862], [42.2900, -71.0900]], // Blue Hill Ave
      [[42.3420, -71.0572], [42.3300, -71.0562], [42.3150, -71.0590], [42.3000, -71.0602], [42.2850, -71.0642]], // Dorchester Ave
      [[42.3210, -71.0570], [42.3170, -71.0680], [42.3130, -71.0800], [42.3070, -71.0880]], // Columbia Rd
      [[42.3290, -71.1010], [42.3170, -71.1080], [42.3100, -71.1150], [42.3000, -71.1180]], // Centre St
      [[42.3610, -71.0702], [42.3605, -71.0632], [42.3598, -71.0590]], // Cambridge St
      [[42.3660, -71.0532], [42.3600, -71.0512], [42.3532, -71.0560]], // Atlantic Ave
      [[42.3550, -71.0600], [42.3520, -71.0540], [42.3480, -71.0450], [42.3455, -71.0370], [42.3440, -71.0300]], // Summer St
      [[42.3532, -71.0520], [42.3515, -71.0450], [42.3500, -71.0380]], // Seaport Blvd
      [[42.3435, -71.0580], [42.3395, -71.0520], [42.3360, -71.0450], [42.3355, -71.0350], [42.3362, -71.0250]], // Broadway
      [[42.3720, -71.0630], [42.3770, -71.0650], [42.3830, -71.0720]], // Charlestown Main St
      [[42.3720, -71.0400], [42.3780, -71.0380], [42.3850, -71.0360]], // Meridian St
      [[42.3500, -71.1310], [42.3560, -71.1320], [42.3620, -71.1310]], // Harvard Ave
    ],
    labels: [
      // neighborhoods (k: hood), parks, water, streets (two points: drawn along the line, from z px/mi)
      { t: "Fenway", at: [42.3462, -71.0990], k: "hood" }, { t: "Back Bay", at: [42.3527, -71.0790], k: "hood" },
      { t: "South End", at: [42.3388, -71.0738], k: "hood" }, { t: "Mission Hill", at: [42.3300, -71.1040], k: "hood" },
      { t: "Roxbury", at: [42.3140, -71.0870], k: "hood" }, { t: "Longwood", at: [42.3378, -71.1055], k: "hood", z: 400 },
      { t: "Chinatown", at: [42.3492, -71.0612], k: "hood" }, { t: "Downtown", at: [42.3574, -71.0566], k: "hood" },
      { t: "Beacon Hill", at: [42.3597, -71.0686], k: "hood" }, { t: "North End", at: [42.3656, -71.0548], k: "hood" },
      { t: "Seaport", at: [42.3486, -71.0420], k: "hood" }, { t: "South Boston", at: [42.3336, -71.0430], k: "hood" },
      { t: "East Boston", at: [42.3780, -71.0330], k: "hood" }, { t: "Charlestown", at: [42.3793, -71.0640], k: "hood" },
      { t: "Jamaica Plain", at: [42.3090, -71.1110], k: "hood" }, { t: "Dorchester", at: [42.3050, -71.0640], k: "hood" },
      { t: "Allston", at: [42.3532, -71.1330], k: "hood" }, { t: "Brighton", at: [42.3478, -71.1560], k: "hood" },
      { t: "Cambridge", at: [42.3660, -71.0960], k: "town" }, { t: "Brookline", at: [42.3332, -71.1235], k: "town" },
      { t: "Back Bay Fens", at: [42.3428, -71.0942], k: "park", z: 600 }, { t: "Boston Common", at: [42.3549, -71.0668], k: "park", z: 600 },
      { t: "Franklin Park", at: [42.3040, -71.0900], k: "park", z: 270 }, { t: "Arnold Arboretum", at: [42.2972, -71.1210], k: "park", z: 400 },
      { t: "Jamaica Pond", at: [42.3162, -71.1205], k: "water", z: 600 }, { t: "Boston Harbor", at: [42.3578, -71.0330], k: "water" },
      { t: "Charles River", line: [[42.3566, -71.1000], [42.3586, -71.0860]], k: "water" },
      { t: "Boylston St", line: [[42.3498, -71.0770], [42.3484, -71.0845]], k: "street", z: 600 },
      { t: "Huntington Ave", line: [[42.3428, -71.0856], [42.3392, -71.0920]], k: "street", z: 600 },
      { t: "Massachusetts Ave", line: [[42.3372, -71.0802], [42.3330, -71.0752]], k: "street", z: 600 },
      { t: "Commonwealth Ave", line: [[42.3505, -71.0815], [42.3498, -71.0858]], k: "street", z: 900 },
      { t: "Columbus Ave", line: [[42.3294, -71.0946], [42.3240, -71.0992]], k: "street", z: 600 },
      { t: "Brookline Ave", line: [[42.3440, -71.1000], [42.3400, -71.1048]], k: "street", z: 600 },
      { t: "Tremont St", line: [[42.3442, -71.0712], [42.3418, -71.0745]], k: "street", z: 900 },
      { t: "Beacon St", line: [[42.3448, -71.1036], [42.3430, -71.1110]], k: "street", z: 600 },
      { t: "Storrow Dr", line: [[42.3628, -71.0803], [42.3598, -71.0820]], k: "street", z: 900 },
      { t: "I-90", line: [[42.3478, -71.0700], [42.3471, -71.0760]], k: "hwy", z: 400 },
      { t: "I-93", line: [[42.3400, -71.0612], [42.3330, -71.0622]], k: "hwy", z: 400 },
    ],
  };

  /** the base drawing, in miles (built once, cloned per map; pattern ids are made unique per instance) */
  let base = null;
  function baseDrawing() {
    if (base) return base;
    const g = s("g", { class: "um__base" });
    const [x0, y0] = toXY(42.44, -71.20), [x1, y1] = toXY(42.24, -70.90);
    const rect = (cls, ya, yb) => s("rect", { class: cls, x: x0, y: ya, width: x1 - x0, height: yb - ya });
    g.append(rect("um-land", y0, y1), rect("um-blocks um-blocks--a", y0, y1));
    for (const p of G.parks) g.append(s("path", { class: "um-park", d: curve(p, true) }));
    for (const p of G.parkways) g.append(s("path", { class: "um-parkway", d: curve(p.pts), "stroke-width": p.w }));
    const coast = curve(G.coast) + "L" + G.coastOut.map((q) => f4(toXY(q[0], q[1]))).join("L") + "Z";
    g.append(s("path", { class: "um-water", d: coast }));
    for (const r of G.river) g.append(s("path", { class: "um-river", d: curve(r.pts), "stroke-width": r.w }));
    g.append(s("path", { class: "um-river", d: curve(G.muddy), "stroke-width": 0.012 }));
    g.append(s("path", { class: "um-water", d: curve(G.pond, true) }));
    for (const land of [G.eastBoston, G.north]) {
      const d = land === G.north ? poly(land) : curve(land, true);
      g.append(s("path", { class: "um-land", d }), s("path", { class: "um-blocks um-blocks--a", d }));
    }
    const roads = G.roads.map((r) => curve(r)), hws = G.highways.map((r) => curve(r));
    for (const d of roads) g.append(s("path", { class: "um-road-case", d }));
    for (const d of hws) g.append(s("path", { class: "um-hwy-case", d }));
    for (const d of roads) g.append(s("path", { class: "um-road", d }));
    for (const d of hws) g.append(s("path", { class: "um-hwy", d }));
    base = g;
    return base;
  }

  /* ------------------------------------------------------------------ status shapes (pins, legend) */

  const OCT = (() => { const pts = []; for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + (i * Math.PI) / 4; pts.push((14 + 12.6 * Math.cos(a)).toFixed(2) + " " + (14 + 12.6 * Math.sin(a)).toFixed(2)); } return "M" + pts.join("L") + "Z"; })();
  const SHAPES = {
    pass: { d: "M14 1.6a12.4 12.4 0 1 1 0 24.8a12.4 12.4 0 1 1 0-24.8Z", glyph: "M8.6 14.3l3.6 3.6l7.2-7.6" },
    conditional: { d: "M14 2.2c.9 0 1.7.5 2.2 1.3l10.3 18.4c1 1.7-.3 3.8-2.2 3.8H3.7c-1.9 0-3.2-2.1-2.2-3.8L11.8 3.5c.5-.8 1.3-1.3 2.2-1.3Z", glyph: "M14 10v6.2M14 20.4v.1" },
    fail: { d: OCT, glyph: "M10 10l8 8M18 10l-8 8" },
  };
  const WORD = { pass: "Pass", conditional: "Conditional", fail: "Fail" };
  /** UI.map.shape("pass" | "conditional" | "fail", { size }) → decorative status shape (pin / legend) */
  function shape(kind, o) {
    o = o || {};
    const sh = SHAPES[kind] || SHAPES.pass;
    return s("svg", { class: "um-shape um-shape--" + kind, viewBox: "0 0 28 28", width: o.size || 28, height: o.size || 28, "aria-hidden": "true", focusable: "false" },
      s("path", { class: "um-shape__ring", d: sh.d }), s("path", { class: "um-shape__fill", d: sh.d }), s("path", { class: "um-shape__glyph", d: sh.glyph }));
  }

  const plural = (n, one, many) => n + " " + (n === 1 ? one : many || one + "s");
  /** the pin's name starts with its visible tag ("Saltbox Market Risk 34"), WCAG 2.5.3 label in name */
  function pinLabel(p) {
    return p.name + " Risk " + p.risk + " of 100, " + (A().RESULT_LABEL[p.result] || WORD[p.result]) + ", inspected " + K.formatDate(p.inspected) + ", " + K.data.distanceLabel(p) + " away";
  }
  const A = () => LAB.app;

  /* ------------------------------------------------------------------ the map */

  function map(ctx, o) {
    o = Object.assign({ interactive: true, fit: true }, o || {});
    const live = o.interactive !== false;
    const ids = { a: ctx.uid("blk") };
    let places = (o.places || []).slice();
    let byId = new Map(places.map((p) => [p.id, p]));
    let W = 0, H = 0, pendingFit = o.fit ? { list: null, animate: false } : null;
    const ins = Object.assign({ top: 0, right: 0, bottom: 0, left: 0 }, o.insets || {});
    const c0 = o.center ? toXY(o.center.lat, o.center.lng) : [0, 0];
    const view = { x: c0[0], y: c0[1], s: o.ppm || 600 };
    let hotId = null, selId = o.selected || null, activeKey = null;
    let radius = o.radius || 0, rc = o.radiusCenter || o.here || null;
    let here = o.here || null;

    // drawing
    const world = s("g", { class: "um__world" });
    const blocks = (id, rot) => s("pattern", { id, patternUnits: "userSpaceOnUse", width: 0.064, height: 0.05, patternTransform: "rotate(" + rot + ")" },
      s("path", { class: "um-minor", d: "M0 0.003H0.064M0.003 0V0.05", "stroke-width": 0.0052 }));
    const drawing = baseDrawing().cloneNode(true);
    drawing.querySelectorAll(".um-blocks--a").forEach((el) => el.setAttribute("fill", "url(#" + ids.a + ")"));
    const circle = s("circle", { class: "um-radius", r: 0, cx: 0, cy: 0 });
    world.append(drawing, circle);
    const svg = s("svg", { class: "um__svg", "aria-hidden": "true", focusable: "false" }, s("defs", null, blocks(ids.a, -27)), world);

    const labels = h("div", { class: "um__labels", "aria-hidden": "true" });
    const labelEls = G.labels.map((l) => {
      let ang = 0;
      if (l.line) { const a = toXY(l.line[0][0], l.line[0][1]), b = toXY(l.line[1][0], l.line[1][1]); ang = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI; if (ang > 90) ang -= 180; if (ang < -90) ang += 180; }
      const at = l.line ? toXY((l.line[0][0] + l.line[1][0]) / 2, (l.line[0][1] + l.line[1][1]) / 2) : toXY(l.at[0], l.at[1]);
      const el = h("span", { class: "um-label um-label--" + l.k }, l.t);
      return { el, at, ang, z: l.z || 0 };
    });
    labels.append(...labelEls.map((x) => x.el));
    const radiusTag = h("span", { class: "um-label um-label--radius", hidden: true });
    labels.append(radiusTag);

    const surface = h("div", live
      ? { class: "um__surface", tabindex: "0", role: "application", "aria-roledescription": "map", "aria-label": (o.label || "Map") + ". Arrow keys move the map, plus and minus zoom. The list has the same places." }
      : { class: "um__surface" }, svg, labels);
    const hereEl = h("span", { class: "um-here", "aria-hidden": "true", hidden: !here }, h("i"));
    const pinsList = h("ul", { class: "um__pins", role: live ? "list" : null, "aria-label": live ? "Places on the map" : null, "aria-hidden": live ? null : "true" });
    const overlay = h("div", { class: "um__over" });
    const el = h("div", { class: "um" + (live ? "" : " um--static"), role: live ? null : "img", "aria-label": live ? null : o.label || "Map" }, surface, pinsList, hereEl, overlay);

    // controls
    let zin = null, zout = null, scaleBar = null, scaleText = null;
    if (live) {
      zin = h("button", { type: "button", class: "um-ctl", "aria-label": "Zoom in", onclick: () => { zoomBy(1); moved(); } }, K.icon("plus"));
      zout = h("button", { type: "button", class: "um-ctl", "aria-label": "Zoom out", onclick: () => { zoomBy(-1); moved(); } }, K.icon("minus"));
      const ctls = h("div", { class: "um__ctl" }, h("div", { class: "um-ctl-group", role: "group", "aria-label": "Zoom" }, zin, zout));
      if (o.onLocate !== false) {
        ctls.append(h("button", { type: "button", class: "um-ctl um-ctl--solo", "aria-label": "Show places near my location", title: "Uses your location for this search only; never stored",
          onclick: () => { if (o.onLocate) o.onLocate(); else if (here) { fit(null, { animate: true }); } } }, K.icon("locate")));
      }
      scaleBar = h("i");
      scaleText = h("span");
      const legendId = ctx.uid("key");
      const legend = h("ul", { class: "um-legend", id: legendId, "aria-label": "Pin shapes" }, ["pass", "conditional", "fail"].map((k) => h("li", null, shape(k, { size: 16 }), h("span", null, WORD[k]))));
      const keyBtn = h("button", { type: "button", class: "um-keybtn", "aria-expanded": "false", "aria-controls": legendId },
        h("span", { class: "um-keybtn__shapes", "aria-hidden": "true" }, shape("pass", { size: 14 }), shape("conditional", { size: 14 }), shape("fail", { size: 14 })), h("span", null, "Key"));
      const key = h("div", { class: "um__key" }, legend, h("div", { class: "um__keyrow" }, keyBtn, h("div", { class: "um-scale", "aria-hidden": "true" }, scaleBar, scaleText)));
      const setKey = (open) => { key.classList.toggle("is-open", open); keyBtn.setAttribute("aria-expanded", String(open)); };
      keyBtn.addEventListener("click", () => setKey(!key.classList.contains("is-open")));
      key.addEventListener("keydown", (e) => { if (e.key === "Escape" && key.classList.contains("is-open")) { e.stopPropagation(); setKey(false); keyBtn.focus(); } });
      if (o.legend === "key") el.classList.add("um--compact");
      const attr = h("p", { class: "um__attr" }, h("span", { class: "um__attr-long" }, "Placeholder drawing · the app uses "), h("span", { class: "um__attr-short" }, "Placeholder · "), "© OpenStreetMap");
      el.append(ctls, key, attr);
    } else {
      el.append(h("p", { class: "um__attr um__attr--static", "aria-hidden": "true" }, "Placeholder map"));
    }

    function setInsets(v) {
      Object.assign(ins, v || {});
      el.style.setProperty("--um-t", ins.top + "px"); el.style.setProperty("--um-r", ins.right + "px");
      el.style.setProperty("--um-b", ins.bottom + "px"); el.style.setProperty("--um-l", ins.left + "px");
    }
    setInsets();

    const vc = () => [ins.left + (W - ins.left - ins.right) / 2, ins.top + (H - ins.top - ins.bottom) / 2];
    function px(xy) { const c = vc(); return [c[0] + (xy[0] - view.x) * view.s, c[1] + (xy[1] - view.y) * view.s]; }
    const frameScale = () => { const r = el.getBoundingClientRect(); return el.offsetWidth ? r.width / el.offsetWidth : 1; };

    /* pins + clusters, keyed so CSS transitions carry across renders */
    const nodes = new Map();
    function clusters() {
      const R = !live || view.s >= ZMAX - 1 ? 0 : 36;
      const out = [];
      const pts = [];
      places.forEach((p, i) => { const q = px(toXY(p.lat, p.lng)); if (q[0] > -48 && q[1] > -48 && q[0] < W + 48 && q[1] < H + 48) pts.push({ p, q, i }); });
      const sel = pts.find((x) => x.p.id === selId);
      if (sel) out.push({ items: [sel], q: sel.q, i: sel.i, locked: true });
      for (const it of pts) {
        if (it === sel) continue;
        const c = R ? out.find((c) => !c.locked && Math.hypot(c.q[0] - it.q[0], c.q[1] - it.q[1]) < R) : null;
        if (c) c.items.push(it); else out.push({ items: [it], q: it.q, i: it.i });
      }
      out.sort((a, b) => a.i - b.i);
      for (const c of out) c.key = c.items.length > 1 ? "c:" + c.items[0].p.id : c.items[0].p.id;
      return out;
    }
    function pinNode(p) {
      const tag = h("span", { class: "um-pin__tag", "aria-hidden": "true" }, h("b", null, p.name), " ", h("span", null, "Risk " + p.risk));
      if (!live) return h("li", { class: "um-node" }, h("span", { class: "um-pin um-pin--" + p.result }, shape(p.result)));
      const btn = h("button", { type: "button", class: "um-pin um-pin--" + p.result, tabindex: "-1", "aria-label": pinLabel(p), "aria-pressed": "false" }, shape(p.result), tag);
      btn.addEventListener("click", (e) => { e.stopPropagation(); select(selId === p.id ? null : p.id, { from: "pin" }); });
      btn.addEventListener("pointerenter", () => hover(p.id));
      btn.addEventListener("pointerleave", () => hover(null));
      btn.addEventListener("focus", () => { activeKey = p.id; roving(); hover(p.id); keepInView(p); });
      btn.addEventListener("blur", () => hover(null));
      return h("li", { class: "um-node" }, btn);
    }
    function clusterNode(c) {
      const btn = h("button", { type: "button", class: "um-cluster", tabindex: "-1" }, h("span", { class: "um-cluster__n" }), h("span", { class: "um-cluster__badge" }));
      const tag = h("span", { class: "um-pin__tag um-cluster__tag", "aria-hidden": "true", hidden: true }, h("b"), " ", h("span"));
      btn.addEventListener("click", (e) => { e.stopPropagation(); const n = btn._c; if (n) zoomAt(n.q, 2); moved(); });
      btn.addEventListener("pointerenter", () => { if (btn._c) hover(btn._c.items[0].p.id); });
      btn.addEventListener("pointerleave", () => hover(null));
      btn.addEventListener("focus", () => { activeKey = btn._c && btn._c.key; roving(); });
      return h("li", { class: "um-node um-node--cluster" }, btn, tag);
    }
    function paintCluster(li, c) {
      const btn = li.firstChild;
      btn._c = c;
      const n = c.items.length, counts = { pass: 0, conditional: 0, fail: 0 };
      c.items.forEach((x) => counts[x.p.result]++);
      btn.querySelector(".um-cluster__n").textContent = String(n);
      const parts = ["pass", "conditional", "fail"].filter((k) => counts[k]).map((k) => counts[k] + " " + WORD[k].toLowerCase());
      btn.setAttribute("aria-label", plural(n, "place") + " close together: " + parts.join(", ") + ". Zoom in to see them");
      btn.title = plural(n, "place") + ": " + parts.join(", ");
      // shape-first: the badge is the worst result in the group (fail > conditional > pass), never a colour mix
      const worst = counts.fail ? "fail" : counts.conditional ? "conditional" : "pass";
      const badge = btn.querySelector(".um-cluster__badge");
      if (badge.dataset.k !== worst) { badge.dataset.k = worst; badge.replaceChildren(shape(worst, { size: 16 })); }
    }
    function render(animate) {
      if (!W || !H) return;
      el.classList.toggle("is-anim", !!animate && !ctx.reducedMotion);
      const c = vc();
      world.style.transform = "translate(" + (c[0] - view.x * view.s) + "px," + (c[1] - view.y * view.s) + "px) scale(" + view.s + ")";
      svg.style.setProperty("--um-z", String(view.s));
      el.dataset.zoom = view.s < 300 ? "far" : view.s < 700 ? "mid" : "near";
      if (live && (o.legend || "auto") === "auto") el.classList.toggle("um--compact", W < 560);
      // labels
      for (const l of labelEls) {
        const q = px(l.at), show = view.s >= l.z && q[0] > -160 && q[1] > -40 && q[0] < W + 160 && q[1] < H + 40;
        l.el.hidden = !show;
        if (show) l.el.style.transform = "translate(" + q[0].toFixed(1) + "px," + q[1].toFixed(1) + "px) translate(-50%,-50%)" + (l.ang ? " rotate(" + l.ang.toFixed(1) + "deg)" : "");
      }
      // radius circle + tag
      if (radius && rc) {
        const cxy = toXY(rc.lat, rc.lng);
        circle.setAttribute("cx", cxy[0]); circle.setAttribute("cy", cxy[1]); circle.setAttribute("r", radius);
        circle.style.display = "";
        const q = px([cxy[0] + radius, cxy[1]]);
        radiusTag.hidden = false;
        radiusTag.textContent = (radius === 0.25 ? "¼" : radius === 0.5 ? "½" : String(radius)) + " mi";
        radiusTag.style.transform = "translate(" + q[0].toFixed(1) + "px," + q[1].toFixed(1) + "px) translate(-50%,-50%)";
      } else { circle.style.display = "none"; radiusTag.hidden = true; }
      // you
      if (here) { const q = px(toXY(here.lat, here.lng)); hereEl.hidden = false; hereEl.style.transform = "translate(" + q[0].toFixed(1) + "px," + q[1].toFixed(1) + "px)"; } else hereEl.hidden = true;
      // pins
      const list = clusters();
      const seen = new Set();
      const order = [];
      for (const cl of list) {
        const single = cl.items.length === 1;
        let li = nodes.get(cl.key);
        if (!li) { li = single ? pinNode(cl.items[0].p) : clusterNode(cl); nodes.set(cl.key, li); }
        if (!single) paintCluster(li, cl);
        li._c = cl;
        li.style.transform = "translate(" + cl.q[0].toFixed(1) + "px," + cl.q[1].toFixed(1) + "px)";
        seen.add(cl.key);
        order.push(li);
      }
      for (const [k, li] of nodes) if (!seen.has(k)) { li.remove(); nodes.delete(k); }
      const cur = Array.from(pinsList.children);
      if (cur.length !== order.length || cur.some((x, i) => x !== order[i])) {
        const focused = pinsList.contains(document.activeElement) ? document.activeElement : null;
        order.forEach((li, i) => { if (pinsList.children[i] !== li) pinsList.insertBefore(li, pinsList.children[i] || null); });
        if (focused && focused.isConnected && document.activeElement !== focused) focused.focus({ preventScroll: true });
      }
      if (live) pinsList.setAttribute("aria-label", order.length ? plural(places.filter((p) => list.some((c) => c.items.some((x) => x.p === p))).length, "place") + " on the map, nearest first. Arrow keys move between them" : "No places in this part of the map");
      paint();
      roving();
      // scale bar: a round distance 56–130 px long
      if (scaleBar) {
        const steps = [0.05, 0.1, 0.25, 0.5, 1, 2, 5];
        const d = steps.find((m) => m * view.s >= 56) || 5;
        scaleBar.style.width = Math.round(d * view.s) + "px";
        scaleText.textContent = (d < 0.1 ? d * 5280 + " ft" : d === 0.25 ? "¼ mi" : d === 0.5 ? "½ mi" : d + " mi");
        zin.disabled = view.s >= ZMAX - 1;
        zout.disabled = view.s <= ZMIN + 1;
      }
    }
    function paint() {
      for (const [k, li] of nodes) {
        const c = li._c;
        if (!c) continue;
        const hasHot = hotId && c.items.some((x) => x.p.id === hotId);
        const isSel = c.items.length === 1 && c.items[0].p.id === selId;
        li.classList.toggle("is-hot", !!hasHot);
        li.classList.toggle("is-selected", isSel);
        const btn = li.firstChild;
        if (btn && btn.tagName === "BUTTON" && btn.classList.contains("um-pin")) btn.setAttribute("aria-pressed", String(isSel));
        if (c.items.length > 1 && btn) {
          const hp = hasHot ? c.items.find((x) => x.p.id === hotId).p : null;
          const tag = li.querySelector(".um-cluster__tag");
          if (tag) { tag.firstChild.textContent = hp ? hp.name : ""; tag.lastChild.textContent = hp ? "+" + (c.items.length - 1) + " more here" : ""; tag.hidden = !hp; }
        }
        if (k === activeKey && li.firstChild) li.firstChild.tabIndex = 0;
      }
    }
    function roving() {
      if (!live) return;
      const btns = Array.from(pinsList.querySelectorAll("button"));
      if (!btns.length) return;
      if (!btns.some((b) => b.parentNode._c && b.parentNode._c.key === activeKey)) activeKey = btns[0].parentNode._c.key;
      btns.forEach((b) => { b.tabIndex = b.parentNode._c.key === activeKey ? 0 : -1; });
    }
    pinsList.addEventListener("keydown", (e) => {
      const btns = Array.from(pinsList.querySelectorAll("button"));
      const i = btns.indexOf(document.activeElement);
      if (i < 0) return;
      let j = -1;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") j = Math.min(btns.length - 1, i + 1);
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") j = Math.max(0, i - 1);
      else if (e.key === "Home") j = 0;
      else if (e.key === "End") j = btns.length - 1;
      else if (e.key === "Escape" && selId) { select(null, { from: "pin" }); return; }
      if (j < 0) return;
      e.preventDefault();
      btns[j].focus();
    });

    function hover(id) {
      if (hotId === id) return;
      hotId = id;
      paint();
      if (o.onHover) o.onHover(id ? byId.get(id) : null);
    }
    function keepInView(p) {
      const q = px(toXY(p.lat, p.lng));
      if (q[0] < ins.left + 28 || q[0] > W - ins.right - 28 || q[1] < ins.top + 40 || q[1] > H - ins.bottom - 28) panTo(p);
    }

    /* view changes */
    function zoomTo(sNew, at, animate) {
      sNew = clamp(sNew, ZMIN, ZMAX);
      if (at) { const c = vc(); const wx = view.x + (at[0] - c[0]) / view.s, wy = view.y + (at[1] - c[1]) / view.s; view.x = wx - (at[0] - c[0]) / sNew; view.y = wy - (at[1] - c[1]) / sNew; }
      view.s = sNew;
      render(animate !== false);
    }
    function zoomBy(d, at) {
      const cur = view.s;
      const next = d > 0 ? ZOOMS.find((z) => z > cur * 1.01) || ZMAX : ZOOMS.slice().reverse().find((z) => z < cur * 0.99) || ZMIN;
      zoomTo(next, at);
    }
    /** zoom in `steps` levels and center on screen point q (a cluster) */
    function zoomAt(q, steps) {
      const c = vc();
      const wx = view.x + (q[0] - c[0]) / view.s, wy = view.y + (q[1] - c[1]) / view.s;
      let sNew = view.s;
      for (let i = 0; i < steps; i++) sNew = ZOOMS.find((z) => z > sNew * 1.01) || ZMAX;
      view.s = sNew; view.x = wx; view.y = wy;
      render(true);
    }
    function panToXY(x, y, animate) { view.x = x; view.y = y; render(animate); }
    function panTo(ll, animate) { const q = toXY(ll.lat, ll.lng); panToXY(q[0], q[1], animate !== false); }
    function fit(list, opts) {
      opts = opts || {};
      if (!W || !H) { pendingFit = { list, animate: false, pad: opts.pad }; return; }
      const pts = (list || places).map((p) => toXY(p.lat, p.lng));
      if (here && opts.here !== false) pts.push(toXY(here.lat, here.lng));
      if (radius && rc) { const c = toXY(rc.lat, rc.lng); pts.push([c[0] - radius, c[1] - radius], [c[0] + radius, c[1] + radius]); }
      if (!pts.length) return;
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const q of pts) { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); }
      const pad = opts.pad == null ? 36 : opts.pad;
      const vw = Math.max(80, W - ins.left - ins.right - 2 * pad), vh = Math.max(80, H - ins.top - ins.bottom - 2 * pad);
      view.s = clamp(Math.min(vw / Math.max(0.15, x1 - x0), vh / Math.max(0.15, y1 - y0)), ZMIN, opts.max || o.fitMax || ZMAX);
      view.x = (x0 + x1) / 2; view.y = (y0 + y1) / 2;
      render(!!opts.animate);
    }
    function moved() { if (o.onMove) o.onMove({ center: toLL(view.x, view.y), ppm: view.s, user: true }); }

    function select(id, opts) {
      opts = opts || {};
      selId = id && byId.has(id) ? id : null;
      if (selId && opts.pan !== false) {
        const p = byId.get(selId);
        const q = px(toXY(p.lat, p.lng));
        if (q[0] < ins.left + 40 || q[0] > W - ins.right - 40 || q[1] < ins.top + 60 || q[1] > H - ins.bottom - 40) panTo(p);
        else render(true);
      } else render(true);
      if (opts.from && o.onSelect) o.onSelect(selId ? byId.get(selId) : null);
    }

    /* pointer: drag to pan, tap the empty map to clear the selection, double-click to zoom */
    let drag = null;
    if (live) {
      surface.addEventListener("pointerdown", (e) => {
        if (e.button !== 0) return;
        drag = { id: e.pointerId, x: e.clientX, y: e.clientY, vx: view.x, vy: view.y, moved: false, k: frameScale() };
        try { surface.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      });
      surface.addEventListener("pointermove", (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        const dx = (e.clientX - drag.x) / drag.k, dy = (e.clientY - drag.y) / drag.k;
        if (!drag.moved && Math.hypot(dx, dy) < 5) return;
        if (!drag.moved) { drag.moved = true; el.classList.add("is-dragging"); }
        view.x = drag.vx - dx / view.s; view.y = drag.vy - dy / view.s;
        render(false);
      });
      const end = (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        const was = drag.moved;
        drag = null;
        el.classList.remove("is-dragging");
        if (was) moved(); else if (selId && e.type === "pointerup") select(null, { from: "map" });
      };
      surface.addEventListener("pointerup", end);
      surface.addEventListener("pointercancel", end);
      surface.addEventListener("dblclick", (e) => { const r = el.getBoundingClientRect(), k = frameScale(); zoomBy(1, [(e.clientX - r.left) / k, (e.clientY - r.top) / k]); moved(); });
      surface.addEventListener("keydown", (e) => {
        const step = 90 / view.s;
        if (e.key === "ArrowLeft") view.x -= step; else if (e.key === "ArrowRight") view.x += step;
        else if (e.key === "ArrowUp") view.y -= step; else if (e.key === "ArrowDown") view.y += step;
        else if (e.key === "+" || e.key === "=") { e.preventDefault(); zoomBy(1); moved(); return; }
        else if (e.key === "-" || e.key === "_") { e.preventDefault(); zoomBy(-1); moved(); return; }
        else return;
        e.preventDefault();
        render(true);
        moved();
      });
    }

    const ro = new ResizeObserver(() => {
      const w = el.clientWidth, hh = el.clientHeight;
      if (w === W && hh === H) return;
      W = w; H = hh;
      if (pendingFit) { const pf = pendingFit; pendingFit = null; fit(pf.list, { pad: pf.pad }); } else render(false);
    });
    ro.observe(el);
    ctx.signal.addEventListener("abort", () => ro.disconnect());

    return {
      el, overlay,
      setPlaces(list, opts) {
        places = (list || []).slice();
        byId = new Map(places.map((p) => [p.id, p]));
        if (selId && !byId.has(selId)) selId = null;
        if (opts && opts.fit) fit(null, { animate: opts.animate !== false }); else render(false);
      },
      highlight(id) { if (hotId === id) return; hotId = id; paint(); },
      select: (id, opts) => select(id, Object.assign({}, opts, { from: null })),
      get selected() { return selId; },
      setRadius(mi, center) { radius = mi || 0; if (center) rc = center; render(true); },
      setHere(ll) { here = ll; render(false); },
      fit: (list, opts) => fit(list, opts),
      zoomBy: (d) => zoomBy(d),
      panTo: (ll, animate) => panTo(ll, animate),
      center: () => toLL(view.x, view.y),
      ppm: () => view.s,
      /** change the covered edges; the drawing stays put on screen (only the controls and centre move) */
      setInsets(v) {
        const c0 = W ? vc() : null;
        setInsets(v);
        if (c0) { const c1 = vc(); view.x += (c1[0] - c0[0]) / view.s; view.y += (c1[1] - c0[1]) / view.s; }
        render(false);
      },
      /** focus the pin of a place (keyboard handoff from a list) */
      focusPin(id) { const li = nodes.get(id); if (li && li.firstChild && li.firstChild.focus) li.firstChild.focus(); },
      destroy() { ro.disconnect(); },
    };
  }

  /* ------------------------------------------------------------------ bottom sheet (phone) */

  /**
   * UI.map.sheet(ctx, { title: node, body: node, state, fullTop: () => px, peekExtra, onChange(state, visiblePx) })
   * Three snap points: peek (just the header), half, full (up to fullTop). Drag the header, or use the
   * Map / Both / List buttons. The body scrolls inside; in peek it is inert so focus never lands under the fold.
   */
  function sheet(ctx, o) {
    o = o || {};
    const STATES = [
      { id: "peek", label: "Map", sr: "Show the map, list minimized" },
      { id: "half", label: "Both", sr: "Show the map and the list" },
      { id: "full", label: "List", sr: "Show the full list" },
    ];
    let state = o.state || "half";
    const btns = STATES.map((st) => h("button", { type: "button", class: "ums__seg-btn", "aria-pressed": "false", onclick: () => set(st.id, true) },
      h("span", { "aria-hidden": "true" }, st.label), h("span", { class: "sr-only" }, st.sr)));
    const seg = h("div", { class: "ums__seg", role: "group", "aria-label": "List size" }, btns);
    const grip = h("div", { class: "ums__grip", "aria-hidden": "true" }, h("i"));
    const head = h("div", { class: "ums__head" }, grip, h("div", { class: "ums__bar" }, h("div", { class: "ums__title" }, o.title || null), seg));
    const body = h("div", { class: "ums__body" }, o.body || null);
    const sh = h("div", { class: "ums" }, head, body);
    const wrap = h("div", { class: "ums-wrap" }, sh);
    let Hs = 0, tops = { full: 0, half: 0, peek: 0 };

    function measure() {
      Hs = wrap.clientHeight;
      if (!Hs) return;
      const full = Math.round(typeof o.fullTop === "function" ? o.fullTop() : o.fullTop || 0);
      const peek = Hs - head.offsetHeight - (o.peekExtra || 0);
      tops = { full, peek: Math.max(full + 80, peek), half: Math.round(clamp(Hs * 0.52, full + 120, peek - 120)) };
      sh.style.height = Hs - full + "px";
      apply(false);
    }
    function apply(anim, y) {
      sh.classList.toggle("is-anim", !!anim && !ctx.reducedMotion);
      const top = y == null ? tops[state] : y;
      sh.style.transform = "translateY(" + top + "px)";
      if (y != null) return;
      body.style.paddingBottom = Math.max(0, tops[state] - tops.full) + "px";
      body.inert = state === "peek";
      wrap.dataset.state = state;
      btns.forEach((b, i) => b.setAttribute("aria-pressed", String(STATES[i].id === state)));
      if (o.onChange) o.onChange(state, Hs - tops[state]);
    }
    function set(id, user) {
      if (!tops[id] && id !== "full") return;
      state = id;
      apply(!!user);
    }

    // drag the header (pointer only; the buttons do the same)
    let drag = null;
    head.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || e.target.closest("button, a, input")) return;
      const r = wrap.getBoundingClientRect();
      drag = { id: e.pointerId, y: e.clientY, t: performance.now(), top: tops[state], k: wrap.offsetHeight ? r.height / wrap.offsetHeight : 1, moved: false, last: tops[state], v: 0 };
      try { head.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    });
    head.addEventListener("pointermove", (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dy = (e.clientY - drag.y) / drag.k;
      if (!drag.moved && Math.abs(dy) < 5) return;
      drag.moved = true;
      const y = clamp(drag.top + dy, tops.full, tops.peek);
      const now = performance.now();
      drag.v = (y - drag.last) / Math.max(1, now - drag.t);
      drag.t = now; drag.last = y;
      apply(false, y);
    });
    const end = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag;
      drag = null;
      if (!d.moved) { set(state === "peek" ? "half" : state === "half" ? "full" : "half", true); return; }
      const order = ["full", "half", "peek"];
      let target = order.reduce((best, id) => (Math.abs(tops[id] - d.last) < Math.abs(tops[best] - d.last) ? id : best), "half");
      if (Math.abs(d.v) > 0.6) { const i = order.indexOf(state); target = order[clamp(i + (d.v > 0 ? 1 : -1), 0, 2)]; }
      set(target, true);
    };
    head.addEventListener("pointerup", end);
    head.addEventListener("pointercancel", end);
    // keyboard focus inside the list never sits under the fold
    body.addEventListener("focusin", (e) => {
      const wr = wrap.getBoundingClientRect(), er = e.target.getBoundingClientRect(), k = wrap.offsetHeight ? wr.height / wrap.offsetHeight : 1;
      const over = (er.bottom - wr.bottom) / k + 12;
      if (over > 0) body.scrollTop += over;
    });

    const ro = new ResizeObserver(measure);
    ro.observe(wrap);
    ctx.signal.addEventListener("abort", () => ro.disconnect());
    return { el: wrap, sheet: sh, head, body, set: (id) => set(id, true), get state() { return state; }, measure, tops: () => Object.assign({}, tops) };
  }

  map.sheet = sheet;
  map.shape = shape;
  map.pinLabel = pinLabel;
  map.toXY = toXY;
  map.toLL = toLL;
  map.ZOOMS = ZOOMS;
  UI.map = map;
})();
