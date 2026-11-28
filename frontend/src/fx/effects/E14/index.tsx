/**
 * E14 Inspection Wheel: Kind 50's draggable story wheel (REF-K3), rebuilt for SafePlate.
 *
 * A huge ring of 16 arched cards (annular sectors) turns about a pivot far below the fold, so only its
 * crown shows. Drag or swipe turns it 1:1 at 0.9/R rad per px; release always advances at least one
 * story in the drag direction and fast flicks carry further, then it settles on a slot with
 * easeOutCubic (≈410 ms per step, longer for longer throws). At rest the top card grows ×1.32 and
 * pushes its neighbours apart; any press collapses that growth (τ 75 ms) and it returns after the
 * settle. Twenty stories are recycled through the 16 slots: a card's story only changes while it is
 * at the back of the ring, out of sight. Activating the top card opens its story behind a curved
 * curtain (StoryDialog). Keyboard: the wheel is a focusable carousel group (← → Home End, Enter),
 * plus visible Previous / Next buttons. Reduced motion: the same composition, instant steps.
 *
 * Structure mirrors the reference so traces compare channel for channel: a seam element carries the
 * residual rotation (re-based by one slot each time it passes ±11.25° while dragging, and at rest),
 * and each card is rotate(a) translateY(−r) scale(s) about the pivot.
 */
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Draggable } from "gsap/Draggable";
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { StatusBadge } from "../../../components/StatusBadge";
import { formatDate, STATUS_LABEL } from "../../../lib/format";
import { useFx } from "../../kit/env";
import { gsap, useGSAP } from "../../kit/gsap";
import { Photo } from "../../kit/Photo";
import { useSlot } from "../../kit/slot";
import { CursorPill, type PillHandle, type PillMode } from "./CursorPill";
import { DRAG_GAIN, ENLARGE_TAU, flickSlots, GAP_G, GAP_S, GROW, PUSH, settleSeconds, SLOT_DEG, SLOTS, wheelGeom, wrapIndex, type WheelGeom } from "./geometry";
import { STORIES } from "./stories";
import { StoryDialog } from "./StoryDialog";

gsap.registerPlugin(Draggable);

const N = STORIES.length;
const SLOT_IDS = Array.from({ length: SLOTS }, (_, s) => s);
const RAD = Math.PI / 180;
/** Signed slot offset in [−8, 7]. */
const wrapSlots = (x: number) => {
  const m = ((x % SLOTS) + SLOTS) % SLOTS;
  return m >= SLOTS / 2 ? m - SLOTS : m;
};

interface Engine {
  /** Ring rotation in degrees (continuous). Story position p = −rot / 22.5. */
  rot: number;
  /** Integer re-basing offset: seam = rot + base · 22.5. */
  base: number;
  /** Active growth 0..1 and its target. */
  f: number;
  fTarget: number;
  /** Story position at the last rest (integer, unbounded). */
  committed: number;
  /** Target of the running settle (integer) or null. */
  target: number | null;
  dragging: boolean;
  pressed: boolean;
  startRot: number;
  lastDx: number;
  samples: { t: number; x: number }[];
  lastT: number;
  running: boolean;
}

export default function InspectionWheel() {
  const { reducedMotion, isMobile, canHover } = useFx();
  const { H } = useSlot();
  const uid = useId();
  const titleId = `${uid}-title`;
  const helpId = `${uid}-help`;

  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const seam = useRef<HTMLDivElement>(null);
  const anchors = useRef<(HTMLDivElement | null)[]>([]);
  const pill = useRef<PillHandle>(null);
  const geomRef = useRef<WheelGeom | null>(null);
  const eng = useRef<Engine>({ rot: 0, base: 0, f: 1, fTarget: 1, committed: 0, target: null, dragging: false, pressed: false, startRot: 0, lastDx: 0, samples: [], lastT: 0, running: false });
  const settleTween = useRef<gsap.core.Tween | null>(null);
  const restCall = useRef<gsap.core.Tween | null>(null);
  const hitCall = useRef<gsap.core.Tween | null>(null);
  /** Last mouse position over the stage (client px), null when the mouse is elsewhere. */
  const lastPointer = useRef<{ x: number; y: number } | null>(null);

  const [geom, setGeom] = useState<WheelGeom | null>(null);
  /** Nearest story position (integer, unbounded): drives the caption and which story each card shows. */
  const [centerP, setCenterP] = useState(0);
  const [restP, setRestP] = useState(0);
  const [dragging, setDragging] = useState(false);
  /** A settle is running (the pill stays a drag handle until the ring is at rest). */
  const [moving, setMoving] = useState(false);
  const [hoverSlot, setHoverSlot] = useState<number | null>(null);
  const [pillMode, setPillMode] = useState<PillMode>("off");
  const [open, setOpen] = useState<number | null>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const centerRef = useRef(0);

  // ── Layout ──────────────────────────────────────────────────────────────────────────────────────
  useLayoutEffect(() => {
    const el = section.current;
    if (!el) return;
    const measure = () => {
      const g = wheelGeom(el.clientWidth);
      geomRef.current = g;
      setGeom(g);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // ── Rendering (imperative, transform only) ──────────────────────────────────────────────────────
  const render = useCallback(() => {
    const g = geomRef.current, e = eng.current;
    if (!g || !seam.current) return;
    const p = -e.rot / SLOT_DEG;
    if (e.dragging || Math.abs(p - e.base) > 2) e.base = Math.round(p);
    const seamDeg = e.rot + e.base * SLOT_DEG;
    seam.current.style.transform = `rotate(${seamDeg.toFixed(3)}deg)`;
    const spread = ((g.W * e.f) / g.R) / RAD; // degrees per unit of (G + S·|k|)
    for (let s = 0; s < SLOTS; s++) {
      const a = anchors.current[s];
      if (!a) continue;
      const k = wrapSlots(s - e.base);
      const kA = wrapSlots(s - e.committed);
      let ang = k * SLOT_DEG;
      let r = g.R, sc = 1;
      if (kA === 0) {
        r += PUSH * g.W * e.f;
        sc += GROW * e.f;
      } else ang += Math.sign(kA) * (GAP_G + GAP_S * Math.abs(kA)) * spread;
      a.style.transform = `rotate(${ang.toFixed(3)}deg) translateY(${(-r).toFixed(2)}px) scale(${sc.toFixed(4)})`;
    }
    const c = Math.round(p);
    if (c !== centerRef.current) {
      centerRef.current = c;
      setCenterP(c);
    }
  }, []);

  const tick = useCallback(() => {
    const e = eng.current;
    const now = performance.now();
    const dt = Math.min(50, now - (e.lastT || now));
    e.lastT = now;
    if (e.f !== e.fTarget) {
      e.f += (e.fTarget - e.f) * (1 - Math.exp(-dt / ENLARGE_TAU));
      if (Math.abs(e.fTarget - e.f) < 0.002) e.f = e.fTarget;
    }
    render();
    if (!e.dragging && !e.pressed && e.target === null && e.f === e.fTarget) {
      gsap.ticker.remove(tick);
      e.running = false;
    }
  }, [render]);

  const wake = useCallback(() => {
    const e = eng.current;
    if (e.running) return;
    e.running = true;
    e.lastT = performance.now();
    gsap.ticker.add(tick);
  }, [tick]);

  useLayoutEffect(() => {
    render();
  }, [geom, render]);

  // ── Motion: settle, step, rest ─────────────────────────────────────────────────────────────────
  const hitTest = useCallback(() => {
    const p = lastPointer.current;
    if (!p) return;
    const card = document.elementFromPoint(p.x, p.y)?.closest("[data-e14-slot]");
    setHoverSlot(card ? Number(card.getAttribute("data-e14-slot")) : null);
  }, []);

  const rest = useCallback(() => {
    const e = eng.current;
    e.target = null;
    e.committed = Math.round(-e.rot / SLOT_DEG);
    e.rot = -e.committed * SLOT_DEG;
    e.base = e.committed;
    setRestP(e.committed);
    setMoving(false);
    restCall.current?.kill();
    hitCall.current?.kill();
    // The cards moved under a still pointer: re-read which card it is over (the pill reopens over the
    // new active card ≈100–350 ms after rest in the reference; we look once the growth is mostly back).
    if (lastPointer.current) hitCall.current = gsap.delayedCall(0.1, hitTest);
    if (reducedMotion) {
      e.f = e.fTarget = 1;
      render();
      return;
    }
    // Growth returns ≈ one frame after the ring comes to rest (reference: 20–30 ms).
    restCall.current = gsap.delayedCall(0.02, () => {
      if (!e.pressed && e.target === null) {
        e.fTarget = 1;
        wake();
      }
    });
    wake();
  }, [reducedMotion, render, wake, hitTest]);

  const settleTo = useCallback(
    (target: number) => {
      const e = eng.current;
      settleTween.current?.kill();
      restCall.current?.kill();
      e.target = target;
      const dist = Math.abs(target + e.rot / SLOT_DEG);
      if (reducedMotion || dist < 1e-4) {
        e.rot = -target * SLOT_DEG;
        rest();
        return;
      }
      e.fTarget = 0;
      setMoving(true);
      wake();
      settleTween.current = gsap.to(e, { rot: -target * SLOT_DEG, duration: settleSeconds(dist), ease: "power3.out", onComplete: rest });
    },
    [reducedMotion, rest, wake],
  );

  /**
   * Keys: one story per press, no queueing (a press during a settle restarts toward the same target,
   * as the reference). Buttons queue (`queue`): each click is one more story, up to three ahead.
   */
  const step = useCallback(
    (dir: 1 | -1, queue = false) => {
      const e = eng.current;
      let t = e.committed + dir;
      if (e.target !== null) {
        if (queue) t = Math.abs(e.target + dir - e.committed) > 3 ? e.target : e.target + dir;
        else t = Math.sign(e.target - e.committed) === dir ? e.target : e.target + dir;
      }
      settleTo(t);
    },
    [settleTo],
  );

  const goToStory = useCallback(
    (story: number) => {
      const e = eng.current;
      const from = e.target ?? e.committed;
      let d = wrapIndex(story - wrapIndex(from, N), N);
      if (d > N / 2) d -= N;
      settleTo(from + d);
    },
    [settleTo],
  );

  const openStory = useCallback((story: number, from: HTMLElement | null) => {
    returnFocus.current = from ?? stage.current;
    setPillMode("off");
    setOpen(story);
  }, []);

  // ── Input: Draggable (mouse + touch), clicks ────────────────────────────────────────────────────
  useGSAP(
    (_ctx, contextSafe) => {
      const st = stage.current;
      if (!st || !contextSafe) return;
      const proxy = document.createElement("div");
      const e = eng.current;
      // contextSafe() rebinds `this`, so callbacks read the instance through this closure.
      let d: Draggable | undefined;
      [d] = Draggable.create(proxy, {
        trigger: st,
        type: "x",
        minimumMovement: 4,
        dragClickables: false,
        allowContextMenu: true,
        cursor: "grab",
        activeCursor: "grabbing",
        onPress: contextSafe(() => {
          settleTween.current?.kill();
          restCall.current?.kill();
          e.pressed = true;
          e.startRot = e.rot;
          e.lastDx = 0;
          e.samples = [{ t: performance.now(), x: d!.x }];
          if (!reducedMotion) e.fTarget = 0;
          pill.current?.press(true);
          wake();
        }),
        onDragStart: contextSafe(() => {
          e.dragging = true;
          setDragging(true);
        }),
        onDrag: contextSafe(() => {
          const g = geomRef.current;
          if (!g) return;
          const dx = d!.x - d!.startX;
          e.rot = e.startRot + ((DRAG_GAIN * dx) / g.R) / RAD;
          if (d!.deltaX) e.lastDx = d!.deltaX;
          const now = performance.now();
          e.samples.push({ t: now, x: d!.x });
          while (e.samples.length > 2 && now - e.samples[0]!.t > 100) e.samples.shift();
        }),
        onDragEnd: contextSafe(() => {
          e.dragging = false;
          e.pressed = false;
          setDragging(false);
          pill.current?.press(false);
          const now = performance.now();
          const recent = e.samples.filter((s) => now - s.t <= 100);
          const a = recent[0], b = recent[recent.length - 1];
          const v = a && b && b.t - a.t >= 12 && now - b.t < 80 ? (b.x - a.x) / (b.t - a.t) : 0; // px/ms
          const dir = -Math.sign(e.lastDx || d!.x - d!.startX) as -1 | 0 | 1; // story direction
          const p = -e.rot / SLOT_DEG;
          if (!dir) return settleTo(Math.round(p));
          // Reduced motion: no inertia, release always lands on the next story (as the reference).
          const extra = !reducedMotion && -Math.sign(v) === dir ? flickSlots(v) : 0;
          const proj = p + dir * extra;
          let t = dir > 0 ? Math.ceil(proj - 1e-6) : Math.floor(proj + 1e-6);
          if (t === e.committed) t += dir;
          settleTo(t);
        }),
        onRelease: contextSafe(() => {
          if (e.dragging) return; // onDragEnd (dispatched right after) settles
          e.pressed = false;
          pill.current?.press(false);
          // A press that caught the ring mid-settle and let go without dragging: finish that settle.
          if (e.target !== null) settleTo(e.target);
          else if (!reducedMotion) {
            e.fTarget = 1;
            wake();
          }
        }),
        onClick: contextSafe(() => {
          const card = (d!.pointerEvent?.target as Element | null)?.closest?.("[data-e14-slot]");
          if (!card) return;
          const s = Number(card.getAttribute("data-e14-slot"));
          const pc = Math.round(-e.rot / SLOT_DEG);
          const ps = pc + wrapSlots(s - pc);
          if (ps === e.committed && e.target === null) openStory(wrapIndex(ps, N), st);
          else settleTo(ps);
        }),
      });
      return () => {
        d?.kill();
      };
    },
    { scope: section, dependencies: [reducedMotion, settleTo, wake, openStory], revertOnUpdate: true },
  );

  // Kill tweens on unmount.
  useEffect(
    () => () => {
      settleTween.current?.kill();
      restCall.current?.kill();
      hitCall.current?.kill();
      gsap.ticker.remove(tick);
    },
    [tick],
  );

  const onKeyDown = (ev: React.KeyboardEvent) => {
    if (ev.key === "ArrowRight") step(1);
    else if (ev.key === "ArrowLeft") step(-1);
    else if (ev.key === "Home") goToStory(0);
    else if (ev.key === "End") goToStory(N - 1);
    else if (ev.key === "Enter" || ev.key === " ") {
      if (eng.current.target !== null) return;
      openStory(wrapIndex(eng.current.committed, N), stage.current);
    } else return;
    ev.preventDefault();
  };

  // ── Pointer decoration (fine pointers only) ─────────────────────────────────────────────────────
  const fancy = canHover && !reducedMotion && !isMobile;
  const activeSlot = wrapIndex(restP, SLOTS);
  const overActive = hoverSlot !== null && hoverSlot === activeSlot && !dragging && !moving && open === null;
  useEffect(() => {
    if (!fancy) return setPillMode("off");
    setPillMode((m) => (m === "off" ? m : overActive ? "open" : "drag"));
  }, [overActive, fancy]);

  const onPointerMove = (ev: React.PointerEvent) => {
    if (ev.pointerType !== "mouse") return;
    lastPointer.current = { x: ev.clientX, y: ev.clientY };
    if (!fancy) return;
    const r = stage.current!.getBoundingClientRect();
    pill.current?.move(ev.clientX - r.left, ev.clientY - r.top);
    if (pillMode === "off" && open === null) setPillMode(overActive ? "open" : "drag");
  };

  // ── Derived content ─────────────────────────────────────────────────────────────────────────────
  const centerStory = STORIES[wrapIndex(centerP, N)]!;
  const restStory = STORIES[wrapIndex(restP, N)]!;
  const slotStory = useMemo(() => SLOT_IDS.map((s) => wrapIndex(centerP + wrapSlots(s - centerP), N)), [centerP]);
  const live = `Story ${wrapIndex(restP, N) + 1} of ${N}: ${restStory.name}. ${STATUS_LABEL[restStory.result]}, inspected ${formatDate(restStory.inspected)}. ${restStory.line}.`;
  const hint = isMobile || !canHover ? "Swipe to turn the wheel" : "Drag to turn the wheel";
  const capGap = isMobile ? 132 : Math.min(140, Math.max(96, (geom?.vw ?? 1440) * 0.086));
  const counter = `${String(wrapIndex(centerP, N) + 1).padStart(2, "0")} / ${N}`;
  /** The status + date sticker keeps its share of the card on small cards (phones). */
  const stickerScale = Math.min(1, Math.max(0.74, (geom?.W ?? 377) / 377)).toFixed(3);

  return (
    <section ref={section} aria-labelledby={titleId} className="relative overflow-x-clip bg-bg pt-24 text-ink md:pt-36">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-end justify-between gap-x-10 gap-y-6 px-5 md:px-12">
        <div className="max-w-3xl">
          <p className="font-mono text-xs uppercase tracking-[0.08em] text-muted">Recent inspections · the wheel</p>
          <H id={titleId} className="fx-display mt-4 text-[clamp(2.5rem,6.5vw,6.5rem)]">
            Every visit has a story
          </H>
        </div>
        <div className="flex items-center gap-3">
          <p className="mr-2 font-mono text-xs uppercase tracking-[0.08em] text-muted tabular" aria-hidden="true">
            {counter}
          </p>
          <button type="button" onClick={() => step(-1, true)} aria-label="Previous story" className="grid h-12 w-12 place-items-center rounded-full border border-line-strong text-ink hover:bg-surface-2">
            <ArrowLeft aria-hidden="true" size={20} strokeWidth={2.25} />
          </button>
          <button type="button" onClick={() => step(1, true)} aria-label="Next story" className="grid h-12 w-12 place-items-center rounded-full border border-line-strong text-ink hover:bg-surface-2">
            <ArrowRight aria-hidden="true" size={20} strokeWidth={2.25} />
          </button>
        </div>
      </div>

      <div className="relative mt-6 md:mt-10">
        {/* The ring: a focusable carousel group; cards are decoration, the caption carries the content. */}
        <div
          ref={stage}
          tabIndex={0}
          role="group"
          aria-roledescription="carousel"
          aria-label="Inspection stories"
          aria-describedby={helpId}
          onKeyDown={onKeyDown}
          onPointerMove={onPointerMove}
          onPointerLeave={() => {
            lastPointer.current = null;
            setPillMode("off");
          }}
          data-e14-stage
          className="absolute inset-0 touch-pan-y select-none overflow-hidden outline-offset-[-3px]"
        >
          {geom && (
            <>
              <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full overflow-visible text-ink">
                <defs>
                  <path id={`${uid}-arc`} d={geom.hintArc} />
                </defs>
                <text fontSize={geom.hintSize} fontWeight={700} fill="currentColor" className="font-display">
                  <textPath href={`#${uid}-arc`} startOffset="50%" textAnchor="middle">
                    {hint}
                  </textPath>
                </text>
              </svg>
              <div className="absolute h-0 w-0" style={{ left: geom.cx, top: geom.cy }}>
                <div ref={seam} data-e14-seam className="absolute left-0 top-0 h-0 w-0">
                  {SLOT_IDS.map((s) => {
                    const story = STORIES[slotStory[s]!]!;
                    const zoom = fancy && overActive && s === activeSlot;
                    return (
                      <div key={s} ref={(n) => void (anchors.current[s] = n)} data-e14-card={s} className="absolute left-0 top-0 h-0 w-0" style={{ willChange: "transform" }} aria-hidden="true">
                        <div
                          data-e14-slot={s}
                          onPointerEnter={() => setHoverSlot(s)}
                          onPointerLeave={() => setHoverSlot((h) => (h === s ? null : h))}
                          className="absolute overflow-hidden bg-surface-2"
                          style={{
                            left: geom.box.x,
                            top: geom.box.y,
                            width: geom.box.w,
                            height: geom.box.h,
                            clipPath: `path("${geom.path}")`,
                            // The active card opens its story on click: say so with the native pointer.
                            cursor: s === activeSlot && !dragging && !moving ? "pointer" : undefined,
                          }}
                        >
                          <Photo
                            id={story.photo}
                            decorative
                            sizes={`${Math.round(geom.W * 1.4)}px`}
                            className="absolute inset-[-4%] block"
                            imgClassName="h-full w-full object-cover"
                            imgStyle={{ transform: zoom ? "scale(1.1)" : "scale(1)", transition: reducedMotion ? "none" : "transform 450ms cubic-bezier(0.22, 1, 0.36, 1)" }}
                          />
                          <span
                            className="absolute flex flex-col items-start gap-1"
                            style={{ left: "13%", top: "15%", transformOrigin: "0 0", transform: `rotate(-4deg) scale(${stickerScale})` }}
                          >
                            <StatusBadge category={story.result} variant="plain" />
                            <span className="rounded-full bg-bg px-2 py-0.5 font-mono text-[0.6875rem] uppercase tracking-[0.06em] text-ink">{formatDate(story.inspected)}</span>
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
              {fancy && <CursorPill ref={pill} mode={pillMode} />}
            </>
          )}
        </div>

        {/* Caption inside the ring's hole (updates the moment a new card reaches the top). */}
        <div className="pointer-events-none relative z-10 px-5 pb-20 text-center md:pb-28" style={{ paddingTop: geom ? geom.cardBottom + capGap : "100vh" }}>
          <div className="mx-auto max-w-[34rem]">
            <p className="text-[clamp(1.125rem,1.6vw,1.45rem)] font-bold">{centerStory.name}</p>
            <p className="mx-auto mt-2 max-w-[24ch] text-[clamp(1.4rem,2.1vw,1.9rem)] leading-[1.12]">{centerStory.line}</p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-2">
              <StatusBadge category={centerStory.result} />
              <span className="font-mono text-xs uppercase tracking-[0.08em] text-muted">
                {centerStory.neighborhood} · Inspected {formatDate(centerStory.inspected)}
              </span>
            </div>
            <button
              type="button"
              onClick={(ev) => openStory(wrapIndex(centerP, N), ev.currentTarget)}
              className="pointer-events-auto mt-6 inline-flex h-12 items-center rounded-full border border-ink px-6 font-semibold hover:bg-surface-2"
            >
              Read the story
            </button>
          </div>
        </div>
        <p id={helpId} className="sr-only">
          Turn the wheel with the left and right arrow keys, Home and End, or the Previous and Next story buttons. Press Enter to read the story.
        </p>
        <p className="sr-only" aria-live="polite" aria-atomic="true">
          {live}
        </p>
      </div>

      <StoryDialog
        story={open === null ? null : STORIES[open]!}
        index={open ?? 0}
        total={N}
        reducedMotion={reducedMotion}
        onClosed={() => {
          setOpen(null);
          const f = returnFocus.current;
          if (f && document.contains(f)) f.focus({ preventScroll: true });
        }}
      />
    </section>
  );
}
