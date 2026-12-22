-- Laporan grounding siap cetak (evidence audit).
--  form_types.measure_photo : setiap butir ukur yang diisi wajib foto (mis. display earth tester), bukan hanya temuan
--  Grounding: data earth tester di kepala form + bagian "Pemeriksaan visual" (satu butir per titik ukur).
--  Data teknis per titik (jenis, air terminal, down conductor, elektroda bumi) disimpan di form_items.attrs.tech.
ALTER TABLE form_types ADD COLUMN IF NOT EXISTS measure_photo boolean NOT NULL DEFAULT false;

UPDATE form_types SET measure_photo = true, header_fields = '[
  {"key":"no_catatan","label":"No. laporan","type":"text","prefill":false},
  {"key":"alat","label":"Earth tester (merk / tipe)","type":"text"},
  {"key":"alat_sn","label":"Nomor seri earth tester","type":"text"},
  {"key":"kalibrasi_tgl","label":"Tanggal kalibrasi","type":"date","prefill":true},
  {"key":"kalibrasi_exp","label":"Kalibrasi berlaku sampai","type":"date","prefill":true},
  {"key":"metode","label":"Metode ukur","type":"select","options":["3 titik","Clamp"]},
  {"key":"cuaca","label":"Cuaca","type":"select","options":["Cerah","Berawan","Hujan"],"prefill":false},
  {"key":"tanah","label":"Kondisi tanah","type":"select","options":["Kering","Lembap","Basah"],"prefill":false}
]'::jsonb, updated_at = now()
 WHERE code = 'grounding';

WITH sec AS (
  INSERT INTO form_sections (form_type_id, subject_id, title, note, sort_order)
  SELECT s.form_type_id, s.id, 'Pemeriksaan visual',
         'Periksa air terminal (bila ada), down conductor, elektroda bumi, dan sambungan / klem. Bila Rusak, tulis bagian yang rusak.',
         (SELECT COALESCE(max(x.sort_order), 0) + 1 FROM form_sections x WHERE x.subject_id = s.id)
    FROM form_subjects s JOIN form_types t ON t.id = s.form_type_id
   WHERE t.code = 'grounding'
     AND EXISTS (SELECT 1 FROM form_sections x JOIN form_items i ON i.section_id = x.id WHERE x.subject_id = s.id AND i.kind = 'measure')
     AND NOT EXISTS (SELECT 1 FROM form_sections x WHERE x.subject_id = s.id AND x.title = 'Pemeriksaan visual')
  RETURNING id, form_type_id, subject_id
)
INSERT INTO form_items (form_type_id, section_id, sort_order, label, text, kind, severity, good_label, bad_label, required, needs_photo)
SELECT sec.form_type_id, sec.id, row_number() OVER (PARTITION BY sec.id ORDER BY x.sort_order, i.sort_order, i.id), i.label, i.text,
       'check', 'fix', 'Baik', 'Rusak', i.required, true
  FROM sec
  JOIN form_sections x ON x.subject_id = sec.subject_id
  JOIN form_items i ON i.section_id = x.id AND i.kind = 'measure' AND i.is_active;
