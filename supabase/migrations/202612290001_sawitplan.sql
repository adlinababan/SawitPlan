begin;
create table if not exists public.sawitplan_backups (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 created_at timestamptz not null default now(),
 payload jsonb not null check (jsonb_typeof(payload) = 'object' and payload ?& array['format','salt','iv','data'] and payload->>'format' = 'sp1' and octet_length(payload::text) <= 12000000)
);
create index if not exists sawitplan_by_owner on public.sawitplan_backups (owner_id,created_at desc);
alter table public.sawitplan_backups enable row level security;
revoke all on public.sawitplan_backups from public, anon, authenticated;
grant select,delete on public.sawitplan_backups to authenticated;
grant insert (payload) on public.sawitplan_backups to authenticated;
drop policy if exists sawitplan_read on public.sawitplan_backups;
drop policy if exists sawitplan_add on public.sawitplan_backups;
drop policy if exists sawitplan_remove on public.sawitplan_backups;
create policy sawitplan_read on public.sawitplan_backups for select to authenticated using ((select auth.uid())=owner_id);
create policy sawitplan_add on public.sawitplan_backups for insert to authenticated with check ((select auth.uid())=owner_id);
create policy sawitplan_remove on public.sawitplan_backups for delete to authenticated using ((select auth.uid())=owner_id);
commit;
