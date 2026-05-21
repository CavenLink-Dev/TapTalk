-- Global Mulberry symbol library for AAC pictograms.
-- Stores shared metadata in Postgres and optimized WebP/PNG assets in a
-- public-read Supabase Storage bucket. User-owned custom symbols remain
-- separate in the existing private symbols bucket.

create extension if not exists "uuid-ossp";

insert into storage.buckets (id, name, public)
values ('mulberry-symbols', 'mulberry-symbols', true)
on conflict (id) do update set public = true;

create table if not exists public.symbols (
  id text primary key,
  slug text not null unique,
  name text not null,
  category text not null,
  search_terms text[] not null default array[]::text[],
  svg_path text,
  webp_path text not null,
  png_path text,
  source text not null default 'Mulberry Symbols',
  source_url text not null default 'https://github.com/mulberrysymbols/mulberry-symbols',
  license text not null default 'CC BY-SA 4.0',
  attribution text not null default 'Mulberry Symbols © Cboard OÜ / Steve Lee · CC BY-SA 4.0',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists symbols_active_category_idx on public.symbols (is_active, category);
create index if not exists symbols_name_idx on public.symbols (lower(name));
create index if not exists symbols_search_terms_idx on public.symbols using gin (search_terms);

create or replace trigger symbols_updated_at before update on public.symbols
  for each row execute procedure public.set_updated_at();

alter table public.symbols enable row level security;

drop policy if exists "symbols_public_read_active" on public.symbols;
create policy "symbols_public_read_active" on public.symbols
  for select using (is_active = true);

drop policy if exists "mulberry_symbols_public_read" on storage.objects;
create policy "mulberry_symbols_public_read" on storage.objects
  for select using (bucket_id = 'mulberry-symbols');
