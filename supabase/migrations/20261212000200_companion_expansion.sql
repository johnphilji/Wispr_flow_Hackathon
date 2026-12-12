-- Optional additive schema for ASHA Saathi Work Companion modules (Phase 7/8).
-- Existing v1 sync_push / sync_pull RPCs stay unchanged; these tables support optional per-worker backup sync.

create table if not exists public.household_members (
  id uuid primary key,
  household_id uuid not null references public.households (id) on delete cascade,
  created_by uuid not null default auth.uid() references auth.users (id),
  data jsonb not null,
  updated_at timestamptz not null default now(),
  constraint member_data_valid check (
    jsonb_typeof(data) = 'object'
    and pg_column_size(data) < 20000
    and coalesce(data ->> 'is_demo', 'false') <> 'true'
  )
);

create table if not exists public.companion_activities (
  id uuid primary key,
  household_id uuid not null references public.households (id) on delete cascade,
  created_by uuid not null default auth.uid() references auth.users (id),
  module text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  constraint activity_data_valid check (
    jsonb_typeof(data) = 'object'
    and pg_column_size(data) < 40000
    and coalesce(data ->> 'confirmed', '') = 'true'
    and coalesce(data ->> 'input_mode', '') in ('microphone', 'microphone_edited', 'typed')
  )
);

create table if not exists public.referrals (
  id uuid primary key,
  household_id uuid not null references public.households (id) on delete cascade,
  created_by uuid not null default auth.uid() references auth.users (id),
  status text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  constraint referral_data_valid check (
    jsonb_typeof(data) = 'object'
    and pg_column_size(data) < 20000
    and coalesce(data ->> 'is_demo', 'false') <> 'true'
  )
);

create table if not exists public.community_events (
  id uuid primary key,
  created_by uuid not null default auth.uid() references auth.users (id),
  kind text not null,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.worklog_entries (
  id uuid primary key,
  created_by uuid not null default auth.uid() references auth.users (id),
  kind text not null,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.household_members enable row level security;
alter table public.companion_activities enable row level security;
alter table public.referrals enable row level security;
alter table public.community_events enable row level security;
alter table public.worklog_entries enable row level security;

create policy "workers own their members" on public.household_members
  for all to authenticated using (created_by = auth.uid()) with check (created_by = auth.uid());

create policy "workers own their activities" on public.companion_activities
  for all to authenticated using (created_by = auth.uid()) with check (created_by = auth.uid());

create policy "workers own their referrals" on public.referrals
  for all to authenticated using (created_by = auth.uid()) with check (created_by = auth.uid());

create policy "workers own their community events" on public.community_events
  for all to authenticated using (created_by = auth.uid()) with check (created_by = auth.uid());

create policy "workers own their worklog entries" on public.worklog_entries
  for all to authenticated using (created_by = auth.uid()) with check (created_by = auth.uid());
