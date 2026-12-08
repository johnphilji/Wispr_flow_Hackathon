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
| No signal in the village | **Installable offline PWA** – service worker precaches every screen; household profiles, records, due list and typed visits all work with zero network. A banner says plainly when you're offline and that only live voice needs internet. |
| "Whose house today?" | **Smart Due List** (`/due`) – auto-built from follow-ups, scheduled next visits, newborn visits and households not visited for 30+ days; grouped by village for route planning; **read aloud** (low-literacy friendly); **printable** as a monthly due list for the paper register. |
| Phone lost / browser cleared = register gone | **Backup & Restore** (`/data`) – one-tap backup file, shared straight to WhatsApp/Drive on Android; validated restore on a new phone (merge or replace, all-or-nothing with rollback); dashboard reminder when visits are unbacked; persistent-storage request; schema versioning. |
| Newborn visits tracked from memory | **HBNC schedule** – record delivery date + place on the household profile and the home-visit schedule (days 3, 7, 14, 21, 28, 42; plus day 1 for home births) becomes follow-ups that flow into the due list. Dates only, no clinical advice. |
| "Saved" but actually lost when storage is full | `saveRecord` now **fails loudly** (`StorageWriteError`); the visit screen keeps the draft and tells the worker instead of silently dropping the visit. |

---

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

**No API keys or `.env` file needed.** All extraction runs deterministically in the browser and persists locally in `localStorage`.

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
| **Voice Input** | Live Chrome/Edge Web Speech API recognition | Pre-recorded ASR event timelines (`src/data/asr-timelines.ts`) |
| **Extraction & Dates** | Deterministic `reconcile()`, `findMentions()`, `groundTemporal()` | — |
| **Data & Continuity** | `localStorage` persistence, household timelines, follow-up closure, edit locks | First-launch starter households & visits (`src/lib/demo-seed.ts`) |
| **Honesty Tagging** | Live mic tagged `"microphone"` / `"microphone_edited"`; typed tagged `"typed"` | Demo & replayed items always tagged `is_demo: true` / `input_mode: "simulated"` |

---

## Honest Limitations

- **Online speech service dependency**: Live voice recognition in Chrome/Edge sends audio to the browser vendor's online speech service and requires an internet connection.
- **Unmeasured Hindi & Marathi ASR accuracy**: Speech recognition quality across regional accents, code-switching, and noisy outdoor environments has not been formally benchmarked.
- **Rule-based extraction scope**: Deterministic patterns cover common phrasing for name, visit date, pregnancy month, weight, iron tablets, hemoglobin, blood pressure, and next visit date; unusual phrasing may require answering a follow-up prompt or editing a field.
- **Unencrypted local browser storage**: Records, households, and follow-ups are stored unencrypted in browser `localStorage` (`asha.records.v1`, `asha.households.v1`, `asha.followups.v1`). Clearing browser data or using **Privacy, Limitations & Delete All Data → Delete all data** erases them permanently unless a backup file was kept (`/data`). Backup files are plain JSON – store them somewhere private.
- **Offline scope**: Once the app has been opened online, every screen works offline and typed visits save normally. Live voice recognition still needs internet (browser speech service). The service worker is only active in production builds (`npm run build && npm start`), not `npm run dev`.
- **No multi-device sync**: Backup/restore moves data between phones manually; there is no server sync by design.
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
.env.example                    # Documents zero required environment variables
```

---

## Verification & Tests

```bash
npx tsc --noEmit               # TypeScript typecheck
npm run lint                   # ESLint
npm test                       # Vitest unit & component tests (16 files, 157 tests)
npx tsx scripts/verify-demo.ts # Deterministic Live Register CLI replay
npm run build                  # Production Next.js build
```
