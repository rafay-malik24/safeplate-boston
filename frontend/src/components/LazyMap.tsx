import { lazy, Suspense } from "react";
import type { MapViewProps } from "./MapView";

const MapView = lazy(() => import("./MapView"));

/** Map is code-split; a skeleton holds its space while Leaflet loads. */
export function LazyMap(props: MapViewProps) {
  return (
    <Suspense
      fallback={
        <div className={`grid place-items-center bg-surface-2 text-muted ${props.className ?? ""}`} role="status">
          Loading map…
        </div>
      }
    >
      <MapView {...props} />
    </Suspense>
  );
}
