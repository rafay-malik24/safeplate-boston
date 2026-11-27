/**
 * /style-lab/preview/:section/:variant: one variant as a full, interactive page.
 * Follows the viewer's palette/type/theme live (BroadcastChannel + storage events);
 * URL params (?palette=&type=&theme=) pin a combination for Expand links and tests.
 */
import { lazy, Suspense, useEffect, useMemo } from "react";
import { useParams } from "react-router";
import { useApplyTokens } from "../design/applyTokens";
import { AnnouncerProvider } from "../lib/announce";
import { useLabSettings } from "../lib/labSettings";
import { SECTIONS } from "./registry";

export default function Preview() {
  const { section, variant } = useParams();
  const [settings] = useLabSettings();
  useApplyTokens(settings);

  const meta = SECTIONS.find((s) => s.id === section);
  const v = meta?.variants.find((x) => x.id === variant);
  const Component = useMemo(() => (v ? lazy(v.load) : null), [v]);

  useEffect(() => {
    document.title = meta && v ? `${meta.title} ${v.id}: ${v.name} · SafePlate Style Lab` : "Preview not found · SafePlate Style Lab";
  }, [meta, v]);

  if (!meta || !v || !Component)
    return (
      <main className="p-8">
        <h1 className="text-2xl font-semibold">Preview not found</h1>
        <p className="mt-2"><a className="underline" href="/style-lab">Back to the Style Lab</a></p>
      </main>
    );

  return (
    <AnnouncerProvider>
      <Suspense fallback={<p role="status" className="p-8">Loading preview…</p>}>
        <Component />
      </Suspense>
    </AnnouncerProvider>
  );
}
