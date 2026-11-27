/**
 * Responsive photo from the media manifest (docs/IMAGE_CREDITS.md): AVIF + WebP at the widths that
 * exist, an LQIP blur behind it while it loads, intrinsic width/height (no layout shift).
 * `photoUrl()` picks the smallest WebP at least as wide as needed (for WebGL textures, canvases).
 */
import { useEffect, useRef, type CSSProperties } from "react";
import { mediaById, type MediaItem } from "../media/manifest";
import { useFx } from "./env";

/** Path stem of a photo, or of a video's poster frames. */
const stem = (m: MediaItem) => (m.kind === "photo" ? m.src : m.poster);

export function photoUrl(id: string, minWidth = 960, ext: "webp" | "avif" = "webp"): string {
  const m = mediaById(id);
  if (!m) return "";
  const sizes = [...m.sizes].sort((a, b) => a - b);
  const w = sizes.find((s) => s >= minWidth) ?? sizes[sizes.length - 1];
  return `${stem(m)}-${w}.${ext}`;
}

export function Photo({
  id,
  sizes = "100vw",
  alt,
  decorative = false,
  className = "",
  imgClassName = "",
  style,
  imgStyle,
  priority = false,
  draggable = false,
}: {
  id: string;
  /** The sizes attribute: how wide the image renders (e.g. "(max-width: 767px) 40vw, 18vw"). */
  sizes?: string;
  /** Override the manifest alt (e.g. when the surrounding text already describes it). */
  alt?: string;
  /** Purely decorative (alt=""). */
  decorative?: boolean;
  className?: string;
  imgClassName?: string;
  style?: CSSProperties;
  imgStyle?: CSSProperties;
  /** Above-the-fold hero images: eager + high fetch priority. */
  priority?: boolean;
  draggable?: boolean;
}) {
  const m = mediaById(id);
  if (!m) return null;
  const set = (ext: string) => m.sizes.map((w: number) => `${stem(m)}-${w}.${ext} ${w}w`).join(", ");
  const fallback = `${stem(m)}-${m.sizes.includes(960) ? 960 : m.sizes[0]}.webp`;
  return (
    <picture className={className} style={style}>
      <source type="image/avif" srcSet={set("avif")} sizes={sizes} />
      <source type="image/webp" srcSet={set("webp")} sizes={sizes} />
      <img
        src={fallback}
        alt={decorative ? "" : (alt ?? m.alt)}
        width={m.width}
        height={m.height}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        fetchPriority={priority ? "high" : "auto"}
        draggable={draggable}
        className={imgClassName}
        style={{ backgroundImage: `url("${m.lqip}")`, backgroundSize: "cover", backgroundPosition: "center", backgroundColor: m.dominant, ...imgStyle }}
      />
    </picture>
  );
}

/**
 * Muted inline video (Pexels clips): plays only while in view and motion is allowed; otherwise its
 * poster frame. Decorative by default (aria-hidden); pass `label` when it carries meaning.
 */
export function InlineVideo({ id, className = "", style, label, sizes = "50vw", paused = false }: { id: string; className?: string; style?: CSSProperties; label?: string; sizes?: string; /** Drive from a section-level <PauseButton> (WCAG 2.2.2: loops run > 5 s). */ paused?: boolean }) {
  const m = mediaById(id);
  const ref = useRef<HTMLVideoElement>(null);
  const { reducedMotion } = useFx();
  useEffect(() => {
    const v = ref.current;
    if (!v || reducedMotion) return;
    if (paused) {
      v.pause();
      return;
    }
    const io = new IntersectionObserver(([e]) => (e?.isIntersecting ? void v.play().catch(() => {}) : v.pause()), { threshold: 0.15 });
    io.observe(v);
    return () => {
      io.disconnect();
      v.pause();
    };
  }, [reducedMotion, paused]);
  if (!m || m.kind !== "video") return null;
  if (reducedMotion) return <Photo id={id} sizes={sizes} className={className} style={style} imgClassName="h-full w-full object-cover" decorative={!label} alt={label} />;
  const poster = `${m.poster}-${m.sizes.includes(960) ? 960 : m.sizes[0]}.webp`;
  return (
    <video
      ref={ref}
      className={className}
      style={{ backgroundColor: m.dominant, ...style }}
      src={m.src}
      poster={poster}
      muted
      loop
      playsInline
      preload="metadata"
      disablePictureInPicture
      aria-hidden={label ? undefined : true}
      aria-label={label}
      tabIndex={-1}
    />
  );
}
