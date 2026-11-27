/**
 * Style Lab viewer (/style-lab). Pick a palette, type pairing, theme, and one variant per
 * section; previews are real iframes at desktop (1440×900) and mobile (390×844) sizes.
 * Viewer chrome uses a fixed neutral palette so the previews are compared on equal footing.
 */
import { Check, Copy, ExternalLink, Maximize2, Monitor, Moon, Smartphone, Sun, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { PALETTES, type PaletteId } from "../design/palettes";
import { TYPE_PAIRINGS, type TypeId } from "../design/typePairings";
import { picksLine, useLabSettings, usePicks, type SectionId, type Theme, type VariantId } from "../lib/labSettings";
import { DeviceFrame, type Device } from "./DeviceFrame";
import { Foundations } from "./Foundations";
import { SECTIONS, TECHNIQUES, type SectionMeta, type VariantMeta } from "./registry";

type ViewMode = "desktop" | "mobile" | "both";
type TabId = "foundations" | SectionId;

const LAB = {
  light: { bg: "#F5F5F4", surface: "#FFFFFF", surface2: "#EDEDEB", border: "#E2E1DE", borderStrong: "#78756F", text: "#1A1917", muted: "#55524C", primary: "#1A1917", onPrimary: "#FFFFFF", accent: "#2F5BD3", onAccent: "#FFFFFF", focus: "#2F5BD3" },
  dark: { bg: "#131312", surface: "#1C1C1B", surface2: "#262624", border: "#33322F", borderStrong: "#8A877F", text: "#F2F1EE", muted: "#B0ADA6", primary: "#F2F1EE", onPrimary: "#131312", accent: "#8EA8FF", onAccent: "#131312", focus: "#8EA8FF" },
};

function useLabChrome(theme: Theme) {
  useEffect(() => {
    const root = document.documentElement;
    for (const [k, v] of Object.entries(LAB[theme])) root.style.setProperty(`--sp-${k}`, v);
    root.style.setProperty("--sp-font-body", `"Geist Variable", "Segoe UI", system-ui, sans-serif`);
    root.style.setProperty("--sp-font-display", `"Geist Variable", "Segoe UI", system-ui, sans-serif`);
    root.style.setProperty("--sp-display-tracking", "-0.02em");
    root.style.colorScheme = theme;
    root.dataset.theme = theme;
  }, [theme]);
}

/** Accessible segmented control (radio group semantics with native radios). */
function Segmented<T extends string | number>({ legend, value, options, onChange }: { legend: string; value: T; options: { value: T; label: string; icon?: React.ReactNode; swatch?: string[] }[]; onChange: (v: T) => void }) {
  const name = useId();
  return (
    <fieldset className="flex min-w-0 flex-col gap-1.5">
      <legend className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-muted">{legend}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <label
            key={String(o.value)}
            className={`relative flex min-h-11 cursor-pointer items-center gap-2 rounded-full border-2 px-3.5 text-sm font-medium has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus ${
              value === o.value ? "border-ink bg-ink text-bg" : "border-line-strong bg-surface"
            }`}
          >
            <input type="radio" name={name} className="sr-only" checked={value === o.value} onChange={() => onChange(o.value)} />
            {o.swatch && (
              <span aria-hidden="true" className="flex -space-x-1">
                {o.swatch.map((c, i) => (
                  <span key={i} className="size-4 rounded-full ring-2 ring-surface" style={{ background: c }} />
                ))}
              </span>
            )}
            {o.icon}
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Tabs({ tabs, active, onChange }: { tabs: { id: TabId; label: string }[]; active: TabId; onChange: (t: TabId) => void }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: KeyboardEvent, i: number) => {
    const last = tabs.length - 1;
    const next = e.key === "ArrowRight" ? (i === last ? 0 : i + 1) : e.key === "ArrowLeft" ? (i === 0 ? last : i - 1) : e.key === "Home" ? 0 : e.key === "End" ? last : null;
    if (next === null) return;
    e.preventDefault();
    onChange(tabs[next]!.id);
    refs.current[next]?.focus();
  };
  return (
    <div role="tablist" aria-label="Style Lab sections" className="flex gap-1 overflow-x-auto pb-1">
      {tabs.map((t, i) => (
        <button
          key={t.id}
          ref={(el) => {
            refs.current[i] = el;
          }}
          role="tab"
          id={`tab-${t.id}`}
          aria-selected={active === t.id}
          aria-controls={`panel-${t.id}`}
          tabIndex={active === t.id ? 0 : -1}
          onClick={() => onChange(t.id)}
          onKeyDown={(e) => onKey(e, i)}
          className={`min-h-11 shrink-0 rounded-full px-4 text-sm font-semibold ${active === t.id ? "bg-ink text-bg" : "text-ink hover:bg-surface-2"}`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

const previewSrc = (s: SectionId, v: VariantId) => `/style-lab/preview/${s}/${v}`;

function VariantCard({ section, v, mode, chosen, onChoose, onExpand }: { section: SectionMeta; v: VariantMeta; mode: ViewMode; chosen: boolean; onChoose: () => void; onExpand: () => void }) {
  const src = previewSrc(section.id, v.id);
  const title = (d: Device) => `${section.title} variant ${v.id}, ${v.name}, ${d} preview`;
  return (
    <article className={`rounded-3xl border-2 bg-surface p-4 md:p-6 ${chosen ? "border-ink" : "border-line"}`} aria-labelledby={`v-${section.id}-${v.id}`}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 max-w-3xl">
          <h3 id={`v-${section.id}-${v.id}`} className="text-xl font-semibold">
            <span className="mr-2 inline-grid size-8 place-items-center rounded-full bg-ink text-sm text-bg">{v.id}</span>
            {v.name}
          </h3>
          <p className="mt-1.5 text-muted">{v.concept}</p>
          <p className="mt-2 text-sm">
            <span className="font-semibold">Inspired by: </span>
            {v.techniques.map((id, i) => {
              const t = TECHNIQUES[id];
              return (
                <span key={id}>
                  {i > 0 && "; "}
                  {id} {t?.name ?? ""}
                  {t?.sources.length ? <span className="text-muted"> ({t.sources.join(", ")})</span> : null}
                </span>
              );
            })}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={onExpand} className="inline-flex h-11 items-center gap-2 rounded-full border-2 border-line-strong px-4 text-sm font-semibold">
            <Maximize2 aria-hidden="true" size={16} /> Expand<span className="sr-only"> {v.name}</span>
          </button>
          <button
            type="button"
            onClick={onChoose}
            aria-pressed={chosen}
            className={`inline-flex h-11 items-center gap-2 rounded-full border-2 px-5 text-sm font-semibold ${chosen ? "border-ink bg-ink text-bg" : "border-ink"}`}
          >
            {chosen && <Check aria-hidden="true" size={16} />}
            {chosen ? "Chosen" : "Choose"} {v.id}
            <span className="sr-only"> for {section.title}</span>
          </button>
        </div>
      </div>
      <div className={`mt-5 flex flex-col gap-5 ${mode === "both" ? "lg:flex-row lg:items-start" : ""}`}>
        {mode !== "mobile" && (
          <div className="hidden min-w-0 flex-1 sm:block">
            <DeviceFrame src={src} device="desktop" title={title("desktop")} />
          </div>
        )}
        {mode !== "desktop" && (
          <div className={mode === "both" ? "shrink-0 self-center lg:self-start" : "self-center"}>
            <DeviceFrame src={src} device="mobile" title={title("mobile")} fixedScale={mode === "both" ? 0.62 : 0.9} />
          </div>
        )}
        {mode === "desktop" && (
          <p className="text-sm text-muted sm:hidden">Desktop frames are hidden on narrow screens; use Expand or switch to Mobile.</p>
        )}
      </div>
    </article>
  );
}

function ExpandDialog({ target, onClose }: { target: { section: SectionMeta; v: VariantMeta } | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [device, setDevice] = useState<Device>("desktop");
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (target && !d.open) d.showModal();
    if (!target && d.open) d.close();
  }, [target]);
  const src = target ? previewSrc(target.section.id, target.v.id) : "";
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="expand-title"
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-bg p-0 text-ink backdrop:bg-black/60"
    >
      {target && (
        <div className="flex h-full flex-col">
          <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-2">
            <h2 id="expand-title" className="mr-auto text-base font-semibold">
              {target.section.title} {target.v.id}: {target.v.name}
            </h2>
            <Segmented<Device>
              legend="Frame"
              value={device}
              onChange={setDevice}
              options={[
                { value: "desktop", label: "Full width", icon: <Monitor aria-hidden="true" size={16} /> },
                { value: "mobile", label: "Phone", icon: <Smartphone aria-hidden="true" size={16} /> },
              ]}
            />
            <a href={src} target="_blank" rel="noopener" className="inline-flex h-11 items-center gap-2 rounded-full border-2 border-line-strong px-4 text-sm font-semibold">
              <ExternalLink aria-hidden="true" size={16} /> New tab
            </a>
            <button type="button" onClick={onClose} className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-4 text-sm font-semibold text-bg">
              <X aria-hidden="true" size={16} /> Close
            </button>
          </div>
          <div className="grid min-h-0 flex-1 place-items-center overflow-auto bg-surface-2">
            {device === "desktop" ? (
              <iframe src={src} title={`${target.section.title} variant ${target.v.id}, full screen`} className="h-full w-full border-0" />
            ) : (
              <iframe src={src} title={`${target.section.title} variant ${target.v.id}, phone size`} width={390} height={844} className="my-4 rounded-[28px] border border-line-strong bg-surface" />
            )}
          </div>
        </div>
      )}
    </dialog>
  );
}

export default function StyleLab() {
  const [settings, setSettings] = useLabSettings({ follow: true });
  const { picks, choose, clear } = usePicks();
  const [tab, setTab] = useState<TabId>(() => (new URLSearchParams(location.search).get("tab") as TabId) || "foundations");
  const [mode, setMode] = useState<ViewMode>("both");
  const [expanded, setExpanded] = useState<{ section: SectionMeta; v: VariantMeta } | null>(null);
  const [copied, setCopied] = useState("");
  const drawer = useRef<HTMLElement>(null);
  useLabChrome(settings.theme);

  useEffect(() => {
    document.title = "Style Lab · SafePlate Boston";
  }, []);
  useEffect(() => {
    const el = drawer.current;
    if (!el) return;
    const ro = new ResizeObserver(() => document.documentElement.style.setProperty("--sp-sticky-bottom", `${el.offsetHeight}px`));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const line = picksLine(settings, picks);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(line);
      setCopied("Copied your picks to the clipboard.");
    } catch {
      setCopied("Copy failed. Select the text in the picks bar and copy it manually.");
    }
  };

  const tabs: { id: TabId; label: string }[] = [{ id: "foundations", label: "Palettes & type" }, ...SECTIONS.map((s) => ({ id: s.id, label: `${s.n}. ${s.title}` }))];
  const section = SECTIONS.find((s) => s.id === tab);

  return (
    <div className="min-h-dvh bg-bg pb-40 text-ink">
      <a href="#lab-main" className="skip-link">Skip to content</a>
      <header className="border-b border-line bg-surface">
        <div className="mx-auto max-w-[1600px] px-4 py-5 md:px-8">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-muted">SafePlate Boston · Phase 1</p>
              <h1 className="text-3xl font-semibold tracking-tight">Style Lab</h1>
            </div>
            <p className="max-w-xl text-sm text-muted">
              Change any control and every preview updates live. Choose one variant per section; your picks are saved in this browser.
            </p>
          </div>
          <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-[2fr_1fr_auto_auto]">
            <Segmented<PaletteId>
              legend="Palette"
              value={settings.palette}
              onChange={(palette) => setSettings({ palette })}
              options={PALETTES.map((p) => ({ value: p.id, label: `${p.id} ${p.name}`, swatch: [p.base[0], p.base[1], p.accent] }))}
            />
            <Segmented<TypeId>
              legend="Type"
              value={settings.type}
              onChange={(type) => setSettings({ type })}
              options={TYPE_PAIRINGS.map((t) => ({ value: t.id, label: `${t.id} ${t.name}` }))}
            />
            <Segmented<Theme>
              legend="Theme"
              value={settings.theme}
              onChange={(theme) => setSettings({ theme })}
              options={[
                { value: "light", label: "Light", icon: <Sun aria-hidden="true" size={16} /> },
                { value: "dark", label: "Dark", icon: <Moon aria-hidden="true" size={16} /> },
              ]}
            />
            <Segmented<ViewMode>
              legend="View"
              value={mode}
              onChange={setMode}
              options={[
                { value: "desktop", label: "Desktop", icon: <Monitor aria-hidden="true" size={16} /> },
                { value: "mobile", label: "Mobile", icon: <Smartphone aria-hidden="true" size={16} /> },
                { value: "both", label: "Both" },
              ]}
            />
          </div>
        </div>
      </header>

      <main id="lab-main" tabIndex={-1} className="mx-auto max-w-[1600px] px-4 py-6 outline-none md:px-8">
        <Tabs tabs={tabs} active={tab} onChange={setTab} />
        <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="mt-6">
          {tab === "foundations" ? (
            <Foundations theme={settings.theme} palette={settings.palette} type={settings.type} onPalette={(palette) => setSettings({ palette })} onType={(type) => setSettings({ type })} />
          ) : section ? (
            <>
              <h2 className="text-2xl font-semibold">
                {section.n}. {section.title}
              </h2>
              <p className="mt-1 max-w-3xl text-muted">{section.blurb}</p>
              <div className="mt-6 flex flex-col gap-8">
                {section.variants.map((v) => (
                  <VariantCard
                    key={v.id}
                    section={section}
                    v={v}
                    mode={mode}
                    chosen={picks[section.id] === v.id}
                    onChoose={() => {
                      choose(section.id, v.id);
                      setCopied(`${section.title} set to ${v.id}, ${v.name}.`);
                    }}
                    onExpand={() => setExpanded({ section, v })}
                  />
                ))}
              </div>
            </>
          ) : null}
        </div>
      </main>

      <aside ref={drawer} aria-label="Your picks" className="fixed inset-x-0 bottom-0 z-50 border-t-2 border-ink bg-surface">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3 md:px-8">
          <p className="text-sm font-semibold">Your picks</p>
          <dl className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            <div className="flex gap-1"><dt className="text-muted">Palette</dt><dd className="font-semibold">{PALETTES.find((p) => p.id === settings.palette)?.name}</dd></div>
            <div className="flex gap-1"><dt className="text-muted">Type</dt><dd className="font-semibold">{settings.type}</dd></div>
            <div className="flex gap-1"><dt className="text-muted">Theme</dt><dd className="font-semibold capitalize">{settings.theme}</dd></div>
            {SECTIONS.map((s) => (
              <div key={s.id} className="flex gap-1"><dt className="text-muted">{s.title}</dt><dd className="font-semibold">{picks[s.id] ?? "—"}</dd></div>
            ))}
          </dl>
          <code className="hidden select-all rounded-md bg-surface-2 px-2 py-1 text-xs xl:block">{line}</code>
          <div className="ml-auto flex gap-2">
            <button type="button" onClick={clear} className="h-11 rounded-full border-2 border-line-strong px-4 text-sm font-semibold">Clear</button>
            <button type="button" onClick={copy} className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-bg">
              <Copy aria-hidden="true" size={16} /> Copy my picks
            </button>
          </div>
          <p aria-live="polite" className="sr-only">{copied}</p>
        </div>
      </aside>

      <ExpandDialog target={expanded} onClose={() => setExpanded(null)} />
    </div>
  );
}
