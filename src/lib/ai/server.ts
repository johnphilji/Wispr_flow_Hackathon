/** server.ts – Shared by the optional AI routes: key, same-site check, per-visitor limit, the Gemini call. */

import { NextResponse } from "next/server";

export const json = (body: object, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export const geminiKey = (): string => process.env.GEMINI_API_KEY?.trim() ?? "";

export function sameSite(req: Request): boolean {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  return Boolean(origin && URL.canParse(origin) && new URL(origin).host === host);
}

const PER_MINUTE = 10;
const seen = new Map<string, number[]>();

/** Keeps one visitor from using up the quota. Per server instance: a brake, not a guarantee. */
export function tooMany(req: Request): boolean {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const now = Date.now();
  if (seen.size > 5000) seen.clear();
  const recent = (seen.get(ip) ?? []).filter((t) => now - t < 60_000);
  seen.set(ip, [...recent, now]);
  return recent.length >= PER_MINUTE;
}

/** The parsed JSON answer, or null. Never logs what was sent or the key. */
export async function askGemini(request: object, timeoutMs: number): Promise<unknown> {
  const models = [process.env.GEMINI_MODEL?.trim() || "gemini-3.8-flash", "gemini-3.5-flash-lite"];
  const signal = AbortSignal.timeout(timeoutMs); // for both tries together
  for (const model of models) {
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
        method: "POST",
        signal,
        headers: { "Content-Type": "application/json", "x-goog-api-key": geminiKey() },
        body: JSON.stringify(request),
      });
      if (!res.ok) {
        console.error(`AI: ${model} returned ${res.status}`);
        continue;
      }
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("") ?? "";
      return JSON.parse(text);
    } catch {
      if (signal.aborted) break;
    }
  }
  return null;
}
