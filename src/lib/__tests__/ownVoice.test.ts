/** The built-in voice: what it reads, and that the engine in the repository really speaks. */
import { spokenSafetyText } from "../clinical/copy";
import { existsSync, readFileSync } from "node:fs";
import * as ort from "onnxruntime-web/wasm";
import { describe, expect, test } from "vitest";
import { formCopy } from "../forms/copy";
import { FORMS, pick } from "../forms/schemas";
import { getTranslations } from "../i18n";
import type { AppLang } from "../lang";
import { commonLines } from "../voice/commonLines";
import { spokenNumber, wholeNumber, type SpokenLang } from "../voice/spoken/numbers";
import { spokenChunks } from "../voice/spoken/spokenText";
import { byRule, SPOKEN_WORDS, toKannada } from "../voice/spoken/words";
import { headStart } from "../voice/ownVoice";
import { durations, encodeText, istft, regulate, trimSilence } from "../voice/tts-engine/dsp";
import { synthesise } from "../voice/tts-engine/engine";

const say = (text: string, lang: AppLang = "hi") => spokenChunks(text, lang, 2026).map((c) => c.text);
const models = JSON.parse(readFileSync("public/voices/models.json", "utf8"));

/** Every string of a copy object; functions are called with sample values. */
function strings(x: unknown, out: string[] = [], depth = 0): string[] {
  if (typeof x === "string") out.push(x);
  else if (typeof x === "function") {
    for (const args of [["Sunita", "Rampur"], [2, 1], [["Sunita"], ["Sunita"]]]) {
      try {
        strings((x as (...a: unknown[]) => unknown)(...args), out, depth + 1);
      } catch {
        // not meant for this kind of value
      }
    }
  } else if (x && typeof x === "object" && depth < 8) Object.values(x).forEach((v) => strings(v, out, depth + 1));
  return out;
}

describe("what is read", () => {
  test("Hinglish, dates, weights and blood pressure as people say them", () => {
    expect(say("Namaste! Aaj aap kya karna chahti hain?")).toEqual(["नमस्ते! आज आप क्या करना चाहती हैं?"]);
    expect(say("Sunita Sharma, pichhli visit 12 Nov 2026. Wajan: 56.5 kg. BP: 140/90.")).toEqual([
      "सुनीता शर्मा, पिछली विज़िट बारह नवंबर।",
      "वज़न, साढ़े छप्पन किलो।",
      "बी पी, एक सौ चालीस बटा नब्बे।",
    ]);
    expect(say("Wajan (kg) 57 kg, Hemoglobin (Hb) 10.5. Pregnancy check-up & BP.")).toEqual([
      "वज़न सत्तावन किलो, हीमोग्लोबिन साढ़े दस।",
      "प्रेगनेंसी चेक-अप और बी पी।",
    ]);
    expect(say("Agli visit 3 Jan 2027")).toEqual(["अगली विज़िट तीन जनवरी दो हज़ार सत्ताईस।"]);
    expect(say("Taapmaan: 98.6 °F")).toEqual(["तापमान, अट्ठानवे पॉइंट छह डिग्री।"]);
    expect(say("वजन: 56.5 kg", "mr")).toEqual(["वजन, साडे छप्पन्न किलो."]);
    expect(say("Sunita Sharma. ತೂಕ: 56 kg", "kn")).toEqual(["ಸುನೀತಾ ಶರ್ಮಾ.", "ತೂಕ, ಐವತ್ತಾರು ಕೆಜಿ."]);
    expect(say("Weight 56.5 kg, BP 120/80.", "en")).toEqual([
      "Weight fifty six point five kilos, B P one hundred and twenty over eighty.",
    ]);
  });

  test("an English sentence inside Marathi or Kannada goes to the English voice", () => {
    const chunks = spokenChunks("नोंद झाली. This record is not synced.", "mr", 2026);
    expect(chunks.map((c) => c.voice)).toEqual(["mr", "en"]);
  });

  test("numbers", () => {
    const all = (n: number) => (["hi", "mr", "kn", "en"] as SpokenLang[]).map((l) => wholeNumber(n, l));
    expect(all(100)).toEqual(["एक सौ", "शंभर", "ನೂರು", "one hundred"]);
    expect(all(145)).toEqual(["एक सौ पैंतालीस", "एकशे पंचेचाळीस", "ನೂರ ನಲವತ್ತೈದು", "one hundred and forty five"]);
    expect(["1.5", "2.5", "6.5", "0.5"].map((n) => spokenNumber(n, "hi"))).toEqual(["डेढ़", "ढाई", "साढ़े छह", "आधा"]);
  });

  test("names nobody listed are written by their sound", () => {
    expect(["Phoolmati", "Bhagwati", "Chandrakala", "Madhopur", "Vimla"].map(byRule)).toEqual([
      "फूलमती", "भगवती", "चंद्रकला", "मधोपुर", "विमला",
    ]);
    expect(toKannada("राम")).toBe("ರಾಮ್");
  });

  test("every Roman word of the app's Hindi copy has a Hindi spelling", () => {
    const { landing: _landing, ...copy } = getTranslations("hi") as unknown as Record<string, unknown>;
    const text = [...strings(copy), ...strings(formCopy("hi")), ...spokenSafetyText("hi"), ...FORMS.flatMap((f) => f.fields.map((x) => pick(x.label, "hi")))];
    const missing = new Set<string>();
    for (const line of text) {
      for (const w of line.match(/[A-Za-z]+/g) ?? []) {
        const spelled = /^[A-Z]{2,5}$/.test(w) || !/[aeiouy]/i.test(w);
        if (!spelled && !SPOKEN_WORDS.has(w.toLowerCase()) && !["undefined", "en"].includes(w)) missing.add(w);
      }
    }
    expect(Array.from(missing)).toEqual([]);
  });

  test("nothing is lost: every letter is one the voice of that language knows", () => {
    for (const lang of ["hi", "hinglish", "mr", "kn", "en"] as AppLang[]) {
      for (const c of [...strings(getTranslations(lang).guide), ...commonLines(lang)].flatMap((l) => spokenChunks(l, lang, 2026))) {
        const known = new Set(models.voices[c.voice].config.symbols.map((s: string) => s.slice(2)));
        expect(Array.from(c.text).filter((ch) => !known.has(ch)), c.text).toEqual([]);
      }
    }
  });
});

describe("the arithmetic", () => {
  test("letters get blanks between them and are stretched to their length", () => {
    expect(encodeText("ab?", ["<blank>", "<unk>", "c:a", "c:b"])).toEqual([0, 2, 0, 3, 0]);
    const d = durations(Float32Array.of(0, Math.log(1.5)), 1);
    expect([Array.from(d.widths), d.frames, d.padded]).toEqual([[1, 2], 3, 4]);
    const r = regulate(Float32Array.of(5, 7), 1, d.widths, d.frames, d.padded);
    expect([Array.from(r.out), Array.from(r.mask)]).toEqual([[5, 7, 7, 0], [1, 1, 1, 0]]);
  });

  test("a spectrum line becomes a steady tone of that pitch", () => {
    const frames = 12;
    const bin = 32; // 750 Hz
    const real = new Float32Array(513 * frames);
    // A tone that keeps its phase moves on by 2π·bin·256/1024 each frame: a whole number of turns here.
    for (let t = 0; t < frames; t++) real[bin * frames + t] = 100;
    const wav = istft(real, new Float32Array(513 * frames), frames);
    const mid = Array.from(wav.slice(1024, 1024 + 960));
    const crossings = mid.filter((v, i) => i > 0 && v >= 0 !== mid[i - 1] >= 0).length;
    expect(crossings / 2 / (960 / 24000)).toBeCloseTo(750, -2);
  });

  test("silence around the words is cut", () => {
    const wav = new Float32Array(24000);
    for (let i = 10000; i < 14000; i++) wav[i] = 0.5 * Math.sin(i / 10);
    expect(trimSilence(wav).length).toBeLessThan(8000);
    expect(trimSilence(new Float32Array(100)).length).toBe(0);
  });
});

test("a slow phone waits a little at the start rather than pausing in the middle", () => {
  expect(headStart([], 2)).toBe(0); // the last sentence is in hand: speak
  expect(headStart([30, 30], 0.3)).toBeCloseTo(0.63); // laptop: one short sentence is plenty
  expect(headStart([30, 30], 1.5)).toBeCloseTo(4.2); // 6.3 s of work while 2.1 s play
});

test("the Hindi voice in the repository speaks", async () => {
  const wasm = "node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm";
  expect(existsSync(wasm)).toBe(true);
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmBinary = readFileSync(wasm) as unknown as ArrayBuffer;
  const open = (f: { file: string }) =>
    ort.InferenceSession.create(new Uint8Array(readFileSync(`public/voices/${f.file}`)), { executionProviders: ["wasm"] });
  const hi = models.voices.hi;
  const sessions = { encoder: await open(hi.encoder), decoder: await open(hi.decoder), vocoder: await open(models.vocoder) };
  const wav = await synthesise(say("Visit shuru karein?")[0], hi.config, sessions, ort.Tensor as never);
  const seconds = wav.length / 24000;
  expect(seconds).toBeGreaterThan(0.6);
  expect(seconds).toBeLessThan(2.5);
  const loudness = Math.sqrt(wav.reduce((n, v) => n + v * v, 0) / wav.length);
  expect(loudness).toBeGreaterThan(0.03);
}, 60_000);
