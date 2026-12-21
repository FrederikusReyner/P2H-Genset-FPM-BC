-- Safety Device: objek per area (Inloading 1, Outloading 1, Inloading 3, BLC, Outloading 3 di Suaran;
-- BLC, Crusher 14, Crusher 02, OLC di Gurimbang), tiap conveyor jadi bagian di dalamnya.
-- Objek lama per conveyor di Suaran: yang belum pernah diisi dihapus, yang sudah punya isian dinonaktifkan
-- (riwayat tetap ada). Kelompok area baru ditambahkan saat server hidup (bootstrap, _upgrade_safety_area_2026_12).
UPDATE form_types SET subject_label = 'Area', updated_at = now()
 WHERE code = 'safety_device' AND subject_label = 'Conveyor';
UPDATE form_subjects s SET is_active = false, updated_at = now()
  FROM form_types t, sites si
 WHERE t.id = s.form_type_id AND t.code = 'safety_device' AND si.id = s.site_id AND si.code = 'SRN'
   AND s.name IN ('CV-10', 'CV-11', 'CV-12', 'CV-13', 'CV-14', 'CV-15', 'CV-18', 'CV-19')
   AND EXISTS (SELECT 1 FROM form_records r WHERE r.subject_id = s.id);
DELETE FROM form_subjects s
 USING form_types t, sites si
 WHERE t.id = s.form_type_id AND t.code = 'safety_device' AND si.id = s.site_id AND si.code = 'SRN'
   AND s.name IN ('CV-10', 'CV-11', 'CV-12', 'CV-13', 'CV-14', 'CV-15', 'CV-18', 'CV-19')
   AND NOT EXISTS (SELECT 1 FROM form_records r WHERE r.subject_id = s.id);
