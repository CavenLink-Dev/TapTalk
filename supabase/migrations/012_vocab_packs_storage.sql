-- Downloadable AAC vocab packs (manifest + versioned JSON)
insert into storage.buckets (id, name, public)
values ('vocab-packs', 'vocab-packs', true)
on conflict (id) do update set public = excluded.public;

drop policy if exists "vocab_packs_public_read" on storage.objects;
create policy "vocab_packs_public_read" on storage.objects
  for select
  using (bucket_id = 'vocab-packs');
