/** Alerts C · Watchlist Board: T12 inset frame, T06 card lift, T09 badge pop on the alert stack. */
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { X } from "lucide-react";
import { DataFooter } from "../../../components/DataFooter";
import { FollowButton } from "../../../components/FollowButton";
import { Logo } from "../../../components/Logo";
import { StatusBadge } from "../../../components/StatusBadge";
import { Stagger, StaggerItem } from "../../../components/motion";
import { spring } from "../../../design/motion";
import { formatDate, formatRelative, RISK_BAND_LABEL, riskBand } from "../../../lib/format";
import { display, displayStyle, mono } from "../shared";
import { alertSentence, EmptyState, EmptyToggle, HistoryDots, useAlertsState } from "./common";

export default function AlertsC() {
  const reduce = useReducedMotion();
  const s = useAlertsState();
  const unread = s.alerts.filter((a) => !a.isRead);

  return (
    <div className="min-h-dvh bg-surface-2 sm:p-2.5">
      <a href="#main" className="skip-link">Skip to content</a>
      <div className="min-h-[calc(100dvh-20px)] overflow-clip bg-bg sm:rounded-2xl sm:border sm:border-line">
        <header className="flex h-16 items-center justify-between border-b border-line px-5 md:px-8">
          <a href="#main" aria-label="SafePlate Boston home" className="rounded-md"><Logo /></a>
          <p className={`${mono} hidden text-muted sm:block`}>Watchlist · {s.follows.length} places</p>
        </header>
        <main id="main" tabIndex={-1} className="px-5 pb-16 pt-8 outline-none md:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h1 className={`${display} text-5xl md:text-6xl`} style={displayStyle}>Watchlist</h1>
            <EmptyToggle empty={s.empty} onChange={s.setEmpty} />
          </div>
          <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
            <section aria-labelledby="aC-follow">
              <h2 id="aC-follow" className="text-sm font-semibold uppercase tracking-wider text-muted">Following</h2>
              {s.follows.length ? (
                <Stagger as="ul" className="mt-4 grid gap-4 sm:grid-cols-2">
                  {s.follows.map((f) => (
                    <StaggerItem as="li" key={f.licenseNo}>
                      <article className="flex h-full flex-col gap-4 rounded-3xl border border-line bg-surface p-5 transition-transform duration-200 ease-[cubic-bezier(0.4,0,0.2,1)] [@media(hover:hover)]:hover:-translate-y-1">
                        <div>
                          <h3 className="text-lg font-semibold leading-snug">{f.businessName}</h3>
                          <p className="text-sm text-muted">{f.neighborhood}</p>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          {f.latestResult && <StatusBadge category={f.latestResult.category} />}
                          <span className="text-sm text-muted tabular">{f.latestResult ? formatDate(f.latestResult.date) : ""}</span>
                        </div>
                        <HistoryDots licenseNo={f.licenseNo} />
                        <div className="mt-auto flex items-center justify-between gap-2 border-t border-line pt-4">
                          <p className="text-sm">
                            Risk <span className="font-bold tabular">{f.riskScore}</span>
                            {f.riskScore != null && <span className="text-muted"> · {RISK_BAND_LABEL[riskBand(f.riskScore)]}</span>}
                          </p>
                          <FollowButton name={f.businessName} initial />
                        </div>
                      </article>
                    </StaggerItem>
                  ))}
                </Stagger>
              ) : (
                <div className="mt-4"><EmptyState title="Your watchlist is empty" body="Follow restaurants you care about. We'll show their latest results here." cta="Find places nearby" /></div>
              )}
            </section>

            <section aria-labelledby="aC-alerts" className="lg:sticky lg:top-6 lg:self-start">
              <h2 id="aC-alerts" className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-muted">
                Alerts
                <motion.span key={unread.length} className="rounded-full bg-accent px-2 text-xs leading-5 text-on-accent tabular" initial={reduce ? false : { scale: 0.4 }} animate={{ scale: 1 }} transition={spring.pop}>
                  {unread.length}<span className="sr-only"> unread</span>
                </motion.span>
              </h2>
              {unread.length ? (
                <ul className="mt-4 flex flex-col gap-3">
                  <AnimatePresence initial={false}>
                    {unread.map((a) => (
                      <motion.li key={a.alertId} layout={!reduce} exit={reduce ? { opacity: 0 } : { opacity: 0, x: 40 }} transition={spring.layout} className="rounded-2xl border-l-4 border-l-fail bg-surface p-4 shadow-sm">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-semibold">{a.businessName}</h3>
                          <button type="button" onClick={() => s.markRead(a.alertId)} aria-label={`Dismiss alert for ${a.businessName}`} className="-mr-2 -mt-2 grid size-11 shrink-0 place-items-center rounded-full">
                            <X aria-hidden="true" size={18} />
                          </button>
                        </div>
                        <p className="mt-1 text-sm text-muted">{alertSentence(a)}</p>
                        <div className="mt-3 flex items-center justify-between gap-2">
                          <StatusBadge category={a.result.category} />
                          <span className="text-xs text-muted">{formatRelative(a.createdAt)}</span>
                        </div>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              ) : (
                <p className="mt-4 rounded-2xl border border-dashed border-line-strong p-5 text-muted">No unread alerts. We'll post here if a place you follow fails an inspection.</p>
              )}
              {s.alerts.length > unread.length && <p className="mt-3 text-sm text-muted">{s.alerts.length - unread.length} older alerts in your history.</p>}
            </section>
          </div>
        </main>
        <DataFooter />
      </div>
    </div>
  );
}
