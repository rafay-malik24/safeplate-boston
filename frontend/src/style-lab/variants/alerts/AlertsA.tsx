/** Alerts A · Inbox: T09 badge pop, T07 layout re-sort, T08 list reveal. */
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import { Check } from "lucide-react";
import { useRef, useState, type KeyboardEvent } from "react";
import { FollowButton } from "../../../components/FollowButton";
import { PreviewShell } from "../../../components/PreviewShell";
import { StatusBadge } from "../../../components/StatusBadge";
import { Reveal } from "../../../components/motion";
import { spring } from "../../../design/motion";
import { formatDate, formatRelative } from "../../../lib/format";
import { display, displayStyle } from "../shared";
import { alertSentence, EmptyState, EmptyToggle, useAlertsState } from "./common";

type Tab = "alerts" | "following";

export default function AlertsA() {
  const reduce = useReducedMotion();
  const s = useAlertsState();
  const [tab, setTab] = useState<Tab>("alerts");
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const sorted = [...s.alerts].sort((a, b) => Number(a.isRead) - Number(b.isRead) || b.createdAt.localeCompare(a.createdAt));
  const tabs: { id: Tab; label: string; count: number }[] = [
    { id: "alerts", label: "Alerts", count: s.unread },
    { id: "following", label: "Following", count: s.follows.length },
  ];
  const onKey = (e: KeyboardEvent, i: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const n = (i + 1) % 2;
    setTab(tabs[n]!.id);
    refs.current[n]?.focus();
  };

  return (
    <PreviewShell>
      <div className="mx-auto max-w-3xl px-5 pb-20 pt-10 md:px-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h1 className={`${display} text-5xl`} style={displayStyle}>Alerts &amp; following</h1>
          <EmptyToggle empty={s.empty} onChange={s.setEmpty} />
        </div>
        <LayoutGroup id="aA-tabs">
          <div role="tablist" aria-label="Alerts and following" className="mt-8 flex gap-6 border-b border-line">
            {tabs.map((t, i) => (
              <button
                key={t.id}
                ref={(el) => {
                  refs.current[i] = el;
                }}
                role="tab"
                id={`aA-tab-${t.id}`}
                aria-selected={tab === t.id}
                aria-controls={`aA-panel-${t.id}`}
                tabIndex={tab === t.id ? 0 : -1}
                onClick={() => setTab(t.id)}
                onKeyDown={(e) => onKey(e, i)}
                className="relative flex h-12 items-center gap-2 text-base font-semibold"
              >
                {t.label}
                <motion.span key={t.count} className={`rounded-full px-2 text-xs leading-5 tabular ${t.id === "alerts" && t.count ? "bg-accent text-on-accent" : "bg-surface-2"}`} initial={reduce ? false : { scale: 0.5 }} animate={{ scale: 1 }} transition={spring.pop}>
                  {t.count}
                  <span className="sr-only">{t.id === "alerts" ? " unread" : " followed"}</span>
                </motion.span>
                {tab === t.id && <motion.span layoutId="aA-ul" aria-hidden="true" className="absolute inset-x-0 -bottom-px h-0.5 bg-ink" transition={reduce ? { duration: 0 } : spring.layout} />}
              </button>
            ))}
          </div>
        </LayoutGroup>

        {tab === "alerts" ? (
          <div role="tabpanel" id="aA-panel-alerts" aria-labelledby="aA-tab-alerts" className="mt-6">
            {sorted.length ? (
              <>
                <div className="mb-3 flex justify-end">
                  <button type="button" onClick={s.markAll} disabled={!s.unread} className="h-11 rounded-full px-4 text-sm font-semibold underline underline-offset-4 disabled:no-underline disabled:opacity-50">Mark all as read</button>
                </div>
                <LayoutGroup id="aA-list">
                  <ul className="flex flex-col gap-2">
                    <AnimatePresence initial={false}>
                      {sorted.map((a) => (
                        <motion.li key={a.alertId} layout={!reduce} transition={spring.layout} className={`rounded-2xl border p-4 ${a.isRead ? "border-line bg-bg" : "border-line-strong bg-surface"}`}>
                          <div className="flex items-start gap-3">
                            <span aria-hidden="true" className={`mt-2 size-2.5 shrink-0 rounded-full ${a.isRead ? "bg-transparent" : "bg-accent"}`} />
                            <div className="min-w-0 flex-1">
                              <h2 className={`text-base ${a.isRead ? "font-medium" : "font-bold"}`}>
                                {!a.isRead && <span className="mr-2 rounded bg-surface-2 px-1.5 py-0.5 text-xs font-bold uppercase tracking-wide">New</span>}
                                {a.businessName}
                              </h2>
                              <p className="mt-1 text-sm text-muted">{alertSentence(a)}</p>
                              <div className="mt-3 flex flex-wrap items-center gap-2">
                                <StatusBadge category={a.result.category} />
                                <span className="text-sm text-muted">{formatRelative(a.createdAt)}</span>
                              </div>
                            </div>
                            {!a.isRead && (
                              <button type="button" onClick={() => s.markRead(a.alertId)} className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full border-2 border-line-strong px-3 text-sm font-semibold">
                                <Check aria-hidden="true" size={16} /> Mark read<span className="sr-only">: {a.businessName}</span>
                              </button>
                            )}
                          </div>
                        </motion.li>
                      ))}
                    </AnimatePresence>
                  </ul>
                </LayoutGroup>
              </>
            ) : (
              <EmptyState title="No alerts yet" body="Follow a restaurant and we'll let you know here if one of its inspections fails." cta="Find places nearby" />
            )}
          </div>
        ) : (
          <div role="tabpanel" id="aA-panel-following" aria-labelledby="aA-tab-following" className="mt-6">
            {s.follows.length ? (
              <ul className="flex flex-col gap-2">
                {s.follows.map((f, i) => (
                  <Reveal as="li" key={f.licenseNo} delay={i * 0.05} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-4">
                    <div>
                      <h2 className="font-semibold">{f.businessName}</h2>
                      <p className="text-sm text-muted">{f.neighborhood} · inspected {f.latestResult ? formatDate(f.latestResult.date) : "n/a"}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      {f.latestResult && <StatusBadge category={f.latestResult.category} />}
                      <FollowButton name={f.businessName} initial />
                    </div>
                  </Reveal>
                ))}
              </ul>
            ) : (
              <EmptyState title="You're not following anywhere yet" body="Tap Follow on any restaurant to keep an eye on its inspections." cta="Browse nearby" />
            )}
          </div>
        )}
      </div>
    </PreviewShell>
  );
}
