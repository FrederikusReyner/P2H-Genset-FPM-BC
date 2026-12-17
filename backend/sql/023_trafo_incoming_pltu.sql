-- Nama "Trafo Incoming PLTU Lati" (Lati, Binungan, Suaran) disingkat menjadi "Trafo Incoming PLTU".
-- Asal dayanya (PLTU Lati) tetap tertulis di keterangan trafo. Isian lama menyimpan nama saat diisi, jadi tidak berubah.
UPDATE form_subjects s SET name = 'Trafo Incoming PLTU', updated_at = now()
  FROM form_types t
 WHERE t.id = s.form_type_id AND t.code = 'trafo' AND s.name = 'Trafo Incoming PLTU Lati';
