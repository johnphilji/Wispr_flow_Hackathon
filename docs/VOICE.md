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
| Teekakaran kholo / Navjat ka checkup / Bukhar ki visit / NCD form | Opens that voice form, for the household being discussed |
| Peeche jao | Previous screen |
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

- A nearly right word may open a screen, a list or a form. It never saves or changes anything.

Code: `src/lib/guide/` (`commands.ts` phrases, `guide.ts` conversation, `bus.ts` what each screen
offers), `src/components/VoiceGuide.tsx`.

## Voice forms (`/record`, `src/lib/forms/`)
One parser and one screen serve every form in `schemas.ts`: newborn, child and immunisation, general
illness, NCD. Pregnancy keeps its own `/visit` flow. A new form is a new entry in `FORMS`, not new code.
- Each field is heard, to be checked, not recorded, or empty. Implausible numbers, two different values
  and vague dates must be checked before saving.
- The verdict belongs to the words nearest the name, so a misheard word cannot pass on the next answer.
- No score, diagnosis or risk level is computed. The NCD fields follow the app's earlier checklist; the
  official CBAC form could not be opened to compare.
- Saved on the phone and in backups. **Not in cloud sync**; only the follow-up a form creates is.

Sources: [National Immunization Schedule](https://nhm.gov.in/New_Updates_2018/NHM_Components/Immunization/report/National_%20Immunization_Schedule.pdf),
[HBNC/HBYC handbook](https://nhsrcindia.org/sites/default/files/2022-02/Handbook%20for%20ASHA%20Facilitators%20and%20MPWs%20on%20HBNC%20and%20HBYC.pdf).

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

Whisper, same 12 clips and scoring (Node, not the browser):

| Model | Word errors |
|---|---|
| Vosk small Hindi 0.22 (shipped) | **18.6%** |
| [whisper-tiny-hindi-ONNX](https://huggingface.co/astronova001/whisper-tiny-hindi-ONNX) | 36.8% |
| [whisper-base](https://huggingface.co/onnx-community/whisper-base) | 159% |
| [whisper-tiny](https://huggingface.co/onnx-community/whisper-tiny) | 637% (repeats itself) |

[collabora/whisper-tiny-hindi](https://huggingface.co/collabora/whisper-tiny-hindi) reports better figures
but has no browser build, so it was not tested.

Health phrases: 12 sentences in a **synthetic** Hindi voice (MMS-TTS) through the shipped model. Weights,
months, fever and feeding came back right. "Pentavalent", "bata nabbe" and "save karo" did not; the last is
now accepted as it is heard. Two were also played into the production app with the server stopped.

Limits of these numbers: read news-like sentences, clean audio, a fast laptop. **Not** measured: health
vocabulary, dialects, outdoor noise, Hinglish, a low-cost phone. English was tried only with a synthetic
American voice and 8 short phrases: 3 were exact, and "save" became "safe". There is no Marathi model.

Sources: [Chrome on-device API](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition/available_static),
[Vosk models](https://alphacephei.com/vosk/models), [FLEURS](https://huggingface.co/datasets/google/fleurs).

### What it writes for a pregnancy visit
On 12 Dec 2026, 20 English and 18 Hindi sentences were played to both models with synthetic voices
(the app's own and two Windows voices). Hindi got the commands, names, weeks, hemoglobin and symptoms,
and wrote "pata" for "bata" in BP. English got numbers and symptoms, but wrote "wait" for weight,
"he may globe and" for hemoglobin, "bird vision" for blurred vision and pieces for Indian names. The
reader accepts these, directly before a number only; a name in pieces is asked about, never assumed.
The exact outputs are in `src/lib/__tests__/offlineHeard.test.ts`. No person has been recorded.

## Speaking: the app's own Indian voices

Many phones and most PCs have no Indian voice and read Hindi like an American. The app therefore has its
own female voices for Hindi/Hinglish, Marathi, Kannada and Indian English (`src/lib/voice/ownVoice.ts`).

- **Order:** own voice → Indian voice of the device → nothing is said (the text is on screen). Never a foreign voice.
- **Download:** about 38 MB for the first language and 10 MB for each further one, once. It starts by itself
  2.5 s after a page opens, except when the browser reports mobile data or data saver; then only on a tap in
  Voice & language. Not every browser reports mobile data (iPhones do not). Files are checked with SHA-256.
- **Offline:** after that no internet is needed. What is said never leaves the device.
- **Hinglish:** text on screen stays as it is, but the voice gets Hindi script: "Wajan: 56.5 kg" is read as
  "वज़न, साढ़े छप्पन किलो" (`src/lib/voice/spoken/`).
- **Flow:** the next sentence is made while the last one plays, with a steady 0.24 s between sentences. A slow
  phone starts a little later instead of pausing in the middle (`headStart`).
- **Kept sound:** only fixed lines without names or values (`commonLines.ts`).

Measured on the development laptop (14 threads, one used) in the built-in browser: about 0.3 s of work per
second of speech, first words 0.7–0.9 s after the tap, at once for lines already prepared. Not yet measured on a
phone. Marathi and Kannada have not been checked by a native speaker. Credits: `public/voices/CREDITS.md`.
