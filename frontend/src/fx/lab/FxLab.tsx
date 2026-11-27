/**
 * /fx: the effects library gallery. Tabs: Heroes, Navigation, Effects, Features, Color, Type.
 * Every component shows full-bleed in Desktop / Mobile / Both iframes with replay, a per-component
 * reduced-motion toggle, its "Inspired by" note, libraries, performance notes, and (dev only) the
 * Reference vs ours comparison. Palette/type/theme pickers apply to every preview live.
 */
import { ExternalLink, RotateCcw } from "lucide-react";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { CONTRAST_PAIRS, PALETTES, STATUS_PAIRS, type Palette } from "../../design/palettes";
import { contrast } from "../../design/color";
import { TYPE_PAIRINGS } from "../../design/typePairings";
import { FX, type FxEntry } from "../registry";
import { FEATURES, type FxFamily } from "../types";
import { useFxSettings } from "./settings";
import { DeviceFrame, Segmented, SettingsBar, Tabs, useLabChrome, type DeviceFrameHandle, type ViewMode } from "./ui";

// Dev-only: never part of a production build (import.meta.env.DEV is statically false there).
const RefCompare = import.meta.env.DEV ? lazy(() => import("./RefCompare")) : null;

type TabId = "heroes" | "nav" | "effects" | "features" | "color" | "type";
const FAMILY: Record<string, FxFamily> = { heroes: "hero", nav: "nav", effects: "effect", features: "feature" };

function Frames({ src, title, mode, frames }: { src: string; title: string; mode: ViewMode; frames: React.MutableRefObject<(DeviceFrameHandle | null)[]> }) {
  if (mode === "both")
    return (
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_auto]">
        <DeviceFrame ref={(r) => void (frames.current[0] = r)} src={src} device="desktop" title={`${title}, desktop preview`} />
        <DeviceFrame ref={(r) => void (frames.current[1] = r)} src={src} device="mobile" title={`${title}, mobile preview`} fixedScale={0.62} />
      </div>
    );
  return (
    <div className={mode === "mobile" ? "flex justify-center" : ""}>
      <DeviceFrame ref={(r) => void (frames.current[0] = r)} src={src} device={mode} title={`${title}, ${mode} preview`} maxScale={mode === "mobile" ? 1 : 0.75} fixedScale={mode === "mobile" ? 0.9 : undefined} />
    </div>
  );
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wider text-muted">{label}</dt>
      <dd className="mt-1 text-sm leading-relaxed">{children}</dd>
    </div>
  );
}

function FxCard({ fx }: { fx: FxEntry }) {
  const [mode, setMode] = useState<ViewMode>("both");
  const [rm, setRm] = useState(false);
  const [compare, setCompare] = useState(false);
  const frames = useRef<(DeviceFrameHandle | null)[]>([]);
  const src = `/fx/view/${fx.id}${rm ? "?rm=1" : ""}`;
  const replay = () => frames.current.forEach((f) => f?.post({ type: "fx:replay" }));
  const ib = fx.inspiredBy;
  return (
    <article aria-labelledby={`h-${fx.id}`} className="rounded-2xl border border-line bg-surface p-4 md:p-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-3xl">
          <h3 id={`h-${fx.id}`} className="text-xl font-semibold">
            <span className="mr-2 font-mono text-base text-muted">{fx.id}</span>
            {fx.name}
          </h3>
          <p className="mt-1 text-muted">{fx.signature}</p>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <Segmented legend="View" value={mode} onChange={setMode} size="sm" options={[{ value: "desktop", label: "Desktop" }, { value: "mobile", label: "Mobile" }, { value: "both", label: "Both" }]} />
          <button type="button" onClick={replay} className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-line-strong bg-surface px-3.5 text-sm font-medium">
            <RotateCcw aria-hidden="true" size={15} /> Replay
          </button>
          <button type="button" aria-pressed={rm} onClick={() => setRm((v) => !v)} className={`inline-flex min-h-11 items-center rounded-full border-2 px-3.5 text-sm font-medium ${rm ? "border-ink bg-ink text-bg" : "border-line-strong bg-surface"}`}>
            Reduced motion
          </button>
          <a href={src} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-line-strong bg-surface px-3.5 text-sm font-medium">
            Open <ExternalLink aria-hidden="true" size={15} /> <span className="sr-only">{fx.id} in a new tab</span>
          </a>
          {RefCompare && (
            <button type="button" aria-pressed={compare} onClick={() => setCompare((v) => !v)} className={`inline-flex min-h-11 items-center rounded-full border-2 px-3.5 text-sm font-medium ${compare ? "border-accent bg-accent text-on-accent" : "border-dashed border-line-strong bg-surface"}`}>
              Reference vs ours (dev)
            </button>
          )}
        </div>
      </header>
      {fx.hint && <p className="mt-3 text-sm text-muted">Try it: {fx.hint}</p>}
      <div className="mt-4">
        <Frames src={src} title={`${fx.id} ${fx.name}`} mode={mode} frames={frames} />
      </div>
      {RefCompare && compare && (
        <Suspense fallback={<p role="status">Loading comparison…</p>}>
          <RefCompare fx={fx} />
        </Suspense>
      )}
      <dl className="mt-5 grid gap-x-8 gap-y-4 md:grid-cols-2 xl:grid-cols-3">
        <Detail label="Inspired by">
          <a href={ib.url} target="_blank" rel="noreferrer" className="font-semibold underline">
            {ib.site}
          </a>{" "}
          · {ib.designer} · {ib.award}
          <br />
          <span className="text-muted">Effect:</span> {ib.effect}
          <br />
          <span className="text-muted">Measured:</span> {ib.measured}
          <br />
          <span className="font-mono text-xs text-muted">{ib.ref}</span>
        </Detail>
        <Detail label="Libraries">{fx.libs.join(" · ") || "None (CSS only)"}</Detail>
        <Detail label="Performance">{fx.perf}</Detail>
        <Detail label="Mobile">{fx.mobile}</Detail>
        <Detail label="Reduced motion">{fx.reducedMotion}</Detail>
        {fx.match && <Detail label="Match vs reference">{fx.match.summary}</Detail>}
      </dl>
    </article>
  );
}

function FamilyPanel({ tab }: { tab: TabId }) {
  const list = FX.filter((f) => f.family === FAMILY[tab]);
  if (!list.length) return <p className="rounded-2xl border border-dashed border-line-strong p-8 text-muted">Nothing here yet: components land as they pass the accuracy loop.</p>;
  if (tab === "features")
    return (
      <div className="grid gap-12">
        {FEATURES.map((f) => {
          const vs = list.filter((x) => x.feature === f.id);
          return (
            <section key={f.id} aria-labelledby={`fh-${f.id}`}>
              <h2 id={`fh-${f.id}`} className="mb-4 text-2xl font-semibold">
                <span className="mr-2 font-mono text-lg text-muted">{f.id}</span>
                {f.name}
              </h2>
              <div className="grid gap-6">{vs.length ? vs.map((fx) => <FxCard key={fx.id} fx={fx} />) : <p className="text-muted">Not built yet.</p>}</div>
            </section>
          );
        })}
      </div>
    );
  return (
    <div className="grid gap-8">
      {list.map((fx) => (
        <FxCard key={fx.id} fx={fx} />
      ))}
    </div>
  );
}

function PaletteCard({ p }: { p: Palette }) {
  const [theme, setTheme] = useState<"light" | "dark">(p.home);
  const t = p[theme];
  const label = (th: "light" | "dark") => (p.kind === "duotone" ? (th === p.home ? "Original" : "Inverted") : th === "light" ? "Light" : "Dark");
  const frames = useRef<(DeviceFrameHandle | null)[]>([]);
  return (
    <article aria-labelledby={`p-${p.id}`} className="rounded-2xl border border-line bg-surface p-4 md:p-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 id={`p-${p.id}`} className="text-xl font-semibold">
            <span className="mr-2 font-mono text-base text-muted">{p.id}</span>
            {p.name} <span className="text-sm font-normal text-muted">({p.kind === "duotone" ? "duotone" : "two + accent"})</span>
          </h3>
          <p className="mt-1 text-muted">{p.mood}</p>
          <ul className="mt-3 flex flex-wrap gap-2" aria-label="Base colors">
            {[p.colors.a, p.colors.b, p.colors.accent].filter(Boolean).map((c) => (
              <li key={c} className="flex items-center gap-2 rounded-full border border-line py-1 pl-1 pr-3 font-mono text-sm">
                <span aria-hidden="true" className="size-6 rounded-full border border-line" style={{ background: c }} />
                {c}
              </li>
            ))}
          </ul>
        </div>
        <Segmented legend="Version" value={theme} onChange={setTheme} size="sm" options={(["dark", "light"] as const).map((th) => ({ value: th, label: label(th) }))} />
      </header>
      <div className="mt-4">
        <Frames src={`/fx/palette/${p.id}?palette=${p.id}&theme=${theme}`} title={`Palette ${p.id} ${label(theme)} on a hero and nav`} mode="both" frames={frames} />
      </div>
      <details className="mt-4">
        <summary className="min-h-11 cursor-pointer py-2 font-semibold">WCAG contrast for every pair used ({label(theme)})</summary>
        <table className="mt-2 w-full text-left text-sm">
          <thead>
            <tr className="border-b border-line">
              <th className="py-2 font-semibold">Pair</th>
              <th className="py-2 font-semibold">Colors</th>
              <th className="py-2 text-right font-semibold">Ratio</th>
              <th className="py-2 text-right font-semibold">Needs</th>
            </tr>
          </thead>
          <tbody>
            {[...CONTRAST_PAIRS, ...STATUS_PAIRS].map(([f, b, min, l]) => {
              const r = contrast(t[f], t[b]);
              return (
                <tr key={l} className="border-b border-line">
                  <td className="py-1.5">{l}</td>
                  <td className="py-1.5 font-mono text-xs">
                    <span aria-hidden="true" className="mr-1 inline-block size-3 rounded-sm border border-line align-middle" style={{ background: t[f] }} />
                    {t[f]} on <span aria-hidden="true" className="mx-1 inline-block size-3 rounded-sm border border-line align-middle" style={{ background: t[b] }} />
                    {t[b]}
                  </td>
                  <td className="py-1.5 text-right tabular">{r.toFixed(2)}:1</td>
                  <td className="py-1.5 text-right tabular">{r >= min ? `≥ ${min} ✓` : `≥ ${min} ✗`}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </details>
      <p className="mt-3 text-xs text-muted">Informed by: {p.inspiredBy}</p>
    </article>
  );
}

function TypeCard({ id }: { id: number }) {
  const t = TYPE_PAIRINGS.find((x) => x.id === id)!;
  const frames = useRef<(DeviceFrameHandle | null)[]>([]);
  return (
    <article aria-labelledby={`t-${t.id}`} className="rounded-2xl border border-line bg-surface p-4 md:p-6">
      <h3 id={`t-${t.id}`} className="text-xl font-semibold">
        <span className="mr-2 font-mono text-base text-muted">{t.id}</span>
        {t.name}
      </h3>
      <p className="mt-1 text-muted">{t.mood}</p>
      <dl className="mt-3 grid gap-x-8 gap-y-2 text-sm md:grid-cols-3">
        {(["display", "body", "mono"] as const).map((k) => (
          <div key={k}>
            <dt className="text-xs font-semibold uppercase tracking-wider text-muted">{k}</dt>
            <dd>
              {t[k].family} · {t[k].license} · {t[k].source}
              {t[k].axes ? ` · axes ${Object.entries(t[k].axes!).map(([a, [lo, hi]]) => `${a} ${lo}–${hi}`).join(", ")}` : ""}
            </dd>
          </div>
        ))}
      </dl>
      {t.standsInFor && <p className="mt-2 text-sm text-muted">Stands in for: {t.standsInFor}</p>}
      <div className="mt-4">
        <Frames src={`/fx/type/${t.id}?type=${t.id}`} title={`Type pairing ${t.id} specimen`} mode="both" frames={frames} />
      </div>
    </article>
  );
}

export default function FxLab() {
  useLabChrome();
  const [settings, update] = useFxSettings({ follow: false });
  const initial = (new URLSearchParams(window.location.search).get("tab") as TabId) ?? "heroes";
  const [tab, setTab] = useState<TabId>(["heroes", "nav", "effects", "features", "color", "type"].includes(initial) ? initial : "heroes");
  useEffect(() => {
    document.title = "SafePlate FX lab";
    const u = new URL(window.location.href);
    u.searchParams.set("tab", tab);
    window.history.replaceState(null, "", u);
  }, [tab]);
  const count = (fam: FxFamily) => FX.filter((f) => f.family === fam).length;
  const tabs: { id: TabId; label: string; count?: number }[] = [
    { id: "heroes", label: "Heroes", count: count("hero") },
    { id: "nav", label: "Navigation", count: count("nav") },
    { id: "effects", label: "Effects", count: count("effect") },
    { id: "features", label: "Features", count: count("feature") },
    { id: "color", label: "Color", count: PALETTES.length },
    { id: "type", label: "Type", count: TYPE_PAIRINGS.length },
  ];
  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
      <header className="sticky top-0 z-50 border-b border-line bg-bg/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 pt-3 md:px-8">
          <p className="text-lg font-semibold">
            SafePlate FX <span className="font-normal text-muted">effects library · Phase 1B</span>
          </p>
          {import.meta.env.DEV && (
            <a href="/fx/composer" className="inline-flex min-h-11 items-center rounded-full bg-ink px-5 text-sm font-semibold text-bg">
              Open the composer
            </a>
          )}
        </div>
        <div className="mx-auto max-w-[1600px] px-4 md:px-8">
          <SettingsBar settings={settings} update={update} />
          <Tabs tabs={tabs} active={tab} onChange={setTab} label="Library sections" />
        </div>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto max-w-[1600px] px-4 pb-24 pt-8 outline-none md:px-8">
        <h1 className="sr-only">SafePlate FX lab</h1>
        <section role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} tabIndex={0} className="outline-none">
          {/* Cards use h3; features groups them under visible h2s, other tabs need this one (heading-order). */}
          {tab !== "features" && <h2 className="sr-only">{tabs.find((t) => t.id === tab)?.label}</h2>}
          {tab === "color" ? (
            <div className="grid gap-8">
              {PALETTES.map((p) => (
                <PaletteCard key={p.id} p={p} />
              ))}
            </div>
          ) : tab === "type" ? (
            <div className="grid gap-8">
              {TYPE_PAIRINGS.map((t) => (
                <TypeCard key={t.id} id={t.id} />
              ))}
            </div>
          ) : (
            <FamilyPanel tab={tab} />
          )}
        </section>
      </main>
    </>
  );
}
