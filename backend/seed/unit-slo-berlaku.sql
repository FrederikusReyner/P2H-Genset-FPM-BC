-- Isi awal "SLO berlaku sampai", diambil dari nama file SLO di Google Drive (folder "IUPTLS & SLO Genset 2026"),
-- mis. "GE-P-28 31.10.2023 - 31.10.2028.pdf" -> 2028-10-31.
-- Dijalankan sekali oleh server (src/bootstrap.js) sesudah data unit ada. Hanya mengisi yang masih kosong,
-- jadi tanggal yang sudah diubah admin tidak ditimpa.
UPDATE units u SET slo_expiry = v.d::date
  FROM (VALUES
    -- Suaran
    ('BC-GE-P-28', '2028-10-31'),   -- GE-P-28 31.10.2023 - 31.10.2028
    ('BC-GE-P-31', '2028-10-31'),   -- GE-P-31 31.10.2023 - 31.10.2028
    ('BC-GE-P-38', '2028-06-06'),   -- GE-P-38 6.6.2023 - 6.6.2028
    -- Binungan
    ('BC-GE-P-29', '2028-08-17'),   -- GE-P-29 SLO 2023.08.17 - 2028.08.17
    ('BC-GE-P-32', '2026-01-27'),   -- GE-P-32 SLO 2021.01.13-2026.1.27
    ('BC-GE-P-34', '2026-01-27'),   -- GE-P-34 SLO 2021.01.13-2026.1.27
    ('BC-GE-P-36', '2027-07-27'),   -- GE-P-36 SLO 2022.7.27-2027.7.27
    ('BC-GE-P-37', '2027-07-27'),   -- GE-P-37 SLO 2022.7.27-2027.7.27
    ('BIB-GE-P-01', '2027-07-27'),  -- BIB-GE-P-01 SLO 2022.7.27-2027.7.27
    -- Lati
    ('BC-GE-P-08', '2026-01-27'),   -- GE-P-08 SLO 2021.01.13-2026.1.27
    ('BC-GE-P-09', '2028-09-29'),   -- GE-P-09 SLO 2023.03.18-2028.09.29
    ('BC-GE-P-18', '2026-01-27'),   -- GE-P-18 SLO 2021.01.13-2026.1.27
    ('BC-GE-P-21', '2028-11-18'),   -- GE-P-21 SLO 2023.11.18 - 2028.11.18
    ('BC-GE-P-33', '2026-01-27'),   -- GE-P-33 SLO 2021.01.13-2026.1.27
    ('BIB-GE-P-02', '2027-07-27'),  -- BIB-GE-P-02 SLO 2022.7.27-2027.7.27
    -- Sambarata
    ('BC-GE-P-03', '2028-09-29'),   -- GE-P-03 SLO 2023.03.16-2028.09.29
    ('BC-GE-P-05', '2028-11-18'),   -- GE-P-05 SLO 2023.11.18 - 2028.11.18
    ('BC-GE-P-35', '2026-01-27'),   -- GE-P-35 SLO 2021.01.13-2026.1.27
    ('BIB-GE-P-03', '2027-07-27')   -- BIB-GE-P-03 SLO 2022.7.27-2027.7.27
  ) AS v(code, d)
 WHERE u.code = v.code AND u.slo_expiry IS NULL;
