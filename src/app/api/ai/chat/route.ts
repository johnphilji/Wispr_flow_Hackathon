/**
 * POST /api/ai/chat – One general health question to Gemini. Optional: without GEMINI_API_KEY it
 * answers { ready: false } and the app carries on offline. The key stays on the server; the question
 * is not logged or stored here, and no household data is accepted.
 */

import { NextResponse } from "next/server";
import { checkAnswer, MAX_QUESTION, systemPrompt } from "@/lib/ai/answer";
import { LANG_OPTIONS, type AppLang } from "@/lib/lang";

export const dynamic = "force-dynamic";

const TIMEOUT_MS = 4000;
const PER_MINUTE = 10;
const seen = new Map<string, number[]>();

/** Keeps one visitor from using up the free quota. Per server instance: a brake, not a guarantee. */
function tooMany(ip: string): boolean {
  const now = Date.now();
  if (seen.size > 5000) seen.clear();
  const recent = (seen.get(ip) ?? []).filter((t) => now - t < 60_000);
  seen.set(ip, [...recent, now]);
  return recent.length >= PER_MINUTE;
}

const reply = (body: object, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(req: Request) {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) return reply({ ready: false });

  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== host) return reply({ ready: false }, 403);

  const body = (await req.json().catch(() => null)) as { question?: unknown; lang?: unknown; check?: unknown } | null;
  if (body?.check === true) return reply({ ready: true });
  const question = typeof body?.question === "string" ? body.question.trim() : "";
  const lang = LANG_OPTIONS.find((o) => o.code === body?.lang)?.code as AppLang | undefined;
  if (!question || question.length > MAX_QUESTION || !lang) return reply({ ready: true, answer: null }, 400);
  if (tooMany(req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local")) return reply({ ready: true, answer: null }, 429);

  const models = [process.env.GEMINI_MODEL?.trim() || "gemini-3.8-flash", "gemini-3.5-flash-lite"];
  const signal = AbortSignal.timeout(TIMEOUT_MS); // for both tries together
  for (const model of models) {
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
        method: "POST",
        signal,
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt(question, lang) }] },
          contents: [{ role: "user", parts: [{ text: question }] }],
          generationConfig: { responseMimeType: "application/json", temperature: 0.2, maxOutputTokens: 1200 },
        }),
      });
      if (!res.ok) {
        console.error(`AI answer: ${model} returned ${res.status}`); // never the question or the key
        continue;
      }
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("") ?? "";
      return reply({ ready: true, answer: checkAnswer(JSON.parse(text)) });
    } catch {
      if (signal.aborted) break;
    }
  }
  return reply({ ready: true, answer: null });
}
