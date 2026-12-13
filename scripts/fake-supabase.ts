/**
 * fake-supabase.ts – A stand-in for Supabase on this computer, to try sign-up and sync by hand
 * without touching the real project. Accounts live in memory; the tables are the project's own SQL
 * files in an in-process Postgres. "Emails" are listed at http://127.0.0.1:54399/_mail.
 *
 *   npx tsx scripts/fake-supabase.ts            (add --no-confirm for "Confirm email" switched off)
 *
 * Then run the app with NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54399 and any publishable key.
 * Local development only: there is no security here.
 */

import { createServer, type IncomingMessage } from "http";
import { randomUUID } from "crypto";
import { createCloud } from "../src/test/pgRemote";

const PORT = 54399;
const CONFIRM = !process.argv.includes("--no-confirm");

interface User { id: string; email: string; password: string; confirmed: boolean; name?: string }
const users = new Map<string, User>();
const links = new Map<string, { user: User; type: "signup" | "recovery"; to: string }>();
const mail: Array<{ to: string; type: string; link: string }> = [];

const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
const HOUR = 3600;
const now = () => Math.floor(Date.now() / 1000);
const publicUser = (u: User) => ({
  id: u.id, aud: "authenticated", role: "authenticated", email: u.email,
  user_metadata: u.name ? { name: u.name } : {}, app_metadata: {}, identities: [{ id: u.id }], created_at: new Date().toISOString(),
});
const session = (u: User) => ({
  access_token: `${b64({ alg: "none", typ: "JWT" })}.${b64({ sub: u.id, email: u.email, role: "authenticated", aud: "authenticated", exp: now() + HOUR })}.x`,
  token_type: "bearer", expires_in: HOUR, expires_at: now() + HOUR, refresh_token: u.id, user: publicUser(u),
});
function send(user: User, type: "signup" | "recovery", to: string) {
  const token = randomUUID();
  links.set(token, { user, type, to });
  mail.unshift({ to: user.email, type, link: `http://127.0.0.1:${PORT}/auth/v1/verify?token=${token}` });
}
async function body(req: IncomingMessage) {
  let text = "";
  for await (const part of req) text += part;
  return text ? JSON.parse(text) : {};
}

async function main() {
  const cloud = await createCloud();
  createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", `http://127.0.0.1:${PORT}`);
    const reply = (status: number, data?: unknown, headers: Record<string, string> = {}) => {
      res.writeHead(status, {
        "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*",
        "Access-Control-Allow-Methods": "*", "Access-Control-Expose-Headers": "*", "x-supabase-api-version": "2024-01-01", ...headers,
      });
      res.end(data === undefined ? "" : JSON.stringify(data));
    };
    const fail = (status: number, code: string) => reply(status, { code, message: code });
    const caller = () => {
      try {
        const claims = JSON.parse(Buffer.from((req.headers.authorization ?? "").split(".")[1], "base64url").toString());
        return Array.from(users.values()).find((u) => u.id === claims.sub) ?? null;
      } catch {
        return null;
      }
    };
    if (req.method === "OPTIONS") return reply(200);
    const path = url.pathname;
    const to = url.searchParams.get("redirect_to") ?? "http://localhost:3000";

    if (path === "/_mail") return reply(200, mail);
    if (path === "/auth/v1/verify") {
      const token = url.searchParams.get("token") ?? "";
      const link = links.get(token);
      if (!link) return reply(303, undefined, { Location: "http://localhost:3000/#error=access_denied&error_code=otp_expired" });
      links.delete(token);
      link.user.confirmed = true;
      const s = session(link.user);
      const hash = new URLSearchParams({ access_token: s.access_token, refresh_token: s.refresh_token, expires_in: String(HOUR), expires_at: String(s.expires_at), token_type: "bearer", type: link.type });
      return reply(303, undefined, { Location: `${link.to}#${hash}` });
    }

    const b = await body(req).catch(() => ({}));
    if (path === "/auth/v1/signup") {
      const old = users.get(b.email);
      if (old?.confirmed) return CONFIRM ? reply(200, { ...publicUser(old), id: randomUUID(), identities: [] }) : fail(422, "user_already_exists");
      const user: User = { id: old?.id ?? randomUUID(), email: b.email, password: b.password, confirmed: !CONFIRM, name: b.data?.name };
      if (!old) await cloud.pg.query("insert into auth.users (id, email) values ($1, $2)", [user.id, user.email]);
      users.set(user.email, user);
      if (!CONFIRM) return reply(200, session(user));
      send(user, "signup", to);
      return reply(200, publicUser(user));
    }
    if (path === "/auth/v1/token") {
      const user = url.searchParams.get("grant_type") === "refresh_token"
        ? Array.from(users.values()).find((u) => u.id === b.refresh_token)
        : users.get(b.email);
      if (!user || (b.password !== undefined && b.password !== user.password)) return fail(400, "invalid_credentials");
      if (!user.confirmed) return fail(400, "email_not_confirmed");
      return reply(200, session(user));
    }
    if (path === "/auth/v1/resend" || path === "/auth/v1/recover") {
      const user = users.get(b.email);
      if (user) send(user, path.endsWith("recover") ? "recovery" : "signup", to);
      return reply(200, {});
    }
    if (path === "/auth/v1/logout") return reply(204);
    if (path === "/auth/v1/user") {
      const user = caller();
      if (!user) return fail(401, "session_not_found");
      if (req.method === "PUT" && b.password) user.password = b.password;
      return reply(200, publicUser(user));
    }
    const fn = /^\/rest\/v1\/rpc\/(sync_push|sync_pull_all|sync_pull)$/.exec(path)?.[1];
    if (fn) {
      const user = caller();
      if (!user) return fail(401, "42501");
      const [sql, args] = fn === "sync_push"
        ? ["select public.sync_push($1::jsonb) as r", [JSON.stringify(b.changes)]]
        : [`select public.${fn}($1, $2) as r`, [b.after_seq ?? 0, b.max_rows ?? 200]];
      try {
        return reply(200, (await cloud.as<{ r: unknown }>(user.id, sql as string, args as unknown[]))[0].r);
      } catch (err) {
        console.error(fn, err instanceof Error ? err.message : err);
        return fail(500, "sql");
      }
    }
    if (path === "/_count") {
      const tables = ["households", "visits", "followups", "household_members", "referrals"];
      const out: Record<string, number> = {};
      for (const t of tables) out[t] = await cloud.count(`public.${t}`);
      return reply(200, out);
    }
    fail(404, "not_found");
  }).listen(PORT, "127.0.0.1", () => console.log(`Fake Supabase on http://127.0.0.1:${PORT} (confirm email: ${CONFIRM})`));
}
void main();
