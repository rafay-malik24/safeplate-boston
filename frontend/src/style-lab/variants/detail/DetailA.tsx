/** Detail A · Report Card: T03 name reveal, T09 status pop, T07 timeline→violations crossfade. */
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Building2, ChevronRight } from "lucide-react";
import { useState } from "react";
import { FollowButton } from "../../../components/FollowButton";
import { PreviewShell } from "../../../components/PreviewShell";
import { StatusBadge } from "../../../components/StatusBadge";
import { Timeline, ViolationGroups } from "../../../components/inspection";
import { Reveal, SplitHeadline } from "../../../components/motion";
import { RiskFootnote, RiskGauge } from "../../../components/risk";
import { ease, spring } from "../../../design/motion";
import { formatDate, SEVERITY_LABEL } from "../../../lib/format";
import { ResultCard, display, displayStyle } from "../shared";
import { ReviewList, reviewNote, useDetail } from "./common";

export default function DetailA() {
  const reduce = useReducedMotion();
  const d = useDetail();
  const [selId, setSelId] = useState(d.latest.inspectionId);
  const sel = d.history.find((h) => h.inspectionId === selId)!;
  const counts = ([3, 2, 1] as const).map((s) => ({ s, n: d.latest.violations.filter((v) => v.severity === s).length })).filter((c) => c.n);

  return (
    <PreviewShell>
      <div className="mx-auto max-w-6xl px-5 pb-20 pt-8 md:px-10">
        <nav aria-label="Breadcrumb" className="text-sm text-muted">
          <ol className="flex flex-wrap items-center gap-1">
            <li><a href="#main" className="underline underline-offset-4">Nearby</a></li>
            <li aria-hidden="true"><ChevronRight size={14} /></li>
            <li><a href="#main" className="underline underline-offset-4">{d.e.neighborhood}</a></li>
          </ol>
        </nav>
        <div className="mt-4 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <SplitHeadline text={d.e.dbaName ?? d.e.businessName} className={`${display} text-[clamp(2.5rem,6vw,5rem)] leading-[0.95]`} />
            <p className="mt-3 text-muted">{d.e.address}, Boston, MA {d.e.zip}</p>
            <p className="mt-1 inline-flex items-center gap-1.5 text-sm">
              <Building2 aria-hidden="true" size={16} /> Part of <a href="#chain" className="font-semibold underline underline-offset-4">{d.chain.chainName}</a> · {d.chain.locationCount} locations
            </p>
          </div>
          <FollowButton name={d.e.dbaName ?? d.e.businessName} size="lg" />
        </div>

        <section aria-labelledby="dA-latest" className="mt-10 grid gap-6 rounded-3xl border border-line bg-surface p-6 md:grid-cols-[1.3fr_1fr] md:p-10">
          <div>
            <h2 id="dA-latest" className="text-sm font-semibold uppercase tracking-wider text-muted">Latest inspection</h2>
            <motion.div className="mt-4 inline-block" initial={reduce ? false : { scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ ...spring.pop, delay: 0.4 }}>
              <StatusBadge category={d.latest.result.category} variant="large" />
            </motion.div>
            <p className="mt-4 text-lg">
              Inspected <span className="font-semibold tabular">{formatDate(d.latest.date)}</span>
            </p>
            <p className="mt-1 text-muted">
              {d.latest.violations.length} violations: {counts.map((c) => `${c.n} ${SEVERITY_LABEL[c.s].toLowerCase()}`).join(", ")}
            </p>
          </div>
          <div className="flex flex-col items-center gap-3 md:items-end">
            <h2 className="sr-only">Risk estimate</h2>
            <RiskGauge score={d.e.riskScore!} />
            <RiskFootnote className="self-stretch md:max-w-[260px] md:self-end" />
          </div>
        </section>

        <section aria-labelledby="dA-history" className="mt-14 grid gap-8 md:grid-cols-[minmax(280px,1fr)_1.4fr]">
          <div>
            <h2 id="dA-history" className={`${display} text-3xl`} style={displayStyle}>Inspection history</h2>
            <p className="mt-1 text-sm text-muted">Choose an inspection to see its violations.</p>
            <div className="mt-4">
              <Timeline items={d.history} selectedId={selId} onSelect={setSelId} />
            </div>
          </div>
          <div aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={selId}
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, transition: { duration: 0.15 } }}
                transition={{ duration: 0.35, ease: ease.outExpo }}
              >
                <h3 className="mb-4 text-lg font-semibold">
                  Violations on <span className="tabular">{formatDate(sel.date)}</span>
                </h3>
                <ViolationGroups violations={sel.violations} headingLevel={4} />
              </motion.div>
            </AnimatePresence>
          </div>
        </section>

        <Reveal as="section" className="mt-16">
          <h2 className={`${display} text-3xl`} style={displayStyle}>Reviews</h2>
          <p className="mt-1 text-sm text-muted">{reviewNote}</p>
          <div className="mt-4"><ReviewList items={d.reviews} /></div>
        </Reveal>

        <Reveal as="section" className="mt-16">
          <h2 id="chain" className={`${display} text-3xl scroll-mt-24`} style={displayStyle}>Other {d.chain.chainName} locations</h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2">
            {d.others.map((o) => (
              <li key={o.licenseNo}><ResultCard e={o} /></li>
            ))}
          </ul>
        </Reveal>
      </div>
    </PreviewShell>
  );
}
