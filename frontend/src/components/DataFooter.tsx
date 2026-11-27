import { DATASETS } from "../config";
import { freshness } from "../mocks";
import { formatDate } from "../lib/format";

/** Required credit + disclaimer (4.10). Appears on every page. */
export function DataFooter({ className = "" }: { className?: string }) {
  return (
    <footer className={`border-t border-line px-5 py-8 text-sm text-muted md:px-10 ${className}`}>
      <div className="mx-auto flex max-w-6xl flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <p>
          Data: City of Boston, Analyze Boston (
          <a className="underline text-ink" href={DATASETS.inspections}>inspections</a>,{" "}
          <a className="underline text-ink" href={DATASETS.licenses}>licenses</a>). Last loaded{" "}
          {formatDate(freshness.lastLoadedAt)}.
        </p>
        <p>Student project. Not affiliated with or endorsed by the City of Boston.</p>
      </div>
    </footer>
  );
}
