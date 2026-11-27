/** Nav A · Harbor Pill: T05 floating pill + docking CTA, T09 badge pop, T08 staggered mobile menu. */
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Bell, LocateFixed, Menu, Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Logo } from "../../../components/Logo";
import { DataFooter } from "../../../components/DataFooter";
import { useHideOnScroll, useScrolledPast } from "../../../components/motion";
import { duration, ease, spring, stagger } from "../../../design/motion";
import { NavDemoBody } from "../shared";

const LINKS = ["Nearby", "Search", "Insights", "Following"];

function AlertBell({ count }: { count: number }) {
  const reduce = useReducedMotion();
  return (
    <a href="#main" aria-label={`Alerts, ${count} unread`} className="relative grid size-11 place-items-center rounded-full hover:bg-surface-2">
      <Bell aria-hidden="true" size={20} />
      <motion.span
        aria-hidden="true"
        className="absolute -right-0.5 -top-0.5 grid min-w-5 place-items-center rounded-full bg-accent px-1 text-[11px] font-bold leading-5 text-on-accent ring-2 ring-surface"
        initial={reduce ? false : { scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ ...spring.pop, delay: 0.7 }}
      >
        {count}
      </motion.span>
    </a>
  );
}

export default function NavA() {
  const reduce = useReducedMotion();
  const { ref, hidden } = useHideOnScroll();
  const docked = useScrolledPast(520);
  const [menu, setMenu] = useState(false);
  const [searching, setSearching] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (menu && !d.open) d.showModal();
    if (!menu && d.open) d.close();
  }, [menu]);

  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
      <motion.header
        ref={ref}
        className="fixed inset-x-0 top-3 z-[700] px-3 md:top-5"
        animate={{ y: hidden && !reduce ? "-160%" : "0%" }}
        transition={{ duration: duration.base, ease: ease.ui }}
      >
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-2 rounded-full border border-line bg-surface/95 pl-5 pr-2 shadow-[0_8px_30px_rgb(0_0_0/0.08)] backdrop-blur">
          <a href="#main" aria-label="SafePlate Boston home" className="rounded-full">
            <Logo />
          </a>
          <nav aria-label="Main" className="hidden md:block">
            <ul className="flex items-center gap-1">
              {LINKS.map((l, i) => (
                <li key={l}>
                  <a href="#main" aria-current={i === 0 ? "page" : undefined} className="inline-flex h-11 items-center rounded-full px-4 text-sm font-semibold hover:bg-surface-2 aria-[current=page]:bg-surface-2">
                    {l}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="flex items-center gap-1">
            <button type="button" aria-expanded={searching} aria-controls="navA-search" onClick={() => setSearching((v) => !v)} className="grid size-11 place-items-center rounded-full hover:bg-surface-2" aria-label="Search restaurants">
              <Search aria-hidden="true" size={20} />
            </button>
            <AlertBell count={2} />
            <button type="button" onClick={() => setMenu(true)} className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-on-primary md:hidden" aria-haspopup="dialog">
              <Menu aria-hidden="true" size={18} /> Menu
            </button>
          </div>
        </div>
        <AnimatePresence>
          {searching && (
            <motion.form
              id="navA-search"
              role="search"
              onSubmit={(e) => e.preventDefault()}
              className="mx-auto mt-2 max-w-5xl rounded-3xl border border-line bg-surface p-3 shadow-lg"
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: duration.base, ease: ease.ui }}
            >
              <label htmlFor="navA-q" className="sr-only">Search restaurants, streets, or neighborhoods</label>
              <input id="navA-q" autoFocus type="search" placeholder="Search restaurants, streets, or neighborhoods" className="h-12 w-full rounded-2xl border-2 border-line-strong bg-bg px-4 placeholder:text-muted" />
            </motion.form>
          )}
        </AnimatePresence>
      </motion.header>

      <main id="main" tabIndex={-1} className="outline-none">
        <NavDemoBody />
        {/* Docking CTA (T05): appears after the hero, bottom-centre. */}
        <AnimatePresence>
          {docked && (
            <motion.div
              className="fixed inset-x-0 bottom-5 z-[650] flex justify-center px-4"
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: 24 }}
              transition={{ duration: duration.base, ease: ease.ui }}
            >
              <a href="#main" className="inline-flex h-14 items-center gap-2 rounded-full bg-accent px-6 font-semibold text-on-accent shadow-[0_10px_30px_rgb(0_0_0/0.2)]">
                <LocateFixed aria-hidden="true" size={20} /> Check where I am
              </a>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
      <DataFooter />

      {/* Mobile menu: native modal dialog (focus trap + Esc), links stagger in (T08). */}
      <dialog ref={dialog} onClose={() => setMenu(false)} aria-label="Menu" className="m-0 h-dvh max-h-none w-screen max-w-none bg-bg p-0 text-ink backdrop:bg-black/40">
        <div className="flex h-full flex-col px-5 pb-8 pt-5">
          <div className="flex items-center justify-between">
            <Logo />
            <button type="button" onClick={() => setMenu(false)} className="inline-flex h-11 items-center gap-2 rounded-full border-2 border-line-strong px-4 text-sm font-semibold">
              <X aria-hidden="true" size={18} /> Close
            </button>
          </div>
          <form role="search" onSubmit={(e) => e.preventDefault()} className="mt-6">
            <label htmlFor="navA-mq" className="sr-only">Search restaurants</label>
            <input id="navA-mq" type="search" placeholder="Search restaurants" className="h-12 w-full rounded-2xl border-2 border-line-strong bg-surface px-4 placeholder:text-muted" />
          </form>
          <nav aria-label="Menu links" className="mt-8">
            <ul className="flex flex-col gap-1">
              {[...LINKS, "Alerts (2 unread)", "About the data"].map((l, i) => (
                <motion.li
                  key={l}
                  initial={reduce ? false : { opacity: 0, y: 24 }}
                  animate={menu ? { opacity: 1, y: 0 } : {}}
                  transition={{ duration: 0.6, ease: ease.reveal, delay: 0.05 + i * stagger.tight }}
                >
                  <a href="#main" onClick={() => setMenu(false)} className="font-display block py-2 text-4xl" style={{ fontWeight: "var(--sp-display-weight)" as unknown as number }}>
                    {l}
                  </a>
                </motion.li>
              ))}
            </ul>
          </nav>
          <a href="#main" onClick={() => setMenu(false)} className="mt-auto inline-flex h-14 items-center justify-center gap-2 rounded-full bg-accent font-semibold text-on-accent">
            <LocateFixed aria-hidden="true" size={20} /> Check where I am
          </a>
        </div>
      </dialog>
    </>
  );
}
