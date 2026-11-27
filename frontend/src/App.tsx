import { lazy, Suspense } from "react";
import { createBrowserRouter, Navigate } from "react-router";

// Phase 1B ships the FX lab (effects library + composer). Real screens arrive in Phase 5.
const FxLab = lazy(() => import("./fx/lab/FxLab"));
const FxView = lazy(() => import("./fx/lab/FxView"));
// The builder UI is dev-only (GSAP Standard License, ADR-012): it never reaches a production build.
const Composer = import.meta.env.DEV ? lazy(() => import("./fx/lab/Composer")) : null;
const ComposedPage = lazy(() => import("./fx/lab/ComposedPage"));
const PaletteDemo = lazy(() => import("./fx/lab/PaletteDemo"));
const TypeSpecimen = lazy(() => import("./fx/lab/TypeSpecimen"));

const Loading = () => (
  <p role="status" style={{ padding: 24 }}>
    Loading…
  </p>
);
const s = (el: React.ReactNode) => <Suspense fallback={<Loading />}>{el}</Suspense>;

export const router = createBrowserRouter([
  { path: "/", element: <Navigate to="/fx" replace /> },
  { path: "/fx", element: s(<FxLab />) },
  { path: "/fx/view/:id", element: s(<FxView />) },
  { path: "/fx/composer", element: Composer ? s(<Composer />) : <Navigate to="/fx" replace /> },
  { path: "/fx/compose", element: s(<ComposedPage />) },
  { path: "/fx/palette/:id", element: s(<PaletteDemo />) },
  { path: "/fx/type/:id", element: s(<TypeSpecimen />) },
  { path: "/style-lab/*", element: <Navigate to="/fx" replace /> },
  { path: "*", element: <Navigate to="/fx" replace /> },
]);
