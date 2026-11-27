/**
 * The story behind the active card, opened the way Kind 50 opens a story: a curtain in the story's
 * ground colour with a convex leading edge sweeps across the page (left → right on landscape screens,
 * top → bottom on portrait ones), holds for a beat, then carries on off the far edge and uncovers the
 * story; the headline then builds word by word. Timings are the reference's (see geometry.ts CURTAIN).
 *
 * A native modal <dialog>: focus moves in (Close button), Escape or Close plays the curtain back over
 * the page and returns focus to whatever opened it. Reduced motion: no curtain, no word build.
 */
import { X } from "lucide-react";
import { CustomEase } from "gsap/CustomEase";
import { Fragment, useEffect, useId, useRef } from "react";
import { StatusBadge } from "../../../components/StatusBadge";
import { formatDate, STATUS_LABEL } from "../../../lib/format";
import { gsap } from "../../kit/gsap";
import { Photo } from "../../kit/Photo";
import { CURTAIN } from "./geometry";
import type { Story } from "./stories";

gsap.registerPlugin(CustomEase);
const EASE_D = CustomEase.create("e14-curtain-d", CURTAIN.easeDesktop);
const EASE_M = CustomEase.create("e14-curtain-m", CURTAIN.easeMobile);
/** The site's house curve, used by the reference's story headline build (600–750 ms per word). */
const EASE_WORD = CustomEase.create("e14-word", "0.22,1,0.36,1");

interface Props {
  story: Story | null;
  index: number;
  total: number;
  reducedMotion: boolean;
  onClosed: () => void;
}

export function StoryDialog({ story, index, total, reducedMotion, onClosed }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const curtain = useRef<HTMLDivElement>(null);
  const shape = useRef<SVGPathElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const tl = useRef<gsap.core.Timeline | null>(null);
  const closing = useRef(false);
  const titleId = useId();

  /** Sizes the curtain for the current viewport and returns the travel for each phase. */
  const layout = () => {
    const vw = window.innerWidth, vh = window.innerHeight;
    const portrait = vh > vw;
    const edge = portrait ? vw : vh;
    const b = Math.min(40, Math.max(22, edge * 0.032)); // sagitta of the curved edges (ref 20–38 px)
    const s = svg.current!, p = shape.current!, c = curtain.current!;
    if (portrait) {
      const H = vh + 2 * b;
      s.setAttribute("viewBox", `0 0 ${vw} ${H}`);
      p.setAttribute("d", `M0 ${b} Q${vw / 2} ${-b} ${vw} ${b} L${vw} ${vh + b} Q${vw / 2} ${vh + 3 * b} 0 ${vh + b} Z`);
      gsap.set(c, { width: vw, height: H, x: 0, y: -H });
      return { prop: "y" as const, from: -H, cover: -b, out: vh + b, dur: CURTAIN.coverMobile, ease: EASE_M };
    }
    const Wd = vw + 2 * b;
    s.setAttribute("viewBox", `0 0 ${Wd} ${vh}`);
    p.setAttribute("d", `M${b} 0 L${vw + b} 0 Q${vw + 3 * b} ${vh / 2} ${vw + b} ${vh} L${b} ${vh} Q${-b} ${vh / 2} ${b} 0 Z`);
    gsap.set(c, { width: Wd, height: vh, y: 0, x: -Wd });
    return { prop: "x" as const, from: -Wd, cover: -b, out: vw + b, dur: CURTAIN.coverDesktop, ease: EASE_D };
  };

  // Open whenever a story arrives.
  useEffect(() => {
    const d = dialog.current;
    if (!story || !d) return;
    closing.current = false;
    if (!d.open) d.showModal();
    const words = panel.current!.querySelectorAll<HTMLElement>("[data-e14-word]");
    tl.current?.kill();
    if (reducedMotion) {
      gsap.set(panel.current, { autoAlpha: 1 });
      gsap.set(curtain.current, { autoAlpha: 0 });
      closeBtn.current?.focus();
      return;
    }
    const m = layout();
    gsap.set(panel.current, { autoAlpha: 0 });
    gsap.set(curtain.current, { autoAlpha: 1 });
    gsap.set(words, { yPercent: 105 });
    const t = gsap.timeline();
    t.to(curtain.current, { [m.prop]: m.cover, duration: m.dur, ease: m.ease }, CURTAIN.delay)
      .add(() => {
        gsap.set(panel.current, { autoAlpha: 1 });
        panel.current!.scrollTop = 0;
        closeBtn.current?.focus({ preventScroll: true });
      })
      .to(curtain.current, { [m.prop]: m.out, duration: m.dur, ease: m.ease }, CURTAIN.revealAt)
      .to(words, { yPercent: 0, duration: 0.65, ease: EASE_WORD, stagger: 0.06 }, CURTAIN.revealAt + 0.06)
      .set(curtain.current, { autoAlpha: 0 });
    tl.current = t;
    return () => {
      t.kill();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [story, reducedMotion]);

  const finish = () => {
    const d = dialog.current;
    if (d?.open) d.close();
    closing.current = false;
    onClosed();
  };

  const close = () => {
    if (closing.current) return;
    closing.current = true;
    tl.current?.kill();
    if (reducedMotion) return finish();
    const m = layout();
    const t = gsap.timeline({ onComplete: finish });
    // Same curtain, no hold: cover the story, swap, uncover the page.
    t.to(curtain.current, { [m.prop]: m.cover, duration: m.dur, ease: m.ease })
      .set(panel.current, { autoAlpha: 0 })
      .to(curtain.current, { [m.prop]: m.out, duration: m.dur, ease: m.ease }, "+=0.08")
      .set(curtain.current, { autoAlpha: 0 });
    tl.current = t;
  };

  useEffect(
    () => () => {
      tl.current?.kill();
    },
    [],
  );

  const words = story ? story.line.split(" ") : [];
  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      className="fixed inset-0 m-0 h-[100dvh] max-h-none w-screen max-w-none overflow-hidden bg-transparent p-0 text-on-primary backdrop:bg-transparent"
    >
      {story && (
        <div
          ref={panel}
          data-lenis-prevent
          className="absolute inset-0 overflow-y-auto overscroll-contain bg-primary text-on-primary [&_:focus-visible]:outline-on-primary"
          style={{ visibility: reducedMotion ? "visible" : "hidden" }}
        >
          <div className="mx-auto grid min-h-full max-w-[1600px] grid-rows-[auto_1fr] px-5 pb-16 pt-5 md:px-12 md:pt-8">
            <div className="flex items-center justify-between gap-4">
              <p className="font-mono text-xs uppercase tracking-[0.08em]">
                Inspection story · {String(index + 1).padStart(2, "0")} / {total}
              </p>
              <button
                ref={closeBtn}
                type="button"
                onClick={close}
                className="inline-flex h-11 min-w-11 items-center gap-2 rounded-full border-2 border-current px-4 font-semibold"
              >
                <X aria-hidden="true" size={18} strokeWidth={2.5} />
                Close
              </button>
            </div>
            <div className="mt-8 grid items-start gap-8 md:mt-12 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-14">
              <Photo
                id={story.photo}
                sizes="(max-width: 767px) 90vw, 40vw"
                className="block aspect-[4/5] max-h-[72svh] w-full overflow-hidden rounded-[clamp(12px,1.4vw,22px)] md:order-none"
                imgClassName="h-full w-full object-cover"
              />
              <div className="md:pt-2">
                <h2 id={titleId} className="fx-display text-[clamp(2.5rem,6.2vw,6.25rem)]">
                  {words.map((w, i) => (
                    <Fragment key={i}>
                      <span className="inline-block overflow-hidden pb-[0.08em] align-top">
                        <span data-e14-word className="inline-block">
                          {w}
                        </span>
                      </span>
                      {i < words.length - 1 ? " " : null}
                    </Fragment>
                  ))}
                </h2>
                <p className="mt-6 text-xl font-semibold md:text-2xl">
                  {story.name} <span className="font-normal">· {story.neighborhood}</span>
                </p>
                <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-3">
                  <StatusBadge category={story.result} variant="large" />
                  <span className="font-mono text-sm uppercase tracking-[0.08em]">Inspected {formatDate(story.inspected)}</span>
                </div>
                <h3 className="mt-10 font-mono text-xs uppercase tracking-[0.08em]">What the inspector recorded</h3>
                {story.findings.length ? (
                  <ol className="mt-3 grid max-w-[62ch] gap-3">
                    {story.findings.map((f, i) => (
                      <li key={i} className="grid grid-cols-[6.5rem_1fr] gap-3 border-t border-current/30 pt-3">
                        <span className="font-mono text-xs uppercase tracking-[0.08em]">{f.severity}</span>
                        <span>
                          {f.text}
                          {f.fixed ? <span className="block text-sm font-semibold">Corrected during the visit</span> : null}
                        </span>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="mt-3 max-w-[62ch] border-t border-current/30 pt-3">No violations recorded on this visit.</p>
                )}
                <p className="mt-8 max-w-[62ch] text-lg">
                  <span className="font-semibold">{STATUS_LABEL[story.result]}.</span> {story.next}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
      <div ref={curtain} aria-hidden="true" className="pointer-events-none fixed left-0 top-0 text-primary" style={{ visibility: "hidden" }}>
        <svg ref={svg} className="block h-full w-full" preserveAspectRatio="none">
          <path ref={shape} fill="currentColor" />
        </svg>
      </div>
    </dialog>
  );
}
