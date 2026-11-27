/** Home A · Editorial Calm: T01 Lenis, T03 word reveal, T04 scroll-scrubbed illustration, T11 stepper. */
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { ArrowRight, LocateFixed } from "lucide-react";
import { useRef } from "react";
import { PreviewShell } from "../../../components/PreviewShell";
import { SmoothScroll } from "../../../components/SmoothScroll";
import { Reveal, SplitHeadline, Stagger, StaggerItem } from "../../../components/motion";
import { ease } from "../../../design/motion";
import { nearby } from "../../../mocks";
import { ResultCard, display, displayStyle, mono } from "../shared";

/** Original illustration: a plate whose rim is a street grid, with result pins. */
function PlateMap() {
  return (
    <svg viewBox="0 0 400 400" aria-hidden="true" className="h-auto w-full">
      <defs>
        <clipPath id="hA-plate"><circle cx="200" cy="200" r="138" /></clipPath>
      </defs>
      <circle cx="200" cy="200" r="186" fill="var(--sp-surface)" stroke="var(--sp-borderStrong)" strokeWidth="2" />
      <circle cx="200" cy="200" r="150" fill="none" stroke="var(--sp-border)" strokeWidth="2" />
      <g clipPath="url(#hA-plate)" stroke="var(--sp-border)" strokeWidth="6">
        <rect x="40" y="40" width="320" height="320" fill="var(--sp-surface2)" stroke="none" />
        {[90, 150, 210, 270, 330].map((x) => <line key={"v" + x} x1={x} y1="40" x2={x - 30} y2="360" />)}
        {[100, 170, 240, 310].map((y) => <line key={"h" + y} x1="40" y1={y} x2="360" y2={y + 20} />)}
        <path d="M40 300 C 140 250, 220 330, 360 210" fill="none" stroke="var(--sp-secondary)" strokeWidth="18" opacity=".7" />
      </g>
      <g>
        <circle cx="168" cy="150" r="13" fill="var(--sp-pass)" stroke="var(--sp-surface)" strokeWidth="4" />
        <path d="M262 214 l14 25 h-28z" fill="var(--sp-cond)" stroke="var(--sp-surface)" strokeWidth="4" strokeLinejoin="round" />
        <circle cx="214" cy="272" r="13" fill="var(--sp-pass)" stroke="var(--sp-surface)" strokeWidth="4" />
        <circle cx="200" cy="200" r="9" fill="var(--sp-focus)" stroke="var(--sp-surface)" strokeWidth="4" />
      </g>
    </svg>
  );
}

const STEPS = [
  { t: "The city inspects", d: "Boston's health inspectors visit every licensed kitchen and record each violation with a severity." },
  { t: "We read the record", d: "SafePlate groups each visit, sorts violations by severity, and keeps every result's date attached." },
  { t: "You get a clear answer", d: "Pass, Conditional, or Fail with an icon and a label, plus our 0–100 risk estimate and how we got it." },
];

function Stepper() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 70%", "end 60%"] });
  const scaleX = useTransform(scrollYProgress, [0, 1], [0, 1]);
  return (
    <section ref={ref} aria-labelledby="hA-steps" className="mx-auto max-w-6xl px-5 py-24 md:px-10 md:py-32">
      <p className={`${mono} text-muted`}>How a result is built</p>
      <h2 id="hA-steps" className={`${display} mt-3 max-w-2xl text-4xl leading-tight md:text-5xl`} style={displayStyle}>
        From an inspector's clipboard to your phone, in three steps.
      </h2>
      <div className="sticky top-20 z-10 mt-10 hidden bg-bg py-3 md:block" aria-hidden="true">
        <div className="h-px w-full bg-line" />
        <motion.div className="-mt-px h-0.5 w-full origin-left bg-primary" style={{ scaleX: reduce ? 1 : scaleX }} />
      </div>
      <ol className="mt-6 grid gap-6 md:grid-cols-3 md:gap-10">
        {STEPS.map((s, i) => (
          <Reveal as="li" key={s.t} delay={i * 0.1} className="rounded-3xl border border-line bg-surface p-6 md:p-8">
            <p className={`${mono} text-muted`}>
              <span className="tabular">{i + 1}</span> / 3
            </p>
            <h3 className="mt-6 text-2xl font-semibold">{s.t}</h3>
            <p className="mt-2 text-muted">{s.d}</p>
          </Reveal>
        ))}
      </ol>
    </section>
  );
}

export default function HomeA() {
  const hero = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: hero, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["0vh", "-12vh"]);
  const scale = useTransform(scrollYProgress, [0, 1], [1, 1.08]);
  const rotate = useTransform(scrollYProgress, [0, 1], [0, 8]);

  return (
    <SmoothScroll>
      <PreviewShell>
        <section ref={hero} className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-16 pt-12 md:grid-cols-[1.25fr_1fr] md:px-10 md:pb-24 md:pt-20">
          <div>
            <p className={`${mono} text-muted`}>Boston restaurant inspections, explained</p>
            <SplitHeadline
              text="Know what's on the plate before you sit down."
              italic={["before"]}
              className={`${display} mt-4 text-[clamp(2.75rem,7vw,6.5rem)] leading-[0.95]`}
            />
            <Reveal delay={0.5}>
              <p className="mt-6 max-w-lg text-lg text-muted">
                SafePlate turns City of Boston inspection records into a calm, clear answer for any restaurant near you.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a href="#hA-peek" className="inline-flex h-14 items-center gap-2 rounded-full bg-accent px-6 font-semibold text-on-accent transition-transform duration-200 active:scale-[0.98]">
                  <LocateFixed aria-hidden="true" size={20} /> Check where I am
                </a>
                <a href="#main" className="inline-flex h-14 items-center gap-2 rounded-full border-2 border-line-strong px-6 font-semibold">
                  Search a restaurant
                </a>
              </div>
            </Reveal>
          </div>
          <motion.div className="mx-auto w-full max-w-[420px]" style={reduce ? undefined : { y, scale, rotate }} initial={reduce ? false : { opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1, ease: ease.outExpo }}>
            <PlateMap />
          </motion.div>
        </section>

        <Stepper />

        <section id="hA-peek" aria-labelledby="hA-near" className="mx-auto max-w-6xl scroll-mt-24 px-5 pb-24 md:px-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className={`${mono} text-muted`}>Near Huntington Ave (demo location)</p>
              <h2 id="hA-near" className={`${display} mt-2 text-4xl md:text-5xl`} style={displayStyle}>A peek nearby</h2>
            </div>
            <a href="#main" className="inline-flex h-11 items-center gap-2 font-semibold underline underline-offset-4">
              See all nearby <ArrowRight aria-hidden="true" size={18} />
            </a>
          </div>
          <Stagger as="ul" className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Nearby restaurants">
            {nearby.slice(0, 3).map((e) => (
              <StaggerItem as="li" key={e.licenseNo}>
                <ResultCard e={e} />
              </StaggerItem>
            ))}
          </Stagger>
        </section>
      </PreviewShell>
    </SmoothScroll>
  );
}
