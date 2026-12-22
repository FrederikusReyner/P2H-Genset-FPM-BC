-- kW motor Sambarata sesuai konfirmasi site (22 Des 2026): CF-08 75 kW, CF-10 90 kW.
--  Arus motor CF-08: form kertas menulis 55 kW. Arus maks tetap 105 A sesuai form kertas.
--  Terminal motor CF-10: dokumen jalur distribusi power menulis 75 kW.
-- Hanya mengubah nilai bawaan; yang sudah diubah admin dibiarkan.
UPDATE form_items i SET spec = '75 kW · arus maks 105 A', updated_at = now()
  FROM form_sections x, form_subjects s, form_types t, sites si
 WHERE x.id = i.section_id AND s.id = x.subject_id AND t.id = s.form_type_id AND si.id = s.site_id
   AND t.code = 'ampere' AND si.code = 'SMO' AND i.text = 'CF-08 Chain Feeder'
   AND i.spec = '55 kW · arus maks 105 A';
UPDATE form_subjects s SET detail = 'CR10 · 90 kW', updated_at = now()
  FROM form_types t, sites si
 WHERE t.id = s.form_type_id AND si.id = s.site_id AND t.code = 'motor_terminal' AND si.code = 'SMO'
   AND s.name = 'CF-10' AND s.detail = 'CR10 · 75 kW';
