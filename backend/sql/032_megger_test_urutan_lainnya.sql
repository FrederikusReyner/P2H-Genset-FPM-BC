-- Form "Terminal Motor" menjadi "Megger Test" (nama yang sudah diubah admin tidak ditimpa).
UPDATE form_types SET
  short_name = CASE WHEN short_name = 'Terminal Motor' THEN 'Megger Test' ELSE short_name END,
  name = CASE WHEN name = 'Pemeriksaan Terminal Motor' THEN 'Pengujian Megger dan Pemeriksaan Terminal Motor' ELSE name END,
  description = 'Pengujian insulation resistance (megger), winding resistance, dan no load test motor, termasuk pemeriksaan terminal dan fisik.',
  updated_at = now()
 WHERE code = 'motor_terminal';

-- Urutan form di layar Pilih form (P2H Genset selalu pertama).
UPDATE form_types t SET sort_order = v.n
  FROM (VALUES ('ampere', 1), ('grounding', 2), ('motor_terminal', 3), ('safety_device', 4), ('metal_catcher', 5), ('weighbridge', 6),
               ('trafo', 7), ('panel', 8), ('lcs', 9), ('tools_monthly', 10), ('oil_trap', 11)) AS v(code, n)
 WHERE t.code = v.code;

-- Jembatan timbang: bagian "Lainnya" untuk deviasi yang itemnya belum ada di daftar.
WITH sec AS (
  INSERT INTO form_sections (form_type_id, subject_id, title, note, sort_order)
  SELECT t.id, NULL, 'Lainnya', 'Untuk deviasi yang itemnya tidak ada di atas. Pilih Ada, lalu tulis deviasinya di catatan dan lampirkan foto.',
         (SELECT COALESCE(max(x.sort_order), 0) + 1 FROM form_sections x WHERE x.form_type_id = t.id AND x.subject_id IS NULL)
    FROM form_types t
   WHERE t.code = 'weighbridge'
     AND NOT EXISTS (SELECT 1 FROM form_sections x WHERE x.form_type_id = t.id AND x.subject_id IS NULL AND x.title = 'Lainnya')
  RETURNING id, form_type_id
)
INSERT INTO form_items (form_type_id, section_id, sort_order, label, text, kind, severity, good_label, bad_label, required, needs_photo)
SELECT sec.form_type_id, sec.id, v.n, v.n::text, 'Deviasi lain ' || v.n, 'check', 'fix', 'Tidak ada', 'Ada', v.n = 1, true
  FROM sec CROSS JOIN (VALUES (1), (2), (3)) AS v(n);
