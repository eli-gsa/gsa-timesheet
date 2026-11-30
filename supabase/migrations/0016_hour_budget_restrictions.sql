-- GSA Timesheet — optional "stay within schedule" restriction per agent per campaign.
-- Run after 0015, BEFORE deploying the matching code. Additive; safe to re-run.
-- Nothing changes for anyone until an admin switches a restriction on
-- (Assign Hours and Lead Bonuses -> Restrictions). Default = allowed to log over schedule.
--
-- Rule, for a blocked agent on a campaign: hours logged on that campaign inside a
-- scheduled week (UK dates) may not exceed the hours assigned for that week. Each
-- week is its own budget, so filling next week in advance is fine within that
-- week's hours. Not enforced when: the date is in no scheduled week, the week has
-- no hours entered for the agent, the writer is an admin, or there is no signed-in
-- user (SQL editor / maintenance scripts). Hours already logged are never touched;
-- if an admin lowers a week below what is logged, the agent just can't add more.

-- 1. who is restricted: a row = blocked; no row = allowed ------------------------
create table if not exists public.hour_restrictions (
  project_id uuid not null references public.projects(id) on delete cascade,
  agent_id   uuid not null references public.agents(id)   on delete cascade,
  updated_by uuid references public.agents(id) on delete set null,
  updated_at timestamptz not null default now(),
  primary key (project_id, agent_id)
);
create index if not exists hour_restrictions_agent_idx on public.hour_restrictions (agent_id);
alter table public.hour_restrictions enable row level security;
drop policy if exists "hour_restrictions: admin all" on public.hour_restrictions;
create policy "hour_restrictions: admin all" on public.hour_restrictions
  for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "hour_restrictions: agent reads own" on public.hour_restrictions;
create policy "hour_restrictions: agent reads own" on public.hour_restrictions
  for select using (agent_id = auth.uid());
grant select, insert, update, delete on public.hour_restrictions to authenticated;

-- 2. the check for one agent + week -------------------------------------------------
create or replace function public.hour_budget_assert(p_agent uuid, p_week uuid)
returns void
language plpgsql
security definer set search_path = public
as $$
declare
  w   record;
  bud numeric;
  hh  bigint;
  pname text;
begin
  select hw.project_id, hw.start_date, hw.end_date into w from public.hour_weeks hw where hw.id = p_week;
  if not found then return; end if;
  if not exists (select 1 from public.hour_restrictions r where r.project_id = w.project_id and r.agent_id = p_agent) then
    return;
  end if;
  select a.hours into bud from public.hour_assignments a where a.week_id = p_week and a.agent_id = p_agent;
  if bud is null then return; end if;
  select count(*) into hh from public.timesheet_entries e
   where e.agent_id = p_agent and e.project_id = w.project_id
     and e.entry_date between w.start_date and w.end_date;
  if hh > bud * 2 then
    select p.name into pname from public.projects p where p.id = w.project_id;
    raise exception 'Weekly limit reached for % (% - %): you are scheduled for %h and this would make it %h. Ask an admin if you need more hours.',
      pname, to_char(w.start_date, 'Dy DD Mon'), to_char(w.end_date, 'Dy DD Mon'),
      trim(trailing '.' from trim(trailing '0' from bud::numeric(10,2)::text)),
      trim(trailing '.' from trim(trailing '0' from (hh / 2.0)::numeric(10,2)::text))
      using errcode = 'P0001';
  end if;
end;
$$;

-- 3. triggers: after the whole statement, for every agent+week that gained rows -------
-- Statement-level with transition tables, so a batch of cells is judged as a whole
-- (no row-order quirks) and a rejected batch rolls back completely.
create or replace function public.hour_budget_after_insert()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  r record;
begin
  if auth.uid() is null or public.is_admin() then return null; end if;
  for r in
    select distinct n.agent_id, hw.id as week_id
    from new_rows n
    join lateral (
      select w.id from public.hour_weeks w
       where w.project_id = n.project_id and n.entry_date between w.start_date and w.end_date
       order by w.start_date desc, w.id limit 1
    ) hw on true
  loop
    perform public.hour_budget_assert(r.agent_id, r.week_id);
  end loop;
  return null;
end;
$$;

create or replace function public.hour_budget_after_update()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  r record;
begin
  if auth.uid() is null or public.is_admin() then return null; end if;
  -- only agent+weeks that GAINED entries (moving a slot into a campaign/week, or a new
  -- date); re-saving the same cell or shrinking a week never trips the rule
  for r in
    with n as (
      select x.agent_id, hw.id as week_id, count(*) as c
      from new_rows x
      join lateral (
        select w.id from public.hour_weeks w
         where w.project_id = x.project_id and x.entry_date between w.start_date and w.end_date
         order by w.start_date desc, w.id limit 1
      ) hw on true
      group by x.agent_id, hw.id
    ), o as (
      select x.agent_id, hw.id as week_id, count(*) as c
      from old_rows x
      join lateral (
        select w.id from public.hour_weeks w
         where w.project_id = x.project_id and x.entry_date between w.start_date and w.end_date
         order by w.start_date desc, w.id limit 1
      ) hw on true
      group by x.agent_id, hw.id
    )
    select n.agent_id, n.week_id from n left join o using (agent_id, week_id)
     where n.c > coalesce(o.c, 0)
  loop
    perform public.hour_budget_assert(r.agent_id, r.week_id);
  end loop;
  return null;
end;
$$;

drop trigger if exists timesheet_entries_budget_ins on public.timesheet_entries;
create trigger timesheet_entries_budget_ins
  after insert on public.timesheet_entries
  referencing new table as new_rows
  for each statement execute function public.hour_budget_after_insert();

drop trigger if exists timesheet_entries_budget_upd on public.timesheet_entries;
create trigger timesheet_entries_budget_upd
  after update on public.timesheet_entries
  referencing old table as old_rows new table as new_rows
  for each statement execute function public.hour_budget_after_update();
