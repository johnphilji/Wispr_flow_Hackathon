# Voice: guide, commands and offline recognition

## Voice Guide
The orange wave button in the top bar opens one conversation that continues across screens, also when
offline page changes reload the app. It speaks, then listens, then acts. Every choice can be tapped or typed.

States: idle, greeting, listening, processing, clarification_required, confirming, executing, speaking,
paused, error.

| Say (examples) | Does |
|---|---|
| Naya ghar shuru karo / Naya household banao / नवीन घर सुरू करा | Asks name and village, creates after "Haan" |
| Sunita ka ghar kholo / Sunita ke ghar jaana hai / Open Sunita's house | Opens it, offers the previous visit |
| Pichhli visit batao / मागची भेट सांगा | Reads date, values and open follow-ups |
| Visit shuru karo / भेट सुरू करा | Says "Bolna shuru kijiye", then dictation starts |
| Aaj ke pending kaam batao | Reads today's tasks and the number overdue |
| Overdue follow-ups dikhao, is hafte ke kaam batao | Reads them; "dikhao" also opens the list |
| Wapas dashboard par jao, follow-ups / register / backup kholo | Opens the screen |
| Aage badho | Next step of the visit |
| Isko badlo | On the review screen: asks what, applies the correction |
| Save karo / जतन करा | Asks first, saves after "Haan" |
| Visit band karo | Leaves the visit; the unfinished draft stays in this tab |
| Cancel karo | Stops the question; on a visit, asks before deleting the draft |
| Dobara bolo, ruko, likhna hai, madad | Repeat, pause, switch to typing, help |

Rules:
- Several matching names, or one that only sounds similar, are asked about. Never guessed.
- An unclear answer to a yes/no question repeats the question. It never counts as yes.
- Deleting, restoring a backup, closing several tasks and government submission are refused by voice.
- During dictation only a complete control phrase is a command; other sentences are visit text.
- Only one recogniser runs at a time and it is closed before the app speaks.

Code: `src/lib/guide/` (`commands.ts` phrases, `guide.ts` conversation, `bus.ts` what each screen
offers), `src/components/VoiceGuide.tsx`.

## Who listens (`src/lib/voice/providers.ts`)
| Provider | Used when | Shown as |
|---|---|---|
| `browser_online` | Online and the browser has a speech API. Audio may go to the browser maker | Online awaaz pehchaan |
| `browser_device` | The browser reports this language ready on the device (Chrome 139+ API) | Offline awaaz |
| `local_offline` | Our downloaded model is installed | Offline awaaz |
| `manual` | None of these | Likhkar bharein |

"Awaaz sirf isi phone par rakhein" (`/data`) rules the online service out completely, also as a fallback.
All providers give the same events, so extraction and correction handling do not change.

## Offline model
The optional `npm run speech:models` prepares files for this server: official Vosk models (Apache-2.0)
checked against pinned SHA-256 values, in `public/models` (not in git). Run it **before** building a
Docker image or deploying. Workers then download a language on `/data`: size shown, only on a tap, with
progress and cancel, checked by SHA-256, kept in its own cache. Needs https or localhost.

### Choice
| Option | Finding (12 Dec 2026) |
|---|---|
| Web Speech `processLocally` | Right first choice where present. No published list confirms Hindi or Marathi, so the app asks the browser. The desktop Chromium tested (156) said "unavailable" for hi-IN, mr-IN and en-IN |
| Vosk small Hindi 0.22 | **Chosen.** 45 MB, streams while speaking, runs in a worker. Publisher reports 20.9% and 24.7% word errors |
| Vosk small Indian English 0.4 | Offered with a warning. 38 MB, publisher reports 49% word errors |
| indic-lekhan (28 MB), Shruti-ONNX (32-54 MB per language), Swanada (178 MB) | Smaller or broader, but no verified browser build with Marathi streaming was found. Not tested |

### Measured here
Intel Core Ultra 7 165U laptop, Chromium 156, the production engine file.

| | Hindi |
|---|---|
| Audio | 12 recordings of real people from the public FLEURS set (137 s, 296 words) |
| Word error rate | **18.6%** after normalising chandrabindu and nukta |
| Speed | 0.66 × the length of the audio |
| Model load, first use after opening the app | 2.6 to 2.8 s |

In the production app with the server stopped, a FLEURS clip fed in as the microphone was written into
the visit transcript, and the browser's speech service was called zero times.

Limits of these numbers: read news-like sentences, clean audio, a fast laptop. **Not** measured: health
vocabulary, dialects, outdoor noise, Hinglish, a low-cost phone. English was tried only with a synthetic
American voice and 8 short phrases: 3 were exact, and "save" became "safe". There is no Marathi model.

Sources: [Chrome on-device API](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition/available_static),
[Vosk models](https://alphacephei.com/vosk/models), [FLEURS](https://huggingface.co/datasets/google/fleurs).
