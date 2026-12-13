// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { checkAnswer, systemPrompt } from "../ai/answer";
import { aiReady, askOnline, withoutNames } from "../ai/ask";
import { findTerms, GLOSSARY } from "../glossary";
import { setVillageMode } from "../villageMode";
import { POST } from "@/app/api/ai/chat/route";

const ask = (body: object, origin = "https://app.test") =>
  POST(new Request("https://app.test/api/ai/chat", { method: "POST", headers: { origin, host: "app.test", "x-forwarded-for": Math.random().toString() }, body: JSON.stringify(body) }));
const gemini = (text: string) => vi.fn(async () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] })));

beforeEach(() => localStorage.clear());
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("what may be shown", () => {
  test.each(["Take 500 mg of paracetamol", "Do goli din mein lein", "दो गोली दीजिए", "Give her 1 tablet daily", "You have anaemia", "दोन गोळ्या द्या"])("drops %s", (reply) => {
    expect(checkAnswer({ reply, spoken: "" })).toBeNull();
  });
  test("keeps a plain explanation, without markdown", () => {
    expect(checkAnswer({ reply: "**BP** is the pressure of blood. Ask the ANM." })?.reply).toBe("BP is the pressure of blood. Ask the ANM.");
  });
  test("an empty, missing or very long answer is dropped", () => {
    for (const r of [null, {}, { reply: "" }, { reply: "a".repeat(900) }]) expect(checkAnswer(r)).toBeNull();
  });
  test("the prompt carries the rules and the matching glossary words only", () => {
    const p = systemPrompt("bukhar", "mr");
    expect(p).toContain("Marathi");
    expect(p).toContain("Never diagnose");
    expect(p).toContain("- Fever");
    expect(p).not.toContain("- JSY");
  });
});

describe("the server route", () => {
  test("no key: says so and calls nobody", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    const f = vi.fn();
    vi.stubGlobal("fetch", f);
    expect(await (await ask({ question: "BP", lang: "en" })).json()).toEqual({ ready: false });
    expect(f).not.toHaveBeenCalled();
  });
  test("another website may not use it; bad input is refused", async () => {
    vi.stubEnv("GEMINI_API_KEY", "k");
    expect((await ask({ question: "BP", lang: "en" }, "https://evil.test")).status).toBe(403);
    expect((await ask({ question: "a".repeat(400), lang: "en" })).status).toBe(400);
    expect((await ask({ question: "BP", lang: "xx" })).status).toBe(400);
  });
  test("answers, with the key in a header and never in the address or the reply", async () => {
    vi.stubEnv("GEMINI_API_KEY", "secret-k");
    const f = gemini('{"reply":"Rest and see the ANM.","spoken":"Rest."}');
    vi.stubGlobal("fetch", f);
    const body = await (await ask({ question: "tired", lang: "en" })).text();
    expect(JSON.parse(body).answer.reply).toBe("Rest and see the ANM.");
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).not.toContain("secret-k");
    expect((init.headers as Record<string, string>)["x-goog-api-key"]).toBe("secret-k");
    expect(body).not.toContain("secret-k");
  });
  test("a dose from the model never reaches the phone; a broken first model tries the second", async () => {
    vi.stubEnv("GEMINI_API_KEY", "k");
    vi.stubGlobal("fetch", gemini('{"reply":"Give 2 tablets"}'));
    expect((await (await ask({ question: "x", lang: "en" })).json()).answer).toBeNull();
    const f = vi.fn().mockResolvedValueOnce(new Response("", { status: 404 })).mockImplementation(gemini('{"reply":"Ask the ANM."}'));
    vi.stubGlobal("fetch", f);
    vi.spyOn(console, "error").mockImplementationOnce(() => {});
    expect((await (await ask({ question: "x", lang: "en" })).json()).answer.reply).toBe("Ask the ANM.");
  });
});

describe("on the phone", () => {
  test("names and long numbers are taken out", () => {
    const out = withoutNames("सुनीता ka BP 150/96 hai, phone 98765 43210, Sunita Sharma", ["Sunita Sharma"]);
    expect(out).not.toMatch(/सुनीता|Sunita|Sharma|98765/);
    expect(out).toContain("150/96");
  });
  test("offline mode sends nothing; a dead network is just no answer", async () => {
    const f = vi.fn(async () => Promise.reject(new Error("down")));
    vi.stubGlobal("fetch", f);
    setVillageMode(true);
    expect(await aiReady()).toBe(false);
    expect(f).not.toHaveBeenCalled();
    setVillageMode(false);
    expect(await aiReady()).toBe(false);
    expect(await askOnline("x", "en")).toBeNull();
  });
});

describe("glossary", () => {
  test("40+ entries, unique, in all five languages, and no doses", () => {
    expect(GLOSSARY.length).toBeGreaterThanOrEqual(40);
    expect(new Set(GLOSSARY.map((g) => g.term)).size).toBe(GLOSSARY.length);
    for (const g of GLOSSARY) {
      for (const text of Object.values(g.means)) {
        expect(text.trim(), g.term).not.toBe("");
        expect(checkAnswer({ reply: text }), `${g.term}: ${text}`).not.toBeNull();
      }
    }
  });
  test.each([["dast", "Diarrhoea"], ["diabetis", "Diabetes"], ["निमोनिया", "Pneumonia"], ["ಅಪೌಷ್ಟಿಕತೆ", "SAM"], ["कुपोषण", "SAM"], ["ors kya hai", "ORS"], ["लाल गोली", "IFA"]])("finds %s", (q, term) => {
    expect(findTerms(q).hits.map((h) => h.term)).toContain(term);
  });
});
