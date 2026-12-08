-- Event photos: organisers upload, and anyone (signed in or not) can browse and download them.
-- Run this once in Supabase (SQL Editor > New query > paste > Run) AFTER improvements.sql.
-- Safe to run again.

-- Public bucket: each photo has a plain link that works for anyone, so people can share and download.
-- Only images, up to 15 MB each.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('event-photos', 'event-photos', true, 15728640, array['image/jpeg','image/png','image/webp','image/heic','image/heif'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Listing the bucket needs a read policy, also for visitors to the public website.
drop policy if exists "event photos read" on storage.objects;
create policy "event photos read" on storage.objects for select to anon, authenticated using (bucket_id = 'event-photos');
drop policy if exists "event photos upload" on storage.objects;
create policy "event photos upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'event-photos' and public.my_role() = 'Organiser');
drop policy if exists "event photos delete" on storage.objects;
create policy "event photos delete" on storage.objects for delete to authenticated
  using (bucket_id = 'event-photos' and public.my_role() = 'Organiser');
