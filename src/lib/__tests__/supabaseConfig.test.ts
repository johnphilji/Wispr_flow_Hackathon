/**
 * @vitest-environment jsdom
 */
import { describe, expect, it, afterEach } from "vitest";
import { getSupabase, isSecretKey, readCloudConfig } from "../sync/supabase";
import { createServerSupabaseClient } from "../sync/supabaseServer";
import { getSyncReadiness } from "../sync/companionGateway";

const ORIG_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ORIG_ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const ORIG_PUB = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

function restoreEnv() {
  if (ORIG_URL === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  else process.env.NEXT_PUBLIC_SUPABASE_URL = ORIG_URL;
  if (ORIG_ANON === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  else process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = ORIG_ANON;
  if (ORIG_PUB === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  else process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = ORIG_PUB;
}

describe("Supabase configuration & client initialisation", () => {
  afterEach(() => {
    restoreEnv();
  });

  it("returns null gracefully when credentials are absent", async () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

    expect(readCloudConfig()).toBeNull();
    expect(getSupabase()).toBeNull();
    expect(createServerSupabaseClient()).toBeNull();
    expect(getSyncReadiness().configured).toBe(false);
  });

  it("accepts NEXT_PUBLIC_SUPABASE_ANON_KEY or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY and initialises singleton", async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "sb_publishable_test_key_value";
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

    const cfg = readCloudConfig();
    expect(cfg?.url).toBe("https://example.supabase.co");
    expect(cfg?.key).toBe("sb_publishable_test_key_value");

    const p1 = getSupabase();
    const p2 = getSupabase();
    expect(p1).not.toBeNull();
    expect(p1).toBe(p2); // single client instance for identical config
    const client = await p1!;
    expect(client).toBeTruthy();

    const serverClient = createServerSupabaseClient();
    expect(serverClient).not.toBeNull();
  });

  it("blocks sb_secret_ and service_role keys from browser usage", () => {
    expect(isSecretKey("sb_secret_abc")).toBe(true);
    const fakeServiceJwt =
      "header." +
      btoa(JSON.stringify({ role: "service_role" })).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") +
      ".sig";
    expect(isSecretKey(fakeServiceJwt)).toBe(true);

    expect(readCloudConfig("https://example.supabase.co", "sb_secret_abc")).toBeNull();
    expect(readCloudConfig("https://example.supabase.co", fakeServiceJwt)).toBeNull();
  });
});
