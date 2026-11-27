import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    strictPort: true,
    // Phase 4: Fastify on :3000 serves /api/v1; same-origin in production.
    proxy: { "/api": "http://localhost:3000" },
    headers: {
      // Keeps a Referer on OSM tile requests (tile usage policy) without leaking paths.
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "X-Content-Type-Options": "nosniff",
    },
  },
  build: { target: "es2022" },
});
