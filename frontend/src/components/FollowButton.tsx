import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Bell, BellRing } from "lucide-react";
import { useState } from "react";
import { spring } from "../design/motion";
import { useAnnounce } from "../lib/announce";

/**
 * Follow toggle: aria-pressed button with a spring press and an icon swap.
 * Announces "Following <name>. You'll get an alert if an inspection fails."
 */
export function FollowButton({
  name,
  initial = false,
  size = "md",
  className = "",
}: {
  name: string;
  initial?: boolean;
  size?: "md" | "lg";
  className?: string;
}) {
  const [on, setOn] = useState(initial);
  const reduce = useReducedMotion();
  const announce = useAnnounce();
  const toggle = () => {
    setOn((v) => {
      announce(v ? `Stopped following ${name}.` : `Following ${name}. You'll get an alert if an inspection fails.`);
      return !v;
    });
  };
  const pad = size === "lg" ? "h-12 px-5 text-base" : "h-11 px-4 text-sm";
  return (
    <motion.button
      type="button"
      aria-pressed={on}
      onClick={toggle}
      whileTap={reduce ? undefined : { scale: 0.94 }}
      transition={spring.press}
      className={`inline-flex min-w-11 items-center justify-center gap-2 rounded-full font-semibold border-2 ${
        on ? "bg-primary text-on-primary border-primary" : "bg-surface text-ink border-line-strong"
      } ${pad} ${className}`}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={on ? "on" : "off"}
          className="inline-flex"
          initial={reduce ? { opacity: 0 } : { scale: 0.4, rotate: -30, opacity: 0 }}
          animate={{ scale: 1, rotate: 0, opacity: 1 }}
          exit={reduce ? { opacity: 0 } : { scale: 0.4, opacity: 0 }}
          transition={spring.press}
        >
          {on ? <BellRing aria-hidden="true" size={18} /> : <Bell aria-hidden="true" size={18} />}
        </motion.span>
      </AnimatePresence>
      <span>{on ? "Following" : "Follow"}</span>
      <span className="sr-only"> {name}</span>
    </motion.button>
  );
}
