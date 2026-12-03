/**
 * Mock session + location.
 * - SessionProvider / useSession(): who is signed in (from useMe), plus signIn / register / signOut that check the
 *   form's shape with the shared LoginBody / RegisterBody / Password schemas first (field errors for the form),
 *   then call the API. Passwords are never stored: they pass through one request (see hooks.ts `seal`) and the
 *   mock keeps only name, email and role. The mock's session flag and accounts live in sessionStorage only.
 *   Demo sign-in: sam@example.com (diner) or admin@example.com (admin) with any password of 12+ characters.
 * - useGeolocation(): the device location on request only (a button press), held in this component's state, never
 *   stored or logged; until then (or if it is refused or outside Boston) a labelled demo point near Northeastern.
 */
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { Latitude, LoginBody, Longitude, Password, RegisterBody, type User } from "@safeplate/shared";
import { isApiError } from "./api";
import { useLogin, useLogout, useMe, useRegister } from "./hooks";
import { DEMO_POINT, type LatLng } from "./places";

/* ------------------------------------------------------------------ session */

export type AuthField = "name" | "email" | "password";
export type FieldErrors = Partial<Record<AuthField, string>>;
export type AuthResult = { ok: true; user: User } | { ok: false; message: string; fieldErrors: FieldErrors };

export interface SessionValue {
  user: User | null;
  status: "loading" | "signedIn" | "signedOut";
  isAdmin: boolean;
  signIn(input: { email: string; password: string }): Promise<AuthResult>;
  register(input: { name: string; email: string; password: string }): Promise<AuthResult>;
  signOut(): Promise<void>;
  /** busy while a sign-in, registration or sign-out is in flight */
  pending: boolean;
}

/** Plain-language messages for the form (the schema's own message for the password rule). */
const FIELD_MESSAGE: Record<AuthField, string> = {
  name: "Enter your name (up to 80 characters).",
  email: "Enter an email address like name@example.com.",
  password: "Enter your password.",
};

function fieldErrors(issues: readonly { path: PropertyKey[]; message: string }[], passwordRule: boolean): FieldErrors {
  const out: FieldErrors = {};
  for (const i of issues) {
    const f = i.path[0];
    if ((f === "name" || f === "email" || f === "password") && !out[f]) out[f] = f === "password" && passwordRule ? i.message : FIELD_MESSAGE[f];
  }
  return out;
}

/** Check a sign-in form without sending it. */
export function validateLogin(input: { email: string; password: string }): FieldErrors {
  const r = LoginBody.safeParse(input);
  return r.success ? {} : fieldErrors(r.error.issues, false);
}
/** Check a create-account form without sending it (12 characters minimum, 72 bytes maximum). */
export function validateRegister(input: { name: string; email: string; password: string }): FieldErrors {
  const r = RegisterBody.safeParse(input);
  return r.success ? {} : fieldErrors(r.error.issues, true);
}
/** The password rule alone, for the as-you-type hint: null when it passes, else the message. */
export function passwordProblem(pw: string): string | null {
  const r = Password.safeParse(pw);
  return r.success ? null : (r.error.issues[0]?.message ?? "Check your password.");
}

const failure = (e: unknown, fallback: string): AuthResult => ({
  ok: false,
  message: isApiError(e) ? e.message : fallback,
  fieldErrors: {},
});

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const me = useMe();
  const login = useLogin();
  const reg = useRegister();
  const logout = useLogout();

  const signIn = useCallback<SessionValue["signIn"]>(async (input) => {
    const errs = validateLogin(input);
    if (Object.keys(errs).length) return { ok: false, message: "Check the highlighted fields.", fieldErrors: errs };
    try {
      return { ok: true, user: await login.signIn(input) };
    } catch (e) {
      return failure(e, "Couldn't sign you in. Try again.");
    }
  }, [login]);

  const register = useCallback<SessionValue["register"]>(async (input) => {
    const errs = validateRegister(input);
    if (Object.keys(errs).length) return { ok: false, message: "Check the highlighted fields.", fieldErrors: errs };
    try {
      return { ok: true, user: await reg.signUp(input) };
    } catch (e) {
      return failure(e, "Couldn't create your account. Try again.");
    }
  }, [reg]);

  const signOut = useCallback(async () => {
    await logout.mutateAsync();
  }, [logout]);

  const user = me.data ?? null;
  const value = useMemo<SessionValue>(() => ({
    user,
    status: me.isPending ? "loading" : user ? "signedIn" : "signedOut",
    isAdmin: user?.role === "admin",
    signIn, register, signOut,
    pending: login.isPending || reg.isPending || logout.isPending,
  }), [user, me.isPending, signIn, register, signOut, login.isPending, reg.isPending, logout.isPending]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionValue {
  const v = useContext(SessionContext);
  if (!v) throw new Error("useSession needs <DataProvider> (src/data/DataProvider.tsx) above it.");
  return v;
}

/* ------------------------------------------------------------------ location */

export interface Origin extends LatLng {
  /** for copy: "Your location" or "Near Northeastern (demo location)" */
  label: string;
  /** true while the point is the demo point, not the device's */
  isDemo: boolean;
}

/** The demo point (design-lab/fx/21-re-rank.js). Clearly labelled wherever it is used. */
export const DEMO_ORIGIN: Origin = { ...DEMO_POINT, label: "Near Northeastern (demo location)", isDemo: true };

export type GeoStatus = "idle" | "locating" | "located" | "denied" | "unavailable" | "outside" | "error";

export interface Geolocation {
  /** the point to search from: the device's after a successful request, otherwise DEMO_ORIGIN */
  origin: Origin;
  status: GeoStatus;
  /** a calm sentence for status other than idle / locating / located, else null */
  message: string | null;
  /** ask the device once (call from a button press) */
  locate(): void;
  /** forget the device point and go back to the demo point */
  useDemo(): void;
}

const inBoston = (lat: number, lng: number) => Latitude.safeParse(lat).success && Longitude.safeParse(lng).success;

/**
 * The device location, asked for per request only. Nothing is cached or persisted (maximumAge 0, no storage, no
 * logging); the point lives in this hook's state until the component unmounts or useDemo() is called.
 */
export function useGeolocation(): Geolocation {
  const [state, setState] = useState<{ origin: Origin; status: GeoStatus }>({ origin: DEMO_ORIGIN, status: "idle" });

  const locate = useCallback(() => {
    const geo = typeof navigator !== "undefined" ? navigator.geolocation : undefined;
    if (!geo) {
      setState({ origin: DEMO_ORIGIN, status: "unavailable" });
      return;
    }
    setState((s) => ({ ...s, status: "locating" }));
    geo.getCurrentPosition(
      (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        setState(inBoston(lat, lng)
          ? { origin: { lat, lng, label: "Your location", isDemo: false }, status: "located" }
          : { origin: DEMO_ORIGIN, status: "outside" });
      },
      (err) => setState({ origin: DEMO_ORIGIN, status: err.code === err.PERMISSION_DENIED ? "denied" : err.code === err.POSITION_UNAVAILABLE ? "unavailable" : "error" }),
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 0 },
    );
  }, []);

  const useDemo = useCallback(() => setState({ origin: DEMO_ORIGIN, status: "idle" }), []);

  const message =
    state.status === "denied" ? "Location is off for this site, so we're showing places near Northeastern (demo location)."
    : state.status === "unavailable" ? "Your device couldn't share a location, so we're showing places near Northeastern (demo location)."
    : state.status === "outside" ? "You seem to be outside Boston, so we're showing places near Northeastern (demo location)."
    : state.status === "error" ? "We couldn't get your location in time, so we're showing places near Northeastern (demo location)."
    : null;

  return { origin: state.origin, status: state.status, message, locate, useDemo };
}
