/**
 * E03 Kitchen Reel Headline: Kind 50's video stills set inline in a display headline (REF-K4, with the
 * shared slot entrance of REF-K2). Three live windows sit between the words: steam over a stew, oil
 * spreading in a pan, a knife through an onion. Each window holds its still frame underneath and a
 * muted, looping, inline video on top at opacity 0. When a window is about half in view it pops in
 * (opacity 0 → 1, y 40 px → 0, scale 0.8 → 1, a ±3° swing into its resting tilt; 800 ms
 * cubic-bezier(0.22, 1, 0.36, 1), 100 ms stagger for windows entering together) and, in that same
 * frame, its video starts and swaps in instantly. Out of view: the window drops back (250 ms, same
 * curve) and its video pauses where it was. No scrubbing and no hover behaviour, like the reference.
 *
 * Section-level Pause control (loops run > 5 s). Reduced motion: no <video> at all, stills only, the
 * windows sit in their final state. Video windows are aria-hidden; the heading is the real sentence.
 */
import { CustomEase } from "gsap/CustomEase";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { HEADLINES } from "../../kit/copy";
import { useFx } from "../../kit/env";
import { gsap, ScrollTrigger, useGSAP } from "../../kit/gsap";
import { PauseButton, usePausable } from "../../kit/PauseButton";
import { Photo, photoUrl } from "../../kit/Photo";
import { useSlot } from "../../kit/slot";
import { mediaById, type MediaId } from "../../media/manifest";

gsap.registerPlugin(CustomEase);
/** The reference's authored entrance curve (WAAPI, REF-K2/K4). */
const EASE = CustomEase.create("e03-slot", "0.22,1,0.36,1");

interface Slot {
  id: MediaId;
  /** Width in em (height is always 0.85 em, the line box at 0.85 leading). */
  w: number;
  /** Resting tilt and the opposite swing it enters from (reference: ±3° → resting tilt). */
  tilt: number;
  from: number;
  /** object-position for the crop. */
  pos?: string;
}

const SLOTS: Slot[] = [
  { id: "steam-stew-pot", w: 1.16, tilt: -5, from: 3, pos: "50% 40%" },
  { id: "oil-pour-pan", w: 0.7, tilt: 4, from: -3, pos: "50% 55%" },
  { id: "knife-dicing-onion", w: 1.28, tilt: -2.2, from: 3, pos: "45% 50%" },
];

/** One window: still underneath, video on top (opacity 0 until it plays). */
function Window({ slot, rm }: { slot: Slot; rm: boolean }) {
  const m = mediaById(slot.id);
  if (!m || m.kind !== "video") return null;
  return (
    <span
      data-e03-slot
      aria-hidden="true"
      className="relative inline-block shrink-0 overflow-hidden rounded-[0.055em] bg-surface-2 align-middle"
      style={{ width: `${slot.w}em`, height: "0.85em", transform: `rotate(${slot.tilt}deg)` }}
    >
      {rm ? (
        <Photo id={slot.id} decorative sizes="30vw" className="absolute inset-0 block" imgClassName="h-full w-full object-cover" imgStyle={{ objectPosition: slot.pos }} />
      ) : (
        <>
          <img src={photoUrl(slot.id, 480)} alt="" decoding="async" className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: slot.pos, backgroundColor: m.dominant }} draggable={false} />
          <video
            data-e03-video
            src={m.src}
            muted
            loop
            playsInline
            preload="metadata"
            disablePictureInPicture
            disableRemotePlayback
            tabIndex={-1}
            className="absolute inset-0 h-full w-full object-cover"
            style={{ objectPosition: slot.pos, opacity: 0 }}
          />
        </>
      )}
    </span>
  );
}

export default function KitchenReelHeadline() {
  const { reducedMotion } = useFx();
  const { H } = useSlot();
  const titleId = useId();
  const root = useRef<HTMLElement>(null);
  const head = useRef<HTMLHeadingElement>(null);
  const { paused, toggle } = usePausable();
  const pausedRef = useRef(paused);
  const [fs, setFs] = useState<number | null>(null);

  // Fit the widest line to the column (display pairings differ a lot in width), capped at hero size.
  useLayoutEffect(() => {
    const h = head.current;
    if (!h) return;
    const fit = () => {
      const lines = [...h.querySelectorAll<HTMLElement>("[data-e03-line]")];
      const avail = h.parentElement!.clientWidth;
      const probe = 100;
      const prev = h.style.fontSize;
      h.style.fontSize = `${probe}px`;
      const widest = Math.max(...lines.map((l) => l.scrollWidth + (parseFloat(getComputedStyle(l).marginLeft) || 0)));
      const max = Math.min(176, window.innerWidth * 0.13);
      const size = Math.max(40, Math.min(max, (probe * avail) / Math.max(1, widest)));
      h.style.fontSize = prev;
      setFs(Math.floor(size));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(h.parentElement!);
    void document.fonts?.ready.then(fit);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (fs !== null) ScrollTrigger.refresh();
  }, [fs]);

  // Pause / play every window that is currently showing.
  useEffect(() => {
    pausedRef.current = paused;
    root.current?.querySelectorAll<HTMLElement>("[data-e03-slot][data-on]").forEach((s) => {
      const v = s.querySelector<HTMLVideoElement>("video");
      if (!v) return;
      if (paused) v.pause();
      else void v.play().catch(() => {});
    });
  }, [paused]);

  useGSAP(
    () => {
      if (reducedMotion) return;
      const els = gsap.utils.toArray<HTMLElement>("[data-e03-slot]");
      const conf = new Map(els.map((el, i) => [el, SLOTS[i]!]));
      gsap.set(els, { autoAlpha: 0, y: 40, scale: 0.8, rotation: (i) => SLOTS[i]!.from });
      const show = (batch: Element[]) => {
        const list = batch as HTMLElement[];
        list.forEach((el) => {
          el.setAttribute("data-on", "");
          const v = el.querySelector<HTMLVideoElement>("video");
          if (!v) return;
          v.style.opacity = "1"; // instant swap, masked by the entrance
          if (!pausedRef.current) void v.play().catch(() => {});
        });
        gsap.to(list, { autoAlpha: 1, y: 0, scale: 1, rotation: (_i, el: HTMLElement) => conf.get(el)!.tilt, duration: 0.8, ease: EASE, stagger: 0.1, overwrite: true });
      };
      const hide = (batch: Element[]) => {
        const list = batch as HTMLElement[];
        list.forEach((el) => {
          el.removeAttribute("data-on");
          el.querySelector<HTMLVideoElement>("video")?.pause();
        });
        gsap.to(list, { autoAlpha: 0, y: 40, scale: 0.8, rotation: (_i, el: HTMLElement) => conf.get(el)!.from, duration: 0.25, ease: EASE, overwrite: true });
      };
      ScrollTrigger.batch(els, { start: "center bottom", end: "bottom top", onEnter: show, onEnterBack: show, onLeave: hide, onLeaveBack: hide });
      return () => els.forEach((el) => el.querySelector<HTMLVideoElement>("video")?.pause());
    },
    { scope: root, dependencies: [reducedMotion], revertOnUpdate: true },
  );

  const [s0, s1, s2] = SLOTS;
  return (
    <section ref={root} aria-labelledby={titleId} className="relative overflow-x-clip bg-bg px-5 py-24 text-ink md:px-12 md:py-40">
      <div className="mx-auto max-w-[1600px]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="font-mono text-xs uppercase tracking-[0.08em] text-muted">What an inspector looks at</p>
          {!reducedMotion && <PauseButton paused={paused} onToggle={toggle} label="videos" />}
        </div>
        <div className="mt-10 md:mt-16">
          <H
            ref={head}
            id={titleId}
            className="fx-display"
            style={{ fontSize: fs ? `${fs}px` : "clamp(3.25rem, 11vw, 11rem)", lineHeight: 0.85, visibility: fs ? "visible" : "hidden" }}
          >
            <span data-e03-line className="flex w-max items-center gap-[0.12em]">
              <Window slot={s0!} rm={reducedMotion} />
              <span>Every</span>
            </span>{" "}
            <span data-e03-line className="ml-[0.9em] flex w-max items-center gap-[0.12em]">
              <span>kitchen</span>
              <Window slot={s1!} rm={reducedMotion} />
            </span>{" "}
            <span data-e03-line className="ml-[0.35em] flex w-max items-center gap-[0.12em]">
              <Window slot={s2!} rm={reducedMotion} />
              <span>on record.</span>
            </span>
          </H>
        </div>
        <div className="mt-12 grid gap-6 md:mt-16 md:grid-cols-12">
          <p className="max-w-[44ch] text-lg md:col-span-5 md:col-start-8 md:text-xl">{HEADLINES.promise}</p>
          <p className="font-mono text-xs uppercase tracking-[0.08em] text-muted md:col-span-5 md:col-start-8">Heat · knife work · a hot pan: the same checks on every visit</p>
        </div>
      </div>
    </section>
  );
}
