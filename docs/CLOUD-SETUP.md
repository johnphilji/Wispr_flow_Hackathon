# Cloud sync with Supabase (optional)

Without these steps the app works fully on the device and says "Cloud sync set nahi hai".

**Status:** the SQL, the access rules and the sync engine are tested against a real PostgreSQL
(PGlite) with a stand-in for Supabase's `auth` schema. They have **not** been run on a real Supabase
project yet. Do the check at the end before relying on it.

## Set up a project
1. Create a project at supabase.com (or run `npx supabase start` locally; needs Docker).
2. Apply `supabase/migrations/20261212000100_init.sql`: `npx supabase link`, then `npx supabase db push`;
   or paste it into the SQL editor.
3. Authentication > Providers > Email: turn **off** "Allow new users to sign up". (`supabase/config.toml`
   does this for local development only.)
4. Authentication > Users > Add user: one account per ASHA worker. Give out passwords privately.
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
| `worker_assignments` | Who may see which household; the creator is assigned automatically |
| `sync_events` | Idempotency keys with their first result |
| `audit_logs` | Every insert and update, written by a trigger; workers cannot change it |

Row Level Security is on for every table. `anon` has no access. A signed-in worker reads and changes
only assigned households. Nobody can hard delete through the API. `sync_push` and `sync_pull` run with
the caller's rights, so they cannot bypass these rules.

## Check after setup
1. On `/data`, sign in, add a household, save a visit. The badge ends on "ASHA Saathi cloud mein sync ho gaya".
2. In the Supabase table editor, `visits` has exactly one row for it.
3. Airplane mode, save another visit, reload: it is there and waiting. Internet on: it syncs, one row.
4. Sign in as a second worker in another browser: the first worker's households are not visible.

## Before real patient data
Not ready. Still needed: legal and consent review, hosting region, retention period, backup and
restore policy for the database, account recovery, an access review, and a security assessment.
Using Supabase does not by itself make the app compliant with anything.
