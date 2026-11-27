import type { ReactNode } from "react";
import { Bell, Search } from "lucide-react";
import { Logo } from "./Logo";
import { DataFooter } from "./DataFooter";

/**
 * Neutral app frame for non-navigation previews (home, nearby, detail, alerts), so each
 * section is judged on its own. Navigation variants replace this with their own chrome.
 */
export function PreviewShell({ children, footer = true, bare = false }: { children: ReactNode; footer?: boolean; bare?: boolean }) {
  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
      {!bare && (
        <header className="sticky top-0 z-[600] border-b border-line bg-bg/90 backdrop-blur">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 md:px-10">
            <a href="#main" className="rounded-md" aria-label="SafePlate Boston home">
              <Logo />
            </a>
            <nav aria-label="Main" className="flex items-center gap-1">
              <a href="#main" className="grid size-11 place-items-center rounded-full hover:bg-surface-2" aria-label="Search">
                <Search aria-hidden="true" size={20} />
              </a>
              <a href="#main" className="relative grid size-11 place-items-center rounded-full hover:bg-surface-2" aria-label="Alerts, 2 unread">
                <Bell aria-hidden="true" size={20} />
                <span aria-hidden="true" className="absolute right-2 top-2 size-2.5 rounded-full bg-accent ring-2 ring-bg" />
              </a>
            </nav>
          </div>
        </header>
      )}
      <main id="main" tabIndex={-1} className="outline-none">
        {children}
      </main>
      {footer && <DataFooter />}
    </>
  );
}
