import { useEffect } from "react";
import type { FxSettings } from "../fx/lab/settings";
import { paletteById } from "./palettes";
import { typeById } from "./typePairings";

/** Event fired on <html> after tokens change, so canvas/WebGL code can re-read colors. */
export const TOKENS_EVENT = "sp:tokens";

/**
 * Writes the palette, type pairing, theme, and reduced-motion override as --sp-* variables and
 * data attributes on <html>. Loads the pairing's fonts on demand.
 */
export function applyTokens({ palette, type, theme, rm }: FxSettings, root: HTMLElement = document.documentElement) {
  const p = paletteById(palette);
  for (const [k, v] of Object.entries(p[theme])) root.style.setProperty(`--sp-${k}`, v);
  const t = typeById(type);
  root.style.setProperty("--sp-font-display", t.display.stack);
  root.style.setProperty("--sp-font-body", t.body.stack);
  root.style.setProperty("--sp-font-mono", t.mono.stack);
  root.style.setProperty("--sp-display-weight", String(t.display.weight));
  root.style.setProperty("--sp-body-weight", String(t.body.weight));
  root.style.setProperty("--sp-display-tracking", t.display.tracking);
  root.style.setProperty("--sp-display-leading", String(t.display.leading));
  root.style.setProperty("--sp-display-case", t.display.uppercase ? "uppercase" : "none");
  root.style.setProperty("--sp-display-style", t.display.italic ? "italic" : "normal");
  root.style.setProperty("--sp-display-stretch", t.display.stretch ?? "normal");
  root.style.setProperty("--sp-display-variation", t.display.variation ?? "normal");
  root.dataset.theme = theme;
  root.dataset.palette = palette;
  root.dataset.paletteKind = p.kind;
  root.dataset.type = String(type);
  root.dataset.rm = rm ? "1" : "0";
  root.style.colorScheme = theme;
  void t.load().then(() => root.dispatchEvent(new CustomEvent(TOKENS_EVENT)));
  root.dispatchEvent(new CustomEvent(TOKENS_EVENT));
}

export function useApplyTokens(settings: FxSettings) {
  useEffect(() => applyTokens(settings), [settings]);
}
