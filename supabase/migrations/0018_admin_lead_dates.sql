-- GSA Timesheet — admins can set any date on a lead.
-- Run after 0017_guide_contacts.sql, BEFORE deploying the matching code.
-- Replaces one trigger function; no data is changed. Safe to re-run.
--
-- Until now a database trigger forced every lead's date to stay inside the
-- lead's month (its `period`), for everyone. New rule:
--   * An admin (or a maintenance script with no signed-in user) who CHANGES a
--     lead's date to any day, including last month: the lead's month follows the
--     new date, so the agent's monthly lead list, lead bonuses and reports all
--     agree on where the lead belongs.
--   * Everyone else, and every insert, behaves as before: the date is kept
--     inside the lead's month.

create or replace function public.leads_date_in_period()
returns trigger
language plpgsql
as $$
declare
  first_day date;
  last_day date;
begin
  if new.lead_date is null then
    new.lead_date := (now() at time zone 'Europe/London')::date;
  end if;

  if tg_op = 'UPDATE'
     and new.lead_date is distinct from old.lead_date
     and (auth.uid() is null or public.is_admin()) then
    new.period := to_char(new.lead_date, 'YYYY-MM');
    return new;
  end if;

  if new.period ~ '^\d{4}-\d{2}$' then
    first_day := (new.period || '-01')::date;
    last_day := (first_day + interval '1 month' - interval '1 day')::date;
    new.lead_date := least(greatest(new.lead_date, first_day), last_day);
  end if;
  return new;
end;
$$;
