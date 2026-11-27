/**
 * F1a pin map: Leaflet + OSM (attribution always visible; no tile prefetch or caching), our own
 * teardrop pins with the status shape + glyph inside (never color alone). Pins are pointer shortcuts
 * (aria-hidden; the card list is the keyboard/screen-reader path). Hover/focus on a pin or its list card lifts the pin with the same
 * 1000 ms circ-out curve Grab&Go authored for its card hover; selecting recentres the map on the
 * same curve (0.6 s) and pins an info card above the pin (rendered by the parent as children).
 */
import L from "leaflet";
import { useEffect, useRef, type ReactNode } from "react";
import { MAP_ATTRIBUTION, MAP_TILE_URL } from "../../../config";
import { gsap } from "../../kit/gsap";
import { type Origin, type Place } from "./data";
import "./ease";

/** Status shapes in a 24-unit box: circle + check, triangle + !, octagon + x. Static markup only. */
const GLYPH: Record<Place["result"], string> = {
  pass: '<circle cx="12" cy="12" r="10" fill="var(--sp-pass)"/><path d="M7.4 12.4l3.1 3.1 6.1-6.5" fill="none" stroke="var(--sp-passBg)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
  conditional: '<path d="M12 2.2L22.4 20.6H1.6z" fill="var(--sp-cond)" stroke="var(--sp-cond)" stroke-width="1.5" stroke-linejoin="round"/><path d="M12 8.8v5.6" stroke="var(--sp-condBg)" stroke-width="2.6" stroke-linecap="round"/><circle cx="12" cy="17.5" r="1.5" fill="var(--sp-condBg)"/>',
  fail: '<path d="M8 1.6h8l6.4 6.4v8L16 22.4H8L1.6 16V8z" fill="var(--sp-fail)"/><path d="M8.4 8.4l7.2 7.2M15.6 8.4l-7.2 7.2" stroke="var(--sp-failBg)" stroke-width="2.6" stroke-linecap="round"/>',
};

const pinSvg = (cat: Place["result"]) =>
  `<svg viewBox="0 0 36 48" width="36" height="48" aria-hidden="true" focusable="false">` +
  `<path class="f1a-pin-body" d="M18 46.5C14.6 39.6 2 30.4 2 18a16 16 0 0 1 32 0c0 12.4-12.6 21.6-16 28.5z" stroke="var(--sp-bg)" stroke-width="2"/>` +
  `<circle cx="18" cy="18" r="12.5" fill="var(--sp-bg)"/>` +
  `<g transform="translate(6 6)">${GLYPH[cat]}</g></svg>`;

const YOU_ICON = () =>
  L.divIcon({
    className: "sp-marker",
    html: '<svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true" focusable="false"><circle cx="16" cy="16" r="14" fill="var(--sp-focus)" opacity=".18"/><circle cx="16" cy="16" r="7" fill="var(--sp-focus)" stroke="var(--sp-bg)" stroke-width="3"/></svg>',
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });

/** Scoped CSS for Leaflet internals (classes we own) + the palette-tinted tiles. */
export const PIN_CSS = `
.f1a-map .leaflet-container{background:var(--sp-surface2)}
.f1a-map .leaflet-tile-pane{filter:grayscale(1) contrast(1.08);opacity:.62}
.f1a-map[data-theme="dark"] .leaflet-tile-pane{filter:grayscale(1) invert(1) contrast(.92);opacity:.5}
.f1a-marker{background:transparent;border:0;border-radius:50% 50% 50% 50%/40% 40% 60% 60%}
.f1a-pin{width:36px;height:48px;transform-origin:50% 97%;transition:transform 1000ms cubic-bezier(0.075,0.82,0.165,1)}
.f1a-pin-body{fill:var(--sp-text)}
.f1a-marker.is-hot .f1a-pin{transform:scale(1.18)}
.f1a-marker.is-sel .f1a-pin{transform:scale(1.34)}
.f1a-marker.is-sel .f1a-pin-body{fill:var(--sp-accent)}
.f1a-rm .f1a-pin{transition:none}
.f1a-rm .f1a-marker.is-hot .f1a-pin{transform:none}
`;

export interface PinMapProps {
  places: Place[];
  origin: Origin;
  selected: string | null;
  hot: string | null;
  onPick: (id: string) => void;
  onHot: (id: string | null) => void;
  reducedMotion: boolean;
  theme: "light" | "dark";
  label: string;
  /** Where the selected pin should land, as a fraction of the map height (info card or sheet above/below). */
  anchorY: number;
  className?: string;
  /** Overlay pinned to the selected pin (info card). */
  children?: ReactNode;
}

export function PinMap({ places, origin, selected, hot, onPick, onHot, reducedMotion, theme, label, anchorY, className = "", children }: PinMapProps) {
  const el = useRef<HTMLDivElement>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const markers = useRef(new Map<string, L.Marker>());
  const cb = useRef({ onPick, onHot });
  cb.current = { onPick, onHot };
  const selRef = useRef(selected);
  selRef.current = selected;

  // Create the map once.
  useEffect(() => {
    const m = L.map(el.current!, { zoomControl: false, scrollWheelZoom: false, zoomSnap: 0.5 });
    L.control.zoom({ position: "bottomright" }).addTo(m);
    L.tileLayer(MAP_TILE_URL, { attribution: MAP_ATTRIBUTION, maxZoom: 19 }).addTo(m);
    const c = m.getContainer();
    c.setAttribute("role", "region");
    map.current = m;
    const ro = new ResizeObserver(() => m.invalidateSize());
    ro.observe(c);
    // Keep the info card on its pin while the map moves (transform only, no React render).
    const place = () => {
      const id = selRef.current;
      const mk = id ? markers.current.get(id) : null;
      if (!mk || !overlay.current) return;
      const pt = m.latLngToContainerPoint(mk.getLatLng());
      overlay.current.style.transform = `translate(${pt.x}px, ${pt.y}px)`;
    };
    m.on("move zoom viewreset resize", place);
    return () => {
      ro.disconnect();
      m.off();
      m.remove();
      map.current = null;
      markers.current.clear();
    };
  }, []);

  useEffect(() => {
    map.current?.getContainer().setAttribute("aria-label", label);
  }, [label]);

  // Markers (rebuilt when the place set changes) + initial view.
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    const group = L.layerGroup().addTo(m);
    L.marker([origin.lat, origin.lng], { icon: YOU_ICON(), keyboard: false, interactive: false }).addTo(group);
    markers.current.clear();
    for (const p of places) {
      const pin = document.createElement("div");
      pin.className = "f1a-pin";
      pin.innerHTML = pinSvg(p.result); // static SVG; no business data in markup
      const mk = L.marker([p.lat, p.lng], {
        icon: L.divIcon({ className: "sp-marker f1a-marker", html: pin, iconSize: [36, 48], iconAnchor: [18, 46] }),
        // Pointer shortcut only: close pins overlap (WCAG 2.5.8), so keyboard and screen-reader
        // users pick from the card list, the map's list equivalent (same onPick).
        keyboard: false,
        riseOnHover: true,
      });
      mk.on("click", () => cb.current.onPick(p.id));
      mk.on("mouseover", () => cb.current.onHot(p.id));
      mk.on("mouseout", () => cb.current.onHot(null));
      // Leaflet defers onAdd until the map has a view (fitBounds below), so the icon element
      // may not exist yet: wire it on "add" (and now, if it already exists).
      const wire = () => {
        const node = mk.getElement();
        if (!node || node.dataset.wired) return;
        node.dataset.wired = "1";
        node.setAttribute("aria-hidden", "true");
      };
      mk.on("add", wire);
      mk.addTo(group);
      wire();
      markers.current.set(p.id, mk);
    }
    const bounds = L.latLngBounds([[origin.lat, origin.lng], ...places.map((p) => [p.lat, p.lng] as [number, number])]);
    m.fitBounds(bounds, { padding: [56, 56], animate: false });
    return () => {
      group.remove();
    };
  }, [places, origin]);

  // Hover / selection classes (pins and list stay in sync through the parent's state).
  useEffect(() => {
    for (const [id, mk] of markers.current) {
      const node = mk.getElement();
      if (!node) continue;
      node.classList.toggle("is-hot", id === hot && id !== selected);
      node.classList.toggle("is-sel", id === selected);
      mk.setZIndexOffset(id === selected ? 1000 : id === hot ? 500 : 0);
    }
  }, [hot, selected, places]);

  // Recentre on the selected pin: 0.6 s on the reference's circ-out curve (instant when reduced).
  useEffect(() => {
    const m = map.current;
    const mk = selected ? markers.current.get(selected) : null;
    if (!m || !mk) return;
    const z = Math.max(m.getZoom(), 15);
    const size = m.getSize();
    const pt = m.project(mk.getLatLng(), z);
    const target = m.unproject(L.point(pt.x, pt.y - size.y * (anchorY - 0.5)), z);
    const placeOverlay = () => m.fire("move");
    if (reducedMotion || z !== m.getZoom()) {
      m.setView(target, z, { animate: !reducedMotion });
      placeOverlay();
      return;
    }
    const from = m.getCenter();
    const p = { t: 0 };
    const tw = gsap.to(p, {
      t: 1,
      duration: 0.6,
      ease: "F1a-circ",
      onUpdate: () => m.setView([from.lat + (target.lat - from.lat) * p.t, from.lng + (target.lng - from.lng) * p.t], z, { animate: false }),
    });
    placeOverlay();
    return () => {
      tw.kill();
    };
  }, [selected, anchorY, reducedMotion]);

  return (
    <div className={`f1a-map relative isolate overflow-hidden ${reducedMotion ? "f1a-rm" : ""} ${className}`} data-theme={theme} data-lenis-prevent>
      <div ref={el} className="absolute inset-0" />
      <div ref={overlay} className="pointer-events-none absolute left-0 top-0 z-[650]">
        {children}
      </div>
    </div>
  );
}
