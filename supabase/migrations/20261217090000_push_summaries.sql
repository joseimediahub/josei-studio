-- Phone notifications, email, and the morning / Monday summaries (phase 6).
-- Nothing here holds a secret: the jobs read the same secret the 8am reminders already use.

-- 1. Each person's own choices (which notices come to their phone or email, quiet hours).
alter table public.studio_staff add column if not exists prefs jsonb not null default '{}'::jsonb;

create or replace function public.studio_set_prefs(p jsonb) returns void
language sql security definer set search_path = public as $$
  update public.studio_staff set prefs = coalesce(p, '{}'::jsonb) where user_id = auth.uid() and active;
$$;
revoke all on function public.studio_set_prefs(jsonb) from public, anon;
grant execute on function public.studio_set_prefs(jsonb) to authenticated;

-- 2. A new bell notification goes to the person's phone / computer (and email, if they chose it) straight away.
create or replace function public.studio_notif_push() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform net.http_post(
    url := 'https://obvcwjufhlsaefrxqhsu.supabase.co/functions/v1/studio-public',
    body := jsonb_build_object('a', 'push', 'id', new.id, 'secret', (select value->>'secret' from public.studio_private where key = 'cron')),
    headers := '{"content-type":"application/json"}'::jsonb);
  return new;
exception when others then
  return new; -- never block saving a notification
end $$;
revoke all on function public.studio_notif_push() from public, anon, authenticated;

drop trigger if exists studio_notif_push on public.studio_rows;
create trigger studio_notif_push after insert on public.studio_rows
  for each row when (new.kind = 'notif' and not new.deleted) execute function public.studio_notif_push();

-- 3. Every 15 minutes: the morning and Monday summaries and the reminders, at the times set in Settings.
select cron.schedule('studio-notify', '*/15 * * * *', $job$
  select net.http_post(
    url := 'https://obvcwjufhlsaefrxqhsu.supabase.co/functions/v1/studio-public',
    body := jsonb_build_object('a', 'tick', 'secret', (select value->>'secret' from public.studio_private where key = 'cron')),
    headers := '{"content-type":"application/json"}'::jsonb)
$job$);
