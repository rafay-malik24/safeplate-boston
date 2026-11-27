/** Nav B · Ledger Bar: T14 mono stamp, T06 sliding underline + press, T09 springy mobile tab indicator. */
import { LayoutGroup, motion, useReducedMotion } from "motion/react";
import { Bell, Heart, House, MapPin, Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Logo } from "../../../components/Logo";
import { DataFooter } from "../../../components/DataFooter";
import { spring } from "../../../design/motion";
import { NavDemoBody, mono } from "../shared";

const LINKS = ["Nearby", "Search", "Insights", "Chains", "Following"];
const TABS = [
  { label: "Home", icon: House },
  { label: "Nearby", icon: MapPin },
  { label: "Search", icon: Search },
  { label: "Alerts", icon: Bell, badge: 2 },
  { label: "Saved", icon: Heart },
];

export default function NavB() {
  const reduce = useReducedMotion();
  const [active, setActive] = useState("Nearby");
  const [hover, setHover] = useState<string | null>(null);
  const [tab, setTab] = useState("Nearby");
  const search = useRef<HTMLInputElement>(null);
  const bar = useRef<HTMLElement>(null);

  // "/" focuses search (skipped while typing in a field).
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key === "/" && !["INPUT", "TEXTAREA"].includes(t.tagName)) {
        e.preventDefault();
        search.current?.focus();
      }
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);

  // Keep focused elements clear of the bottom tab bar on phones (WCAG 2.4.11).
  useEffect(() => {
    const el = bar.current;
    if (!el) return;
    const ro = new ResizeObserver(() => document.documentElement.style.setProperty("--sp-sticky-bottom", `${el.offsetHeight}px`));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const underline = hover ?? active;
  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
      <header className="sticky top-0 z-[700] border-b border-line bg-bg">
        <div className={`hidden border-b border-line md:block ${mono}`}>
          <div className="mx-auto flex h-9 max-w-[1400px] items-center justify-between px-10 text-muted">
            <span>Data updated Nov 20, 2026 · 3,184 places · Source: City of Boston</span>
            <a href="#main" className="text-ink underline-offset-4 hover:underline">Sign in</a>
          </div>
        </div>
        <div className="mx-auto flex h-16 max-w-[1400px] items-center gap-6 px-5 md:h-20 md:px-10">
          <a href="#main" aria-label="SafePlate Boston home" className="shrink-0 rounded-md">
            <Logo />
          </a>
          <nav aria-label="Main" className="hidden flex-1 md:block" onMouseLeave={() => setHover(null)}>
            <LayoutGroup id="navB">
              <ul className="flex items-center justify-between">
                {LINKS.map((l) => (
                  <li key={l} className="relative">
                    <motion.a
                      href="#main"
                      onClick={(e) => {
                        e.preventDefault();
                        setActive(l);
                      }}
                      onMouseEnter={() => setHover(l)}
                      onFocus={() => setHover(l)}
                      onBlur={() => setHover(null)}
                      aria-current={active === l ? "page" : undefined}
                      whileTap={reduce ? undefined : { scale: 0.97 }}
                      className="relative inline-flex h-11 items-center px-1 text-base font-medium"
                    >
                      {l}
                      {underline === l && (
                        <motion.span layoutId="navB-underline" aria-hidden="true" className="absolute inset-x-0 bottom-1 h-0.5 rounded-full bg-ink" transition={reduce ? { duration: 0 } : spring.layout} />
                      )}
                    </motion.a>
                  </li>
                ))}
              </ul>
            </LayoutGroup>
          </nav>
          <form role="search" onSubmit={(e) => e.preventDefault()} className="ml-auto hidden lg:block">
            <label htmlFor="navB-q" className="sr-only">Search restaurants</label>
            <div className="relative">
              <Search aria-hidden="true" size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
              <input ref={search} id="navB-q" type="search" placeholder="Search restaurants" aria-describedby="navB-kbd" className="h-11 w-72 rounded-full border-2 border-line-strong bg-surface pl-10 pr-10 text-sm placeholder:text-muted" />
              <kbd id="navB-kbd" className="absolute right-3 top-1/2 -translate-y-1/2 rounded border border-line-strong px-1.5 text-xs text-muted">
                <span aria-hidden="true">/</span>
                <span className="sr-only">Press slash to focus search</span>
              </kbd>
            </div>
          </form>
          <a href="#main" className="relative ml-auto hidden h-11 items-center gap-2 rounded-full px-3 text-sm font-semibold hover:bg-surface-2 md:inline-flex lg:ml-0">
            <Bell aria-hidden="true" size={18} /> Alerts
            <span className="rounded-full bg-primary px-2 text-xs leading-5 text-on-primary tabular">2<span className="sr-only"> unread</span></span>
          </a>
          <a href="#main" aria-label="Search" className="ml-auto grid size-11 place-items-center rounded-full border-2 border-line-strong md:hidden">
            <Search aria-hidden="true" size={18} />
          </a>
        </div>
      </header>

      <main id="main" tabIndex={-1} className="outline-none [&>div]:pt-12">
        <NavDemoBody />
      </main>
      <DataFooter className="pb-28 md:pb-8" />

      {/* Phone: bottom tab bar with a springing indicator (T09). */}
      <nav ref={bar} aria-label="Tabs" className="fixed inset-x-0 bottom-0 z-[700] border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden">
        <LayoutGroup id="navB-tabs">
          <ul className="grid grid-cols-5">
            {TABS.map(({ label, icon: Icon, badge }) => (
              <li key={label}>
                <a
                  href="#main"
                  onClick={(e) => {
                    e.preventDefault();
                    setTab(label);
                  }}
                  aria-current={tab === label ? "page" : undefined}
                  className="relative flex h-16 flex-col items-center justify-center gap-0.5 text-xs font-semibold"
                >
                  {tab === label && <motion.span layoutId="navB-pill" aria-hidden="true" className="absolute inset-x-2 inset-y-1.5 rounded-2xl bg-surface-2" transition={reduce ? { duration: 0 } : spring.pop} />}
                  <span className="relative">
                    <Icon aria-hidden="true" size={22} />
                    {badge && (
                      <span aria-hidden="true" className="absolute -right-2.5 -top-1.5 rounded-full bg-accent px-1.5 text-[10px] font-bold leading-4 text-on-accent">
                        {badge}
                      </span>
                    )}
                  </span>
                  <span className="relative">
                    {label}
                    {badge && <span className="sr-only">, {badge} unread</span>}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </LayoutGroup>
      </nav>
    </>
  );
}
