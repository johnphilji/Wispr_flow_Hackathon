# ASHA Voice Register

ASHA Voice Register is a voice-first digital register prototype built for ASHA (Accredited Social Health Activist) workers in India. A worker narrates a household visit in Hindi, Hinglish, English, or Marathi; the app extracts structured fields in the browser using rule-based matching with exact source phrases, asks one short follow-up question at a time for missing fields, supports single-field voice or text corrections, requires explicit confirmation, saves records locally to `localStorage`, and renders each saved record as both a traditional register-style table and a structured digital record.

---

## Quickstart

**No keys needed.** There are no environment variables, API keys, databases, or external backends.

```bash
docker compose up --build
```

Open **http://localhost:3000** in **Google Chrome** or **Microsoft Edge**.

### Local development (without Docker)

```bash
npm install
npm run dev   # http://localhost:3000
```

Requires Node.js 20+.

---

## Using the Microphone

- Use **Google Chrome** or **Microsoft Edge** (the Web Speech API `SpeechRecognition` / `webkitSpeechRecognition` is not supported in Firefox or all mobile browsers).
- **Internet connection required**: Browser speech recognition sends audio to the browser vendor's speech service.
- **Microphone permission**: Allow microphone access in the browser address bar when prompted. If denied or offline, you can type directly into the transcript box at any time.

---

## Simulated Demo Narrations

Inside `/visit`, a collapsed **"Demo narrations (simulated) – not live voice"** section provides three synthetic narrations (complete Hinglish, incomplete Hinglish, and Devanagari Hindi) so judges can test extraction, follow-up questions, corrections, and saving without a microphone.

- Simulated narrations are always tagged `input_mode: "simulated"` (even if edited) and display a **"Simulated demo narration – not live voice"** / **"Simulated input"** badge everywhere they appear, including in `/registers` and `/registers/[id]`.

---

## Live Register

While the health worker speaks (or replays the simulated timeline via **"Replay recorded demo (simulated)"**), `reconcile(state, event, refDate)` in `src/lib/live/reconcile.ts` updates the structured visit record live and deterministically:

- **Live & Tentative vs Settled**: Interim speech recognition events (`kind: "interim"`) render tentative fields (`border-dashed` + `"sun raha hoon"` badge), while finalized events (`kind: "final"`) settle fields (`border-solid`) and emit `aria-live="polite"` announcements.
- **Self-Corrections & Provenance**: Spoken self-corrections (e.g., `"saatva mahina nahi, aathva mahina"`) update the field value, preserve an append-only `corrections` log (`<del>{from}</del> → <strong>{to}</strong>`), and highlight the exact source phrase in the transcript.
- **Relative Date Grounding**: Hinglish and Hindi relative dates (`"aaj"`, `"kal"`, `"parso"`, `"agle mahine"`, `"pichle hafte"`, `"15 din baad"`) are resolved to exact `YYYY-MM-DD` dates using local calendar arithmetic (`src/lib/live/grounder.ts`), with `resolvedFrom` provenance and single-item inline ambiguity resolution when needed.
- **Manual Locks**: Manually edited fields are locked so subsequent speech events never overwrite a worker's explicit edit.
- **Deterministic Replay**: Run `npx tsx scripts/verify-demo.ts` to replay `DEMO_TIMELINE` against multiple reference dates with zero network calls or LLMs.

---

## What Is Real vs. Simulated

- **Real**: Live Chrome/Edge Web Speech API recognition (`SpeechRecognition` / `webkitSpeechRecognition`), deterministic `reconcile()` field extraction, spoken self-corrections, relative date grounding, household continuity timelines, follow-up tracking, and `localStorage` persistence.
- **Simulated / Synthetic**: First-launch demo households and visits (`src/lib/demo-seed.ts`), plus the **"Replay recorded demo (simulated)"** timelines in `/visit` (`src/data/asr-timelines.ts`). All synthetic/replayed entries are explicitly tagged (`is_demo: true` / `input_mode: "simulated"`) and never presented as live microphone input.

---

## Honest Limitations

- **Online Chrome/Edge speech service**: Live voice recognition uses the browser's speech service, which processes audio online and requires an internet connection.
- **Unmeasured Hindi & Marathi accuracy**: Recognition quality on Hindi, Hinglish, and Marathi has not been formally benchmarked and varies by accent, code-switching, and background noise.
- **Rule-based coverage**: Deterministic extraction covers common phrasing (names, pregnancy month, weight, iron tablets, hemoglobin, blood pressure, next visit) without any LLM or paid API; unusual phrasing may require answering a follow-up question or editing a field.
- **Unencrypted local browser storage**: Records, households, and follow-ups are stored unencrypted in `localStorage` (`asha.records.v1`, `asha.households.v1`, `asha.followups.v1`). Clearing browser storage or clicking **Delete all data** in the Privacy sheet removes them.
- **Illustrative layouts & no government integration**: Both the register view and the structured digital record are illustrative prototypes—not an official government register and not connected to any government portal.
- **No medical advice & no user validation yet**: The app performs no clinical diagnosis or recommendations (only basic typo checks), and has not yet undergone field validation with ASHA workers.

---

## Project Structure

```text
src/
  app/
    layout.tsx                  # Root layout + DisclaimerBanner on every page
    page.tsx                    # Home screen (CTA, language selector, saved registers link)
    globals.css                 # Tailwind base, design tokens, mic-ring, print stylesheet
    visit/page.tsx              # 3-step visit flow (capture -> follow-up chat -> confirm & save)
    registers/page.tsx          # Saved records list (newest first)
    registers/[id]/page.tsx     # Dual-view detail page (RegisterView + DigitalRecordView + edit/delete)
  components/
    AppHeader.tsx               # Sticky header with back & home navigation
    DisclaimerBanner.tsx        # Top disclaimer banner
    MicButton.tsx               # 76px mic button with accessible labels & pulsing ring
    TranscriptBox.tsx           # Editable transcript textarea + grey interim live text
    FieldCard.tsx               # Field card with bilingual label, value, status chip, source phrase
    FieldEditors.tsx            # Field-specific inline editors (number, yes/no, date, text)
    ChatThread.tsx              # Follow-up dialogue bubbles, quick-reply chips, mic & text input
    ConfirmScreen.tsx           # Review & confirm screen with assumed-date checks & read-back
    RegisterView.tsx            # Traditional register-style table projection + print button
    DigitalRecordView.tsx       # Structured digital record projection + JSON preview + Copy
    InputModeTag.tsx            # microphone / microphone_edited / typed / simulated badge
  data/
    demo-narrations.ts          # 3 synthetic demo narrations
  lib/
    types.ts                    # Core TypeScript types
    lang.ts                     # Language preference (localStorage "asha.lang")
    speech.ts                   # Web Speech API wrapper + error mapping + input_mode helper
    hindiNumbers.ts             # Hindi number words (1–100), ordinals (1–9), Devanagari digits
    dates.ts                    # Local-calendar ISO & display date helpers
    extract.ts                  # Rule-based field extractor with exact source offsets
    dialogue.ts                 # Pure follow-up & single-field correction state machine
    storage.ts                  # localStorage CRUD with validation & try/catch
    record.ts                   # Pure toRegisterRow() and toDigitalRecord() projections
    __tests__/
      extract.test.ts           # Extraction unit tests
      dialogue.test.ts          # Dialogue & correction unit tests
      storage.test.ts           # Persistence & corruption-recovery unit tests
      record.test.ts            # Dual-view projection unit tests
  __tests__/
    speech.test.ts              # Speech helper & input_mode unit tests
Dockerfile                      # Multi-stage node:20-alpine build (non-root, port 3000)
docker-compose.yml              # Single "web" service on 3000:3000 (no env_file)
.env.example                    # Comment only (no keys needed)
```

---

## Running Tests & Lint

```bash
npm test       # Vitest unit tests (41 tests)
npm run lint   # ESLint
npm run build  # Production Next.js build
```
