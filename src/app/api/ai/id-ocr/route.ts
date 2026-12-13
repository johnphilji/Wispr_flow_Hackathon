/**
 * POST /api/ai/id-ocr – Reads name, birth date and gender from the part of a card the worker left
 * uncovered. Off unless GEMINI_ID_SCAN=on as well as a key: Google may use what is sent on its free
 * plan, so real people's cards need a paid key. Nothing is logged or stored here.
 */

import { cleanIdResult, ID_PROMPT, MAX_IMAGE_CHARS } from "@/lib/ai/idCard";
import { askGemini, geminiKey, json, sameSite, tooMany } from "@/lib/ai/server";
import { todayISO } from "@/lib/dates";

export const dynamic = "force-dynamic";

const TIMEOUT_MS = 12_000;

export async function POST(req: Request) {
  if (!geminiKey() || process.env.GEMINI_ID_SCAN?.trim() !== "on") return json({ ready: false });
  if (!sameSite(req)) return json({ ready: false }, 403);

  const body = (await req.json().catch(() => null)) as { image?: unknown; check?: unknown } | null;
  if (body?.check === true) return json({ ready: true });
  const image = typeof body?.image === "string" ? /^data:(image\/(?:jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(body.image) : null;
  if (!image || image[2].length > MAX_IMAGE_CHARS) return json({ ready: true, person: null }, 400);
  if (tooMany(req)) return json({ ready: true, person: null }, 429);

  const raw = await askGemini(
    {
      systemInstruction: { parts: [{ text: ID_PROMPT }] },
      contents: [{ role: "user", parts: [{ inlineData: { mimeType: image[1], data: image[2] } }] }],
      generationConfig: { responseMimeType: "application/json", temperature: 0, maxOutputTokens: 1200 },
    },
    TIMEOUT_MS
  );
  return json({ ready: true, person: cleanIdResult(raw, todayISO()) });
}
