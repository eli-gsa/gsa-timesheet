-- GSA Timesheet — per-person display language.
-- Run after 0018_admin_lead_dates.sql, BEFORE deploying the matching code.
-- Additive only: one column with a default, so nobody's screen changes until a
-- language is picked. Safe to re-run. Agents can change their own value under the
-- existing "agents: self or admin can update" policy; admins can change anyone's.
-- The guard trigger (agents_guard) does not list this column, so it stays editable.

alter table public.agents
  add column if not exists language text not null default 'en'
  check (language in ('en', 'fr', 'de', 'es', 'it', 'pt', 'nl'));
