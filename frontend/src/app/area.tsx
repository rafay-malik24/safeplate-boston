/**
 * The "Showing places near …" choice behind the location chip (kit.js K.location). The demo "you are here" is
 * Fenway, near Northeastern (src/data DEMO_POINT). "Current location" asks the device once through the data
 * layer's useGeolocation (per request only: never stored or logged, CLAUDE.md); a neighborhood choice lives in
 * memory for this visit. Screens read it with useArea(): `origin` is the point to measure distance from.
 */
import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { DEMO_ORIGIN, useGeolocation, type Geolocation, type Origin } from "../data";

export interface AreaChoice { id: string; label: string; sub: string; kind: "here" | "neighborhood" }

/** the demo location (design-lab/ui/kit.js HERE = src/data DEMO_POINT) */
export const HERE = { lat: DEMO_ORIGIN.lat, lng: DEMO_ORIGIN.lng, area: "Fenway", near: "near Northeastern" } as const;

/** nearest neighborhoods to the demo location first (the lab's roster centers) */
export const AREA_CHOICES: AreaChoice[] = [
  { id: "here", label: "Current location", sub: "Used for this search only, never stored", kind: "here" },
  { id: "Fenway", label: "Fenway", sub: HERE.near, kind: "neighborhood" },
  { id: "Mission Hill", label: "Mission Hill", sub: "Neighborhood", kind: "neighborhood" },
  { id: "Back Bay", label: "Back Bay", sub: "Neighborhood", kind: "neighborhood" },
  { id: "South End", label: "South End", sub: "Neighborhood", kind: "neighborhood" },
  { id: "Roxbury", label: "Roxbury", sub: "Neighborhood", kind: "neighborhood" },
];

interface AreaState {
  /** the chosen choice id ("here" or a neighborhood name) */
  value: string;
  /** the neighborhood name to query, or null for "Current location" (query by distance from `origin`) */
  neighborhood: string | null;
  /** chip text: "Fenway" + "near Northeastern" */
  label: string;
  sub: string;
  /** the point distances and walk times are measured from (device point after "Current location", else the demo point) */
  origin: Origin;
  /** the device request's status + calm fallback message (null unless something went wrong) */
  geo: Pick<Geolocation, "status" | "message">;
  setArea: (id: string) => void;
}

const Ctx = createContext<AreaState>({
  value: "Fenway", neighborhood: "Fenway", label: HERE.area, sub: HERE.near, origin: DEMO_ORIGIN,
  geo: { status: "idle", message: null }, setArea: () => {},
});
export const useArea = () => useContext(Ctx);

export function AreaProvider({ children }: { children: ReactNode }) {
  const [value, setValue] = useState("Fenway");
  const geo = useGeolocation();
  const { locate, useDemo, origin, status, message } = geo;
  const state = useMemo<AreaState>(() => {
    const setArea = (id: string) => {
      setValue(id);
      if (id === "here") locate();
      else useDemo();
    };
    const g = { status, message };
    if (value === "here") {
      const located = status === "located";
      return { value, neighborhood: located ? null : HERE.area, label: located ? "Current location" : HERE.area,
        sub: status === "locating" ? "finding you…" : located ? "used for this search only" : HERE.near, origin, geo: g, setArea };
    }
    return { value, neighborhood: value, label: value, sub: value === HERE.area ? HERE.near : "neighborhood", origin, geo: g, setArea };
  }, [value, origin, status, message, locate, useDemo]);
  return <Ctx.Provider value={state}>{children}</Ctx.Provider>;
}
