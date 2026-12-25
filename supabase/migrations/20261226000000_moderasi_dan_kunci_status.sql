-- 1. Teks laporan dan dokumen hak jawab tidak tampil publik sebelum diperiksa (sama seperti foto).
-- 2. terapkan_event mengunci baris dan menolak bila status sudah berubah, supaya dua petugas yang menekan
--    tombol bersamaan tidak menghasilkan dua entri log untuk perubahan yang sama.
-- Aman dijalankan selagi kode lama masih tayang. Jalankan satu kali, SEBELUM kode baru masuk ke main.

begin;

-- 1. Moderasi ------------------------------------------------------------------
alter table reports add column deskripsi_disetujui boolean not null default false;
alter table right_of_reply add column dokumen_disetujui boolean not null default false;

-- Laporan contoh ditulis tim, jadi langsung disetujui (tidak berefek di database yang masih kosong)
update reports set deskripsi_disetujui = true
  where kode_lacak in ('IM-A7K2-3B8M', 'IM-C9N4-5D2P', 'IM-E4R6-7F3Q', 'IM-H2T8-9G5S');

create or replace view reports_public with (security_invoker = false) as
  select id, kode_lacak, titik, jenis,
         case when deskripsi_disetujui then deskripsi else '' end as deskripsi,
         case when foto_disetujui then foto_path end as foto_path,
         status, project_id, instansi, hasil_cek, sla_deadline, created_at,
         (deskripsi <> '' and not deskripsi_disetujui) as deskripsi_menunggu
  from reports;

-- 2. Event + perubahan status atomik, dengan pemeriksaan status asal -------------------
-- PT409: PostgREST meneruskannya sebagai HTTP 409.
create or replace function terapkan_event(p_event jsonb, p_patch jsonb default '{}'::jsonb)
returns void
language plpgsql
as $$
declare
  v_type text := p_event->>'entity_type';
  v_id text := p_event->>'entity_id';
  v_kini text;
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
    select status into v_kini from reports where id = v_id::uuid for update;
  else
    select status_kasus into v_kini from projects where id = v_id for update;
  end if;
  if not found then
    raise exception 'entitas % % tidak ditemukan', v_type, v_id;
  end if;
  if v_kini is distinct from p_event->>'from_status' then
    raise exception 'status % % sudah berubah menjadi %', v_type, v_id, v_kini using errcode = 'PT409';
  end if;

  if v_type = 'report' then
    update reports set
      status              = coalesce(p_patch->>'status', status),
      sla_deadline        = case when p_patch ? 'sla_deadline' then (p_patch->>'sla_deadline')::timestamptz else sla_deadline end,
      responded_at        = case when p_patch ? 'responded_at' then (p_patch->>'responded_at')::timestamptz else responded_at end,
      foto_path           = case when p_patch ? 'foto_path' then p_patch->>'foto_path' else foto_path end,
      foto_disetujui      = case when p_patch ? 'foto_disetujui' then (p_patch->>'foto_disetujui')::boolean else foto_disetujui end,
      deskripsi           = coalesce(p_patch->>'deskripsi', deskripsi),
      deskripsi_disetujui = case when p_patch ? 'deskripsi_disetujui' then (p_patch->>'deskripsi_disetujui')::boolean else deskripsi_disetujui end
    where id = v_id::uuid;
  else
    update projects set
      status_kasus = coalesce(p_patch->>'status_kasus', status_kasus),
      sla_deadline = case when p_patch ? 'sla_deadline' then (p_patch->>'sla_deadline')::timestamptz else sla_deadline end
    where id = v_id;
  end if;
end;
$$;

revoke execute on function terapkan_event(jsonb, jsonb) from public, anon, authenticated;
grant execute on function terapkan_event(jsonb, jsonb) to service_role;

commit;
