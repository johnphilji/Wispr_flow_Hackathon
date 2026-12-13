-- The rest of the worker's register joins the sync: family members, programme records, referrals,
-- community meetings and the work diary. Same rules as households and visits: versioned, audited,
-- deleted only as a tombstone, applied once. Run after the two earlier files. Keeps existing rows.
--
-- Who sees what: members, records and referrals follow the household. Anything marked private
-- (violence, mental health, family planning ...) is visible only to the worker who wrote it.
-- Community meetings and the diary belong to one worker.

-- household_members
alter table public.household_members
  add column version integer not null default 1,
  add column change_seq bigint not null default nextval('private.change_seq'),
  add column updated_by uuid not null default auth.uid() references auth.users (id),
  add column deleted_at timestamptz,
  add column created_at timestamptz not null default now();
alter table public.household_members alter column change_seq drop default;
alter table public.household_members drop constraint if exists member_data_valid;
alter table public.household_members add constraint member_data_valid check (
  jsonb_typeof(data) = 'object'
  and pg_column_size(data) < 20000
  and data ->> 'id' = id::text
  and coalesce(data ->> 'is_demo', 'false') <> 'true'
  and data ->> 'household_id' = household_id::text
  and char_length(btrim(coalesce(data ->> 'name', ''))) between 1 and 200
);
create index household_members_change on public.household_members (change_seq);
create index household_members_household on public.household_members (household_id);
create trigger stamp before insert or update on public.household_members for each row execute function private.stamp();
create trigger audit after insert or update on public.household_members for each row execute function private.audit('member');
drop policy if exists "workers own their members" on public.household_members;
revoke all on public.household_members from public, anon, authenticated;
grant select, insert, update on public.household_members to authenticated;
create policy member_read on public.household_members for select to authenticated
  using (private.can_access(household_id));
create policy member_create on public.household_members for insert to authenticated
  with check (created_by = (select auth.uid()) and updated_by = (select auth.uid()) and private.can_access(household_id));
create policy member_change on public.household_members for update to authenticated
  using (private.can_access(household_id))
  with check (private.can_access(household_id));

-- companion_activities
alter table public.companion_activities
  add column version integer not null default 1,
  add column change_seq bigint not null default nextval('private.change_seq'),
  add column updated_by uuid not null default auth.uid() references auth.users (id),
  add column deleted_at timestamptz,
  add column created_at timestamptz not null default now();
alter table public.companion_activities alter column change_seq drop default;
alter table public.companion_activities drop column module;
alter table public.companion_activities add column module text generated always as (data ->> 'module') stored;
alter table public.companion_activities drop constraint if exists activity_data_valid;
alter table public.companion_activities add constraint activity_data_valid check (
  jsonb_typeof(data) = 'object'
  and pg_column_size(data) < 40000
  and data ->> 'id' = id::text
  and coalesce(data ->> 'is_demo', 'false') <> 'true'
  and data ->> 'household_id' = household_id::text
  and coalesce(data ->> 'confirmed', '') = 'true'
  and coalesce(data ->> 'input_mode', '') in ('microphone', 'microphone_edited', 'typed')
);
create index companion_activities_change on public.companion_activities (change_seq);
create index companion_activities_household on public.companion_activities (household_id);
create trigger stamp before insert or update on public.companion_activities for each row execute function private.stamp();
create trigger audit after insert or update on public.companion_activities for each row execute function private.audit('activity');
drop policy if exists "workers own their activities" on public.companion_activities;
revoke all on public.companion_activities from public, anon, authenticated;
grant select, insert, update on public.companion_activities to authenticated;
create policy activity_read on public.companion_activities for select to authenticated
  using (private.can_access(household_id) and (coalesce(data ->> 'private_sensitive', 'false') <> 'true' or created_by = (select auth.uid())));
create policy activity_create on public.companion_activities for insert to authenticated
  with check (created_by = (select auth.uid()) and updated_by = (select auth.uid()) and private.can_access(household_id));
create policy activity_change on public.companion_activities for update to authenticated
  using (private.can_access(household_id) and (coalesce(data ->> 'private_sensitive', 'false') <> 'true' or created_by = (select auth.uid())))
  with check (private.can_access(household_id) and (coalesce(data ->> 'private_sensitive', 'false') <> 'true' or created_by = (select auth.uid())));

-- referrals
alter table public.referrals
  add column version integer not null default 1,
  add column change_seq bigint not null default nextval('private.change_seq'),
  add column updated_by uuid not null default auth.uid() references auth.users (id),
  add column deleted_at timestamptz,
  add column created_at timestamptz not null default now();
alter table public.referrals alter column change_seq drop default;
alter table public.referrals drop column status;
alter table public.referrals add column status text generated always as (data ->> 'status') stored;
alter table public.referrals drop constraint if exists referral_data_valid;
alter table public.referrals add constraint referral_data_valid check (
  jsonb_typeof(data) = 'object'
  and pg_column_size(data) < 20000
  and data ->> 'id' = id::text
  and coalesce(data ->> 'is_demo', 'false') <> 'true'
  and data ->> 'household_id' = household_id::text
);
create index referrals_change on public.referrals (change_seq);
create index referrals_household on public.referrals (household_id);
create trigger stamp before insert or update on public.referrals for each row execute function private.stamp();
create trigger audit after insert or update on public.referrals for each row execute function private.audit('referral');
drop policy if exists "workers own their referrals" on public.referrals;
revoke all on public.referrals from public, anon, authenticated;
grant select, insert, update on public.referrals to authenticated;
create policy referral_read on public.referrals for select to authenticated
  using (private.can_access(household_id) and (coalesce(data ->> 'private_sensitive', 'false') <> 'true' or created_by = (select auth.uid())));
create policy referral_create on public.referrals for insert to authenticated
  with check (created_by = (select auth.uid()) and updated_by = (select auth.uid()) and private.can_access(household_id));
create policy referral_change on public.referrals for update to authenticated
  using (private.can_access(household_id) and (coalesce(data ->> 'private_sensitive', 'false') <> 'true' or created_by = (select auth.uid())))
  with check (private.can_access(household_id) and (coalesce(data ->> 'private_sensitive', 'false') <> 'true' or created_by = (select auth.uid())));

-- community_events
alter table public.community_events
  add column version integer not null default 1,
  add column change_seq bigint not null default nextval('private.change_seq'),
  add column updated_by uuid not null default auth.uid() references auth.users (id),
  add column deleted_at timestamptz,
  add column created_at timestamptz not null default now();
alter table public.community_events alter column change_seq drop default;
alter table public.community_events drop column kind;
alter table public.community_events add column kind text generated always as (data ->> 'kind') stored;
alter table public.community_events drop constraint if exists community_data_valid;
alter table public.community_events add constraint community_data_valid check (
  jsonb_typeof(data) = 'object'
  and pg_column_size(data) < 40000
  and data ->> 'id' = id::text
  and coalesce(data ->> 'is_demo', 'false') <> 'true'
);
create index community_events_change on public.community_events (change_seq);
create index community_events_owner on public.community_events (created_by);
create trigger stamp before insert or update on public.community_events for each row execute function private.stamp();
create trigger audit after insert or update on public.community_events for each row execute function private.audit('community');
drop policy if exists "workers own their community events" on public.community_events;
revoke all on public.community_events from public, anon, authenticated;
grant select, insert, update on public.community_events to authenticated;
create policy community_read on public.community_events for select to authenticated
  using (created_by = (select auth.uid()));
create policy community_create on public.community_events for insert to authenticated
  with check (created_by = (select auth.uid()) and updated_by = (select auth.uid()));
create policy community_change on public.community_events for update to authenticated
  using (created_by = (select auth.uid()))
  with check (created_by = (select auth.uid()));

-- worklog_entries
alter table public.worklog_entries
  add column version integer not null default 1,
  add column change_seq bigint not null default nextval('private.change_seq'),
  add column updated_by uuid not null default auth.uid() references auth.users (id),
  add column deleted_at timestamptz,
  add column created_at timestamptz not null default now();
alter table public.worklog_entries alter column change_seq drop default;
alter table public.worklog_entries drop column kind;
alter table public.worklog_entries add column kind text generated always as (data ->> 'kind') stored;
alter table public.worklog_entries drop constraint if exists worklog_data_valid;
alter table public.worklog_entries add constraint worklog_data_valid check (
  jsonb_typeof(data) = 'object'
  and pg_column_size(data) < 20000
  and data ->> 'id' = id::text
  and coalesce(data ->> 'is_demo', 'false') <> 'true'
);
create index worklog_entries_change on public.worklog_entries (change_seq);
create index worklog_entries_owner on public.worklog_entries (created_by);
create trigger stamp before insert or update on public.worklog_entries for each row execute function private.stamp();
create trigger audit after insert or update on public.worklog_entries for each row execute function private.audit('worklog');
drop policy if exists "workers own their worklog entries" on public.worklog_entries;
revoke all on public.worklog_entries from public, anon, authenticated;
grant select, insert, update on public.worklog_entries to authenticated;
create policy worklog_read on public.worklog_entries for select to authenticated
  using (created_by = (select auth.uid()));
create policy worklog_create on public.worklog_entries for insert to authenticated
  with check (created_by = (select auth.uid()) and updated_by = (select auth.uid()));
create policy worklog_change on public.worklog_entries for update to authenticated
  using (created_by = (select auth.uid()))
  with check (created_by = (select auth.uid()));

-- ── History ─────────────────────────────────────────────────────────────────

alter table public.audit_logs alter column household_id drop not null;
drop policy audit_read on public.audit_logs;
create policy audit_read on public.audit_logs for select to authenticated using (
  case
    when household_id is null then actor = (select auth.uid())
    else private.can_access(household_id) and (
      (coalesce(before ->> 'private_sensitive', 'false') <> 'true' and coalesce(after ->> 'private_sensitive', 'false') <> 'true')
      or actor = (select auth.uid())
    )
  end
);

create or replace function private.audit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  kind text := tg_argv[0];
  home uuid;
begin
  if tg_op = 'UPDATE' and new.version = old.version then return null; end if;
  if kind = 'household' then home := new.id;
  elsif kind in ('community', 'worklog') then home := null;
  else home := new.household_id; end if;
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

create or replace function private.resend_household() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(727401);
  update public.households set change_seq = 0 where id = new.household_id;
  update public.visits set change_seq = 0 where household_id = new.household_id;
  update public.followups set change_seq = 0 where household_id = new.household_id;
  update public.household_members set change_seq = 0 where household_id = new.household_id;
  update public.companion_activities set change_seq = 0 where household_id = new.household_id;
  update public.referrals set change_seq = 0 where household_id = new.household_id;
  return null;
end $$;

-- ── Sync functions ──────────────────────────────────────────────────────────

alter table public.sync_events drop constraint sync_events_entity_type_check;
alter table public.sync_events add constraint sync_events_entity_type_check check (
  entity_type in ('household', 'visit', 'followup', 'member', 'activity', 'referral', 'community', 'worklog')
);

create or replace function private.apply_change(change jsonb) returns jsonb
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

  tbl := case kind
    when 'household' then 'households' when 'visit' then 'visits' when 'followup' then 'followups'
    when 'member' then 'household_members' when 'activity' then 'companion_activities'
    when 'referral' then 'referrals' when 'community' then 'community_events' when 'worklog' then 'worklog_entries'
  end;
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
    elsif kind in ('community', 'worklog') then
      execute format('insert into public.%I (id, data, change_seq) values ($1, $2, 0)', tbl) using eid, payload;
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
  elsif kind in ('community', 'worklog') then
    execute format('update public.%I set data = $2, deleted_at = null where id = $1 returning version', tbl)
      into ver using eid, payload;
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

-- A new function beside sync_pull: an app version that does not know the new kinds must not get them.
create function public.sync_pull_all(after_seq bigint default 0, max_rows integer default 200) returns jsonb
language sql stable security invoker set search_path = '' as $$
  with page as (
    select * from (
      select 'household' as entity_type, id, change_seq, version, data, deleted_at from public.households where change_seq > after_seq
      union all
      select 'visit', id, change_seq, version, data, deleted_at from public.visits where change_seq > after_seq
      union all
      select 'followup', id, change_seq, version, data, deleted_at from public.followups where change_seq > after_seq
      union all
      select 'member', id, change_seq, version, data, deleted_at from public.household_members where change_seq > after_seq
      union all
      select 'activity', id, change_seq, version, data, deleted_at from public.companion_activities where change_seq > after_seq
      union all
      select 'referral', id, change_seq, version, data, deleted_at from public.referrals where change_seq > after_seq
      union all
      select 'community', id, change_seq, version, data, deleted_at from public.community_events where change_seq > after_seq
      union all
      select 'worklog', id, change_seq, version, data, deleted_at from public.worklog_entries where change_seq > after_seq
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
revoke execute on function public.sync_pull_all(bigint, integer) from public, anon;
grant execute on function public.sync_pull_all(bigint, integer) to authenticated;
