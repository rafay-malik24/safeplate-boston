/**
 * Admin: the demo of the alert trigger. An admin posts an inspection result for a place (search and pick a place,
 * the result incl. Fail / Closed, the date, optional violations) through POST /admin/inspections; the response says
 * how many alerts the trigger created (one per follower, Fail and Closed only), with a link to Following.
 * Non-admins see a calm "admins only" state; signed out, a Sign in prompt that returns here.
 */
import "./admin.css";
import { useEffect, useId, useRef, useState, type FormEvent, type RefObject } from "react";
import type { EstablishmentSummary, ResultCategory } from "@safeplate/shared";
import { MobileHeader, Screen, useAnnounce } from "../../app";
import { DATA_AS_OF, RESULT_TYPES, VIOLATION_TYPES, isApiError, useAdminInspection, useFollowToggle, useSearchPage, useSession } from "../../data";
import { Button, FieldError, Icon, PlacePhoto, ResultMark, SearchField, TextField, formatDate, placeName, plural } from "../../ui";
import { photoOf } from "../following/helpers";
import { DemoNote } from "../login/auth";

const TAB = { sp: { nav: "tab" as const } };
const ALERTS_ON = new Set<ResultCategory>(["fail", "closed"]);
const SEV = { 3: "Critical", 2: "Major", 1: "Minor" } as const;

export default function AdminScreen() {
  const session = useSession();
  return (
    <Screen title="Admin" skeleton="form" loading={session.status === "loading"}>
      <MobileHeader back />
      <div className="ad-head">
        <p className="ad-eyebrow"><Icon name="shield" size={16} />Admin · alert trigger demo</p>
        <h1 className="ad-title">Record an inspection</h1>
        <p className="ad-lead">
          Post an inspection result for a place, the way the City's data load does. A Fail or Closed result makes the database trigger create
          one alert for each person who follows that place.
        </p>
      </div>
      {!session.user ? <SignedOutGate /> : !session.isAdmin ? <NotAdmin name={session.user.name} /> : <AdminForm />}
    </Screen>
  );
}

function SignedOutGate() {
  return (
    <section className="ad-gate">
      <span className="uk-empty__icon" aria-hidden="true"><Icon name="lock" size={24} /></span>
      <h2>Sign in with an admin account</h2>
      <p>This page records demo inspection results, so it needs an admin account.</p>
      <Button variant="primary" icon="login" to="/login?next=%2Fadmin">Sign in</Button>
      <DemoNote />
    </section>
  );
}

function NotAdmin({ name }: { name: string }) {
  return (
    <section className="ad-gate">
      <span className="uk-empty__icon" aria-hidden="true"><Icon name="shield" size={24} /></span>
      <h2>Admins only</h2>
      <p>You're signed in as {name}. This page is for admin accounts. Everything else in SafePlate works the same for you.</p>
      <div className="ad-acts">
        <Button to="/following" state={TAB} icon="follow">Go to Following</Button>
        <Button to="/account" state={TAB} icon="user">Account</Button>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ the form */

interface Done { place: EstablishmentSummary; category: ResultCategory; label: string; date: string; alerts: number; followed: boolean }

function AdminForm() {
  const post = useAdminInspection();
  const announce = useAnnounce();
  const [q, setQ] = useState("");
  const [dq, setDq] = useState("");
  const [place, setPlace] = useState<EstablishmentSummary | null>(null);
  const [code, setCode] = useState<string>("FAIL");
  const [date, setDate] = useState<string>(DATA_AS_OF);
  const [viol, setViol] = useState<Set<string>>(new Set());
  const [showViol, setShowViol] = useState(false);
  const [errors, setErrors] = useState<{ place?: string; date?: string; form?: string }>({});
  const [done, setDone] = useState<Done | null>(null);
  const doneRef = useRef<HTMLDivElement>(null);
  const placeH = useId();
  const dateId = useId();
  const violId = useId();
  const follow = useFollowToggle(place?.licenseNo ?? "");

  useEffect(() => { const t = window.setTimeout(() => setDq(q.trim()), 250); return () => window.clearTimeout(t); }, [q]);
  useEffect(() => { if (done) doneRef.current?.focus(); }, [done]);
  const search = useSearchPage({ ...(dq ? { q: dq } : {}), limit: 6 });
  const items = search.data?.items ?? [];
  const type = RESULT_TYPES.find((t) => t.code === code) ?? RESULT_TYPES[2];

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (post.isPending) return;
    const errs: typeof errors = {};
    if (!place) errs.place = "Choose a place first.";
    if (!date) errs.date = "Enter the inspection date.";
    else if (date > DATA_AS_OF) errs.date = `Use a date on or before ${formatDate(DATA_AS_OF)}, the data's as-of date.`;
    setErrors(errs);
    if (errs.place || errs.date) {
      document.getElementById(errs.place ? placeH : dateId)?.focus();
      return;
    }
    try {
      const r = await post.mutateAsync({ licenseNo: place!.licenseNo, date, resultCode: type.code, violations: [...viol].map((c) => ({ code: c })) });
      setDone({ place: place!, category: type.category, label: type.label, date, alerts: r.alertsCreated, followed: follow.isFollowing });
      announce(`Inspection recorded. ${plural(r.alertsCreated, "alert")} created.`);
    } catch (err) {
      const msg = isApiError(err) ? err.message.replace(/^[a-zA-Z.\d]+: /, "") : "The inspection wasn't recorded. Check your connection and try again.";
      setErrors({ form: msg.charAt(0).toUpperCase() + msg.slice(1) });
    }
  };
  const again = () => {
    setDone(null);
    setViol(new Set());
    setErrors({});
  };

  return (
    <div className="ad-grid">
      <section className="ad-card">
        <h2 className="sr-only">Inspection</h2>
        {done ? (
          <DonePanel done={done} innerRef={doneRef} onAgain={again} />
        ) : (
          <>
            <div className="ad-step">
              <h3 className="ad-step__h" id={placeH} tabIndex={-1}><span className="ad-n" aria-hidden="true">1</span>Place</h3>
              {place ? (
                <div className="ad-sel">
                  <p><b>{placeName(place)}</b><br />{[place.neighborhood, place.address].filter(Boolean).join(" · ")}</p>
                  <ResultMark latest={place.latestResult} size="sm" />
                  <Button size="sm" onClick={() => { setPlace(null); setErrors((x) => ({ ...x, place: undefined })); }}>Change<span className="sr-only"> place</span></Button>
                </div>
              ) : (
                <>
                  <SearchField region="Find a place to inspect" label="Search places by name, cuisine or neighborhood" placeholder="Search places" value={q} onChange={setQ} />
                  <p className="ad-muted" aria-live="polite">{dq ? `${plural(search.data?.total ?? 0, "match", "matches")}${(search.data?.total ?? 0) > items.length ? `, showing ${items.length}` : ""}` : "Recently inspected"}</p>
                  <ul className="ad-places" role="list">
                    {items.map((p) => {
                      const ph = photoOf(p);
                      return (
                        <li key={p.licenseNo}>
                          <button type="button" className="ad-place" onClick={() => { setPlace(p); setErrors((x) => ({ ...x, place: undefined })); }}>
                            <span className="ad-place__ph" aria-hidden="true"><PlacePhoto name={placeName(p)} src={ph?.src} srcSet={ph?.srcSet} sizes="44px" neighborhood={p.neighborhood} result={p.latestResult?.category} small /></span>
                            <span className="ad-place__t"><b>{placeName(p)}</b><small>{[p.neighborhood, p.address].filter(Boolean).join(" · ")}</small></span>
                            <ResultMark latest={p.latestResult} size="sm" />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}
              {errors.place ? <FieldError>{errors.place}</FieldError> : null}
              {place ? (
                <p className="ad-muted">
                  {follow.isFollowing ? "You follow this place, so a Fail or Closed result alerts you too." : "Follow it yourself to see the alert arrive in your own Following."}{" "}
                  <button type="button" className="ad-toggle" style={{ marginLeft: 0 }} aria-pressed={follow.isFollowing} onClick={() => follow.toggle(place)}>
                    <Icon name={follow.isFollowing ? "check" : "follow"} size={18} />{follow.isFollowing ? "Following" : "Follow"}<span className="sr-only"> {placeName(place)}</span>
                  </button>
                </p>
              ) : null}
            </div>
            <form noValidate onSubmit={submit}>
              <div className="ad-step">
                <fieldset className="ad-fs">
                  <legend className="ad-step__h"><span className="ad-n" aria-hidden="true">2</span>Result</legend>
                  <div className="ad-results" style={{ marginTop: 12 }}>
                    {RESULT_TYPES.map((t) => (
                      <label key={t.code} className="ad-radio">
                        <input type="radio" name="result" value={t.code} checked={code === t.code} onChange={() => setCode(t.code)} />
                        <span className="ad-radio__t">
                          <ResultMark category={t.category} label={t.label} size="sm" />
                          <small>{ALERTS_ON.has(t.category) ? "Creates an alert for each follower" : "No alert"}</small>
                        </span>
                        <span className="ad-rdot" aria-hidden="true" />
                      </label>
                    ))}
                  </div>
                </fieldset>
              </div>
              <div className="ad-step">
                <h3 className="ad-step__h"><span className="ad-n" aria-hidden="true">3</span>Date and violations</h3>
                <TextField
                  id={dateId} className="ad-date" type="date" label="Inspection date" max={DATA_AS_OF} value={date} required
                  hint={`On or before ${formatDate(DATA_AS_OF)}. One inspection per place per day.`} error={errors.date}
                  onChange={(e) => setDate(e.target.value)}
                />
                <button type="button" className="ad-toggle" aria-expanded={showViol} aria-controls={violId} onClick={() => setShowViol((s) => !s)}>
                  <span>{viol.size ? `Violations cited: ${viol.size}` : "Add violations cited (optional)"}</span>
                  <Icon name="chevron-down" size={18} />
                </button>
                <fieldset className="ad-fs" id={violId} hidden={!showViol}>
                  <legend className="sr-only">Violations cited</legend>
                  <ul className="ad-viols" role="list">
                    {VIOLATION_TYPES.slice().sort((a, b) => b.severity - a.severity || a.description.localeCompare(b.description)).map((v) => (
                      <li key={v.code}>
                        <label className="ad-viol">
                          <input
                            type="checkbox" checked={viol.has(v.code)}
                            onChange={(e) => setViol((s) => { const n = new Set(s); if (e.target.checked) n.add(v.code); else n.delete(v.code); return n; })}
                          />
                          <span>{v.plain}<small>{SEV[v.severity]} · City wording: {v.description}</small></span>
                        </label>
                      </li>
                    ))}
                  </ul>
                </fieldset>
              </div>
              <div className="ad-submit">
                {errors.form ? <div role="alert"><FieldError>{errors.form}</FieldError></div> : null}
                <Button type="submit" variant="primary" size="lg" icon="plus" loading={post.isPending}>{post.isPending ? "Recording…" : "Record inspection"}</Button>
              </div>
            </form>
          </>
        )}
      </section>
      <HowItWorks />
    </div>
  );
}

function DonePanel({ done, innerRef, onAgain }: { done: Done; innerRef: RefObject<HTMLDivElement | null>; onAgain: () => void }) {
  const name = placeName(done.place);
  const fires = ALERTS_ON.has(done.category);
  const line = !fires
    ? `${done.label} results don't create alerts: the trigger only fires on Fail or Closed.`
    : done.alerts
      ? `One for each person who follows ${name}. They see it in Following and on the bell, unread until they open it.`
      : `Nobody follows ${name} yet, so the trigger had no one to alert.`;
  return (
    <div className="ad-done" ref={innerRef} tabIndex={-1}>
      <div className="ad-done__top">
        <Icon name="check" size={22} />
        <h3 className="ad-step__h" style={{ margin: 0 }}>Inspection recorded for {name}</h3>
      </div>
      <ResultMark category={done.category} label={done.label} date={done.date} />
      <p className="ad-count"><b>{done.alerts}</b><span>{done.alerts === 1 ? "alert created" : "alerts created"}</span></p>
      <p>{line}</p>
      {fires && done.alerts && !done.followed ? (
        <p className="ad-muted">Alerts go to each follower's own inbox. To see one as a follower, sign out and sign in as a person who follows {name}.</p>
      ) : null}
      <div className="ad-acts">
        <Button variant="primary" to="/following" state={TAB} icon="bell">See alerts in Following</Button>
        <Button icon="plus" onClick={onAgain}>Record another</Button>
      </div>
    </div>
  );
}

function HowItWorks() {
  return (
    <section className="ad-card ad-how">
      <h2>How the trigger works</h2>
      <ol>
        <li><span>This form adds one inspection row, the way the City's data load does.</span></li>
        <li><span>After the insert, the database trigger looks at the result.</span></li>
        <li><span>For Fail or Closed, it adds one alert for each person who follows the place. Pass and Conditional add none.</span></li>
        <li><span>Followers see the alert in Following and on the bell, with the inspection date.</span></li>
      </ol>
      <p className="ad-muted">Data: City of Boston, Analyze Boston. Results recorded here are demo rows; they show up on the place's page like any other inspection.</p>
    </section>
  );
}
