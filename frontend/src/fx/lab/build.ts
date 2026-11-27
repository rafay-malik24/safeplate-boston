/**
 * Composer build line: one copyable line that records a landing build, e.g.
 *   palette=D2 type=4 theme=dark nav=N03 preloader=E01 hero=H02 s1=H07 s2=E05 s3=E09 s4=E12 s5=E03
 *   s6=E14 transition=E10 footer=E16 F1=a F2=b F3=a F4=b F5=a F6=a F7=b F8=a
 * "none" (or a missing key) leaves a slot empty. Unknown ids are dropped on parse.
 */
import { PALETTE_IDS, type PaletteId } from "../../design/palettes";
import { TYPE_IDS, type TypeId } from "../../design/typePairings";
import { fxById } from "../registry";
import { FEATURES, type FeatureId } from "../types";
import type { Theme } from "./settings";

export const SECTION_KEYS = ["s1", "s2", "s3", "s4", "s5", "s6"] as const;
export type SectionKey = (typeof SECTION_KEYS)[number];

export interface Build {
  palette: PaletteId;
  type: TypeId;
  theme: Theme;
  nav: string | null;
  preloader: string | null;
  hero: string | null;
  sections: (string | null)[]; // s1..s6 in order
  transition: string | null;
  footer: string | null;
  features: Record<FeatureId, "a" | "b">;
}

export const EMPTY_BUILD: Build = {
  palette: "D1",
  type: 1,
  theme: "dark",
  nav: "N00",
  preloader: null,
  hero: null,
  sections: [null, null, null, null, null, null],
  transition: null,
  footer: null,
  features: { F1: "a", F2: "a", F3: "a", F4: "a", F5: "a", F6: "a", F7: "a", F8: "a" },
};

const valid = (id: string | null | undefined) => (id && id !== "none" && fxById(id) ? id : null);

export function serializeBuild(b: Build): string {
  const v = (x: string | null) => x ?? "none";
  const parts = [`palette=${b.palette}`, `type=${b.type}`, `theme=${b.theme}`, `nav=${v(b.nav)}`, `preloader=${v(b.preloader)}`, `hero=${v(b.hero)}`];
  b.sections.forEach((s, i) => parts.push(`s${i + 1}=${v(s)}`));
  parts.push(`transition=${v(b.transition)}`, `footer=${v(b.footer)}`);
  for (const f of FEATURES) parts.push(`${f.id}=${b.features[f.id]}`);
  return parts.join(" ");
}

export function parseBuild(line: string): Build {
  const kv = new Map<string, string>();
  for (const tok of line.trim().split(/[\s&]+/)) {
    const i = tok.indexOf("=");
    if (i > 0) kv.set(tok.slice(0, i), decodeURIComponent(tok.slice(i + 1)));
  }
  const pal = kv.get("palette") as PaletteId;
  const typ = Number(kv.get("type")) as TypeId;
  const features = { ...EMPTY_BUILD.features };
  for (const f of FEATURES) {
    const v = kv.get(f.id);
    if (v === "a" || v === "b") features[f.id] = v;
  }
  return {
    palette: PALETTE_IDS.includes(pal) ? pal : EMPTY_BUILD.palette,
    type: TYPE_IDS.includes(typ) ? typ : EMPTY_BUILD.type,
    theme: kv.get("theme") === "light" ? "light" : "dark",
    nav: valid(kv.get("nav")),
    preloader: valid(kv.get("preloader")),
    hero: valid(kv.get("hero")),
    sections: SECTION_KEYS.map((k) => valid(kv.get(k))),
    transition: valid(kv.get("transition")),
    footer: valid(kv.get("footer")),
    features,
  };
}

/** URL-safe form for the composed page iframe (/fx/compose?b=…). */
export const buildToQuery = (b: Build) => "b=" + encodeURIComponent(serializeBuild(b));
export const buildFromQuery = (search: string) => parseBuild(new URLSearchParams(search).get("b") ?? "");
