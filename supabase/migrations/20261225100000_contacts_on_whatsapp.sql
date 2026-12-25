-- Which people in the phone book are on WhatsApp. wa: null = not checked yet, 'no' = not on WhatsApp, otherwise the number that is.
alter table public.studio_contacts add column if not exists wa text;
create index if not exists studio_contacts_wa on public.studio_contacts (wa);
-- a changed number has to be checked again
create or replace function public.studio_contacts_wa_reset() returns trigger language plpgsql set search_path = public as $$
begin
  if (new.phone is distinct from old.phone or new.phones is distinct from old.phones) and new.wa is not distinct from old.wa then new.wa := null; end if;
  return new;
end $$;
drop trigger if exists studio_contacts_wa_reset on public.studio_contacts;
create trigger studio_contacts_wa_reset before update on public.studio_contacts for each row execute function public.studio_contacts_wa_reset();
