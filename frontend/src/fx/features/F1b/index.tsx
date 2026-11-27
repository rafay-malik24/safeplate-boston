/**
 * F1b "Card Cascade": Nearby as a map with a rising card strip (REF-SF1, Workcation App map
 * animation by Paweł Szymankiewicz for Droids On Roids, Dribbble).
 *
 * Signature (timings from the GIF, see ease.ts): switching to the map pushes the list out, the map
 * fades in, photo cards rise from the bottom 150 ms apart and the numbered status markers cascade in
 * 90 ms apart from the strip upward, each with a shrinking halo. Tapping a card grows that card into
 * the detail sheet (shared element: translate + clip + photo scale, 240 ms) while the other markers
 * fade, the map zooms toward the place and a dotted route draws to where you are.
 */
import L from "leaflet";
import { motion } from "motion/react";
import { ArrowUpRight, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Footprints, List, LocateFixed, MapIcon, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent as RKeyboardEvent } from "react";
import { StatusBadge } from "../../../components/StatusBadge";
import { MAP_ATTRIBUTION, MAP_TILE_URL } from "../../../config";
import { useAnnounce } from "../../../lib/announce";
import { CTA, DATA_CREDIT, HEADLINES } from "../../kit/copy";
import { useFx } from "../../kit/env";
import { useTokenColor } from "../../kit/gate";
import { gsap, useGSAP } from "../../kit/gsap";
import { Photo } from "../../kit/Photo";
import { useSlot } from "../../kit/slot";
import { fmt, nearbyPlaces, useLocate, walkMin, type Place } from "./data";
import { T } from "./ease";

const COUNT = 10;
const label = "font-mono text-xs uppercase tracking-[0.08em] text-muted";
const CREDIT = DATA_CREDIT.split(". ")[0];

/** Status shapes (circle + check, triangle + !, octagon + x) with a ground-colored keyline. Static markup. */
const SHAPE: Record<Place["result"], string> = {
  pass: '<svg viewBox="-2 -2 28 28" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="11.5" fill="var(--sp-pass)" stroke="var(--sp-bg)" stroke-width="2.2"/><path d="M7.2 12.4l3.2 3.2 6.3-6.6" fill="none" stroke="var(--sp-passBg)" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  conditional: '<svg viewBox="-2 -2 28 28" aria-hidden="true" focusable="false"><path d="M12 0.6L24 22.4H0z" fill="var(--sp-cond)" stroke="var(--sp-bg)" stroke-width="2.2" stroke-linejoin="round"/><path d="M12 8.6v6" stroke="var(--sp-condBg)" stroke-width="2.7" stroke-linecap="round"/><circle cx="12" cy="18.4" r="1.6" fill="var(--sp-condBg)"/></svg>',
  fail: '<svg viewBox="-2 -2 28 28" aria-hidden="true" focusable="false"><path d="M7.4 0.4h9.2l7 7v9.2l-7 7H7.4l-7-7V7.4z" fill="var(--sp-fail)" stroke="var(--sp-bg)" stroke-width="2.2" stroke-linejoin="round"/><path d="M8.2 8.2l7.6 7.6M15.8 8.2l-7.6 7.6" stroke="var(--sp-failBg)" stroke-width="2.7" stroke-linecap="round"/></svg>',
};

const CSS = `
.f1b-map .leaflet-container{background:var(--sp-surface2)}
.f1b-map .leaflet-tile-pane{filter:grayscale(1) sepia(.2) contrast(1.04);opacity:.66}
.f1b-map[data-theme="dark"] .leaflet-tile-pane{filter:grayscale(1) invert(1) contrast(.9);opacity:.52}
.f1b-marker{background:transparent;border:0;border-radius:50%}
.f1b-mk{width:34px;height:34px;transition:transform 240ms cubic-bezier(0.25,1,0.5,1)}
.f1b-marker.is-hot .f1b-mk{transform:scale(1.18)}
.f1b-marker.is-sel .f1b-mk{transform:scale(1.3)}
.f1b-in{position:relative;width:34px;height:34px}
.f1b-halo{position:absolute;inset:0;border-radius:50%;opacity:0;pointer-events:none}
.f1b-marker[data-cat="pass"] .f1b-halo{background:var(--sp-pass)}
.f1b-marker[data-cat="conditional"] .f1b-halo{background:var(--sp-cond)}
.f1b-marker[data-cat="fail"] .f1b-halo{background:var(--sp-fail)}
.f1b-shape{position:absolute;inset:0;display:block}
.f1b-shape svg{width:34px;height:34px;display:block}
.f1b-num{position:absolute;right:-7px;top:-8px;min-width:18px;height:18px;padding:0 4px;border-radius:9px;background:var(--sp-text);color:var(--sp-bg);font:700 10px/18px var(--sp-font-mono);text-align:center}
.f1b-you{background:transparent;border:0}
.f1b-map .leaflet-top{top:var(--f1b-hh,0px)}
.f1b-strip{scrollbar-width:none}
.f1b-strip::-webkit-scrollbar{display:none}
.f1b-card[data-hot="true"]{box-shadow:0 0 0 3px var(--sp-accent)}
.f1b-rm .f1b-mk{transition:none}
`;

interface MarkerParts {
  marker: L.Marker;
  inner: HTMLElement;
  halo: HTMLElement;
}

/** Points along a gentle arc from a to b (the dotted route; no street routing in the demo). */
function arc(a: L.LatLng, b: L.LatLng, n = 48): L.LatLng[] {
  const mx = (a.lat + b.lat) / 2, my = (a.lng + b.lng) / 2;
  const dx = b.lat - a.lat, dy = b.lng - a.lng;
  const c = L.latLng(mx - dy * 0.22, my + dx * 0.22);
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, u = 1 - t;
    return L.latLng(u * u * a.lat + 2 * u * t * c.lat + t * t * b.lat, u * u * a.lng + 2 * u * t * c.lng + t * t * b.lng);
  });
}

export default function F1b() {
  const { reducedMotion: rm, isMobile: phone, go, settings } = useFx();
  const { H, H2 } = useSlot();
  const announce = useAnnounce();
  const accent = useTokenColor("accent");
  const { origin, status, locate } = useLocate();
  const places = useMemo(() => nearbyPlaces(origin, COUNT), [origin]);
  const byId = useMemo(() => new Map(places.map((p) => [p.id, p])), [places]);
  const rank = useMemo(() => new Map(places.map((p, i) => [p.id, i + 1])), [places]);

  const [view, setView] = useState<"map" | "list">("map");
  const [hot, setHot] = useState<string | null>(null);
  const [detail, setDetail] = useState<string | null>(null);
  const [full, setFull] = useState(false);
  const [area, setArea] = useState({ w: 0, h: 0 });
  const [ready, setReady] = useState(0);

  const stage = useRef<HTMLDivElement>(null);
  const headerEl = useRef<HTMLElement>(null);
  const [headerH, setHeaderH] = useState(0);
  const areaEl = useRef<HTMLDivElement>(null);
  const mapLayer = useRef<HTMLDivElement>(null);
  const listLayer = useRef<HTMLDivElement>(null);
  const mapEl = useRef<HTMLDivElement>(null);
  const stripWrap = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLUListElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const panelTitle = useRef<HTMLHeadingElement>(null);
  const map = useRef<L.Map | null>(null);
  /** One canvas renderer for the route, reused (no new full-size canvas per open). */
  const routeRenderer = useRef<L.Canvas | null>(null);
  const markers = useRef(new Map<string, MarkerParts>());
  const cards = useRef(new Map<string, HTMLButtonElement>());
  const route = useRef<L.Polyline | null>(null);
  const prevView = useRef<{ c: L.LatLng; z: number } | null>(null);
  const openTl = useRef<gsap.core.Timeline | null>(null);
  const pending = useRef<string | null>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const closing = useRef(false);
  const cb = useRef({ open: (_id: string) => {}, setHot, focusCard: (_id: string) => {} });

  const far = places[places.length - 1];
  const where = origin.demo ? `${origin.label} (demo location)` : "your location";
  const dPlace = detail ? byId.get(detail) : undefined;

  // Geometry of the detail sheet (desktop: left column; phone: bottom sheet that can expand).
  const geo = useMemo(() => {
    if (phone) {
      // Full-bleed map under an overlaid header (as in the reference): the sheet peeks with its top edge
      // at 34 % of the screen and stops 26 px above the bottom so the OSM attribution stays visible.
      const top = 16;
      const peek = Math.round(area.h * 0.34);
      return { left: 8, top, width: Math.max(0, area.w - 16), height: Math.max(0, area.h - top - 26), peekY: Math.max(0, peek - top) };
    }
    const width = Math.min(440, Math.round(area.w * 0.36));
    return { left: 16, top: 16, width, height: Math.max(0, area.h - 32), peekY: 0 };
  }, [phone, area]);
  const photoH = Math.round((geo.width * 10) / 16);

  // Phone header height (the header overlays the full-bleed map there).
  useEffect(() => {
    const el = headerEl.current!;
    const ro = new ResizeObserver(() => setHeaderH(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Track the map area size.
  useEffect(() => {
    const el = areaEl.current!;
    const ro = new ResizeObserver(() => setArea({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Map: created once. Attribution stays visible (bottom-right under the strip; top-left on phones).
  useEffect(() => {
    const m = L.map(mapEl.current!, { zoomControl: false, attributionControl: false, scrollWheelZoom: false, zoomSnap: 0.5 });
    L.control.zoom({ position: "topright" }).addTo(m);
    L.control.attribution({ position: phone ? "topleft" : "bottomright" }).addTo(m);
    L.tileLayer(MAP_TILE_URL, { attribution: MAP_ATTRIBUTION, maxZoom: 19 }).addTo(m);
    m.getContainer().setAttribute("role", "region");
    routeRenderer.current = L.canvas({ padding: 0.1 }).addTo(m); // created up front: no canvas allocation on open
    map.current = m;
    const ro = new ResizeObserver(() => m.invalidateSize());
    ro.observe(m.getContainer());
    return () => {
      ro.disconnect();
      m.remove();
      map.current = null;
      markers.current.clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    map.current?.getContainer().setAttribute("aria-label", `Map of ${places.length} places near ${origin.demo ? origin.label : "you"}. Markers are numbered like the cards below and are buttons.`);
  }, [places.length, origin]);

  // Markers (numbered like the cards; shape + glyph per status) and the initial view.
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    const group = L.layerGroup().addTo(m);
    L.marker([origin.lat, origin.lng], {
      icon: L.divIcon({
        className: "f1b-you",
        html: '<svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true" focusable="false"><circle cx="16" cy="16" r="14" fill="var(--sp-focus)" opacity=".2"/><circle cx="16" cy="16" r="7" fill="var(--sp-focus)" stroke="var(--sp-bg)" stroke-width="3"/></svg>',
        iconSize: [30, 30],
        iconAnchor: [15, 15],
      }),
      keyboard: false,
      interactive: false,
    }).addTo(group);
    markers.current.clear();
    places.forEach((p, i) => {
      const root = document.createElement("div");
      root.className = "f1b-mk";
      const inner = document.createElement("div");
      inner.className = "f1b-in";
      const halo = document.createElement("span");
      halo.className = "f1b-halo";
      const shape = document.createElement("span");
      shape.className = "f1b-shape";
      shape.innerHTML = SHAPE[p.result]; // static SVG
      const num = document.createElement("span");
      num.className = "f1b-num";
      num.textContent = String(i + 1);
      inner.append(halo, shape, num);
      root.append(inner);
      if (!rm) inner.style.opacity = "0";
      const mk = L.marker([p.lat, p.lng], {
        icon: L.divIcon({ className: "sp-marker f1b-marker", html: root, iconSize: [34, 34], iconAnchor: [17, 17] }),
        keyboard: true,
      });
      mk.on("click", () => cb.current.open(p.id));
      mk.on("mouseover", () => cb.current.setHot(p.id));
      mk.on("mouseout", () => cb.current.setHot(null));
      mk.addTo(group);
      const node = mk.getElement();
      if (node) {
        node.dataset.cat = p.result;
        node.setAttribute("aria-label", `${i + 1}. ${fmt.marker(p)}`);
        node.addEventListener("keydown", (e) => {
          if (e.key === " ") {
            e.preventDefault();
            cb.current.open(p.id);
          }
        });
        node.addEventListener("focus", () => {
          cb.current.setHot(p.id);
          cb.current.focusCard(p.id);
        });
        node.addEventListener("blur", () => cb.current.setHot(null));
      }
      markers.current.set(p.id, { marker: mk, inner, halo });
    });
    const size = m.getSize();
    const stripH = stripWrap.current?.offsetHeight ?? 220;
    m.fitBounds(L.latLngBounds([[origin.lat, origin.lng], ...places.map((p) => [p.lat, p.lng] as [number, number])]), {
      paddingTopLeft: [40, phone ? (headerEl.current?.offsetHeight ?? 180) + 32 : 56],
      paddingBottomRight: [phone ? 40 : 72, Math.min(stripH + 24, size.y * 0.55)],
      animate: false,
    });
    setReady((r) => r + 1);
    return () => {
      group.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [places, origin]);

  // Hover / selection classes stay in sync with the cards.
  useEffect(() => {
    for (const [id, { marker }] of markers.current) {
      const node = marker.getElement();
      if (!node) continue;
      node.classList.toggle("is-hot", id === hot && id !== detail);
      node.classList.toggle("is-sel", id === detail);
      const hidden = !!detail && id !== detail;
      node.tabIndex = hidden ? -1 : 0;
      if (hidden) node.setAttribute("aria-hidden", "true");
      else node.removeAttribute("aria-hidden");
      marker.setZIndexOffset(id === detail ? 1000 : id === hot ? 500 : 0);
    }
  }, [hot, detail, ready]);

  const { contextSafe } = useGSAP(
    () => {
      gsap.set(listLayer.current, { xPercent: -100, visibility: "hidden" });
      if (!rm) {
        gsap.set(mapEl.current, { opacity: 0 });
        gsap.set(strip.current!.children, { opacity: 0 });
      }
    },
    { scope: stage },
  );

  /** Cards currently inside the strip's viewport, left to right. */
  const visibleCards = () => {
    const s = strip.current!;
    const r = s.getBoundingClientRect();
    return [...s.children].filter((li) => {
      const b = li.getBoundingClientRect();
      return b.right > r.left + 4 && b.left < r.right - 4;
    }) as HTMLElement[];
  };

  /** The signature entrance: push → map fade → cards rise (150 ms) → markers cascade (90 ms). */
  const playIntro = contextSafe((withPush: boolean) => {
    const m = map.current;
    if (!m) return;
    const all = [...strip.current!.children] as HTMLElement[];
    const order = [...markers.current.values()].sort((a, b) => m.latLngToContainerPoint(b.marker.getLatLng()).y - m.latLngToContainerPoint(a.marker.getLatLng()).y);
    const done = () => {
      gsap.set(listLayer.current, { visibility: "hidden" });
      const id = pending.current;
      pending.current = null;
      if (id) cb.current.open(id);
    };
    if (rm) {
      gsap.set(all, { opacity: 1, y: 0 });
      gsap.set(order.map((o) => o.inner), { opacity: 1, scale: 1 });
      gsap.set(mapLayer.current, { xPercent: 0, visibility: "visible" });
      gsap.set(listLayer.current, { xPercent: -100 });
      gsap.fromTo(mapEl.current, { opacity: withPush ? 0 : 1 }, { opacity: 1, duration: withPush ? 0.12 : 0, ease: "none", onComplete: done });
      return;
    }
    const vis = visibleCards();
    gsap.set(all.filter((c) => !vis.includes(c)), { opacity: 1, y: 0 });
    const rise = Math.round((stage.current?.clientHeight ?? 800) * T.rise);
    const tl = gsap.timeline({ onComplete: done });
    if (withPush) {
      gsap.set(mapLayer.current, { visibility: "visible" });
      tl.fromTo(listLayer.current, { xPercent: 0 }, { xPercent: -100, duration: T.push, ease: "F1b-push" }, 0).fromTo(mapLayer.current, { xPercent: 100 }, { xPercent: 0, duration: T.push, ease: "F1b-push" }, 0);
    }
    tl.fromTo(mapEl.current, { opacity: 0 }, { opacity: 1, duration: T.mapDur, ease: "F1b-fade" }, T.mapAt);
    vis.forEach((li, i) => {
      const at = T.cardAt + i * T.cardStagger;
      tl.fromTo(li, { y: rise }, { y: 0, duration: T.cardDur, ease: "F1b-rise" }, at).fromTo(li, { opacity: 0 }, { opacity: 1, duration: T.cardFade, ease: "none" }, at);
    });
    order.forEach((o, j) => {
      const at = T.markerAt + j * T.markerStagger;
      tl.fromTo(o.inner, { opacity: 0, scale: 1.25 }, { opacity: 1, scale: 1, duration: T.markerIn, ease: "power2.out" }, at).fromTo(
        o.halo,
        { opacity: 0.55, scale: 2.2 },
        { opacity: 0, scale: 1, duration: T.halo, ease: "power1.out" },
        at,
      );
    });
  });

  const playBack = contextSafe(() => {
    gsap.set(listLayer.current, { visibility: "visible" });
    const tl = gsap.timeline({ onComplete: () => gsap.set(mapLayer.current, { visibility: "hidden" }) });
    const d = rm ? 0 : T.pushBack;
    tl.fromTo(mapLayer.current, { xPercent: 0 }, { xPercent: 100, duration: d, ease: "F1b-push" }, 0).fromTo(listLayer.current, { xPercent: -100 }, { xPercent: 0, duration: d, ease: "F1b-push" }, 0);
    if (rm) tl.fromTo(listLayer.current, { opacity: 0 }, { opacity: 1, duration: 0.12, ease: "none" }, 0);
  });

  // First entrance (and again whenever the place set changes, e.g. after "Check where I am").
  useEffect(() => {
    if (ready && view === "map") playIntro(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  const switchView = (v: "map" | "list") => {
    if (v === view) return;
    if (detail) closeDetail(true);
    setView(v);
    if (v === "map") playIntro(true);
    else playBack();
  };

  /** Marker pulse (halo out, marker up and back), used when a card is hovered, focused or becomes leftmost. */
  const pulse = contextSafe((id: string) => {
    const o = markers.current.get(id);
    if (!o || rm || detail) return;
    gsap
      .timeline()
      .to(o.inner, { scale: 1.32, duration: 0.09, ease: "power2.out" })
      .to(o.inner, { scale: 1, duration: 0.15, ease: "power2.inOut" })
      .fromTo(o.halo, { opacity: 0.5, scale: 1 }, { opacity: 0, scale: 2.4, duration: 0.3, ease: "power1.out" }, 0);
  });

  const pulseRef = useRef(pulse);
  pulseRef.current = pulse;

  // Leftmost card after a strip scroll → its marker pulses (as in the reference's carousel drag).
  useEffect(() => {
    const s = strip.current!;
    let t = 0;
    let last = "";
    const on = () => {
      window.clearTimeout(t);
      t = window.setTimeout(() => {
        const first = [...s.children].find((li) => (li as HTMLElement).offsetLeft + 8 >= s.scrollLeft) as HTMLElement | undefined;
        const id = first?.dataset.id;
        if (id && id !== last) {
          last = id;
          pulseRef.current(id);
        }
      }, 120);
    };
    s.addEventListener("scroll", on, { passive: true });
    return () => {
      s.removeEventListener("scroll", on);
      window.clearTimeout(t);
    };
  }, []);

  const scrollToCard = useCallback(
    (id: string, smooth: boolean) => {
      const s = strip.current;
      const li = cards.current.get(id)?.parentElement;
      if (!s || !li) return;
      const pad = 20;
      if (li.offsetLeft < s.scrollLeft + pad || li.offsetLeft + li.offsetWidth > s.scrollLeft + s.clientWidth - pad)
        s.scrollTo({ left: Math.max(0, li.offsetLeft - pad), behavior: smooth && !rm ? "smooth" : "auto" });
    },
    [rm],
  );

  /** Center the place in the part of the map the sheet leaves free, zooming in one step if "you" still fits. */
  const zoomTo = (p: Place) => {
    const m = map.current;
    if (!m) return;
    prevView.current = { c: m.getCenter(), z: m.getZoom() };
    const W = area.w, Hh = area.h;
    const free = phone ? { x0: 0, y0: 0, x1: W, y1: geo.top + geo.peekY } : { x0: geo.left + geo.width, y0: 0, x1: W, y1: Hh };
    const xt = (free.x0 + free.x1) / 2, yt = (free.y0 + free.y1) / 2;
    const target = L.latLng(p.lat, p.lng), you = L.latLng(origin.lat, origin.lng);
    const cur = m.getZoom();
    let pick = { z: cur, c: m.unproject(m.project(target, cur).add([W / 2 - xt, Hh / 2 - yt]), cur) };
    for (const z of [Math.min(cur + 1, 17), cur]) {
      const c = m.project(target, z).add([W / 2 - xt, Hh / 2 - yt]);
      const ys = m.project(you, z).subtract(c).add([W / 2, Hh / 2]);
      if (ys.x > free.x0 + 24 && ys.x < free.x1 - 24 && ys.y > free.y0 + 24 && ys.y < free.y1 - 24) {
        pick = { z, c: m.unproject(c, z) };
        break;
      }
    }
    m.setView(pick.c, pick.z, { animate: !rm });
  };

  const ensureRoute = (p: Place) => {
    const m = map.current!;
    route.current?.remove();
    const pts = arc(L.latLng(p.lat, p.lng), L.latLng(origin.lat, origin.lng));
    const line = L.polyline([pts[0]!, pts[0]!], { renderer: routeRenderer.current ?? undefined, color: accent, weight: 4, opacity: 1, dashArray: "0.1 9", lineCap: "round", interactive: false }).addTo(m);
    route.current = line;
    return (t: number) => {
      const f = t * (pts.length - 1);
      const k = Math.floor(f);
      const a = pts[k]!, b = pts[Math.min(k + 1, pts.length - 1)]!;
      const end = L.latLng(a.lat + (b.lat - a.lat) * (f - k), a.lng + (b.lng - a.lng) * (f - k));
      line.setLatLngs([...pts.slice(0, k + 1), end]);
    };
  };

  const openDetail = (id: string) => {
    const p = byId.get(id);
    if (!p || detail) return;
    if (view !== "map") {
      pending.current = id;
      switchView("map");
      return;
    }
    returnFocus.current = document.activeElement as HTMLElement | null;
    scrollToCard(id, false);
    // Start the map zoom in the same frame as the card's expansion (Leaflet starts its zoom on the next frame).
    zoomTo(p);
    closing.current = false;
    setFull(false);
    setDetail(id);
    announce(`${p.name} details: ${fmt.status(p)}, inspected ${fmt.date(p)}, risk ${p.risk}, about ${walkMin(p)} minutes' walk.`);
  };

  // The shared-element expansion (runs once the sheet is in the DOM at its final layout).
  useGSAP(
    () => {
      if (!detail || !panel.current) return;
      const p = byId.get(detail)!;
      const card = cards.current.get(detail);
      const others = [...markers.current.entries()].filter(([k]) => k !== detail).map(([, o]) => o.inner);
      const draw = ensureRoute(p);
      panelTitle.current?.focus({ preventScroll: true });
      gsap.set(panel.current, { y: geo.peekY });
      if (rm || !card) {
        gsap.set(others, { opacity: 0 });
        gsap.set(stripWrap.current, { autoAlpha: 0 });
        draw(1);
        openTl.current = gsap.timeline().fromTo(panel.current, { opacity: 0 }, { opacity: 1, duration: 0.12, ease: "none" });
        return;
      }
      const C = card.getBoundingClientRect();
      const P = panel.current.getBoundingClientRect();
      const r = { t: 0 };
      // Built paused (from-states render now, before paint) and started on GSAP's next tick, which is
      // the same frame Leaflet starts its zoom in: the first frame after mounting the sheet can be long,
      // and starting earlier would skip the first fifth of the expansion.
      const tl = (openTl.current = gsap
        .timeline({ paused: true, defaults: { ease: "F1b-expand" } })
        .fromTo(
          panel.current,
          { x: C.left - P.left, y: geo.peekY + C.top - P.top, clipPath: `inset(0px ${P.width - C.width}px ${P.height - C.height}px 0px round 14px)` },
          { x: 0, y: geo.peekY, clipPath: "inset(0px 0px 0px 0px round 18px)", duration: T.expand },
          0,
        )
        .fromTo(".f1b-dphoto", { scale: C.width / P.width }, { scale: 1, duration: T.expand }, 0)
        .fromTo(".f1b-dbody", { opacity: 0 }, { opacity: 1, duration: 0.14, ease: "none" }, 0.1)
        .to(stripWrap.current, { autoAlpha: 0, y: 24, duration: T.expand }, 0)
        // Phone: the overlaid header steps out so the zoomed map gets the top third, like the reference.
        .to(phone ? headerEl.current : {}, { yPercent: -100, duration: T.expand }, 0)
        .to(others, { opacity: 0, duration: T.othersDur, ease: "none" }, T.othersAt)
        .fromTo(r, { t: 0 }, { t: 1, duration: T.routeDur, ease: "none", onUpdate: () => draw(r.t) }, T.routeAt));
      tl.progress(0);
      const go = () => {
        tl.play();
      };
      gsap.ticker.add(go, true);
      return () => gsap.ticker.remove(go);
    },
    { scope: stage, dependencies: [detail] },
  );

  const finishClose = () => {
    route.current?.remove();
    route.current = null;
    setDetail(null);
    setFull(false);
    const back = returnFocus.current;
    returnFocus.current = null;
    requestAnimationFrame(() => back?.isConnected && back.focus({ preventScroll: true }));
  };

  const closeDetail = contextSafe((instant = false) => {
    if (!detail || closing.current) return;
    closing.current = true;
    const m = map.current;
    if (m && prevView.current) m.setView(prevView.current.c, prevView.current.z, { animate: !rm && !instant });
    const tl = openTl.current;
    const others = [...markers.current.values()].map((o) => o.inner);
    if (!tl || instant || rm) {
      tl?.kill();
      gsap.set(others, { opacity: 1 });
      gsap.set(stripWrap.current, { autoAlpha: 1, y: 0 });
      finishClose();
      return;
    }
    const reverse = () => {
      tl.eventCallback("onReverseComplete", finishClose);
      tl.timeScale(T.expand / T.collapse).reverse();
    };
    if (full) gsap.to(panel.current, { y: geo.peekY, duration: T.expand, ease: "F1b-expand", onComplete: reverse });
    else reverse();
  });

  const setExpanded = contextSafe((next: boolean) => {
    if (next) setFull(true);
    gsap.to(panel.current, { y: next ? 0 : geo.peekY, duration: rm ? 0 : T.expand, ease: "F1b-expand", onComplete: () => !next && setFull(false) });
  });

  cb.current = { open: openDetail, setHot, focusCard: (id) => scrollToCard(id, true) };

  // Escape closes the sheet wherever focus is.
  useEffect(() => {
    if (!detail) return;
    const on = (e: globalThis.KeyboardEvent) => e.key === "Escape" && closeDetail();
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [detail, closeDetail]);

  const onPanelKey = (e: RKeyboardEvent) => {
    if (!phone || e.key !== "Tab" || !panel.current) return;
    const f = [...panel.current.querySelectorAll<HTMLElement>("button, [href]")];
    const first = f[0], last = f[f.length - 1];
    if (!first || !last) return;
    if (e.shiftKey && (document.activeElement === first || document.activeElement === panelTitle.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const onStripKey = (e: RKeyboardEvent) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const ids = places.map((p) => p.id);
    const i = ids.findIndex((id) => cards.current.get(id) === document.activeElement);
    if (i < 0) return;
    e.preventDefault();
    const next = ids[Math.max(0, Math.min(ids.length - 1, i + (e.key === "ArrowRight" ? 1 : -1)))]!;
    cards.current.get(next)?.focus({ preventScroll: true });
    scrollToCard(next, true);
  };

  const step = (dir: 1 | -1) => {
    const s = strip.current;
    const w = (s?.firstElementChild as HTMLElement | null)?.offsetWidth ?? 240;
    s?.scrollBy({ left: dir * (w + 12), behavior: rm ? "auto" : "smooth" });
  };

  const cardW = phone ? "w-[10.5rem]" : "w-[15.5rem]";
  const modal = phone && !!detail;

  return (
    <div ref={stage} className={`relative flex h-[calc(100svh-var(--sp-sticky-top))] min-h-[600px] flex-col overflow-hidden bg-bg ${rm ? "f1b-rm" : ""}`}>
      <style>{CSS}</style>
      {/* Header: the page h1, location, view switch, data credit. */}
      <header
        ref={headerEl}
        inert={modal}
        className={`${phone ? "absolute inset-x-0 top-0 z-[1200] bg-bg" : "relative z-20"} flex flex-wrap items-end justify-between gap-x-8 gap-y-3 border-b border-line px-5 pb-4 pt-5 md:px-12 md:pb-5 md:pt-8`}
      >
        <div className="min-w-0">
          <p className={label}>
            01 / Nearby · {places.length} places within {far ? fmt.dist(far) : "1 mi"}
          </p>
          <H className="fx-display mt-2 text-[clamp(1.9rem,4.2vw,4rem)]">{HEADLINES.nearby}</H>
        </div>
        <div className="flex flex-col items-start gap-2 md:items-end">
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={locate} className="inline-flex h-11 items-center gap-2 rounded-full border border-line-strong px-3.5 text-sm font-semibold text-ink md:px-4">
              <LocateFixed aria-hidden="true" size={16} /> {CTA.locate}
            </button>
            <div role="group" aria-label="View" className="inline-flex rounded-full border border-line-strong p-0.5">
              {(["map", "list"] as const).map((v) => (
                <button key={v} type="button" aria-pressed={view === v} onClick={() => switchView(v)} className="relative h-11 min-w-11 rounded-full px-3 text-sm font-semibold md:px-4">
                  {view === v && <motion.span layoutId="f1b-seg" className="absolute inset-0 rounded-full bg-ink" transition={{ duration: 0.24, ease: [0.3, 0.8, 0.61, 1] }} />}
                  <span className={`relative inline-flex items-center gap-1.5 ${view === v ? "text-bg" : "text-ink"}`}>
                    {v === "map" ? <MapIcon aria-hidden="true" size={15} /> : <List aria-hidden="true" size={15} />}
                    {v === "map" ? "Map" : "List"}
                  </span>
                </button>
              ))}
            </div>
          </div>
          <p className="text-xs text-muted md:text-sm">
            Near {where} · <span className="font-mono text-xs">{CREDIT}</span>
          </p>
          <p role="status" className="text-sm text-muted empty:hidden">
            {status}
          </p>
        </div>
      </header>

      <div ref={areaEl} className={phone ? "absolute inset-0" : "relative min-h-0 flex-1"} style={{ ["--f1b-hh" as string]: `${phone ? headerH : 0}px` }}>
        {/* List view: the same places as rows (the page the map pushes out). */}
        <div ref={listLayer} inert={view !== "list"} className="absolute inset-0 overflow-y-auto bg-bg" style={{ paddingTop: phone ? headerH : 0 }} data-lenis-prevent>
          <H2 className="sr-only">Places as a list</H2>
          <ol className="mx-auto max-w-[1600px] divide-y divide-line px-5 md:px-12">
            {places.map((p, i) => (
              <li key={p.id}>
                <button type="button" onClick={() => openDetail(p.id)} className="grid w-full grid-cols-[1.75rem_4.5rem_minmax(0,1fr)] items-center gap-x-4 gap-y-2 py-4 text-left md:grid-cols-[2rem_6rem_minmax(0,1fr)_auto_8rem]">
                  <span className="font-mono text-sm text-muted">{String(i + 1).padStart(2, "0")}</span>
                  <Photo id={p.photo} decorative sizes="96px" className="block overflow-hidden rounded-[10px]" imgClassName="aspect-[16/10] h-auto w-full object-cover" />
                  <span className="min-w-0">
                    <span className="block font-semibold text-ink">{p.name}</span>
                    <span className="mt-0.5 block font-mono text-xs text-muted">
                      {p.area} · {fmt.dist(p)} · Risk {p.risk}
                    </span>
                  </span>
                  <span className="col-start-3 flex flex-wrap items-center gap-2 md:col-start-auto">
                    <StatusBadge category={p.result} variant="plain" />
                    <span className="font-mono text-xs text-ink">{fmt.date(p)}</span>
                  </span>
                  <span className="hidden text-right text-sm font-semibold text-accent-text md:block">Show on map</span>
                </button>
              </li>
            ))}
          </ol>
          <p className="mx-auto max-w-[1600px] px-5 py-8 text-sm text-muted md:px-12">{DATA_CREDIT}</p>
        </div>

        {/* Map view: map + card strip + detail sheet. */}
        <div ref={mapLayer} inert={view !== "map"} className="f1b-map absolute inset-0 isolate overflow-hidden bg-surface-2" data-theme={settings.theme}>
          <div ref={mapEl} inert={modal} className="absolute inset-0" data-lenis-prevent />

          <div ref={stripWrap} inert={!!detail} className="absolute inset-x-0 bottom-[26px] z-[1050]">
            <H2 className="sr-only">Places on the map, nearest first</H2>
            <div className="pointer-events-none mb-1 flex justify-end gap-2 px-5 md:px-12">
              <button type="button" onClick={() => step(-1)} aria-label="Previous places" className="pointer-events-auto grid h-11 w-11 place-items-center rounded-full border border-line-strong bg-bg text-ink">
                <ChevronLeft aria-hidden="true" size={18} />
              </button>
              <button type="button" onClick={() => step(1)} aria-label="Next places" className="pointer-events-auto grid h-11 w-11 place-items-center rounded-full border border-line-strong bg-bg text-ink">
                <ChevronRight aria-hidden="true" size={18} />
              </button>
            </div>
            <ul ref={strip} onKeyDown={onStripKey} className="f1b-strip flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-5 px-5 pb-2 pt-3 md:scroll-px-12 md:px-12" data-lenis-prevent>
              {places.map((p, i) => (
                <li key={p.id} data-id={p.id} className={`relative shrink-0 snap-start pt-3 ${cardW}`}>
                  <span aria-hidden="true" className="absolute left-1/2 top-0 z-10 grid h-6 min-w-6 -translate-x-1/2 place-items-center rounded-full bg-ink px-1.5 font-mono text-xs font-bold text-bg">
                    {i + 1}
                  </span>
                  <button
                    ref={(el) => {
                      if (el) cards.current.set(p.id, el);
                      else cards.current.delete(p.id);
                    }}
                    type="button"
                    data-hot={hot === p.id}
                    onClick={() => openDetail(p.id)}
                    onMouseEnter={() => {
                      setHot(p.id);
                      pulse(p.id);
                    }}
                    onMouseLeave={() => setHot(null)}
                    onFocus={() => {
                      setHot(p.id);
                      pulse(p.id);
                    }}
                    onBlur={() => setHot(null)}
                    className="f1b-card block w-full overflow-hidden rounded-[14px] border border-line bg-surface text-left"
                  >
                    <span className="block aspect-[16/10] overflow-hidden bg-surface-2">
                      <Photo id={p.photo} decorative sizes={phone ? "168px" : "248px"} className="block h-full w-full" imgClassName="h-full w-full object-cover" />
                    </span>
                    <span className="block px-3 pb-3 pt-2.5">
                      <span className="line-clamp-2 block min-h-[2.5em] font-semibold leading-tight text-ink">{p.name}</span>
                      <span className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                        <StatusBadge category={p.result} variant="plain" />
                        <span className="font-mono text-xs text-ink">{fmt.date(p)}</span>
                      </span>
                      <span className="mt-1.5 block font-mono text-xs text-muted">
                        {fmt.dist(p)} · Risk {p.risk}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {dPlace && (
            <div
              ref={panel}
              role="dialog"
              aria-modal={phone || undefined}
              aria-labelledby="f1b-detail-title"
              onKeyDown={onPanelKey}
              className="absolute z-[1100] flex flex-col overflow-hidden rounded-[18px] border border-line-strong bg-surface"
              style={{ left: geo.left, top: geo.top, width: geo.width, height: geo.height }}
            >
              <div className="f1b-dphoto relative shrink-0 origin-top-left overflow-hidden bg-surface-2" style={{ height: photoH }}>
                <Photo id={dPlace.photo} decorative sizes={phone ? "100vw" : "440px"} className="block h-full w-full" imgClassName="h-full w-full object-cover" />
                <span aria-hidden="true" className="absolute left-3 top-3 grid h-7 min-w-7 place-items-center rounded-full bg-ink px-2 font-mono text-sm font-bold text-bg">
                  {rank.get(dPlace.id)}
                </span>
                <div className="absolute right-3 top-3 flex gap-2">
                  {phone && (
                    <button type="button" aria-expanded={full} onClick={() => setExpanded(!full)} className="inline-flex h-11 items-center gap-1.5 rounded-full bg-bg px-4 text-sm font-semibold text-ink">
                      {full ? <ChevronDown aria-hidden="true" size={16} /> : <ChevronUp aria-hidden="true" size={16} />}
                      {full ? "Collapse" : "Expand"}
                    </button>
                  )}
                  <button type="button" onClick={() => closeDetail()} aria-label={`Close ${dPlace.name}`} className="grid h-11 w-11 place-items-center rounded-full bg-bg text-ink">
                    <X aria-hidden="true" size={18} strokeWidth={2.5} />
                  </button>
                </div>
              </div>
              <div className="f1b-dbody min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-6 pt-4 md:px-6" data-lenis-prevent style={phone ? { maxHeight: (full ? geo.height : geo.height - geo.peekY) - photoH } : undefined}>
                <p className={label}>
                  {dPlace.area} · {fmt.dist(dPlace)}
                </p>
                <H2 ref={panelTitle} id="f1b-detail-title" tabIndex={-1} className="fx-display mt-1 text-[clamp(1.9rem,2.8vw,2.75rem)] outline-none focus-visible:outline-3 focus-visible:outline-focus">
                  {dPlace.name}
                </H2>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <StatusBadge category={dPlace.result} />
                  <span className="font-mono text-sm text-ink">Inspected {fmt.date(dPlace)}</span>
                </div>
                <dl className="mt-5 grid grid-cols-3 gap-4 border-y border-line py-4">
                  <div>
                    <dt className={label}>Risk</dt>
                    <dd className="mt-1 font-semibold">{fmt.risk(dPlace)}</dd>
                  </div>
                  <div>
                    <dt className={label}>Last visit</dt>
                    <dd className="mt-1 text-sm">{fmt.violations(dPlace)}</dd>
                  </div>
                  <div>
                    <dt className={label}>Walk</dt>
                    <dd className="mt-1 inline-flex items-center gap-1.5">
                      <Footprints aria-hidden="true" size={15} /> ~{walkMin(dPlace)} min
                    </dd>
                  </div>
                </dl>
                <button type="button" onClick={() => go("F3", { detail: dPlace.id })} className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-[12px] bg-accent font-semibold text-on-accent">
                  Open full record <ArrowUpRight aria-hidden="true" size={18} />
                </button>
                <p className="mt-4 text-sm text-muted">
                  The dotted line is a straight-line guide from {origin.demo ? origin.label : "you"}, not a walking route. License <span className="font-mono">{dPlace.id}</span>.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
