-- GSA Timesheet — Settings: "Hours per working day" and "Default timesheet view".
-- Run after 0020_guide_editor.sql. Safe to run before OR after deploying the code
-- (the code falls back sensibly until this has been run). Safe to re-run.
--
-- 1. hours_per_day: seeded from the length of the old "standard work day"
--    (e.g. 16 to 34 = 9 hours), so My Summary day counts do not change.
-- 2. handle_new_user(): new agents now start on the default view window set in
--    Settings (default_view_window), or 00:00-24:00 if none has been set.

insert into public.settings (key, value)
select 'hours_per_day',
       jsonb_build_object('hours', ((value->>'endSlot')::numeric - (value->>'startSlot')::numeric) / 2)
from public.settings
where key = 'standard_work_day'
on conflict (key) do nothing;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  email_domain text;
  is_allowed boolean;
  new_role text;
  v_start int := 0;
  v_end int := 48;
begin
  email_domain := split_part(new.email, '@', 2);

  select exists(select 1 from public.allowed_domains d where lower(d.domain) = lower(email_domain))
    into is_allowed;

  if not is_allowed then
    raise exception 'Sign-in blocked: % is not on an allowed domain', new.email;
  end if;

  select case when exists(
    select 1 from public.admin_emails a where lower(a.email) = lower(new.email)
  ) then 'admin' else 'agent' end into new_role;

  select coalesce((value->>'startSlot')::int, 0), coalesce((value->>'endSlot')::int, 48)
    into v_start, v_end
  from public.settings
  where key = 'default_view_window';

  if v_start is null or v_end is null or v_start < 0 or v_end > 48 or v_start >= v_end then
    v_start := 0;
    v_end := 48;
  end if;

  insert into public.agents (id, email, name, role, view_start_slot, view_end_slot)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', new.email),
    new_role,
    v_start,
    v_end
  )
  on conflict (id) do nothing;

  return new;
end;
$$;
