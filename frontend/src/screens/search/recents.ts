/**
 * Recent searches: kept in this browser's localStorage only (up to 5), never sent anywhere, cleared by the
 * "Clear recent searches" button. Every access is guarded (private windows and blocked storage just mean no recents).
 */
import { useCallback, useState } from "react";

export interface Recent {
  kind: "q" | "hood" | "cuisine" | "place";
  /** the query text, neighborhood slug, cuisine group id or license no. */
  value: string;
  label: string;
}
const KEY = "safeplate-recent-searches";
const MAX = 5;

function read(): Recent[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    const v: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(v)) return [];
    return v.filter((x): x is Recent =>
      !!x && typeof x === "object" && ["q", "hood", "cuisine", "place"].includes((x as Recent).kind)
      && typeof (x as Recent).value === "string" && typeof (x as Recent).label === "string"
      && (x as Recent).value.length <= 120 && (x as Recent).label.length <= 120).slice(0, MAX);
  } catch {
    return [];
  }
}
function write(list: Recent[]) {
  try {
    if (list.length) window.localStorage.setItem(KEY, JSON.stringify(list));
    else window.localStorage.removeItem(KEY);
  } catch { /* storage blocked: recents live for this page view only */ }
}

export function useRecents() {
  const [list, setList] = useState<Recent[]>(read);
  const add = useCallback((r: Recent) => {
    setList((cur) => {
      const next = [r, ...cur.filter((x) => !(x.kind === r.kind && x.value === r.value))].slice(0, MAX);
      write(next);
      return next;
    });
  }, []);
  const clear = useCallback(() => { write([]); setList([]); }, []);
  return { list, add, clear };
}
