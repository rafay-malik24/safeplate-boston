/**
 * The Search field + suggestions (design-lab/ui/search.js): a combobox (aria-expanded / -controls /
 * -activedescendant, arrow keys, Enter, Escape) over a listbox. Empty: recent searches (this device only, clearable),
 * cuisines and the neighborhoods nearest you. Typing: "Search for …" with its count, restaurants with their dated
 * result, neighborhoods and cuisines. Desktop: a dropdown under the field; phone: inline under the sticky field
 * (the page hides the results meanwhile) with a Cancel button.
 */
import { forwardRef, useEffect, useId, useImperativeHandle, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { EstablishmentSummary, Neighborhood } from "@safeplate/shared";
import { CUISINE_GROUPS, useSearch, type QueryOf } from "../../data";
import { Button, Icon, IconButton, ResultMark, cx, placeName, plural } from "../../ui";
import { slug } from "../restaurant/facts";
import { groupPhoto, orderHoods } from "./Facets";
import type { Recent } from "./recents";

export type Choice =
  | { kind: "query"; value: string }
  | { kind: "place"; place: EstablishmentSummary }
  | { kind: "hood"; slug: string; label: string }
  | { kind: "cuisine"; id: string }
  | { kind: "recent"; recent: Recent };

export interface FieldHandle { focus(): void; close(): void }

export interface FieldProps {
  /** the committed query (the URL's q) */
  value: string;
  mobile: boolean;
  open: boolean;
  setOpen: (open: boolean) => void;
  onChoose: (c: Choice) => void;
  recents: Recent[];
  onClearRecents: () => void;
  hoods: Neighborhood[];
  /** the page's current query (for the "Search for …" count with the filters that are on) */
  base: QueryOf<"search">;
  /** phone: where the inline suggestions go (under the sticky bar, in the page flow) */
  host?: HTMLElement | null;
  autoFocus?: boolean;
  announce: (t: string) => void;
}

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");

function useDebounced<T>(v: T, ms: number) {
  const [d, setD] = useState(v);
  useEffect(() => { const t = window.setTimeout(() => setD(v), ms); return () => window.clearTimeout(t); }, [v, ms]);
  return d;
}

function hl(text: string, t: string): ReactNode {
  const i = norm(text).indexOf(t);
  if (!t || i < 0) return text;
  return <>{text.slice(0, i)}<b>{text.slice(i, i + t.length)}</b>{text.slice(i + t.length)}</>;
}

interface Opt { id: string; choice: Choice; node: ReactNode; cls?: string }

export const Field = forwardRef<FieldHandle, FieldProps>(function Field(props, ref) {
  const { value, mobile, open, setOpen, onChoose, recents, onClearRecents, hoods, base, host, autoFocus, announce } = props;
  const uid = useId();
  const lb = `${uid}-lb`;
  const input = useRef<HTMLInputElement>(null);
  const zone = useRef<HTMLDivElement>(null);
  const [text, setText] = useState(value);
  const [active, setActive] = useState(-1);
  const suppress = useRef(false);
  useEffect(() => { setText(value); }, [value]);
  useImperativeHandle(ref, () => ({ focus: () => input.current?.focus({ preventScroll: true }), close: () => setOpen(false) }), [setOpen]);
  useEffect(() => { if (autoFocus) input.current?.focus({ preventScroll: true }); }, [autoFocus]);

  const t = norm(text.trim());
  const dt = useDebounced(text.trim(), 160);
  const typed = open && dt.length > 0;
  const placesQ = useSearch({ q: dt, sort: "relevance", limit: 5, ...(base.lat != null ? { lat: base.lat, lng: base.lng } : {}) }, { enabled: typed });
  const countQ = useSearch({ ...base, q: dt, limit: 1 }, { enabled: typed });
  // picking a neighborhood or cuisine starts a fresh search, so their counts are Boston-wide (no filters)
  const allQ = useSearch({ limit: 1 }, { enabled: open });
  const every = allQ.data?.facets;

  const opts: Opt[] = [];
  const groups: { label: string; cls?: string; items: Opt[] }[] = [];
  const opt = (choice: Choice, node: ReactNode, cls?: string): Opt => { const o = { id: `${uid}-o${opts.length}`, choice, node, cls }; opts.push(o); return o; };
  const disc = (icon: "history" | "pin" | "search" | "store" | "utensils") => <span className="sr-sug__disc" aria-hidden="true"><Icon name={icon} size={20} /></span>;
  const txt = (main: ReactNode, line?: ReactNode) => <span className="sr-sug__txt"><span className="sr-sug__main">{main}</span>{line ? <span className="sr-sug__line">{line}</span> : null}</span>;
  const hoodCount = (n: Neighborhood) => every?.neighborhood.find((x) => x.id === n.id)?.count;
  const ordered = useMemo(() => orderHoods(hoods), [hoods]);

  if (!t) {
    if (recents.length) groups.push({ label: "Recent searches", items: recents.map((r) => opt({ kind: "recent", recent: r }, <>{disc("history")}{txt(r.label, r.kind === "hood" ? "Neighborhood" : r.kind === "cuisine" ? "Cuisine" : r.kind === "place" ? "Restaurant" : null)}</>)) });
    groups.push({ label: "Cuisines", cls: "sr-sug__grp--tiles", items: CUISINE_GROUPS.map((g) => opt({ kind: "cuisine", id: g.id }, <><span className="sr-sug__ph" aria-hidden="true">{groupPhoto(g.id) ? <img src={groupPhoto(g.id)!} alt="" loading="lazy" decoding="async" /> : null}</span><span>{g.label}</span></>, "sr-sug__tile")) });
    groups.push({ label: "Neighborhoods near you", items: ordered.slice(0, 4).map((n) => { const c = hoodCount(n); return opt({ kind: "hood", slug: slug(n.name), label: n.name }, <>{disc("pin")}{txt(n.name, c != null ? plural(c, "kitchen") : null)}</>); }) });
  } else {
    const n = countQ.data && dt === text.trim() ? countQ.data.total : null;
    groups.push({ label: "", items: [opt({ kind: "query", value: text.trim() }, <>{disc("search")}{txt(<>Search for “<b>{text.trim()}</b>”</>, n != null ? plural(n, "kitchen") : "Searching…")}</>)] });
    const places = (placesQ.data?.items ?? []).filter((p) => norm(placeName(p)).includes(t) || t.split(/\s+/).every((w) => norm(placeName(p)).includes(w))).slice(0, 5);
    if (places.length && dt === text.trim()) groups.push({ label: "Restaurants", items: places.map((p) => opt({ kind: "place", place: p }, <>
      {disc("store")}
      {txt(hl(placeName(p), t), [p.neighborhood, p.cuisine].filter(Boolean).join(" · "))}
      <span className="sr-sug__end"><ResultMark latest={p.latestResult} size="sm" /></span>
    </>, "sr-sug__opt--place")) });
    const hs = ordered.filter((x) => norm(x.name).includes(t)).sort((a, b) => Number(norm(b.name).startsWith(t)) - Number(norm(a.name).startsWith(t))).slice(0, 3);
    if (hs.length) groups.push({ label: "Neighborhoods", items: hs.map((x) => { const c = hoodCount(x); return opt({ kind: "hood", slug: slug(x.name), label: x.name }, <>{disc("pin")}{txt(hl(x.name, t), c != null ? plural(c, "kitchen") : null)}</>); }) });
    const cs = CUISINE_GROUPS.filter((g) => norm(g.label).includes(t) || g.has.some((c) => norm(c).startsWith(t))).slice(0, 3);
    if (cs.length) groups.push({ label: "Cuisines", items: cs.map((g) => { const c = every?.cuisine.find((x) => x.value === g.id)?.count; return opt({ kind: "cuisine", id: g.id }, <>{disc("utensils")}{txt(hl(g.label, t), c != null ? plural(c, "kitchen") : null)}</>); }) });
  }

  useEffect(() => { setActive(-1); }, [t, open]);
  const activeId = active >= 0 && opts[active] ? opts[active]!.id : undefined;
  useEffect(() => {
    if (!activeId) return;
    document.getElementById(activeId)?.scrollIntoView({ block: "nearest" });
  }, [activeId]);

  const choose = (c: Choice) => { setOpen(false); onChoose(c); };
  const submit = () => choose({ kind: "query", value: text.trim() });

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) { setOpen(true); return; }
      const n = opts.length;
      if (!n) return;
      let i = active + (e.key === "ArrowDown" ? 1 : -1);
      if (i >= n) i = 0;
      if (i < 0) i = n - 1;
      setActive(i);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (open && opts[active]) choose(opts[active]!.choice);
      else submit();
    } else if (e.key === "Escape") {
      if (open) { e.preventDefault(); setOpen(false); }
      else if (text || value) { e.preventDefault(); setText(""); choose({ kind: "query", value: "" }); }
    }
  };

  const inZone = (el: EventTarget | null) => !!el && el instanceof Node && (!!zone.current?.contains(el) || !!host?.contains(el));
  const showClear = !t && recents.length > 0;

  const listbox = (
    <div className={cx("sr-sug", mobile ? "sr-sug--inline" : "sr-sug--drop")} hidden={!open} onPointerDown={(e) => { if (!(e.target as HTMLElement).closest("button")) e.preventDefault(); }}>
      <div className="sr-sug__lb" role="listbox" id={lb} aria-label="Search suggestions">
        {groups.map((g, gi) => (
          <div key={gi} className={cx("sr-sug__grp", g.cls)} role="group" aria-label={g.label || "Search"}>
            {g.label ? <div className="sr-sug__h" aria-hidden="true">{g.label}</div> : null}
            <div className="sr-sug__items">
              {g.items.map((o) => (
                <div key={o.id} id={o.id} role="option" aria-selected={activeId === o.id} className={cx("sr-sug__opt", o.cls, activeId === o.id && "is-active")}
                  onClick={() => choose(o.choice)} onPointerMove={() => { const i = opts.indexOf(o); if (i !== active) setActive(i); }}>
                  {o.node}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      {showClear ? (
        <div className="sr-sug__foot">
          <Button variant="tertiary" size="sm" onClick={() => { onClearRecents(); input.current?.focus({ preventScroll: true }); announce("Recent searches cleared."); }}>Clear recent searches</Button>
        </div>
      ) : null}
    </div>
  );

  return (
    <div
      ref={zone}
      className={cx("sr-field", open && "is-open")}
      onBlur={(e) => { if (open && !inZone(e.relatedTarget)) setOpen(false); }}
    >
      <div className="sr-qrow">
        <form role="search" aria-label="Search results" className="uk-search uk-search--md sr-search" onSubmit={(e) => { e.preventDefault(); submit(); }}>
          <label className="sr-only" htmlFor={`${uid}-in`}>Search restaurants, cuisines, neighborhoods</label>
          <Icon name="search" size={20} className="uk-search__icon" />
          <input
            ref={input}
            id={`${uid}-in`}
            type="search"
            className="uk-search__input"
            placeholder={mobile ? "Name, cuisine or neighborhood" : "Search restaurants, cuisines, neighborhoods"}
            autoComplete="off"
            enterKeyHint="search"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={open}
            aria-controls={lb}
            aria-activedescendant={open ? activeId : undefined}
            value={text}
            maxLength={100}
            onChange={(e) => { setText(e.target.value); if (!open) setOpen(true); }}
            onFocus={() => { if (suppress.current) suppress.current = false; else setOpen(true); }}
            onClick={() => { if (!open) setOpen(true); }}
            onKeyDown={onKey}
          />
          {text ? (
            <IconButton icon="close" label="Clear search text" className="uk-search__clear sr-qclear"
              onClick={() => { const had = !!value; setText(""); input.current?.focus({ preventScroll: true }); setOpen(true); if (had) onChoose({ kind: "query", value: "" }); }} />
          ) : null}
          {mobile ? null : listbox}
        </form>
        {mobile && open ? (
          <button type="button" className="sr-cancel" onClick={() => { setText(value); setOpen(false); suppress.current = true; input.current?.focus({ preventScroll: true }); }}>Cancel</button>
        ) : null}
      </div>
      {mobile && host ? createPortal(listbox, host) : null}
    </div>
  );
});
