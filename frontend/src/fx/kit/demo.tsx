/**
 * Quiet scaffolding around a component in the lab (/fx/view/:id): a lead-in with the page h1 for
 * section effects, room to scroll after heroes, a demo page under navs and preloaders. Deliberately
 * plain so the component under test is the only loud thing on the page.
 */
import type { ReactNode } from "react";
import { DATA_CREDIT, HEADLINES, NEIGHBORHOODS, STEPS } from "./copy";

const mono = "font-mono text-xs uppercase tracking-[0.08em]";

export function DemoLead({ title, note }: { title: string; note?: string }) {
  return (
    <section className="flex min-h-[70svh] flex-col justify-end px-5 pb-16 pt-28 md:px-12">
      <p className={`${mono} text-muted`}>{note ?? "Scroll to play"}</p>
      <h1 className="fx-display mt-4 max-w-4xl text-[clamp(2.5rem,7vw,6rem)] leading-[0.95]">
        {title}
      </h1>
    </section>
  );
}

export function DemoAfter({ label = "Next section" }: { label?: string }) {
  return (
    <section aria-label={label} className="grid min-h-[90svh] content-center gap-10 border-t border-line px-5 py-24 md:grid-cols-2 md:px-12">
      <p className="fx-display max-w-xl text-3xl leading-tight md:text-5xl">
        {HEADLINES.promise}
      </p>
      <ol className="grid gap-6 self-end">
        {STEPS.map((s) => (
          <li key={s.n} className="grid grid-cols-[3rem_1fr] gap-3 border-t border-line pt-4">
            <span className={`${mono} text-muted`}>{s.n}</span>
            <span>
              <strong className="block font-semibold">{s.title}</strong>
              <span className="text-muted">{s.body}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** A plain hero under preloaders and navs (the component under test sits on top). */
export function DemoHero({ as: H = "h1" }: { as?: "h1" | "h2" }) {
  return (
    <section className="flex min-h-svh flex-col justify-end px-5 pb-14 pt-32 md:px-12">
      <p className={`${mono} text-muted`}>SafePlate Boston</p>
      <H className="fx-display mt-5 max-w-5xl text-[clamp(3rem,9vw,8.5rem)] leading-[0.9]">
        {HEADLINES.primary}
      </H>
      <p className="mt-6 max-w-xl text-lg text-muted">{HEADLINES.promise}</p>
    </section>
  );
}

/** Long demo page for navigation components (hide/show on scroll, docking, overlays). */
export function DemoPage() {
  return (
    <>
      <DemoHero />
      <section aria-label="Neighborhoods" className="border-t border-line px-5 py-24 md:px-12">
        <h2 className="fx-display text-4xl md:text-6xl">
          Twenty-three neighborhoods
        </h2>
        <ul className="mt-10 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3 lg:grid-cols-4">
          {NEIGHBORHOODS.map((n) => (
            <li key={n} className="border-t border-line pt-3 text-lg">
              {n}
            </li>
          ))}
        </ul>
      </section>
      <DemoAfter />
    </>
  );
}

export function DemoFooterNote() {
  return (
    <footer className="px-5 py-10 text-sm text-muted md:px-12">
      <p>{DATA_CREDIT}</p>
    </footer>
  );
}

export function LabNotice({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="fixed bottom-4 left-1/2 z-[900] -translate-x-1/2 rounded-full bg-ink px-4 py-2 text-sm text-bg shadow-lg">
      {children}
    </p>
  );
}
