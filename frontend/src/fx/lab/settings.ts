/**
 * Lab settings shared by /fx, /fx/composer, and every preview iframe (same origin): palette, type
 * pairing, theme, and the reduced-motion override. Persisted in localStorage; live updates via
 * BroadcastChannel (storage event fallback). URL params (?palette=D1&type=3&theme=dark&rm=1) pin a
 * combination for tests and share links; pinned previews ignore live updates.
 */
import { useCallback, useEffect, useState } from "react";
import { PALETTE_IDS, type PaletteId } from "../../design/palettes";
import { TYPE_IDS, type TypeId } from "../../design/typePairings";

export type Theme = "light" | "dark";
export interface FxSettings {
  palette: PaletteId;
  type: TypeId;
  theme: Theme;
  /** Reduced-motion override (on top of the OS setting). */
  rm: boolean;
}

const KEY = "sp-fx-settings";
const CHANNEL = "sp-fx";
export const DEFAULT_SETTINGS: FxSettings = { palette: "D1", type: 1, theme: "dark", rm: false };

const isPalette = (v: unknown): v is PaletteId => PALETTE_IDS.includes(v as PaletteId);
const isType = (v: unknown): v is TypeId => TYPE_IDS.includes(Number(v) as TypeId);
const isTheme = (v: unknown): v is Theme => v === "light" || v === "dark";

function read(): Partial<FxSettings> | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Partial<FxSettings>) : null;
  } catch {
    return null;
  }
}
function write(v: FxSettings) {
  try {
    localStorage.setItem(KEY, JSON.stringify(v));
  } catch {
    /* storage unavailable; BroadcastChannel still syncs open frames */
  }
}

export function sanitize(raw: Partial<Record<keyof FxSettings, unknown>> | null): FxSettings {
  return {
    palette: isPalette(raw?.palette) ? raw.palette : DEFAULT_SETTINGS.palette,
    type: isType(raw?.type) ? (Number(raw.type) as TypeId) : DEFAULT_SETTINGS.type,
    theme: isTheme(raw?.theme) ? raw.theme : DEFAULT_SETTINGS.theme,
    rm: raw?.rm === true || raw?.rm === "1" || raw?.rm === 1,
  };
}

export function urlOverrides(search = window.location.search): Partial<FxSettings> {
  const p = new URLSearchParams(search);
  const out: Partial<FxSettings> = {};
  if (isPalette(p.get("palette"))) out.palette = p.get("palette") as PaletteId;
  if (isType(p.get("type"))) out.type = Number(p.get("type")) as TypeId;
  if (isTheme(p.get("theme"))) out.theme = p.get("theme") as Theme;
  if (p.has("rm")) out.rm = p.get("rm") === "1";
  return out;
}

let channel: BroadcastChannel | null = null;
const getChannel = () => {
  if (!channel && typeof BroadcastChannel !== "undefined") channel = new BroadcastChannel(CHANNEL);
  return channel;
};

/** Viewer pages read + write. Previews follow live updates unless the URL pins settings. */
export function useFxSettings(opts: { follow?: boolean } = {}) {
  const url = urlOverrides();
  // Palette/type/theme in the URL pin the preview; an rm param alone is a per-frame override that
  // still follows the lab's palette/type/theme.
  const pinned = url.palette !== undefined || url.type !== undefined || url.theme !== undefined;
  const rmOverride = url.rm !== undefined ? { rm: url.rm } : {};
  const [settings, setSettings] = useState<FxSettings>(() => ({ ...sanitize(read()), ...url }));
  const follow = opts.follow ?? !pinned;

  useEffect(() => {
    if (!follow) return;
    const ch = getChannel();
    const onMsg = (e: MessageEvent) => setSettings({ ...sanitize(e.data as Partial<FxSettings>), ...rmOverride });
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) setSettings({ ...sanitize(read()), ...rmOverride });
    };
    ch?.addEventListener("message", onMsg);
    window.addEventListener("storage", onStorage);
    return () => {
      ch?.removeEventListener("message", onMsg);
      window.removeEventListener("storage", onStorage);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [follow]);

  const update = useCallback((patch: Partial<FxSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      write(next);
      getChannel()?.postMessage(next);
      return next;
    });
  }, []);

  return [settings, update] as const;
}

export const settingsQuery = (s: FxSettings) => `palette=${s.palette}&type=${s.type}&theme=${s.theme}${s.rm ? "&rm=1" : ""}`;
