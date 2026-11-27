/**
 * Effects registry. Components self-register by folder: src/fx/<family>/<ID>/{meta.ts,index.tsx}.
 * Metas load eagerly (tiny); components load lazily so each preview pulls only its own code.
 */
import { lazy, type ComponentType, type LazyExoticComponent } from "react";
import type { FeatureId, FxFamily, FxMeta, FxSlot } from "./types";

const metas = import.meta.glob<{ meta: FxMeta }>("./{heroes,nav,effects,features}/*/meta.ts", { eager: true });
const loaders = import.meta.glob<{ default: ComponentType }>("./{heroes,nav,effects,features}/*/index.tsx");

export interface FxEntry extends FxMeta {
  load: () => Promise<{ default: ComponentType }>;
}

const ORDER: Record<FxFamily, number> = { hero: 0, nav: 1, effect: 2, feature: 3 };

export const FX: FxEntry[] = Object.entries(metas)
  .map(([path, mod]) => {
    const loader = loaders[path.replace(/meta\.ts$/, "index.tsx")];
    if (!loader) throw new Error(`fx: ${path} has no index.tsx`);
    return { ...mod.meta, load: loader };
  })
  .sort((a, b) => ORDER[a.family] - ORDER[b.family] || a.id.localeCompare(b.id, "en", { numeric: true }));

export const fxById = (id: string) => FX.find((f) => f.id === id);
export const fxByFamily = (family: FxFamily) => FX.filter((f) => f.family === family);
export const fxForSlot = (slot: FxSlot) => FX.filter((f) => f.slots.includes(slot));
export const featureVariant = (feature: FeatureId, variant: "a" | "b") => FX.find((f) => f.feature === feature && f.variant === variant);

/**
 * Lazy component per id, cached at module level. (Creating lazy() during a render that suspends
 * would make a new component on every retry and never resolve.)
 */
const lazyCache = new Map<string, LazyExoticComponent<ComponentType<any>>>();
export function lazyFx(id: string | null | undefined): LazyExoticComponent<ComponentType<any>> | null {
  if (!id) return null;
  const fx = fxById(id);
  if (!fx) return null;
  let c = lazyCache.get(id);
  if (!c) {
    c = lazy(fx.load);
    lazyCache.set(id, c);
  }
  return c;
}
