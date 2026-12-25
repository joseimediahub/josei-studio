-- A message to everyone in George's chats names his family and friends too: those rows are for administrators only, and stay out of the audit log.
drop policy if exists "personal chats admin only" on public.studio_rows;
create policy "personal chats admin only" on public.studio_rows as restrictive for all
  using (kind not in ('waconv', 'campaign', 'fuq') or coalesce(data->>'own', '') <> 'true' or public.studio_access() = 'admin')
  with check (kind not in ('waconv', 'campaign', 'fuq') or coalesce(data->>'own', '') <> 'true' or public.studio_access() = 'admin');
create or replace function public.studio_audit_rows() returns trigger
language plpgsql security definer set search_path = public as $$
declare act text; ch jsonb; k text;
begin
  k := coalesce(new.kind, old.kind);
  -- busy, low-value records: notifications, send log, website counts, gallery view counts, reminder logs
  if k in ('notif','nlog','wstat','wvis','gstat','paylog','remlog') then return null; end if;
  if k in ('waconv', 'campaign', 'fuq') and (coalesce(new.data, old.data)->>'own' = 'true' or coalesce(new.data, old.data)->>'priv' = 'true') then return null; end if;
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
