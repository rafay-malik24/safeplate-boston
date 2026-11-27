/**
 * DEV ONLY (imported behind import.meta.env.DEV, so it never reaches a production build).
 * Reference vs ours: the reference's frames beside ours at matched timestamps, both motion curves
 * overlaid, and the per-pair timing ratios, read from research/ through the dev server's
 * /__research route (vite.config.ts, apply: "serve").
 */
import { useEffect, useState } from "react";
import type { FxEntry } from "../registry";

interface PairRow {
  channel: string;
  refEl: number;
  oursEl: number;
  durRatio: number | null;
  t50Ratio: number | null;
  t95Ratio: number | null;
  curveDev: number;
  startDiffMs: number;
  scrollRateRatio: number | null;
  pass: boolean;
}
interface Report {
  pass: boolean;
  pairs: PairRow[];
  stagger: { channel: string; ref: { staggerMs: number }; ours: { staggerMs: number } | null; staggerRatio: number | null }[];
}

function One({ dir }: { dir: string }) {
  const [rep, setRep] = useState<Report | null | "missing">(null);
  useEffect(() => {
    fetch(`/__research/compare/${dir}/compare.json`)
      .then((r) => (r.ok ? r.json() : "missing"))
      .then(setRep)
      .catch(() => setRep("missing"));
  }, [dir]);
  if (rep === null) return <p role="status">Loading {dir}…</p>;
  if (rep === "missing") return <p className="text-muted">No comparison at research/compare/{dir} yet.</p>;
  return (
    <div className="grid gap-4">
      <p className="font-semibold">
        {dir}: {rep.pass ? "PASS (within 10%)" : "DIFF"}
      </p>
      <div className="grid gap-4 xl:grid-cols-2">
        <figure>
          <img src={`/__research/compare/${dir}/side-by-side.jpg`} alt={`Reference (left) and ours (right) at matched timestamps, ${dir}`} className="w-full rounded-lg border border-line" />
          <figcaption className="mt-1 text-xs text-muted">Frames at matched timestamps: reference left, ours right.</figcaption>
        </figure>
        <figure>
          <img src={`/__research/compare/${dir}/overlay.svg`} alt={`Motion curves overlaid: reference solid, ours dashed, ${dir}`} className="w-full rounded-lg border border-line bg-white" />
          <figcaption className="mt-1 text-xs text-muted">Progress over time: reference solid, ours dashed.</figcaption>
        </figure>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm tabular">
          <thead>
            <tr className="border-b border-line">
              {["Channel", "Elements", "Duration ×", "t50 ×", "t95 ×", "Curve dev", "Start Δ ms", "Scroll ×", "Result"].map((h) => (
                <th key={h} className="py-1.5 pr-3 font-semibold">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rep.pairs.map((p, i) => (
              <tr key={i} className="border-b border-line">
                <td className="py-1 pr-3">{p.channel}</td>
                <td className="py-1 pr-3">
                  {p.refEl} → {p.oursEl}
                </td>
                <td className="py-1 pr-3">{p.durRatio ?? "–"}</td>
                <td className="py-1 pr-3">{p.t50Ratio ?? "–"}</td>
                <td className="py-1 pr-3">{p.t95Ratio ?? "–"}</td>
                <td className="py-1 pr-3">{p.curveDev}</td>
                <td className="py-1 pr-3">{p.startDiffMs}</td>
                <td className="py-1 pr-3">{p.scrollRateRatio ?? "–"}</td>
                <td className="py-1 pr-3">{p.pass ? "pass" : "diff"}</td>
              </tr>
            ))}
            {rep.stagger.map((s, i) => (
              <tr key={`s${i}`} className="border-b border-line">
                <td className="py-1 pr-3">stagger {s.channel}</td>
                <td className="py-1 pr-3" colSpan={7}>
                  ref {s.ref.staggerMs} ms · ours {s.ours?.staggerMs ?? "–"} ms · ×{s.staggerRatio ?? "–"}
                </td>
                <td className="py-1 pr-3">{s.staggerRatio == null || Math.abs(s.staggerRatio - 1) <= 0.1 ? "pass" : "diff"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function RefCompare({ fx }: { fx: FxEntry }) {
  const dirs = (fx.traces ?? []).map((t) => t.compare).filter(Boolean) as string[];
  return (
    <section aria-label={`Reference vs ours for ${fx.id}`} className="mt-5 grid gap-6 rounded-xl border-2 border-dashed border-line-strong p-4">
      <p className="text-sm text-muted">Dev only · reads research/compare (gitignored). Never included in a production build.</p>
      {dirs.length ? dirs.map((d) => <One key={d} dir={d} />) : <p className="text-muted">No traces registered in {fx.id}/meta.ts yet.</p>}
    </section>
  );
}
