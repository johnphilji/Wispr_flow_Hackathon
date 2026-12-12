-- Synthetic sample for local development. Invented people only; never put real households here.
-- Needs one account first (Studio > Authentication > Add user), then run this file again.
do $$
declare
  worker uuid := (select id from auth.users order by created_at limit 1);
  home uuid := '5eed0000-0000-4000-8000-000000000001';
  visit uuid := '5eed0000-0000-4000-8000-000000000002';
begin
  if worker is null then
    raise notice 'No account yet: add one in Studio, then run seed.sql again.';
    return;
  end if;
  insert into public.households (id, created_by, updated_by, change_seq, data) values (home, worker, worker, 0,
    jsonb_build_object('id', home, 'name', 'Namuna Devi (synthetic)', 'normalized_name', 'namuna devi (synthetic)',
      'village', 'Namunapur', 'created_at', '2026-12-01T09:00:00.000Z', 'updated_at', '2026-12-01T09:00:00.000Z'))
  on conflict (id) do nothing;
  insert into public.visits (id, household_id, created_by, updated_by, change_seq, data) values (visit, home, worker, worker, 0,
    jsonb_build_object('id', visit, 'household_id', home, 'input_mode', 'typed', 'confirmed', true,
      'beneficiary_name', 'Namuna Devi (synthetic)', 'visit_date', '2026-12-01',
      'values', jsonb_build_object('woman_name', 'Namuna Devi (synthetic)', 'weight_kg', 52, 'visit_date', '2026-12-01'),
      'created_at', '2026-12-01T09:00:00.000Z', 'updated_at', '2026-12-01T09:00:00.000Z'))
  on conflict (id) do nothing;
end $$;
