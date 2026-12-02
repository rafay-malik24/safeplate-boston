/**
 * DataProvider: the app's data context = TanStack Query (one client per app) + the mock session.
 * Queries: fresh for 5 minutes (results change once per data release), one retry for network / 5xx failures,
 * none for 4xx (a 404 or 401 is an answer), no refetch on window focus in dev.
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { isApiError } from "./api";
import { SessionProvider } from "./session";

const DEV = !!(import.meta as { env?: { DEV?: boolean } }).env?.DEV;

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 5 * 60_000,
        gcTime: 30 * 60_000,
        retry: (failures, error) => failures < 1 && !(isApiError(error) && error.status >= 400 && error.status < 500),
        refetchOnWindowFocus: !DEV,
      },
      mutations: { retry: 0 },
    },
  });
}

export function DataProvider({ children }: { children: ReactNode }) {
  const [client] = useState(createQueryClient);
  return (
    <QueryClientProvider client={client}>
      <SessionProvider>{children}</SessionProvider>
    </QueryClientProvider>
  );
}
