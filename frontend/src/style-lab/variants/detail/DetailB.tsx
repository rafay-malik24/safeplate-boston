/** Detail B · Ledger: T01 Lenis, T11 scroll-filled timeline rule, T14 mono record labels. */
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { FollowButton } from "../../../components/FollowButton";
import { PreviewShell } from "../../../components/PreviewShell";
import { SmoothScroll } from "../../../components/SmoothScroll";
import { StatusBadge } from "../../../components/StatusBadge";
import { ViolationGroups } from "../../../components/inspection";
import { Reveal } from "../../../components/motion";
import { RiskFootnote, RiskRuler } from "../../../components/risk";
import { formatDate } from "../../../lib/format";
import { display, displayStyle, mono } from "../shared";
import { ReviewList, reviewNote, useDetail } from "./common";

export default function DetailB() {
  const d = useDetail();
  const reduce = useReducedMotion();
  const track = useRef<HTMLOListElement>(null);
  const { scrollYProgress } = useScroll({ target: track, offset: ["start 65%", "end 65%"] });
  const scaleY = useTransform(scrollYProgress, [0, 1], [0, 1]);
  const name = d.e.dbaName ?? d.e.businessName;

  return (
    <SmoothScroll>
      <PreviewShell>
        <div className="mx-auto grid max-w-6xl gap-10 px-5 pb-24 pt-10 md:grid-cols-[minmax(300px,0.9fr)_1.4fr] md:px-10 md:pt-16">
          <section aria-labelledby="dB-name" className="md:sticky md:top-24 md:self-start">
            <p className={`${mono} text-muted`}>
              Lic. {d.e.licenseNo} · {d.e.licenseCategory} · {d.e.licenseStatus}
            </p>
            <h1 id="dB-name" className={`${display} mt-3 text-5xl leading-[0.95] md:text-6xl`} style={displayStyle}>{name}</h1>
            <p className="mt-3 text-muted">{d.e.address}, {d.e.neighborhood}, Boston, MA {d.e.zip}</p>
            <div className="mt-6 flex flex-wrap items-center gap-3 border-y border-line py-5">
              <StatusBadge category={d.latest.result.category} variant="large" />
              <p className="text-sm">
                <span className={`${mono} block text-muted`}>Latest inspection</span>
                <span className="font-semibold tabular">{formatDate(d.latest.date)}</span>
              </p>
            </div>
            <div className="mt-6">
              <h2 className={`${mono} text-muted`}>SafePlate risk estimate</h2>
              <RiskRuler score={d.e.riskScore!} className="mt-2" />
              <RiskFootnote className="mt-3" />
            </div>
            <div className="mt-6"><FollowButton name={name} /></div>
            <div className="mt-8">
              <h2 className={`${mono} text-muted`}>{d.chain.chainName} · {d.chain.locationCount} locations</h2>
              <ul className="mt-2 divide-y divide-line border-y border-line">
                {d.others.map((o) => (
                  <li key={o.licenseNo} className="flex items-center justify-between gap-3 py-3">
                    <a href="#main" className="font-medium underline-offset-4 hover:underline">{o.dbaName}</a>
                    {o.latestResult && <StatusBadge category={o.latestResult.category} variant="plain" />}
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section aria-labelledby="dB-hist">
            <h2 id="dB-hist" className={`${display} text-4xl`} style={displayStyle}>The record</h2>
            <p className="mt-1 text-muted">Every inspection on file, newest first.</p>
            <ol ref={track} className="relative mt-8 flex flex-col gap-12 pl-8">
              <span aria-hidden="true" className="absolute bottom-0 left-[7px] top-2 w-0.5 bg-line" />
              <motion.span aria-hidden="true" className="absolute bottom-0 left-[7px] top-2 w-0.5 origin-top bg-primary" style={{ scaleY: reduce ? 1 : scaleY }} />
              {d.history.map((h, i) => (
                <li key={h.inspectionId} className="relative">
                  <span aria-hidden="true" className="absolute -left-8 top-1.5 size-4 rounded-full border-[3px] border-primary bg-bg" />
                  <Reveal>
                    <p className={`${mono} text-muted`}>
                      Inspection {String(d.history.length - i).padStart(2, "0")} · <span className="tabular">{formatDate(h.date)}</span>
                    </p>
                    <h3 className="mt-2 flex flex-wrap items-center gap-3 text-2xl font-semibold">
                      <StatusBadge category={h.result.category} />
                      {h.violations.length} violation{h.violations.length === 1 ? "" : "s"}
                    </h3>
                    <div className="mt-4"><ViolationGroups violations={h.violations} headingLevel={4} /></div>
                  </Reveal>
                </li>
              ))}
            </ol>

            <Reveal as="section" className="mt-16">
              <h3 className={`${display} text-3xl`} style={displayStyle}>Reviews</h3>
              <p className="mt-1 text-sm text-muted">{reviewNote}</p>
              <div className="mt-4"><ReviewList items={d.reviews} headingLevel={4} /></div>
            </Reveal>
          </section>
        </div>
      </PreviewShell>
    </SmoothScroll>
  );
}
