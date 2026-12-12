# ASHA Saathi: audit and offline-first architecture

## 1. Audit of the app before this change (12 Dec 2026)

| # | Question | Answer | Evidence |
|---|---|---|---|
| 1 | Household data | `localStorage["asha.households.v1"]`, one JSON array | `src/lib/households.ts` `readHouseholdsRaw` / `writeHouseholdsRaw` |
| 2 | Visits | `localStorage["asha.records.v1"]` | `src/lib/storage.ts` `readRawList` / `writeRawList` |
| 3 | Follow-ups | `localStorage["asha.followups.v1"]` | `src/lib/followups.ts` |
| 4 | Remote database | None | No `fetch` or client in `src/`; `.env.example` said "No backend" |
| 5 | Supabase installed or configured | No | Not in `package.json`; no match in the repo |
| 6 | Synchronisation | None | Only a manual JSON backup (`src/lib/backup.ts`) |
| 7 | Internet drops mid-visit | Recognised text and answers stay (`sessionStorage["asha.draft"]`); recognition stops after 3 retries; typing and saving still work | `src/lib/visitSession.ts`, `MAX_NETWORK_RETRIES` in `src/lib/speech.ts` |
| 8 | Reopen offline | Yes, after one online load of a production build | `PRECACHE_PAGES` in `public/sw.js` |
| 9 | Create a household offline | Yes, locally | `findOrCreateHousehold` |
| 10 | Create and save a visit offline | Yes, locally, by typing | `saveRecord` |
| 11 | Offline speech recognition | No | `createVoiceSession` never set `processLocally` |
| 12 | Browser speech API used | `SpeechRecognition` / `webkitSpeechRecognition`, `hi-IN`, `en-IN`, `mr-IN` | `getSpeechConstructor`, `SPEECH_LANG_MAP` |
| 13 | Server-side ASR of ours | No. Chrome sends audio to its own vendor service | `src/lib/speech.ts` header |
| 14 | Service worker cache | Page HTML, `/_next/static`, fonts, icons, manifest. No visit data | `public/sw.js` |
| 15 | Lost if browser storage is cleared | Everything since the last backup file | Single copy in `localStorage` |
| 16 | At risk in a migration | All 40-odd synchronous callers, the read-repair inside `listHouseholds`, demo seeding, backup/restore rollback, `storage` event listeners, delete-all | `grep` of callers |

Faults the audit found, fixed by this work:

- `updateRecord`, `createFollowUp`, `updateFollowUpStatus` and `findOrCreateHousehold` ignored failed writes and reported success.
- Saving a visit was four separate writes, so a crash in between could save a visit without its follow-up.
- Two open tabs could overwrite each other, because every write replaced a whole list.
- `createRecordId()` produced non-UUID ids on plain `http://` (no `crypto.randomUUID`).

## 2. Target

```
 ASHA worker
     |
 Voice guide (all screens)  +  touch / typing (always available)
     |
 Speech provider:  local model | browser on-device | browser online | manual
     |                     same AsrEvent stream
 Deterministic engine (extract, reconcile, dialogue)  -- unchanged
     |
 Domain modules (storage, households, followups)
     |
 Local store: in-memory mirror  <-- hydrated from -->  IndexedDB
     |                 one transaction: entity rows + outbox entries
 Sync outbox
     |   push (idempotent, versioned), then pull (cursor)
 Supabase: PostgreSQL + Auth + Row Level Security
     |
 Integration adapter (none configured; no government connection exists)
```

### Local store
IndexedDB (Dexie) is the primary store. The app reads through an in-memory mirror, so the existing
synchronous screens and pure modules keep working. Writes are staged on the mirror and committed in
**one IndexedDB transaction** together with their outbox entries. `transact()` resolves only after
that commit; if it fails the mirror is rolled back and `StorageWriteError` is thrown.
If the browser has no IndexedDB at all, the previous `localStorage` path is used and cloud sync is off.

### Migration from localStorage
Runs once, in one transaction, guarded by a marker. Unreadable items go to `quarantine`, never to
the bin. Non-UUID ids are mapped to a UUID derived from the old id, so running it twice gives the
same rows. The old keys are removed only on a later start, after every migrated id is found again.

### Sync protocol
- Each change is an outbox entry with an idempotency key. An entry that was never sent absorbs later
  edits to the same record; once sent it is frozen, because the server may already have applied it.
- The server compares `base_version` with the stored version. Equal: apply and increase. Different:
  return `conflict` with the server's copy and change nothing.
- Replayed idempotency keys return the first result. Record ids are primary keys. Either one alone
  prevents duplicates.
- Pull reads changes after a cursor. A pulled change never replaces a record with unsent local edits;
  that becomes a conflict.
- Conflicts keep both copies until a person chooses. Deletes are tombstones under the same rules.

### Record states
`saved_locally -> pending_cloud_sync -> synced_to_asha_saathi` (plus failed and conflict).
`pending_external_submission`, `externally_submitted`, `external_submission_failed` exist as types for
a future authorised adapter. No adapter is configured, so no screen shows them.

### Decisions
| Choice | Why |
|---|---|
| Dexie | Mature, typed, versioned migrations, Apache-2.0 |
| Mirror instead of making every call async | Keeps 40 callers and the engine intact; durability is still awaited where it matters |
| One Postgres function for push | Version check, write and idempotency record must be atomic |
| `SECURITY INVOKER` for push and pull | Row Level Security stays the only authority on access |
| Demo households never sync | Synthetic data must not mix with a worker's records |
| One worker per device at a time | Prevents one worker's unsent visits being uploaded as another's |

### IndexedDB schema (`asha-saathi`, version 1, `src/lib/db/schema.ts`)
| Store | Holds |
|---|---|
| `households`, `visits`, `followups` | `id, household_id, worker_id, data, rev, version, sync_status, updated_at, deleted_at` |
| `outbox` | One entry per unsent change: idempotency key, base version, attempts, next try, last error |
| `conflicts` | Both versions, until a person chooses |
| `meta` | Migration mark, sync cursor, owner of this device |
| `quarantine` | Items that could not be read, with the reason |

A new version means a new `this.version(n).stores(...).upgrade(...)`; Dexie runs the steps in order.

### Old and new storage
| | Before | Now |
|---|---|---|
| Records | Three JSON strings in `localStorage` (about 5 MB, rewritten whole) | IndexedDB rows, atomic transactions |
| Failed write | Error for visits only | Rollback and a visible message for all |
| Other devices | Backup file by hand | Optional cloud sync with conflict check |
| Settings (language, theme) | `localStorage` | Unchanged |
| Unfinished visit | `sessionStorage` | Unchanged: a draft, not a record |

## 3. Government systems
There is no connection to the RCH Portal, the National NCD Portal, ABDM or any state system, and no
screen says so. `src/lib/sync/integrations.ts` defines an adapter interface with an empty list.
No official ABDM page could be retrieved in this review. Secondary sources describe milestones M1
(ABHA), M2 (sharing records) and M3 (requesting records with consent), FHIR R4 data, a sandbox and a
security audit by a CERT-In empanelled agency. Confirm all of it with the National Health Authority
before planning anything.

## 4. Security and privacy limits
- Data on the phone is **not encrypted** by the app. Anyone who can unlock the phone can read it.
  Encryption without a passcode would keep the key beside the data; a passcode needs a recovery plan.
- The cloud login is kept in the browser's `localStorage`, as Supabase does by default.
- Not end-to-end encrypted: administrators of the Supabase project can read records.
- A household taken away from a worker stays on that worker's phone until the device data is removed.
- One worker per device. A second account is refused until the first one's data is removed.
- Pushes take one global database lock: simple and correct, but not meant for thousands of workers.
- The browser can still delete site data (storage pressure, clearing the browser). Sync or a backup
  file is the protection; no app can promise zero loss of unsynced data on one phone.
- No analytics, no health data in console logs, and no audio is stored.
- Only for synthetic or test data until the review listed in `CLOUD-SETUP.md` is done.

## 5. Not supported
Offline Marathi voice; deleting, restoring or bulk closing by voice; background upload while the app
is closed; self sign-up and password reset; editing one record together at the same time; any
government submission.
