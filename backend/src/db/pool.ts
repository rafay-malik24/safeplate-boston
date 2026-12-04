/**
 * mysql2 connection layer (ARCHITECTURE 4.5). One pool, logged in as DB_APP_USER only. Every value is bound
 * with `?` through pool.execute (server-side prepared statements); the SQL text itself lives in queries.ts.
 * Procedures are called by name from the CALL whitelist there and return all their result sets.
 */
import { createPool, type PoolOptions, type QueryError } from "mysql2";
import type { Pool, PoolConnection, ResultSetHeader } from "mysql2/promise";
import type { Env } from "../env.js";
import { CALL, type ProcName } from "./queries.js";

export type Param = string | number | boolean | Buffer | null | undefined;
export type Row = Record<string, unknown>;
/** Result sets of one CALL, in the order the procedure's header comment lists them (trailing OK packet removed). */
export type ResultSets = Row[][];

export interface Queryable {
  query<T = Row>(sql: string, params?: Param[]): Promise<T[]>;
  one<T = Row>(sql: string, params?: Param[]): Promise<T | null>;
  exec(sql: string, params?: Param[]): Promise<{ affectedRows: number; insertId: number }>;
  callProc(name: ProcName, params?: Param[]): Promise<ResultSets>;
}

export interface Db extends Queryable {
  /** The options the pool was created with (minus the password), for the config test (SECURITY.md D3). */
  readonly config: Readonly<Omit<PoolOptions, "password">>;
  transaction<T>(fn: (tx: Queryable) => Promise<T>): Promise<T>;
  /** true when the database answers; with `throwOnError`, rethrows the driver error instead. */
  ping(throwOnError?: boolean): Promise<boolean>;
  close(): Promise<void>;
}

/** Undefined would make mysql2 throw; an absent optional value is SQL NULL. */
const bind = (params: Param[] = []) => params.map((p) => (p === undefined ? null : p));

type Executor = Pick<Pool, "execute"> | Pick<PoolConnection, "execute">;

function helpers(conn: Executor): Queryable {
  const run = async (sql: string, params?: Param[]) => (await conn.execute(sql, bind(params)))[0];
  return {
    async query<T>(sql: string, params?: Param[]) {
      const rows = await run(sql, params);
      return (Array.isArray(rows) ? rows : []) as T[];
    },
    async one<T>(sql: string, params?: Param[]) {
      const rows = await run(sql, params);
      return Array.isArray(rows) && rows.length > 0 ? (rows[0] as T) : null;
    },
    async exec(sql: string, params?: Param[]) {
      const h = (await run(sql, params)) as ResultSetHeader;
      return { affectedRows: h.affectedRows, insertId: h.insertId };
    },
    async callProc(name: ProcName, params: Param[] = []) {
      const sql = CALL[name];
      const expected = (sql.match(/\?/g) ?? []).length;
      if (params.length !== expected) throw new Error(`${name} takes ${expected} parameters, got ${params.length}`);
      const res = await run(sql, params);
      // [set1, set2, ..., ResultSetHeader]: keep the row arrays (empty ones included), drop the OK packet.
      return Array.isArray(res) ? (res.filter((r) => Array.isArray(r)) as Row[][]) : [];
    },
  };
}

export function createDb(env: Env, opts: { database?: string } = {}): Db {
  const config: PoolOptions = {
    host: env.DB_HOST,
    port: env.DB_PORT,
    user: env.DB_APP_USER,
    database: opts.database ?? env.DB_NAME,
    connectionLimit: 10,
    waitForConnections: true,
    multipleStatements: false,
    charset: "utf8mb4",
    dateStrings: true,
    decimalNumbers: true,
    supportBigNumbers: true,
    connectTimeout: 5_000,
  };
  const core = createPool({ ...config, password: env.DB_APP_PASSWORD });
  // App timestamps are stored and read as UTC; the session time zone is set before the connection is used.
  core.on("connection", (conn) => {
    conn.query("SET time_zone = '+00:00'", (err: QueryError | null) => {
      if (err) conn.destroy();
    });
  });
  const pool = core.promise();

  return {
    ...helpers(pool),
    config: Object.freeze({ ...config }),
    async transaction<T>(fn: (tx: Queryable) => Promise<T>) {
      const conn = await pool.getConnection();
      try {
        await conn.beginTransaction();
        const out = await fn(helpers(conn));
        await conn.commit();
        return out;
      } catch (err) {
        await conn.rollback().catch(() => undefined);
        throw err;
      } finally {
        conn.release();
      }
    },
    async ping(throwOnError = false) {
      try {
        const conn = await pool.getConnection();
        try {
          await conn.ping();
        } finally {
          conn.release();
        }
        return true;
      } catch (err) {
        if (throwOnError) throw err;
        return false;
      }
    },
    close: () => pool.end(),
  };
}

/** mysql2 error fields used for mapping (never sent to the client). */
export interface MysqlError {
  code?: string;
  errno?: number;
  sqlState?: string;
  sqlMessage?: string;
}

export const isMysqlError = (e: unknown, code?: string): e is MysqlError =>
  typeof e === "object" && e !== null && typeof (e as MysqlError).sqlState === "string" && (code === undefined || (e as MysqlError).code === code);

/**
 * A foreign key points at a missing row. MySQL sends ER_NO_REFERENCED_ROW (1216, no constraint details) instead of
 * ER_NO_REFERENCED_ROW_2 (1452) to an account without privileges on the parent table, so both forms are matched.
 */
export const isMissingParent = (e: unknown) => isMysqlError(e) && (e.code === "ER_NO_REFERENCED_ROW" || e.code === "ER_NO_REFERENCED_ROW_2");
export const isStillReferenced = (e: unknown) => isMysqlError(e) && (e.code === "ER_ROW_IS_REFERENCED" || e.code === "ER_ROW_IS_REFERENCED_2");
