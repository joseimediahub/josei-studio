-- Face search for client galleries ("find my photos with a selfie").
-- The app scans each photo on the photographer's device and stores only face fingerprints
-- (128 numbers per face, not pictures). Guests' selfies never leave their phone: only the
-- selfie's fingerprint is sent, compared here, and thrown away.
create extension if not exists vector with schema extensions;
create table if not exists public.studio_faces (
  id         bigserial primary key,
  gallery    text not null,
  photo      text not null,
  n          int  not null default 0,          -- face number in the photo; -1 = scanned, no faces
  d          extensions.vector(128),
  created_at timestamptz not null default now(),
  unique (gallery, photo, n)
);
create index if not exists studio_faces_gallery on public.studio_faces (gallery);
alter table public.studio_faces enable row level security;
drop policy if exists faces_team on public.studio_faces;
create policy faces_team on public.studio_faces for all to authenticated
  using (public.studio_access() in ('admin', 'secretary', 'staff')) with check (public.studio_access() in ('admin', 'secretary', 'staff'));
grant select, insert, update, delete on public.studio_faces to authenticated;
grant usage, select on sequence public.studio_faces_id_seq to authenticated;

-- Photos in one gallery whose faces are close to the given fingerprint (closest first).
create or replace function public.studio_face_match(g text, q extensions.vector, maxd float)
returns table (photo text, dist float) language sql stable security definer set search_path = public, extensions as $$
  select photo, min(d <-> q) as dist from public.studio_faces
  where gallery = g and n >= 0 and d <-> q < maxd
  group by photo order by 2 limit 2000
$$;
revoke all on function public.studio_face_match(text, extensions.vector, float) from public, anon, authenticated;
grant execute on function public.studio_face_match(text, extensions.vector, float) to service_role;

-- One-time SMS codes for checking a gallery visitor's phone number (no policies: server only).
create table if not exists public.studio_otp (
  id      text primary key,                    -- <gallery id>:<visitor id>
  phone   text not null,
  hash    text not null,
  tries   int  not null default 0,
  sent    timestamptz[] not null default '{}',
  expires timestamptz not null
);
alter table public.studio_otp enable row level security;
revoke all on public.studio_otp from anon, authenticated;
