-- ASHA Saathi cloud copy. The phone stays the primary store; this is an optional, per-worker copy.
-- Access rule everywhere: a worker sees only households assigned to them. `anon` gets nothing.

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- ── Tables ──────────────────────────────────────────────────────────────────

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 120),
  created_at timestamptz not null default now()
);

-- One global order of changes, so a phone can ask "what changed after N?".
create sequence private.change_seq;

create table public.households (
  id uuid primary key,
  created_by uuid not null default auth.uid() references auth.users (id),
  updated_by uuid not null default auth.uid() references auth.users (id),
  data jsonb not null,
  name text generated always as (data ->> 'name') stored,
  version integer not null default 1,
  change_seq bigint not null,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint household_data_valid check (
    jsonb_typeof(data) = 'object'
    and pg_column_size(data) < 20000
    and data ->> 'id' = id::text
    and char_length(btrim(coalesce(data ->> 'name', ''))) between 1 and 200
    and coalesce(data ->> 'is_demo', 'false') <> 'true'
  )
);

create table public.visits (
  id uuid primary key,
  household_id uuid not null references public.households (id),
  created_by uuid not null default auth.uid() references auth.users (id),
  updated_by uuid not null default auth.uid() references auth.users (id),
  data jsonb not null,
  visit_date text generated always as (data ->> 'visit_date') stored,
  version integer not null default 1,
  change_seq bigint not null,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Only visits the worker confirmed, and never replayed demo narration.
  constraint visit_data_valid check (
    jsonb_typeof(data) = 'object'
    and pg_column_size(data) < 500000
    and data ->> 'id' = id::text
    and data ->> 'household_id' = household_id::text
    and coalesce(data ->> 'confirmed', '') = 'true'
    and coalesce(data ->> 'input_mode', '') in ('microphone', 'microphone_edited', 'typed')
  )
);

create table public.followups (
  id uuid primary key,
  household_id uuid not null references public.households (id),
  created_by uuid not null default auth.uid() references auth.users (id),
  updated_by uuid not null default auth.uid() references auth.users (id),
  data jsonb not null,
  status text generated always as (data ->> 'status') stored,
  due_date text generated always as (data ->> 'due_date') stored,
  version integer not null default 1,
  change_seq bigint not null,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint followup_data_valid check (
    jsonb_typeof(data) = 'object'
    and pg_column_size(data) < 20000
    and data ->> 'id' = id::text
    and data ->> 'household_id' = household_id::text
    and char_length(btrim(coalesce(data ->> 'title', ''))) between 1 and 500
    and coalesce(data ->> 'status', '') in ('pending', 'completed', 'not_completed')
  )
);

create table public.worker_assignments (
  worker_id uuid not null references auth.users (id) on delete cascade,
  household_id uuid not null references public.households (id) on delete cascade,
  assigned_at timestamptz not null default now(),
  primary key (worker_id, household_id)
);

-- The result of every applied change, so a repeated request returns it instead of applying twice.
create table public.sync_events (
  worker_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  idempotency_key uuid not null,
  entity_type text not null check (entity_type in ('household', 'visit', 'followup')),
  entity_id uuid not null,
  operation text not null check (operation in ('upsert', 'delete')),
  result jsonb not null,
  created_at timestamptz not null default now(),
  primary key (worker_id, idempotency_key)
);

create table public.audit_logs (
  id bigint generated always as identity primary key,
  entity_type text not null,
  entity_id uuid not null,
  household_id uuid not null,
  actor uuid,
  action text not null,
  version integer not null,
  before jsonb,
  after jsonb,
  created_at timestamptz not null default now()
);

create index households_change on public.households (change_seq);
create index visits_change on public.visits (change_seq);
create index visits_household on public.visits (household_id);
create index followups_change on public.followups (change_seq);
create index followups_household on public.followups (household_id);
create index assignments_household on public.worker_assignments (household_id);
create index audit_entity on public.audit_logs (entity_type, entity_id, version);
create index audit_household on public.audit_logs (household_id);

-- ── Triggers ────────────────────────────────────────────────────────────────

create function private.on_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  return new;
end $$;
create trigger on_new_user after insert on auth.users
  for each row execute function private.on_new_user();

-- Version, author and timestamps are set here, whatever a client sends.
create function private.stamp() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.change_seq := nextval('private.change_seq');
  if tg_op = 'INSERT' then
    new.version := 1;
    new.created_at := now();
    new.updated_at := now();
    return new;
  end if;
  new.id := old.id;
  new.created_by := old.created_by;
  new.created_at := old.created_at;
  if new.data is not distinct from old.data and new.deleted_at is not distinct from old.deleted_at then
    new.version := old.version;
    new.updated_at := old.updated_at;
    new.updated_by := old.updated_by;
    return new;
  end if;
  new.version := old.version + 1;
  new.updated_at := now();
  new.updated_by := coalesce(auth.uid(), old.updated_by);
  return new;
end $$;

create function private.audit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  kind text := tg_argv[0];
  home uuid;
begin
  if tg_op = 'UPDATE' and new.version = old.version then return null; end if;
  if kind = 'household' then home := new.id; else home := new.household_id; end if;
  insert into public.audit_logs (entity_type, entity_id, household_id, actor, action, version, before, after)
  values (
    kind, new.id, home, auth.uid(),
    case when tg_op = 'INSERT' then 'create' when new.deleted_at is not null then 'delete' else 'update' end,
    new.version,
    case when tg_op = 'UPDATE' then old.data end,
    case when new.deleted_at is null then new.data end
  );
  return null;
end $$;

create trigger stamp before insert or update on public.households for each row execute function private.stamp();
create trigger stamp before insert or update on public.visits for each row execute function private.stamp();
create trigger stamp before insert or update on public.followups for each row execute function private.stamp();
create trigger audit after insert or update on public.households for each row execute function private.audit('household');
create trigger audit after insert or update on public.visits for each row execute function private.audit('visit');
create trigger audit after insert or update on public.followups for each row execute function private.audit('followup');

create function private.assign_creator() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.worker_assignments (worker_id, household_id) values (new.created_by, new.id)
  on conflict do nothing;
  return null;
end $$;
create trigger assign_creator after insert on public.households
  for each row execute function private.assign_creator();

-- A newly assigned worker must receive the whole household, also rows older than their cursor.
create function private.resend_household() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(727401);
  update public.households set change_seq = 0 where id = new.household_id;
  update public.visits set change_seq = 0 where household_id = new.household_id;
  update public.followups set change_seq = 0 where household_id = new.household_id;
  return null;
end $$;
create trigger resend_household after insert on public.worker_assignments
  for each row execute function private.resend_household();

-- ── Row Level Security ──────────────────────────────────────────────────────

create function private.can_access(home uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.worker_assignments a
    where a.household_id = home and a.worker_id = (select auth.uid())
  );
$$;

alter table public.profiles enable row level security;
alter table public.households enable row level security;
alter table public.visits enable row level security;
alter table public.followups enable row level security;
alter table public.worker_assignments enable row level security;
alter table public.sync_events enable row level security;
alter table public.audit_logs enable row level security;

-- Supabase grants new tables to anon and authenticated by default; start from nothing.
revoke all on public.profiles, public.households, public.visits, public.followups,
  public.worker_assignments, public.sync_events, public.audit_logs from public, anon, authenticated;

grant select, update (display_name) on public.profiles to authenticated;
grant select, insert, update on public.households, public.visits, public.followups to authenticated;
grant select, insert on public.sync_events to authenticated;
grant select on public.worker_assignments, public.audit_logs to authenticated;
-- No delete anywhere: deleting is a tombstone. Assignments are made by an administrator.

create policy own_profile_read on public.profiles for select to authenticated
  using (id = (select auth.uid()));
create policy own_profile_update on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy household_read on public.households for select to authenticated
  using (private.can_access(id));
create policy household_create on public.households for insert to authenticated
  with check (created_by = (select auth.uid()) and updated_by = (select auth.uid()));
create policy household_change on public.households for update to authenticated
  using (private.can_access(id)) with check (private.can_access(id));

create policy visit_read on public.visits for select to authenticated
  using (private.can_access(household_id));
create policy visit_create on public.visits for insert to authenticated
  with check (created_by = (select auth.uid()) and updated_by = (select auth.uid()) and private.can_access(household_id));
create policy visit_change on public.visits for update to authenticated
  using (private.can_access(household_id)) with check (private.can_access(household_id));

create policy followup_read on public.followups for select to authenticated
  using (private.can_access(household_id));
create policy followup_create on public.followups for insert to authenticated
  with check (created_by = (select auth.uid()) and updated_by = (select auth.uid()) and private.can_access(household_id));
create policy followup_change on public.followups for update to authenticated
  using (private.can_access(household_id)) with check (private.can_access(household_id));

create policy own_assignments on public.worker_assignments for select to authenticated
  using (worker_id = (select auth.uid()));
create policy own_events_read on public.sync_events for select to authenticated
  using (worker_id = (select auth.uid()));
create policy own_events_create on public.sync_events for insert to authenticated
  with check (worker_id = (select auth.uid()));
create policy audit_read on public.audit_logs for select to authenticated
  using (private.can_access(household_id));

-- ── Sync functions (SECURITY INVOKER: the policies above decide everything) ──

create function private.apply_change(change jsonb) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare
  kind text := change ->> 'entity_type';
  op text := change ->> 'operation';
  eid uuid := (change ->> 'entity_id')::uuid;
  key uuid := (change ->> 'idempotency_key')::uuid;
  base integer := coalesce((change ->> 'base_version')::integer, 0);
  payload jsonb := change -> 'data';
  tbl text;
  home uuid;
  cur record;
  found_row boolean;
  ver integer;
  res jsonb;
begin
  select e.result into res from public.sync_events e
    where e.worker_id = auth.uid() and e.idempotency_key = key;
  if found then return res || '{"duplicate": true}'; end if;

  tbl := case kind when 'household' then 'households' when 'visit' then 'visits' when 'followup' then 'followups' end;
  if tbl is null or op is null or op not in ('upsert', 'delete') then
    return jsonb_build_object('status', 'rejected', 'error', 'invalid_change');
  end if;

  execute format('select version, data, deleted_at from public.%I where id = $1 for update', tbl) into cur using eid;
  get diagnostics ver = row_count;
  found_row := ver > 0;

  if not found_row then
    if op = 'delete' then
      ver := 0;
    elsif kind = 'household' then
      insert into public.households (id, data, change_seq) values (eid, payload, 0);
      ver := 1;
    else
      home := (payload ->> 'household_id')::uuid;
      if not private.can_access(home) then
        return jsonb_build_object('status', 'rejected', 'error', 'household_unavailable');
      end if;
      execute format('insert into public.%I (id, household_id, data, change_seq) values ($1, $2, $3, 0)', tbl)
        using eid, home, payload;
      ver := 1;
    end if;
  elsif op = 'delete' and cur.deleted_at is not null then
    ver := cur.version;
  elsif op = 'upsert' and cur.deleted_at is null and cur.data = payload then
    ver := cur.version;
  elsif base <> cur.version then
    return jsonb_build_object(
      'status', 'conflict', 'version', cur.version,
      'server_data', case when cur.deleted_at is null then cur.data end
    );
  elsif op = 'delete' then
    execute format('update public.%I set deleted_at = now() where id = $1 returning version', tbl) into ver using eid;
  elsif kind = 'household' then
    update public.households set data = payload, deleted_at = null where id = eid returning version into ver;
  else
    home := (payload ->> 'household_id')::uuid;
    execute format('update public.%I set data = $2, household_id = $3, deleted_at = null where id = $1 returning version', tbl)
      into ver using eid, payload, home;
  end if;

  res := jsonb_build_object('status', 'applied', 'version', ver);
  insert into public.sync_events (idempotency_key, entity_type, entity_id, operation, result)
    values (key, kind, eid, op, res);
  return res;
end $$;

-- Apply a batch. Each change succeeds or fails alone; the reply lists one result per change.
create function public.sync_push(changes jsonb) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare
  change jsonb;
  res jsonb;
  out jsonb := '[]';
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = '28000'; end if;
  if jsonb_typeof(changes) <> 'array' or jsonb_array_length(changes) > 100 then
    raise exception 'changes must be an array of at most 100' using errcode = '22023';
  end if;
  -- One push at a time, so change_seq values become visible in order and no pull skips one.
  perform pg_advisory_xact_lock(727401);
  for change in select value from jsonb_array_elements(changes) loop
    begin
      res := private.apply_change(change);
    exception
      when check_violation or not_null_violation or invalid_text_representation then
        res := jsonb_build_object('status', 'rejected', 'error', 'invalid_data');
      when unique_violation or insufficient_privilege or foreign_key_violation then
        res := jsonb_build_object('status', 'rejected', 'error', 'not_allowed');
    end;
    out := out || jsonb_build_array(
      res || jsonb_build_object('idempotency_key', change ->> 'idempotency_key', 'entity_id', change ->> 'entity_id')
    );
  end loop;
  return out;
end $$;

create function public.sync_pull(after_seq bigint default 0, max_rows integer default 200) returns jsonb
language sql stable security invoker set search_path = '' as $$
  with page as (
    select * from (
      select 'household' as entity_type, id, change_seq, version, data, deleted_at from public.households where change_seq > after_seq
      union all
      select 'visit', id, change_seq, version, data, deleted_at from public.visits where change_seq > after_seq
      union all
      select 'followup', id, change_seq, version, data, deleted_at from public.followups where change_seq > after_seq
    ) all_changes
    order by change_seq
    limit least(greatest(max_rows, 1), 500)
  )
  select jsonb_build_object(
    'changes', coalesce(jsonb_agg(jsonb_build_object(
      'entity_type', entity_type, 'entity_id', id, 'version', version,
      'data', case when deleted_at is null then data end
    ) order by change_seq), '[]'),
    'cursor', coalesce(max(change_seq), after_seq),
    'more', count(*) >= least(greatest(max_rows, 1), 500)
  ) from page;
$$;

-- Functions are executable by everyone unless revoked.
revoke execute on all functions in schema private from public;
revoke execute on function public.sync_push(jsonb), public.sync_pull(bigint, integer) from public, anon;
grant execute on function private.can_access(uuid), private.apply_change(jsonb) to authenticated;
grant execute on function public.sync_push(jsonb), public.sync_pull(bigint, integer) to authenticated;
