-- Phase 1 (tasks and the notification centre): staff may also write notifications ('notif'),
-- so starting, finishing or commenting on a task can tell the office. Everything else is unchanged from orders.sql.
create or replace function public.studio_can_write(k text, is_new boolean) returns boolean
language sql stable as $$
  select case public.studio_access()
    when 'admin' then true
    when 'secretary' then k <> 'rate'
    when 'staff' then k in ('booking','job','task','checkout','followup','appt','gallery','order','notif') or (k = 'client' and is_new)
    else false end
$$;
