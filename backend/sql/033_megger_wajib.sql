-- Form Megger Test: bagian insulation resistance jadi yang pertama, hasil fasa ke ground wajib diisi.
-- Antar fasa dipisah dan boleh dilewati: bila koneksi star / delta tidak dilepas, hasilnya mendekati 0 dan bukan kerusakan.
-- Isian lama tidak berubah (teks dan nilainya sudah tersalin di tiap isian).
INSERT INTO form_items (form_type_id, section_id, sort_order, label, text, kind, severity, good_label, bad_label, fields, unit, min_value, max_value, required, needs_photo)
SELECT i.form_type_id, i.section_id, (SELECT max(y.sort_order) + 1 FROM form_items y WHERE y.section_id = i.section_id), '2',
       'Insulation resistance antar fasa', i.kind, i.severity, i.good_label, i.bad_label,
       '[{"key":"uv","label":"U - V"},{"key":"uw","label":"U - W"},{"key":"vw","label":"V - W"}]'::jsonb,
       i.unit, i.min_value, i.max_value, false, i.needs_photo
  FROM form_items i JOIN form_types t ON t.id = i.form_type_id
 WHERE t.code = 'motor_terminal' AND i.text = 'Insulation resistance' AND i.fields::text LIKE '%"uv"%';
UPDATE form_items i SET text = 'Insulation resistance fasa ke ground', required = true, is_active = true, updated_at = now(),
       fields = '[{"key":"ug","label":"U - G"},{"key":"vg","label":"V - G"},{"key":"wg","label":"W - G"}]'::jsonb
  FROM form_types t
 WHERE t.id = i.form_type_id AND t.code = 'motor_terminal' AND i.text = 'Insulation resistance' AND i.fields::text LIKE '%"uv"%';
UPDATE form_sections x SET note = 'Standar minimal 1 MOhm. Antar fasa diukur hanya bila koneksi star / delta dilepas.',
       sort_order = (SELECT min(y.sort_order) - 1 FROM form_sections y WHERE y.form_type_id = x.form_type_id AND y.subject_id IS NULL AND y.id <> x.id)
  FROM form_types t
 WHERE t.id = x.form_type_id AND t.code = 'motor_terminal' AND x.subject_id IS NULL AND x.title = 'Insulation resistance test';
