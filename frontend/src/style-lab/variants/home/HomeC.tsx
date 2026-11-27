/** Home C · Neighborhood Postcard: T01 Lenis, T12 inset frame, T04 scroll-turned badge, T13 cursor label. */
import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { LocateFixed } from "lucide-react";
import { useRef, useState, type PointerEvent } from "react";
import { DataFooter } from "../../../components/DataFooter";
import { Logo } from "../../../components/Logo";
import { SmoothScroll } from "../../../components/SmoothScroll";
import { Reveal, Stagger, StaggerItem } from "../../../components/motion";
import { nearby } from "../../../mocks";
import { ResultCard, display, displayStyle, mono } from "../shared";

const HOODS = ["Fenway", "Back Bay", "Mission Hill", "Allston", "Dorchester", "Jamaica Plain", "South End", "Beacon Hill", "Seaport", "Brighton"];

/** Circular call to action; its ring of text turns with scroll (T04). */
function LocateBadge() {
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  const rotate = useTransform(scrollY, [0, 1200], [0, 220]);
  return (
    <a href="#hC-peek" className="group relative grid size-44 shrink-0 place-items-center rounded-full bg-accent text-on-accent transition-transform duration-200 active:scale-[0.97] md:size-52">
      <motion.svg viewBox="0 0 200 200" aria-hidden="true" className="absolute inset-0 h-full w-full" style={reduce ? undefined : { rotate }}>
        <defs>
          <path id="hC-ring" d="M100,100 m-78,0 a78,78 0 1,1 156,0 a78,78 0 1,1 -156,0" />
        </defs>
        <text fill="currentColor" fontSize="15" fontWeight="700" letterSpacing="3.2">
          <textPath href="#hC-ring">CHECK WHERE I AM · CHECK WHERE I AM · </textPath>
        </text>
      </motion.svg>
      <span className="relative flex flex-col items-center gap-1 text-sm font-semibold">
        <LocateFixed aria-hidden="true" size={30} />
        <span className="sr-only">Check where I am</span>
      </span>
    </a>
  );
}

/** T13: soft "View" label trailing the pointer over cards. Fine pointers only; native cursor kept. */
function useCursorLabel() {
  const reduce = useReducedMotion();
  const fine = typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 500, damping: 40 });
  const sy = useSpring(y, { stiffness: 500, damping: 40 });
  const [on, setOn] = useState(false);
  const enabled = fine && !reduce;
  const handlers = enabled
    ? {
        onPointerMove: (e: PointerEvent) => {
          x.set(e.clientX);
          y.set(e.clientY);
        },
        onPointerEnter: () => setOn(true),
        onPointerLeave: () => setOn(false),
      }
    : {};
  const label = enabled ? (
    <motion.div aria-hidden="true" className="pointer-events-none fixed left-0 top-0 z-[800] -ml-9 -mt-9 grid size-18 place-items-center rounded-full bg-ink text-sm font-semibold text-bg" style={{ x: sx, y: sy }} animate={{ scale: on ? 1 : 0, opacity: on ? 1 : 0 }} transition={{ duration: 0.2 }}>
      View
    </motion.div>
  ) : null;
  return { handlers, label };
}

export default function HomeC() {
  const peek = useRef<HTMLElement>(null);
  const cursor = useCursorLabel();
  return (
    <SmoothScroll>
      <div className="min-h-dvh bg-surface-2 p-0 sm:p-2.5">
        <a href="#main" className="skip-link">Skip to content</a>
        <div className="overflow-clip bg-bg sm:rounded-2xl sm:border sm:border-line">
          <header className="flex h-16 items-center justify-between px-5 md:px-10">
            <a href="#main" aria-label="SafePlate Boston home" className="rounded-md"><Logo /></a>
            <p className={`${mono} hidden text-muted md:block`}>Postcards from your block · Nov 2026</p>
            <nav aria-label="Main">
              <a href="#main" className="inline-flex h-11 items-center rounded-full border-2 border-line-strong px-4 text-sm font-semibold">Sign in</a>
            </nav>
          </header>
          <main id="main" tabIndex={-1} className="outline-none">
            <section className="px-5 pb-16 pt-10 md:px-10 md:pt-16">
              <div className="mx-auto flex max-w-6xl flex-col items-start gap-10 md:flex-row md:items-end md:justify-between">
                <Reveal>
                  <p className={`${mono} text-muted`}>Restaurant inspections · Boston, MA</p>
                  <h1 className={`${display} mt-4 text-[clamp(3rem,9vw,8.5rem)] leading-[0.9]`} style={displayStyle}>
                    Your block,<br /><span className="italic">inspected.</span>
                  </h1>
                  <p className="mt-6 max-w-md text-lg text-muted">Pass, Conditional, or Fail, with the date it happened and what the inspector found.</p>
                </Reveal>
                <LocateBadge />
              </div>
              <nav aria-label="Neighborhoods" className="mx-auto mt-12 max-w-6xl">
                <ul className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-2 md:mx-0 md:flex-wrap md:px-0" data-lenis-prevent>
                  {HOODS.map((h) => (
                    <li key={h} className="shrink-0">
                      <a href="#hC-peek" className="inline-flex h-11 items-center rounded-full border-2 border-line-strong bg-surface px-4 text-sm font-semibold transition-transform duration-200 [@media(hover:hover)]:hover:-translate-y-0.5">{h}</a>
                    </li>
                  ))}
                </ul>
              </nav>
            </section>

            <section ref={peek} id="hC-peek" aria-labelledby="hC-near" className="scroll-mt-6 bg-surface px-5 py-20 md:px-10">
              <div className="mx-auto max-w-6xl">
                <h2 id="hC-near" className={`${display} text-4xl md:text-6xl`} style={displayStyle}>Postcards from nearby</h2>
                <p className="mt-2 text-muted">From Huntington Ave (demo location), nearest first.</p>
                <div {...cursor.handlers}>
                  <Stagger as="ul" className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Nearby restaurants">
                    {nearby.slice(0, 6).map((e, i) => (
                      <StaggerItem as="li" key={e.licenseNo} className={i % 3 === 1 ? "lg:translate-y-8" : ""}>
                        <ResultCard e={e} className="min-h-44" />
                      </StaggerItem>
                    ))}
                  </Stagger>
                </div>
              </div>
            </section>

            <section aria-labelledby="hC-why" className="px-5 py-20 md:px-10">
              <div className="mx-auto max-w-6xl">
                <h2 id="hC-why" className="sr-only">Why SafePlate</h2>
                <ul className="grid gap-4 md:grid-cols-3">
                  {[
                    ["Every result is dated", "No mystery grades: each badge shows when the inspection happened."],
                    ["A risk score you can read", "Our 0–100 estimate, with exactly how we calculate it."],
                    ["Alerts when it matters", "Follow a place and hear about it if an inspection fails."],
                  ].map(([t, d], i) => (
                    <Reveal as="li" key={t} delay={i * 0.08} className="rounded-3xl border border-line p-6">
                      <h3 className={`${display} text-2xl`} style={displayStyle}>{t}</h3>
                      <p className="mt-2 text-muted">{d}</p>
                    </Reveal>
                  ))}
                </ul>
              </div>
            </section>
          </main>
          <DataFooter />
        </div>
        {cursor.label}
      </div>
    </SmoothScroll>
  );
}
