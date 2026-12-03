import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { createReadStream, existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { appTokensCss } from "./src/design/appTokens.ts";

const HERE = fileURLToPath(new URL(".", import.meta.url));

/**
 * Writes src/styles/tokens.generated.css (the app's A1 Stainless light + dark tokens as --ui-* and --sp-*)
 * from src/design/palettes.ts whenever dev or build starts, so the CSS never drifts from the palette the
 * contrast gate checks. Static CSS: no runtime token writes, no flash, CSP-safe. Only writes on change.
 */
function appTokens(): Plugin {
  return {
    name: "safeplate-app-tokens",
    buildStart() {
      const file = resolve(HERE, "src/styles/tokens.generated.css");
      const css = appTokensCss();
      if (!existsSync(file) || readFileSync(file, "utf8") !== css) writeFileSync(file, css);
    },
  };
}

const RESEARCH = resolve(HERE, "../research");
const ALLOWED = ["traces", "compare", "showcase"];
const TYPES: Record<string, string> = { ".json": "application/json", ".jpg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml", ".webp": "image/webp" };

/**
 * DEV ONLY: serves research/{traces,compare,showcase} at /__research/ for the lab's
 * "Reference vs ours" view. `apply: "serve"` keeps it out of builds; GET only; paths are resolved
 * and confined to the allowed folders; only image/JSON types are served.
 */
function researchServe(): Plugin {
  return {
    name: "safeplate-research-serve",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use("/__research", (req, res, next) => {
        if (req.method !== "GET" || !req.url) return next();
        const rel = decodeURIComponent(req.url.split("?")[0]!).replace(/^\/+/, "");
        const top = rel.split("/")[0]!;
        const file = resolve(RESEARCH, rel);
        const type = TYPES[extname(file).toLowerCase()];
        if (!ALLOWED.includes(top) || !file.startsWith(resolve(RESEARCH, top) + sep) || !type || !existsSync(file) || !statSync(file).isFile()) {
          res.statusCode = 404;
          return res.end();
        }
        res.setHeader("Content-Type", type);
        res.setHeader("Cache-Control", "no-store");
        createReadStream(file).pipe(res);
      });
    },
  };
}

export default defineConfig({
  plugins: [appTokens(), react(), tailwindcss(), researchServe()],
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
