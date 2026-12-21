-- Metal catcher / metal detector mengikuti form kertas Suaran (F-FPM-01.01 & 01.02, 18 Des 2026):
-- 4 metal tester (besi plate / siku) dengan hasil OK / NO, type test Bermuatan / Tidak, sensitivitas metal detector.
-- Butir plat lama dinonaktifkan (bukan dihapus, supaya isian lama tetap terbaca).
-- Unit Suaran (CV-12, 14, 15, 47, 49) ditambahkan saat server hidup (bootstrap, _upgrade_metal_srn_2026_12).
UPDATE form_types SET
  name = 'Pengujian Metal Catcher / Metal Detector',
  description = 'Uji fungsi metal catcher (tester ditarik) dan metal detector (tester terdeteksi) dengan besi plate / siku.',
  verifier_label = 'Electric / CPP Sub Section Head',
  doc_no = COALESCE(doc_no, 'F-FPM-01.02'),
  header_fields = '[{"key":"type_test","label":"Type test","type":"select","options":["Bermuatan","Tidak bermuatan"]},
                    {"key":"sensitivitas","label":"Sensitivitas (metal detector)","type":"text"},
                    {"key":"operator_cpp","label":"Operator CPP","type":"text"}]'::jsonb,
  updated_at = now()
 WHERE code = 'metal_catcher' AND name = 'Pengujian Metal Catcher';

UPDATE form_sections s SET title = 'Metal tester',
  note = 'OK = metal tester ditarik (metal catcher) / terdeteksi (metal detector). NO = tidak ditarik / tidak terdeteksi.'
  FROM form_types t
 WHERE t.id = s.form_type_id AND t.code = 'metal_catcher' AND s.subject_id IS NULL AND s.title = 'Metal yang dites';

UPDATE form_items i SET is_active = false
  FROM form_sections s, form_types t
 WHERE s.id = i.section_id AND t.id = s.form_type_id AND t.code = 'metal_catcher' AND s.title = 'Metal tester'
   AND s.subject_id IS NULL AND i.text LIKE 'Plate 3 mm x %';

INSERT INTO form_items (form_type_id, section_id, sort_order, label, text, kind, severity, good_label, bad_label, required, needs_photo)
SELECT s.form_type_id, s.id, 100 + v.n, v.n::text, v.text, 'check', 'fix', 'OK', 'NO', true, true
  FROM form_sections s
  JOIN form_types t ON t.id = s.form_type_id AND t.code = 'metal_catcher'
  CROSS JOIN (VALUES (1, 'Besi Plate 3 x 100 x 100 mm'), (2, 'Besi Plate 3 x 100 x 200 mm'),
                     (3, 'Besi Siku 5 x 80 mm'), (4, 'Besi Siku 3 x 200 mm')) AS v(n, text)
 WHERE s.subject_id IS NULL AND s.title = 'Metal tester'
   AND NOT EXISTS (SELECT 1 FROM form_items x WHERE x.section_id = s.id AND x.text = v.text);
