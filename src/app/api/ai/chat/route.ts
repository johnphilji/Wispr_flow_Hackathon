/**
 * POST /api/ai/chat – One general health question to Gemini. Optional: without GEMINI_API_KEY it
 * answers { ready: false } and the app carries on offline. The key stays on the server; the question
 * is not logged or stored here, and no household data is accepted.
 */

import { checkAnswer, MAX_QUESTION, systemPrompt } from "@/lib/ai/answer";
import { askGemini, geminiKey, json, sameSite, tooMany } from "@/lib/ai/server";
import { LANG_OPTIONS } from "@/lib/lang";

export const dynamic = "force-dynamic";

const TIMEOUT_MS = 4000;

export async function POST(req: Request) {
  if (!geminiKey()) return json({ ready: false });
  if (!sameSite(req)) return json({ ready: false }, 403);

  const body = (await req.json().catch(() => null)) as { question?: unknown; lang?: unknown; check?: unknown } | null;
  if (body?.check === true) return json({ ready: true });
  const question = typeof body?.question === "string" ? body.question.trim() : "";
  const lang = LANG_OPTIONS.find((o) => o.code === body?.lang)?.code;
  if (!question || question.length > MAX_QUESTION || !lang) return json({ ready: true, answer: null }, 400);
  if (tooMany(req)) return json({ ready: true, answer: null }, 429);

  const raw = await askGemini(
    {
      systemInstruction: { parts: [{ text: systemPrompt(question, lang) }] },
      contents: [{ role: "user", parts: [{ text: question }] }],
      generationConfig: { responseMimeType: "application/json", temperature: 0.2, maxOutputTokens: 1200 },
    },
    TIMEOUT_MS
  );
  return json({ ready: true, answer: checkAnswer(raw) });
}
