/**
 * App-wide providers (outermost first): data (TanStack Query + mock session, src/data), display preferences
 * (theme + reduce motion, MotionConfig), the location chip's area, the unread-alerts badge slot, the polite
 * announcer and the toast host. The announcer's and toasts' live regions render after the app root, so they
 * keep working while a Sheet makes the app inert.
 */
import type { ReactNode } from "react";
import { Outlet } from "react-router";
import { DataProvider } from "../data/DataProvider";
import { useUnreadCount } from "../data/hooks";
import { AnnouncerProvider } from "../lib/announce";
import { ToastProvider } from "../ui/Toast";
import { AreaProvider } from "./area";
import { UnreadAlertsProvider } from "./badges";
import { PreferencesProvider } from "./preferences";

/** the badge count comes from the signed-in user's alerts (0 when signed out) */
function UnreadFromData({ children }: { children: ReactNode }) {
  return <UnreadAlertsProvider count={useUnreadCount()}>{children}</UnreadAlertsProvider>;
}

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <DataProvider>
      <PreferencesProvider>
        <AreaProvider>
          <UnreadFromData>
            <AnnouncerProvider>
              <ToastProvider>{children}</ToastProvider>
            </AnnouncerProvider>
          </UnreadFromData>
        </AreaProvider>
      </PreferencesProvider>
    </DataProvider>
  );
}

/** the app's root route element (every app route renders inside) */
export default function AppRoot() {
  return (
    <AppProviders>
      <Outlet />
    </AppProviders>
  );
}
