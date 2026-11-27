/**
 * Runtime environment every fx component reads with useFx(): reduced motion (OS setting OR the lab
 * override), phone layout, current tokens, and navigation between pages of a composed build.
 */
import { MotionConfig } from "motion/react";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { paletteById, type Palette, type Tokens } from "../../design/palettes";
import { typeById, type TypePairing } from "../../design/typePairings";
import type { FxSettings } from "../lab/settings";
import type { FxPage } from "../types";

export interface FxEnv {
  /** True when the OS asks for reduced motion or the lab override is on. */
  reducedMotion: boolean;
  /** Phone layout (< 768 px or coarse pointer without hover). */
  isMobile: boolean;
  /** Fine pointer with hover (cursor/hover effects allowed). */
  canHover: boolean;
  settings: FxSettings;
  palette: Palette;
  tokens: Tokens;
  type: TypePairing;
  /** Where the component is rendered. */
  host: "lab" | "composer";
  /** Current page in a composed build ("home" in the lab). */
  page: FxPage;
  /** Optional page detail (e.g. a license number when opening a restaurant). */
  detail?: string;
  /** Navigate within a composed build (plays the build's transition). In the lab: a no-op notice. */
  go: (page: FxPage, opts?: { detail?: string }) => void;
}

const Ctx = createContext<FxEnv | null>(null);

function useMediaQuery(q: string) {
  const [m, setM] = useState(() => typeof window !== "undefined" && window.matchMedia(q).matches);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const on = () => setM(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [q]);
  return m;
}

export function FxEnvProvider({ settings, host, page = "home", detail, go, children }: { settings: FxSettings; host: FxEnv["host"]; page?: FxPage; detail?: string; go?: FxEnv["go"]; children: ReactNode }) {
  const osReduce = useMediaQuery("(prefers-reduced-motion: reduce)");
  const narrow = useMediaQuery("(max-width: 767px)");
  const coarse = useMediaQuery("(hover: none), (pointer: coarse)");
  const canHover = useMediaQuery("(hover: hover) and (pointer: fine)");
  const reducedMotion = osReduce || settings.rm;
  const value = useMemo<FxEnv>(() => {
    const palette = paletteById(settings.palette);
    return {
      reducedMotion,
      isMobile: narrow || coarse,
      canHover,
      settings,
      palette,
      tokens: palette[settings.theme],
      type: typeById(settings.type),
      host,
      page,
      detail,
      go: go ?? (() => {}),
    };
  }, [reducedMotion, narrow, coarse, canHover, settings, host, page, detail, go]);
  return (
    <Ctx.Provider value={value}>
      <MotionConfig reducedMotion={reducedMotion ? "always" : "never"}>{children}</MotionConfig>
    </Ctx.Provider>
  );
}

export function useFx(): FxEnv {
  const v = useContext(Ctx);
  if (!v) throw new Error("useFx() must be used inside <FxEnvProvider>");
  return v;
}
