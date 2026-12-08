-- jOsei Studio database. Lives in the same Supabase project as JOsei Money, in its own tables.
-- Who can do what (checked by the database itself, not just the app):
--   admin     : everything
--   secretary : everything except packages & rates, settings and staff
--   staff     : bookings, jobs, tasks, gear check-out, follow-ups, appointments; can add (not edit) clients;
--               cannot see payments, expenses or reports
-- Run again safely: everything is "if not exists" / "or replace".

-- 1. The team. A person can be listed before they have a login (user_id empty).
create table if not exists public.studio_staff (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid unique references auth.users on delete set null,
  code       text,
  name       text not null,
  role       text,
  access     text not null default 'staff' check (access in ('admin','secretary','staff')),
  phone      text,
  email      text,
  resp       text,
  active     boolean not null default true,
  updated_at timestamptz not null default now()
);

-- Access level of the signed-in person (null = not on the team).
create or replace function public.studio_access() returns text
language sql stable security definer set search_path = public as $$
  select access from public.studio_staff where user_id = auth.uid() and active limit 1
$$;

create or replace function public.studio_can_read(k text) returns boolean
language sql stable as $$
  select case public.studio_access()
    when 'admin' then true
    when 'secretary' then true
    when 'staff' then k not in ('payment','expense')
    else false end
$$;

create or replace function public.studio_can_write(k text, is_new boolean) returns boolean
language sql stable as $$
  select case public.studio_access()
    when 'admin' then true
    when 'secretary' then k <> 'rate'
    when 'staff' then k in ('booking','job','task','checkout','followup','appt') or (k = 'client' and is_new)
    else false end
$$;

-- 2. Every record (client, booking, job, payment, …) as one row: kind + JSON data.
create table if not exists public.studio_rows (
  id         text primary key,
  kind       text not null,
  data       jsonb not null default '{}'::jsonb,
  deleted    boolean not null default false,
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid()
);
create index if not exists studio_rows_updated on public.studio_rows (updated_at);
create index if not exists studio_rows_kind on public.studio_rows (kind);

-- 3. Business details, lists and message wording (one row).
create table if not exists public.studio_settings (
  id         int primary key default 1 check (id = 1),
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Stamp the time and the person on every change.
create or replace function public.studio_touch() returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  if tg_table_name = 'studio_rows' then new.updated_by := coalesce(auth.uid(), new.updated_by); end if;
  return new;
end $$;
drop trigger if exists studio_rows_touch on public.studio_rows;
create trigger studio_rows_touch before insert or update on public.studio_rows for each row execute function public.studio_touch();
drop trigger if exists studio_settings_touch on public.studio_settings;
create trigger studio_settings_touch before insert or update on public.studio_settings for each row execute function public.studio_touch();
drop trigger if exists studio_staff_touch on public.studio_staff;
create trigger studio_staff_touch before insert or update on public.studio_staff for each row execute function public.studio_touch();

-- Row level security
alter table public.studio_staff enable row level security;
alter table public.studio_rows enable row level security;
alter table public.studio_settings enable row level security;

drop policy if exists "team reads staff" on public.studio_staff;
create policy "team reads staff" on public.studio_staff for select using (public.studio_access() is not null);
drop policy if exists "admin edits staff" on public.studio_staff;
create policy "admin edits staff" on public.studio_staff for all using (public.studio_access() = 'admin') with check (public.studio_access() = 'admin');

drop policy if exists "read rows" on public.studio_rows;
create policy "read rows" on public.studio_rows for select using (public.studio_can_read(kind));
drop policy if exists "add rows" on public.studio_rows;
create policy "add rows" on public.studio_rows for insert with check (public.studio_can_write(kind, true));
drop policy if exists "change rows" on public.studio_rows;
create policy "change rows" on public.studio_rows for update using (public.studio_can_write(kind, false)) with check (public.studio_can_write(kind, false));
-- Deleting only marks a row deleted (an update), so there is no delete policy except for admin.
drop policy if exists "admin deletes rows" on public.studio_rows;
create policy "admin deletes rows" on public.studio_rows for delete using (public.studio_access() = 'admin');

drop policy if exists "team reads settings" on public.studio_settings;
create policy "team reads settings" on public.studio_settings for select using (public.studio_access() is not null);
drop policy if exists "admin edits settings" on public.studio_settings;
create policy "admin edits settings" on public.studio_settings for all using (public.studio_access() = 'admin') with check (public.studio_access() = 'admin');

-- Live updates on every device
do $$ begin
  begin alter publication supabase_realtime add table public.studio_rows; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.studio_staff; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.studio_settings; exception when duplicate_object then null; end;
end $$;
