-- GSA Timesheet — Help guide: contact roles.
-- Run after 0016_hour_budget_restrictions.sql, BEFORE deploying the matching code.
--
-- Adds two "contact roles" that an admin can give to an account on the Agents
-- page: head_admin (admin and scheduling questions) and head_technical
-- (technical questions). They do NOT change what anyone can do in the app;
-- they only decide whose name and email the Help guide shows under "Who to
-- contact". Change the holder and every guide (and the PDF) follows.
--
-- Additive only: one nullable column, one guard update, one read function.
-- No existing data changes.

alter table public.agents
  add column if not exists contact_role text
  check (contact_role in ('head_admin', 'head_technical'));

comment on column public.agents.contact_role is
  'Optional guide contact role: head_admin or head_technical. Display only; grants no permissions.';

-- Keep the existing protection (agents may only change their own view window and
-- Month/Week preference) and add contact_role to the admin-only fields, so an
-- agent cannot name themselves a contact.
create or replace function public.agents_guard()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if new.timezone is not null
     and not exists (select 1 from pg_timezone_names where name = new.timezone) then
    raise exception 'Unknown timezone: %', new.timezone;
  end if;

  if tg_op = 'UPDATE' and auth.uid() is not null and not public.is_admin() then
    if new.id           is distinct from old.id
       or new.email        is distinct from old.email
       or new.name         is distinct from old.name
       or new.role         is distinct from old.role
       or new.active       is distinct from old.active
       or new.timezone     is distinct from old.timezone
       or new.created_at   is distinct from old.created_at
       or new.contact_role is distinct from old.contact_role then
      raise exception 'Only an admin can change these agent fields';
    end if;
  end if;

  return new;
end;
$$;

-- Any signed-in person may read who the contacts are (agents cannot read other
-- agents' rows directly, so this goes through a security-definer function that
-- returns only name, email and role of active contact holders).
create or replace function public.guide_contacts()
returns table (name text, email text, contact_role text)
language sql
stable
security definer set search_path = public
as $$
  select a.name, a.email, a.contact_role
  from public.agents a
  where a.contact_role is not null
    and a.active
    and auth.uid() is not null
  order by a.contact_role, a.name;
$$;

revoke all on function public.guide_contacts() from public;
grant execute on function public.guide_contacts() to authenticated;

-- ---------------------------------------------------------------------------
-- Guide feedback: the "Was this helpful?" answers people give on a guide task.
-- Anyone signed in may add their own; only admins read them (Audit > Feedback)
-- and mark them reviewed.
-- ---------------------------------------------------------------------------
create table if not exists public.guide_feedback (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  agent_id uuid default auth.uid() references public.agents(id) on delete set null,
  guide text not null check (guide in ('agent', 'admin')),
  item_id text not null check (char_length(item_id) <= 80),
  item_title text not null check (char_length(item_title) <= 200),
  helpful boolean not null,
  comment text check (comment is null or char_length(comment) <= 1000),
  reviewed boolean not null default false
);
create index if not exists guide_feedback_created_idx on public.guide_feedback(created_at desc);

alter table public.guide_feedback enable row level security;

drop policy if exists "guide_feedback: add own" on public.guide_feedback;
create policy "guide_feedback: add own" on public.guide_feedback
  for insert to authenticated
  with check (agent_id = auth.uid());

drop policy if exists "guide_feedback: admin reads" on public.guide_feedback;
create policy "guide_feedback: admin reads" on public.guide_feedback
  for select to authenticated
  using (public.is_admin());

drop policy if exists "guide_feedback: admin updates" on public.guide_feedback;
create policy "guide_feedback: admin updates" on public.guide_feedback
  for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

revoke all on public.guide_feedback from anon;
grant select, insert, update on public.guide_feedback to authenticated;
