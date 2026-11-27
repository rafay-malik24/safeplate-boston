/** Building blocks shared by Style Lab variants (all data is fictional mock data). */
import { ArrowUpRight, MapPin } from "lucide-react";
import type { EstablishmentSummary, NearbyEstablishment } from "@safeplate/shared";
import { StatusBadge } from "../../components/StatusBadge";
import { Reveal, Stagger, StaggerItem } from "../../components/motion";
import { formatDate, formatDistance } from "../../lib/format";
import { nearby } from "../../mocks";

export const displayName = (e: EstablishmentSummary) => e.dbaName ?? e.businessName;
export const mono = "font-mono text-xs uppercase tracking-[0.04em]";
export const display = "font-display";
export const displayStyle = { fontWeight: "var(--sp-display-weight)" as unknown as number };

/** Compact result card used by peeks and lists. The whole card is one link (no nested controls). */
export function ResultCard({ e, className = "", headingLevel = 3 }: { e: NearbyEstablishment | EstablishmentSummary; className?: string; headingLevel?: 2 | 3 | 4 }) {
  const H = `h${headingLevel}` as "h2" | "h3" | "h4";
  const distance = "distanceM" in e ? formatDistance(e.distanceM) : null;
  return (
    <article className={`group relative flex h-full flex-col gap-3 rounded-2xl border border-line bg-surface p-4 transition-transform duration-200 ease-[cubic-bezier(0.4,0,0.2,1)] [@media(hover:hover)]:hover:-translate-y-1 ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <H className="text-lg font-semibold leading-snug">
          <a href="#main" className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:outline-focus focus-visible:after:outline-offset-2">
            {displayName(e)}
          </a>
        </H>
        <ArrowUpRight aria-hidden="true" size={18} className="mt-1 shrink-0 text-muted transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      </div>
      <p className="flex items-center gap-1.5 text-sm text-muted">
        <MapPin aria-hidden="true" size={14} />
        {e.neighborhood}
        {distance && <> · {distance}</>}
      </p>
      {e.latestResult && (
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
          <StatusBadge category={e.latestResult.category} />
          <span className="text-sm text-muted tabular">{formatDate(e.latestResult.date)}</span>
        </div>
      )}
    </article>
  );
}

/** Long page body so navigation previews can scroll (hide/show, docking). */
export function NavDemoBody({ title = "Restaurants near Huntington Ave" }: { title?: string }) {
  return (
    <div className="mx-auto max-w-6xl px-5 pb-40 pt-28 md:px-10">
      <p className={`${mono} text-muted`}>Navigation preview · scroll to test</p>
      <h1 className={`${display} mt-3 max-w-3xl text-5xl leading-[0.95] md:text-7xl`} style={displayStyle}>
        {title}
      </h1>
      <p className="mt-5 max-w-xl text-lg text-muted">
        Latest City of Boston inspection results for places within a mile. Every result shows its inspection date.
      </p>
      <Stagger as="ul" className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Nearby restaurants">
        {nearby.map((e) => (
          <StaggerItem as="li" key={e.licenseNo}>
            <ResultCard e={e} headingLevel={2} />
          </StaggerItem>
        ))}
      </Stagger>
      <Reveal className="mt-16 rounded-3xl bg-surface-2 p-8 md:p-12">
        <h2 className={`${display} text-3xl md:text-4xl`} style={displayStyle}>
          How SafePlate reads a result
        </h2>
        <p className="mt-3 max-w-2xl text-muted">
          Inspections come from the City of Boston. SafePlate groups each visit's violations by severity and estimates a risk score from
          the last 24 months. The score is our estimate, not an official rating.
        </p>
      </Reveal>
    </div>
  );
}

/** Original line illustration for empty states (decorative). */
export function EmptyPlate({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 120" aria-hidden="true" className={className}>
      <ellipse cx="80" cy="104" rx="54" ry="8" fill="var(--sp-surface2)" />
      <circle cx="80" cy="58" r="40" fill="var(--sp-surface)" stroke="var(--sp-borderStrong)" strokeWidth="2.5" />
      <circle cx="80" cy="58" r="27" fill="none" stroke="var(--sp-border)" strokeWidth="2" />
      <path d="M30 22v26M24 22v12a6 6 0 0 0 12 0V22" fill="none" stroke="var(--sp-muted)" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M132 22c-6 4-8 14-8 22h8v20" fill="none" stroke="var(--sp-muted)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M68 58l8 8 16-17" fill="none" stroke="var(--sp-accent)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
