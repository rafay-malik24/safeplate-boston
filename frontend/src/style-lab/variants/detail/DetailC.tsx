/** Detail C · Bento: T06 hover lift, T08 staggered cards, T09 score pop. */
import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { FollowButton } from "../../../components/FollowButton";
import { PreviewShell } from "../../../components/PreviewShell";
import { StatusBadge, STATUS_FILL, STATUS_ICON } from "../../../components/StatusBadge";
import { Stars, ViolationGroups } from "../../../components/inspection";
import { Stagger, StaggerItem } from "../../../components/motion";
import { RiskFootnote, RiskRing } from "../../../components/risk";
import { spring } from "../../../design/motion";
import { formatDate, formatMonth, STATUS_LABEL } from "../../../lib/format";
import { display, displayStyle } from "../shared";
import { ReviewList, reviewNote, useDetail } from "./common";

function Card({ children, className = "", label }: { children: ReactNode; className?: string; label: string }) {
  return (
    <StaggerItem as="li" className={className}>
      <section aria-label={label} className="h-full rounded-3xl border border-line bg-surface p-6 transition-transform duration-200 ease-[cubic-bezier(0.4,0,0.2,1)] [@media(hover:hover)]:hover:-translate-y-1">
        {children}
      </section>
    </StaggerItem>
  );
}

export default function DetailC() {
  const reduce = useReducedMotion();
  const d = useDetail();
  const name = d.e.dbaName ?? d.e.businessName;
  const all = [d.e, ...d.others];

  return (
    <PreviewShell>
      <div className="mx-auto max-w-6xl px-5 pb-20 pt-8 md:px-10">
        <Stagger as="ul" className="grid gap-4 md:grid-cols-4" aria-label={`${name} overview`}>
          <Card label="Restaurant" className="md:col-span-3">
            <div className="flex h-full flex-col justify-between gap-6 md:flex-row md:items-end">
              <div>
                <p className="text-sm font-semibold text-muted">{d.chain.chainName} · {d.e.neighborhood}</p>
                <h1 className={`${display} mt-2 text-5xl leading-[0.95] md:text-6xl`} style={displayStyle}>{name}</h1>
                <p className="mt-3 text-muted">{d.e.address}, Boston, MA {d.e.zip}</p>
              </div>
              <FollowButton name={name} size="lg" />
            </div>
          </Card>
          <Card label="Latest result">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted">Latest result</h2>
            <motion.div className="mt-4" initial={reduce ? false : { scale: 0.85 }} animate={{ scale: 1 }} transition={{ ...spring.pop, delay: 0.5 }}>
              <StatusBadge category={d.latest.result.category} variant="large" />
            </motion.div>
            <p className="mt-3 text-sm">Inspected <span className="font-semibold tabular">{formatDate(d.latest.date)}</span></p>
          </Card>

          <Card label="Risk estimate" className="md:col-span-2">
            <div className="flex flex-col items-center gap-6 sm:flex-row">
              <RiskRing score={d.e.riskScore!} />
              <div>
                <h2 className="text-xl font-semibold">Risk estimate</h2>
                <p className="mt-1 text-muted">Higher than 2 of the chain's 3 locations. Lower is better.</p>
                <RiskFootnote className="mt-3" />
              </div>
            </div>
          </Card>
          <Card label="Inspection history" className="md:col-span-2">
            <h2 className="text-xl font-semibold">History</h2>
            <ol className="mt-5 flex items-start justify-between gap-2">
              {[...d.history].reverse().map((h) => {
                const Icon = STATUS_ICON[h.result.category];
                return (
                  <li key={h.inspectionId} className="flex flex-1 flex-col items-center gap-2 text-center">
                    <span className="grid size-12 place-items-center rounded-full text-bg" style={{ background: STATUS_FILL[h.result.category] }}>
                      <Icon aria-hidden="true" size={22} strokeWidth={2.5} />
                    </span>
                    <span className="text-sm font-semibold">{STATUS_LABEL[h.result.category]}</span>
                    <span className="text-xs text-muted tabular">{formatMonth(h.date)}</span>
                  </li>
                );
              })}
            </ol>
          </Card>

          <Card label="Violations at the latest inspection" className="md:col-span-2 md:row-span-2">
            <h2 className="mb-4 text-xl font-semibold">Violations · <span className="tabular">{formatDate(d.latest.date)}</span></h2>
            <ViolationGroups violations={d.latest.violations} />
          </Card>
          <Card label="Chain comparison" className="md:col-span-2">
            <h2 className="text-xl font-semibold">Across {d.chain.chainName}</h2>
            <ul className="mt-4 flex flex-col gap-3">
              {all.map((o) => (
                <li key={o.licenseNo}>
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className={o.licenseNo === d.e.licenseNo ? "font-bold" : ""}>{o.dbaName}{o.licenseNo === d.e.licenseNo ? " (this one)" : ""}</span>
                    <span className="flex items-center gap-2">
                      {o.latestResult && <StatusBadge category={o.latestResult.category} variant="plain" />}
                      <span className="tabular font-semibold">{o.riskScore}</span>
                    </span>
                  </div>
                  <div aria-hidden="true" className="mt-1.5 h-2 rounded-full bg-surface-2">
                    <motion.div className="h-full origin-left rounded-full bg-primary" style={{ width: `${o.riskScore}%` }} initial={reduce ? false : { scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true }} transition={{ duration: 0.8, ease: [0.19, 1, 0.22, 1] }} />
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-muted">Bars show each location's risk estimate (0–100).</p>
          </Card>
          <Card label="Reviews" className="md:col-span-2">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-xl font-semibold">Reviews</h2>
              <span className="flex items-center gap-2 text-sm"><Stars rating={Math.round(d.e.reviewSummary.average ?? 0)} /> {d.e.reviewSummary.average} avg · {d.e.reviewSummary.count}</span>
            </div>
            <p className="mt-1 text-xs text-muted">{reviewNote}</p>
            <div className="mt-4"><ReviewList items={d.reviews} /></div>
          </Card>
        </Stagger>
      </div>
    </PreviewShell>
  );
}
