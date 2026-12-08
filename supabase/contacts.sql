-- George's phone book (imported from Google Contacts). Kept out of studio_rows so the
-- app's offline copy stays small: the Contacts page searches this table on demand.
-- Only the admin can read or change it (it includes family and friends).
create table if not exists public.studio_contacts (
  id         text primary key,
  name       text not null default '',
  phone      text not null default '',
  phones     text[] not null default '{}',
  email      text not null default '',
  org        text not null default '',
  title      text not null default '',
  labels     text[] not null default '{}',
  notes      text not null default '',
  bday       text not null default '',
  addr       text not null default '',
  client     text not null default '',
  search     text not null default '',
  updated_at timestamptz not null default now()
);
create or replace function public.studio_contacts_search() returns trigger language plpgsql as $$
begin
  new.search := lower(new.name || ' ' || array_to_string(new.phones, ' ') || ' ' || new.email || ' ' || new.org || ' ' || new.notes);
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists studio_contacts_search on public.studio_contacts;
create trigger studio_contacts_search before insert or update on public.studio_contacts
  for each row execute function public.studio_contacts_search();
create index if not exists studio_contacts_name on public.studio_contacts (lower(name));
alter table public.studio_contacts enable row level security;
drop policy if exists contacts_admin on public.studio_contacts;
create policy contacts_admin on public.studio_contacts for all to authenticated
  using (public.studio_access() = 'admin') with check (public.studio_access() = 'admin');
grant select, insert, update, delete on public.studio_contacts to authenticated;
