-- Masa berlaku SLO per genset (diisi admin; isi awal dari nama file SLO di Google Drive, lihat seed/unit-slo-berlaku.sql).
-- Status di aplikasi: berlaku / perlu pembaruan (3 bulan terakhir) / expired.
ALTER TABLE units ADD COLUMN IF NOT EXISTS slo_expiry date;
