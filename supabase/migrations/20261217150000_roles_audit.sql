-- Phase 7: roles with per-person permissions, and an audit log of every change.
-- Nobody's access changes here: people without a system role keep today's rules (admin / secretary / staff).

-- 1. System role and the person's permission map ({"clients":"edit","money":"none",...}, same areas as src/logic.js).
alter table public.studio_staff add column if not exists srole text;
alter table public.studio_staff add column if not exists perms jsonb not null default '{}'::jsonb;
-- George (the only admin today) becomes the Super Administrator.
update public.studio_staff set srole = 'Super Administrator'
  where access = 'admin' and active and srole is null
    and not exists (select 1 from public.studio_staff where srole = 'Super Administrator');

-- 2. Which area a kind of record belongs to (kinds not listed follow the access level).
create or replace function public.studio_area(k text) returns text
language sql immutable as $$
  select case
    when k in ('client','followup','date','review','quest','contract','lform') then 'clients'
    when k in ('booking','appt','venue') then 'bookings'
    when k = 'job' then 'jobs'
    when k in ('payment','expense','refund','paylink','gift','coupon') then 'money'
    when k in ('rate','mini') then 'rates'
    when k in ('equipment','maint','checkout','move') then 'gear'
    when k = 'card' then 'cards'
    when k in ('gallery','order','vr','drop','album','pf','visitor') then 'gallery'
    when k in ('spost','kit','campaign') then 'marketing'
    else null end
$$;

-- The signed-in person's level for an area (null = no system role, so the old rules apply).
create or replace function public.studio_perm(area text) returns text
language sql stable security definer set search_path = public as $$
  select nullif(perms->>area, '') from public.studio_staff where user_id = auth.uid() and active limit 1
$$;

create or replace function public.studio_can_read(k text) returns boolean
language sql stable as $$
  select case
    when public.studio_access() is null then false
    when public.studio_access() = 'admin' then true
    when public.studio_area(k) is not null and public.studio_perm(public.studio_area(k)) is not null
      then public.studio_perm(public.studio_area(k)) in ('view','edit')
    else case public.studio_access()
      when 'secretary' then true
      when 'staff' then k not in ('payment','expense')
      else false end
  end
$$;

create or replace function public.studio_can_write(k text, is_new boolean) returns boolean
language sql stable as $$
  select case
    when public.studio_access() is null then false
    when public.studio_access() = 'admin' then true
    when public.studio_area(k) is not null and public.studio_perm(public.studio_area(k)) is not null
      then public.studio_perm(public.studio_area(k)) = 'edit'
    else case public.studio_access()
      when 'secretary' then k <> 'rate'
      when 'staff' then k in ('booking','job','task','checkout','followup','appt','gallery','order','notif','move','card') or (k = 'client' and is_new)
      else false end
  end
$$;

-- 3. Only a Super Administrator can make, change or remove a Super Administrator.
create or replace function public.studio_guard_super() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return coalesce(new, old); end if; -- the server itself
  if (tg_op <> 'INSERT' and old.srole = 'Super Administrator') or (tg_op <> 'DELETE' and new.srole = 'Super Administrator') then
    if not exists (select 1 from public.studio_staff where user_id = auth.uid() and active and srole = 'Super Administrator') then
      raise exception 'Only a Super Administrator can change a Super Administrator.';
    end if;
    if tg_op = 'UPDATE' and old.user_id = auth.uid() and (new.srole is distinct from old.srole or not new.active or new.access <> 'admin') then
      raise exception 'You cannot remove your own Super Administrator role.';
    end if;
  end if;
  return coalesce(new, old);
end $$;
drop trigger if exists studio_guard_super on public.studio_staff;
create trigger studio_guard_super before insert or update or delete on public.studio_staff
  for each row execute function public.studio_guard_super();

-- 4. The audit log: who did what, what changed, and when. Written only by the database itself.
create table if not exists public.studio_audit (
  id      bigint generated always as identity primary key,
  at      timestamptz not null default now(),
  uid     uuid,
  who     text,
  tbl     text not null,
  row_id  text,
  kind    text,
  action  text not null,
  changes jsonb not null default '{}'::jsonb
);
create index if not exists studio_audit_at on public.studio_audit (at desc);
create index if not exists studio_audit_row on public.studio_audit (row_id);
alter table public.studio_audit enable row level security;
drop policy if exists "audit readers" on public.studio_audit;
create policy "audit readers" on public.studio_audit for select
  using (public.studio_access() = 'admin' or public.studio_perm('audit') in ('view','edit'));
revoke insert, update, delete on public.studio_audit from anon, authenticated;

-- A value short enough to keep (long text and lists are cut, photos and signatures are left out).
create or replace function public.studio_audit_val(v jsonb) returns jsonb
language sql immutable as $$
  select case
    when v is null then null
    when jsonb_typeof(v) = 'string' and (v->>0) like 'data:%' then to_jsonb('(picture)'::text)
    when length(v::text) > 300 then to_jsonb(left(case when jsonb_typeof(v) = 'string' then v->>0 else v::text end, 280) || '…')
    else v end
$$;

-- Top-level fields that changed: {"field": [before, after]}.
create or replace function public.studio_audit_diff(a jsonb, b jsonb) returns jsonb
language sql immutable as $$
  select coalesce(jsonb_object_agg(k, jsonb_build_array(public.studio_audit_val(a->k), public.studio_audit_val(b->k))), '{}'::jsonb)
  from (select jsonb_object_keys(coalesce(a, '{}'::jsonb)) k union select jsonb_object_keys(coalesce(b, '{}'::jsonb))) ks
  where (a->k) is distinct from (b->k)
$$;

create or replace function public.studio_audit_who() returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select name from public.studio_staff where user_id = auth.uid() limit 1), case when auth.uid() is null then 'Website / automatic' else 'Unknown user' end)
$$;

create or replace function public.studio_audit_rows() returns trigger
language plpgsql security definer set search_path = public as $$
declare act text; ch jsonb; k text;
begin
  k := coalesce(new.kind, old.kind);
  -- busy, low-value records: notifications, send log, website counts, gallery view counts, reminder logs
  if k in ('notif','nlog','wstat','wvis','gstat','paylog','remlog') then return null; end if;
  if tg_op = 'INSERT' then act := 'add'; ch := public.studio_audit_diff('{}'::jsonb, new.data);
  elsif tg_op = 'DELETE' then act := 'erase'; ch := '{}'::jsonb;
  else
    ch := public.studio_audit_diff(old.data, new.data);
    if new.deleted and not old.deleted then act := 'delete';
    elsif old.deleted and not new.deleted then act := 'restore';
    elsif ch = '{}'::jsonb then return null;
    else act := 'edit'; end if;
  end if;
  insert into public.studio_audit (uid, who, tbl, row_id, kind, action, changes)
    values (auth.uid(), public.studio_audit_who(), 'rows', coalesce(new.id, old.id), k, act, ch);
  return null;
exception when others then
  return null; -- never block a save because of the log
end $$;
drop trigger if exists studio_audit_rows on public.studio_rows;
create trigger studio_audit_rows after insert or update or delete on public.studio_rows
  for each row execute function public.studio_audit_rows();

create or replace function public.studio_audit_staff() returns trigger
language plpgsql security definer set search_path = public as $$
declare a jsonb; b jsonb; ch jsonb;
begin
  a := case when tg_op = 'INSERT' then '{}'::jsonb else to_jsonb(old) - 'updated_at' - 'prefs' end;
  b := case when tg_op = 'DELETE' then '{}'::jsonb else to_jsonb(new) - 'updated_at' - 'prefs' end;
  ch := public.studio_audit_diff(a, b);
  if ch = '{}'::jsonb then return null; end if;
  insert into public.studio_audit (uid, who, tbl, row_id, kind, action, changes)
    values (auth.uid(), public.studio_audit_who(), 'staff', coalesce(new.id, old.id)::text, 'staff',
            case tg_op when 'INSERT' then 'add' when 'DELETE' then 'erase' else 'edit' end, ch);
  return null;
exception when others then return null;
end $$;
drop trigger if exists studio_audit_staff on public.studio_staff;
create trigger studio_audit_staff after insert or update or delete on public.studio_staff
  for each row execute function public.studio_audit_staff();

create or replace function public.studio_audit_settings() returns trigger
language plpgsql security definer set search_path = public as $$
declare ch jsonb; a jsonb;
begin
  a := case when tg_op = 'INSERT' then '{}'::jsonb else old.data end;
  -- most settings live under "system": list those one level deeper (system.notify, system.leads, ...)
  ch := public.studio_audit_diff(a - 'system', new.data - 'system')
     || coalesce((select jsonb_object_agg('system.' || key, value) from jsonb_each(public.studio_audit_diff(a->'system', new.data->'system'))), '{}'::jsonb);
  if ch = '{}'::jsonb then return null; end if;
  insert into public.studio_audit (uid, who, tbl, row_id, kind, action, changes)
    values (auth.uid(), public.studio_audit_who(), 'settings', 'settings', 'settings', 'edit', ch);
  return null;
exception when others then return null;
end $$;
drop trigger if exists studio_audit_settings on public.studio_settings;
create trigger studio_audit_settings after insert or update on public.studio_settings
  for each row execute function public.studio_audit_settings();

-- Keep two years of history.
select cron.schedule('studio-audit-trim', '30 2 * * *', $job$ delete from public.studio_audit where at < now() - interval '2 years' $job$);
