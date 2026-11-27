/**
 * Leaflet map with OpenStreetMap tiles, via a thin React wrapper over Leaflet (BSD-2-Clause).
 * react-leaflet is not used: its Hippocratic-2.1 license is outside our approved list (4.10).
 * Lazy-loaded through LazyMap.
 * - Attribution "© OpenStreetMap contributors" always visible; tile URL from config.
 * - Markers: keyboard-focusable buttons named "<name>, <status>, <distance>", distinct shapes
 *   per status. No business data is written into HTML strings: icons are static SVG and names
 *   are set with setAttribute.
 * - The list next to the map is the full accessible equivalent (see ACCESSIBILITY.md).
 */
import L from "leaflet";
import { useEffect, useRef } from "react";
import type { NearbyEstablishment, ResultCategory } from "@safeplate/shared";
import { MAP_ATTRIBUTION, MAP_TILE_URL } from "../config";
import { formatDistance, STATUS_LABEL } from "../lib/format";

const SHAPE: Record<ResultCategory, string> = {
  pass: '<circle cx="16" cy="16" r="11" fill="var(--sp-pass)" stroke="#fff" stroke-width="3"/><path d="M11 16.5l3.4 3.4 6.6-7" fill="none" stroke="var(--sp-bg)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
  conditional: '<path d="M16 3.5L29 27H3z" fill="var(--sp-cond)" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><path d="M16 11.5v7" stroke="var(--sp-bg)" stroke-width="2.8" stroke-linecap="round"/><circle cx="16" cy="22.6" r="1.7" fill="var(--sp-bg)"/>',
  fail: '<path d="M11 3.5h10l7.5 7.5v10L21 28.5H11L3.5 21V11z" fill="var(--sp-fail)" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><path d="M12 12l8 8M20 12l-8 8" stroke="var(--sp-bg)" stroke-width="2.8" stroke-linecap="round"/>',
  closed: '<rect x="5" y="5" width="22" height="22" rx="5" fill="var(--sp-muted)" stroke="#fff" stroke-width="3"/>',
  other: '<rect x="5" y="5" width="22" height="22" rx="5" fill="var(--sp-muted)" stroke="#fff" stroke-width="3"/>',
};

const iconCache = new Map<string, L.DivIcon>();
function statusIcon(cat: ResultCategory, active: boolean) {
  const key = cat + active;
  if (!iconCache.has(key)) {
    const size = active ? 46 : 36;
    iconCache.set(
      key,
      L.divIcon({
        className: "sp-marker",
        html: `<svg viewBox="0 0 32 32" width="${size}" height="${size}" aria-hidden="true" focusable="false" style="filter:drop-shadow(0 2px 3px rgb(0 0 0 / .35))">${SHAPE[cat]}</svg>`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
      }),
    );
  }
  return iconCache.get(key)!;
}

const YOU_ICON = L.divIcon({
  className: "sp-marker",
  html: '<svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true" focusable="false"><circle cx="16" cy="16" r="13" fill="var(--sp-focus)" opacity=".2"/><circle cx="16" cy="16" r="7" fill="var(--sp-focus)" stroke="#fff" stroke-width="3"/></svg>',
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

export interface MapViewProps {
  items: NearbyEstablishment[];
  center: { lat: number; lng: number };
  selected?: string | null;
  onSelect?: (licenseNo: string) => void;
  label?: string;
  className?: string;
  zoom?: number;
}

const prefersReduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function MapView({ items, center, selected = null, onSelect, label = "Map of nearby restaurants", className = "", zoom = 13 }: MapViewProps) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  // Create the map once; tear it down on unmount.
  useEffect(() => {
    const m = L.map(el.current!, { center: [center.lat, center.lng], zoom, scrollWheelZoom: false });
    L.tileLayer(MAP_TILE_URL, { attribution: MAP_ATTRIBUTION, maxZoom: 19 }).addTo(m);
    L.marker([center.lat, center.lng], { icon: YOU_ICON, keyboard: false, interactive: false }).addTo(m);
    layer.current = L.layerGroup().addTo(m);
    map.current = m;
    const container = m.getContainer();
    container.setAttribute("role", "region");
    container.setAttribute("aria-label", label);
    const ro = new ResizeObserver(() => m.invalidateSize());
    ro.observe(container);
    return () => {
      ro.disconnect();
      m.remove();
      map.current = null;
      layer.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync markers with items + selection.
  useEffect(() => {
    const g = layer.current;
    if (!g) return;
    g.clearLayers();
    for (const e of items) {
      if (e.latitude == null || e.longitude == null || !e.latestResult) continue;
      const active = e.licenseNo === selected;
      const name = e.dbaName ?? e.businessName;
      const mk = L.marker([e.latitude, e.longitude], { icon: statusIcon(e.latestResult.category, active), keyboard: true, zIndexOffset: active ? 1000 : 0 });
      mk.on("click", () => onSelectRef.current?.(e.licenseNo)); // Leaflet also fires click on Enter
      mk.addTo(g);
      const node = mk.getElement();
      if (node) {
        node.setAttribute("role", "button");
        node.setAttribute("aria-label", `${name}, ${STATUS_LABEL[e.latestResult.category]}, ${formatDistance(e.distanceM)}`);
        node.setAttribute("aria-pressed", String(active));
        node.addEventListener("keydown", (ev) => {
          if (ev.key === " ") {
            ev.preventDefault();
            onSelectRef.current?.(e.licenseNo);
          }
        });
      }
    }
  }, [items, selected]);

  // Bring the selected restaurant into view.
  useEffect(() => {
    const m = map.current;
    const sel = items.find((i) => i.licenseNo === selected);
    if (!m || sel?.latitude == null || sel.longitude == null) return;
    const target: L.LatLngExpression = [sel.latitude, sel.longitude];
    if (prefersReduced()) m.setView(target, Math.max(m.getZoom(), 14), { animate: false });
    else m.flyTo(target, Math.max(m.getZoom(), 14), { duration: 0.8 });
  }, [selected, items]);

  return (
    <div className={`isolate ${className}`} data-lenis-prevent>
      <div ref={el} className="h-full w-full" />
    </div>
  );
}
