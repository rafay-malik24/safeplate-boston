/**
 * Design gate (no browser): every palette × theme meets WCAG AA for every pair in CONTRAST_PAIRS,
 * and status colors stay separated under simulated color-vision deficiencies.
 */
import { expect, test } from "@playwright/test";
import { CONTRAST_PAIRS, PALETTES } from "../src/design/palettes";
import { contrast, statusSeparation } from "../src/design/color";

/** Minimum OKLab distance (×100) between any two status colors, per vision type. */
const MIN_STATUS_DELTA = 12;

for (const p of PALETTES) {
  for (const mode of ["light", "dark"] as const) {
    test(`palette ${p.id} ${p.name} (${mode}) meets AA`, () => {
      const t = p[mode];
      const failures = CONTRAST_PAIRS.filter(([fg, bg, min]) => contrast(t[fg], t[bg]) < min).map(
        ([fg, bg, min, label]) => `${label}: ${contrast(t[fg], t[bg]).toFixed(2)} < ${min} (${t[fg]} on ${t[bg]})`,
      );
      expect(failures, failures.join("\n")).toEqual([]);
    });

    test(`palette ${p.id} ${p.name} (${mode}) status colors separate under CVD`, () => {
      const t = p[mode];
      const sep = statusSeparation([t.pass, t.cond, t.fail]);
      const weak = Object.entries(sep).filter(([, d]) => d < MIN_STATUS_DELTA).map(([k, d]) => `${k}: ${d.toFixed(1)}`);
      expect(weak, weak.join(", ")).toEqual([]);
    });
  }
}
