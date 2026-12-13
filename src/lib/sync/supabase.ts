/**
 * supabase.ts – The only file that talks to Supabase. The library is loaded on demand, so an app
 * without cloud settings never downloads it and never makes a request.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import { RemoteError, type PullPage, type PushResult, type Remote } from "./engine";

/** A secret key must never run in a browser: it bypasses every access rule. */
export function isSecretKey(key: string): boolean {
  if (key.startsWith("sb_secret_")) return true;
  try {
    const payload = key.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(payload)).role === "service_role";
  } catch {
    return false;
  }
}

/** null = cloud sync not configured. Only the publishable (anon) key is accepted. */
export function readCloudConfig(
  url = process.env.NEXT_PUBLIC_SUPABASE_URL,
  key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
): { url: string; key: string } | null {
  if (!url?.trim() || !key?.trim()) return null;
  if (isSecretKey(key.trim())) {
    console.error("Cloud sync is off: a secret Supabase key was configured. Use the publishable key.");
    return null;
  }
  return { url: url.trim(), key: key.trim() };
}

export function isSupabaseConfigured(): boolean {
  return readCloudConfig() !== null;
}

let client: Promise<SupabaseClient> | null = null;
let clientConfigKey: string | null = null;

export function getSupabase(): Promise<SupabaseClient> | null {
  const config = readCloudConfig();
  if (!config) {
    client = null;
    clientConfigKey = null;
    return null;
  }
  const key = `${config.url}::${config.key}`;
  if (!client || clientConfigKey !== key) {
    clientConfigKey = key;
    client = import("@supabase/supabase-js")
      .then(({ createClient }) => createClient(config.url, config.key))
      .catch((err) => {
        client = null;
        clientConfigKey = null; // offline before the library was cached: try again later
        throw err;
      });
  }
  return client;
}

/** The database does not have this function: its newest SQL file has not been run. */
class MissingFunction extends Error {}

const REQUEST_TIMEOUT_MS = 30_000;

/** Errors carry only a kind, never the payload, so no health data can reach a log. */
function toRemoteError(status: number): RemoteError {
  if (status === 401) return new RemoteError("auth");
  if (status === 0 || status === 408) return new RemoteError("network");
  return new RemoteError("server");
}

export function supabaseRemote(sb: SupabaseClient): Remote {
  let all = true;
  async function call<T>(fn: string, args: Record<string, unknown>): Promise<T> {
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), REQUEST_TIMEOUT_MS);
    try {
      const { data, error, status } = await sb.rpc(fn, args).abortSignal(abort.signal);
      if (error) throw status === 404 ? new MissingFunction() : toRemoteError(status);
      return data as T;
    } catch (err) {
      if (err instanceof MissingFunction) throw fn === "sync_pull_all" ? err : new RemoteError("server");
      throw err instanceof RemoteError ? err : new RemoteError("network");
    } finally {
      clearTimeout(timer);
    }
  }
  return {
    push: (changes) => call<PushResult[]>("sync_push", { changes }),
    pull: (after) => call<PullPage>(all ? "sync_pull_all" : "sync_pull", { after_seq: after }),
    async everything() {
      try {
        await call<PullPage>("sync_pull_all", { after_seq: Number.MAX_SAFE_INTEGER, max_rows: 1 });
        return (all = true);
      } catch (err) {
        if (!(err instanceof MissingFunction)) throw err;
        return (all = false);
      }
    },
  };
}
