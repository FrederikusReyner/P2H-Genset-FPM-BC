-- Kirim temuan ke BEATS sebagai laporan Hazard, sesudah isian diverifikasi pengawas:
--  - P2H Genset: butir kode A / AA;
--  - form digital (safety device, trafo, panel, ...): butir temuan STOP / perlu diperbaiki.

-- Lokasi HP saat P2H diisi (untuk koordinat laporan hazard). Kosong bila HP tidak memberi lokasi.
ALTER TABLE p2h_forms ADD COLUMN IF NOT EXISTS gps_lat      numeric(10,7);
ALTER TABLE p2h_forms ADD COLUMN IF NOT EXISTS gps_lng      numeric(10,7);
ALTER TABLE p2h_forms ADD COLUMN IF NOT EXISTS gps_accuracy numeric(10,1);   -- meter
ALTER TABLE p2h_forms ADD COLUMN IF NOT EXISTS gps_at       timestamptz;

-- ID karyawan dan ID perusahaan orang ini di BEATS (bukan No SID). Kosong = pakai nilai cadangan di Pengaturan.
ALTER TABLE users ADD COLUMN IF NOT EXISTS beats_employee_id bigint;
ALTER TABLE users ADD COLUMN IF NOT EXISTS beats_company_id  bigint;

-- Satu baris per butir temuan: status pengirimannya ke BEATS.
--  pending : menunggu dikirim (atau dicoba ulang)
--  sent    : diterima BEATS
--  failed  : ditolak / gagal berulang kali, perlu dicek admin
--  skipped : tidak dikirim karena kiriman ke BEATS sedang dimatikan saat diverifikasi (bisa dikirim manual)
-- Sumbernya salah satu: butir P2H Genset (answer_id + form_id) atau butir form digital (form_answer_id + form_record_id).
CREATE TABLE IF NOT EXISTS beats_hazard_reports (
  id             bigserial PRIMARY KEY,
  answer_id      bigint UNIQUE REFERENCES p2h_answers(id) ON DELETE CASCADE,
  form_id        bigint REFERENCES p2h_forms(id) ON DELETE CASCADE,
  form_answer_id bigint UNIQUE REFERENCES form_answers(id) ON DELETE CASCADE,
  form_record_id bigint REFERENCES form_records(id) ON DELETE CASCADE,
  status         text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','sent','failed','skipped')),
  attempts       int NOT NULL DEFAULT 0,
  last_error     text,
  hazard_ref     text,                 -- nomor laporan dari balasan BEATS (bila ada)
  response       text,                 -- potongan balasan BEATS terakhir, untuk dicek admin
  next_try_at    timestamptz NOT NULL DEFAULT now(),
  sent_at        timestamptz,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT beats_hazard_one_source CHECK (
    (answer_id IS NOT NULL AND form_id IS NOT NULL AND form_answer_id IS NULL AND form_record_id IS NULL)
    OR (answer_id IS NULL AND form_id IS NULL AND form_answer_id IS NOT NULL AND form_record_id IS NOT NULL)
  )
);
CREATE INDEX IF NOT EXISTS beats_hazard_due_idx ON beats_hazard_reports (next_try_at) WHERE status = 'pending';
CREATE INDEX IF NOT EXISTS beats_hazard_form_idx ON beats_hazard_reports (form_id);
CREATE INDEX IF NOT EXISTS beats_hazard_record_idx ON beats_hazard_reports (form_record_id);
