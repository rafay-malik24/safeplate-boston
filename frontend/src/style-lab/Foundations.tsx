import { Check, X } from "lucide-react";
import { contrast, CVD_TYPES, simulateCvd, statusSeparation } from "../design/color";
import { CONTRAST_PAIRS, PALETTES, type Palette, type PaletteId } from "../design/palettes";
import { TYPE_PAIRINGS, type TypeId } from "../design/typePairings";
import type { Theme } from "../lib/labSettings";

const Swatch = ({ hex, label }: { hex: string; label: string }) => (
  <div className="flex items-center gap-2">
    <span aria-hidden="true" className="size-8 shrink-0 rounded-lg border border-line" style={{ background: hex }} />
    <span className="text-sm">
      <span className="block font-medium">{label}</span>
      <span className="font-mono text-xs text-muted">{hex}</span>
    </span>
  </div>
);

function PaletteCard({ p, theme, selected, onSelect }: { p: Palette; theme: Theme; selected: boolean; onSelect: () => void }) {
  const t = p[theme];
  const sep = statusSeparation([t.pass, t.cond, t.fail]);
  const passing = CONTRAST_PAIRS.filter(([f, b, m]) => contrast(t[f], t[b]) >= m).length;
  return (
    <article className={`rounded-2xl border-2 bg-surface p-5 ${selected ? "border-ink" : "border-line"}`} aria-labelledby={`pal-${p.id}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 id={`pal-${p.id}`} className="text-xl font-semibold">
            {p.id}. {p.name}
          </h3>
          <p className="mt-1 max-w-prose text-sm text-muted">{p.mood}</p>
          <p className="mt-1 text-xs text-muted">Inspired by: {p.inspiredBy}</p>
        </div>
        <button
          type="button"
          onClick={onSelect}
          aria-pressed={selected}
          className={`h-11 rounded-full px-4 text-sm font-semibold border-2 ${selected ? "bg-primary text-on-primary border-primary" : "border-line-strong"}`}
        >
          {selected ? "Selected" : `Use ${p.name}`}
        </button>
      </div>

      {/* Live preview strip in this palette's own colors */}
      <div className="mt-4 overflow-hidden rounded-xl border border-line" style={{ background: t.bg, color: t.text }}>
        <div className="flex flex-wrap items-center gap-2 p-3">
          <span className="rounded-full px-3 py-1.5 text-sm font-semibold" style={{ background: t.primary, color: t.onPrimary }}>Primary</span>
          <span className="rounded-full px-3 py-1.5 text-sm font-semibold" style={{ background: t.secondary, color: t.onSecondary }}>Secondary</span>
          <span className="rounded-full px-3 py-1.5 text-sm font-semibold" style={{ background: t.accent, color: t.onAccent }}>Accent</span>
          <span className="rounded-full px-3 py-1.5 text-sm font-semibold" style={{ background: t.passBg, color: t.passFg }}>✓ Pass</span>
          <span className="rounded-full px-3 py-1.5 text-sm font-semibold" style={{ background: t.condBg, color: t.condFg }}>▲ Conditional</span>
          <span className="rounded-full px-3 py-1.5 text-sm font-semibold" style={{ background: t.failBg, color: t.failFg }}>✕ Fail</span>
          <span className="ml-auto text-sm" style={{ color: t.muted }}>Muted text</span>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Swatch hex={p.base[0]} label="Base 1" />
        <Swatch hex={p.base[1]} label="Base 2" />
        <Swatch hex={p.accent} label="Accent" />
      </div>

      <details className="mt-4 group">
        <summary className="cursor-pointer rounded-md py-2 text-sm font-semibold">
          Contrast: {passing}/{CONTRAST_PAIRS.length} pairs pass WCAG AA ({theme}) · show ratios
        </summary>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Contrast ratios for {p.name}, {theme} theme</caption>
            <thead>
              <tr className="border-b border-line">
                <th scope="col" className="py-1.5 pr-3 font-semibold">Pair</th>
                <th scope="col" className="py-1.5 pr-3 font-semibold">Ratio</th>
                <th scope="col" className="py-1.5 pr-3 font-semibold">Needs</th>
                <th scope="col" className="py-1.5 font-semibold">Result</th>
              </tr>
            </thead>
            <tbody>
              {CONTRAST_PAIRS.map(([f, b, min, label]) => {
                const r = contrast(t[f], t[b]);
                const ok = r >= min;
                return (
                  <tr key={label} className="border-b border-line/60">
                    <th scope="row" className="py-1.5 pr-3 font-normal">
                      {min >= 4.5 ? (
                        <span aria-hidden="true" className="mr-2 inline-block rounded px-1.5 font-semibold" style={{ background: t[b], color: t[f], outline: `1px solid ${t.border}` }}>Aa</span>
                      ) : (
                        <span aria-hidden="true" className="mr-2 inline-flex h-6 w-9 items-center justify-center rounded align-middle" style={{ background: t[b], outline: `1px solid ${t.border}` }}>
                          <span className="h-1.5 w-5 rounded-full" style={{ background: t[f] }} />
                        </span>
                      )}
                      {label}
                    </th>
                    <td className="py-1.5 pr-3 tabular">{r.toFixed(2)}:1</td>
                    <td className="py-1.5 pr-3 tabular">{min}:1</td>
                    <td className="py-1.5">
                      <span className="inline-flex items-center gap-1 font-semibold">
                        {ok ? <Check aria-hidden="true" size={16} /> : <X aria-hidden="true" size={16} />}
                        {ok ? "AA" : "Fails"}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </details>

      <div className="mt-3">
        <p className="text-sm font-semibold">Status colors under color-vision deficiency (min OKLab ΔE, ≥ 12 required)</p>
        <ul className="mt-2 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
          {(["normal", ...CVD_TYPES] as const).map((k) => (
            <li key={k} className="rounded-lg border border-line p-2">
              <div className="flex gap-1" aria-hidden="true">
                {[t.pass, t.cond, t.fail].map((c, i) => (
                  <span key={i} className="h-5 flex-1 rounded" style={{ background: k === "normal" ? c : simulateCvd(c, k) }} />
                ))}
              </div>
              <p className="mt-1 capitalize">
                {k}: <span className="tabular font-semibold">{sep[k].toFixed(1)}</span>
              </p>
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}

export function Foundations({ theme, palette, type, onPalette, onType }: { theme: Theme; palette: PaletteId; type: TypeId; onPalette: (p: PaletteId) => void; onType: (t: TypeId) => void }) {
  return (
    <div className="flex flex-col gap-10">
      <section aria-labelledby="palettes-h">
        <h2 id="palettes-h" className="text-2xl font-semibold">Color palettes</h2>
        <p className="mt-1 max-w-prose text-muted">
          Each has 2 base colors and 1 accent, derived neutrals, and status colors. Ratios are computed live for the {theme} theme;
          switch the theme in the top bar to check the other. Status always pairs color with an icon and a label.
        </p>
        <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-2">
          {PALETTES.map((p) => (
            <PaletteCard key={p.id} p={p} theme={theme} selected={palette === p.id} onSelect={() => onPalette(p.id)} />
          ))}
        </div>
      </section>

      <section aria-labelledby="type-h">
        <h2 id="type-h" className="text-2xl font-semibold">Type pairings</h2>
        <p className="mt-1 max-w-prose text-muted">Open-licensed (SIL OFL), self-hosted with Fontsource. Display face above, body face below.</p>
        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-3">
          {TYPE_PAIRINGS.map((t) => (
            <article key={t.id} className={`rounded-2xl border-2 bg-surface p-5 ${type === t.id ? "border-ink" : "border-line"}`} aria-labelledby={`type-${t.id}`}>
              <h3 id={`type-${t.id}`} className="text-lg font-semibold">
                {t.id}. {t.name}
              </h3>
              <p className="mt-3 text-5xl leading-[0.95]" style={{ fontFamily: t.display.stack, fontWeight: t.display.weight, letterSpacing: t.display.tracking }}>
                Safe plates, <span className={t.display.italicAccent ? "italic" : ""}>clear</span> facts.
              </p>
              <p className="mt-3 text-base leading-relaxed" style={{ fontFamily: t.body.stack }}>
                Copper Kettle Noodle Bar passed its inspection on Oct 14, 2026 with one minor violation. Risk score 12 of 100.
              </p>
              <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
                <dt className="text-muted">Display</dt>
                <dd>{t.display.family.replace(" Variable", "")}</dd>
                <dt className="text-muted">Body</dt>
                <dd>{t.body.family.replace(" Variable", "")}</dd>
                <dt className="text-muted">Stands in for</dt>
                <dd>{t.standsInFor}</dd>
              </dl>
              <p className="mt-3 text-sm text-muted">{t.mood}</p>
              <button
                type="button"
                onClick={() => onType(t.id)}
                aria-pressed={type === t.id}
                className={`mt-4 h-11 rounded-full px-4 text-sm font-semibold border-2 ${type === t.id ? "bg-primary text-on-primary border-primary" : "border-line-strong"}`}
              >
                {type === t.id ? "Selected" : `Use ${t.name}`}
              </button>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
