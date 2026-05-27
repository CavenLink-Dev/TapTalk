-- Downloadable AAC board packs (manifest + versioned JSON)
insert into storage.buckets (id, name, public)
values ('board-packs', 'board-packs', true)
on conflict (id) do update set public = excluded.public;

drop policy if exists "board_packs_public_read" on storage.objects;
create policy "board_packs_public_read" on storage.objects
  for select
  using (bucket_id = 'board-packs');
