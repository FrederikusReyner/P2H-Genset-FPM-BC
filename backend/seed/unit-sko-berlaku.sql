-- "SKO berlaku sampai" dibaca dari isi PDF SKO di Google Drive (folder "1. SKO"), baris "TGL EXPIRED SKO" pada surat
-- dengan NOMOR LAMBUNG yang sama. Surat adalah sumber yang sah, jadi tanggal SKO lama dari impor PMMR (ada yang keliru,
-- mis. BC-GE-P-40 tercatat 2035) diganti. Dijalankan sekali oleh server (src/bootstrap.js); perubahan admin sesudahnya
-- tidak ditimpa.
-- Catatan: 45.pdf adalah SKO BC-GE-P-45 (terbit 30 Sep 2026, berlaku s.d. 30 Sep 2027) yang belum terdaftar sebagai genset.
UPDATE units u SET sko_expiry = v.d::date
  FROM (VALUES
    -- Suaran (terbit 16 Sep 2026)
    ('BC-GE-P-28', '2027-09-16'),
    ('BC-GE-P-31', '2027-09-16'),
    ('BC-GE-P-38', '2027-09-16'),
    ('BC-GE-P-41', '2027-09-16'),
    ('BC-GE-P-42', '2027-09-16'),
    ('BC-GE-P-43', '2027-09-16'),
    -- Binungan (terbit 15 Sep 2026)
    ('BC-GE-P-32', '2027-09-15'),
    ('BC-GE-P-34', '2027-09-15'),
    ('BC-GE-P-36', '2027-09-15'),
    -- Gurimbang
    ('BC-GE-P-39', '2027-10-12'),
    ('BC-GE-P-40', '2027-10-11'),
    ('BC-GE-P-44', '2027-10-12'),
    -- Lati
    ('BC-GE-P-02', '2027-09-21'),
    ('BC-GE-P-09', '2027-09-22'),
    ('BC-GE-P-18', '2027-09-23'),
    ('BC-GE-P-21', '2027-09-23'),
    -- Sambarata
    ('BC-GE-P-35', '2027-09-30')
  ) AS v(code, d)
 WHERE u.code = v.code;
