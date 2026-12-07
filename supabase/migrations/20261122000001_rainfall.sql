-- Data curah hujan ERA5-Land: setiap unggahan CSV menjadi satu versi baru.
-- Berkas asli (teks CSV) disimpan di kolom `content`; metadata dan waktu
-- unggah dicatat di tabel ini agar riwayat dan penggunaan ulang versi
-- sebelumnya tetap tersedia.

create extension if not exists pgcrypto;

create table if not exists public.rainfall_data (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('daily', 'accumulation')),
  file_name text not null,
  content text not null,
  file_size bigint not null check (file_size > 0),
  uploaded_at timestamptz not null default now()
);

comment on table public.rainfall_data is
  'Versi CSV curah hujan ERA5-Land yang diunggah dari dashboard. Satu baris = satu versi; versi lama tidak ditimpa.';

create index if not exists rainfall_data_kind_uploaded_at_idx
  on public.rainfall_data (kind, uploaded_at desc);

alter table public.rainfall_data enable row level security;

drop policy if exists "Curah hujan dapat dibaca" on public.rainfall_data;
create policy "Curah hujan dapat dibaca"
  on public.rainfall_data for select
  to anon, authenticated
  using (true);

drop policy if exists "Curah hujan dapat ditambah" on public.rainfall_data;
create policy "Curah hujan dapat ditambah"
  on public.rainfall_data for insert
  to anon, authenticated
  with check (true);