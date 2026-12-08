-- Print/frame orders: staff may record and update them too.
create or replace function public.studio_can_write(k text, is_new boolean) returns boolean
language sql stable as $$
  select case public.studio_access()
    when 'admin' then true
    when 'secretary' then k <> 'rate'
    when 'staff' then k in ('booking','job','task','checkout','followup','appt','gallery','order') or (k = 'client' and is_new)
    else false end
$$;
