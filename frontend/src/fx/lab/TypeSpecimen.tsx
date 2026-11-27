/**
 * /fx/type/:id: specimen for one pairing: SafePlate headlines at real hero sizes, body text, data and
 * numbers (tabular), variable-axis demos (sliders plus a slow sweep that pauses under reduced motion),
 * and mobile sizes (the same page in the 390 px frame).
 */
import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router";
import { useApplyTokens } from "../../design/applyTokens";
import { TYPE_IDS, typeById, type TypeId } from "../../design/typePairings";
import { HEADLINES, STATS, STEPS } from "../kit/copy";
import { FxEnvProvider, useFx } from "../kit/env";
import { PauseButton, usePausable } from "../kit/PauseButton";
import { sanitize, urlOverrides } from "./settings";

const disp = { fontFamily: "var(--sp-font-display)", fontWeight: "var(--sp-display-weight)", letterSpacing: "var(--sp-display-tracking)", lineHeight: "var(--sp-display-leading)", textTransform: "var(--sp-display-case)", fontStyle: "var(--sp-display-style)" } as unknown as React.CSSProperties;
const label = "font-mono text-xs uppercase tracking-[0.08em] text-muted";

function AxisDemo() {
  const { type } = useFx();
  const axes = Object.entries(type.display.axes ?? {});
  const [vals, setVals] = useState<Record<string, number>>(() => Object.fromEntries(axes.map(([a, [lo, hi]]) => [a, Math.round((lo + hi) / 2)])));
  const { paused, toggle } = usePausable();
  const [t, setT] = useState(0);
  useEffect(() => {
    if (paused || !axes.length) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      setT(((now - start) / 6000) % 1);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [paused, axes.length]);
  if (!axes.length) return <p className="text-muted">This display face has no variable axes; it ships as static weights.</p>;
  const sweep = axes.map(([a, [lo, hi]]) => `"${a}" ${(lo + (hi - lo) * (0.5 - 0.5 * Math.cos(t * Math.PI * 2))).toFixed(1)}`).join(", ");
  return (
    <div className="grid gap-8">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className={label}>Axis sweep (6 s loop)</p>
          <PauseButton paused={paused} onToggle={toggle} label="axis sweep" />
        </div>
        <p aria-hidden="true" className="mt-3 text-[clamp(3rem,10vw,9rem)]" style={{ ...disp, fontVariationSettings: sweep }}>
          SafePlate
        </p>
      </div>
      <div>
        <p className={label}>Drag the axes</p>
        <p className="mt-3 text-[clamp(2.5rem,8vw,7rem)]" style={{ ...disp, fontVariationSettings: axes.map(([a]) => `"${a}" ${vals[a]}`).join(", ") }}>
          Inspected.
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {axes.map(([a, [lo, hi]]) => (
            <label key={a} className="grid gap-1 text-sm">
              <span className="font-mono">
                {a} {vals[a]}
              </span>
              <input type="range" min={lo} max={hi} value={vals[a]} onChange={(e) => setVals((v) => ({ ...v, [a]: Number(e.target.value) }))} className="h-11 accent-[var(--sp-accent)]" />
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}

function Specimen() {
  const { type } = useFx();
  return (
    <main id="main" tabIndex={-1} className="px-5 pb-24 pt-10 outline-none md:px-12">
      <p className={label}>
        Pairing {type.id} · {type.name} · {type.display.family} / {type.body.family} / {type.mono.family}
      </p>
      <h1 className="mt-6 text-[clamp(3.25rem,11vw,10rem)]" style={disp}>
        {HEADLINES.primary}
      </h1>
      <p className="mt-10 text-[clamp(2rem,5vw,4.5rem)]" style={disp} aria-hidden="true">
        {HEADLINES.short}
      </p>
      <section aria-labelledby="body-h" className="mt-16 grid gap-10 md:grid-cols-[1fr_1.2fr]">
        <h2 id="body-h" className="text-[clamp(1.75rem,3.5vw,3rem)]" style={disp}>
          Body text, 16 and 18 px
        </h2>
        <div className="grid max-w-[62ch] gap-4">
          <p className="text-lg leading-relaxed">{HEADLINES.promise} Inspections come from the City of Boston; SafePlate groups each visit's violations by severity and shows the date on every result.</p>
          {STEPS.map((s) => (
            <p key={s.n} className="text-base leading-relaxed text-muted">
              <strong className="font-semibold text-ink">{s.title}.</strong> {s.body}
            </p>
          ))}
        </div>
      </section>
      <section aria-labelledby="data-h" className="mt-16">
        <h2 id="data-h" className="text-[clamp(1.75rem,3.5vw,3rem)]" style={disp}>
          Data and numbers
        </h2>
        <dl className="mt-6 grid grid-cols-2 gap-6 md:grid-cols-4">
          {[
            ["Establishments", STATS.establishments.toLocaleString("en-US")],
            ["Inspections last year", STATS.inspectionsLastYear.toLocaleString("en-US")],
            ["Pass rate", `${Math.round(STATS.passRate * 100)}%`],
            ["Neighborhoods", String(STATS.neighborhoods)],
          ].map(([k, v]) => (
            <div key={k} className="border-t border-line pt-3">
              <dt className={label}>{k}</dt>
              <dd className="tabular mt-2 text-5xl" style={disp}>
                {v}
              </dd>
            </div>
          ))}
        </dl>
        <table className="mt-10 w-full max-w-3xl text-left">
          <caption className={`${label} pb-3 text-left`}>Tabular figures in the body face; IDs in mono</caption>
          <thead>
            <tr className="border-b border-line">
              <th className="py-2 font-semibold">License</th>
              <th className="py-2 font-semibold">Date</th>
              <th className="py-2 text-right font-semibold">Violations</th>
              <th className="py-2 text-right font-semibold">Risk</th>
            </tr>
          </thead>
          <tbody className="tabular">
            {[
              ["L-104838", "2026-11-12", 0, 8],
              ["L-097112", "2026-10-30", 3, 41],
              ["L-111905", "2026-11-03", 7, 77],
            ].map(([l, d, v, r]) => (
              <tr key={String(l)} className="border-b border-line">
                <td className="py-2 font-mono text-sm">{l}</td>
                <td className="py-2">{d}</td>
                <td className="py-2 text-right">{v}</td>
                <td className="py-2 text-right">{r}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section aria-labelledby="axes-h" className="mt-16">
        <h2 id="axes-h" className="text-[clamp(1.75rem,3.5vw,3rem)]" style={disp}>
          Variable axes
        </h2>
        <div className="mt-6">
          <AxisDemo />
        </div>
      </section>
    </main>
  );
}

export default function TypeSpecimen() {
  const { id = "1" } = useParams();
  const typeId = (TYPE_IDS.includes(Number(id) as TypeId) ? Number(id) : 1) as TypeId;
  const settings = useMemo(() => sanitize({ ...urlOverrides(), type: typeId }), [typeId]);
  useApplyTokens(settings);
  useEffect(() => {
    document.title = `Type ${typeId} ${typeById(typeId).name} · SafePlate FX`;
  }, [typeId]);
  return (
    <FxEnvProvider settings={settings} host="lab">
      <a href="#main" className="skip-link">Skip to content</a>
      <Specimen />
    </FxEnvProvider>
  );
}
