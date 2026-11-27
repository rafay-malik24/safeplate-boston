/**
 * Style Lab state shared between the viewer and every preview iframe (same origin).
 * Persisted in localStorage; live updates via BroadcastChannel (plus the `storage` event as a
 * fallback). URL params (?palette=2&type=B&theme=dark) override for Expand links and tests.
 */
import { useCallback, useEffect, useState } from "react";
import type { PaletteId } from "../design/palettes";
import type { TypeId } from "../design/typePairings";

export type Theme = "light" | "dark";
export interface LabSettings {
  palette: PaletteId;
  type: TypeId;
  theme: Theme;
}
export type SectionId = "nav" | "home" | "nearby" | "detail" | "alerts";
export type VariantId = "A" | "B" | "C";
export type Picks = Partial<Record<SectionId, VariantId>>;

const SETTINGS_KEY = "sp-lab-settings";
const PICKS_KEY = "sp-lab-picks";
const CHANNEL = "sp-lab";
export const DEFAULT_SETTINGS: LabSettings = { palette: 1, type: "A", theme: "light" };

const isPalette = (v: unknown): v is PaletteId => [1, 2, 3, 4, 5].includes(Number(v));
const isType = (v: unknown): v is TypeId => v === "A" || v === "B" || v === "C";
const isTheme = (v: unknown): v is Theme => v === "light" || v === "dark";
const isVariant = (v: unknown): v is VariantId => isType(v);

function readJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}
function writeJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable (private mode); live sync still works via BroadcastChannel */
  }
}

function sanitize(raw: Partial<Record<keyof LabSettings, unknown>> | null): LabSettings {
  return {
    palette: isPalette(raw?.palette) ? (Number(raw.palette) as PaletteId) : DEFAULT_SETTINGS.palette,
    type: isType(raw?.type) ? raw.type : DEFAULT_SETTINGS.type,
    theme: isTheme(raw?.theme) ? raw.theme : DEFAULT_SETTINGS.theme,
  };
}

function urlOverrides(): Partial<LabSettings> {
  const p = new URLSearchParams(window.location.search);
  const out: Partial<LabSettings> = {};
  if (isPalette(p.get("palette"))) out.palette = Number(p.get("palette")) as PaletteId;
  if (isType(p.get("type"))) out.type = p.get("type") as TypeId;
  if (isTheme(p.get("theme"))) out.theme = p.get("theme") as Theme;
  return out;
}

export function loadSettings(): LabSettings {
  return { ...sanitize(readJson(SETTINGS_KEY)), ...urlOverrides() };
}

let channel: BroadcastChannel | null = null;
const getChannel = () => {
  if (!channel && typeof BroadcastChannel !== "undefined") channel = new BroadcastChannel(CHANNEL);
  return channel;
};

/**
 * Viewer: read + write. Previews: read only, and URL overrides win (so tests and Expand links
 * render a fixed combination) unless `follow` is true.
 */
export function useLabSettings(opts: { follow?: boolean } = {}) {
  const [settings, setSettings] = useState<LabSettings>(loadSettings);
  const hasOverrides = Object.keys(urlOverrides()).length > 0;
  const follow = opts.follow ?? !hasOverrides;

  useEffect(() => {
    if (!follow) return;
    const ch = getChannel();
    const onMsg = (e: MessageEvent) => setSettings(sanitize(e.data as Partial<LabSettings>));
    const onStorage = (e: StorageEvent) => {
      if (e.key === SETTINGS_KEY) setSettings(sanitize(readJson(SETTINGS_KEY)));
    };
    ch?.addEventListener("message", onMsg);
    window.addEventListener("storage", onStorage);
    return () => {
      ch?.removeEventListener("message", onMsg);
      window.removeEventListener("storage", onStorage);
    };
  }, [follow]);

  const update = useCallback((patch: Partial<LabSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      writeJson(SETTINGS_KEY, next);
      getChannel()?.postMessage(next);
      return next;
    });
  }, []);

  return [settings, update] as const;
}

export function usePicks() {
  const [picks, setPicks] = useState<Picks>(() => {
    const raw = readJson<Record<string, unknown>>(PICKS_KEY) ?? {};
    const out: Picks = {};
    for (const s of ["nav", "home", "nearby", "detail", "alerts"] as SectionId[]) if (isVariant(raw[s])) out[s] = raw[s];
    return out;
  });
  const choose = useCallback((section: SectionId, variant: VariantId) => {
    setPicks((prev) => {
      const next = { ...prev, [section]: variant };
      writeJson(PICKS_KEY, next);
      return next;
    });
  }, []);
  const clear = useCallback(() => {
    setPicks({});
    writeJson(PICKS_KEY, {});
  }, []);
  return { picks, choose, clear };
}

export function picksLine(s: LabSettings, p: Picks): string {
  const v = (k: SectionId) => p[k] ?? "?";
  return `palette=${s.palette} type=${s.type} theme=${s.theme} nav=${v("nav")} home=${v("home")} nearby=${v("nearby")} detail=${v("detail")} alerts=${v("alerts")}`;
}
