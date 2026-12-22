-- Penulisan form diseragamkan: periode tidak ditulis lagi di judul / deskripsi (sudah ada di label periode, dan bisa
-- diubah admin di Kelola), dan istilah yang biasa dipakai dalam bahasa Inggris tidak diterjemahkan.
-- Judul hanya diganti bila masih judul bawaan. Deskripsi tidak bisa diubah dari aplikasi, jadi selalu diganti.
UPDATE form_types t SET description = v.description, name = CASE WHEN t.name = v.old_name THEN v.name ELSE t.name END, updated_at = now()
  FROM (VALUES
    ('tools_monthly', 'Inspeksi Tools & Equipment', 'Pemeriksaan Tools & Equipment', 'Pemeriksaan kondisi tools dan equipment electric.'),
    ('ampere', 'Pengukuran Arus Motor', 'Pengukuran Arus Motor', 'Pengukuran arus R / S / T motor conveyor, crusher, sampler, dan pompa saat no load dan load.'),
    ('safety_device', 'Pengecekan Mingguan Electric Safety Device', 'Pemeriksaan Electric Safety Device', 'Pemeriksaan fungsi safety device conveyor dan crusher per area.'),
    ('metal_catcher', 'Pengujian Metal Catcher / Metal Detector', 'Pengujian Metal Catcher / Metal Detector', 'Pengujian metal catcher dan metal detector dengan metal tester.'),
    ('grounding', 'Pengukuran Pentanahan (Grounding) Penyalur Petir', 'Pengukuran Grounding Penyalur Petir', 'Pengukuran grounding resistance dan pemeriksaan visual penyalur petir.'),
    ('weighbridge', 'Form Pemeriksaan Jembatan Timbang', 'Pemeriksaan Jembatan Timbang', 'Pemeriksaan jembatan timbang, load cell, modul SSC, dan control room.'),
    ('trafo', 'Pemeriksaan Transformator', 'Pemeriksaan Trafo', 'Pemeriksaan tegangan, load, oil, bushing, dan kebersihan trafo, termasuk megger dan grounding tahunan.'),
    ('oil_trap', 'Checklist Pemeriksaan Oil Trap', 'Pemeriksaan Oil Trap', 'Pemeriksaan bak dan saluran oil trap.'),
    ('panel', 'Form Pemeriksaan Panel Room', 'Pemeriksaan Panel Room / MCC', 'Pemeriksaan pendingin, kebersihan, APAR, wiring diagram, koneksi, dan kabel panel room / MCC.'),
    ('lcs', 'Form Pemeriksaan Box Local Control', 'Pemeriksaan Box Local Control (LCS)', 'Pemeriksaan selector switch, lampu indikasi, koneksi, dan kabel box local control panel pompa.'),
    ('motor_terminal', 'Pemeriksaan Motor Listrik (Koneksi Terminal)', 'Pemeriksaan Terminal Motor', 'Pemeriksaan koneksi terminal dan fisik motor, termasuk insulation resistance, winding resistance, dan no load test.')
  ) AS v(code, old_name, name, description)
 WHERE t.code = v.code;
UPDATE form_types SET verifier_label = 'Supervisor Electric' WHERE code = 'trafo' AND verifier_label = 'Spv Electric';

-- Arus motor: Kosongan / Muatan -> No Load / Load (kode kolomnya tetap, jadi isian lama tetap terbaca)
UPDATE form_items SET fields = replace(replace(fields::text, '"Kosongan ', '"No Load '), '"Muatan ', '"Load ')::jsonb, updated_at = now()
 WHERE fields::text LIKE '%"k_r"%' AND fields::text LIKE '%"Kosongan %';

-- Terminal motor
UPDATE form_sections x SET title = v.baru
  FROM form_types t, (VALUES ('Uji tahanan isolasi', 'Insulation resistance test'), ('Uji tahanan belitan', 'Winding resistance test'), ('Uji tanpa beban', 'No load test')) AS v(lama, baru)
 WHERE t.id = x.form_type_id AND t.code = 'motor_terminal' AND x.title = v.lama;
UPDATE form_items i SET text = v.baru, updated_at = now()
  FROM form_types t, (VALUES ('Tahanan isolasi', 'Insulation resistance'), ('Tahanan belitan', 'Winding resistance')) AS v(lama, baru)
 WHERE t.id = i.form_type_id AND t.code = 'motor_terminal' AND i.text = v.lama;
