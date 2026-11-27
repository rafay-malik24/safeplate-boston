/**
 * /fx/view/:id: one component, full-bleed, fully interactive, with the scaffolding its slot needs.
 * Follows the lab's palette/type/theme/reduced-motion live unless the URL pins them. The lab posts
 * {type: "fx:replay"} to remount it from the start.
 */
import { Suspense, useCallback, useEffect, useState, type ComponentType } from "react";
import { useParams } from "react-router";
import { useApplyTokens } from "../../design/applyTokens";
import { AnnouncerProvider } from "../../lib/announce";
import { DemoAfter, DemoFooterNote, DemoHero, DemoLead, DemoPage, LabNotice } from "../kit/demo";
import { FxEnvProvider } from "../kit/env";
import { ScrollTrigger } from "../kit/gsap";
import { SlotProvider, type TransitionProps } from "../kit/slot";
import { SmoothScroll } from "../kit/SmoothScroll";
import { fxById, lazyFx, type FxEntry } from "../registry";
import type { FxPage } from "../types";
import { useFxSettings } from "./settings";

function useReplayKey() {
  const [key, setKey] = useState(0);
  useEffect(() => {
    const on = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || (e.data as { type?: string })?.type !== "fx:replay") return;
      window.scrollTo(0, 0);
      setKey((k) => k + 1);
    };
    window.addEventListener("message", on);
    return () => window.removeEventListener("message", on);
  }, []);
  useEffect(() => {
    if (key) requestAnimationFrame(() => ScrollTrigger.refresh());
  }, [key]);
  return key;
}

function TransitionDemo({ Component }: { Component: ComponentType<TransitionProps> }) {
  const [page, setPage] = useState<"a" | "b">("a");
  return (
    <Component pageKey={page}>
      <section className="flex min-h-svh flex-col justify-end px-5 pb-16 pt-28 md:px-12">
        <p className="font-mono text-xs uppercase tracking-[0.08em] text-muted">{page === "a" ? "Page 1 of 2 · Home" : "Page 2 of 2 · Nearby"}</p>
        <h1 className="fx-display mt-4 max-w-4xl text-[clamp(2.75rem,8vw,7rem)] leading-[0.92]">
          {page === "a" ? "Know the kitchen before you order." : "What's safe to eat near you"}
        </h1>
        <div className="mt-10">
          <button type="button" onClick={() => setPage(page === "a" ? "b" : "a")} className="inline-flex h-12 items-center rounded-full bg-ink px-6 font-semibold text-bg">
            {page === "a" ? "Go to Nearby" : "Back to Home"}
          </button>
        </div>
      </section>
    </Component>
  );
}

function Stage({ fx }: { fx: FxEntry }) {
  const Component = lazyFx(fx.id)!;
  const isNav = fx.slots.includes("nav");
  const isPreloader = fx.slots.includes("preloader");
  const isTransition = fx.slots.includes("transition");
  const isFooter = fx.slots.includes("footer");
  const asHero = fx.family === "hero";
  const asPage = fx.family === "feature";

  if (isTransition)
    return (
      <main id="main" tabIndex={-1} className="outline-none">
        <TransitionDemo Component={Component as unknown as ComponentType<TransitionProps>} />
      </main>
    );
  if (isNav)
    return (
      <>
        <SlotProvider role="chrome">
          <Component />
        </SlotProvider>
        <main id="main" tabIndex={-1} className="outline-none">
          <DemoPage />
        </main>
      </>
    );
  if (isPreloader)
    return (
      <>
        <SlotProvider role="chrome">
          <Component />
        </SlotProvider>
        <main id="main" tabIndex={-1} className="outline-none">
          <DemoHero />
          <DemoAfter />
        </main>
      </>
    );
  if (isFooter)
    return (
      <>
        <main id="main" tabIndex={-1} className="outline-none">
          <DemoLead title={fx.name} note={`${fx.id} · scroll to the end`} />
          <DemoAfter />
        </main>
        <SlotProvider role="chrome">
          <Component />
        </SlotProvider>
      </>
    );
  return (
    <>
      <main id="main" tabIndex={-1} className="outline-none">
        {!asHero && !asPage && <DemoLead title={fx.name} note={`${fx.id} · ${fx.hint ?? "scroll to play"}`} />}
        <SlotProvider role={asHero ? "hero" : asPage ? "page" : "section"}>
          <Component />
        </SlotProvider>
        {!asPage && <DemoAfter />}
      </main>
      <DemoFooterNote />
    </>
  );
}

export default function FxView() {
  const { id = "" } = useParams();
  const [settings] = useFxSettings();
  useApplyTokens(settings);
  const replay = useReplayKey();
  const fx = fxById(id);
  const [notice, setNotice] = useState<string | null>(null);
  const go = useCallback((page: FxPage) => {
    setNotice(page === "home" ? "In a composed build this returns Home." : `In a composed build this opens ${page}.`);
    window.setTimeout(() => setNotice(null), 2200);
  }, []);

  useEffect(() => {
    document.title = fx ? `${fx.id} ${fx.name} · SafePlate FX` : "Component not found · SafePlate FX";
  }, [fx]);

  // Heroes wait for a preloader only when one plays (never in a hero's own preview).
  useEffect(() => {
    const root = document.documentElement;
    const reduce = settings.rm || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    root.dataset.preloader = fx?.slots.includes("preloader") && !reduce ? "on" : "off";
    const done = () => (root.dataset.preloader = "done");
    window.addEventListener("sp:preloader-done", done);
    return () => window.removeEventListener("sp:preloader-done", done);
  }, [fx, settings.rm, replay]);

  if (!fx)
    return (
      <main className="p-8">
        <h1 className="text-2xl font-semibold">Component not found</h1>
        <p className="mt-2">
          <a className="underline" href="/fx">Back to the FX lab</a>
        </p>
      </main>
    );

  return (
    <AnnouncerProvider>
      <FxEnvProvider settings={settings} host="lab" go={go}>
        <a href="#main" className="skip-link">Skip to content</a>
        <SmoothScroll>
          <Suspense fallback={<p role="status" className="p-8">Loading {fx.id}…</p>}>
            <Stage key={replay} fx={fx} />
          </Suspense>
        </SmoothScroll>
        {notice && <LabNotice>{notice}</LabNotice>}
      </FxEnvProvider>
    </AnnouncerProvider>
  );
}
