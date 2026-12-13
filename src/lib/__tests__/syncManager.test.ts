/**
 * The whole path as the app runs it: a save on the phone triggers an upload by itself. Supabase's
 * client library is replaced by one that calls the same SQL functions in a local Postgres.
 */

import "fake-indexeddb/auto";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { installMockStorage } from "./testStorage";
import { createCloud } from "@/test/pgRemote";
import { isSecretKey, readCloudConfig } from "../sync/supabase";
import { hasExternalIntegration, recordState } from "../sync/integrations";

type Cloud = Awaited<ReturnType<typeof createCloud>>;
const ctx = vi.hoisted(() => ({
  cloud: null as unknown,
  user: null as { id: string; email: string } | null,
  onAuth: (_e: string, _s: unknown) => {},
}));

vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    auth: {
      onAuthStateChange(cb: typeof ctx.onAuth) {
        ctx.onAuth = cb;
        cb("INITIAL_SESSION", null);
      },
      async signInWithPassword({ email, password }: { email: string; password: string }) {
        if (password !== "test-only") return { data: {}, error: { status: 400, code: "invalid_credentials" } };
        const id = email.startsWith("a@")
          ? "11111111-1111-4111-8111-111111111111"
          : "22222222-2222-4222-8222-222222222222";
        ctx.user = { id, email };
        return { data: { user: ctx.user }, error: null };
      },
      async signOut() {
        ctx.user = null;
      },
    },
    rpc: (fn: string, args: Record<string, unknown>) => ({
      async abortSignal() {
        if (!ctx.user) return { data: null, error: {}, status: 401 };
        const { remote } = (ctx.cloud as Cloud).remoteFor(ctx.user.id);
        const data =
          fn === "sync_push" ? await remote.push(args.changes as never) : await remote.pull(args.after_seq as number);
        return { data, error: null, status: 200 };
      },
    }),
  }),
}));

const pageEvents: Record<string, () => void> = {};
const events: Record<string, () => void> = {};
const nav = { onLine: true };
let cloud: Cloud;

beforeAll(async () => {
  cloud = await createCloud();
  ctx.cloud = cloud;
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.test");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
  installMockStorage();
  localStorage.setItem("asha.demo_seeded.v1", "1");
  Object.assign(window, { addEventListener: (name: string, fn: () => void) => (events[name] = fn) });
  vi.stubGlobal("document", { addEventListener: (name: string, fn: () => void) => (pageEvents[name] = fn), hidden: false });
  vi.stubGlobal("navigator", nav);
}, 60_000);
afterAll(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

test("sign in, save, lose the internet, save, reconnect: each visit reaches the cloud once", async () => {
  const { initLocalStore, transact, syncStatusOf, getDb } = await import("../db/localStore");
  const { isValidRecord, saveRecord } = await import("../storage");
  const { findOrCreateHousehold, isValidHousehold } = await import("../households");
  const { isValidFollowUp } = await import("../followups");
  const manager = await import("../sync/manager");
  const { newId } = await import("../ids");
  await initLocalStore({ household: isValidHousehold, visit: isValidRecord, followup: isValidFollowUp });
  manager.startSync();

  const save = (name: string) =>
    transact(() => {
      const home = findOrCreateHousehold(name);
      const now = new Date().toISOString();
      return saveRecord({ id: newId(), created_at: now, updated_at: now, input_mode: "typed", household_id: home.id }).id;
    });
  const visits = () => cloud.count("public.visits");

  const first = await save("Asha Patil");
  expect(await visits()).toBe(0); // not signed in: nothing leaves the phone

  expect(await manager.signIn("a@example.test", "wrong")).toBe("bad_login");
  expect(await manager.signIn("a@example.test", "test-only")).toBeNull();
  await vi.waitFor(() => expect(syncStatusOf("visit", first)).toBe("synced"), 5000);

  const second = await save("Asha Patil"); // no button pressed
  await vi.waitFor(() => expect(syncStatusOf("visit", second)).toBe("synced"), 5000);
  expect(await visits()).toBe(2);

  nav.onLine = false;
  const third = await save("Meena Rao");
  await new Promise((r) => setTimeout(r, 50));
  expect(syncStatusOf("visit", third)).toBe("pending");
  expect(await visits()).toBe(2);
  nav.onLine = true;
  events.online();
  await vi.waitFor(() => expect(syncStatusOf("visit", third)).toBe("synced"), 5000);
  expect(await visits()).toBe(3);

  // A week without opening the app: sign in again, but never while she has no internet.
  const { lockReason } = await import("../sessionLock");
  const weekAgo = () => localStorage.setItem("asha.last_active", String(Date.now() - 8 * 86_400_000));
  pageEvents.visibilitychange();
  expect(lockReason()).toBeNull(); // used today
  weekAgo();
  nav.onLine = false;
  pageEvents.visibilitychange();
  await new Promise((r) => setTimeout(r, 50));
  expect(lockReason()).toBeNull();
  nav.onLine = true;
  pageEvents.visibilitychange();
  await vi.waitFor(() => expect(lockReason()).toBe("idle"));
  await vi.waitFor(() => expect(ctx.user).toBeNull());
  expect(await getDb()!.visits.count()).toBe(3); // nothing is lost
  expect(await manager.signIn("a@example.test", "test-only")).toBeNull();
  expect(lockReason()).toBeNull();

  // Logging out with no internet stays logged out.
  nav.onLine = false;
  await manager.signOut();
  ctx.onAuth("SIGNED_OUT", null);
  await new Promise((r) => setTimeout(r, 20));
  expect(lockReason()).toBe("logout");
  nav.onLine = true;

  // Another worker cannot take over a phone that still holds this worker's records.
  await manager.signOut();
  expect(await manager.signIn("b@example.test", "test-only")).toBe("other_worker");
  expect(ctx.user).toBeNull();
  expect(await manager.isLinkedToCloud()).toBe(true);
  await manager.wipeDevice();
  expect(await getDb()!.visits.count()).toBe(0);
  expect(await visits()).toBe(3); // the cloud copy stays
  expect(await manager.signIn("b@example.test", "test-only")).toBeNull();
}, 30_000);

test("without settings, or with a secret key, cloud sync stays off", () => {
  const jwt = (role: string) => `x.${btoa(JSON.stringify({ role }))}.y`;
  expect(readCloudConfig("", "")).toBeNull();
  expect(isSecretKey("sb_secret_abc") && isSecretKey(jwt("service_role"))).toBe(true);
  expect(isSecretKey("sb_publishable_abc") || isSecretKey(jwt("anon"))).toBe(false);
  const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
  expect(readCloudConfig("https://x.test", jwt("service_role"))).toBeNull();
  quiet.mockRestore();
});

test("a cloud copy is never described as a submission to an outside system", () => {
  expect(hasExternalIntegration()).toBe(false);
  expect(recordState("synced", true)).toBe("synced_to_asha_saathi");
  expect(recordState("pending", true)).toBe("pending_cloud_sync");
  expect(recordState("pending", false)).toBe("saved_locally");
  expect(recordState("local_only", true)).toBe("saved_locally");
  // "Submitted" needs a reference issued by the other system.
  expect(recordState("synced", true, { adapterId: "x", state: "submitted" })).toBe("pending_external_submission");
});
