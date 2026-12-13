# Cloud sync with Supabase (optional)

Without these steps the app works fully on the device and says "Cloud sync set nahi hai".

**Status:** the SQL, the access rules and the sync engine are tested against a real PostgreSQL
(PGlite) with a stand-in for Supabase's `auth` schema. They have **not** been run on a real Supabase
project yet. Do the check at the end before relying on it.

## Set up a project
1. Create a project at supabase.com (or run `npx supabase start` locally; needs Docker).
2. Apply every file in `supabase/migrations`, in order: `npx supabase link`, then `npx supabase db push`;
   or paste each one into the SQL editor and run it once. A project that already has the two `20261212…`
   files needs only `20261213000100_sync_everything.sql`. Until then households and visits sync, and the
   rest waits on the phone (`/data` says so).
3. Choose how accounts are made:
   - **Workers make their own** (`/login`): leave "Allow new users to sign up" on. For a demo, turn
     "Confirm email" **off** (Authentication > Sign In / Providers > Email), so an account works at once.
     With it on, set up your own SMTP server first: Supabase's built-in email is for testing, sends very
     few messages and only to members of your Supabase team. "Forgot password?" needs email either way.
   - **You make them**: turn sign-ups off and use Authentication > Users > Add user.
4. Authentication > URL Configuration: set Site URL to the app's address and add `<address>/login` to
   Redirect URLs (also `http://localhost:3000/login` for local work). Links in emails open there.
5. Copy `.env.example` to `.env.local` and fill in the project URL and the **publishable** key
   (`sb_publishable_…`, or the older `anon` key). Never use a secret or `service_role` key; the app
   refuses keys it recognises as secret.
6. Build again: the values are fixed at build time. For Docker, put them in `.env` next to
   `docker-compose.yml` and run `docker compose up --build`.
7. Optional synthetic sample: run `supabase/seed.sql` after adding a user. Local development only.

Give a second worker access to a household (SQL editor, as administrator):
`insert into public.worker_assignments (worker_id, household_id) values ('<user id>', '<household id>');`

## Tables
| Table | Holds |
|---|---|
| `profiles` | One row per account |
| `households`, `visits`, `followups` | Record as `data jsonb`, plus owner, `version`, `change_seq`, `deleted_at` |
| `household_members`, `companion_activities`, `referrals` | Same shape; follow the household. Activities and referrals marked private are visible only to the worker who wrote them, also in the history |
| `community_events`, `worklog_entries` | Same shape; visible only to the worker who wrote them |
| `worker_assignments` | Who may see which household; the creator is assigned automatically |
| `sync_events` | Idempotency keys with their first result |
| `audit_logs` | Every insert and update, written by a trigger; workers cannot change it |

Row Level Security is on for every table. `anon` has no access. A signed-in worker reads and changes
only assigned households. Nobody can hard delete through the API. `sync_push` and `sync_pull` run with
the caller's rights, so they cannot bypass these rules.

## What stays on the phone
Sample households and replayed visits, unfinished visits, ID card photos (no card number is kept
anywhere), emergency contacts, the kit count, sound, offline voice files and settings.

## Try it without a project
`npx tsx scripts/fake-supabase.ts` runs a stand-in on this computer with the same SQL files. Start the
app with `NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54399` and any `sb_publishable_…` value; the
"emails" are at http://127.0.0.1:54399/_mail. Local use only.

## Check after setup
1. On `/data`, sign in, add a household, save a visit. The badge ends on "ASHA Saathi cloud mein sync ho gaya".
2. In the Supabase table editor, `visits` has exactly one row for it.
3. Airplane mode, save another visit, reload: it is there and waiting. Internet on: it syncs, one row.
4. Sign in as a second worker in another browser: the first worker's households are not visible.

## Before real patient data
Not ready. Still needed: legal and consent review, hosting region, retention period, backup and
restore policy for the database, account recovery, an access review, and a security assessment.
Using Supabase does not by itself make the app compliant with anything.
