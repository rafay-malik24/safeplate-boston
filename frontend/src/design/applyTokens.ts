import { useEffect } from "react";
import type { LabSettings } from "../lib/labSettings";
import { paletteById } from "./palettes";
import { typeById } from "./typePairings";

/** Writes the palette, type pairing, and theme as --sp-* variables on <html>. */
export function applyTokens({ palette, type, theme }: LabSettings, root: HTMLElement = document.documentElement) {
  const tokens = paletteById(palette)[theme];
  for (const [k, v] of Object.entries(tokens)) root.style.setProperty(`--sp-${k}`, v);
  const t = typeById(type);
  root.style.setProperty("--sp-font-display", t.display.stack);
  root.style.setProperty("--sp-font-body", t.body.stack);
  root.style.setProperty("--sp-display-weight", String(t.display.weight));
  root.style.setProperty("--sp-display-tracking", t.display.tracking);
  root.dataset.theme = theme;
  root.dataset.type = type;
  root.style.colorScheme = theme;
}

export function useApplyTokens(settings: LabSettings) {
  useEffect(() => applyTokens(settings), [settings]);
}
