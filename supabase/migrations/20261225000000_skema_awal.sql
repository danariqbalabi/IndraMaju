-- Skema awal IndraMaju. Bentuk kolom mengikuti packages/engine/types.ts (nama snake_case Indonesia).
-- Proyek Supabase baru. Semua tulis lewat API route (service role). Publik (anon) hanya baca data publik.
-- Perubahan dari mesin dasar: kolom lereng_persen diganti jarak_pantai_m, jenis laporan ditambah
-- (alih_fungsi_sawah, relokasi_belum_jelas), kategori zona sawah_lindung dan perlindungan_setempat.

-- gen_random_uuid() sudah bawaan Postgres 13+, jadi tidak perlu ekstensi pgcrypto.

-- ---------------------------------------------------------------------------
-- Data referensi
-- ---------------------------------------------------------------------------

create table zoning_rules (
  kode_zona text primary key,
  nama text,
  kategori text not null check (kategori in ('sawah_lindung','perlindungan_setempat','rawan_banjir','permukiman','perdagangan_jasa','industri')),
  kdb_maks numeric not null check (kdb_maks between 0 and 100),
  dasar_hukum jsonb not null,
  nilai_contoh boolean not null default false
);

create table river_segments (
  id text primary key,
  nama_sungai text not null,
  bertanggul boolean not null,
  kedalaman_m numeric not null check (kedalaman_m >= 0),
  offset_m numeric not null check (offset_m >= 0),
  -- Permen PUPR 28/PRT/M/2015 kawasan perkotaan: bertanggul 3 m; tanpa tanggul 10 / 15 / 30 m menurut kedalaman
  gs_m numeric generated always as (
    case when bertanggul then 3
         when kedalaman_m <= 3 then 10
         when kedalaman_m <= 20 then 15
         else 30 end
  ) stored
);

create table pbg_registry (
  id text primary key,
  nomor_pbg text not null unique,
  fungsi text not null check (fungsi in ('hunian','usaha','campuran')),
  kdb_izin numeric not null check (kdb_izin between 0 and 100),
  tanggal_terbit date not null,
  status_aktif boolean not null default true
);

-- ---------------------------------------------------------------------------
-- Proyek, laporan, hak jawab
-- ---------------------------------------------------------------------------

create table projects (
  id text primary key,
  nama_fiktif text not null,
  kecamatan text not null,
  titik jsonb not null,               -- [lng, lat]
  tapak jsonb,                        -- GeoJSON Polygon
  luas_lahan_m2 numeric,
  pbg_id text references pbg_registry(id),
  status_kepatuhan text not null check (status_kepatuhan in ('patuh','perlu_verifikasi','indikasi_pelanggaran','indikasi_maladministrasi')),
  status_kasus text not null default 'terpantau' check (status_kasus in ('terpantau','sinyal_anomali','verifikasi_dinas','klarifikasi','selesai','ditindaklanjuti')),
  flags text[] not null default '{}',
  jarak_pantai_m numeric,             -- jarak ke garis pantai OSM (m), indikasi kasar
  hunian_lama boolean not null default false,  -- rumah lama di bantaran/pesisir: bahasa pendampingan
  alasan text[] not null default '{}',  -- kalimat izin janggal dari engine (alasanIzinJanggal)
  skor numeric not null default 0,
  sla_deadline timestamptz,
  instansi text not null default 'DPUPR Kabupaten Indramayu'
);

create table reports (
  id uuid primary key default gen_random_uuid(),
  kode_lacak text not null unique,
  titik jsonb not null,
  jenis text not null check (jenis in ('bangunan_dekat_sungai','tanpa_izin','alih_fungsi_sawah','relokasi_belum_jelas','pungutan_tidak_resmi','lainnya')),
  deskripsi text not null default '' check (char_length(deskripsi) <= 1000),
  foto_path text,                     -- path di bucket privat 'bukti'; API memberi tautan sementara
  foto_disetujui boolean not null default false,  -- foto tidak tampil publik sebelum disetujui petugas
  status text not null default 'terpantau' check (status in ('terpantau','sinyal_anomali','verifikasi_dinas','klarifikasi','selesai','ditindaklanjuti')),
  project_id text references projects(id),
  hasil_cek jsonb,                    -- ringkasan mesin empat pemeriksaan di titik laporan (HasilCekLaporan), dihitung server
  device_hash text not null,          -- privat, tidak pernah dikirim ke publik
  sla_deadline timestamptz,
  instansi text not null default 'DPUPR Kabupaten Indramayu',
  created_at timestamptz not null default now(),
  responded_at timestamptz
);
create index reports_device_created on reports (device_hash, created_at);

create table right_of_reply (
  id uuid primary key default gen_random_uuid(),
  project_id text not null references projects(id),
  peran text not null check (peran in ('dinas','pengembang','pemilik_rumah')),
  jenis_dokumen text not null check (jenis_dokumen in ('pbg_sah','bukti_hunian','kajian_drainase','surat_teguran','revisi','lainnya')),
  dokumen_path text,                  -- path di bucket privat 'dokumen'
  ringkasan text not null check (char_length(ringkasan) <= 2000),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Log audit berantai
-- hash = SHA256(prev_hash || JCS({seq, entity_type, entity_id, from_status, to_status, payload}) || ts)
-- ---------------------------------------------------------------------------

create table status_events (
  seq bigint primary key,
  entity_type text not null check (entity_type in ('project','report')),
  entity_id text not null,
  from_status text,
  to_status text not null,
  payload jsonb not null default '{}',
  ts text not null,                   -- ISO string persis seperti yang di-hash
  prev_hash text not null,
  hash text not null unique
);
create index status_events_entity on status_events (entity_type, entity_id);

create table checkpoints (
  seq bigint primary key references status_events(seq),
  head_hash text not null,
  ts text not null,
  signature text not null,
  anchor_commit_url text
);

-- Catatan keamanan: pemegang service role atau pemilik database tetap bisa mengubah baris ini.
-- Itu sengaja tidak dicegah di sini; yang dijamin adalah DETEKSI. Checkpoint bertanda tangan Ed25519
-- diterbitkan ke repo publik, jadi perubahan sebelum checkpoint terakhir terlihat saat rantai diverifikasi.

-- ---------------------------------------------------------------------------
-- View publik laporan: tanpa device_hash, foto hanya setelah disetujui petugas
-- ---------------------------------------------------------------------------

create view reports_public with (security_invoker = false) as
  select id, kode_lacak, titik, jenis, deskripsi,
         case when foto_disetujui then foto_path end as foto_path,
         status, project_id, instansi, hasil_cek, sla_deadline, created_at
  from reports;

-- ---------------------------------------------------------------------------
-- RLS: publik hanya baca. Tidak ada policy insert/update/delete untuk anon/authenticated,
-- jadi semua tulis wajib lewat service role di API route.
-- ---------------------------------------------------------------------------

alter table zoning_rules enable row level security;
alter table river_segments enable row level security;
alter table pbg_registry enable row level security;
alter table projects enable row level security;
alter table reports enable row level security;
alter table right_of_reply enable row level security;
alter table status_events enable row level security;
alter table checkpoints enable row level security;

create policy "baca publik" on zoning_rules for select using (true);
create policy "baca publik" on river_segments for select using (true);
create policy "baca publik" on pbg_registry for select using (true);
create policy "baca publik" on projects for select using (true);
create policy "baca publik" on right_of_reply for select using (true);
create policy "baca publik" on status_events for select using (true);
create policy "baca publik" on checkpoints for select using (true);
-- reports: tidak ada policy select; publik membaca lewat reports_public.

-- ---------------------------------------------------------------------------
-- Hak akses tabel ditulis lengkap: proyek Supabase baru tidak lagi memberi hak otomatis
-- (https://supabase.com/changelog/45329), jadi tanpa ini semua API gagal "permission denied".
-- ---------------------------------------------------------------------------

revoke all on zoning_rules, river_segments, pbg_registry, projects, reports, right_of_reply, status_events, checkpoints, reports_public
  from anon, authenticated;
grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete
  on zoning_rules, river_segments, pbg_registry, projects, reports, right_of_reply, status_events, checkpoints to service_role;
grant select on reports_public to service_role;
grant select
  on zoning_rules, river_segments, pbg_registry, projects, right_of_reply, status_events, checkpoints, reports_public to anon, authenticated;
-- reports sengaja tidak dibuka: memuat device_hash dan foto yang belum disetujui.

-- ---------------------------------------------------------------------------
-- Storage: foto bukti (sudah diburamkan, tanpa EXIF) dan dokumen hak jawab.
-- Keduanya privat: berkas hanya bisa dibuka lewat tautan bertanda tangan dari API.
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public) values
  ('bukti', 'bukti', false),
  ('dokumen', 'dokumen', false)
on conflict (id) do nothing;
