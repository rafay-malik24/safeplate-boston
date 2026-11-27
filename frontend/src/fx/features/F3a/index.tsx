/**
 * F3a "Paper Trail": a restaurant's inspection record told as chapters you scroll through
 * (REF-BF3a, Getty "Tracing Art" by Resn, Awwwards Site of the Month Jul 2025 + Developer Award).
 *
 * Signature (measured on the reference): a hairline time rule at the foot of a sticky stage fills as
 * you scroll (ScrollTrigger scrub) while the inspection date rides the end of the fill; arriving at
 * the next visit, the dates cross (old one up 18 px and out, new one up 18 px into place, 500 ms
 * cubic-bezier(0.098, 0.184, 0.485, 1)). SafePlate's estimate crosses the same way, a cursor rides the
 * risk curve above the rule, and each visit's notes grow in (scale 0.85 → 1, 46 px drift).
 * Every visit is real text in the DOM, the chapter buttons jump between visits (arrow keys too),
 * and a table repeats every number. Reduced motion: a static record, no sticky stage, no scrub.
 */
import type { ResultCategory } from "@safeplate/shared";
import { useLenis } from "lenis/react";
import { ArrowDown } from "lucide-react";
import { useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { FollowButton } from "../../../components/FollowButton";
import { groupBySeverity, SeverityPips } from "../../../components/inspection";
import { RiskFootnote } from "../../../components/risk";
import { StatusBadge } from "../../../components/StatusBadge";
import { formatDate, formatMonth, formatRelative, RISK_BAND_LABEL, riskBand, STATUS_LABEL } from "../../../lib/format";
import { DATA_CREDIT, HEADLINES } from "../../kit/copy";
import { useFx } from "../../kit/env";
import { gsap, ScrollTrigger, useGSAP } from "../../kit/gsap";
import { useSlot } from "../../kit/slot";
import { BAR, CROSS, GROW } from "./ease";
import { ResultGlyph } from "./glyph";
import { countPhrase, getRecord, riskAtMs, riskSentence, toMs, visitSentence, type RecordData, type Visit } from "./record";

const label = "font-mono text-xs uppercase tracking-[0.08em] text-muted";
const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];
const pad = (n: number) => String(n).padStart(2, "0");
/** Scroll units per visit: travel to the next date for 55 %, then rest on it. */
const TRAVEL = 0.55;
const END_DWELL = 0.6;

type Heading = "h2" | "h3" | "h4" | "h5" | "h6";

/** Time geometry shared by the rule, the risk curve and the ticks (fractions of the rule width). */
function useGeometry(rec: RecordData) {
  return useMemo(() => {
    const end = toMs(rec.series.at(-1)?.date ?? rec.visits.at(-1)!.date);
    const first = toMs(rec.visits[0]!.date);
    const start = first - (end - first) * 0.03;
    const span = Math.max(1, end - start);
    const frac = (ms: number) => Math.min(1, Math.max(0, (ms - start) / span));
    const xs = rec.visits.map((v) => frac(toMs(v.date)));
    const yOf = (risk: number) => 6 + (1 - risk / 100) * 88; // viewBox units (0–100)
    const pts = rec.series.map((p) => [frac(toMs(p.date)) * 1000, yOf(p.risk)] as const);
    const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join("");
    const area = pts.length ? `${line}L${pts.at(-1)![0].toFixed(1)},100L${pts[0]![0].toFixed(1)},100Z` : "";
    return { start, end, span, frac, xs, yOf, line, area, windowX: frac(toMs(rec.windowStart)) };
  }, [rec]);
}

function Sparkline({ rec, geo, clipRef, dotRef, cursorRef, full }: {
  rec: RecordData;
  geo: ReturnType<typeof useGeometry>;
  clipRef?: React.Ref<SVGRectElement>;
  dotRef?: React.Ref<HTMLSpanElement>;
  cursorRef?: React.Ref<HTMLSpanElement>;
  full?: boolean;
}) {
  const clipId = useId().replace(/:/g, "");
  const lastY = geo.yOf(rec.series.at(-1)?.risk ?? 0);
  return (
    <div className="relative h-[clamp(44px,9svh,104px)]">
      <svg aria-hidden="true" viewBox="0 0 1000 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
        <defs>
          <clipPath id={clipId}>
            <rect ref={clipRef} x="-4" y="-10" width={full ? 1008 : 0} height="120" />
          </clipPath>
        </defs>
        <rect x={geo.windowX * 1000} y="0" width={(1 - geo.windowX) * 1000} height="100" fill="var(--sp-surface2)" />
        <path d={geo.line} fill="none" stroke="var(--sp-borderStrong)" strokeWidth="1.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" opacity="0.55" />
        <g clipPath={`url(#${clipId})`}>
          <path d={geo.area} fill="var(--sp-primary)" fillOpacity="0.12" />
          <path d={geo.line} fill="none" stroke="var(--sp-primary)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </g>
      </svg>
      <span aria-hidden="true" className="absolute top-1 whitespace-nowrap font-mono text-[11px] leading-none text-muted" style={{ left: `calc(${(geo.windowX * 100).toFixed(2)}% + 6px)` }}>
        Last 24 months
      </span>
      <span
        ref={cursorRef}
        aria-hidden="true"
        className="absolute bottom-0 left-0 top-0 w-px origin-bottom bg-line-strong"
        style={full ? { left: "100%", transform: `scaleY(${1 - lastY / 100})` } : undefined}
      />
      <span
        ref={dotRef}
        aria-hidden="true"
        className="absolute left-0 top-0 -ml-[6px] -mt-[6px] size-3 rounded-full bg-primary ring-2 ring-bg"
        style={full ? { left: "100%", top: `${lastY}%` } : undefined}
      />
    </div>
  );
}

function ChapterBody({ vis, prev, total, H3, H4 }: { vis: Visit; prev?: Visit; total: number; H3: Heading; H4: Heading }) {
  const groups = groupBySeverity(vis.violations).filter((g) => g.items.length);
  return (
    <article aria-labelledby={`f3a-v${vis.inspectionId}`}>
      <p className={label}>
        Visit {pad(vis.index + 1)} of {pad(total)}
        {vis.followUp && vis.gapDays != null ? ` · Follow-up, ${vis.gapDays} days later` : ""}
      </p>
      <H3 id={`f3a-v${vis.inspectionId}`} className="fx-display mt-2 text-[clamp(2rem,3.6vw,3.25rem)]">
        {formatDate(vis.date)}
      </H3>
      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
        <StatusBadge category={vis.result.category} />
        <span className="text-[15px]">{visitSentence(vis)}</span>
      </div>
      {groups.length > 0 && (
        <div className="mt-5 grid gap-3">
          {groups.map((g) => (
            <div key={g.severity}>
              <H4 className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.08em]">
                <SeverityPips severity={g.severity} />
                {g.label} <span className="text-muted">({g.items.length})</span>
              </H4>
              <ul className="mt-1.5 grid gap-1.5">
                {g.items.map((v) => (
                  <li key={v.id} className="text-[15px] leading-snug">
                    {v.description}
                    {v.comments && <span className="block text-sm text-muted">{v.comments}</span>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
      <p className="mt-5 max-w-[56ch] border-t border-line pt-3 text-sm">
        {riskSentence(vis, prev)}
        {vis.repeatFail ? " A second fail inside 24 months adds weight for repeat failures." : ""}
      </p>
    </article>
  );
}

function bandLine(vis: Visit, prev?: Visit) {
  if (vis.risk == null) return "Not enough data";
  const band = RISK_BAND_LABEL[riskBand(vis.risk)];
  if (!prev || prev.risk == null || prev.risk === vis.risk) return `${band} · after this visit`;
  const d = vis.risk - prev.risk;
  return `${band} · ${d > 0 ? "+" : "−"}${Math.abs(d)} at this visit`;
}

function Header({ rec, reducedMotion }: { rec: RecordData; reducedMotion: boolean }) {
  const { H } = useSlot();
  const p = rec.place;
  const latest = rec.visits.at(-1)!;
  const n = rec.visits.length;
  return (
    <section aria-labelledby="f3a-h" className="mx-auto max-w-[1600px] px-5 pb-16 pt-24 md:px-12 md:pb-20 md:pt-32">
      <p className={label}>
        Restaurant record · {p.licenseNo} · {p.neighborhood}
      </p>
      <H id="f3a-h" className="fx-display mt-5 max-w-[15ch] text-[clamp(2.75rem,7.2vw,7.5rem)]">
        {p.displayName}
      </H>
      <p className="mt-5 max-w-[62ch] text-muted">
        {p.address}, Boston {p.zip}
        {p.chain ? ` · One of ${rec.chain.length} ${p.chain.name} locations` : ""}
      </p>
      <div className="mt-12 grid gap-x-12 gap-y-10 border-t border-line pt-6 md:grid-cols-[auto_minmax(0,1fr)_auto]">
        <div>
          <p className={label}>Latest result</p>
          <StatusBadge category={latest.result.category} variant="large" className="mt-3" />
          <p className="mt-3 font-mono text-sm">
            Inspected {formatDate(latest.date)} · {formatRelative(latest.date)}
          </p>
        </div>
        <div>
          <p className={label}>SafePlate's estimate</p>
          {rec.riskNow == null ? (
            <p className="mt-3">Not enough recent inspections to estimate.</p>
          ) : (
            <>
              <p className="mt-1 flex flex-wrap items-baseline gap-x-3">
                <span className="fx-display text-[clamp(3.5rem,6vw,5.5rem)]">{rec.riskNow}</span>
                <span className="text-muted">of 100 · {RISK_BAND_LABEL[riskBand(rec.riskNow)]} risk</span>
              </p>
              <p className="mt-2 max-w-[44ch]">
                Higher than {rec.percentile}% of Boston restaurants. Lower is better.
              </p>
            </>
          )}
          <RiskFootnote className="mt-3" />
        </div>
        <div>
          <FollowButton name={p.displayName} size="lg" />
          <p className="mt-3 max-w-[28ch] text-sm text-muted">Get an alert when the City publishes a new result.</p>
        </div>
      </div>
      <p className="mt-14 flex items-center gap-3 font-mono text-sm">
        <ArrowDown aria-hidden="true" size={16} />
        {WORDS[n] ?? n} visits since {formatMonth(rec.visits[0]!.date)}. {reducedMotion ? "Read them in order below." : "Scroll to read them in order."}
      </p>
    </section>
  );
}

function Story({ rec, H2, H3, H4 }: { rec: RecordData; H2: Heading; H3: Heading; H4: Heading }) {
  const { isMobile } = useFx();
  const lenis = useLenis();
  const lenisRef = useRef(lenis);
  lenisRef.current = lenis;
  const geo = useGeometry(rec);
  const visits = rec.visits;
  const N = visits.length;
  const TOTAL = Math.max(1, N - 1 + END_DWELL);
  const L = isMobile ? 78 : 96; // svh of scroll per visit
  const [active, setActive] = useState(0);
  const jump = useRef<(k: number) => void>(() => {});

  const root = useRef<HTMLDivElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const group = useRef<HTMLDivElement>(null);
  const rule = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLDivElement>(null);
  const labelBox = useRef<HTMLDivElement>(null);
  const dates = [useRef<HTMLSpanElement>(null), useRef<HTMLSpanElement>(null)];
  const nums = [useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null)];
  const clip = useRef<SVGRectElement>(null);
  const dot = useRef<HTMLSpanElement>(null);
  const cursor = useRef<HTMLSpanElement>(null);

  const arrival = (k: number) => (k <= 0 ? 0 : k - 1 + TRAVEL);

  useGSAP(
    (_ctx, contextSafe) => {
      const scope = root.current!;
      const chapters = gsap.utils.toArray<HTMLElement>(".f3a-ch", scope);
      const bars = gsap.utils.toArray<HTMLElement>(".f3a-bar", scope);
      const D = dates.map((r) => r.current!);
      const M = nums.map((r) => r.current!);
      gsap.set(chapters, { opacity: (i: number) => (i === 0 ? 1 : 0), transformOrigin: "0% 40%" });
      gsap.set([D[1], M[1]], { opacity: 0 });
      gsap.set(group.current, { opacity: 0 });
      gsap.set(fill.current, { transformOrigin: "0% 50%", scaleX: geo.xs[0] });
      gsap.set(bars, { transformOrigin: "0% 50%", scaleX: 0 });

      const size = { rule: 0, label: 0, sw: 0, sh: 0 };
      const sparkEl = dot.current!.parentElement!;
      const measure = () => {
        size.rule = rule.current!.clientWidth;
        size.label = labelBox.current!.offsetWidth;
        size.sw = sparkEl.clientWidth;
        size.sh = sparkEl.clientHeight;
      };
      measure();

      let cur = 0;
      let slot = 0;
      let lastTau = 0;

      const fillX = gsap.quickSetter(fill.current, "scaleX");
      const labelX = gsap.quickSetter(labelBox.current, "x", "px");
      const dotX = gsap.quickSetter(dot.current, "x", "px");
      const dotY = gsap.quickSetter(dot.current, "y", "px");
      const curX = gsap.quickSetter(cursor.current, "x", "px");
      const curSY = gsap.quickSetter(cursor.current, "scaleY");
      const barX = bars.map((b) => gsap.quickSetter(b, "scaleX"));

      const fracAt = (tau: number) => {
        if (N < 2 || tau <= 0) return geo.xs[0]!;
        if (tau >= N - 1) return geo.xs[N - 1]!;
        const k = Math.floor(tau) + 1;
        const local = tau - (k - 1);
        return local >= TRAVEL ? geo.xs[k]! : geo.xs[k - 1]! + (geo.xs[k]! - geo.xs[k - 1]!) * (local / TRAVEL);
      };
      const activeAt = (tau: number) => {
        let k = 0;
        for (let i = 1; i < N; i++) if (tau >= arrival(i)) k = i;
        return k;
      };

      const fmtNum = (v: Visit) => (v.risk == null ? "–" : String(v.risk));

      // The cross: outgoing up 18 px and out, incoming up 18 px into place (reversed when scrolling back).
      const swap = contextSafe!((k: number, dir: 1 | -1) => {
        const vis = visits[k]!;
        const prev = visits[k - 1];
        const next = 1 - slot;
        D[next]!.textContent = formatDate(vis.date);
        const nNum = M[next]!.querySelector<HTMLElement>("[data-n]")!;
        nNum.textContent = fmtNum(vis);
        M[next]!.querySelector<HTMLElement>("[data-b]")!.textContent = bandLine(vis, prev);
        const em = parseFloat(getComputedStyle(nNum).fontSize) * 0.28;
        const t = CROSS.travel * dir;
        const ease = { duration: CROSS.duration, ease: CROSS.ease, overwrite: true as const };
        gsap.to(D[slot]!, { y: -t, opacity: 0, ...ease });
        gsap.fromTo(D[next]!, { y: t, opacity: 0 }, { y: 0, opacity: 1, ...ease });
        gsap.to(M[slot]!, { y: -em * dir, opacity: 0, ...ease });
        gsap.fromTo(M[next]!, { y: em * dir, opacity: 0 }, { y: 0, opacity: 1, ...ease });
        // Chapter notes: old fades, new grows in from 0.85 with a 46 px drift.
        const out = chapters[cur]!;
        const inc = chapters[k]!;
        gsap.to(out, { opacity: 0, duration: 0.3, ease: "power1.out", overwrite: "auto" });
        gsap.fromTo(inc, { opacity: 0 }, { opacity: 1, duration: CROSS.duration, ease: CROSS.ease, overwrite: "auto" });
        gsap.fromTo(inc, { scale: GROW.scale, x: GROW.x * dir }, { scale: 1, x: 0, duration: GROW.duration, ease: GROW.ease, overwrite: "auto" });
        slot = next;
        size.label = labelBox.current!.offsetWidth;
      });

      const render = (tau: number) => {
        lastTau = tau;
        const f = fracAt(tau);
        fillX(f);
        labelX(Math.max(0, Math.min(f * size.rule, size.rule - size.label)));
        const r = riskAtMs(rec.series, geo.start + f * geo.span);
        const y = (geo.yOf(r) / 100) * size.sh;
        dotX(f * size.sw);
        dotY(y);
        curX(f * size.sw);
        curSY(size.sh ? 1 - y / size.sh : 0);
        clip.current?.setAttribute("width", String(f * 1000 + 4));
        const k = activeAt(tau);
        for (let i = 0; i < N; i++) {
          const a = arrival(i);
          const b = i < N - 1 ? arrival(i + 1) : TOTAL;
          barX[i]!(Math.min(1, Math.max(0, (tau - a) / Math.max(0.001, b - a))));
        }
        if (k !== cur) {
          swap(k, k > cur ? 1 : -1);
          cur = k;
          setActive(k);
        }
      };

      const stickyTop = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--sp-sticky-top")) || 0;
      const proxy = { t: 0 };
      const tl = gsap.timeline({
        scrollTrigger: { trigger: wrap.current, start: () => `top top+=${stickyTop()}`, end: "bottom bottom", scrub: true, invalidateOnRefresh: true },
        onUpdate: () => render(proxy.t),
      });
      tl.to(proxy, { t: TOTAL, duration: TOTAL, ease: "none" });
      render(0);

      // The rule fades in as the record starts (reference: 490 ms, fitted ease-out).
      const show = contextSafe!(() => gsap.to(group.current, { opacity: 1, duration: BAR.duration, ease: BAR.ease, overwrite: true }));
      const hide = contextSafe!(() => gsap.to(group.current, { opacity: 0, duration: 0.3, ease: "power1.out", overwrite: true }));
      ScrollTrigger.create({ trigger: wrap.current, start: "top 40%", onEnter: show, onLeaveBack: hide });
      const g = group.current!;
      g.addEventListener("focusin", show);

      const ro = new ResizeObserver(() => {
        measure();
        render(lastTau);
      });
      ro.observe(rule.current!);
      ro.observe(sparkEl);
      document.fonts?.ready.then(() => ScrollTrigger.refresh());

      jump.current = (k: number) => {
        const st = tl.scrollTrigger;
        if (!st) return;
        const tau = k === 0 ? 0.02 : Math.min(TOTAL, arrival(k) + 0.2);
        const y = st.start + (tau / TOTAL) * (st.end - st.start);
        const l = lenisRef.current;
        if (l) l.scrollTo(y, { duration: 1.2 });
        else window.scrollTo({ top: y, behavior: "smooth" });
      };

      return () => {
        ro.disconnect();
        g.removeEventListener("focusin", show);
      };
    },
    { scope: root, dependencies: [isMobile, rec, geo], revertOnUpdate: true },
  );

  const onNavKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const to = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? N - 1 : null;
    if (to == null || to < 0 || to >= N) return;
    e.preventDefault();
    root.current?.querySelectorAll<HTMLButtonElement>(".f3a-nav")[to]?.focus();
    jump.current(to);
  };

  const first = visits[0]!;
  return (
    <section aria-labelledby="f3a-story-h" ref={root} className="relative">
      <div ref={wrap} style={{ height: `calc(100svh + ${(TOTAL * L).toFixed(1)}svh)` }}>
        <div className="sticky top-[var(--sp-sticky-top)] flex h-[calc(100svh-var(--sp-sticky-top))] flex-col overflow-x-clip px-5 pb-4 pt-6 md:px-12 md:pb-7 md:pt-10">
          <div className="mx-auto flex w-full max-w-[1600px] items-baseline justify-between gap-4 border-t border-line pt-3">
            <H2 id="f3a-story-h" className={label}>
              {HEADLINES.detail}
            </H2>
            <p aria-hidden="true" className={`${label} tabular`}>
              {pad(active + 1)} / {pad(N)}
            </p>
          </div>

          <div className="mx-auto grid min-h-0 w-full max-w-[1600px] flex-1 content-center gap-x-12 gap-y-4 py-3 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:items-center">
            {/* SafePlate's estimate after the active visit (the numbers are in each chapter's text too). */}
            <div aria-hidden="true" className="grid">
              {[0, 1].map((s) => (
                <div key={s} ref={nums[s]} className="col-start-1 row-start-1 flex items-end gap-4 md:block">
                  <span data-n className="fx-display block text-[min(24vw,13svh)] leading-[0.85] md:text-[min(17vw,30svh)]">
                    {s === 0 ? (first.risk ?? "–") : ""}
                  </span>
                  <span data-b className="mb-1 block font-mono text-xs uppercase tracking-[0.08em] md:mt-3">
                    {s === 0 ? bandLine(first) : ""}
                  </span>
                </div>
              ))}
              <span className="mt-1 hidden text-sm text-muted md:block">of 100 · SafePlate's estimate after the visit</span>
            </div>
            <ol aria-label="Inspection visits, oldest first" className="grid">
              {visits.map((v, i) => (
                <li key={v.inspectionId} className="f3a-ch col-start-1 row-start-1 will-change-transform">
                  <ChapterBody vis={v} prev={visits[i - 1]} total={N} H3={H3} H4={H4} />
                </li>
              ))}
            </ol>
          </div>

          <div ref={group} className="mx-auto w-full max-w-[1600px]">
            <Sparkline rec={rec} geo={geo} clipRef={clip} dotRef={dot} cursorRef={cursor} />
            <div ref={rule} aria-hidden="true" className="relative h-9">
              <div className="absolute inset-x-0 top-1/2 h-px bg-line-strong" />
              {geo.xs.map((x, i) => (
                <span key={i} className="absolute top-1/2 -mt-[5px] h-2.5 w-px bg-line-strong" style={{ left: `${(x * 100).toFixed(2)}%` }} />
              ))}
              <div ref={fill} className="absolute inset-x-0 top-1/2 -mt-px h-0.5 bg-ink" />
              <div ref={labelBox} className="absolute left-0 top-0 grid h-full items-center bg-bg px-2.5">
                {[0, 1].map((s) => (
                  <span key={s} ref={dates[s]} className="col-start-1 row-start-1 whitespace-nowrap font-mono text-[13px] font-semibold">
                    {s === 0 ? formatDate(first.date) : ""}
                  </span>
                ))}
              </div>
              <span className="absolute right-0 top-[calc(50%+6px)] font-mono text-[11px] text-muted">Today</span>
            </div>
            <nav aria-label="Jump to a visit" className="mt-1">
              <ol className="grid grid-flow-col auto-cols-fr gap-1 md:gap-2">
                {visits.map((v, i) => (
                  <li key={v.inspectionId}>
                    <button
                      type="button"
                      className="f3a-nav flex min-h-11 w-full flex-col justify-center gap-1.5 rounded-md px-1 text-left"
                      aria-current={active === i ? "step" : undefined}
                      onClick={() => jump.current(i)}
                      onKeyDown={(e) => onNavKey(e, i)}
                    >
                      <span className="flex items-center gap-1.5">
                        <ResultGlyph category={v.result.category as ResultCategory} size={11} />
                        <span className="sr-only">Visit {i + 1} of {N}, </span>
                        <span className={`font-mono text-[11px] leading-none ${active === i ? "font-semibold text-ink" : "text-muted"}`}>
                          {isMobile ? pad(i + 1) : formatMonth(v.date)}
                        </span>
                        <span className="sr-only">
                          , {formatDate(v.date)}: {STATUS_LABEL[v.result.category]}
                        </span>
                      </span>
                      <span aria-hidden="true" className="relative block h-0.5 w-full bg-line">
                        <span className="f3a-bar absolute inset-0 block bg-ink" />
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            </nav>
          </div>
        </div>
      </div>
    </section>
  );
}

function StaticStory({ rec, H2, H3, H4 }: { rec: RecordData; H2: Heading; H3: Heading; H4: Heading }) {
  const geo = useGeometry(rec);
  const visits = rec.visits;
  const last = visits.at(-1)!;
  return (
    <section aria-labelledby="f3a-story-h" className="mx-auto max-w-[1600px] px-5 py-16 md:px-12 md:py-24">
      <H2 id="f3a-story-h" className={`${label} border-t border-line pt-3`}>
        {HEADLINES.detail}
      </H2>
      <div aria-hidden="true" className="mt-10">
        <Sparkline rec={rec} geo={geo} full />
        <div className="relative h-9">
          <div className="absolute inset-x-0 top-1/2 -mt-px h-0.5 bg-ink" />
          {geo.xs.map((x, i) => (
            <span key={i} className="absolute top-1/2 -mt-[5px] h-2.5 w-px bg-ink" style={{ left: `${(x * 100).toFixed(2)}%` }} />
          ))}
          <span className="absolute left-0 top-[calc(50%+6px)] font-mono text-[11px] text-muted">{formatMonth(visits[0]!.date)}</span>
          <span className="absolute right-0 top-[calc(50%+6px)] font-mono text-[11px] text-muted">Today</span>
        </div>
      </div>
      <ol aria-label="Inspection visits, oldest first" className="mt-14 grid gap-14">
        {visits.map((v, i) => (
          <li key={v.inspectionId} className="grid gap-6 border-t border-line pt-8 md:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
            <div aria-hidden="true">
              <span className="fx-display block text-[clamp(4rem,9vw,8rem)] leading-[0.85]">{v.risk ?? "–"}</span>
              <span className="mt-3 block font-mono text-xs uppercase tracking-[0.08em]">{bandLine(v, visits[i - 1])}</span>
            </div>
            <ChapterBody vis={v} prev={visits[i - 1]} total={visits.length} H3={H3} H4={H4} />
          </li>
        ))}
      </ol>
      <p className="sr-only">Latest visit {formatDate(last.date)}.</p>
    </section>
  );
}

function RecordTable({ rec, H2 }: { rec: RecordData; H2: Heading }) {
  return (
    <section aria-labelledby="f3a-table-h" className="mx-auto max-w-[1600px] px-5 pb-24 pt-16 md:px-12 md:pb-32">
      <H2 id="f3a-table-h" className="fx-display text-[clamp(1.75rem,3.5vw,3rem)]">
        Every visit at a glance
      </H2>
      <p className="mt-3 max-w-[62ch] text-muted">
        Dates are inspection dates. The estimate is SafePlate's own, out of 100, as it stood right after each visit. Lower is better.
      </p>
      <div className="mt-8 overflow-x-auto" tabIndex={0} role="region" aria-label="Visit table (scrolls sideways on small screens)">
        <table className="w-full min-w-[36rem] border-collapse text-left">
          <thead>
            <tr className="border-b border-line-strong">
              <th scope="col" className={`${label} py-3 pr-4 font-normal`}>Date</th>
              <th scope="col" className={`${label} py-3 pr-4 font-normal`}>Result</th>
              <th scope="col" className={`${label} py-3 pr-4 font-normal`}>Violations</th>
              <th scope="col" className={`${label} py-3 text-right font-normal`}>Estimate after</th>
            </tr>
          </thead>
          <tbody>
            {rec.visits.map((v) => (
              <tr key={v.inspectionId} className="border-b border-line">
                <th scope="row" className="py-3 pr-4 text-left font-mono text-sm font-semibold">
                  {formatDate(v.date)}
                  {v.followUp && <span className="block text-xs font-normal text-muted">Follow-up</span>}
                </th>
                <td className="py-3 pr-4">
                  <StatusBadge category={v.result.category} variant="plain" />
                </td>
                <td className="py-3 pr-4 text-sm">{v.violations.length ? countPhrase(v.counts) : "None"}</td>
                <td className="py-3 text-right font-mono text-sm tabular">{v.risk ?? "–"} / 100</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <RiskFootnote className="mt-6" />
      <p className="mt-10 max-w-[62ch] text-sm text-muted">{DATA_CREDIT}</p>
    </section>
  );
}

export default function F3a() {
  const { reducedMotion, detail } = useFx();
  const { H } = useSlot();
  const rec = useMemo(() => getRecord(detail), [detail]);
  const base = H === "h1" ? 1 : 2;
  const H2 = `h${base + 1}` as Heading;
  const H3 = `h${base + 2}` as Heading;
  const H4 = `h${base + 3}` as Heading;
  return (
    <div className="bg-bg text-ink">
      <Header rec={rec} reducedMotion={reducedMotion} />
      {reducedMotion ? <StaticStory rec={rec} H2={H2} H3={H3} H4={H4} /> : <Story rec={rec} H2={H2} H3={H3} H4={H4} />}
      <RecordTable rec={rec} H2={H2} />
    </div>
  );
}
