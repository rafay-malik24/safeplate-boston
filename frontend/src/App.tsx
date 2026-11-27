import { lazy, Suspense } from "react";
import { createBrowserRouter, Navigate } from "react-router";

// Phase 1 ships only the Style Lab. Real screens are added in Phase 5 (code-split per route).
const StyleLab = lazy(() => import("./style-lab/StyleLab"));
const Preview = lazy(() => import("./style-lab/Preview"));

const Loading = () => (
  <p role="status" style={{ padding: 24 }}>
    Loading…
  </p>
);

export const router = createBrowserRouter([
  { path: "/", element: <Navigate to="/style-lab" replace /> },
  { path: "/style-lab", element: <Suspense fallback={<Loading />}><StyleLab /></Suspense> },
  { path: "/style-lab/preview/:section/:variant", element: <Suspense fallback={<Loading />}><Preview /></Suspense> },
  { path: "*", element: <Navigate to="/style-lab" replace /> },
]);
