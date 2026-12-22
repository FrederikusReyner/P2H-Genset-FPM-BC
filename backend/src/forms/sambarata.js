/*
 * Isi form Sambarata (SMO) dari form kertas:
 *  - Chek List Safety Devices CR-08, CR-10, BLC (5-7 Agustus 2026)
 *  - Pengukuran Arus Motor DOK IV-ALL-115-3.7.2: BLC, CR-08, CR-10 (Agustus 2026)
 *  - Pengujian Metal Detector / Metal Catcher CV-33 dan CV-38 (3 November 2026)
 *  - Daftar lokasi penyalur petir (tipe air terminal & radius perlindungan)
 * Dipakai untuk database baru (seed.js) dan server yang formnya sudah dimuat (bootstrap.js + sql/029).
 */

/* ---------- safety device: "nama | kode | alamat I/O" per baris, persis urutan di kertas ---------- */
const sd = (title, text) => ({
  title,
  items: text
    .trim()
    .split('\n')
    .map((l, i) => {
      const [name, code, io] = l.split('|').map((x) => x.trim());
      const spec = [code, io ? `I/O ${io}` : ''].filter(Boolean).join(' · ') || null;
      return { label: String(i + 1), text: name, spec, kind: 'check', severity: 'fix', good: 'Fungsi', bad: 'Rusak' };
    }),
});

export const SAFETY_SMO_2026_12 = [
  {
    site: 'SMO', name: 'CR-08', detail: 'CF-08, PC-08, RS-08, SC-08, CV-30, Tripper',
    sections: [
      sd('CF-08', `
        Emergency Pull Cord | E.01 | I 2.7
        Rotation Detector | R.01 | I 3.0
        Limit Switch Hopper | L.01 | I 3.1
        Limit Switch Hopper | L.02 | I 3.1
        Belt Rip | P.01 | I 6.6`),
      sd('PC-08', `
        Rotation Detector | R.01 | I 4.3
        Rotation Detector | R.02 | I 4.4
        Limit Switch Metal | L.01 | I 6.0`),
      sd('RS-08', 'Rotation Detector | R.01 | I 5.1'),
      sd('SC-08', `
        Rotation Detector | R.01 | I 6.0
        Rotation Detector | R.02 | I 6.1
        Limit Switch Metal | L.01 | I 6.7`),
      sd('CV-30', `
        Misalignment Switch | S.01 | I 7.2
        Misalignment Switch | S.02 | I 7.2
        Misalignment Switch | S.03 | I 7.1
        Misalignment Switch | S.04 | I 7.1
        Misalignment Switch | S.05 | I 7.0
        Misalignment Switch | S.06 | I 7.0
        Rotation Detector | R.01 | I 6.7
        Emergency Pull Cord | E.01 | I 6.6
        Emergency Pull Cord | E.02 | I 6.6
        Belt Rip | P.01 | I 6.6
        Belt Rip | P.02 | I 6.6
        Belt Rip | P.03 | I 6.6
        Belt Rip | P.04 | I 6.6
        Belt Rip | P.05 | I 6.6
        Level Switch Chute | A.01 | I 7.4
        Level Switch Tripper | A.02 | I 7.5`),
      sd('Tripper', `
        Limit Switch Gate | L.01 | I 8.2
        Limit Switch Gate | L.02 | I 8.3
        Blockage Switch | B.01 | I 7.3`),
    ],
  },
  {
    site: 'SMO', name: 'CR-10', detail: 'CF-10, PC-10, CV-38, RS-10, SC-10, CV-39, Tripper, Metal Catcher',
    sections: [
      sd('General', 'Master Emergency Stop | E.01 | 10.0'),
      sd('CF-10', `
        Rotation Detector | R.01 | 9.5
        Emergency Pull Cord | E.01 | 9.7
        Limit Switch Hopper | L.01 | 9.6
        Blockage Switch | B.01 | 10.2
        Belt Rip | P.01 | 12.1`),
      sd('PC-10', `
        Rotation Detector | R.01 | 10.0
        Rotation Detector | R.02 | 10.1
        Blockage Switch | B.01 | 11.2
        Limit Switch Metal | L.01 | 19.5`),
      sd('CV-38', `
        Misalignment Switch | S.01 | 11.0
        Misalignment Switch | S.02 | 11.1
        Rotation Detector | R.01 | 10.3
        Emergency Pull Cord | E.01 | 10.6
        Emergency Pull Cord | E.02 | 10.7
        Belt Rip | P.01 | 10.5
        Belt Rip | P.02 | 10.5
        Belt Rip | P.03 | 10.5
        Belt Rip | P.04 | 10.5
        Limit Switch Counter Weight | L.01 | 10.4
        Belt Rip (Tail Pulley) | P.05 | 10.5`),
      sd('RS-10', `
        Rotation Detector | R.01 | 11.3
        Rotation Detector | R.02 | 11.4
        Blockage Switch / Tilt Switch | B.01 | 12.6`),
      sd('SC-10', `
        Rotation Detector | R.01 | 11.5
        Rotation Detector | R.02 | 11.6
        Blockage Switch | B.01 | 11.7
        Limit Switch Metal | L.01 | 20.1`),
      sd('CV-39', `
        Misalignment Switch | S.01 | 12.3
        Misalignment Switch (Head) | S.02 | 12.7
        Misalignment Switch | S.03 | 19.1
        Rotation Detector | R.01 | 12.0
        Emergency Pull Cord | E.01 | 12.2
        Emergency Pull Cord (Head) | E.02 | 12.5
        Belt Rip | P.01 | 12.1
        Belt Rip | P.02 | 12.1
        Belt Rip | P.03 | 12.1
        Belt Rip | P.04 | 12.1
        Belt Rip (Tail Pulley) | P.05 | 12.1
        Limit Switch Counter Weight | L.01 | 12.4
        Level Sensor (Tripper) | A.01 | 13.0
        Level Sensor (Tripper) | A.02 | 13.1
        Level Sensor (Chute) | A.03 | 13.2`),
      sd('Tripper', `
        Limit Switch Left Open || 17.5
        Limit Switch Left Close || 17.4
        Limit Switch Right Open || 19.3
        Limit Switch Right Close || 19.4`),
      sd('Metal Catcher', `
        Limit Switch Left
        Limit Switch Right`),
    ],
  },
  {
    site: 'SMO', name: 'BLC', detail: 'CV-33, CV-31, CV-32, Mech Sampler, Hydraulic Chute',
    sections: [
      sd('CV-33', `
        Emergency Pull Cord | E.01 | 13.4
        Emergency Pull Cord | E.02 | 13.4
        Emergency Pull Cord | E.03 | 13.4
        Misalignment Switch (Head) | S.01 | 13.6
        Misalignment Switch (Head) | S.02 | 13.6
        Misalignment Switch (Tengah) | S.03 | 13.7
        Misalignment Switch (Tengah) | S.04 | 13.7
        Misalignment Switch (MS) | S.05 | 14.0
        Misalignment Switch (MS) | S.06 | 14.0
        Misalignment Switch (LC) | S.07 | 14.0
        Misalignment Switch (LC) | S.08 | 14.0
        Misalignment Switch (Tunnel) | S.09 | 14.0
        Misalignment Switch (Tunnel) | S.10 | 14.0
        Misalignment Switch (Tail) | S.11 | 14.1
        Misalignment Switch (Tail) | S.12 | 14.1
        Belt Rip (Sampler) | P.01 | 13.4
        Belt Rip | P.02 | 13.4
        Belt Rip | P.03 | 13.4
        Belt Rip | P.04 | 13.4
        Belt Rip | P.05 | 13.4
        Belt Rip | P.06 | 13.4
        Belt Rip | P.07 | 13.4
        Belt Rip | P.08 | 13.4
        Belt Rip (Tail) | P.09 | 13.4
        Rotation Detector | R.01 | 13.5
        Metal Detector || 14.5
        Metal Catcher || 13.4
        Tanda Metal || 13.4`),
      ...[['CV-31', '11'], ['CV-32', '12']].map(([cv, m]) => {
        // kolom I/O kedua conveyor tidak sama polanya: CV-31 11.1-11.4, CV-32 12.3-12.6
        const [a, b, c, d] = m === '11' ? ['11.1', '11.3', '11.2', '11.4'] : ['12.3', '12.5', '12.4', '12.6'];
        return sd(cv, `
          Emergency Pull Cord | E.01 | ${a}
          Misalignment Switch | S.01 | ${b}
          Misalignment Switch | S.02 | ${b}
          Belt Rip | P.01 | ${a}
          Belt Rip (Tail) | P.02 | ${a}
          Rotation Detector | R.01 | ${c}
          Blockage Switch | B.01 | ${d}`);
      }),
      sd('Mech Sampler', `
        Under Speed Proximity BF-01 | E.01 | I 3.2
        Under Speed Proximity BF-02 | S.01 | I 3.3
        Parking Switch Primary | S.02`),
      sd('Hydraulic Chute', `
        Limit Switch Left
        Limit Switch Right`),
    ],
  },
];

/* ---------- metal detector / catcher: ukuran tester Sambarata beda dengan daftar umum (Suaran) ---------- */
const METAL_TESTERS_SMO = ['Besi Plate 3 x 50 x 50 mm', 'Besi Plate 3 x 50 x 100 mm', 'Besi Plate 3 x 100 x 100 mm', 'Besi Siku 50 x 50 x 200 mm'];
const metal = (name, detail, note) => ({
  site: 'SMO', name, detail,
  own_only: true, // pakai daftar sendiri, daftar umum tidak ditampilkan
  sections: [
    { title: 'Metal tester', note, items: METAL_TESTERS_SMO.map((t, i) => ({ label: String(i + 1), text: t, kind: 'check', severity: 'fix', good: 'OK', bad: 'NO' })) },
  ],
});
const CATCH = 'OK = metal tester ditarik. NO = tidak ditarik.';
export const METAL_SMO_2026_12 = [
  metal('CV-33 Metal Detector', 'Coarse 2 · Fine 800', 'OK = metal tester terdeteksi. NO = tidak terdeteksi. Tulis setelan Coarse / Fine di kolom Sensitivitas.'),
  metal('CV-33 Metal Catcher', null, CATCH),
  metal('CV-38 Metal Catcher', null, CATCH),
];

/* ---------- arus motor: satu objek per lokasi, seperti lembar kertasnya ---------- */
const RST = [
  { key: 'k_r', label: 'No Load R' }, { key: 'k_s', label: 'No Load S' }, { key: 'k_t', label: 'No Load T' },
  { key: 'm_r', label: 'Load R' }, { key: 'm_s', label: 'Load S' }, { key: 'm_t', label: 'Load T' },
];
const base = { kind: 'measure', severity: 'fix', required: false, needs_photo: false };
const motors = (title, list, note) => ({
  title,
  note,
  items: list.map(([text, kw, max], i) => ({
    ...base, label: String(i + 1), text, unit: 'A', fields: RST, max_value: max ?? null,
    spec: kw != null ? `${String(kw).replace('.', ',')} kW · arus maks ${String(max).replace('.', ',')} A` : null,
  })),
});
// angka dari display VSD: dicatat saja (arus maks motor tidak berlaku untuk frekuensi)
const VSD = [{ key: 'vsd_a', label: 'Arus VSD (A)' }, { key: 'vsd_hz', label: 'Frekuensi VSD (Hz)' }];
const vsd = (list) => ({ title: 'Display VSD', note: 'Catat arus dan frekuensi yang tertera di display VSD.', items: list.map((text, i) => ({ ...base, severity: 'note', label: String(i + 1), text, fields: VSD })) });
const catcher = (title) => ({
  title,
  items: [
    { ...base, label: '1', text: 'Arus Incoming', unit: 'A', fields: RST },
    { ...base, label: '2', text: 'Arus DC (Magnet)', unit: 'A', fields: [{ key: 'v', label: 'Hasil' }] },
    { ...base, label: '3', text: 'Motor Trolly', unit: 'A', fields: RST },
  ],
});
const PRIMARY = 'Primary sampler diukur saat running dengan setting alat ukur MAX.';

export const AMPERE_SMO_2026_12 = [
  {
    site: 'SMO', name: 'BLC', detail: 'CV-33, CV-31, CV-32, mech sampler, metal catcher',
    sections: [
      motors('BLC', [['CV-33', 132, 240], ['CV-31', 22, 43], ['CV-32', 22, 43]]),
      motors('Mech Sampler BLC', [['Primary Sampler', 9.2, 17], ['Belt Feeder 01', 0.75, 1.4], ['Roll Crusher 01', 5.5, 10], ['Roll Crusher 02', 5.5, 10], ['Secondary Sampler', 0.75, 1.4], ['Belt Feeder 02', 0.55, 1]], PRIMARY),
      catcher('Metal Catcher'),
      vsd(['CV-33', 'Belt Feeder 02']),
    ],
  },
  {
    site: 'SMO', name: 'CR-08', detail: 'Crusher CR-08 dan mech sampler',
    sections: [
      // CF-08 di kertas tertulis 55 kW; site mengonfirmasi 75 kW. Arus maks tetap mengikuti kertas
      motors('Crusher CR-08', [['CF-08 Chain Feeder', 75, 105], ['PC-08 Primary Crusher Motor 1', 30, 58], ['PC-08 Primary Crusher Motor 2', 30, 58], ['RS-08 Roller Screen', 15, 29], ['SC-08 Secondary Crusher Motor 1', 30, 58], ['SC-08 Secondary Crusher Motor 2', 30, 58], ['CV-30 Stacking Conveyor', 132, 240], ['Oil Cooler', 0.75, 1.4]]),
      motors('Mech Sampler CR-08', [['Primary Sampler', 7.5, 14], ['Belt Feeder 01', 0.75, 1.4], ['Roll Crusher 01', 5.5, 10], ['Roll Crusher 02', 5.5, 10], ['Secondary Sampler', 0.75, 1.4], ['Belt Feeder 02', 0.55, 1]], PRIMARY),
      vsd(['CF-08 Chain Feeder', 'CV-30 Stacking Conveyor']),
    ],
  },
  {
    site: 'SMO', name: 'CR-10', detail: 'Crusher CR-10, mech sampler, metal catcher CV-38',
    sections: [
      // RS-10 di kertas tertulis 30 kW; site mengonfirmasi 15 kW, satu motor
      motors('Crusher CR-10', [['CF-10 Chain Feeder', 90, 172], ['PC-10 Primary Crusher Motor 1', 30, 58], ['PC-10 Primary Crusher Motor 2', 30, 58], ['RS-10 Roller Screen', 15, 29], ['SC-10 Secondary Crusher Motor 1', 30, 58], ['SC-10 Secondary Crusher Motor 2', 30, 58], ['CV-38 Transfer', 75, 141], ['CV-39 Stacking', 132, 240]]),
      motors('Mech Sampler CR-10', [['Primary Sampler', 7.5, 14], ['Belt Feeder 01', 0.55, 3], ['Belt Feeder 02', 0.55, 3], ['Roll Crusher 01', 5.5, 11], ['Roll Crusher 02', 5.5, 11], ['Secondary Sampler', 0.75, 1.4]], PRIMARY),
      catcher('Metal Catcher CV-38'),
      vsd(['CF-10 Chain Feeder']),
    ],
  },
];

/* ---------- grounding penyalur petir: [lokasi, tipe air terminal, area perlindungan] ---------- */
const ROD = ['Konvensional', 'Franklin rod'];
const TSTLP = ['Electrostatic', 'TSTLP SMT-ESE60'];
const KURN = ['Electrostatic', 'Kurn'];
const POINTS_SMO = [
  ['Power House SMO', ROD, 'Radius dengan sudut 11,5 m'],
  ['Office SMO', TSTLP, 'Radius 110 m'],
  ['Office CPP, Workshop & Logistik', TSTLP, 'Radius 110 m'],
  ['Tower fuel tank SMO', KURN, 'Radius 100 m'],
  ['Tower Jembatan Timbang SMO', TSTLP, 'Radius 110 m'],
  ['Area CR-08', ROD, 'Radius dengan sudut 26 m'],
  ['Area CR-10', KURN, 'Radius 100 m'],
  ['Area BLC', TSTLP, 'Radius 110 m'],
  ['Office ERG', KURN, 'Radius 100 m'],
  ['Gudang AN (Atas)', KURN, 'Radius 100 m'],
  ['Gudang AN (Bawah)', KURN, 'Radius 100 m'],
];
/** notes: petunjuk bagian ukur & visual, sama dengan objek grounding lain. */
export const groundingSmo = (measureNote, visualNote) => [
  {
    site: 'SMO', name: 'Sambarata', detail: 'Titik grounding & penyalur petir',
    sections: [
      {
        title: 'Titik grounding', note: measureNote,
        items: POINTS_SMO.map(([text, [jenis, air], proteksi], i) => ({
          label: String(i + 1), text, kind: 'measure', unit: 'Ohm', fields: [{ key: 'v', label: 'Hasil' }], max_value: 5, severity: 'fix',
          attrs: { tech: { jenis, air_terminal: air, proteksi } },
        })),
      },
      { title: 'Pemeriksaan visual', note: visualNote, items: POINTS_SMO.map(([text], i) => ({ label: String(i + 1), text, kind: 'check', severity: 'fix', good: 'Baik', bad: 'Rusak' })) },
    ],
  },
];
