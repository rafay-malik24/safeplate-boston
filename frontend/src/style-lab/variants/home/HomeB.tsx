/** Home B · Live Ticker: T01 Lenis, T10 pausable marquee, T06 hover lift, T14 mono labels, T08 stagger. */
import { useReducedMotion } from "motion/react";
import { LocateFixed, Pause, Play, TrendingUp } from "lucide-react";
import { useState } from "react";
import { PreviewShell } from "../../../components/PreviewShell";
import { SmoothScroll } from "../../../components/SmoothScroll";
import { StatusBadge } from "../../../components/StatusBadge";
import { CountUp, Reveal, Stagger, StaggerItem } from "../../../components/motion";
import { formatDate } from "../../../lib/format";
import { establishments, nearby, stats } from "../../../mocks";
import { ResultCard, display, displayName, displayStyle, mono } from "../shared";

const latest = [...establishments].sort((a, b) => (b.latestResult!.date > a.latestResult!.date ? 1 : -1));

function Ticker() {
  const reduce = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const items = latest.map((e) => (
    <li key={e.licenseNo} className="flex shrink-0 items-center gap-3 pr-10">
      <span className={`${mono} text-muted tabular`}>{formatDate(e.latestResult!.date)}</span>
      <span className="font-semibold">{displayName(e)}</span>
      <StatusBadge category={e.latestResult!.category} />
    </li>
  ));
  return (
    <section aria-labelledby="hB-ticker" className="border-y border-line bg-surface">
      <div className="mx-auto flex max-w-[1400px] items-center gap-3 px-5 py-2 md:px-10">
        <h2 id="hB-ticker" className={`${mono} shrink-0 text-muted`}>Latest results</h2>
        {!reduce && (
          <button type="button" onClick={() => setPaused((p) => !p)} aria-pressed={paused} className="ml-auto inline-flex h-11 shrink-0 items-center gap-2 rounded-full border-2 border-line-strong px-3 text-sm font-semibold">
            {paused ? <Play aria-hidden="true" size={16} /> : <Pause aria-hidden="true" size={16} />}
            {paused ? "Play ticker" : "Pause ticker"}
          </button>
        )}
      </div>
      {reduce ? (
        <ul className="mx-auto flex max-w-[1400px] flex-wrap gap-y-3 px-5 pb-4 md:px-10">{items}</ul>
      ) : (
        <div className="group overflow-hidden pb-4" data-lenis-prevent>
          {/* Two copies; the second is hidden from assistive tech. Pauses on hover/focus (WCAG 2.2.2). */}
          <div className="flex w-max animate-[sp-marquee_32s_linear_infinite] group-hover:[animation-play-state:paused] group-focus-within:[animation-play-state:paused]" style={paused ? { animationPlayState: "paused" } : undefined}>
            <ul className="flex">{items}</ul>
            <ul className="flex" aria-hidden="true">{items}</ul>
          </div>
        </div>
      )}
    </section>
  );
}

export default function HomeB() {
  return (
    <SmoothScroll>
      <PreviewShell>
        <section className="mx-auto max-w-[1400px] px-5 pb-12 pt-12 md:px-10 md:pt-20">
          <Reveal>
            <p className={`${mono} text-muted`}>Updated Nov 20, 2026 · City of Boston open data</p>
            <h1 className={`${display} mt-4 max-w-5xl text-[clamp(2.6rem,6.4vw,6rem)] leading-[0.95]`} style={displayStyle}>
              Every Boston kitchen inspection, in plain language.
            </h1>
          </Reveal>
          <Reveal delay={0.15} className="mt-8 flex flex-wrap items-center gap-3">
            <a href="#hB-bento" className="inline-flex h-14 items-center gap-2 rounded-full bg-primary px-6 font-semibold text-on-primary transition-transform duration-200 active:scale-[0.98]">
              <LocateFixed aria-hidden="true" size={20} /> Check where I am
            </a>
            <a href="#main" className="inline-flex h-14 items-center rounded-full border-2 border-line-strong px-6 font-semibold">Browse neighborhoods</a>
          </Reveal>
          <dl className="mt-14 grid grid-cols-1 gap-6 border-t border-line pt-8 sm:grid-cols-3">
            {[
              { k: "Licensed places", v: stats.establishments },
              { k: "Inspections in the last year", v: stats.inspectionsLastYear },
              { k: "Neighborhoods", v: stats.neighborhoods },
            ].map((s) => (
              <div key={s.k}>
                <dt className={`${mono} text-muted`}>{s.k}</dt>
                <dd className={`${display} mt-2 text-5xl md:text-6xl tabular`} style={displayStyle}>
                  <CountUp value={s.v} />
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-xs text-muted">Sample figures for the Style Lab.</p>
        </section>

        <Ticker />

        <section id="hB-bento" aria-labelledby="hB-near" className="mx-auto max-w-[1400px] scroll-mt-24 px-5 py-20 md:px-10">
          <h2 id="hB-near" className={`${display} text-4xl md:text-5xl`} style={displayStyle}>Near you right now</h2>
          <Stagger as="ul" className="mt-8 grid auto-rows-fr gap-4 md:grid-cols-4" aria-label="Nearby highlights">
            <StaggerItem as="li" className="md:col-span-2 md:row-span-2">
              <article className="relative flex h-full flex-col justify-between overflow-hidden rounded-3xl bg-primary p-7 text-on-primary transition-transform duration-200 [@media(hover:hover)]:hover:-translate-y-1">
                <svg aria-hidden="true" viewBox="0 0 200 200" className="absolute -right-10 -top-10 h-64 w-64 opacity-25">
                  {[30, 55, 80].map((r) => <circle key={r} cx="100" cy="100" r={r} fill="none" stroke="currentColor" strokeWidth="2" />)}
                  <circle cx="100" cy="100" r="8" fill="currentColor" />
                </svg>
                <p className={`${mono} opacity-90`}>Demo location · Huntington Ave</p>
                <div>
                  <h3 className={`${display} text-4xl`} style={displayStyle}>{nearby.length} places within 4 miles</h3>
                  <p className="mt-2 max-w-sm opacity-90">6 passed, 3 conditional, 3 failed at their latest inspection.</p>
                  <a href="#main" className="mt-6 inline-flex h-12 items-center gap-2 rounded-full bg-on-primary px-5 font-semibold text-primary">
                    <LocateFixed aria-hidden="true" size={18} /> Open the map
                  </a>
                </div>
              </article>
            </StaggerItem>
            {nearby.slice(0, 2).map((e) => (
              <StaggerItem as="li" key={e.licenseNo}>
                <ResultCard e={e} />
              </StaggerItem>
            ))}
            <StaggerItem as="li" className="md:col-span-2">
              <article className="flex h-full items-center gap-5 rounded-3xl border border-line bg-surface-2 p-6 transition-transform duration-200 [@media(hover:hover)]:hover:-translate-y-1">
                <TrendingUp aria-hidden="true" size={36} className="shrink-0" />
                <div>
                  <h3 className="text-lg font-semibold">Most improved this month</h3>
                  <p className="text-muted">Mission Hill Morning Bakery fixed its cooler within a day of its Nov 4 inspection.</p>
                </div>
              </article>
            </StaggerItem>
          </Stagger>
        </section>
      </PreviewShell>
    </SmoothScroll>
  );
}
