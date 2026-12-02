/**
 * Which SafePlateApi the app talks to. Default: the mock adapter. `VITE_API=http` (Phase 4/5) switches to the
 * fetch adapter against `VITE_API_BASE` (default same origin). Tests can swap in their own with setApi().
 */
import type { SafePlateApi } from "./api";
import { createHttpApi } from "./http";
import { createMockApi, type MockApi, type MockControl } from "./mock/adapter";

let current: SafePlateApi | null = null;

const env = (): Record<string, string | boolean | undefined> => (import.meta as { env?: Record<string, string | boolean | undefined> }).env ?? {};

export function getApi(): SafePlateApi {
  if (!current) {
    const e = env();
    current = e.VITE_API === "http" ? createHttpApi({ baseUrl: typeof e.VITE_API_BASE === "string" ? e.VITE_API_BASE : "" }) : createMockApi();
  }
  return current;
}

export function setApi(api: SafePlateApi | null) {
  current = api;
}

/** The mock's latency / error / reset controls, or null when the app talks to a real API. */
export function getMockControl(): MockControl | null {
  const api = getApi() as Partial<MockApi>;
  return api.control ?? null;
}
