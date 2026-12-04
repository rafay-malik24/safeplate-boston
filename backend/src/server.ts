/**
 * Starts the API: validates .env (exits with the list of problems), checks MySQL is reachable as DB_APP_USER
 * (exits with a clear message if not), then listens on HOST:PORT. `npm run dev` / `npm start` in backend/.
 */
import { buildApp } from "./app.js";
import { EnvError, loadEnv, type Env } from "./env.js";

function fail(message: string): never {
  console.error(`\n✗ ${message}\n`);
  process.exit(1);
}

let env: Env;
try {
  env = loadEnv();
} catch (err) {
  fail(err instanceof EnvError ? err.message : String(err));
}

const app = await buildApp({ env });

try {
  await app.db.ping(true);
} catch (err) {
  const e = err as { code?: string; message?: string };
  await app.close().catch(() => undefined);
  fail(
    `Can't reach MySQL at ${env.DB_HOST}:${env.DB_PORT} (database ${env.DB_NAME}) as ${env.DB_APP_USER}: ${e.code ?? "error"}.\n` +
      "  Is MySQL running, has db/setup/00_users.sql been applied, and has `npm run db:reset` created the schema?",
  );
}

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => {
    app.close().then(
      () => process.exit(0),
      () => process.exit(1),
    );
  });
}

await app.listen({ port: env.PORT, host: env.HOST });
