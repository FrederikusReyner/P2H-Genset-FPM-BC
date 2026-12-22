-- Form Sambarata dari form kertas (safety device, metal catcher, arus motor, grounding). Objek barunya ditambahkan
-- saat server hidup (bootstrap, _upgrade_smo_2026_12_*).
-- own_only: objek hanya memakai daftar butirnya sendiri, daftar umum jenis form itu tidak ditampilkan
-- (ukuran metal tester Sambarata beda dengan daftar umum).
ALTER TABLE form_subjects ADD COLUMN IF NOT EXISTS own_only boolean NOT NULL DEFAULT false;

-- Arus motor: objek "Sambarata" (daftar motor tanpa arus maks) diganti per lokasi: BLC, CR-08, CR-10.
-- Yang belum pernah diisi dihapus, yang sudah punya isian dinonaktifkan (riwayat tetap ada).
UPDATE form_subjects s SET is_active = false, updated_at = now()
  FROM form_types t, sites si
 WHERE t.id = s.form_type_id AND t.code = 'ampere' AND si.id = s.site_id AND si.code = 'SMO' AND s.name = 'Sambarata'
   AND EXISTS (SELECT 1 FROM form_records r WHERE r.subject_id = s.id);
DELETE FROM form_subjects s
 USING form_types t, sites si
 WHERE t.id = s.form_type_id AND t.code = 'ampere' AND si.id = s.site_id AND si.code = 'SMO' AND s.name = 'Sambarata'
   AND NOT EXISTS (SELECT 1 FROM form_records r WHERE r.subject_id = s.id);
