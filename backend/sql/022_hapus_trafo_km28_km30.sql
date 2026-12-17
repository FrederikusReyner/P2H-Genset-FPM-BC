-- Trafo "KM-28" dan "KM-30" (Suaran) diganti daftar trafo dari dokumen jalur distribusi power.
-- Yang belum pernah diisi dihapus. Yang sudah punya isian dinonaktifkan saja (tidak tampil lagi untuk diisi),
-- supaya riwayat pemeriksaannya tidak ikut terhapus.
UPDATE form_subjects s SET is_active = false, updated_at = now()
  FROM form_types t
 WHERE t.id = s.form_type_id AND t.code = 'trafo' AND s.name IN ('KM-28', 'KM-30')
   AND EXISTS (SELECT 1 FROM form_records r WHERE r.subject_id = s.id);
DELETE FROM form_subjects s
 USING form_types t
 WHERE t.id = s.form_type_id AND t.code = 'trafo' AND s.name IN ('KM-28', 'KM-30')
   AND NOT EXISTS (SELECT 1 FROM form_records r WHERE r.subject_id = s.id);
