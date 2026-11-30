-- Isi awal tautan surat genset dari Google Drive (folder "1. SKO" dan "IUPTLS & SLO Genset 2026"), dicocokkan dari nama file:
--   SKO: BC-GE-P-xx.pdf / P-xx.pdf / xx.pdf per folder site;  SLO: GE-P-xx <masa berlaku>.pdf per folder site.
-- Dijalankan sekali oleh server (src/bootstrap.js, seedUnitDocs) sesudah data unit ada. Hanya mengisi yang masih kosong,
-- jadi tautan yang sudah diubah admin tidak ditimpa.
-- Belum ada pasangannya (tidak diisi): SKO "45.pdf" (Sambarata; tidak ada BC-GE-P-45), SLO GE-P-07 / GE-P-27 / GE-P-30 (Suaran),
-- dan SLO "Genset Unit 1 / Unit 2 Add Crusher GMO" (Gurimbang; tidak jelas unit mana). Isi lewat Unit genset > Ubah data unit.

UPDATE units u SET sko_url = v.url
  FROM (VALUES
    -- Suaran
    ('BC-GE-P-28', 'https://drive.google.com/file/d/1wRlPdv-AW3G10XJbm5vGmSHNFHdAC4F0/view'),
    ('BC-GE-P-31', 'https://drive.google.com/file/d/1HQAcYBabP6P_40SkgoNuirH74d_BdvhG/view'),
    ('BC-GE-P-38', 'https://drive.google.com/file/d/1C2l9vSUJpZg10y9qonZCz9rqqYsotBuF/view'),
    ('BC-GE-P-41', 'https://drive.google.com/file/d/14wd3I7hdUH1jw-EChty13O6noUJwsrO6/view'),
    ('BC-GE-P-42', 'https://drive.google.com/file/d/16Wo94WSpQouQLR08EpPkdgou-2ZipCtf/view'),
    ('BC-GE-P-43', 'https://drive.google.com/file/d/1fNKWVjF40-ioPploZYk_QfV3Q7MhdueR/view'),
    -- Binungan
    ('BC-GE-P-32', 'https://drive.google.com/file/d/1a8jX947Ew015SsAgbcswCO1fqE7rZNlE/view'),
    ('BC-GE-P-34', 'https://drive.google.com/file/d/12DfzGg3eBW_Vt0j2IxxjijIffa2RirB4/view'),
    ('BC-GE-P-36', 'https://drive.google.com/file/d/1aL4v_zfgqSBewRh-yH5uk3pzQ8kcYNZB/view'),
    -- Gurimbang (BC-GE-P-44 tercatat di Sambarata, tetapi file SKO-nya ada di folder Gurimbang)
    ('BC-GE-P-39', 'https://drive.google.com/file/d/1ZTRHtxA-94KRppNgS4Vpx4FxLIQ5WlO1/view'),
    ('BC-GE-P-40', 'https://drive.google.com/file/d/1q-qoGMhom5Hl2pOPax8ViEMZOuj0lJ13/view'),
    ('BC-GE-P-44', 'https://drive.google.com/file/d/1VOcI9DiS4mgxJn2lXvjWltWXYIRbP8Uz/view'),
    -- Lati (file "P-xx.pdf")
    ('BC-GE-P-02', 'https://drive.google.com/file/d/11sSFibSJP-tm_B6VhjbilhDTYw01j1tx/view'),
    ('BC-GE-P-09', 'https://drive.google.com/file/d/1mWELbKqmzjHrUBbqTokbkGxIQhVNdV06/view'),
    ('BC-GE-P-18', 'https://drive.google.com/file/d/1IOLaJFh7keMFRCRUcjgoxQKMHufsrNFC/view'),
    ('BC-GE-P-21', 'https://drive.google.com/file/d/1xf_kB51fuq02Z9FAkLwm7SNsz-3txQGG/view'),
    -- Sambarata (file "35.pdf")
    ('BC-GE-P-35', 'https://drive.google.com/file/d/1DMnEdgyS9RqUg7YS6hhKMYJ8psXIRjr8/view')
  ) AS v(code, url)
 WHERE u.code = v.code AND u.sko_url IS NULL;

UPDATE units u SET slo_url = v.url
  FROM (VALUES
    -- Suaran
    ('BC-GE-P-28', 'https://drive.google.com/file/d/1k-25zA-KxBDfr_6mRig9x7L2SJWEGOtV/view'),
    ('BC-GE-P-31', 'https://drive.google.com/file/d/1wLPCrMXD9_Eus2XQ419JPl5TiZBbkuWf/view'),
    ('BC-GE-P-38', 'https://drive.google.com/file/d/1thw82z5mGXr4Bk4lYkWRT3x7pWJek-0i/view'),
    -- Binungan
    ('BC-GE-P-29', 'https://drive.google.com/file/d/1-gxceTIW-roEHV-r0BP4MGP8QqnyivsG/view'),
    ('BC-GE-P-32', 'https://drive.google.com/file/d/1hM07Obzd0wI-QeXB9Q4dZe8OjeiN1qEf/view'),
    ('BC-GE-P-34', 'https://drive.google.com/file/d/12YE44cKQaj79kjAKqzwbUGUYf1sAzEJ8/view'),
    ('BC-GE-P-36', 'https://drive.google.com/file/d/1yszHva_hJ1FXRkryp6m-vZrFh_h_nlBq/view'),
    ('BC-GE-P-37', 'https://drive.google.com/file/d/1mEz7ME5KiNLOS7ecLjeJOvLw-B73MMvx/view'),
    ('BIB-GE-P-01', 'https://drive.google.com/file/d/1wP7eeS2WK3PnZ46agfQPCXTKDJSxoUIG/view'),
    -- Lati
    ('BC-GE-P-08', 'https://drive.google.com/file/d/1AousK-Adt8DXlFotlxrG0bTMZ_2YsTQj/view'),
    ('BC-GE-P-09', 'https://drive.google.com/file/d/1Xvn7wW9DF9rdEvR206mYw_xkrso9Z8o8/view'),
    ('BC-GE-P-18', 'https://drive.google.com/file/d/1XWVg8ZJvPUrEs9Bs21h9Yl_HzDZgktT4/view'),
    ('BC-GE-P-21', 'https://drive.google.com/file/d/1rEgrST_3iPN3eG45cFFIR7-e5nZT1n9h/view'),
    ('BC-GE-P-33', 'https://drive.google.com/file/d/1aof-a9_f3Qc3zNqlEG0nDgV4YNHPfvOB/view'),
    ('BIB-GE-P-02', 'https://drive.google.com/file/d/1J8RUiavwCJYCEjlDvKOVLH58f8NPd2Yu/view'),
    -- Sambarata (GE-P-03 ada di folder SMO, unit BC-GE-P-03 tercatat arsip Lati)
    ('BC-GE-P-03', 'https://drive.google.com/file/d/17Lrn4tQKtJdRbWZJvDWN8g4JPxAw3MZS/view'),
    ('BC-GE-P-05', 'https://drive.google.com/file/d/1eLyCt7EXcIv2s0RmE6oaZYHDUsn4_sn8/view'),
    ('BC-GE-P-35', 'https://drive.google.com/file/d/1tYGWaxzHYmAmS4Qh1Mm_bS7c2_Zp_YWO/view'),
    ('BIB-GE-P-03', 'https://drive.google.com/file/d/1rlObH4695RxCA45PgGiKB87z6pWsVcr0/view')
  ) AS v(code, url)
 WHERE u.code = v.code AND u.slo_url IS NULL;
