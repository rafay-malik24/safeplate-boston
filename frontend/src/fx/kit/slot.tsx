/**
 * Slot context: tells a component which role it plays on the page, so headings stay correct
 * (one h1 per page). Heroes in the hero slot and feature pages render the h1; anything used as a
 * section renders h2.
 */
import { createContext, useContext, type ReactNode } from "react";

export type SlotRole = "hero" | "section" | "page" | "chrome";
const Ctx = createContext<{ role: SlotRole; index: number }>({ role: "section", index: 0 });

export function SlotProvider({ role, index = 0, children }: { role: SlotRole; index?: number; children: ReactNode }) {
  return <Ctx.Provider value={{ role, index }}>{children}</Ctx.Provider>;
}

export function useSlot() {
  const s = useContext(Ctx);
  /** Heading tag for the component's main heading. */
  const H = (s.role === "hero" || s.role === "page" ? "h1" : "h2") as "h1" | "h2";
  /** Tag for headings one level below the main heading. */
  const H2 = (H === "h1" ? "h2" : "h3") as "h2" | "h3";
  return { ...s, H, H2 };
}

/** Transition components receive the current page key and swap children when it changes. */
export interface TransitionProps {
  pageKey: string;
  children: ReactNode;
  /** Called after the new page is in place (focus management happens in the host). */
  onSwapped?: () => void;
}
