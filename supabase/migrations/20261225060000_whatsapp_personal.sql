-- WhatsApp through the QR link: chats with people who are not clients (family, friends) are George's own.
-- Only an administrator can see them, and their messages stay out of the audit log. Pictures sent from the app go in a private bucket.
create or replace function public.studio_wa_own(c text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.studio_rows where id = c and kind = 'waconv' and data->>'own' = 'true')
$$;
drop policy if exists "personal chats admin only" on public.studio_rows;
create policy "personal chats admin only" on public.studio_rows as restrictive for all
  using (kind <> 'waconv' or coalesce(data->>'own', '') <> 'true' or public.studio_access() = 'admin')
  with check (kind <> 'waconv' or coalesce(data->>'own', '') <> 'true' or public.studio_access() = 'admin');
drop policy if exists "personal messages admin only" on public.studio_wa_msgs;
create policy "personal messages admin only" on public.studio_wa_msgs as restrictive for select
  using (public.studio_access() = 'admin' or not public.studio_wa_own(conv));

insert into storage.buckets (id, name, public) values ('wa-media', 'wa-media', false) on conflict (id) do nothing;

create or replace function public.studio_audit_rows() returns trigger
language plpgsql security definer set search_path = public as $$
declare act text; ch jsonb; k text;
begin
  k := coalesce(new.kind, old.kind);
  -- busy, low-value records: notifications, send log, website counts, gallery view counts, reminder logs
  if k in ('notif','nlog','wstat','wvis','gstat','paylog','remlog') then return null; end if;
  if k = 'waconv' and (coalesce(new.data, old.data)->>'own' = 'true' or coalesce(new.data, old.data)->>'priv' = 'true') then return null; end if;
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
