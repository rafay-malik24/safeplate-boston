/**
 * Routes: the /fx lab (dev tooling, unchanged) and the app (docs/APP_BUILD_BRIEF.md). App screens load lazily;
 * the shell shows the route's skeleton while a screen's code loads (NavStage), and every chunk is warmed once
 * the first page is idle (routes.ts preloadScreens).
 */
import { lazy, Suspense, type ReactNode } from "react";
import { createBrowserRouter, Navigate, type RouteObject } from "react-router";
import { ALL_SCREENS } from "./routes";

// Phase 1B FX lab (effects library + composer): kept as-is.
const FxLab = lazy(() => import("../fx/lab/FxLab"));
const FxView = lazy(() => import("../fx/lab/FxView"));
// The builder UI is dev-only (GSAP Standard License, ADR-012): it never reaches a production build.
const Composer = import.meta.env.DEV ? lazy(() => import("../fx/lab/Composer")) : null;
const ComposedPage = lazy(() => import("../fx/lab/ComposedPage"));
const PaletteDemo = lazy(() => import("../fx/lab/PaletteDemo"));
const TypeSpecimen = lazy(() => import("../fx/lab/TypeSpecimen"));

const Loading = () => (
  <p role="status" style={{ padding: 24 }}>
    Loading…
  </p>
);
const s = (el: ReactNode) => <Suspense fallback={<Loading />}>{el}</Suspense>;

const fxRoutes: RouteObject[] = [
  { path: "/fx", element: s(<FxLab />) },
  { path: "/fx/view/:id", element: s(<FxView />) },
  { path: "/fx/composer", element: Composer ? s(<Composer />) : <Navigate to="/fx" replace /> },
  { path: "/fx/compose", element: s(<ComposedPage />) },
  { path: "/fx/palette/:id", element: s(<PaletteDemo />) },
  { path: "/fx/type/:id", element: s(<TypeSpecimen />) },
  { path: "/style-lab/*", element: <Navigate to="/fx" replace /> },
];

const screenRoutes: RouteObject[] = ALL_SCREENS.map((sc) => {
  const Cmp = lazy(sc.load);
  const base = { element: <Cmp />, handle: { screen: sc.id } };
  return sc.path === "/" ? { index: true, ...base } : { path: sc.path.replace(/^\//, ""), ...base };
});

// The app tree (providers, shell, data layer) loads lazily, so the /fx lab and its preview iframes stay light.
const Boot = () => null;
export const router = createBrowserRouter([
  ...fxRoutes,
  {
    path: "/",
    HydrateFallback: Boot,
    lazy: async () => ({ Component: (await import("./providers")).default }),
    children: [{ lazy: async () => ({ Component: (await import("./Shell")).default }), children: screenRoutes }],
  },
]);
