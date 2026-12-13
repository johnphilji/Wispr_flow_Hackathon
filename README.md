# ASHA Saathi

**From voice notes to household continuity.**

ASHA Saathi is a voice-first digital companion designed for **ASHA (Accredited Social Health Activist)** workers in India. A worker speaks naturally about a household visit in **Hindi, Hinglish, English, or Marathi**; the application structures the visit record live, understands spoken self-corrections, resolves relative dates, tracks open follow-ups across visits, and preserves every record locally on the device—with **no backend, no database, no LLM, and no API keys required**.

---

## Why We Are Building ASHA Saathi

Community health workers carry out dozens of household visits every week across maternal and child health workflows. Today, their documentation workflow creates friction on two fronts:

1. **Double-entry and form fatigue**: Field workers often jot quick notes during home visits and later copy them into paper registers or rigid mobile forms, spending time tapping small fields instead of focusing on the family.
2. **Broken continuity between visits**: Paper registers are organized chronologically by visit rather than by household, making it hard to recall what was recorded last month, what was left `not recorded` (such as a missed hemoglobin test), or which follow-up actions are still open.

**ASHA Saathi** turns a single spoken visit note into a structured, verifiable record while keeping the worker in control:
- **Remember** the previous confirmed visit and open follow-ups before speaking.
- **Capture** today's visit by voice with live field extraction and provenance highlighting.
- **Correct** mistakes naturally by speaking (*"saatva mahina nahi, aathva mahina"*) or tapping to edit.
- **Confirm** explicitly before saving—never silently guessing or inventing health values.
- **Carry forward** unresolved follow-ups and compare changes across visits.

---

## What's New for the Finale: Built for the Field

Round 2 proved that voice can fill a visit record. For the finale we focused on what stops ASHAs from using any app in practice. Research on ASHA digital tools keeps naming the same barriers: **patchy connectivity**, **double entry across paper registers and several apps**, **data loss and cost borne by the worker**, and **planning the day from a due list** (preparing the monthly ANC beneficiary/due list is itself an NHM-incentivised task).

| Field pain point | What ASHA Saathi now does |
| --- | --- |
| No signal in the village | **Offline-first PWA** – every screen opens, and households, visits and follow-ups can be created, with no network. Records live in IndexedDB. **Hindi voice also works offline** after one optional 51 MB download ([details and measurements](docs/VOICE.md)). |
| "Whose house today?" | **Smart Due List** (`/due`) – auto-built from follow-ups, scheduled next visits, newborn visits and households not visited for 30+ days; grouped by village for route planning; **read aloud** (low-literacy friendly); **printable** as a monthly due list for the paper register. |
| Phone lost / browser cleared = register gone | **Backup & Restore** (`/data`) – one-tap backup file, shared straight to WhatsApp/Drive on Android; validated restore on a new phone (merge or replace, all-or-nothing with rollback); dashboard reminder when visits are unbacked; persistent-storage request; schema versioning. |
| Hands full, small buttons | **Voice Guide on every screen** – "Sunita ka ghar kholo", "pichhli visit batao", "visit shuru karo", "save karo". It asks when a name is unclear and never saves without "Haan". |
| Pregnancy is only one of many visits | **Voice forms** (`/record`) – newborn, child and immunisation, general illness and NCD visits use the same parser. Each value shows the words it came from; doubtful ones must be checked before saving. Saved on the phone and in backups, not yet in cloud sync. |
| Two phones, or a lost one | **Optional cloud sync** (Supabase) – changes wait on the phone, upload once, and conflicting edits are shown instead of overwritten ([setup](docs/CLOUD-SETUP.md)). |
| Newborn visits tracked from memory | **HBNC schedule** – record delivery date + place on the household profile and the home-visit schedule (days 3, 7, 14, 21, 28, 42; plus day 1 for home births) becomes follow-ups that flow into the due list. Dates only, no clinical advice. |
| "Saved" but actually lost when storage is full | `saveRecord` now **fails loudly** (`StorageWriteError`); the visit screen keeps the draft and tells the worker instead of silently dropping the visit. |

---

### From a spoken number to a referral
- **Referral flags.** When a spoken value passes a limit printed in an official ASHA book (BP 140/90, hemoglobin below 7, danger signs, newborn weight and fever), a card shows it with the book and page. It is not a diagnosis: the ANM or doctor decides. No clinician has reviewed the rules yet.
- **Referral slip** by tap or voice: reasons, readings, time; print or share. It is saved, and the household stays first on the due list until she has been seen.
- **Morning route.** "Mera schedule batao" reads the households past a limit first.
- **Village offline mode.** One switch, or "offline mode chalu karo": recognition only on this phone, sync paused.
- **Pregnancy register** (`/registers/pregnancy`): table, CSV and print for copying by hand. Not connected to RCH or ANMOL.

See `docs/DEMO-SCRIPT.md` and `docs/PITCH.md`.

## Core Capabilities

### 1. Live Register (`reconcile(state, event, refDate)`)
While the worker speaks (or replays a recorded timeline), `src/lib/live/reconcile.ts` updates the structured visit record deterministically in real time:
- **Tentative vs. Settled State**: Interim speech recognition hypotheses (`kind: "interim"`) appear as tentative fields (`"sun raha hoon"`), while finalized events (`kind: "final"`) settle fields and announce updates via `aria-live="polite"`.
- **Spoken Self-Corrections**: Understands natural Hindi/Hinglish correction cues (`nahi`, `matlab`, `sorry`)—for example, *"saatva mahina nahi, aathva mahina"* updates `pregnancy_month` from `7` to `8` and records an append-only correction entry (`7 → 8`).
- **Source Provenance**: Every extracted value links back to the exact spoken phrase (`span` + `phrase`) and highlights it directly in the transcript.
- **Relative Date Grounding**: Resolves Hindi, Hinglish, and English relative dates (`aaj`, `kal`, `parso`, `agle mahine`, `pichle hafte`, `teen hafte pehle`, `15 din baad`, with month-end clamping) to exact `YYYY-MM-DD` dates using local calendar arithmetic (`src/lib/live/grounder.ts`). Ambiguous bare dates trigger an inline clarification instead of guessing.
- **Manual Edit Locks**: Manually edited fields are locked (`locked: true`) so later speech events never overwrite a worker's explicit edit.

### 2. Loop-Closing Moment (`loopCloser.ts`)
Before speaking, `/visit` displays open follow-ups and `not_recorded` items from the household's previous visit:
- As the live engine settles a matching field (e.g., Hemoglobin or Weight), the open item ticks off **tentatively** with its source phrase highlighted.
- When speaking stops, any remaining open items are surfaced as `"Ek baat baaki: ..."`.
- Nothing closes automatically—Step 3 asks **"Band karein?"** so the worker explicitly confirms which follow-ups to mark completed upon saving. Unresolved items carry forward without duplicates.

### 3. Household Continuity & Change Comparison
- **Persistent Household Profiles** (`/households`, `/households/view?id=…`): Chronological visit timeline, previous confirmed visit summary, and follow-up management (`Overview`, `Visit History`, `Follow-ups`).
- **Non-Diagnostic Comparison** (`src/lib/compare.ts`): Highlights what changed, stayed the same, or was newly recorded compared to the previous visit without generating medical diagnoses or clinical good/bad judgements.
- **Dual-View Register & Digital Record** (`/registers`, `/registers/view?id=…`): Searchable, filterable register (table on desktop, compact cards on mobile) with printable traditional register layout (`RegisterView`), structured `DigitalRecordView`, inline field editing, corrections history, and JSON export.

---

## Quickstart

**No API keys or `.env` file needed.** All extraction runs deterministically in the browser and records are kept on the device (IndexedDB). Cloud sync and offline voice are optional extras.

### Run with Docker
```bash
docker compose up --build
```
Open **http://localhost:3000** in **Google Chrome** or **Microsoft Edge**.

### Run Locally (Node.js 20+)
```bash
npm install
npm run dev   # http://localhost:3000
```

### Offline build (service worker and offline voice)
```bash
npm run speech:models   # optional, once: downloads and checks about 82 MB of open speech models
npm run build
npm start
```

More: [architecture, limits and schemas](docs/ARCHITECTURE.md) · [voice commands and offline speech](docs/VOICE.md) · [cloud setup](docs/CLOUD-SETUP.md) · [manual offline test](docs/OFFLINE-TEST-GUIDE.md)

---

## Using the Microphone & Demo Mode

- **Supported Browsers**: Use **Google Chrome** or **Microsoft Edge** for live voice input (Web Speech API `SpeechRecognition` / `webkitSpeechRecognition`). Firefox and some mobile browsers do not support `SpeechRecognition`.
- **HTTPS / Localhost**: Browsers allow microphone access on `http://localhost:3000` and on `https://` deployments.
- **Fallback**: If microphone permission is denied, offline, or unsupported, workers can type or edit directly in the transcript box at any time.
- **Simulated Demo Data & Replay**:
  - On first launch when `localStorage` is empty, `src/lib/demo-seed.ts` seeds 3 illustrative demo households, 3 visits, and 3 pending follow-ups.
  - Inside `/visit`, **"Replay recorded demo (simulated)"** and **"Try an example (demo)"** replay pre-recorded ASR timelines (`src/data/asr-timelines.ts`) so evaluators can test live extraction, flicker handling, and self-corrections without a microphone.

---

## What Is Real vs. Simulated

| Aspect | Real | Simulated / Synthetic |
| --- | --- | --- |
| **Voice Input** | Live Chrome/Edge speech recognition, or the downloaded offline model | Pre-recorded ASR event timelines (`src/data/asr-timelines.ts`) |
| **Extraction & Dates** | Deterministic `reconcile()`, `findMentions()`, `groundTemporal()` | — |
| **Data & Continuity** | IndexedDB persistence, household timelines, follow-up closure, edit locks | First-launch starter households & visits (`src/lib/demo-seed.ts`), never uploaded |
| **Honesty Tagging** | Live mic tagged `"microphone"` / `"microphone_edited"`; typed tagged `"typed"` | Demo & replayed items always tagged `is_demo: true` / `input_mode: "simulated"` |

---

## Honest Limitations

- **Optional ID card reading**: off unless `GEMINI_ID_SCAN=on`. The card number is covered and cut away on the phone; only the remaining part goes to Google, after the card holder agrees. On Google's free plan what is sent may be used and reviewed, so use made-up cards there.
- **Optional online AI**: with `GEMINI_API_KEY` set on the server, a health question the app cannot answer can go to Google Gemini, after the user says yes. Only the question is sent, with household names and long numbers removed. Google may keep it under its own terms. Without the key nothing changes.
- **Online voice leaves the phone**: Chrome/Edge usually send audio to the browser vendor. Offline voice (Hindi, weaker English) keeps it on the phone; there is no offline Marathi model.
- **Speech accuracy is only partly known**: the offline Hindi model made 18.6% word errors on 12 clean public recordings. Health vocabulary, dialects, noise, Hinglish and low-cost phones are not measured.
- **Rule-based extraction scope**: Deterministic patterns cover common phrasing for name, visit date, pregnancy month, weight, iron tablets, hemoglobin, blood pressure, and next visit date; unusual phrasing may require answering a follow-up prompt or editing a field.
- **Unencrypted local browser storage**: Records are stored unencrypted in IndexedDB. Clearing browser data or using **Delete all data** erases them unless they were synced or a backup file was kept (`/data`). Backup files are plain JSON – store them somewhere private.
- **Offline scope**: The app must be opened online once. The service worker only runs in production builds, not `npm run dev`.
- **Voice forms are phone and backup only**: newborn, child, illness and NCD entries are not uploaded by cloud sync. Their fields are illustrative, with no scoring.
- **Cloud sync is new**: tested against real PostgreSQL in the test suite, not yet on a live Supabase project. Not for real patient data until the review in `docs/CLOUD-SETUP.md` is done.
- **Illustrative layouts & no government integration**: Register and digital record views are prototype layouts and are not connected to any government portal or health information system.
- **No clinical advice & no field validation yet**: The app performs no medical diagnosis or clinical recommendations (only basic typo checks), and has not yet been validated in live field trials with ASHA workers.

---

## Project Structure

```text
src/
  app/
    layout.tsx                  # Root layout + local @fontsource fonts
    globals.css                 # Design tokens, responsive sidebar/bottom-nav, print CSS
    page.tsx                    # Home dashboard (stats, follow-ups, recent visits, language switcher)
    visit/page.tsx              # 3-step voice visit (Live Register, Follow-up chat, Confirm & band karein)
    households/page.tsx         # Searchable household list
    households/view/page.tsx    # Household profile (Overview, Visit History, Follow-ups, HBNC delivery card)
    followups/page.tsx          # Follow-up management (desktop table + mobile cards)
    registers/page.tsx          # Searchable/filterable register (desktop table + mobile cards)
    registers/view/page.tsx     # Dual-view detail (RegisterView + DigitalRecordView + comparison)
    due/page.tsx                # Smart due list (village groups, read-aloud, printable)
    data/page.tsx               # Backup & restore
    manifest.ts                 # PWA manifest (installable, shortcuts)
  components/
    AppShell.tsx                # Responsive Sidebar (>=768px), BottomNav (<768px), TopBar
    PrivacySheet.tsx            # Honest privacy notice + confirmed "Delete all data"
    live/
      HighlightedTranscript.tsx # Transcript with colour-coded provenance spans + edit toggle
      LiveRecord.tsx            # Tentative vs settled cards, correction chips, ambiguity & locks
    ConfirmScreen.tsx           # Explicit review, typo checks, read-back, save
    RegisterView.tsx            # Printable register table
    DigitalRecordView.tsx       # Structured digital record + inline edit + JSON copy
    VisitComparisonCard.tsx     # Non-diagnostic comparison with previous confirmed visit
  data/
    asr-timelines.ts            # Deterministic replay timelines (Hinglish, flicker, Devanagari)
    demo-narrations.ts          # Synthetic demo narrations
  lib/
    live/
      types.ts                  # AsrEvent, LiveState, FieldState, Correction, Ambiguity
      reconcile.ts              # Pure reconcile(state, event, refDate), lockField, resolveAmbiguity
      grounder.ts               # Relative date grounding + month-end clamping
      bridge.ts                 # LiveState -> VisitDraft bridge
      loopCloser.ts             # Phase 5 open-item tracking & tentative closure
    extract.ts                  # Rule-based field & mention extractor with UTF-16 offsets
    hindiNumbers.ts             # Hindi words (1-100), ordinals, Devanagari digits, fractions
    dialogue.ts                 # Follow-up clarification state machine
    households.ts               # Household profile CRUD & timeline queries
    followups.ts                # Follow-up CRUD, duplicate guard & speech date parsing
    compare.ts                  # Visit-to-visit diff computation
    storage.ts                  # localStorage CRUD with validation
    demo-seed.ts                # First-launch synthetic demo data seeder
    dueList.ts                  # Pure due-list builder (buckets, village grouping)
    backup.ts                   # Backup/restore, merge rules, schema migrations, reminders
    hbnc.ts                     # Newborn home-visit schedule -> follow-ups
    pwa.ts                      # Service-worker registration, persistent storage, online hook
    routes.ts                   # householdHref / recordHref (offline-friendly query URLs)
    speech.ts                   # Web Speech API wrapper + AsrEvent emission
public/
  sw.js                         # Offline-first service worker (no data ever leaves the device)
  offline.html                  # Trilingual fallback for never-visited pages
  icons/                        # PWA icons (generated by scripts/generate-icons.mjs)
scripts/
  verify-demo.ts                # CLI deterministic replay check across reference dates
  generate-icons.mjs            # Dependency-free PNG icon generator
Dockerfile                      # Multi-stage node:20-alpine build (non-root, port 3000)
docker-compose.yml              # Single "web" service on 3000:3000 (no .env required)
.env.example                    # Optional cloud settings; none are required
```

---

## Verification & Tests

```bash
npx tsc --noEmit               # TypeScript typecheck
npm run lint                   # ESLint
npm test                       # Vitest unit & component tests (49 files, 782 tests)
npx tsx scripts/verify-demo.ts # Deterministic Live Register CLI replay
npm run build                  # Production Next.js build
```
