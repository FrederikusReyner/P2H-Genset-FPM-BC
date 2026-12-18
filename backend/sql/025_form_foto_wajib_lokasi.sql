-- Laporan hazard BEATS wajib berfoto, jadi setiap butir temuan form digital wajib foto
-- (termasuk butir ukur di luar batas, mis. arus motor, dan form yang sebelumnya tanpa foto: tools, metal catcher).
UPDATE form_types SET photo_required = true WHERE NOT photo_required;
UPDATE form_items SET needs_photo = true WHERE NOT needs_photo;

-- Lokasi HP saat form diisi (koordinat laporan hazard BEATS). Kosong bila HP tidak memberi lokasi.
ALTER TABLE form_records ADD COLUMN IF NOT EXISTS gps_lat      numeric(10,7);
ALTER TABLE form_records ADD COLUMN IF NOT EXISTS gps_lng      numeric(10,7);
ALTER TABLE form_records ADD COLUMN IF NOT EXISTS gps_accuracy numeric(10,1);   -- meter
ALTER TABLE form_records ADD COLUMN IF NOT EXISTS gps_at       timestamptz;
