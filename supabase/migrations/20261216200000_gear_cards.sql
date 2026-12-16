-- Phase 2 (gear for jobs and memory cards): staff may also save gear movements ('move') and memory cards ('card').
create or replace function public.studio_can_write(k text, is_new boolean) returns boolean
language sql stable as $$
  select case public.studio_access()
    when 'admin' then true
    when 'secretary' then k <> 'rate'
    when 'staff' then k in ('booking','job','task','checkout','followup','appt','gallery','order','notif','move','card') or (k = 'client' and is_new)
    else false end
$$;
