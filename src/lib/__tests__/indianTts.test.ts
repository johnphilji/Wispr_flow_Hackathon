/**
 * @vitest-environment jsdom
 */
import { describe, expect, it, beforeEach } from "vitest";
import {
  LANG_OPTIONS,
  getLang,
  getVoiceInputLang,
  getVoiceResponseLang,
  setLang,
  setVoiceInputLang,
  setVoiceResponseLang,
} from "../lang";
import { getLocaleStrings, getTranslations } from "../i18n";
import { segmentHinglishText, selectIndianVoice } from "../voice/tts";

function fakeVoice(name: string, lang: string, localService = true): SpeechSynthesisVoice {
  return {
    name,
    lang,
    voiceURI: `${name}-${lang}`,
    default: false,
    localService,
  } as SpeechSynthesisVoice;
}

describe("5-language preferences & Indian TTS selection", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("includes Hindi, Hinglish, Indian English, Marathi and Kannada as first-class languages", () => {
    const codes = LANG_OPTIONS.map((o) => o.code);
    expect(codes).toEqual(["hi", "hinglish", "en", "mr", "kn"]);
    expect(LANG_OPTIONS.find((o) => o.code === "kn")?.bcp47).toBe("kn-IN");
  });

  it("persists separate interface, voice input, and voice response languages", () => {
    setLang("kn");
    setVoiceInputLang("hinglish");
    setVoiceResponseLang("en");

    expect(getLang()).toBe("kn");
    expect(getVoiceInputLang()).toBe("hinglish");
    expect(getVoiceResponseLang()).toBe("en");
  });

  it("provides Kannada translations and locale strings", () => {
    const kn = getLocaleStrings("kn");
    expect(kn.dashboard.greeting).toContain("ನಮಸ್ಕಾರ");
    expect(kn.nav.home).toBe("ಮುಖಪುಟ");
    expect(getTranslations("kn").home.startVisit).toBe("ಮನೆ ಭೇಟಿ ಪ್ರಾರಂಭಿಸಿ");
  });

  it("prefers Indian voices and refuses to silently pick foreign en-US voices", () => {
    const voices = [
      fakeVoice("Google US English", "en-US", false),
      fakeVoice("Microsoft Ravi - English (India)", "en-IN"),
      fakeVoice("Google हिन्दी", "hi-IN", false),
      fakeVoice("Microsoft Sapna - Kannada (India)", "kn-IN"),
    ];

    expect(selectIndianVoice(voices, "en").voice?.lang).toBe("en-IN");
    expect(selectIndianVoice(voices, "kn").voice?.lang).toBe("kn-IN");
    expect(selectIndianVoice(voices, "hi").voice?.lang).toBe("hi-IN");

    // Without en-IN, do not silently choose en-US
    const onlyForeign = [fakeVoice("Google US English", "en-US", false)];
    const enRes = selectIndianVoice(onlyForeign, "en");
    expect(enRes.voice).toBeUndefined();
    expect(enRes.warning).toBe("no_indian_english_voice");

    // Without kn-IN, do not silently choose another language
    const knRes = selectIndianVoice(onlyForeign, "kn");
    expect(knRes.voice).toBeUndefined();
    expect(knRes.warning).toBe("no_native_voice");
  });

  it("falls back Marathi explicitly to Hindi voice with warning when mr-IN is absent", () => {
    const voices = [fakeVoice("Google हिन्दी", "hi-IN", false)];
    const mrRes = selectIndianVoice(voices, "mr");
    expect(mrRes.voice?.lang).toBe("hi-IN");
    expect(mrRes.warning).toBe("fallback_hindi");
  });

  it("segments Hinglish sentences into Hindi and English runs while keeping names intact", () => {
    const segs = segmentHinglishText("Namaste Sunita, aaj aapki next visit kab hai?");
    expect(segs.some((s) => s.lang === "hi-IN")).toBe(true);
    expect(segs.some((s) => s.lang === "en-IN" && s.text.includes("Sunita"))).toBe(true);
    expect(segs.some((s) => s.lang === "en-IN" && s.text.includes("next visit"))).toBe(true);
  });
});
