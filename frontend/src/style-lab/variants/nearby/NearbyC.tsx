/** Nearby C · Walking Rings: T11 stepper rule grouping, T09 count pop, T08 group reveals. */
import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { PreviewShell } from "../../../components/PreviewShell";
import { BottomSheet } from "../../../components/BottomSheet";
import { LazyMap } from "../../../components/LazyMap";
import { Reveal } from "../../../components/motion";
import { spring } from "../../../design/motion";
import { useIsDesktop } from "../../../lib/useMedia";
import { display, displayStyle, mono } from "../shared";
import { countText, FilterChips, LocateButton, MapCredit, NearbyRow, useNearby } from "./common";

const MI = 1609.344;
const RADII = [
  { id: 2, label: "2 mi" },
  { id: 4, label: "4 mi" },
  { id: 8, label: "8 mi" },
];
const BANDS = [
  { max: 1, label: "Under 1 mile", sub: "about a 20-minute walk" },
  { max: 2, label: "1 to 2 miles", sub: "a short ride" },
  { max: 4, label: "2 to 4 miles", sub: "across town" },
  { max: Infinity, label: "Farther", sub: "" },
];

export default function NearbyC() {
  const desktop = useIsDesktop();
  const reduce = useReducedMotion();
  const [radius, setRadius] = useState(4);
  const s = useNearby(radius * MI);

  const groups = BANDS.map((b, i) => ({
    ...b,
    items: s.items.filter((e) => e.distanceM / MI <= b.max && (i === 0 || e.distanceM / MI > BANDS[i - 1]!.max)),
  })).filter((g) => g.items.length);

  const controls = (
    <div className="flex flex-col gap-3">
      <div role="group" aria-label="Search radius" className="flex items-center gap-2">
        <span className="mr-1 text-sm font-semibold">Within</span>
        {RADII.map((r) => (
          <button key={r.id} type="button" aria-pressed={radius === r.id} onClick={() => setRadius(r.id)} className={`h-11 rounded-full border-2 px-4 text-sm font-semibold ${radius === r.id ? "border-primary bg-primary text-on-primary" : "border-line-strong bg-surface"}`}>
            {r.label}
          </button>
        ))}
        <motion.span key={s.items.length + s.filter} aria-hidden="true" className="ml-auto grid min-w-11 place-items-center rounded-full bg-accent px-2 text-sm font-bold leading-8 text-on-accent tabular" initial={reduce ? false : { scale: 0.6 }} animate={{ scale: 1 }} transition={spring.pop}>
          {s.items.length}
        </motion.span>
      </div>
      <FilterChips value={s.filter} onChange={s.setFilter} />
      <p role="status" className="text-sm text-muted">{countText(s.items.length)}</p>
    </div>
  );

  const H = desktop ? "h2" : "h3";
  const rings = (
    <ol className="relative flex flex-col gap-8" aria-label="Results by distance">
      {groups.map((g) => (
        <Reveal as="li" key={g.label} className="relative pl-8">
          <span aria-hidden="true" className="absolute bottom-0 left-[9px] top-6 w-0.5 bg-line-strong/60" />
          <span aria-hidden="true" className="absolute left-0 top-1 size-5 rounded-full border-[3px] border-primary bg-bg" />
          <H className="text-lg font-semibold">
            {g.label} <span className={`${mono} ml-1 text-muted`}>{g.items.length}</span>
          </H>
          {g.sub && <p className="text-sm text-muted">{g.sub}</p>}
          <ul className="mt-3 flex flex-col gap-2">
            {g.items.map((e) => (
              <li key={e.licenseNo}>
                <NearbyRow e={e} selected={s.selected === e.licenseNo} onSelect={() => s.setSelected(e.licenseNo)} />
              </li>
            ))}
          </ul>
        </Reveal>
      ))}
      {!groups.length && <li className="text-muted">No places match. Try a wider radius or another filter.</li>}
    </ol>
  );

  return (
    <PreviewShell footer={false}>
      {desktop ? (
        <div className="grid h-[calc(100dvh-4rem)] grid-cols-[1fr_minmax(420px,40%)]">
          <LazyMap className="h-full" items={s.items} center={s.center} selected={s.selected} onSelect={s.setSelected} zoom={12} />
          <section aria-labelledby="nC-h" className="flex min-h-0 flex-col border-l border-line">
            <div className="border-b border-line p-6">
              <div className="mb-4 flex items-start justify-between gap-3">
                <h1 id="nC-h" className={`${display} text-4xl`} style={displayStyle}>Walking rings</h1>
                <LocateButton />
              </div>
              {controls}
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto bg-surface-2 p-6" data-lenis-prevent>
              {rings}
              <MapCredit />
            </div>
          </section>
        </div>
      ) : (
        <div className="relative h-[calc(100dvh-4rem)] overflow-hidden">
          <h1 className="sr-only">Walking rings: nearby restaurants by distance</h1>
          <LazyMap className="h-full" items={s.items} center={s.center} selected={s.selected} onSelect={s.setSelected} zoom={12} />
          <div className="absolute right-3 top-3 z-[450]">
            <LocateButton compact className="size-12 px-0 shadow-lg" />
          </div>
          <BottomSheet title="By distance" summary={controls}>
            {rings}
            <MapCredit />
          </BottomSheet>
        </div>
      )}
    </PreviewShell>
  );
}
