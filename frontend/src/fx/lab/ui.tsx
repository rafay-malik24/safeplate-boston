/**
 * Lab chrome: neutral fixed palette (so components are compared on equal footing), accessible
 * segmented controls and tabs, device iframes that mount only near the viewport, and the shared
 * palette/type/theme/reduced-motion bar.
 */
import { Moon, Sun } from "lucide-react";
import { forwardRef, useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { PALETTES } from "../../design/palettes";
import { TYPE_PAIRINGS } from "../../design/typePairings";
import type { FxSettings } from "./settings";

const CHROME = {
  bg: "#F4F4F2", surface: "#FFFFFF", surface2: "#EBEBE8", border: "#DEDDD9", borderStrong: "#76736D", text: "#191917", muted: "#55524C",
  primary: "#191917", onPrimary: "#FFFFFF", accent: "#2F5BD3", onAccent: "#FFFFFF", accentText: "#2F5BD3", focus: "#2F5BD3",
};

/** Lab pages render chrome in fixed neutrals; previews get the chosen palette inside their iframes. */
export function useLabChrome() {
  useEffect(() => {
    const root = document.documentElement;
    for (const [k, v] of Object.entries(CHROME)) root.style.setProperty(`--sp-${k}`, v);
    root.style.setProperty("--sp-font-body", `"Geist Variable", "Segoe UI", system-ui, sans-serif`);
    root.style.setProperty("--sp-font-display", `"Geist Variable", "Segoe UI", system-ui, sans-serif`);
    root.style.setProperty("--sp-font-mono", `ui-monospace, "Cascadia Mono", Consolas, monospace`);
    root.style.setProperty("--sp-display-tracking", "-0.02em");
    root.style.colorScheme = "light";
    root.dataset.theme = "light";
    void import("@fontsource-variable/geist");
  }, []);
}

export function Segmented<T extends string | number>({ legend, value, options, onChange, size = "md" }: { legend: string; value: T; options: { value: T; label: string; icon?: ReactNode; swatch?: string[] }[]; onChange: (v: T) => void; size?: "sm" | "md" }) {
  const name = useId();
  return (
    <fieldset className="flex min-w-0 flex-col">
      <legend className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-muted">{legend}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <label
            key={String(o.value)}
            className={`relative flex cursor-pointer items-center gap-2 rounded-full border-2 font-medium has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus ${size === "sm" ? "min-h-11 px-3 text-sm" : "min-h-11 px-3.5 text-sm"} ${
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

export function Tabs<T extends string>({ tabs, active, onChange, label }: { tabs: { id: T; label: string; count?: number }[]; active: T; onChange: (t: T) => void; label: string }) {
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
    <div role="tablist" aria-label={label} className="flex gap-1 overflow-x-auto pb-1">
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
          className={`min-h-11 shrink-0 rounded-full px-4 text-sm font-semibold ${active === t.id ? "bg-ink text-bg" : "hover:bg-surface-2"}`}
        >
          {t.label}
          {t.count !== undefined && <span className="ml-1.5 tabular opacity-70">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

export const DEVICES = {
  desktop: { w: 1440, h: 900, label: "Desktop" },
  mobile: { w: 390, h: 844, label: "Mobile" },
} as const;
export type Device = keyof typeof DEVICES;
export type ViewMode = Device | "both";

export interface DeviceFrameHandle {
  post: (msg: unknown) => void;
}

/**
 * A real iframe at the device's CSS size (media queries respond to the frame width), scaled with a
 * transform to fit its column. Mounted only while within ~1.5 viewports of the screen, so dozens of
 * WebGL previews never run at once.
 */
export const DeviceFrame = forwardRef<DeviceFrameHandle, { src: string; device: Device; title: string; maxScale?: number; fixedScale?: number }>(function DeviceFrame({ src, device, title, maxScale = 1, fixedScale }, ref) {
  const { w, h } = DEVICES[device];
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [scale, setScale] = useState(fixedScale ?? 0.4);
  const [near, setNear] = useState(false);
  useImperativeHandle(ref, () => ({ post: (msg) => frame.current?.contentWindow?.postMessage(msg, window.location.origin) }), []);

  useLayoutEffect(() => {
    if (fixedScale) return setScale(fixedScale);
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      if (entry) setScale(Math.min(maxScale, entry.contentRect.width / w));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [w, maxScale, fixedScale]);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setNear(!!e?.isIntersecting), { rootMargin: "150% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={box} className={fixedScale ? "" : "w-full"} style={fixedScale ? { width: w * fixedScale } : undefined}>
      <div className={`relative overflow-hidden border border-line-strong bg-surface-2 ${device === "mobile" ? "rounded-[24px]" : "rounded-lg"}`} style={{ width: w * scale, height: h * scale }}>
        {near ? (
          <iframe ref={frame} src={src} title={title} width={w} height={h} className="absolute left-0 top-0 origin-top-left border-0" style={{ transform: `scale(${scale})`, width: w, height: h }} />
        ) : (
          <p className="grid h-full place-items-center text-sm text-muted">Preview loads when scrolled into view</p>
        )}
      </div>
      <p className="mt-1.5 text-xs text-muted tabular">
        {DEVICES[device].label} {w}×{h} · {Math.round(scale * 100)}%
      </p>
    </div>
  );
});

/** Palette, type, theme and reduced-motion pickers; changes reach every open preview live. */
export function SettingsBar({ settings, update, compact = false }: { settings: FxSettings; update: (p: Partial<FxSettings>) => void; compact?: boolean }) {
  return (
    <div className={`flex flex-wrap items-end gap-x-6 gap-y-3 ${compact ? "" : "py-3"}`}>
      <Segmented
        legend="Palette"
        value={settings.palette}
        onChange={(palette) => update({ palette })}
        size="sm"
        options={PALETTES.map((p) => ({ value: p.id, label: p.id, swatch: [p.colors.a, p.colors.b, ...(p.colors.accent ? [p.colors.accent] : [])] }))}
      />
      <Segmented legend="Type" value={settings.type} onChange={(type) => update({ type })} size="sm" options={TYPE_PAIRINGS.map((t) => ({ value: t.id, label: String(t.id) }))} />
      <Segmented
        legend="Theme"
        value={settings.theme}
        onChange={(theme) => update({ theme })}
        size="sm"
        options={[
          { value: "light", label: "Light", icon: <Sun aria-hidden="true" size={15} /> },
          { value: "dark", label: "Dark", icon: <Moon aria-hidden="true" size={15} /> },
        ]}
      />
      <label className="flex min-h-11 cursor-pointer items-center gap-2 self-end rounded-full border-2 border-line-strong bg-surface px-3.5 text-sm font-medium has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-focus">
        <input type="checkbox" className="size-4 accent-[var(--sp-accent)]" checked={settings.rm} onChange={(e) => update({ rm: e.target.checked })} />
        Reduced motion everywhere
      </label>
    </div>
  );
}
