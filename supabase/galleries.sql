-- jOsei Studio galleries (photos live in George's Google Drive; the app keeps the list of files).
-- Run after studio.sql. Safe to run again.

-- Staff may create and edit galleries too (photographers upload their own shoots).
create or replace function public.studio_can_write(k text, is_new boolean) returns boolean
language sql stable as $$
  select case public.studio_access()
    when 'admin' then true
    when 'secretary' then k <> 'rate'
    when 'staff' then k in ('booking','job','task','checkout','followup','appt','gallery') or (k = 'client' and is_new)
    else false end
$$;

-- Server-only secrets: the Google client secret and Drive refresh token.
-- Row level security is on with no policies, so only the edge functions (service role) can read it.
create table if not exists public.studio_private (
  key        text primary key,
  value      jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.studio_private enable row level security;
revoke all on public.studio_private from anon, authenticated;
