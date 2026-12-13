/**
 * A real Postgres (PGlite, in this process) with the project's own migration files, standing in
 * for Supabase. Only the parts Supabase itself provides (auth schema, roles) are stubbed here.
 */

import { readdirSync, readFileSync } from "fs";
import path from "path";
import { PGlite } from "@electric-sql/pglite";
import { RemoteError, type Remote } from "@/lib/sync/engine";

const SUPABASE_STUB = `
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create schema auth; grant usage on schema auth to anon, authenticated;
  create table auth.users (id uuid primary key, email text, created_at timestamptz default now());
  create function auth.uid() returns uuid language sql stable as
    $$ select (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')::uuid $$;
  grant execute on function auth.uid() to anon, authenticated;
  -- Supabase's own defaults, which the migration must tighten.
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant execute on functions to anon, authenticated;
`;

export const WORKER_A = "11111111-1111-4111-8111-111111111111";
export const WORKER_B = "22222222-2222-4222-8222-222222222222";

export async function createCloud() {
  const pg = new PGlite();
  await pg.exec(SUPABASE_STUB);
  const dir = path.resolve(process.cwd(), "supabase/migrations");
  for (const file of readdirSync(dir).sort()) {
    await pg.exec(readFileSync(path.join(dir, file), "utf8"));
  }
  await pg.query("insert into auth.users (id, email) values ($1, 'a@example.test'), ($2, 'b@example.test')", [
    WORKER_A,
    WORKER_B,
  ]);

  /** Run SQL exactly as a signed-in worker (or anon) would through Supabase's API. */
  async function as<T>(who: string | "anon", sql: string, params: unknown[] = []): Promise<T[]> {
    return pg.transaction(async (tx) => {
      const claims = who === "anon" ? "" : JSON.stringify({ sub: who });
      await tx.query("select set_config('request.jwt.claims', $1, true)", [claims]);
      await tx.exec(`set local role ${who === "anon" ? "anon" : "authenticated"}`);
      return (await tx.query<T>(sql, params)).rows;
    });
  }

  /** A worker's phone connection, with switches for the failures that happen in the field. */
  function remoteFor(worker: string) {
    const net = { offline: false, loseReplies: 0, sessionExpired: false, pushes: 0, oldCloud: false };
    const remote: Remote = {
      async push(changes) {
        if (net.offline) throw new RemoteError("network");
        if (net.sessionExpired) throw new RemoteError("auth");
        net.pushes++;
        const [row] = await as<{ r: never }>(worker, "select public.sync_push($1::jsonb) as r", [
          JSON.stringify(changes),
        ]);
        if (net.loseReplies > 0) {
          net.loseReplies--;
          throw new RemoteError("network"); // applied, but the phone never hears about it
        }
        return row.r;
      },
      async pull(after) {
        if (net.offline) throw new RemoteError("network");
        if (net.sessionExpired) throw new RemoteError("auth");
        const [row] = await as<{ r: never }>(worker, `select public.${net.oldCloud ? "sync_pull" : "sync_pull_all"}($1, 3) as r`, [after]);
        return row.r;
      },
      async everything() {
        if (net.offline) throw new RemoteError("network");
        if (net.sessionExpired) throw new RemoteError("auth");
        return !net.oldCloud;
      },
    };
    return { remote, net };
  }

  const count = async (table: string) =>
    Number((await pg.query<{ n: number }>(`select count(*)::int as n from ${table}`)).rows[0].n);

  return { pg, as, remoteFor, count };
}
