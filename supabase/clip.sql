-- Smart photo search: a 512-number "meaning" fingerprint (CLIP) per gallery photo, made in the app.
-- Search with words: the app turns the words into the same kind of fingerprint and finds the closest photos.
create table if not exists public.studio_clip (
  gallery    text not null,
  photo      text not null,
  e          extensions.vector(512),
  created_at timestamptz not null default now(),
  primary key (gallery, photo)
);
alter table public.studio_clip enable row level security;
drop policy if exists clip_team on public.studio_clip;
create policy clip_team on public.studio_clip for all to authenticated
  using (public.studio_access() in ('admin', 'secretary', 'staff')) with check (public.studio_access() in ('admin', 'secretary', 'staff'));
grant select, insert, update, delete on public.studio_clip to authenticated;

create or replace function public.studio_clip_search(q extensions.vector, k int default 120)
returns table (gallery text, photo text, score float) language sql stable security invoker set search_path = public, extensions as $$
  select gallery, photo, 1 - (e <=> q) as score from public.studio_clip where e is not null order by e <=> q limit least(k, 400)
$$;
grant execute on function public.studio_clip_search(extensions.vector, int) to authenticated;
