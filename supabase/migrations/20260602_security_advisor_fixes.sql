-- Applied to the live Supabase project on 2026-06-02 via MCP apply_migration.
-- RLS in this project is managed out-of-band (the schema itself is Prisma-managed),
-- so this file is a traceable record of what was applied, not a runner-driven migration.
--
-- Clears these database-linter advisories:
--   * auth_rls_initplan (users, gardens, beds, planting_slots, digest_runs)
--   * function_search_path_mutable (set_updated_at)
--   * anon/authenticated_security_definer_function_executable (rls_auto_enable)
--   * unindexed_foreign_keys (planting_slots.plant_id, plant_compatibility.other_plant_id)

-- 1. Harden RLS policies: wrap auth.uid() in a scalar subselect so it is
--    evaluated once per query (initplan) instead of once per row.
drop policy if exists users_own on public.users;
create policy users_own on public.users
  for all
  using (id = (select auth.uid())::text)
  with check (id = (select auth.uid())::text);

drop policy if exists gardens_own on public.gardens;
create policy gardens_own on public.gardens
  for all
  using (user_id = (select auth.uid())::text)
  with check (user_id = (select auth.uid())::text);

drop policy if exists beds_own on public.beds;
create policy beds_own on public.beds
  for all
  using (garden_id in (select id from public.gardens where user_id = (select auth.uid())::text))
  with check (garden_id in (select id from public.gardens where user_id = (select auth.uid())::text));

drop policy if exists planting_slots_own on public.planting_slots;
create policy planting_slots_own on public.planting_slots
  for all
  using (bed_id in (
    select b.id from public.beds b
    join public.gardens g on g.id = b.garden_id
    where g.user_id = (select auth.uid())::text))
  with check (bed_id in (
    select b.id from public.beds b
    join public.gardens g on g.id = b.garden_id
    where g.user_id = (select auth.uid())::text));

drop policy if exists digest_runs_select_own on public.digest_runs;
create policy digest_runs_select_own on public.digest_runs
  for select
  using (user_id = (select auth.uid())::text);

-- 2. Pin search_path on the trigger function.
alter function public.set_updated_at() set search_path = '';

-- 3. rls_auto_enable is an event-trigger function and must never be reachable
--    as a SECURITY DEFINER RPC. Revoke EXECUTE from the API roles.
revoke execute on function public.rls_auto_enable() from anon, authenticated;
revoke execute on function public.rls_auto_enable() from public;

-- 4. Cover the foreign keys that lack an index.
create index if not exists planting_slots_plant_id_idx on public.planting_slots (plant_id);
create index if not exists plant_compatibility_other_plant_id_idx on public.plant_compatibility (other_plant_id);
