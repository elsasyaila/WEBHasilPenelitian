-- Dokumentasi penelitian: metadata foto di Postgres + berkas di Supabase Storage.
-- Jalankan seluruh berkas ini di Supabase SQL Editor (atau `supabase db push`).

create extension if not exists pgcrypto;

create table if not exists public.documentation (
  id uuid primary key default gen_random_uuid(),
  category text not null default 'acak' check (category in ('sampah', 'acak')),
  caption text not null default '',
  file_name text not null,
  storage_bucket text not null default 'documentation',
  storage_path text not null unique,
  mime_type text not null,
  file_size bigint not null check (file_size > 0),
  uploaded_at timestamptz not null default now()
);

comment on table public.documentation is
  'Metadata foto dokumentasi penelitian. Berkas asli disimpan di bucket storage "documentation".';
comment on column public.documentation.category is
  'Jenis dokumentasi: sampah (tanpa keterangan) atau acak (keterangan opsional).';

create index if not exists documentation_uploaded_at_idx
  on public.documentation (uploaded_at desc);

alter table public.documentation enable row level security;

-- Dashboard belum memakai autentikasi: akses anon diizinkan untuk baca/tulis/hapus.
-- Batasi lewat Supabase Auth bila dashboard mulai dipakai bersama secara publik.
drop policy if exists "Dokumentasi dapat dibaca" on public.documentation;
create policy "Dokumentasi dapat dibaca"
  on public.documentation for select
  to anon, authenticated
  using (true);

drop policy if exists "Dokumentasi dapat ditambah" on public.documentation;
create policy "Dokumentasi dapat ditambah"
  on public.documentation for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Dokumentasi dapat dihapus" on public.documentation;
create policy "Dokumentasi dapat dihapus"
  on public.documentation for delete
  to anon, authenticated
  using (true);

-- Bucket publik agar URL foto dapat dipakai langsung oleh tag <img>.
insert into storage.buckets (id, name, public)
values ('documentation', 'documentation', true)
on conflict (id) do update set public = true;

drop policy if exists "Foto dokumentasi dapat dibaca" on storage.objects;
create policy "Foto dokumentasi dapat dibaca"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'documentation');

drop policy if exists "Foto dokumentasi dapat diunggah" on storage.objects;
create policy "Foto dokumentasi dapat diunggah"
  on storage.objects for insert
  to anon, authenticated
  with check (bucket_id = 'documentation');

drop policy if exists "Foto dokumentasi dapat dihapus" on storage.objects;
create policy "Foto dokumentasi dapat dihapus"
  on storage.objects for delete
  to anon, authenticated
  using (bucket_id = 'documentation');
