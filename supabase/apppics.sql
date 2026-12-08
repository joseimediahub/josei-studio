-- Pictures the team uploads for the app itself (dashboard banner) go in the public 'portfolio' bucket under app/.
-- Admin and secretary can add or remove them; everyone can view (public bucket).
drop policy if exists "studio app pics insert" on storage.objects;
drop policy if exists "studio app pics delete" on storage.objects;
create policy "studio app pics insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'portfolio' and name like 'app/%' and public.studio_access() in ('admin', 'secretary'));
create policy "studio app pics delete" on storage.objects for delete to authenticated
  using (bucket_id = 'portfolio' and name like 'app/%' and public.studio_access() in ('admin', 'secretary'));
