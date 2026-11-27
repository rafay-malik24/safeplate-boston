/** Alerts B · Digest: T03 headline reveal, T14 mono timestamps, T08 group reveals. */
import { PreviewShell } from "../../../components/PreviewShell";
import { StatusBadge } from "../../../components/StatusBadge";
import { Reveal, SplitHeadline } from "../../../components/motion";
import { formatDate } from "../../../lib/format";
import { display, displayStyle, mono } from "../shared";
import { alertSentence, EmptyState, EmptyToggle, useAlertsState } from "./common";

const stamp = (iso: string) => {
  const d = new Date(iso);
  const date = d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/New_York" });
  const time = d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "America/New_York" });
  return `${date} · ${time}`;
};

export default function AlertsB() {
  const s = useAlertsState();
  const recent = s.alerts.filter((a) => a.createdAt >= "2026-11-01");
  const earlier = s.alerts.filter((a) => a.createdAt < "2026-11-01");
  const groups = [
    { id: "recent", label: "This month", items: recent },
    { id: "earlier", label: "Earlier", items: earlier },
  ].filter((g) => g.items.length);

  return (
    <PreviewShell>
      <div className="mx-auto max-w-4xl px-5 pb-24 pt-10 md:px-10 md:pt-16">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <p className={`${mono} text-muted`}>Digest · Nov 26, 2026</p>
          <EmptyToggle empty={s.empty} onChange={s.setEmpty} />
        </div>
        <SplitHeadline text="Your inspection digest" italic={["digest"]} className={`${display} mt-4 text-[clamp(2.75rem,7vw,5.5rem)] leading-[0.95]`} />
        <p role="status" className="mt-4 text-lg text-muted">
          {s.unread ? `${s.unread} new ${s.unread === 1 ? "alert" : "alerts"} from the ${s.follows.length} places you follow.` : "You're all caught up."}
        </p>

        <section aria-labelledby="aB-alerts" className="mt-12">
          <h2 id="aB-alerts" className="sr-only">Alerts</h2>
          {groups.length ? (
            groups.map((g) => (
              <Reveal key={g.id} as="section" className="mt-10 first:mt-0">
                <h3 className={`${mono} border-b border-line pb-2 text-muted`}>{g.label}</h3>
                <ol className="divide-y divide-line">
                  {g.items.map((a) => (
                    <li key={a.alertId} className="grid gap-3 py-6 md:grid-cols-[150px_1fr_auto] md:items-start">
                      <p className={`${mono} text-muted tabular`}>{stamp(a.createdAt)}</p>
                      <div>
                        <h4 className={`${display} text-2xl`} style={displayStyle}>
                          {a.businessName}
                          {!a.isRead && <span className="ml-2 align-middle font-body text-xs font-bold uppercase tracking-wider text-ink">· New</span>}
                        </h4>
                        <p className="mt-1 text-muted">{alertSentence(a)}</p>
                      </div>
                      <div className="flex items-center gap-2 md:flex-col md:items-end">
                        <StatusBadge category={a.result.category} />
                        {!a.isRead && (
                          <button type="button" onClick={() => s.markRead(a.alertId)} className="h-11 rounded-full px-3 text-sm font-semibold underline underline-offset-4">
                            Mark read<span className="sr-only">: {a.businessName}</span>
                          </button>
                        )}
                      </div>
                    </li>
                  ))}
                </ol>
              </Reveal>
            ))
          ) : (
            <EmptyState title="Nothing in your digest" body="When a place you follow gets a failed inspection, it shows up here with the date and what was found." cta="Find places to follow" />
          )}
        </section>

        <Reveal as="section" className="mt-20">
          <h2 className={`${display} text-4xl`} style={displayStyle}>Following</h2>
          {s.follows.length ? (
            <div className="mt-6 overflow-x-auto rounded-2xl border border-line">
              <table className="w-full min-w-[560px] text-left">
                <caption className="sr-only">Restaurants you follow and their latest results</caption>
                <thead className="bg-surface-2">
                  <tr>
                    <th scope="col" className={`${mono} px-4 py-3`}>Restaurant</th>
                    <th scope="col" className={`${mono} px-4 py-3`}>Latest result</th>
                    <th scope="col" className={`${mono} px-4 py-3`}>Inspected</th>
                    <th scope="col" className={`${mono} px-4 py-3 text-right`}>Risk</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line bg-surface">
                  {s.follows.map((f) => (
                    <tr key={f.licenseNo}>
                      <th scope="row" className="px-4 py-4 font-semibold">
                        <a href="#main" className="underline-offset-4 hover:underline">{f.businessName}</a>
                        <span className="block text-sm font-normal text-muted">{f.neighborhood}</span>
                      </th>
                      <td className="px-4 py-4">{f.latestResult && <StatusBadge category={f.latestResult.category} variant="plain" />}</td>
                      <td className="px-4 py-4 tabular">{f.latestResult ? formatDate(f.latestResult.date) : "n/a"}</td>
                      <td className="px-4 py-4 text-right font-semibold tabular">{f.riskScore ?? "n/a"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="mt-4 text-muted">You're not following any restaurants yet.</p>
          )}
        </Reveal>
      </div>
    </PreviewShell>
  );
}
