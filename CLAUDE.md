# CLAUDE.md — ASHA Saathi

Guidance for Claude Code when working in `c:\Github\Wispr_flow_Hackathon`.

## Project Overview

**ASHA Saathi** (*From voice notes to household continuity*) is a voice-first digital companion for **ASHA (Accredited Social Health Activist)** community health workers in India.

### Why This Product Exists
1. **Reduce double-entry & form fatigue**: Community health workers speak naturally in **Hindi, Hinglish, English, or Marathi** instead of tapping tiny form fields during outdoor home visits.
2. **Preserve household continuity**: Paper registers are ordered chronologically by visit date rather than by family. ASHA Saathi remembers each household's previous confirmed visit, highlights what changed, and carries forward unresolved follow-up actions across visits.

### Local-First / Zero-Key Constraint
- Built with **Next.js 14 (App Router)**, **React 18**, **TypeScript**, and **Tailwind CSS**.
- **No backend, LLM or keys required** (an online AI answer is optional, see below). Optional Supabase sync (`.env.example`, publishable key only); with nothing configured everything must still work.
- Voice: the browser's Web Speech API, or a downloaded Vosk model offline; typing always works.
- Extraction and reconciliation run deterministically in the browser.
- Records persist in IndexedDB (`src/lib/db`), read through an in-memory mirror. Never write record keys to `localStorage` directly.

---

## Commands & Verification

Always run these after code changes (PowerShell uses `;` rather than `&&` if older PowerShell, or run sequentially):

```bash
npx tsc --noEmit                # TypeScript typecheck
npm run lint                    # Next.js ESLint
npm test                        # Vitest suite (currently 54 files, 788 tests)
npx tsx scripts/verify-demo.ts  # Deterministic CLI replay check
npm run build                   # Production Next.js build
```

### Docker & Deployment Notes
- `.npmrc` sets `legacy-peer-deps=true` because `vitest@5.1.2` declares an optional peer dependency on `@types/node@^22 || >=24` while `package.json` pins `@types/node@^20`. Keep `.npmrc` intact for Vercel and clean `npm install`.
- `Dockerfile` runs `npm ci --legacy-peer-deps`, creates `/app/public` (`mkdir -p /app/public`), builds standalone Next.js output (`next.config.js` has `output: "standalone"` and `optimizeFonts: false`), and serves on port `3000`.
- `docker-compose.yml` exposes `3000:3000` with no `.env` required.

---

## Architecture & Key Modules

### 1. Live Register Engine (`src/lib/live/`)
- **`src/lib/live/types.ts`**: Types for `AsrEvent` (`interim` | `final`), `LiveField`, `Mention`, `FieldState`, `Correction`, `FieldEvent`, `Ambiguity`, and `LiveState`.
- **`src/lib/live/reconcile.ts`**: Pure deterministic reducer `reconcile(state, event, refDate)` plus `createInitialLiveState`, `lockField`, and `resolveAmbiguity`.
  - Handles interim flicker without creating false corrections.
  - Understands Hindi/Hinglish correction cues (`nahi`, `matlab`, `sorry`)—e.g. `"saatva mahina nahi, aathva mahina"` updates `7 -> 8` and records an append-only `Correction`.
  - Raises `Ambiguity` when bare numbers or unanchored dates are unclear instead of guessing.
  - `lockField()` protects manually edited fields from later speech overwrites.
- **`src/lib/live/grounder.ts`**: Local-calendar relative date grounding (`groundTemporal`, `addMonthsClamped`) supporting `aaj`, `kal`, `parso`, `agle/pichhle hafte`, `N din/hafte/mahine baad/pehle`, weekday phrases, and month-end clamping (`2026-03-31` minus 1 month -> `2026-02-28`).
- **`src/lib/live/bridge.ts`**: `liveStateToVisitDraft()` converts `LiveState` into a `VisitDraft` for Step 2 & Step 3.
- **`src/lib/live/loopCloser.ts`**: Connects open follow-ups and `not_recorded` fields from the previous visit (`deriveOpenLoopItems`, `evaluateLoopClosures`) to live settled fields:
  - Interim ASR flicker must **not** close an item.
  - Closing in Step 1 is tentative until explicitly confirmed in Step 3 (`"Band karein?"`), then linked via `closed_by_visit_id`.
  - Legacy follow-ups without `fieldRef` still render and work cleanly.

### 2. Core Domain & Persistence (`src/lib/`)
- **`src/lib/extract.ts`** & **`src/lib/hindiNumbers.ts`**: Rule-based extractor + `findMentions()` returning UTF-16 `[start, end)` offsets; supports Devanagari digits, Hindi words (1–100), ordinals (1–9), and fractions (`dhai`, `dedh`, `sawa`, `saadhe`, `paune`). Keep regex boundaries Devanagari-safe (do not rely on `\b` for Devanagari).
- **`src/lib/dialogue.ts`**: Pure state machine for Step 2 follow-up questions, typo checks (weight outside 25–150 kg, pregnancy month outside 1–9), and single-field corrections.
- **`src/lib/households.ts`**: Persistent household profiles (`asha.households.v1`), timeline queries, `getPreviousConfirmedVisit()`.
- **`src/lib/followups.ts`**: Follow-up tracking (`asha.followups.v1`), duplicate prevention on pending follow-ups, `parseFollowUpFromSpeech()` (flags ambiguous phrases like `"baad mein"` / `"agle mahine"` as `date_ambiguous: true`).
- **`src/lib/compare.ts`**: Factual visit-to-visit comparison (`changed`, `unchanged`, `newly_recorded`) with zero medical diagnosis.
- **`src/lib/storage.ts`**: Validated record CRUD on the local store, persisting `history` and `corrections`.
- **`src/lib/dueList.ts`**: Pure `buildDueList()` worklist from pending follow-ups, uncovered next-visit dates and households with no visit in 30+ days; `bucketFor`, `countByBucket`, `groupByVillage`.
- **`src/lib/backup.ts`**: Versioned backup (`asha-saathi-backup`, schema v1), `parseBackup` validates untrusted files item-by-item, `restoreBackup` merge/replace with full rollback on write failure, `getBackupStatus` reminder logic, `runMigrations` (`asha.schema_version`).
- **`src/lib/hbnc.ts`**: HBNC newborn home-visit schedule (institutional 3/7/14/21/28/42; home adds day 1) → tagged follow-ups (`kind: "hbnc"`, `hbnc_day`). Delivery date is always entered explicitly, never inferred from speech.
- **`src/lib/pwa.ts`** + **`public/sw.js`**: Production-only service worker (network-first pages with cache fallback, cache-first `/_next/static`, RSC fetches never cached so Next falls back to a full navigation), `navigator.storage.persist()`, `useOnlineStatus()`.
- **`src/lib/routes.ts`**: Detail pages use query URLs (`/households/view?id=`, `/registers/view?id=`) so one cached page serves every id offline. Always link via `householdHref()` / `recordHref()`; legacy `/households/[id]`, `/registers/[id]` only redirect.
- **`src/lib/storage.ts`**: `saveRecord()` throws `StorageWriteError` when the write fails – callers must handle it (the visit page keeps the draft and shows `t.ops.saveFailed`).
- **`src/lib/demo-seed.ts`**: Seeds 3 starter synthetic households (`Sunita Sharma`, `Kamla Devi`, `Pooja Verma`), 3 visits (`input_mode: "simulated"`), and 3 pending follow-ups on first launch when storage is empty (`asha.demo_seeded.v1`).
- **`src/lib/speech.ts`** & **`src/data/asr-timelines.ts`**: Web Speech API wrapper emitting `AsrEvent`s with final deduplication, plus synthetic replay timelines (`DEMO_TIMELINE`, `FLICKER_TIMELINE`, `DEVANAGARI_TIMELINE`).
- **`src/lib/i18n.ts`**: Complete translations (`hi` Hinglish, `en` English, `mr` Marathi) via `useAppLang()` and `getTranslations(lang)`.
- **`src/lib/dates.ts`**: Local-calendar ISO helpers and `dd MMM yyyy` display formatting (`formatDisplayDate`).

### Voice, clarification and continuity (finale features; copy lives in `src/lib/finaleCopy.ts` as `t.finale.*`)
- **`src/lib/speech.ts`** `createVoiceSession()` + **`useVoiceSession.ts`**: the only way to open the microphone. `continuous` (Step 1) reconnects after Android's early endings and network blips; `single` takes one answer and closes. Every end flushes pending interim words as a final, so recognised text is never dropped. Errors are `VoiceErrorCode`s with copy in `t.finale.voice.err`.
- **`VoiceStatusPanel`** (status, language, errors, retry / type instead, voice check) and **`VoiceAnswerBar`** (mic + text box for one answer; used by Step 2, Step 3 corrections and `/due`). Browser connectivity and speech-service availability are separate rows on purpose.
- **`spokenIntent.ts`**, **`spokenDate.ts`**, **`dialogue.ts`**: yes / no / not recorded and dates. A spoken next-visit date is read back and stays `assumed` until "Haan". Vague dates never become a date.
- **`visitSession.ts`**: unfinished visit in `sessionStorage` (`asha.draft`), restored with a "Start fresh" option. It is never a record until Step 3 is confirmed.
- **`rebuildFromText()`** (`live/reconcile.ts`) re-reads an edited transcript while keeping hand-set fields; **`mergeAnsweredFields()`** (`live/bridge.ts`) keeps Step 2 answers when going back to Step 1; **`evaluateDraftClosures()`** closes follow-ups from Step 2 answers too.
- **`continuity.ts`** + **`ContinuityCard`**: previous / this visit / next, on `/households/view` and `/registers/view`. Use `getVisitBefore()` for old records.
- **`stressScenarios.ts`**: shared by `/stress-test` and Vitest. Add new tricky phrases here so both get them.
- **`nameMatch.ts`** (Devanagari and Roman names) + **`worklistVoice.ts`**: spoken due-list commands. Several or only similar matches are offered, never picked.
- **`storage.ts`** `writeAllOrNothing()`: used by restore and `resetDemoData()` for rollback.

### Offline-first layer (see `docs/ARCHITECTURE.md`, `docs/VOICE.md`)
- **`db/localStore.ts`**: `readAll` is synchronous; wrap multi-record changes in `await transact(() => …)` (atomic, durable, rolls back). Pages render behind `LocalDataProvider` and use `useLocalData(refresh)`.
- **`sync/`**: `engine.ts` (outbox, conflicts), `manager.ts` (UI state, login), `integrations.ts` (empty on purpose). Server rules are in `supabase/migrations`; `src/test/pgRemote.ts` runs them in tests. All eight kinds in `SYNC_TYPES` sync (households, visits, follow-ups, members, activities, referrals, community, worklog); a new kind needs a table, a line in `apply_change` and `sync_pull_all`, and a Dexie version. `remote.everything()` holds the five newer kinds back while the cloud lacks `20261213000100_sync_everything.sql`. Demo households, simulated visits and `idScans` never sync. Never call a cloud upload a government submission.
- **`guide/`** + **`VoiceGuide.tsx`**: app-wide voice. `respond()` is pure; screens offer actions with `useGuideActions()`. Offline page changes are full reloads, so conversation state must survive one (`asha.guide.resume`).
- **`voice/providers.ts`**: picks the recogniser. `voice/models.ts` downloads only on a tap and checks SHA-256. `npm run speech:models` fills the git-ignored `public/models`. On Vercel `vercel.json` runs it before the build. Hinglish uses the Hindi model (`modelLang()`).
- **`forms/`** + `/record`: schema-driven voice forms (`schemas.ts` fields, `parse.ts` one parser for all, `copy.ts`). Add a form in `FORMS`. A verdict must never cross a misheard word; keep those tests.
- **`db/localStore.ts`** `writeCompanionAll()` writes differences only (never clear the table: overlapping saves lost rows); await `companionSaved()` before saying "saved".
- Guide: `parseMisheard()` may only open screens, lists and forms, never save or change. Spellings the offline model really writes are in the tests.
- **`voice/ownVoice.ts`** + `voice/tts-engine/`: the app's own Indian voices (ONNX in a worker, files in `public/voices`, engine copied by `npm run voice`, which runs before `dev` and `build`). `speak()` is the only way to say something: own voice, then an Indian device voice, then silence with the text on screen. Never a foreign voice. Only lines in `commonLines.ts` are kept as sound: no names or values there.
- **`voice/spoken/`**: screen text to Hindi/Marathi/Kannada script for the voice (dates, units, BP, names). A new Roman word in Hindi copy must be added to `words.ts`; a test lists the missing ones.
- **`voice/wakeWord.ts`** + `WakeWord.tsx`: "Hey Saathi" (off by default, switch on the home screen). Only the downloaded Hindi model listens, in every app language, on the phone; a small grammar hears the call, the full recogniser then reads the rest of the sentence. It gives the microphone up through `onMicrophoneNeeded()`. Works only while the app is on screen: never claim otherwise.
- `docs/DEMO-SCRIPT.md`: stage script and what not to claim.
- `speak()` closes the microphone first; a starting session cancels speech. Keep it that way.

### Referral flags and morning route
- **`clinical/`**: `referralRules.ts` (limits + sources, `householdPriorities`), `signs.ts` (danger signs with negation), `pregnancy.ts` (weeks, LMP, EDD), `copy.ts`, `slip.ts`. UI: `SafetyAlert` (offers `refer` to the voice guide), `ReferralSlip`, `/referrals/slip?id=`.
- A household past a limit stays first in `currentWorklist()` (`worklist.ts`) until the value is measured again or the referral is marked attended. Always use `currentWorklist()`, not `buildDueList()`, in screens.
- There is no offline switch (removed on request, 13 Dec 2026: left on by mistake, it blocked the voice). `providers.ts` uses the online recogniser with internet and a downloaded one without. Do not bring a switch back without asking.
- **One language at a time**: copy written once in Roman Hindi is shown in Devanagari for `hi` by `hindiCopy.ts` (through `getTranslations`, `langPick`, `pick`); a new Roman Hindi word goes into `voice/spoken/words.ts`. Labels typed in screens go through `ui(lang, "English")` in `uiWords.ts`. Never write `lang === "en" ? … : …` in a screen. Saved names and her own words are never respelled. Tests: `oneLanguage.test.ts`.
- **`pregnancyRegister.ts`** + `/registers/pregnancy`: table and CSV for copying by hand. Keep the formula guard.
- **`offlineHeard.test.ts`**: text the offline recognisers really wrote ("wait fifty four kilos"). When changing number or command parsing, play real audio to the models and add what they write; typed guesses miss these.
- `BottomSheet` renders on `document.body`: inside an animated card, `position: fixed` is trapped.

### 3. UI & App Router Pages (`src/app/`, `src/components/`)
- **`src/components/AppShell.tsx`**: Responsive shell with `Sidebar` (`>= 768px`), `BottomNav` (`< 768px`, hidden on `/visit` to preserve mobile thumb/keyboard space), and `TopBar` with global `HI / EN / MR` switcher and flex search bar.
- **`src/components/PrivacySheet.tsx`**: Honest privacy & limitations notice + 2-step **"Delete all data"** confirmation.
- **Routes**:
  - Opening flow (no `AppShell`): `/` (`WelcomeScreen`: animated logo, "Get started") → `/language` → `/login` → `/dashboard`. Anyone signed in or with `localAccess.ts` set sees the logo briefly and goes to `/dashboard`; a slow network never holds it. Logging out returns to `/`. `introVoice.ts` says the name and promise from clips in `public/intro` (at the first touch if the browser blocks sound). Copy in `src/lib/welcomeCopy.ts`; tests in `src/app/__tests__/opening.test.tsx`. All three pages are precached for offline use. The PWA `start_url` is `/`.
  - `/dashboard` ([src/app/dashboard/page.tsx](src/app/dashboard/page.tsx)): Dashboard (black "today" panel with greeting + voice CTA, agenda, 4 stats, follow-ups, recent visits). The app's Home nav item, and brand links point here.
  - `/visit` ([src/app/visit/page.tsx](src/app/visit/page.tsx)): 3-step flow — Step 1 Live Register (`HighlightedTranscript` + `LiveRecord` + loop-closing checklist), Step 2 Follow-up Chat (`ChatThread`), Step 3 Review & Confirm (`ConfirmScreen` + `"Band karein?"`).
  - `/households` & `/households/view?id=`: Household list and profile (`Overview`, `Visit History`, `Follow-ups` tabs).
  - `/followups`: Pending/All/Completed management (`md+` table, `< md` stacked cards).
  - `/registers` & `/registers/view?id=`: Search/filter register (`md+` table, `< md` cards) and dual-view printable/editable record detail (`RegisterView`, `DigitalRecordView`, `VisitComparisonCard`).
  - `/due`: Smart due list (tabs today/week/all, village groups, read-aloud via `speak()`, print-only monthly table).
  - `/sos`: call 112, location SMS (`emergency.ts`; she presses send), own contacts (on this phone only, erased by delete-all), glossary by voice (`glossary.ts`, meanings only). Copy in `sosCopy.ts`. No invented hospitals: `NearbyCare` only opens a map search, with no position or record in the link; GPS is read only on her tap.
  - `/citizen`: family health guide, no account, never touches household data (tested). Shares `HealthGuide` with `/sos`: words and schemes from `glossary.ts`, danger signs only from `referralRules.ts`. No medicine guidance, no scheme amounts. Opened from `/login`.
  - `/login` is the only place to sign in (create account, sign in, forgot password, confirm email, new password). Words and error mapping in `authCopy.ts`; calls in `sync/manager.ts`. `signUp()` may answer `"confirm_email"`: that is not signed in. Try it with `scripts/fake-supabase.ts`.
  - `sessionLock.ts`: logging out, or 7 days without opening the app, locks it: `AppShell` sends every work page to `/login`, and "Start without an account" is hidden. Records stay on the phone. Idle logout waits for internet, because offline she could not sign in again.
  - Role choice is `/welcome` (after `/language`): ASHA → `/login`, family → `/citizen`; `asha.role` sends a returning family straight to `/citizen`.
  - First login: `GuidedTour` (targets are `data-tour="…"`), then the Voice Guide. `askForGreeting()` is set by the login tap, read once by the dashboard.
  - **Optional online AI** (`src/lib/ai/`, `POST /api/ai/chat`, server-only `GEMINI_API_KEY`): only for questions the guide and glossary cannot answer, only after a yes. Only the question is sent: no records, names removed. `checkAnswer()` drops doses and diagnoses. It never fills or changes a visit.
  - Glossary `kit` entries say what a thing is, never who takes it or how much.
  - **ID cards** (`ai/idCard.ts`, `idScans.ts`, `IdScan`, `MemberForm`, `/verify-queue`, `POST /api/ai/id-ocr`): the worker covers the number; the covered part is cut away on the phone before anything is sent or kept. `cleanIdResult()` lets only name, birth date/year and gender through. Needs `GEMINI_ID_SCAN=on` as well as the key (free Google plan: made-up cards only). Photos wait in the `idScans` table (schema v3): never in a backup or sync, erased after the check or 7 days. Members added offline get `check_status`.
  - Daily briefing: `briefing.ts`, opened with `openGuide(BRIEFING)`. Its buttons are commands and must parse (tested).
  - Hands-free (`voice/bargeIn.ts`, off by default): while Saathi speaks only loudness is measured; the recogniser still never runs during speech. `voice/tones.ts` makes the two small sounds.
  - Kit stock (`kitStock.ts`, `/worklog?tab=kit`): the worker's own count, on this phone only.
  - Voice icons: a mic only where a tap starts listening, and one voice button per screen (`HAS_OWN_MIC` in `AppShell.tsx`). Links such as "Start visit" carry no mic.
  - Kept simple on purpose (13 Dec 2026): menus show only home, tasks, families, referrals, records, emergency and backup. `/programmes`, `/community`, `/worklog`, `/followups`, `/record`, `/stress-test` still work by voice or address but have no menu entry. Do not add them back without asking. Feature list for judges: `docs/FEATURES.md`.
  - `/stress-test`: the likely tricky phrases through the real engine, expected vs actual (synthetic, labelled; open it by address).
  - `/data`: `BackupPanel` (download / Web Share file, validated restore) + privacy & delete-all.
  - Household profile overview includes `DeliveryCard` (HBNC scheduling).

---

## Non-Negotiable Product & Engineering Guardrails

1. **Honesty & Data Integrity**:
   - Never present `simulated`, replayed, or `typed` input as live microphone input.
   - Never invent missing health values (`missing` / `not_recorded` stay explicit).
   - Never generate clinical diagnoses, medical advice, or good/bad health judgements. The one exception is a **referral flag** from `clinical/referralRules.ts`: a limit printed in an official ASHA book, with book and page, always saying the ANM or doctor decides. No limit without a cited page, no medicine or dose, and values still `needs_check` never raise one.
   - Make no government integration claims (all register layouts are illustrative).
2. **UI & CSS Rules**:
   - Keep custom component classes (`.card`, `.btn-*`, `.input-field`, `.badge`, `.nav-item`, etc.) inside `@layer components` in `src/app/globals.css` so Tailwind utilities always take precedence cleanly.
   - Maintain 3-language support (`hi`, `en`, `mr`) for all visible UI copy via `src/lib/i18n.ts` (finale features live under `t.ops.*`).
   - Maintain zero horizontal overflow down to `320px` mobile width (`min-w-0` on grid/flex children).
   - **Never use `overflow-x: hidden` on `html`, `body`, `.app-layout` or `.main-with-sidebar`** – it turns them into scroll containers and silently breaks every `position: sticky` (top bar, mobile voice dock). Use `overflow-x: clip`.
   - Tailwind scans `src/lib/**` too, because some component classes (e.g. `BUCKET_ACCENT` in `src/lib/dueLabels.ts`) are referenced from lib code; classes only named there would otherwise be purged.
   - Design language (v5, "Lumen night"): dark by default with a light theme (`[data-theme="light"]`, `src/lib/theme.ts`), so always use the CSS variables / semantic classes, never hex. Dark canvas `#0A0A0B` / black, graphite cards `#131315` (1px `#242428` border, 18px radius), white type, secondary `#A1A1AA`. One orange accent `--accent` `#FF6A2B` (dark text `#140700` on it for contrast) for the main action and voice: `.btn-accent`, mic FAB, idle `Orb`, active-nav bar/icon, links (`#FF9A6B`). `.btn-primary` is a white pill with black text; `.btn-secondary` is an outlined pill. Display type is bundled Inter Tight (`--font-display`, `font-display` utility) in tight uppercase: `.page-title`, `.display`, `.section-title`, `.text-h1`, stat numbers; `<em>` inside titles = muted grey, not italic. Body stays Plus Jakarta Sans. Small uppercase slash labels via `.label-caps` + `<span className="sep">/</span>`. The legacy `teal-*` scale / `--teal-*` vars now run dark→bright (`teal-800` ≈ white), so anything filled with `bg-primary` / `teal-800` needs dark text. The iridescent `Ribbon` (inline SVG, `src/components/Ribbon.tsx`) appears only on the landing hero/final CTA and the dashboard `.hero`; its drift stops under reduced motion. Print restores light colours via `@media print` variable overrides.
   - Avoid: gradients outside the Ribbon and its legibility scrims, glows, glassmorphism/backdrop blur, pulsing decorative rings, `font-extrabold`, external images or CDN fonts (everything must work offline), green as a brand colour, light-theme hex colours (`#FFFFFF` cards, `#17191F` text) in new code.
   - Bundle fonts locally (`@fontsource-variable/plus-jakarta-sans`, `@fontsource-variable/inter-tight`, `@fontsource/noto-sans-devanagari`) — never fetch fonts from CDNs at runtime or build time.
3. **Testing**:
   - `vitest.config.mjs` + `tsconfig.vitest.json` handle TSX RTL tests (`@vitest-environment jsdom`). Keep all existing tests passing and add regression tests for any engine or workflow fix.

---

## Known Unverified Areas (Check Next)
- **Docker container runtime**: `docker compose up --build` could not be executed earlier because Docker Desktop daemon was not running on this machine. Verify clean container startup and HTTP 200 on all routes once Docker Desktop is running.
- **Offline on a real phone**: Service-worker offline navigation was verified in desktop Chromium with the server stopped; installing to an Android home screen and testing in airplane mode has not been done yet. Bump `CACHE_VERSION` in `public/sw.js` when changing caching behaviour.
- **Live browser / real phone check**: End-to-end live Chrome `SpeechRecognition` and physical phone viewport inspection (`320px`, `360px`, `390px`, `768px`, `1440px`) have not been run in a real mobile browser yet.
