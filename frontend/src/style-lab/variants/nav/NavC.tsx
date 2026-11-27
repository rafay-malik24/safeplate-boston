/** Nav C · Inset Frame: T12 inset rounded frame, T14 corner meta labels, T09 dock badge + raised button. */
import { motion, useReducedMotion } from "motion/react";
import { Bell, Heart, House, LocateFixed, MapPin, Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Logo } from "../../../components/Logo";
import { DataFooter } from "../../../components/DataFooter";
import { spring } from "../../../design/motion";
import { NavDemoBody, mono } from "../shared";

const RAIL = [
  { label: "Home", icon: House },
  { label: "Nearby", icon: MapPin },
  { label: "Search", icon: Search },
  { label: "Alerts", icon: Bell, badge: 2 },
  { label: "Saved", icon: Heart },
];

function Badge({ n }: { n: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.span
      aria-hidden="true"
      className="absolute -right-2 -top-1.5 grid min-w-5 place-items-center rounded-full bg-accent px-1 text-[11px] font-bold leading-5 text-on-accent"
      initial={reduce ? false : { scale: 0 }}
      animate={{ scale: 1 }}
      transition={{ ...spring.pop, delay: 0.6 }}
    >
      {n}
    </motion.span>
  );
}

export default function NavC() {
  const reduce = useReducedMotion();
  const [active, setActive] = useState("Nearby");
  const dock = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = dock.current;
    if (!el) return;
    const ro = new ResizeObserver(() => document.documentElement.style.setProperty("--sp-sticky-bottom", el.offsetHeight ? `${el.offsetHeight + 24}px` : "0px"));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div className="min-h-dvh bg-surface-2 md:p-2.5">
      <a href="#main" className="skip-link">Skip to content</a>
      <div className="relative flex min-h-[calc(100dvh-20px)] overflow-clip bg-bg md:rounded-2xl md:border md:border-line">
        {/* Desktop rail */}
        <nav aria-label="Main" className="sticky top-0 hidden h-[calc(100dvh-20px)] w-24 shrink-0 flex-col items-center gap-2 border-r border-line py-5 md:flex">
          <a href="#main" aria-label="SafePlate Boston home" className="mb-4 rounded-full">
            <Logo withWordmark={false} />
          </a>
          <ul className="flex flex-col gap-1">
            {RAIL.map(({ label, icon: Icon, badge }) => (
              <li key={label}>
                <a
                  href="#main"
                  onClick={(e) => {
                    e.preventDefault();
                    setActive(label);
                  }}
                  aria-current={active === label ? "page" : undefined}
                  className="group flex w-20 flex-col items-center gap-1 rounded-2xl py-2.5 text-xs font-semibold hover:bg-surface-2 aria-[current=page]:bg-primary aria-[current=page]:text-on-primary"
                >
                  <span className="relative transition-transform duration-200 [@media(hover:hover)]:group-hover:-translate-y-0.5">
                    <Icon aria-hidden="true" size={22} />
                    {badge && <Badge n={badge} />}
                  </span>
                  {label}
                  {badge && <span className="sr-only">, {badge} unread</span>}
                </a>
              </li>
            ))}
          </ul>
          <p className={`${mono} mt-auto text-muted [writing-mode:vertical-rl] rotate-180`}>Data · Nov 20 2026</p>
        </nav>

        <div className="relative min-w-0 flex-1">
          <header className="sticky top-0 z-[600] flex h-16 items-center gap-3 border-b border-line bg-bg/95 px-5 backdrop-blur md:h-20 md:px-8">
            <a href="#main" aria-label="SafePlate Boston home" className="rounded-md md:hidden">
              <Logo />
            </a>
            <form role="search" onSubmit={(e) => e.preventDefault()} className="hidden flex-1 md:block">
              <label htmlFor="navC-q" className="sr-only">Search restaurants</label>
              <div className="relative max-w-xl">
                <Search aria-hidden="true" size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
                <input id="navC-q" type="search" placeholder="Search restaurants, streets, neighborhoods" className="h-12 w-full rounded-2xl border-2 border-line-strong bg-surface pl-11 pr-4 placeholder:text-muted" />
              </div>
            </form>
            <p className={`${mono} ml-auto hidden text-right text-muted lg:block`}>
              Boston · 42.34°N 71.09°W
            </p>
          </header>
          <main id="main" tabIndex={-1} className="outline-none [&>div]:pt-10">
            <NavDemoBody />
          </main>
          <DataFooter className="pb-32 md:pb-8" />
        </div>
      </div>

      {/* Phone dock (T09): floating pill with a raised Locate action. */}
      <nav ref={dock} aria-label="Dock" className="fixed inset-x-0 bottom-4 z-[700] flex justify-center px-4 md:hidden">
        <ul className="flex items-center gap-1 rounded-full border border-line bg-surface px-2 py-1.5 shadow-[0_12px_32px_rgb(0_0_0/0.16)]">
          {RAIL.slice(0, 2).map(({ label, icon: Icon }) => (
            <li key={label}>
              <a href="#main" aria-label={label} aria-current={active === label ? "page" : undefined} onClick={() => setActive(label)} className="grid size-12 place-items-center rounded-full aria-[current=page]:bg-surface-2">
                <Icon aria-hidden="true" size={22} />
              </a>
            </li>
          ))}
          <li>
            <motion.a href="#main" whileTap={reduce ? undefined : { scale: 0.92 }} transition={spring.pop} className="mx-1 -my-4 grid size-16 place-items-center rounded-full bg-accent text-on-accent shadow-lg ring-4 ring-bg" aria-label="Check where I am">
              <LocateFixed aria-hidden="true" size={26} />
            </motion.a>
          </li>
          {RAIL.slice(3).map(({ label, icon: Icon, badge }) => (
            <li key={label}>
              <a href="#main" aria-label={badge ? `${label}, ${badge} unread` : label} aria-current={active === label ? "page" : undefined} onClick={() => setActive(label)} className="relative grid size-12 place-items-center rounded-full aria-[current=page]:bg-surface-2">
                <span className="relative">
                  <Icon aria-hidden="true" size={22} />
                  {badge && <Badge n={badge} />}
                </span>
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
