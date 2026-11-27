/**
 * Five candidate palettes (DDR-001). Each: 2 base colors + 1 accent, derived neutrals, and
 * status colors (pass / conditional / fail) for light and dark themes.
 * Every pair in CONTRAST_PAIRS is gated by tests/contrast.spec.ts (WCAG 2.2 AA).
 * Status hues avoid the brand hues and are separated in lightness so they stay distinguishable
 * under protanopia, deuteranopia, and tritanopia; status is still always icon + label.
 */
export type PaletteId = 1 | 2 | 3 | 4 | 5;

export interface Tokens {
  bg: string;
  surface: string;
  surface2: string;
  border: string; // decorative dividers
  borderStrong: string; // input and control boundaries (≥ 3:1)
  text: string;
  muted: string;
  primary: string;
  onPrimary: string;
  secondary: string;
  onSecondary: string;
  accent: string;
  onAccent: string;
  pass: string; // solid status (markers, gauge, icons on bg) ≥ 3:1
  passBg: string;
  passFg: string; // status text on passBg / surface ≥ 4.5:1
  cond: string;
  condBg: string;
  condFg: string;
  fail: string;
  failBg: string;
  failFg: string;
  focus: string;
}

export interface Palette {
  id: PaletteId;
  name: string;
  mood: string;
  base: [string, string];
  accent: string;
  /** Research sources (docs/DESIGN_RESEARCH.md, Patterns: Colour). Ranges, never copied values. */
  inspiredBy: string;
  light: Tokens;
  dark: Tokens;
}

/**
 * Solid status colors are shared by every palette on purpose: tuned once so pass / conditional /
 * fail separate by lightness and hue under protan, deutan, and tritan simulation (OKLab ΔE ≥ 12),
 * and so a status means the same thing whatever palette is chosen. Light: conditional is the
 * lightest, fail the darkest; dark mode keeps the same order.
 */
const STATUS_LIGHT = {
  pass: "#0E7A82", passBg: "#D8EEEE", passFg: "#0A5A60",
  cond: "#B26C00", condBg: "#F8E8C6", condFg: "#6E4300",
  fail: "#7A1626", failBg: "#F6DDE0", failFg: "#7A1626",
} satisfies Partial<Tokens>;
const STATUS_DARK = {
  pass: "#5CCFC4", passBg: "#0F3434", passFg: "#8EE0D8",
  cond: "#F5BE4F", condBg: "#3A2A0E", condFg: "#F6CF85",
  fail: "#E0596A", failBg: "#3F1820", failFg: "#FFB3BC",
} satisfies Partial<Tokens>;

export const PALETTES: Palette[] = [
  {
    id: 1,
    name: "Harbor",
    mood: "Civic calm by the water: deep harbor navy, sea-glass, and a warm coral signal.",
    base: ["#17324D", "#A7C8C2"],
    accent: "#DB5A3C",
    inspiredBy: "Odyssee Clinic (navy on cream, 12.5:1), Polpharma (coral CTA)",
    light: {
      bg: "#F4F1EA", surface: "#FFFDF8", surface2: "#E6EEEB", border: "#DAD5C9", borderStrong: "#7A8691",
      text: "#12202D", muted: "#4D5B67", primary: "#17324D", onPrimary: "#FFFFFF",
      secondary: "#A7C8C2", onSecondary: "#12202D", accent: "#DB5A3C", onAccent: "#0B141C",
      ...STATUS_LIGHT, focus: "#1F5FBF",
    },
    dark: {
      bg: "#0C1520", surface: "#13202E", surface2: "#1A2B3D", border: "#24384C", borderStrong: "#6C8094",
      text: "#EDF1F4", muted: "#A3B1BD", primary: "#93BBE6", onPrimary: "#0C1520",
      secondary: "#A7C8C2", onSecondary: "#0C1520", accent: "#F28467", onAccent: "#0C1520",
      ...STATUS_DARK, focus: "#7FB0FF",
    },
  },
  {
    id: 2,
    name: "Brownstone",
    mood: "Warm and bookish like a Back Bay stoop: chestnut, cream, and a cornflower accent.",
    base: ["#5A3826", "#F2E8D8"],
    accent: "#3F63B5",
    inspiredBy: "Agrumea Farm (burgundy on warm cream), Delta Cafes (espresso and sand)",
    light: {
      bg: "#F6F0E6", surface: "#FFFBF4", surface2: "#EEE3D2", border: "#DCCFBC", borderStrong: "#8A7765",
      text: "#2A1C14", muted: "#64503F", primary: "#5A3826", onPrimary: "#FFF8EE",
      secondary: "#F2E8D8", onSecondary: "#2A1C14", accent: "#3F63B5", onAccent: "#FFFFFF",
      ...STATUS_LIGHT, focus: "#3F63B5",
    },
    dark: {
      bg: "#18110C", surface: "#221912", surface2: "#2D2219", border: "#3D3024", borderStrong: "#8C7A68",
      text: "#F4ECE1", muted: "#C2B2A0", primary: "#E3B48F", onPrimary: "#18110C",
      secondary: "#F2E8D8", onSecondary: "#18110C", accent: "#92AEEF", onAccent: "#18110C",
      ...STATUS_DARK, focus: "#92AEEF",
    },
  },
  {
    id: 3,
    name: "Broadsheet",
    mood: "Newspaper-confident: ink on warm paper with one ultramarine signal.",
    base: ["#141414", "#F1EFE9"],
    accent: "#3B35E0",
    inspiredBy: "Butter (ink #0f0f0f on #fafafa), La boîte à slides (one saturated violet for emphasis)",
    light: {
      bg: "#F1EFE9", surface: "#FAF9F5", surface2: "#E5E2D9", border: "#D3CFC4", borderStrong: "#75726B",
      text: "#141414", muted: "#57544E", primary: "#141414", onPrimary: "#F1EFE9",
      secondary: "#E5E2D9", onSecondary: "#141414", accent: "#3B35E0", onAccent: "#FFFFFF",
      ...STATUS_LIGHT, focus: "#3B35E0",
    },
    dark: {
      bg: "#0F0F0F", surface: "#181818", surface2: "#222221", border: "#2E2E2C", borderStrong: "#7A7873",
      text: "#F1EFE9", muted: "#ABA8A0", primary: "#F1EFE9", onPrimary: "#0F0F0F",
      secondary: "#2A2A28", onSecondary: "#F1EFE9", accent: "#8E8BFF", onAccent: "#0F0F0F",
      ...STATUS_DARK, focus: "#8E8BFF",
    },
  },
  {
    id: 4,
    name: "Pantry",
    mood: "Neighborhood-bakery cheer: plum, butter, and a clear-sky accent.",
    base: ["#5B2A4E", "#F5DC9C"],
    accent: "#3A88BC",
    inspiredBy: "Agrumea Farm (warm cream ground), Messenger (friendly flat colour as personality)",
    light: {
      bg: "#FBF6EC", surface: "#FFFFFF", surface2: "#F5EBD3", border: "#E6DCC6", borderStrong: "#8D7F86",
      text: "#2B1626", muted: "#66505F", primary: "#5B2A4E", onPrimary: "#FFFFFF",
      secondary: "#F5DC9C", onSecondary: "#2B1626", accent: "#3A88BC", onAccent: "#120810",
      ...STATUS_LIGHT, focus: "#2E6FA8",
    },
    dark: {
      bg: "#1A0F18", surface: "#241621", surface2: "#2F1F2B", border: "#3F2C3A", borderStrong: "#8E7A89",
      text: "#F7EEF3", muted: "#C4AFBE", primary: "#E2A9D2", onPrimary: "#1A0F18",
      secondary: "#F5DC9C", onSecondary: "#1A0F18", accent: "#7EC0E6", onAccent: "#1A0F18",
      ...STATUS_DARK, focus: "#7EC0E6",
    },
  },
  {
    id: 5,
    name: "Night Shift",
    mood: "Late-night quiet confidence: midnight, lilac, and an electric-cyan glint (dark-first).",
    base: ["#161A3A", "#B9B3F2"],
    accent: "#2EC4DE",
    inspiredBy: "Emotion Agency (lavender ground, deep ink), La boîte à slides (#6630ff on #120042)",
    light: {
      bg: "#F3F2FA", surface: "#FFFFFF", surface2: "#E8E6F7", border: "#D6D3EA", borderStrong: "#7B7896",
      text: "#151833", muted: "#514E6E", primary: "#161A3A", onPrimary: "#FFFFFF",
      secondary: "#B9B3F2", onSecondary: "#151833", accent: "#0E8FA6", onAccent: "#0A0C1F",
      ...STATUS_LIGHT, focus: "#4B3FD6",
    },
    dark: {
      bg: "#0E1028", surface: "#161937", surface2: "#1F2346", border: "#2C3058", borderStrong: "#7275A3",
      text: "#F0EFFB", muted: "#ABA9CC", primary: "#B9B3F2", onPrimary: "#0E1028",
      secondary: "#B9B3F2", onSecondary: "#0E1028", accent: "#2EC4DE", onAccent: "#0E1028",
      ...STATUS_DARK, focus: "#3FD3EA",
    },
  },
];

export const paletteById = (id: PaletteId) => PALETTES.find((p) => p.id === id) ?? PALETTES[0]!;

/** [foreground, background, minimum ratio, label]. 4.5 = text, 3 = UI components/graphics. */
export const CONTRAST_PAIRS: [keyof Tokens, keyof Tokens, number, string][] = [
  ["text", "bg", 4.5, "Text / background"],
  ["text", "surface", 4.5, "Text / surface"],
  ["text", "surface2", 4.5, "Text / surface 2"],
  ["muted", "bg", 4.5, "Muted / background"],
  ["muted", "surface", 4.5, "Muted / surface"],
  ["muted", "surface2", 4.5, "Muted / surface 2"],
  ["primary", "bg", 4.5, "Primary (links) / background"],
  ["primary", "surface", 4.5, "Primary / surface"],
  ["onPrimary", "primary", 4.5, "On-primary / primary"],
  ["onSecondary", "secondary", 4.5, "On-secondary / secondary"],
  ["onAccent", "accent", 4.5, "On-accent / accent"],
  ["passFg", "passBg", 4.5, "Pass label / pass tint"],
  ["condFg", "condBg", 4.5, "Conditional label / tint"],
  ["failFg", "failBg", 4.5, "Fail label / fail tint"],
  ["passFg", "surface", 4.5, "Pass label / surface"],
  ["condFg", "surface", 4.5, "Conditional label / surface"],
  ["failFg", "surface", 4.5, "Fail label / surface"],
  ["borderStrong", "bg", 3, "Control border / background"],
  ["borderStrong", "surface", 3, "Control border / surface"],
  ["focus", "bg", 3, "Focus ring / background"],
  ["focus", "surface", 3, "Focus ring / surface"],
  ["pass", "bg", 3, "Pass marker / background"],
  ["cond", "bg", 3, "Conditional marker / background"],
  ["fail", "bg", 3, "Fail marker / background"],
  ["pass", "surface", 3, "Pass marker / surface"],
  ["cond", "surface", 3, "Conditional marker / surface"],
  ["fail", "surface", 3, "Fail marker / surface"],
  ["accent", "bg", 3, "Accent graphic / background"],
];
