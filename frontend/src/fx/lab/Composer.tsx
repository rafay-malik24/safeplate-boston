/**
 * /fx/composer: landing-page builder. Slots: Nav, Preloader, Hero, Sections 1–6 (reorder with up/down),
 * Transition, Footer, plus one pick per feature (F1–F8, variant a or b). The assembled page renders
 * live in Desktop / Mobile / Both iframes (/fx/compose) and is fully scrollable and interactive.
 * "Copy my build" copies one line that records every choice.
 */
import { ArrowDown, ArrowUp, Check, Copy, RotateCcw } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { fxById, fxForSlot, featureVariant } from "../registry";
import { FEATURES, type FeatureId, type FxPage, type FxSlot } from "../types";
import { EXAMPLE_BUILDS } from "./examples";
import { buildToQuery, EMPTY_BUILD, parseBuild, serializeBuild, type Build } from "./build";
import { DeviceFrame, Segmented, SettingsBar, useLabChrome, type DeviceFrameHandle, type ViewMode } from "./ui";

const KEY = "sp-fx-build";
function loadBuild(): Build {
  const q = new URLSearchParams(window.location.search).get("b");
  if (q) return parseBuild(q);
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return parseBuild(raw);
  } catch {
    /* ignore */
  }
  return EMPTY_BUILD;
}

function SlotSelect({ label, slot, value, onChange, exclude }: { label: string; slot: FxSlot | FxSlot[]; value: string | null; onChange: (v: string | null) => void; exclude?: string[] }) {
  const id = useId();
  const slots = Array.isArray(slot) ? slot : [slot];
  const options = [...new Map(slots.flatMap((s) => fxForSlot(s)).map((f) => [f.id, f])).values()].filter((f) => !exclude?.includes(f.id) || f.id === value);
  return (
    <div className="grid gap-1">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <select id={id} value={value ?? "none"} onChange={(e) => onChange(e.target.value === "none" ? null : e.target.value)} className="h-11 rounded-xl border-2 border-line-strong bg-surface px-3">
        <option value="none">None</option>
        {options.map((f) => (
          <option key={f.id} value={f.id}>
            {f.id} · {f.name}
          </option>
        ))}
      </select>
    </div>
  );
}

export default function Composer() {
  useLabChrome();
  const [build, setBuild] = useState<Build>(loadBuild);
  const [rm, setRm] = useState(false);
  const [mode, setMode] = useState<ViewMode>("both");
  const [page, setPage] = useState<FxPage>("home");
  const [copied, setCopied] = useState(false);
  const [pasted, setPasted] = useState("");
  const frames = useRef<(DeviceFrameHandle | null)[]>([]);
  const line = serializeBuild(build);
  const [src, setSrc] = useState(() => `/fx/compose?${buildToQuery(build)}${rm ? "&rm=1" : ""}`);

  useEffect(() => {
    document.title = "Composer · SafePlate FX";
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, line);
    } catch {
      /* ignore */
    }
    const t = window.setTimeout(() => setSrc(`/fx/compose?${buildToQuery(build)}${rm ? "&rm=1" : ""}`), 250);
    setPage("home");
    return () => window.clearTimeout(t);
  }, [line, build, rm]);

  const set = (patch: Partial<Build>) => setBuild((b) => ({ ...b, ...patch }));
  const setSection = (i: number, v: string | null) => setBuild((b) => ({ ...b, sections: b.sections.map((s, j) => (j === i ? v : s)) }));
  const move = (i: number, d: -1 | 1) =>
    setBuild((b) => {
      const s = [...b.sections];
      const j = i + d;
      if (j < 0 || j >= s.length) return b;
      [s[i], s[j]] = [s[j]!, s[i]!];
      return { ...b, sections: s };
    });
  const goto = (p: FxPage) => {
    setPage(p);
    frames.current.forEach((f) => f?.post({ type: "fx:page", page: p }));
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(line);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };
  const used = useMemo(() => [build.hero, ...build.sections].filter(Boolean) as string[], [build]);

  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
      <header className="border-b border-line bg-bg">
        <div className="mx-auto flex max-w-[1800px] flex-wrap items-center justify-between gap-3 px-4 pt-3 md:px-8">
          <h1 className="text-lg font-semibold">
            SafePlate FX composer <span className="font-normal text-muted">build a landing page</span>
          </h1>
          <a href="/fx" className="inline-flex min-h-11 items-center rounded-full border-2 border-line-strong px-4 text-sm font-semibold">
            Back to the library
          </a>
        </div>
        <div className="mx-auto max-w-[1800px] px-4 md:px-8">
          <SettingsBar settings={{ palette: build.palette, type: build.type, theme: build.theme, rm }} update={(p) => (p.rm !== undefined ? setRm(p.rm) : set(p as Partial<Build>))} />
        </div>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto grid max-w-[1800px] gap-8 px-4 py-6 outline-none md:px-8 xl:grid-cols-[380px_minmax(0,1fr)]">
        <form aria-label="Build" onSubmit={(e) => e.preventDefault()} className="grid content-start gap-5">
          <fieldset className="grid gap-3 rounded-2xl border border-line bg-surface p-4">
            <legend className="px-1 font-semibold">Page chrome</legend>
            <SlotSelect label="Nav" slot="nav" value={build.nav} onChange={(nav) => set({ nav })} />
            <SlotSelect label="Preloader" slot="preloader" value={build.preloader} onChange={(preloader) => set({ preloader })} />
            <SlotSelect label="Hero" slot="hero" value={build.hero} onChange={(hero) => set({ hero })} exclude={used} />
          </fieldset>
          <fieldset className="grid gap-3 rounded-2xl border border-line bg-surface p-4">
            <legend className="px-1 font-semibold">Sections (in page order)</legend>
            {build.sections.map((s, i) => (
              <div key={i} className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-end gap-2">
                <SlotSelect label={`Section ${i + 1}`} slot="section" value={s} onChange={(v) => setSection(i, v)} exclude={used} />
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="grid size-11 place-items-center rounded-xl border-2 border-line-strong disabled:opacity-40">
                  <ArrowUp aria-hidden="true" size={16} />
                  <span className="sr-only">Move section {i + 1} up</span>
                </button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === build.sections.length - 1} className="grid size-11 place-items-center rounded-xl border-2 border-line-strong disabled:opacity-40">
                  <ArrowDown aria-hidden="true" size={16} />
                  <span className="sr-only">Move section {i + 1} down</span>
                </button>
              </div>
            ))}
            <SlotSelect label="Transition" slot="transition" value={build.transition} onChange={(transition) => set({ transition })} />
            <SlotSelect label="Footer" slot="footer" value={build.footer} onChange={(footer) => set({ footer })} />
          </fieldset>
          <fieldset className="grid gap-3 rounded-2xl border border-line bg-surface p-4">
            <legend className="px-1 font-semibold">Features (app screens)</legend>
            {FEATURES.map((f) => (
              <Segmented
                key={f.id}
                legend={`${f.id} ${f.name}`}
                value={build.features[f.id]}
                onChange={(v) => set({ features: { ...build.features, [f.id]: v } })}
                size="sm"
                options={(["a", "b"] as const).map((v) => ({ value: v, label: `${v}${featureVariant(f.id as FeatureId, v) ? ` · ${featureVariant(f.id as FeatureId, v)!.name}` : " (not built)"}` }))}
              />
            ))}
          </fieldset>
          <div className="grid gap-2 rounded-2xl border border-line bg-surface p-4">
            <label htmlFor="build-line" className="font-semibold">
              Your build
            </label>
            <textarea id="build-line" readOnly value={line} rows={4} className="rounded-xl border-2 border-line-strong bg-bg p-3 font-mono text-xs" />
            <button type="button" onClick={copy} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-ink px-5 font-semibold text-bg">
              {copied ? <Check aria-hidden="true" size={16} /> : <Copy aria-hidden="true" size={16} />}
              {copied ? "Copied" : "Copy my build"}
            </button>
            <p aria-live="polite" className="sr-only">
              {copied ? "Build copied to the clipboard" : ""}
            </p>
            <label htmlFor="paste-line" className="mt-2 text-sm font-semibold">
              Load a build line
            </label>
            <div className="flex gap-2">
              <input id="paste-line" value={pasted} onChange={(e) => setPasted(e.target.value)} placeholder="palette=D2 type=4 …" className="h-11 min-w-0 flex-1 rounded-xl border-2 border-line-strong bg-bg px-3 font-mono text-xs" />
              <button type="button" onClick={() => pasted.trim() && setBuild(parseBuild(pasted))} className="min-h-11 rounded-full border-2 border-line-strong px-4 text-sm font-semibold">
                Load
              </button>
            </div>
            {EXAMPLE_BUILDS.length > 0 && (
              <div className="mt-2 grid gap-2">
                <p className="text-sm font-semibold">Example builds</p>
                {EXAMPLE_BUILDS.map((ex) => (
                  <button key={ex.name} type="button" onClick={() => setBuild(parseBuild(ex.line))} className="min-h-11 rounded-xl border-2 border-line-strong px-3 py-2 text-left text-sm">
                    <span className="font-semibold">{ex.name}</span> <span className="text-muted">{ex.note}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </form>
        <section aria-labelledby="preview-h" className="grid content-start gap-4">
          <h2 id="preview-h" className="sr-only">
            Live preview
          </h2>
          <div className="flex flex-wrap items-end gap-3">
            <Segmented legend="View" value={mode} onChange={setMode} size="sm" options={[{ value: "desktop", label: "Desktop" }, { value: "mobile", label: "Mobile" }, { value: "both", label: "Both" }]} />
            <Segmented
              legend="Page"
              value={page}
              onChange={goto}
              size="sm"
              options={[{ value: "home" as FxPage, label: "Home" }, ...FEATURES.map((f) => ({ value: f.id as FxPage, label: f.id }))]}
            />
            <button type="button" onClick={() => frames.current.forEach((f) => f?.post({ type: "fx:replay" }))} className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-line-strong bg-surface px-3.5 text-sm font-medium">
              <RotateCcw aria-hidden="true" size={15} /> Replay
            </button>
          </div>
          {mode === "both" ? (
            <div className="grid items-start gap-4 2xl:grid-cols-[minmax(0,1fr)_auto]">
              <DeviceFrame ref={(r) => void (frames.current[0] = r)} src={src} device="desktop" title="Composed build, desktop" />
              <DeviceFrame ref={(r) => void (frames.current[1] = r)} src={src} device="mobile" title="Composed build, mobile" fixedScale={0.8} />
            </div>
          ) : (
            <div className={mode === "mobile" ? "flex justify-center" : ""}>
              <DeviceFrame ref={(r) => void (frames.current[0] = r)} src={src} device={mode} title={`Composed build, ${mode}`} fixedScale={mode === "mobile" ? 1 : undefined} />
            </div>
          )}
          <p className="text-sm text-muted">
            {[build.nav, build.preloader, build.hero, ...build.sections, build.transition, build.footer]
              .filter(Boolean)
              .map((id) => `${id} ${fxById(id!)?.name ?? ""}`)
              .join(" · ") || "Pick components on the left."}
          </p>
        </section>
      </main>
    </>
  );
}
