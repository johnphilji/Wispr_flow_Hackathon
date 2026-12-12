/**
 * @vitest-environment jsdom
 */
import { describe, expect, it, beforeEach, vi } from "vitest";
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
import { speak, stopSpeaking } from "../speak";
import {
  HINGLISH_FLOW_TEST_PHRASES,
  selectIndianVoice,
} from "../voice/tts";

function fakeVoice(name: string, lang: string, localService = true): SpeechSynthesisVoice {
  return {
    name,
    lang,
    voiceURI: `${name}-${lang}`,
    default: false,
    localService,
  } as SpeechSynthesisVoice;
}

class FakeUtterance {
  text: string;
  lang = "";
  voice: SpeechSynthesisVoice | null = null;
  rate = 1;
  pitch = 1;
  onend: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(text: string) {
    this.text = text;
  }
}

describe("5-language preferences & Indian TTS continuous playback", () => {
  let spokenUtterances: FakeUtterance[];
  let cancelCount: number;
  let synthState: { speaking: boolean; pending: boolean; paused: boolean };

  beforeEach(() => {
    localStorage.clear();
    spokenUtterances = [];
    cancelCount = 0;
    synthState = { speaking: false, pending: false, paused: false };

    (globalThis as unknown as { SpeechSynthesisUtterance: unknown }).SpeechSynthesisUtterance = FakeUtterance;
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: {
        get speaking() {
          return synthState.speaking;
        },
        get pending() {
          return synthState.pending;
        },
        get paused() {
          return synthState.paused;
        },
        getVoices: () => [
          fakeVoice("Google US English", "en-US", false),
          fakeVoice("Microsoft Neerja Natural - English (India)", "en-IN", false),
          fakeVoice("Microsoft Swara Natural - Hindi (India)", "hi-IN", false),
          fakeVoice("Google मराठी", "mr-IN", false),
          fakeVoice("Microsoft Sapna - Kannada (India)", "kn-IN", false),
        ],
        speak: vi.fn((u: FakeUtterance) => {
          synthState.speaking = true;
          spokenUtterances.push(u);
        }),
        cancel: vi.fn(() => {
          cancelCount += 1;
          synthState.speaking = false;
          synthState.pending = false;
        }),
        resume: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      },
    });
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

  it("plays complete Hinglish sentences as ONE continuous utterance without word-level splitting", () => {
    for (const phrase of HINGLISH_FLOW_TEST_PHRASES) {
      spokenUtterances = [];
      let finished = false;
      speak(phrase, "hinglish", (ok) => {
        finished = ok;
      });
      // Must synthesize as ONE continuous utterance — zero mid-sentence voice switching or gaps
      expect(spokenUtterances).toHaveLength(1);
      expect(spokenUtterances[0].lang).toBe("hi-IN");
      expect(spokenUtterances[0].voice?.name).toContain("Swara");

      // Roman letters and digits are what a Hindi voice reads with a foreign accent
      expect(spokenUtterances[0].text).not.toMatch(/[A-Za-z0-9]/);

      spokenUtterances[0].onend?.();
      expect(finished).toBe(true);
    }
  });

  it("plays Hindi, Indian English, Marathi, and Kannada continuously with native Indian voices", () => {
    speak("नमस्ते, आज आपको किस घर जाना है?", "hi");
    expect(spokenUtterances[0].voice?.lang).toBe("hi-IN");

    spokenUtterances = [];
    speak("Namaste, which household would you like to visit today?", "en");
    expect(spokenUtterances[0].voice?.lang).toBe("en-IN");

    spokenUtterances = [];
    speak("नमस्कार, आज तुम्हाला कोणत्या घरी जायचे आहे?", "mr");
    expect(spokenUtterances[0].voice?.lang).toBe("mr-IN");

    spokenUtterances = [];
    speak("ನಮಸ್ಕಾರ, ಇಂದು ನೀವು ಯಾವ ಮನೆಗೆ ಭೇಟಿ ನೀಡಬೇಕು?", "kn");
    expect(spokenUtterances[0].voice?.lang).toBe("kn-IN");
  });

  it("handles rapid consecutive calls and explicit user interruption cleanly without stale callbacks", () => {
    let firstDone: boolean | null = null;
    let secondDone: boolean | null = null;

    speak("First message", "en", (ok) => {
      firstDone = ok;
    });
    expect(cancelCount).toBe(0); // was idle, no unnecessary cancel()

    speak("Second consecutive message", "en", (ok) => {
      secondDone = ok;
    });
    expect(cancelCount).toBe(1); // interrupted active speech once
    expect(spokenUtterances).toHaveLength(2);

    // Late onend from cancelled first utterance must be ignored
    spokenUtterances[0].onend?.();
    expect(firstDone).toBeNull();

    // Active second utterance finishes cleanly
    spokenUtterances[1].onend?.();
    expect(secondDone).toBe(true);

    stopSpeaking();
    expect(cancelCount).toBe(2);
  });

  it("ignores empty or whitespace text without cancelling or speaking", () => {
    let doneVal: boolean | null = null;
    speak("   ", "hi", (ok) => {
      doneVal = ok;
    });
    expect(doneVal).toBe(false);
    expect(cancelCount).toBe(0);
    expect(spokenUtterances).toHaveLength(0);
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

    const onlyForeign = [fakeVoice("Google US English", "en-US", false)];
    const enRes = selectIndianVoice(onlyForeign, "en");
    expect(enRes.voice).toBeUndefined();
    expect(enRes.warning).toBe("no_indian_english_voice");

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

  it("never speaks with a foreign voice, not even before the browser has loaded its list", async () => {
    vi.useFakeTimers();
    const synth = window.speechSynthesis as unknown as { getVoices: () => unknown[] };
    let result: boolean | null = null;

    synth.getVoices = () => []; // what Chrome answers at first
    speak("Aaj aapki visit hai", "hi", (ok) => (result = ok));
    expect(spokenUtterances).toHaveLength(0); // used to be read by the system's American voice
    synth.getVoices = () => [fakeVoice("Microsoft David", "en-US")];
    await vi.advanceTimersByTimeAsync(1000);
    expect(spokenUtterances).toHaveLength(0);
    expect(result).toBe(false); // the conversation goes on, with the text on screen

    synth.getVoices = () => [];
    speak("Aaj aapki visit hai", "hi");
    synth.getVoices = () => [fakeVoice("Google हिन्दी", "hi-IN")];
    await vi.advanceTimersByTimeAsync(1000);
    expect(spokenUtterances.map((u) => u.voice?.lang)).toEqual(["hi-IN"]);
    vi.useRealTimers();
  });
});
