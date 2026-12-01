-- Form tools & equipment: data alat per butir supaya admin bisa menambah alat sendiri dari aplikasi
-- (Kelola > Tambah alat / Tempel dari Excel).
--  form_types.item_layout : 'tools' = butir berupa alat (nama, model / type / P/N, merek, jumlah, satuan); 'default' = butir cek biasa
--  form_items.attrs       : {model, brand, qty, qty_unit, note} untuk butir alat. Kolom spec tetap dipakai untuk tampilan
--                           (disusun otomatis: "model · merek · jumlah satuan · keterangan").
ALTER TABLE form_types ADD COLUMN IF NOT EXISTS item_layout text NOT NULL DEFAULT 'default';
ALTER TABLE form_types DROP CONSTRAINT IF EXISTS form_types_item_layout_check;
ALTER TABLE form_types ADD CONSTRAINT form_types_item_layout_check CHECK (item_layout IN ('default', 'tools'));
UPDATE form_types SET item_layout = 'tools' WHERE code = 'tools_monthly';

ALTER TABLE form_items ADD COLUMN IF NOT EXISTS attrs jsonb;
