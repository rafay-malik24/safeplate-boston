/** Original SafePlate mark: a plate rim with a check. Decorative next to the wordmark. */
export function Logo({ className = "", withWordmark = true }: { className?: string; withWordmark?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <svg aria-hidden="true" viewBox="0 0 32 32" width="28" height="28" className="shrink-0">
        <circle cx="16" cy="16" r="14" fill="var(--sp-surface)" stroke="currentColor" strokeWidth="2" />
        <circle cx="16" cy="16" r="9" fill="none" stroke="currentColor" strokeWidth="1.5" opacity=".35" />
        <path d="M10.5 16.5l3.6 3.6 7.4-8.2" fill="none" stroke="var(--sp-accent)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {withWordmark && (
        <span className="font-display text-xl leading-none" style={{ fontWeight: "var(--sp-display-weight)" }}>
          SafePlate{" "}
          <span className="text-muted text-sm font-body font-medium tracking-normal align-middle">Boston</span>
        </span>
      )}
    </span>
  );
}
