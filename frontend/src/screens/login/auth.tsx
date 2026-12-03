/**
 * Sign in and Create account forms (design-lab/ui/account.js), shared by /account (signed out, as tabs), /login and
 * /register. Visible labels, autocomplete attributes, Show / Hide password, the shared schema's rules (LoginBody /
 * RegisterBody / Password: 12 characters minimum, 72 UTF-8 bytes maximum) shown up front and checked as you type
 * after the first try, inline errors + a focusable error summary, and one generic message when a sign-in fails
 * (never which of the two was wrong). Passwords live only in this form's state and the one request.
 */
import "./auth.css";
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import type { User } from "@safeplate/shared";
import { MobileHeader, Screen, TAB_ROOT, useAnnounce } from "../../app";
import { DEMO_ADMIN, DEMO_USER, getMockControl, useSession, validateLogin, validateRegister, type FieldErrors } from "../../data";
import { Button, Icon, TextField } from "../../ui";
import { safeNext } from "../following/helpers";

type Level = 2 | 3;
type Field = "name" | "email" | "password";

/** UTF-8 bytes (the API rejects passwords over 72 bytes, never truncates them) */
const utf8Bytes = (s: string) => new TextEncoder().encode(s).length;

interface SummaryState { title: string; line?: string; items?: { id: string; msg: string }[] }

function ErrorSummary({ s, level }: { s: SummaryState | null; level: Level }) {
  const ref = useRef<HTMLDivElement>(null);
  const tid = useId();
  useEffect(() => { if (s) ref.current?.focus({ preventScroll: false }); }, [s]);
  if (!s) return null;
  const H = `h${level + 1}` as "h3";
  return (
    <div ref={ref} className="ac-summary" role="alert" tabIndex={-1} aria-labelledby={tid}>
      <H id={tid}><span className="ac-err__ic" aria-hidden="true"><Icon name="fail" size={14} /></span>{s.title}</H>
      {s.line ? <p>{s.line}</p> : null}
      {s.items?.length ? (
        <ul>
          {s.items.map((it) => (
            <li key={it.id}>
              <a href={`#${it.id}`} onClick={(e) => { e.preventDefault(); document.getElementById(it.id)?.focus(); }}>{it.msg}</a>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

const checkTitle = (n: number) => (n === 1 ? "Please check one thing" : `Please check ${n} things`);

/** demo accounts, shown only while the app runs on the mock data */
export function DemoNote() {
  if (!getMockControl()) return null;
  return (
    <p className="ac-demo">
      <Icon name="info" size={18} />
      <span>
        Demo data: sign in as <b>{DEMO_USER.email}</b>, or <b>{DEMO_ADMIN.email}</b> for the admin demo, with any password of 12 or
        more characters.
      </span>
    </p>
  );
}

export interface FormProps {
  /** heading level of the form's title */
  level: Level;
  /** the line under the form ("New to SafePlate? Create an account") */
  switcher?: ReactNode;
  onStart?: () => void;
  onDone: (user: User) => void;
}

export function SignInForm({ level, switcher, onStart, onDone }: FormProps) {
  const session = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [summary, setSummary] = useState<SummaryState | null>(null);
  const ids = { email: useId(), password: useId() };
  const H = `h${level}` as "h2";

  const check = (v = { email, password }) => {
    const e = validateLogin(v);
    setErrors(e);
    return (["email", "password"] as const).filter((f) => e[f]).map((f) => ({ id: ids[f], msg: e[f]! }));
  };
  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (busy) return;
    setTried(true);
    const items = check();
    if (items.length) { setSummary({ title: checkTitle(items.length), items }); return; }
    setSummary(null);
    setBusy(true);
    onStart?.();
    const r = await session.signIn({ email, password });
    setBusy(false);
    if (r.ok) { setPassword(""); onDone(r.user); return; }
    setPassword("");
    const fe = r.fieldErrors;
    if (Object.keys(fe).length) {
      setErrors(fe);
      setSummary({ title: checkTitle(Object.keys(fe).length), items: (["email", "password"] as const).filter((f) => fe[f]).map((f) => ({ id: ids[f], msg: fe[f]! })) });
    } else {
      // one generic message for a wrong email or password (the API's own, never which one)
      setSummary({ title: "We couldn't sign you in", line: `${r.message} Check both and try again.` });
    }
  };
  return (
    <div>
      <div className="ac-formhead">
        <H>Welcome back</H>
        <p>Sign in with the email you used to create your account.</p>
      </div>
      <ErrorSummary s={summary} level={level} />
      <form className="ac-form" noValidate onSubmit={submit}>
        <TextField
          id={ids.email} name="email" type="email" label="Email" autoComplete="username" inputMode="email" spellCheck={false} autoCapitalize="none"
          value={email} error={errors.email}
          onChange={(e) => { setEmail(e.target.value); if (tried) check({ email: e.target.value, password }); }}
        />
        <TextField
          id={ids.password} name="password" type="password" label="Password" autoComplete="current-password"
          value={password} error={errors.password}
          onChange={(e) => { setPassword(e.target.value); if (tried) check({ email, password: e.target.value }); }}
        />
        <Button type="submit" variant="primary" size="lg" full loading={busy}>{busy ? "Signing in…" : "Sign in"}</Button>
      </form>
      {switcher}
      <DemoNote />
    </div>
  );
}

function PasswordRule({ value }: { value: string }) {
  const n = Array.from(value).length;
  const bytes = utf8Bytes(value);
  const long = bytes > 72;
  const ok = n >= 12 && !long;
  return (
    <p className={ok ? "ac-rule is-met" : "ac-rule"} aria-hidden="true">
      <Icon name={ok ? "check" : long ? "conditional" : "info"} size={16} />
      <span>12 to 72 characters</span>
      {n ? (
        <span className="ac-rule__n">
          · {n} {n === 1 ? "character" : "characters"}{bytes !== n ? ` (${bytes} bytes)` : ""}{ok ? ", good" : long ? ", too long" : ""}
        </span>
      ) : null}
    </p>
  );
}

export function CreateForm({ level, switcher, onStart, onDone }: FormProps) {
  const session = useSession();
  const [v, setV] = useState({ name: "", email: "", password: "" });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [summary, setSummary] = useState<SummaryState | null>(null);
  const ids = { name: useId(), email: useId(), password: useId() };
  const H = `h${level}` as "h2";
  const order: Field[] = ["name", "email", "password"];

  const check = (x = v) => {
    const e = validateRegister(x);
    setErrors(e);
    return order.filter((f) => e[f]).map((f) => ({ id: ids[f], msg: e[f]! }));
  };
  const set = (f: Field, value: string) => {
    const next = { ...v, [f]: value };
    setV(next);
    if (tried) check(next);
  };
  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (busy) return;
    setTried(true);
    const items = check();
    if (items.length) { setSummary({ title: checkTitle(items.length), items }); return; }
    setSummary(null);
    setBusy(true);
    onStart?.();
    const r = await session.register(v);
    setBusy(false);
    if (r.ok) { setV((x) => ({ ...x, password: "" })); onDone(r.user); return; }
    const fe = r.fieldErrors;
    if (Object.keys(fe).length) {
      setErrors(fe);
      setSummary({ title: checkTitle(Object.keys(fe).length), items: order.filter((f) => fe[f]).map((f) => ({ id: ids[f], msg: fe[f]! })) });
    } else {
      setSummary({ title: "We couldn't create your account", line: r.message });
    }
  };
  return (
    <div>
      <div className="ac-formhead">
        <H>Create your account</H>
        <p>Free. It takes a minute.</p>
      </div>
      <ErrorSummary s={summary} level={level} />
      <form className="ac-form" noValidate onSubmit={submit}>
        <TextField id={ids.name} name="name" label="Name" autoComplete="name" autoCapitalize="words" maxLength={120} value={v.name} error={errors.name} onChange={(e) => set("name", e.target.value)} />
        <TextField
          id={ids.email} name="email" type="email" label="Email" autoComplete="email" inputMode="email" spellCheck={false} autoCapitalize="none"
          hint="We send alerts here. Never shared or sold." value={v.email} error={errors.email} onChange={(e) => set("email", e.target.value)}
        />
        <TextField
          id={ids.password} name="new-password" type="password" label="Password" autoComplete="new-password"
          hint="Use 12 to 72 characters. A few words together is easy to remember. Accented letters and emoji count as 2 to 4 toward the 72."
          after={<PasswordRule value={v.password} />} value={v.password} error={errors.password} onChange={(e) => set("password", e.target.value)}
        />
        <p className="ac-legal">
          By creating an account you agree to the <Link to="/terms">terms</Link> and <Link to="/privacy">privacy notice</Link>.
        </p>
        <Button type="submit" variant="primary" size="lg" full loading={busy}>{busy ? "Creating your account…" : "Create account"}</Button>
      </form>
      {switcher}
    </div>
  );
}

/** "Why have an account?" beside the forms */
export function WhyPanel() {
  const benefit = (icon: "follow" | "bell" | "mail", t: string, line: string) => (
    <li>
      <span className="ac-ic" aria-hidden="true"><Icon name={icon} size={22} /></span>
      <b>{t}</b>
      <small>{line}</small>
    </li>
  );
  return (
    <section className="ac-why">
      <h2>Why have an account?</h2>
      <p className="ac-why__lead">Keep an eye on the places you eat at. We tell you when the City posts a Fail or Closed result for one of them.</p>
      <ul className="ac-benefits" role="list">
        {benefit("follow", "Follow places", "Keep the kitchens you care about in one list.")}
        {benefit("bell", "Get alerts", "See each Fail or Closed result for them, with its date.")}
        {benefit("mail", "Choose your emails", "When a place fails or is closed, or none.")}
      </ul>
      <p className="ac-open"><Icon name="search" size={20} /><span>Searching, the map and every result stay open to everyone. No account needed.</span></p>
      <p className="ac-privacy">
        <Icon name="lock" size={20} />
        <span>
          <b>Your location stays yours</b>
          We use it for each search only and never store it. An account keeps your email, name and the places you follow. <Link to="/privacy">Privacy</Link>
        </span>
      </p>
    </section>
  );
}

/** Sign in / Create account as tabs (the Account screen, signed out) */
export function AuthTabs({ onDone, onStart }: { onDone: (u: User, how: string) => void; onStart?: () => void }) {
  const [tab, setTab] = useState<"signin" | "create">("signin");
  const uid = useId();
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const panel = useRef<HTMLDivElement>(null);
  const focusFirst = useRef(false);
  useEffect(() => {
    if (!focusFirst.current) return;
    focusFirst.current = false;
    panel.current?.querySelector<HTMLInputElement>("input")?.focus();
  }, [tab]);
  const show = (t: "signin" | "create", focusTab = false, focusInput = false) => {
    setTab(t);
    focusFirst.current = focusInput;
    if (focusTab) refs.current[t]?.focus();
  };
  const tabs = [["signin", "Sign in"], ["create", "Create account"]] as const;
  return (
    <section className="ac-panel">
      <h2 className="sr-only">Sign in or create an account</h2>
      <div className="ac-seg ac-tabs" role="tablist" aria-label="Account">
        {tabs.map(([id, label], i) => (
          <button
            key={id}
            ref={(el) => { refs.current[id] = el; }}
            type="button"
            role="tab"
            id={`${uid}-tab-${id}`}
            aria-controls={`${uid}-panel`}
            aria-selected={tab === id}
            tabIndex={tab === id ? 0 : -1}
            onClick={() => { if (tab !== id) show(id); }}
            onKeyDown={(e) => {
              const j = e.key === "ArrowRight" || e.key === "ArrowLeft" ? 1 - i : e.key === "Home" ? 0 : e.key === "End" ? 1 : -1;
              if (j < 0) return;
              e.preventDefault();
              show(tabs[j]![0], true);
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <div ref={panel} className="ac-tabpanel" role="tabpanel" id={`${uid}-panel`} aria-labelledby={`${uid}-tab-${tab}`} tabIndex={-1}>
        {tab === "signin" ? (
          <SignInForm
            level={3}
            onStart={onStart}
            onDone={(u) => onDone(u, `Signed in as ${u.name}.`)}
            switcher={<p className="ac-switch">New to SafePlate? <button type="button" onClick={() => show("create", true, true)}>Create an account</button></p>}
          />
        ) : (
          <CreateForm
            level={3}
            onStart={onStart}
            onDone={(u) => onDone(u, `Account created. Signed in as ${u.name}.`)}
            switcher={<p className="ac-switch">Already have an account? <button type="button" onClick={() => show("signin", true, true)}>Sign in</button></p>}
          />
        )}
      </div>
    </section>
  );
}

/** /login and /register: one form beside "Why have an account?"; success returns to ?next= (same-origin paths only) */
export function AuthPage({ mode }: { mode: "signin" | "create" }) {
  const session = useSession();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const announce = useAnnounce();
  const [started, setStarted] = useState(false);
  const next = safeNext(params.get("next"));
  const qs = next ? `?next=${encodeURIComponent(next)}` : "";
  const title = mode === "signin" ? "Sign in" : "Create account";
  const done = (_u: User, how: string) => {
    announce(how);
    const to = next ?? "/account";
    // a tab's root (Following, Account…) opens as that tab, like a tab tap; anything else replaces this page
    const isTab = (Object.values(TAB_ROOT) as string[]).includes(to.split(/[?#]/)[0]!);
    navigate(to, { replace: true, ...(isTab ? { state: { sp: { nav: "tab" } } } : {}) });
  };
  const already = session.status === "signedIn" && !started && session.user;
  return (
    <Screen title={title} skeleton="form" loading={session.status === "loading"}>
      <MobileHeader back />
      <div className="ac-head">
        <div className="ac-head__t">
          <h1 className="ac-title">{title}</h1>
          <p className="ac-sub">{mode === "signin" ? "Sign in to follow places and get alerts." : "An account lets you follow places and get alerts. Everything else stays open to everyone."}</p>
        </div>
      </div>
      <div className="ac-auth">
        <section className="ac-panel">
          {already ? (
            <div className="ac-already">
              <h2 className="sr-only">Signed in</h2>
              <p>You're signed in as <b>{session.user!.name}</b> ({session.user!.email}).</p>
              <div className="ac-already__acts">
                <Button variant="primary" to={next ?? "/account"} replace state={(Object.values(TAB_ROOT) as string[]).includes((next ?? "/account").split(/[?#]/)[0]!) ? { sp: { nav: "tab" } } : undefined}>{next ? "Continue" : "Go to Account"}</Button>
                {next ? <Button to="/account" replace>Go to Account</Button> : null}
              </div>
            </div>
          ) : mode === "signin" ? (
            <SignInForm
              level={2}
              onStart={() => setStarted(true)}
              onDone={(u) => done(u, `Signed in as ${u.name}.`)}
              switcher={<p className="ac-switch">New to SafePlate? <Link to={`/register${qs}`} replace>Create an account</Link></p>}
            />
          ) : (
            <CreateForm
              level={2}
              onStart={() => setStarted(true)}
              onDone={(u) => done(u, `Account created. Signed in as ${u.name}.`)}
              switcher={<p className="ac-switch">Already have an account? <Link to={`/login${qs}`} replace>Sign in</Link></p>}
            />
          )}
        </section>
        <WhyPanel />
      </div>
    </Screen>
  );
}
