import { useLayoutEffect, useRef, useState } from "react";

export const DEVICES = {
  desktop: { w: 1440, h: 900, label: "desktop" },
  mobile: { w: 390, h: 844, label: "mobile" },
} as const;
export type Device = keyof typeof DEVICES;

/**
 * A real iframe at the device's CSS size (so media queries respond to the frame width),
 * scaled down with a CSS transform to fit its column. Pointer input maps through the transform,
 * so previews stay fully interactive.
 */
export function DeviceFrame({ src, device, title, maxScale = 1, fixedScale }: { src: string; device: Device; title: string; maxScale?: number; fixedScale?: number }) {
  const { w, h } = DEVICES[device];
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(fixedScale ?? 0.4);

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

  return (
    <div ref={box} className={fixedScale ? "" : "w-full"} style={fixedScale ? { width: w * fixedScale } : undefined}>
      <div
        className={`relative overflow-hidden border border-line-strong bg-surface shadow-sm ${device === "mobile" ? "rounded-[28px]" : "rounded-xl"}`}
        style={{ width: w * scale, height: h * scale }}
      >
        <iframe
          src={src}
          title={title}
          loading="lazy"
          width={w}
          height={h}
          className="absolute left-0 top-0 origin-top-left border-0"
          style={{ transform: `scale(${scale})`, width: w, height: h }}
        />
      </div>
      <p className="mt-1.5 text-xs text-muted tabular">
        {device === "desktop" ? "Desktop" : "Mobile"} {w}×{h} · {Math.round(scale * 100)}%
      </p>
    </div>
  );
}
