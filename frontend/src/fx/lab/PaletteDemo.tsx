/**
 * /fx/palette/:id?theme=…: a palette applied to a full nav + hero (the best available built ones),
 * followed by real UI in that palette: buttons, links, a result card with status stickers, form
 * control, focus ring, muted text. Pinned by URL so the Color tab can show every palette at once.
 */
import { Suspense, useEffect, useMemo } from "react";
import { useParams } from "react-router";
import { useApplyTokens } from "../../design/applyTokens";
import { paletteById, PALETTE_IDS, type PaletteId } from "../../design/palettes";
import { StatusBadge } from "../../components/StatusBadge";
import { AnnouncerProvider } from "../../lib/announce";
import { DemoHero } from "../kit/demo";
import { FxEnvProvider } from "../kit/env";
import { SlotProvider } from "../kit/slot";
import { SmoothScroll } from "../kit/SmoothScroll";
import { fxById, lazyFx } from "../registry";
import { sanitize, urlOverrides } from "./settings";

const PREFERRED_HEROES = ["H01", "H02", "H05", "H03"];
const PREFERRED_NAVS = ["N01", "N03", "N00"];

export default function PaletteDemo() {
  const { id = "D1" } = useParams();
  const q = new URLSearchParams(window.location.search);
  const palette = (PALETTE_IDS.includes(id as PaletteId) ? id : "D1") as PaletteId;
  const settings = useMemo(() => sanitize({ ...urlOverrides(), palette }), [palette]);
  useApplyTokens(settings);
  const heroId = q.get("hero") ?? PREFERRED_HEROES.find((h) => fxById(h));
  const navId = q.get("nav") ?? PREFERRED_NAVS.find((n) => fxById(n));
  const Hero = lazyFx(heroId);
  const Nav = lazyFx(navId);
  const p = paletteById(palette);
  useEffect(() => {
    document.title = `Palette ${p.id} ${p.name} · SafePlate FX`;
  }, [p]);

  return (
    <AnnouncerProvider>
      <FxEnvProvider settings={settings} host="lab">
        <a href="#main" className="skip-link">Skip to content</a>
        <SmoothScroll>
          <Suspense fallback={null}>
            {Nav && (
              <SlotProvider role="chrome">
                <Nav />
              </SlotProvider>
            )}
          </Suspense>
          <main id="main" tabIndex={-1} className="outline-none">
            <Suspense fallback={<DemoHero />}>
              {Hero ? (
                <SlotProvider role="hero">
                  <Hero />
                </SlotProvider>
              ) : (
                <DemoHero />
              )}
            </Suspense>
            <section aria-labelledby="ui-h" className="border-t border-line px-5 py-16 md:px-12">
              <h2 id="ui-h" className="fx-display text-3xl md:text-5xl">
                {p.name} in use
              </h2>
              <p className="mt-3 max-w-2xl text-muted">Muted text for dates and secondary details. <a href="#main" className="font-semibold text-accent-text underline">An inline link</a> in the accent.</p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button type="button" className="inline-flex h-12 items-center rounded-full bg-primary px-6 font-semibold text-on-primary">Check where I am</button>
                <button type="button" className="inline-flex h-12 items-center rounded-full bg-accent px-6 font-semibold text-on-accent">Follow</button>
                <button type="button" className="inline-flex h-12 items-center rounded-full border-2 border-line-strong px-6 font-semibold">How we read a result</button>
              </div>
              <div className="mt-8 grid gap-4 md:grid-cols-3">
                {(["pass", "conditional", "fail"] as const).map((c, i) => (
                  <article key={c} className="rounded-2xl border border-line bg-surface p-5">
                    <h3 className="text-lg font-semibold">{["Bramble Bagel Co.", "Harbor Noodle House", "Corner Slice"][i]}</h3>
                    <p className="text-sm text-muted">{["Jamaica Plain", "Chinatown", "Allston"][i]} · inspected {["Nov 12", "Oct 30", "Nov 3"][i]}, 2026</p>
                    <div className="mt-4">
                      <StatusBadge category={c} />
                    </div>
                  </article>
                ))}
              </div>
              <label className="mt-8 block max-w-md">
                <span className="text-sm font-semibold">Search restaurants</span>
                <input type="search" placeholder="Name, street, or neighborhood" className="mt-1 h-12 w-full rounded-xl border-2 border-line-strong bg-surface px-4 placeholder:text-muted" />
              </label>
            </section>
          </main>
        </SmoothScroll>
      </FxEnvProvider>
    </AnnouncerProvider>
  );
}
