-- GSA Timesheet — in-app guide editor: edit history and screenshots.
-- Run after 0019_language.sql, BEFORE deploying the matching code.
-- Additive: two new tables, nothing existing changes. Safe to re-run.
--
-- guide_edits   Every edit an admin makes to a guide task, kept for ever (who, when,
--               the full text after the edit). The newest row per task is what
--               everyone reads; "restore" and "reset to original" are new rows, so
--               nothing is ever overwritten. Content null = back to the built-in text.
-- guide_images  Screenshots attached to a task. Stored in the database itself as
--               base64 text (max 2 MB each), so no Storage bucket is needed.
--
-- Everyone signed in can read the Agent guide's rows; only admins can read the
-- Admin guide's rows and only admins can write anything.

create table if not exists public.guide_edits (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  guide text not null check (guide in ('agent', 'admin')),
  item_id text not null check (char_length(item_id) <= 80),
  editor_id uuid default auth.uid() references public.agents(id) on delete set null,
  action text not null check (action in ('edit', 'restore', 'reset')),
  content jsonb,
  note text check (note is null or char_length(note) <= 300),
  mark_new boolean not null default false
);
create index if not exists guide_edits_item_idx on public.guide_edits(guide, item_id, created_at desc);

alter table public.guide_edits enable row level security;

drop policy if exists "guide_edits: read" on public.guide_edits;
create policy "guide_edits: read" on public.guide_edits
  for select to authenticated
  using (guide = 'agent' or public.is_admin());

drop policy if exists "guide_edits: admin adds" on public.guide_edits;
create policy "guide_edits: admin adds" on public.guide_edits
  for insert to authenticated
  with check (public.is_admin() and editor_id = auth.uid());

revoke all on public.guide_edits from anon;
grant select, insert on public.guide_edits to authenticated;

-- The newest edit of every task (what the guide shows right now).
create or replace function public.guide_current_edits()
returns setof public.guide_edits
language sql
stable
security invoker
as $$
  select distinct on (guide, item_id) *
  from public.guide_edits
  order by guide, item_id, created_at desc, id desc
$$;
grant execute on function public.guide_current_edits() to authenticated;

create table if not exists public.guide_images (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.agents(id) on delete set null,
  guide text not null check (guide in ('agent', 'admin')),
  item_id text not null check (char_length(item_id) <= 80),
  position int not null default 0,
  caption text not null default '' check (char_length(caption) <= 300),
  mime text not null check (mime in ('image/jpeg', 'image/png', 'image/webp')),
  width int not null check (width > 0),
  height int not null check (height > 0),
  data text not null check (char_length(data) <= 3000000)
);
create index if not exists guide_images_item_idx on public.guide_images(guide, item_id, position);

alter table public.guide_images enable row level security;

drop policy if exists "guide_images: read" on public.guide_images;
create policy "guide_images: read" on public.guide_images
  for select to authenticated
  using (guide = 'agent' or public.is_admin());

drop policy if exists "guide_images: admin adds" on public.guide_images;
create policy "guide_images: admin adds" on public.guide_images
  for insert to authenticated
  with check (public.is_admin());

drop policy if exists "guide_images: admin updates" on public.guide_images;
create policy "guide_images: admin updates" on public.guide_images
  for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "guide_images: admin deletes" on public.guide_images;
create policy "guide_images: admin deletes" on public.guide_images
  for delete to authenticated
  using (public.is_admin());

revoke all on public.guide_images from anon;
grant select, insert, update, delete on public.guide_images to authenticated;
