/**
 * /fx/compose?b=<build line>: the assembled landing build, live and fully interactive. Pages: "home"
 * (hero + sections) and one screen per feature pick (F1–F8). Nav links and CTAs call go(page), which
 * plays the build's transition; focus moves to the new page's h1 and the change is announced.
 * The composer (parent window) can post {type: "fx:page", page} and {type: "fx:replay"}.
 */
import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from "react";
import { applyTokens } from "../../design/applyTokens";
import { AnnouncerProvider, useAnnounce } from "../../lib/announce";
import { FxEnvProvider } from "../kit/env";
import { ScrollTrigger } from "../kit/gsap";
import { SlotProvider, type TransitionProps } from "../kit/slot";
import { SmoothScroll } from "../kit/SmoothScroll";
import { featureVariant, lazyFx } from "../registry";
import { FEATURES, type FeatureId, type FxPage } from "../types";
import { buildFromQuery, type Build } from "./build";
import { sanitize } from "./settings";

function Slot({ id, role, index = 0, minH = "min-h-[50vh]" }: { id: string | null; role: "hero" | "section" | "page" | "chrome"; index?: number; minH?: string }) {
  const C = lazyFx(id);
  if (!C) return null;
  return (
    <SlotProvider role={role} index={index}>
      <Suspense fallback={<div className={role === "chrome" ? "" : minH} aria-hidden="true" />}>
        <C />
      </Suspense>
    </SlotProvider>
  );
}

function PassThrough({ children }: TransitionProps) {
  return <>{children}</>;
}

function Pages({ build, page }: { build: Build; page: FxPage }) {
  if (page === "home")
    return (
      <>
        {build.hero ? <Slot id={build.hero} role="hero" minH="min-h-svh" /> : <h1 className="sr-only">SafePlate Boston</h1>}
        {build.sections.map((s, i) => (s ? <Slot key={`${s}-${i}`} id={s} role="section" index={i} /> : null))}
      </>
    );
  const f = featureVariant(page as FeatureId, build.features[page as FeatureId]);
  return f ? <Slot id={f.id} role="page" minH="min-h-svh" /> : <h1 className="px-5 pt-32 text-3xl">{FEATURES.find((x) => x.id === page)?.page} (not built yet)</h1>;
}

function Composed({ build, rm }: { build: Build; rm: boolean }) {
  const settings = useMemo(() => sanitize({ palette: build.palette, type: build.type, theme: build.theme, rm }), [build, rm]);
  const [page, setPage] = useState<FxPage>("home");
  const [detail, setDetail] = useState<string | undefined>();
  const [replay, setReplay] = useState(0);
  const announce = useAnnounce();
  const pending = useRef(false);

  useEffect(() => applyTokens(settings), [settings]);

  // Tell heroes whether a preloader will play (they start their entrance on sp:preloader-exit).
  useEffect(() => {
    const root = document.documentElement;
    const reduce = rm || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    root.dataset.preloader = build.preloader && !reduce ? "on" : "off";
    const done = () => (root.dataset.preloader = "done");
    window.addEventListener("sp:preloader-done", done);
    return () => window.removeEventListener("sp:preloader-done", done);
  }, [build.preloader, rm, replay]);

  const go = useCallback((p: FxPage, opts?: { detail?: string }) => {
    pending.current = true;
    setDetail(opts?.detail);
    setPage(p);
  }, []);

  const onSwapped = useCallback(() => {
    if (!pending.current) return;
    pending.current = false;
    window.scrollTo(0, 0);
    requestAnimationFrame(() => {
      ScrollTrigger.refresh();
      const h1 = document.querySelector<HTMLElement>("main h1");
      if (h1) {
        h1.tabIndex = -1;
        h1.focus({ preventScroll: true });
      }
      announce(page === "home" ? "Home" : FEATURES.find((f) => f.id === page)?.page ?? String(page));
    });
  }, [announce, page]);

  useEffect(() => {
    const on = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      const d = e.data as { type?: string; page?: FxPage };
      if (d.type === "fx:page" && d.page) go(d.page);
      if (d.type === "fx:replay") {
        window.scrollTo(0, 0);
        setPage("home");
        setReplay((r) => r + 1);
      }
    };
    window.addEventListener("message", on);
    return () => window.removeEventListener("message", on);
  }, [go]);

  // Without a transition component, the swap happens immediately.
  const T = (lazyFx(build.transition) as ComponentType<TransitionProps> | null) ?? PassThrough;
  useEffect(() => {
    if (!build.transition) onSwapped();
  }, [page, build.transition, onSwapped]);

  return (
    <FxEnvProvider settings={settings} host="composer" page={page} detail={detail} go={go}>
      <a href="#main" className="skip-link">Skip to content</a>
      <SmoothScroll>
        <div key={replay}>
          <Slot id={build.nav} role="chrome" />
          <Slot id={build.preloader} role="chrome" />
          <Suspense fallback={null}>
            <T pageKey={`${page}:${detail ?? ""}`} onSwapped={onSwapped}>
              <main id="main" tabIndex={-1} className="outline-none">
                <Pages build={build} page={page} />
              </main>
            </T>
          </Suspense>
          <Slot id={build.footer} role="chrome" />
        </div>
      </SmoothScroll>
    </FxEnvProvider>
  );
}

export default function ComposedPage(): ReactNode {
  const build = useMemo(() => buildFromQuery(window.location.search), []);
  const rm = new URLSearchParams(window.location.search).get("rm") === "1";
  useEffect(() => {
    document.title = "Composed build · SafePlate FX";
  }, []);
  return (
    <AnnouncerProvider>
      <Composed build={build} rm={rm} />
    </AnnouncerProvider>
  );
}
