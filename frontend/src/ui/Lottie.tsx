/**
 * Lottie: a small decorative animation from /lottie/*.json (credits: docs/ANIMATION_CREDITS.md), drawn by
 * lottie-web's light SVG player (no expression eval, so it runs under the CSP's script-src 'self'). The player is
 * loaded on first use as its own chunk; the JSON is fetched same-origin (connect-src 'self').
 *
 *   <Lottie src={LOTTIE.offline} size={48} />          one-shot: plays once, rests on its last frame
 *   <Lottie src={LOTTIE.locating} size={36} loop />    loop: 10 s at most, then rests
 *
 * Always aria-hidden: the meaning is in visible text next to it. The box is a fixed square (no layout shift) and
 * stays empty if the player or the file fails to load. Reduced motion (OS or the in-app switch) draws one still
 * frame (the last for a one-shot, the middle for a loop) and never plays. Pauses while off-screen (a parked page
 * layer is hidden, so it pauses too) and is destroyed on unmount. `data-lottie` on the box says what it is doing:
 * loading · playing · paused · done · still · failed.
 */
import { useEffect, useRef } from "react";
import type { AnimationItem } from "lottie-web";
import { useReduceMotion } from "../app/preferences";
import { cx } from "./cx";

/** the trial animations (frontend/public/lottie) */
export const LOTTIE = {
  /** not wired yet: meant for the "finding your location" state of the rebuilt location picker, as a loop */
  locating: "/lottie/locating.json",
  noResults: "/lottie/no-results.json",
  allCaughtUp: "/lottie/all-caught-up.json",
  offline: "/lottie/offline.json",
} as const;

/** WCAG 2.2.2: nothing loops longer than this (the geolocation request times out at 10 s too) */
const MAX_LOOP_MS = 10_000;

type Player = typeof import("lottie-web/build/player/lottie_light").default;
let player: Promise<Player> | null = null;
const loadPlayer = () =>
  (player ??= import("lottie-web/build/player/lottie_light").then(
    (m) => m.default,
    (e: unknown) => { player = null; throw e; },
  ));

const files = new Map<string, Promise<string>>();
function loadFile(src: string) {
  let p = files.get(src);
  if (!p) {
    p = fetch(src, { credentials: "same-origin" }).then((r) => {
      if (!r.ok) throw new Error(`lottie ${r.status}`);
      return r.text();
    });
    p.catch(() => files.delete(src));
    files.set(src, p);
  }
  return p;
}

export interface LottieProps {
  /** a same-origin Lottie JSON (use LOTTIE.*) */
  src: string;
  /** loop until unmounted (10 s at most); default: play once */
  loop?: boolean;
  /** the square box, px */
  size: number;
  className?: string;
}

export function Lottie({ src, loop = false, size, className }: LottieProps) {
  const box = useRef<HTMLSpanElement>(null);
  const reduce = useReduceMotion();

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let anim: AnimationItem | null = null;
    let io: IntersectionObserver | null = null;
    let gone = false;
    const timers: number[] = [];
    const mark = (s: string) => { el.dataset.lottie = s; };
    mark("loading");

    Promise.all([loadPlayer(), loadFile(src)])
      .then(([lottie, text]) => {
        if (gone) return;
        const a = lottie.loadAnimation({
          container: el, renderer: "svg", loop, autoplay: false, animationData: JSON.parse(text) as unknown,
          rendererSettings: { preserveAspectRatio: "xMidYMid meet", focusable: false },
        });
        anim = a;
        const last = Math.max(0, a.totalFrames - 1);
        const rest = (frame: number, state: string) => { a.goToAndStop(frame, true); mark(state); };
        if (reduce) return rest(loop ? Math.round(last / 2) : last, "still");

        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          io?.disconnect();
          rest(last, "done");
        };
        a.addEventListener("complete", finish);
        if (loop) {
          // let the cycle that crosses the limit end on its own, and stop hard at the limit regardless
          const cycleMs = (a.totalFrames / a.frameRate) * 1000;
          timers.push(window.setTimeout(() => a.setLoop(false), Math.max(0, MAX_LOOP_MS - cycleMs)));
          timers.push(window.setTimeout(finish, MAX_LOOP_MS));
        }
        io = new IntersectionObserver(([e]) => {
          if (done) return;
          if (e?.isIntersecting) { a.play(); mark("playing"); }
          else { a.pause(); mark("paused"); }
        });
        io.observe(el);
      })
      .catch(() => { if (!gone) mark("failed"); });

    return () => {
      gone = true;
      io?.disconnect();
      timers.forEach((t) => window.clearTimeout(t));
      anim?.destroy();
      anim = null;
      el.replaceChildren();
    };
  }, [src, loop, reduce]);

  return <span ref={box} className={cx("uk-lottie", className)} aria-hidden="true" style={{ width: size, height: size }} />;
}
