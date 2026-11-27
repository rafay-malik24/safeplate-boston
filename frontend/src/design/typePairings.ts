/**
 * Type pairings (display + body). All SIL OFL 1.1, self-hosted via Fontsource (src/styles/fonts.ts).
 * Each lists the commercial faces common in award-winning sites that it stands in for.
 */
export type TypeId = "A" | "B" | "C";

export interface TypePairing {
  id: TypeId;
  name: string;
  mood: string;
  display: { family: string; stack: string; weight: number; tracking: string; italicAccent: boolean };
  body: { family: string; stack: string };
  /** Commercial faces this pairing approximates (DDR-002). */
  standsInFor: string;
}

export const TYPE_PAIRINGS: TypePairing[] = [
  {
    id: "A",
    name: "Editorial",
    mood: "Magazine serif headlines over a crisp grotesk: calm, considered, a little literary.",
    display: {
      family: "Instrument Serif",
      stack: `"Instrument Serif", "Iowan Old Style", Georgia, serif`,
      weight: 400,
      tracking: "-0.02em",
      italicAccent: true,
    },
    body: { family: "Instrument Sans Variable", stack: `"Instrument Sans Variable", "Segoe UI", system-ui, sans-serif` },
    standsInFor: "PP Pangaia / Migra-style serif display over Switzer / ABC Diatype (Polpharma, Odyssee, Grail)",
  },
  {
    id: "B",
    name: "Grotesk",
    mood: "Characterful grotesque display with a precise UI sans: confident, modern, product-like.",
    display: {
      family: "Bricolage Grotesque Variable",
      stack: `"Bricolage Grotesque Variable", "Arial Narrow", system-ui, sans-serif`,
      weight: 600,
      tracking: "-0.03em",
      italicAccent: false,
    },
    body: { family: "Geist Variable", stack: `"Geist Variable", "Segoe UI", system-ui, sans-serif` },
    standsInFor: "Aeonik / GT Standard / Basel Grotesk (product sites: Butter, Lidar); conservative alternative Inter Tight",
  },
  {
    id: "C",
    name: "Humanist",
    mood: "Soft, warm serif display over a hyperlegible body: friendly, readable, accessibility-first.",
    display: {
      family: "Fraunces Variable",
      stack: `"Fraunces Variable", "Iowan Old Style", Georgia, serif`,
      weight: 600,
      tracking: "-0.025em",
      italicAccent: true,
    },
    body: {
      family: "Atkinson Hyperlegible Next Variable",
      stack: `"Atkinson Hyperlegible Next Variable", "Segoe UI", system-ui, sans-serif`,
    },
    standsInFor: "Roslindale / psTimes soft serif over a humanist sans (Realevate, Emotion); body chosen for legibility",
  },
];

export const typeById = (id: TypeId) => TYPE_PAIRINGS.find((t) => t.id === id) ?? TYPE_PAIRINGS[0]!;
