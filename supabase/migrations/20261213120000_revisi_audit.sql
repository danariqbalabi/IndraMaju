-- Revisi hasil audit backend (13 Des 2026).
-- 1. Foto laporan disembunyikan dari publik sampai disetujui Dinas (moderasi manual).
-- 2. Tabel rate limit tulis per IP (hash bergaram, bukan IP mentah).
-- 3. Fungsi terapkan_event: tambah event ke rantai hash DAN ubah status dalam satu transaksi,
--    supaya status tidak pernah berubah tanpa tercatat di log (atau sebaliknya).

-- 1. Moderasi foto ---------------------------------------------------------------
alter table reports add column if not exists foto_disetujui boolean not null default false;

create or replace view reports_public with (security_invoker = false) as
  select id, kode_lacak, titik, jenis, deskripsi,
         case when foto_disetujui then foto_url end as foto_url,
         status, project_id, sla_deadline, created_at
  from reports;
grant select on reports_public to anon, authenticated;

-- 2. Rate limit ----------------------------------------------------------------
create table if not exists rate_hits (
  id bigserial primary key,
  kunci text not null,                -- SHA-256(salt || IP)
  aksi text not null,
  created_at timestamptz not null default now()
);
create index if not exists rate_hits_kunci on rate_hits (kunci, aksi, created_at);
alter table rate_hits enable row level security;  -- tanpa policy: hanya service role

-- 3. Event + perubahan status atomik --------------------------------------------
-- p_event: StatusEvent lengkap (seq, prev_hash, hash dihitung di server dengan JCS).
-- p_patch: kolom yang diubah pada entitas (boleh {} untuk event saja).
-- Bila seq bentrok (penulis lain lebih dulu), unique violation 23505 membatalkan semuanya
-- dan server mengulang dengan kepala rantai terbaru.
create or replace function terapkan_event(p_event jsonb, p_patch jsonb default '{}'::jsonb)
returns void
language plpgsql
as $$
declare
  v_type text := p_event->>'entity_type';
  v_id text := p_event->>'entity_id';
begin
  insert into status_events (seq, entity_type, entity_id, from_status, to_status, payload, ts, prev_hash, hash)
  values (
    (p_event->>'seq')::bigint, v_type, v_id, p_event->>'from_status', p_event->>'to_status',
    coalesce(p_event->'payload', '{}'::jsonb), p_event->>'ts', p_event->>'prev_hash', p_event->>'hash'
  );

  if p_patch = '{}'::jsonb then
    return;
  end if;

  if v_type = 'report' then
    update reports set
      status         = coalesce(p_patch->>'status', status),
      sla_deadline   = case when p_patch ? 'sla_deadline' then (p_patch->>'sla_deadline')::timestamptz else sla_deadline end,
      responded_at   = case when p_patch ? 'responded_at' then (p_patch->>'responded_at')::timestamptz else responded_at end,
      foto_url       = case when p_patch ? 'foto_url' then p_patch->>'foto_url' else foto_url end,
      foto_disetujui = case when p_patch ? 'foto_disetujui' then (p_patch->>'foto_disetujui')::boolean else foto_disetujui end
    where id = v_id::uuid;
  elsif v_type = 'project' then
    update projects set
      status_kasus = coalesce(p_patch->>'status_kasus', status_kasus),
      sla_deadline = case when p_patch ? 'sla_deadline' then (p_patch->>'sla_deadline')::timestamptz else sla_deadline end
    where id = v_id;
  end if;

  if not found then
    raise exception 'entitas % % tidak ditemukan', v_type, v_id;
  end if;
end;
$$;

-- Fungsi bisa memalsukan log bila dipanggil publik: hanya service role.
revoke execute on function terapkan_event(jsonb, jsonb) from public, anon, authenticated;
grant execute on function terapkan_event(jsonb, jsonb) to service_role;
