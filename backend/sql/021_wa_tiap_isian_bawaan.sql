-- "Kirim setiap isian baru ke grup WhatsApp" menjadi bawaan untuk semua form yang tidak diisi per shift / harian
-- (mingguan, dua mingguan, bulanan, kuartal, semester, sesuai kebutuhan): isiannya jarang, jadi grup tidak ramai.
-- Form per shift / harian tetap hanya mengabarkan temuan. Admin tetap bisa mengubahnya per form di Kelola.
UPDATE form_types SET wa_all = true WHERE period NOT IN ('shift', 'day');
