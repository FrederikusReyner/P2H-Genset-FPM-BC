-- Tautan surat genset (PDF di Google Drive): SKO dan SLO. Diisi admin di Unit genset > Ubah data unit,
-- ditampilkan di detail unit dan di form P2H supaya teknisi / pengawas bisa membuka suratnya.
ALTER TABLE units
  ADD COLUMN IF NOT EXISTS sko_url text,
  ADD COLUMN IF NOT EXISTS slo_url text;
