-- Phase 8: WhatsApp Business. Conversations are records (kind 'waconv', one per phone number, so the app syncs them);
-- the messages themselves live in their own table and are loaded one conversation at a time.

create table if not exists public.studio_wa_msgs (
  id      bigint generated always as identity primary key,
  conv    text not null,                 -- 'wc-<number>'
  dir     text not null check (dir in ('in','out')),
  waid    text unique,                   -- WhatsApp's message id (for delivered / read ticks)
  type    text not null default 'text',  -- text, image, video, audio, document, sticker, template, location, ...
  body    text,
  media   jsonb,                         -- {id, mime, name}
  status  text,                          -- sent, delivered, read, failed (outgoing); received (incoming)
  err     text,
  by      text,                          -- who sent it (staff name, 'Automatic')
  ref     text,                          -- the booking / invoice / gallery it was about
  at      timestamptz not null default now()
);
create index if not exists studio_wa_msgs_conv on public.studio_wa_msgs (conv, at desc);
alter table public.studio_wa_msgs enable row level security;
drop policy if exists "wa readers" on public.studio_wa_msgs;
create policy "wa readers" on public.studio_wa_msgs for select using (public.studio_can_read('waconv'));
revoke insert, update, delete on public.studio_wa_msgs from anon, authenticated; -- only the server writes messages

-- WhatsApp chats belong to the clients area.
create or replace function public.studio_area(k text) returns text
language sql immutable as $$
  select case
    when k in ('client','followup','date','review','quest','contract','lform','waconv') then 'clients'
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

-- Staff without a role may also update chats (assign, mark as read).
create or replace function public.studio_can_write(k text, is_new boolean) returns boolean
language sql stable as $$
  select case
    when public.studio_access() is null then false
    when public.studio_access() = 'admin' then true
    when public.studio_area(k) is not null and public.studio_perm(public.studio_area(k)) is not null
      then public.studio_perm(public.studio_area(k)) = 'edit'
    else case public.studio_access()
      when 'secretary' then k <> 'rate'
      when 'staff' then k in ('booking','job','task','checkout','followup','appt','gallery','order','notif','move','card','waconv') or (k = 'client' and is_new)
      else false end
  end
$$;

-- Chats change with every message: keep them out of the audit log (assignments still show on the chat itself).
create or replace function public.studio_audit_rows() returns trigger
language plpgsql security definer set search_path = public as $$
declare act text; ch jsonb; k text;
begin
  k := coalesce(new.kind, old.kind);
  if k in ('notif','nlog','wstat','wvis','gstat','paylog','remlog','waconv') then return null; end if;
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
  return null;
end $$;
