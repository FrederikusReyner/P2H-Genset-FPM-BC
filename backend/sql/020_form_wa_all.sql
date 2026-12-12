-- Kabar ke grup WhatsApp untuk SETIAP isian form (termasuk yang semua baik), bukan hanya bila ada temuan.
-- Cocok untuk form yang jarang diisi (mis. jembatan timbang, seminggu sekali), jadi grup tidak ramai.
-- Bawaan mati; jembatan timbang dinyalakan. Admin bisa mengubahnya per form di Kelola.
ALTER TABLE form_types ADD COLUMN IF NOT EXISTS wa_all boolean NOT NULL DEFAULT false;
UPDATE form_types SET wa_all = true WHERE code = 'weighbridge';
