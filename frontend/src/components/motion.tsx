/**
 * Shared motion primitives (Motion, `motion/react`), tuned to DESIGN_RESEARCH.md.
 * Transform + opacity only; every primitive honors prefers-reduced-motion (T15).
 */
import { animate, motion, useInView, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { useEffect, useRef, useState, type ElementType, type ReactNode } from "react";
import { duration, ease, isNarrow, stagger } from "../design/motion";

/** T08: fade + rise on enter (once). 800 ms desktop / 600 ms phone, Bulletproof expo-out curve. */
export function Reveal({
  children,
  delay = 0,
  className,
  as = "div",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  as?: "div" | "section" | "li" | "article" | "header" | "p" | "aside";
}) {
  const reduce = useReducedMotion();
  const narrow = isNarrow();
  const M = motion[as];
  return (
    <M
      className={className}
      initial={reduce ? false : { opacity: 0, y: narrow ? 16 : 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: narrow ? 0.6 : duration.reveal, ease: ease.reveal, delay }}
    >
      {children}
    </M>
  );
}

/** T08 lists: children stagger 50 ms (only the first 8 animate; the rest appear with them). */
export function Stagger({ children, className, as = "div", ...rest }: { children: ReactNode; className?: string; as?: "div" | "ul" | "ol"; "aria-label"?: string }) {
  const reduce = useReducedMotion();
  const M = motion[as];
  return (
    <M
      className={className}
      initial={reduce ? false : "hidden"}
      whileInView="show"
      viewport={{ once: true, amount: 0.1 }}
      variants={{ hidden: {}, show: { transition: { staggerChildren: stagger.tight } } }}
      {...rest}
    >
      {children}
    </M>
  );
}

export function StaggerItem({ children, className, as = "div" }: { children: ReactNode; className?: string; as?: "div" | "li" | "article" }) {
  const narrow = isNarrow();
  const M = motion[as];
  return (
    <M
      className={className}
      variants={{
        hidden: { opacity: 0, y: narrow ? 16 : 24 },
        show: { opacity: 1, y: 0, transition: { duration: narrow ? 0.5 : 0.7, ease: ease.reveal } },
      }}
    >
      {children}
    </M>
  );
}

/**
 * T03: word-by-word masked reveal (each word rises out of an overflow-hidden box).
 * 800 ms expo-out, stagger 0.1 s capped so the whole line lands within ~0.6 s; phones use
 * 0.06 s and an 80% rise. Screen readers get the plain sentence once.
 */
export function SplitHeadline({
  text,
  as: Tag = "h1",
  className,
  delay = 0.1,
  italic = [],
  inView = false,
}: {
  text: string;
  as?: ElementType;
  className?: string;
  delay?: number;
  /** Words (exact match) set in the display italic for an editorial accent. */
  italic?: string[];
  /** Trigger on scroll into view instead of on load. */
  inView?: boolean;
}) {
  const reduce = useReducedMotion();
  const narrow = isNarrow();
  const words = text.split(" ");
  const each = Math.min(narrow ? stagger.mobile : stagger.base, 0.6 / Math.max(1, words.length));
  const from = { y: narrow ? "80%" : "110%" };
  const to = { y: "0%" };
  return (
    <Tag className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((w, i) => (
          <span key={i} className="inline-block overflow-hidden pb-[0.1em] -mb-[0.1em] align-bottom">
            <motion.span
              className={`inline-block ${italic.includes(w) ? "italic" : ""}`}
              initial={reduce ? false : from}
              {...(inView ? { whileInView: to, viewport: { once: true, amount: 0.6 } } : { animate: to })}
              transition={{ duration: duration.hero, ease: ease.outExpo, delay: delay + i * each }}
            >
              {w}
            </motion.span>
            {i < words.length - 1 ? " " : ""}
          </span>
        ))}
      </span>
    </Tag>
  );
}

/** Counts up to `value` when in view (static for reduced motion); the final value is in text. */
export function CountUp({ value, className, suffix = "" }: { value: number; className?: string; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const reduce = useReducedMotion();
  const mv = useMotionValue(0);
  const text = useTransform(mv, (v) => Math.round(v).toLocaleString("en-US") + suffix);
  useEffect(() => {
    if (!inView) return;
    if (reduce) return void mv.set(value);
    const c = animate(mv, value, { duration: 1.2, ease: ease.outExpo });
    return () => c.stop();
  }, [inView, reduce, value, mv]);
  return (
    <span ref={ref} className={className}>
      <span className="sr-only">{value.toLocaleString("en-US") + suffix}</span>
      <motion.span aria-hidden="true">{text}</motion.span>
    </span>
  );
}

/** Hide on scroll down, show on scroll up (T05). Never hidden while it contains focus. */
export function useHideOnScroll(threshold = 80) {
  const ref = useRef<HTMLElement>(null);
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const focused = !!ref.current?.contains(document.activeElement);
      if (focused || y < threshold || y < last - 2) setHidden(false);
      else if (y > last + 4) setHidden(true);
      last = y;
    };
    const onFocus = () => setHidden(false);
    const el = ref.current;
    window.addEventListener("scroll", onScroll, { passive: true });
    el?.addEventListener("focusin", onFocus);
    return () => {
      window.removeEventListener("scroll", onScroll);
      el?.removeEventListener("focusin", onFocus);
    };
  }, [threshold]);
  return { ref, hidden };
}

/** True once the page has scrolled past `px` (docking CTA, compact headers). */
export function useScrolledPast(px: number) {
  const [past, setPast] = useState(false);
  useEffect(() => {
    const on = () => setPast(window.scrollY > px);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, [px]);
  return past;
}
