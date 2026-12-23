/*
 * Isi awal form digital, disalin dari form kertas:
 *  - Master ESUA tools Monthly (Inspeksi Peralatan)
 *  - Form pengukuran ampere terbaru 2026 (Pengukuran Arus Motor)
 *  - Form Pengecekan Safety Device (mingguan, per area: tiap conveyor satu bagian; Gurimbang dari ELSMART)
 *  - Form Pengujian Metal Catcher / Metal Detector Suaran (F-FPM-01.01 / 01.02, 18 Des 2026)
 *  - 2026 Pengukuran Grounding Penyalur Petir, Form Pemeriksaan Jembatan Timbang,
 *    FORM Pengecekan Trafo (bulanan + butir tahunan)
 *  - Form Checklist Pemeriksaan Oil Trap (Power House), Form Pemeriksaan Panel (MCC),
 *    Form Pemeriksaan Motor Listrik (koneksi terminal)
 * Dimuat sekali saat server pertama kali hidup. Setelah itu admin mengubahnya dari aplikasi (Kelola).
 */

import { AMPERE_SMO_2026_12, METAL_SMO_2026_12, SAFETY_SMO_2026_12, groundingSmo } from './sambarata.js';
import { cleanAttrs, toolSpec } from './tools.js';

/** butir cek singkat */
const ck = (label, text, o = {}) => ({ label, text, kind: 'check', ...o });
/** butir ukur satu kolom */
const ms = (label, text, unit, o = {}) => ({ label, text, kind: 'measure', unit, fields: [{ key: 'v', label: 'Hasil' }], ...o });

/* ---------- Inspeksi peralatan (tools) bulanan ---------- */
const tool = (name, model, brand, qty, unit) => {
  const attrs = cleanAttrs({ model, brand, qty, qty_unit: unit });
  return { text: name, spec: toolSpec(attrs), attrs };
};
const TOOLS = {
  Peralatan: [
    tool('Current Clamp', '337', 'FLUKE', 1, 'Unit'),
    tool('Insulation Tester', 'BM 223', 'AVO', 1, 'Pcs'),
    tool('Phase Detector', '8031', 'KYORITSU', 1, 'Unit'),
    tool('Earth Tester', '1605/1700', 'TES', 1, 'Set'),
    tool('Multi Meter TRUE RMS', '28II', 'FLUKE', 1, 'Set'),
    tool('Multi Meter', 'CD-800A', 'SANWA', 1, 'Pcs'),
    tool('Multi Meter', 'Fluke 289', 'FLUKE', 1, 'Pcs'),
    tool('High Voltage Stick 20 KV', 'P002-0081', 'CHANCE', 1, 'Unit'),
    tool('Hydraulics Crimping Tools Set', 'C0-400', 'KRISBOW', 1, 'Set'),
    tool('Torque Wrench for Spanner Heads Drive 9x12 MM', '2035-60 (6-60 Nm)', 'ELORA', 1, 'Pcs'),
    tool('Electric Hand Drill', 'HP 1500', 'MAKITA', 1, 'Unit'),
    tool('Portable Sump Pump', 'KP 150', 'GRUNDFOS', 1, 'Unit'),
    tool('Portable Blower', 'CTF-45 1500 RPM, 700 WATT', 'KRISBOW', 1, 'Unit'),
    tool('Portable Blower', 'CTF-45 1500 RPM, 700 WATT', 'KRISBOW', 1, 'Unit'),
    tool('Portable Blower', 'CTF-45 1500 RPM, 700 WATT', 'KRISBOW', 1, 'Unit'),
    tool('Portable Blower', 'SJ-S45 3000 RPM, 700 WATT', 'KRISBOW', 1, 'Unit'),
    tool('Portable Blower', 'SJ-S45 3000 RPM, 700 WATT', 'KRISBOW', 1, 'Unit'),
    tool('Portable Blower', 'SF-45 3000 RPM, 1700 WATT', 'KRISBOW', 1, 'Unit'),
    tool('Portable Blower', 'SJ-S30 450/550 WATT', 'KRISBOW', 1, 'Unit'),
    tool('Vacum Cleaner', 'GBL 550', 'BOSCH', 1, 'Unit'),
    tool('Charger Accu', '24 VDC', 'DELTA', 1, 'Pcs'),
    tool('Combination Plier', null, 'ELORA', 1, 'Pcs'),
    tool('Combination Plier', null, 'KRISBOW', 1, 'Pcs'),
    tool('Combination Plier', null, 'KRISBOW', 1, 'Pcs'),
    tool('Long Nose Plier', null, 'KRISBOW', 1, 'Pcs'),
    tool('Long Nose Plier', null, 'ELORA', 1, 'Pcs'),
    tool('Grip Plier', null, 'ELORA', 1, 'Pcs'),
    tool('Tang Kupas', null, 'KRISBOW', 1, 'Pcs'),
    tool('Water Pump Plier (Adjustable)', null, 'KRISBOW', 1, 'Pcs'),
    tool('Claw Hammer', null, 'KENZO', 1, 'Pcs'),
    tool('Soft Faced Hammer', null, 'ELORA', 1, 'Pcs'),
    tool('Hacksaw Frame (Gagang Gergaji)', null, 'ELORA', 2, 'Pcs'),
    tool('Connector Set + Crimping', null, 'HELLA', 1, 'Set'),
    tool('Roll Meter 50 M', 'LKC 50 M', 'JASON', 1, 'Pcs'),
    tool('Cutting Cable', 'up to 120 MM2', 'N/B', 1, 'Unit'),
    tool('Bor Plong Set 3/4"', 'K 100/40', 'STARRET', 1, 'Set'),
    tool('Circuit Tester VDC', '8103', 'KINCROME', 1, 'Pcs'),
    tool('HSS Drill Metric Set', 'D101 SM3', 'SUTTON', 1, 'Set'),
    tool('Socket Set Drive 1/2" & 1/4", Combined', '714-6MU', 'ELORA', 1, 'Set'),
    tool('Ring Spanner Head 2062-7 s.d. 19', '2062', 'ELORA', 1, 'Set'),
    tool('Ball End Hexagon Key Set KU-1.5 s.d. 10', '159SKU', 'ELORA', 1, 'Set'),
    tool('Torx Ball End Key Set (L-Bintang) TXKU-9 s.d. 40', '162S-TXKU', 'ELORA', 1, 'Set'),
    tool('Impact Screwdriver Set 5/16"', '3401-S12', 'ELORA', 1, 'Set'),
  ],
  Screwdriver: [
    tool('Screwdriver Cross (+) 160 MM', null, 'KRISBOW', 1, 'Pcs'),
    tool('Screwdriver Cross (+) 100 MM', null, 'KRISBOW', 1, 'Pcs'),
    tool('Screwdriver Cross (+) 60 MM', null, 'KRISBOW', 1, 'Pcs'),
    tool('Screwdriver Cross (+) 80 MM', null, 'PROTO', 1, 'Pcs'),
    tool('Screwdriver Flat (-) 150 MM', null, 'KRISBOW', 1, 'Pcs'),
    tool('Screwdriver Flat (-) 145 MM', null, 'KRISBOW', 1, 'Pcs'),
  ],
  'Reversible gear spanner': [8, 10, 12, 13, 14, 17, 19].map((n) => tool(`Reverse Gear Spanner ${n}`, null, 'KINCROME', 1, 'Pcs')),
  'Double open ended spanner': [
    tool('Open Ended Spanner 13 MM', 'MS16-13 MM', 'SIBILLE', 1, 'Pcs'),
    tool('Open Ended Spanner 17 MM', 'MS16-17 MM', 'SIBILLE', 1, 'Pcs'),
  ],
  'APD & perlengkapan lain': [
    tool('High Voltage Glove 5 KV', 'Class 0', 'REGELTEX', 1, 'Set'),
    tool('Ear Muff Partial', null, 'MSA', 5, 'Pcs'),
    tool('Full Body Harness', 'KB001', 'KINGS', 1, 'Pcs'),
    tool('Band It Tool', null, 'DENVER', 1, 'Pcs'),
    tool('DC Power Supply', 'GT 3200', 'MIRUSA', 1, 'Unit'),
    tool('Radio Rig', 'GM 338', 'MOTOROLA', 1, 'Unit'),
    tool('Tangga Segitiga Fiber', null, 'WERNER', 1, 'Unit'),
    tool('Tangga Panjang Fiber 12 M', null, 'WERNER', 1, 'Unit'),
    tool('Senter 6 Battery', 'Bf-777 N/M', 'PANASONIC', 1, 'Pcs'),
    tool('Soldering Gun', 'TQ77 GOOT', 'TAIYO', 1, 'Pcs'),
    tool('Radio HT', 'GP 328', 'MOTOROLA', 3, 'Unit'),
    tool('Head Lamp', 'M2000', 'N/B', 2, 'Unit'),
    tool('Ultra Bright Flashlight', 'Police 1500W', 'CREE LED', 1, 'Pcs'),
    tool('High Pressure Cleaner', null, 'KARCHER', 1, 'Pcs'),
  ],
};
let toolNo = 0;
const TOOLS_MONTHLY = {
  code: 'tools_monthly',
  name: 'Pemeriksaan Tools & Equipment',
  short_name: 'Tools & Equipment',
  description: 'Pemeriksaan kondisi tools dan equipment electric.',
  icon: 'wrench',
  period: 'quarter',
  subject_label: 'Lokasi / gudang tools',
  fix_hours: 168,
  photo_required: false,
  item_layout: 'tools',
  filler_label: 'Tools Keeper / Assessor',
  verifier_label: 'PIC Area / T&E Coordinator',
  sort_order: 10,
  header_fields: [
    { key: 'assessor', label: 'Assessor (Teknisi / AK3 Listrik)', type: 'text' },
    { key: 'berita_acara', label: 'Berita acara pengamanan tools dan equipment', type: 'textarea' },
  ],
  sections: [],
  subjects: [
    {
      site: 'SRN',
      name: 'Electric Suaran (ESUA)',
      detail: 'PT. Berau Coal',
      sections: Object.entries(TOOLS).map(([title, list]) => ({
        title,
        items: list.map((t) => {
          toolNo += 1;
          return { label: String(toolNo), ...t, kind: 'check', severity: 'fix', good: 'Ya', bad: 'Tidak', needs_photo: false };
        }),
      })),
    },
  ],
};

/* ---------- Pengukuran arus motor ---------- */
const RST = [
  { key: 'k_r', label: 'No Load R' },
  { key: 'k_s', label: 'No Load S' },
  { key: 'k_t', label: 'No Load T' },
  { key: 'm_r', label: 'Load R' },
  { key: 'm_s', label: 'Load S' },
  { key: 'm_t', label: 'Load T' },
];
const motor = (label, text, kw, max) => ({
  label,
  text,
  kind: 'measure',
  unit: 'A',
  fields: RST,
  spec: kw != null ? `${kw} kW${max != null ? ` · arus maks ${max} A` : ''}` : null,
  max_value: max ?? null,
  severity: 'fix',
  required: false,
  needs_photo: false,
});
const sampler = (kwMax) =>
  [
    ['1', 'Primary Sampler'],
    ['2', 'Belt Feeder 1'],
    ['3', 'Crusher 1'],
    ['4', 'Crusher 2'],
    ['5', 'Belt Feeder 2'],
    ['6', 'Secondary Sampler'],
  ].map(([l, t], i) => motor(l, t, kwMax[i][0], kwMax[i][1]));

/* ---------- daftar motor site lain (dokumen "Jalur Distribusi Power all site PT. BC") ---------- */
/*
 * Dikelompokkan per beban / panel seperti di dokumen (BLC01, CR01, TL01, ...). Motor Suaran sudah ada di form
 * pengukuran arus & terminal motor (dari form kertas, lengkap dengan arus maks nameplate), jadi tidak diulang.
 * Dokumen hanya mencantumkan kW: arus maks dikosongkan (diisi admin dari nameplate di Kelola), jadi belum ada
 * penilaian otomatis "di luar batas" untuk motor ini. [nama, kW, jumlah motor]; kW null = tidak tertulis di dokumen.
 */
export const MOTOR_JALUR_2026_12 = [
  ['LMO', 'Lati', [
    ['BLC01', [['CV-05', 200], ['CV-29', 200], ['VF-01', 45]]],
    ['BLC02', [['CV-36', 315], ['CV-35', 90], ['CV-34', 132]]],
    ['CV28', [['CV-28', 132]]],
    ['CR01', [['CF-01', 90], ['PC CR01', 55, 2], ['SC CR01', 55, 2], ['CV-56', 75], ['CV-57', 75], ['CV-02', 90]]],
    ['CR07', [['CF-07', 75], ['PC CR07', 30, 2], ['SC CR07', 55, 2], ['CV-26', 30], ['CV-27', 200]]],
    // di dokumen CR09 juga tertulis "CF07"
    ['CR09', [['CF-07 (CR09)', 75], ['PC CR09', 30, 2], ['SC CR09', 55, 2], ['CV-37', 75], ['CV-52', 200]]],
  ]],
  ['BMO', 'Binungan', [
    ['TL01', [['CV-25', 200], ['CV-24', 22]]],
    ['TL02', [['RF-01', 90], ['CV-42', 90]]],
    ['CR03', [['CF-03', 75], ['PC-03', 30, 2], ['SC-03', 30, 2], ['CV-21', 75], ['CV-22', 90]]],
    ['CR04', [['CF-04', 75], ['PC-04', 30, 2], ['SC-04', 30, 2], ['CV-20', 75], ['CV-23', 90]]],
    ['CS', [['CS', 400, 2]]],
    ['CR12', [['CF-12', 185], ['FB-02', 150], ['CV-53', null], ['SC-12', 150], ['CV-54', null]]],
    ['TL03', [['RF-02', 90], ['CV-51', 90]]],
    ['TL04', [['CV-55', 200]]],
    ['CR11', [['CF-11', 185], ['FB-01', 150], ['CV-40', null], ['SC-11', 55, 2], ['CV-41', null]]],
    ['CR13', [['CF-13', null], ['PC-13', null], ['CV-62', null]]],
  ]],
  ['SMO', 'Sambarata', [
    ['CR08', [['CF-08', 75], ['PC-08', 30, 2], ['RS-08', 15], ['SC-08', 30, 2], ['CV-30', 132]]],
    ['BLC', [['CV-31', 22], ['CV-32', 22], ['CV-33', 132]]],
    ['CR10', [['CF-10', 90], ['PC-10', 30, 2], ['CV-38', 75], ['RS-10', 15], ['SC-10', 30, 2], ['CV-39', 132]]],
  ]],
  ['GMO', 'Gurimbang', [
    ['CR14', [['CV-63', 90], ['PC-14', 55, 2], ['SC-14', 37, 2], ['CV-64', 55], ['CV-65', 132]]],
    ['BLC', [['CV-66', 315], ['CV-67', 30], ['CV-68', 30]]],
    ['OLC', [['CV-58', 200], ['CV-59', 75], ['CV-60', 90], ['CV-61', 90]]],
    ['CR02', [['CF-02', 75], ['PC-02', 55, 2], ['CV-08', 30], ['SC-02', 55, 2], ['CV-09', 90]]],
  ]],
];
/** Satu baris per motor fisik: "PC-03" 2 motor -> "PC-03 Motor 1", "PC-03 Motor 2". */
const motorsOf = (list) => list.flatMap(([name, kw, n = 1]) => (n > 1 ? Array.from({ length: n }, (_, i) => ({ name: `${name} Motor ${i + 1}`, kw })) : [{ name, kw }]));
/** Objek per site untuk form pengukuran arus (bagian = beban / panel). Sambarata per lokasi dari form kertas: sambarata.js */
export const AMPERE_SITES_2026_12 = MOTOR_JALUR_2026_12.filter(([site]) => site !== 'SMO').map(([site, siteName, groups]) => ({
  site,
  name: siteName,
  detail: 'Motor per beban / panel dari dokumen jalur distribusi power',
  sections: groups.map(([title, list]) => ({ title, items: motorsOf(list).map((m, i) => motor(String(i + 1), m.name, m.kw, null)) })),
}));
/** Objek per motor untuk form terminal motor. */
export const MOTOR_TERMINAL_2026_12 = MOTOR_JALUR_2026_12.flatMap(([site, , groups]) =>
  groups.flatMap(([area, list]) => motorsOf(list).map((m) => ({ site, name: m.name, detail: m.kw != null ? `${area} · ${m.kw} kW` : area, sections: [] }))),
);

const AMPERE = {
  code: 'ampere',
  name: 'Pengukuran Arus Motor',
  short_name: 'Arus Motor',
  description: 'Pengukuran arus R / S / T motor conveyor, crusher, sampler, dan pompa saat no load dan load.',
  icon: 'bolt',
  period: 'month',
  subject_label: 'Lokasi',
  fix_hours: 72,
  photo_required: false,
  filler_label: 'Electrician',
  verifier_label: 'Supervisor Electric',
  sort_order: 1,
  header_fields: [{ key: 'no_catatan', label: 'No. catatan', type: 'text' }],
  sections: [],
  subjects: [
    {
      site: 'SRN',
      name: 'Suaran',
      detail: 'Inloading, outloading, sampler, pompa',
      sections: [
        { title: 'Inloading 1', items: [motor('1', 'CV-11', 45, 81), motor('2', 'CV-12', 132, 240), motor('3', 'CV-13', 200, 350), motor('4', 'Tripercar', 5.5, 10), motor('5', 'Motor Storm Brake', 1.5, 4)] },
        { title: 'Inloading 3', items: [motor('1', 'CV-46', 55, 102), motor('2', 'CV-47', 132, 240), motor('3', 'CV-48', 200, 350), motor('4', 'Tripercar', 5.5, 10)] },
        {
          title: 'Outloading',
          items: [
            motor('1', 'CV-10 Motor 1', 200, 350),
            motor('1', 'CV-10 Motor 2', 200, 350),
            motor('2', 'CV-14', 132, 231),
            motor('3', 'CV-15', 132, 237),
            motor('4', 'CV-18 Motor 1', 400, 551),
            motor('4', 'CV-18 Motor 2', 400, 551),
            motor('5', 'CV-19', 45, 85.2),
            motor('6', 'CV-49', 315, 550),
            motor('7', 'CV-50', 315, 550),
          ],
        },
        { title: 'Sampler CV-12', items: sampler([[22, 39.6], [0.55, 1.22], [5.5, 11.3], [5.5, 11.3], [0.75, 2.15], [0.75, 2.15]]) },
        { title: 'Sampler CV-47', items: sampler([[9.2, 18.7], [0.55, 3.05], [5.5, 11.3], [5.5, 11.3], [0.75, 2.15], [0.75, 2.15]]) },
        { title: 'Sampler CV-10', items: sampler([[9.2, 32.7], [0.55, 1.2], [5.5, 20.4], [5.5, 20.4], [0.55, 1.1], [1.1, 2.1]]) },
        { title: 'Pompa', items: [motor('1', 'KM-23 Motor 1', 37, 71), motor('1', 'KM-23 Motor 2', 37, 71), motor('2', 'KM-30', 11, 23.4), motor('3', 'Pompa Becoal', null, null)] },
      ],
    },
    // Lati, Binungan, Gurimbang
    ...AMPERE_SITES_2026_12,
    ...AMPERE_SMO_2026_12,
  ],
};

/* ---------- Safety device mingguan (per area, tiap conveyor satu bagian) ---------- */
/** satu bagian = satu conveyor / peralatan; butir dari form kertas. spec = DI PLC / tipe sensor bila tertulis */
const sdSec = (title, list, o = {}) => ({
  title,
  items: list.map((t, i) => {
    const [text, spec] = Array.isArray(t) ? t : [t, null];
    return { label: String(i + 1), text, spec, kind: 'check', severity: 'fix', good: o.good ?? 'Fungsi', bad: o.bad ?? 'Tidak' };
  }),
});
const gmo = (title, list) => sdSec(title, list, { good: 'Baik', bad: 'Rusak' });

/* Suaran: daftar butir per conveyor dari form kertas */
const SRN_CV = {
  'CV-11': ['Tilt Switch / Level Switch / Blockage Switch', 'Miss Alligment Switch Kiri', 'Miss Alligment Switch Kanan', 'Emergency Switch Bawah sebelah kanan', 'Emergency Switch Atas sebelah kiri', 'Rotation Detector', 'Kondisi Kabel Kontrol Unit', 'Kondisi Kabel Power Unit', 'Kondisi Junction Box Safety Device', 'Belt Rip Tail Pulley', 'Belt Rip Head Pulley'],
  'CV-12': ['Tilt Switch / Level Switch / Blockage Switch', 'Miss Alligment Switch Kiri Bag. Depan', 'Miss Alligment Switch Kiri Bag. Belakang', 'Miss Alligment Switch Kanan Bag. Depan', 'Miss Alligment Switch Kanan Bag. Belakang', 'Emergency Switch Sebelah Kiri Tengah', 'Emergency Switch Sebelah Kanan Tengah', 'Rotation Detector', 'Kondisi Kabel Kontrol Unit', 'Kondisi Kabel Power Unit', 'Kondisi Junction Box Safety Device', 'Belt Rip Tail Pulley (2 pcs)', 'Belt Rip Contaminan (1 pcs)'],
  'CV-13': ['Tilt Switch Blockage Switch Chute', 'Miss Alligment Switch Kiri Bag. Depan', 'Miss Alligment Switch Kanan Bag. Depan', 'Belt Rip Chute dan BP 4', 'Tilt Switch Blockage Switch BP4', 'Tilt Switch Blockage Switch BP3', 'Emergency Switch Bag. BP 3 dan BP 2', 'Tilt Switch Blockage Switch BP2', 'Belt Rip BP 2 dan BP1', 'Tilt Switch Blockage Switch BP1', 'Emergency Switch Bag. Kiri BP 1', 'Emergency Switch Bag. Kanan BP 1', 'Miss Alligment Switch Kanan dekat Chute 12', 'Miss Alligment Switch Kiri dekat Chute 12', 'Belt Rip di bawah Chute CV-12 (3 pcs)', 'Belt Rip Tail Pulley', 'Emergency Switch Chute CV-12', 'Rotation Detector', 'Kondisi Kabel Kontrol Unit', 'Kondisi Kabel Power Unit', 'Kondisi Junction Box Safety Device'],
  'CV-19': ['Tilt Switch / Level Switch / Blockage Switch', 'Miss Alligment Switch Kiri Bag. Depan', 'Miss Alligment Switch Kiri Bag. Belakang', 'Miss Alligment Switch Kanan Bag. Depan', 'Miss Alligment Switch Kanan Bag. Belakang', 'Emergency Switch Bag. Kiri', 'Emergency Switch Bag. Kanan', 'Rotation Detector', 'Kondisi Kabel Kontrol Unit', 'Kondisi Kabel Power Unit', 'Kondisi Junction Box Safety Device', 'Belt Rip Tail Pulley', 'Belt Rip Head Pulley', 'Belt Rip di bawah Chute CV-12'],
  'CV-14': ['Block Chute', 'Proximity Block Chute', 'Miss Alligment Switch Kiri Bag. Depan', 'Miss Alligment Switch Kiri Bag. Belakang', 'Miss Alligment Switch Kanan Bag. Depan', 'Miss Alligment Switch Kanan Bag. Belakang', 'Emergency Switch Bag. Kiri', 'Emergency Switch Bag. Kanan', 'Kondisi Kabel Kontrol Unit', 'Kondisi Kabel Power Unit', 'Kondisi Junction Box Safety Device'],
  'CV-15': ['Block Chute', 'Proximity Block Chute', 'Miss Alligment Switch Kiri Bag. Depan', 'Miss Alligment Switch Kiri Bag. Belakang', 'Miss Alligment Switch Kanan Bag. Depan', 'Miss Alligment Switch Kanan Bag. Belakang', 'Emergency Switch Bag. Kiri', 'Emergency Switch Bag. Kanan', 'Kondisi Kabel Kontrol Unit', 'Kondisi Kabel Power Unit', 'Kondisi Junction Box Safety Device'],
  'CV-18': [
          'Tilt Switch / Level Switch / Blockage Switch',
          'Miss Alligment Switch Kiri Bag. Tengah (return)',
          'Miss Alligment Switch Kanan Bag. Tengah (return)',
          'Miss Alligment Switch Kiri Bag. Tengah',
          'Miss Alligment Switch Kanan Bag. Tengah',
          'Miss Alligment Switch Kiri Bag. Belakang (tail)',
          'Miss Alligment Switch Kanan Bag. Belakang (tail)',
          ...Array.from({ length: 13 }, (_, i) => `Emergency Switch no ${i + 1}${i === 0 || i === 12 ? ' (sebelah kanan)' : ''}`),
          'Rotation Detector',
          'Kondisi Kabel Kontrol Unit',
          'Kondisi Kabel Power Unit',
          'Kondisi Junction Box Safety Device',
          'Belt Rip Kucuran CV-15 (2 unit)',
          'Belt Rip Tail Pulley (7 unit)',
          'Belt Rip Head Pulley',
          'Belt Rip Bend Pulley',
        ],
  'CV-10': [
          'Miss Alligment Switch Kiri (River side C)', 'Miss Alligment Switch Kanan (River side C)',
          'Miss Alligment Switch Kiri (River side B)', 'Miss Alligment Switch Kanan (River side B)',
          'Miss Alligment Switch Kiri (Land side D)', 'Miss Alligment Switch Kanan (Land side D)',
          'Miss Alligment Switch Kiri (Land side C)', 'Miss Alligment Switch Kanan (Land side C)',
          'Miss Alligment Switch Kiri (Land side B)', 'Miss Alligment Switch Kanan (Land side B)',
          'Miss Alligment Switch Kiri (Land side A)', 'Miss Alligment Switch Kanan (Land side A)',
          'Emergency Switch Kiri (River side A)', 'Emergency Switch Kanan (River side A)', 'Emergency Switch Kiri (River side B)',
          'Emergency Switch Kiri (Land side C)', 'Emergency Switch Kiri (Land side B)', 'Emergency Switch Kiri (Land side A)',
          'Rotation Detector', 'Belt Rip Bend Pulley', 'Belt Rip dekat Sampler', 'Belt Rip (sensor kontaminan)', 'Belt Rip Chute CV-18', 'Belt Rip Tail Pulley',
          'Kondisi Kabel Kontrol Unit', 'Kondisi Kabel Power Unit', 'Kondisi Junction Box Safety Device',
        ],
};
/** CV-46 s.d. CV-50 belum ada form kertasnya: daftar standar, sesuaikan di Kelola */
const SRN_STD = [
  'Tilt Switch / Level Switch / Blockage Switch',
  'Miss Alligment Switch Kiri Bag. Depan', 'Miss Alligment Switch Kiri Bag. Belakang',
  'Miss Alligment Switch Kanan Bag. Depan', 'Miss Alligment Switch Kanan Bag. Belakang',
  'Emergency Switch Bag. Kiri', 'Emergency Switch Bag. Kanan',
  'Rotation Detector', 'Belt Rip Tail Pulley', 'Belt Rip Head Pulley',
  'Kondisi Kabel Kontrol Unit', 'Kondisi Kabel Power Unit', 'Kondisi Junction Box Safety Device',
];
const srnArea = (name, cvs, note) => ({
  site: 'SRN', name, detail: [cvs.join(', '), note].filter(Boolean).join(' · '),
  sections: cvs.map((cv) => sdSec(cv, SRN_CV[cv] ?? SRN_STD)),
});

/* Gurimbang: form ELSMART "Electrical Safety Devices Check List" (Des 2026) */
const BC4 = (extra = []) => [
  ['Rotation Detector', 'XSA-V12373'], ['Misalignment Switch', 'XCR-T115'], ['Blockage Detector', 'HX235'], ['Pull Cord Switch', 'T3Z 068 - 22yrG - 1172'], ...extra,
];
/** conveyor panjang Gurimbang: [speed, misalignment x4, misalignment return x2, belt rip..., tilt, pull wire..., counter weight] */
const longCv = (d) => [
  ['Speed Sensor', d.speed],
  ...[1, 2, 3, 4].map((n) => [`Misalignment Switch ${n}`, d.mis ? d.mis[n - 1] : d.misAll]),
  ...[1, 2].map((n) => [`Misalignment Switch Return ${n}`, d.misAll]),
  ...Array.from({ length: d.rip }, (_, i) => [`Belt Rip ${i + 1}`, d.ripDi]),
  ['Tilt Switch', d.tilt],
  ...(d.pull === 1 ? [['Emergency Pull Wire', d.pullDi]] : Array.from({ length: d.pull }, (_, i) => [`Emergency Pull Wire ${i + 1}`, d.pullDi])),
  ...(d.cw ? [['Limit Switch Counter Weight', d.cw]] : []),
];
const SAFETY_GMO = [
  { site: 'GMO', name: 'BLC', detail: 'Barge Loading Conveyor', sections: [gmo('Belt Conveyor CV66', BC4())] },
  {
    site: 'GMO', name: 'Crusher 14', detail: 'Belt Feeder, CV64, CV65',
    sections: [gmo('Belt Feeder', BC4()), gmo('Transfer Conveyor CV64', BC4()), gmo('Radial Conveyor CV65', BC4([['Tilt Switch', null]]))],
  },
  {
    site: 'GMO', name: 'Crusher 02', detail: 'CPP GMO',
    sections: [
      gmo('Chain Feeder', [['Rotation Detector', 'DI 02 / CH3'], ['Belt Rip Feeder', 'DI 02 / CH2'], ['Limit Switch Material Overload', 'DI 04 / CH15']]),
      gmo('Primary Crusher', [['Rotation Detector (Fix)', 'DI 02 / CH12'], ['Rotation Detector (Loose)', 'DI 02 / CH13'], ['Limit Switch 1 (Benda Keras)', 'DI 03 / CH14'], ['Limit Switch 2 (Benda Keras)', 'DI 03 / CH14']]),
      gmo('Secondary Crusher', [['Rotation Detector (Fix)', 'DI 02 / CH14'], ['Rotation Detector (Loose)', 'DI 02 / CH15'], ['Limit Switch 1 (Benda Keras)', 'DI 03 / CH15'], ['Limit Switch 2 (Benda Keras)', 'DI 03 / CH15']]),
      gmo('Transfer Conveyor 1', longCv({ speed: 'DI 03 / CH15', misAll: 'DI 03 / CH2', rip: 4, ripDi: 'DI 03 / CH4', tilt: 'DI 03 / CH3', pull: 1, pullDi: 'DI 03 / CH1' })),
      // DI misalignment 1 & 2 tertutup di cetakan, dikosongkan
      gmo('Radial Conveyor', longCv({ speed: 'DI 04 / CH5', misAll: 'DI 04 / CH2', mis: [null, null, 'DI 04 / CH2', 'DI 04 / CH2'], rip: 3, ripDi: 'DI 04 / CH4', tilt: 'DI 04 / CH3', pull: 1, pullDi: 'DI 04 / CH1', cw: 'DI 04 / CH14' })),
      gmo('Radial Drive', [['Limit Switch Kanan', 'DI 06 / CH9'], ['Limit Switch Kiri', 'DI 06 / CH10']]),
    ],
  },
  {
    site: 'GMO', name: 'OLC', detail: 'Overland Conveyor',
    sections: [
      gmo('Loading Conveyor', longCv({ speed: 'DI 01 / CH14', misAll: 'DI 01 / CH11', rip: 3, ripDi: 'DI 01 / CH13', tilt: 'DI 01 / CH12', pull: 1, pullDi: 'DI 01 / CH10', cw: 'DI 01 / CH17' })),
      gmo('Overland Conveyor', longCv({ speed: 'DI 02 / CH1', misAll: 'DI 01 / CH30', rip: 4, ripDi: 'DI 02 / CH0', tilt: 'DI 01 / CH31', pull: 2, pullDi: 'DI 01 / CH29', cw: 'DI 02 / CH4' })),
      // DI speed sensor tertutup di cetakan, dikosongkan
      gmo('Transfer Conveyor 2', longCv({ speed: null, misAll: 'DI 02 / CH17', rip: 3, ripDi: 'DI 02 / CH19', tilt: 'DI 02 / CH18', pull: 2, pullDi: 'DI 02 / CH16', cw: 'DI 02 / CH23' })),
      gmo('Reclaim Conveyor', longCv({ speed: 'DI 03 / CH6', misAll: 'DI 03 / CH3', rip: 4, ripDi: 'DI 03 / CH5', tilt: 'DI 03 / CH4', pull: 3, pullDi: 'DI 03 / CH2', cw: 'DI 03 / CH9' })),
    ],
  },
];
/** Objek Safety Device: Suaran per area (Inloading / Outloading / BLC), Gurimbang per area. Dipakai juga untuk database lama. */
export const SAFETY_AREAS_2026_12 = [
  srnArea('Inloading 1', ['CV-11', 'CV-12', 'CV-13']),
  srnArea('Outloading 1', ['CV-14', 'CV-15', 'CV-19']),
  srnArea('Inloading 3', ['CV-46', 'CV-47', 'CV-48']),
  srnArea('BLC', ['CV-18', 'CV-10'], 'batas di dekat ruang elektrik'),
  srnArea('Outloading 3', ['CV-49', 'CV-50']),
  ...SAFETY_GMO,
];

const SAFETY = {
  code: 'safety_device',
  name: 'Pemeriksaan Electric Safety Device',
  short_name: 'Safety Device',
  description: 'Pemeriksaan fungsi safety device conveyor dan crusher per area.',
  icon: 'shield',
  period: 'week',
  subject_label: 'Area',
  fix_hours: 24,
  photo_required: true,
  filler_label: 'Electrician',
  verifier_label: 'Supervisor Electric',
  doc_no: 'DOC IV-ALL-172-3.7.1',
  sort_order: 4,
  header_fields: [{ key: 'no_catatan', label: 'No. catatan', type: 'text' }],
  sections: [],
  subjects: [...SAFETY_AREAS_2026_12, ...SAFETY_SMO_2026_12],
};

/* ---------- Pengujian metal catcher / metal detector (form kertas Suaran F-FPM-01.01 & 01.02) ---------- */
/** 4 metal tester di form kertas; OK = tertarik (metal catcher) / terdeteksi (metal detector). Dipakai juga oleh sql/027. */
export const METAL_TESTERS = ['Besi Plate 3 x 100 x 100 mm', 'Besi Plate 3 x 100 x 200 mm', 'Besi Siku 5 x 80 mm', 'Besi Siku 3 x 200 mm'];
const MC = 'Metal catcher';
/** Unit Suaran dari form 18 Des 2026 */
export const METAL_SRN_2026_12 = [
  { site: 'SRN', name: 'CV-12', detail: 'Metal detector · sensitivitas 1,1' },
  { site: 'SRN', name: 'CV-14', detail: MC },
  { site: 'SRN', name: 'CV-15', detail: MC },
  { site: 'SRN', name: 'CV-47', detail: MC },
  { site: 'SRN', name: 'CV-49', detail: MC },
];
const METAL = {
  code: 'metal_catcher',
  name: 'Pengujian Metal Catcher / Metal Detector',
  short_name: 'Metal Catcher',
  description: 'Pengujian metal catcher dan metal detector dengan metal tester.',
  icon: 'magnet',
  period: 'week',
  subject_label: 'Unit',
  fix_hours: 24,
  photo_required: false,
  filler_label: 'Electrician / Operator CPP',
  verifier_label: 'Electric / CPP Sub Section Head',
  doc_no: 'F-FPM-01.02',
  sort_order: 5,
  header_fields: [
    { key: 'type_test', label: 'Type test', type: 'select', options: ['Bermuatan', 'Tidak bermuatan'] },
    { key: 'sensitivitas', label: 'Sensitivitas (metal detector)', type: 'text' },
    { key: 'operator_cpp', label: 'Operator CPP', type: 'text' },
  ],
  sections: [
    {
      title: 'Metal tester',
      note: 'OK = metal tester ditarik (metal catcher) / terdeteksi (metal detector). NO = tidak ditarik / tidak terdeteksi.',
      items: METAL_TESTERS.map((t, i) => ({ label: String(i + 1), text: t, kind: 'check', severity: 'fix', good: 'OK', bad: 'NO', needs_photo: false })),
    },
  ],
  subjects: [...METAL_SRN_2026_12, ...METAL_SMO_2026_12],
};

/* ---------- Pengukuran pentanahan (grounding) penyalur petir ---------- */
const GROUNDING_POINTS = [
  'CV-12', 'CV-13', 'Workshop FPM Km 28', 'Tower IT KM-28', 'Power House Km 30', 'Counter weight CV-18', 'Tower IT KM-30',
  'BLC (CV-10)', 'Tower IT Office PBO', 'Tower Pos Dermaga', 'Penyalur petir Main tank no. 31', 'Penyalur petir Main tank no. 63A & 63B',
  'Penyalur petir Main tank no. 68 & 69', 'Penyalur petir Main tank no. 70 & 71', 'Penyalur petir Main tank no. 74', 'Tower IT Jembatan timbang',
  'Penyalur petir CV-50', 'Penyalur petir CV-47', 'Penyalur petir CV-48', 'Penyalur petir Lab Sucofindo', 'Penyalur petir PLTS',
];
const GROUNDING_NOTE = 'Besar tahanan dalam Ohm. Batas maksimum 5 Ohm (ubah di Kelola bila standarnya berbeda).';
const VISUAL_NOTE = 'Periksa air terminal (bila ada), down conductor, elektroda bumi, dan sambungan / klem. Bila Rusak, tulis bagian yang rusak.';
export const GROUNDING_SMO_2026_12 = groundingSmo(GROUNDING_NOTE, VISUAL_NOTE);
// kepala form & bagian visual sama dengan sql/028 (server yang formnya sudah dimuat)
const GROUNDING = {
  code: 'grounding',
  name: 'Pengukuran Grounding Penyalur Petir',
  short_name: 'Grounding',
  description: 'Pengukuran grounding resistance dan pemeriksaan visual penyalur petir.',
  icon: 'ground',
  period: 'half',
  subject_label: 'Lokasi',
  fix_hours: 168,
  photo_required: false,
  filler_label: 'Electrician',
  verifier_label: 'Penanggung Jawab Area',
  sort_order: 2,
  measure_photo: true, // foto display earth tester tiap titik (evidence laporan)
  header_fields: [
    { key: 'no_catatan', label: 'No. laporan', type: 'text', prefill: false },
    { key: 'alat', label: 'Earth tester (merk / tipe)', type: 'text' },
    { key: 'alat_sn', label: 'Nomor seri earth tester', type: 'text' },
    { key: 'kalibrasi_tgl', label: 'Tanggal kalibrasi', type: 'date', prefill: true },
    { key: 'kalibrasi_exp', label: 'Kalibrasi berlaku sampai', type: 'date', prefill: true },
    { key: 'metode', label: 'Metode ukur', type: 'select', options: ['3 titik', 'Clamp'] },
    { key: 'cuaca', label: 'Cuaca', type: 'select', options: ['Cerah', 'Berawan', 'Hujan'], prefill: false },
    { key: 'tanah', label: 'Kondisi tanah', type: 'select', options: ['Kering', 'Lembap', 'Basah'], prefill: false },
  ],
  sections: [],
  subjects: [
    {
      site: 'SRN',
      name: 'Suaran - BMO 1',
      detail: 'Titik grounding & penyalur petir',
      sections: [
        {
          title: 'Titik grounding',
          note: GROUNDING_NOTE,
          items: GROUNDING_POINTS.map((t, i) => ms(String(i + 1), t, 'Ohm', { spec: 'Titik A', max_value: 5, severity: 'fix', needs_photo: false })),
        },
        {
          title: 'Pemeriksaan visual',
          note: VISUAL_NOTE,
          items: GROUNDING_POINTS.map((t, i) => ck(String(i + 1), t, { severity: 'fix', good: 'Baik', bad: 'Rusak' })),
        },
      ],
    },
    ...GROUNDING_SMO_2026_12,
  ],
};

/* ---------- Pemeriksaan jembatan timbang ---------- */
const baikBuruk = { severity: 'fix', good: 'Baik', bad: 'Buruk' };

/** Jumlah load cell jembatan timbang Suaran; tiap load cell punya satu modul SSC. */
export const WEIGHBRIDGE_LOAD_CELLS = 14;
/** Butir per load cell: kondisi load cell (a-c) lalu modul SSC-nya (d-g). */
export const LOAD_CELL_ITEMS = [
  ck('a', 'Posisi load cell', baikBuruk),
  ck('b', 'Kebersihan load cell', baikBuruk),
  ck('c', 'Kondisi kabel load cell', baikBuruk),
  ck('d', 'Modul SSC: kondisi fisik & box (utuh, tertutup rapat, tidak berkarat)', baikBuruk),
  ck('e', 'Modul SSC: lampu indikator / status menyala normal', baikBuruk),
  ck('f', 'Modul SSC: kabel & terminal kencang, tidak terkelupas', baikBuruk),
  ck('g', 'Modul SSC: bagian dalam kering, bersih dari air & kotoran', baikBuruk),
];
export const loadCellTitle = (n) => `Load cell ${n} & modul SSC`;

const WEIGHBRIDGE = {
  code: 'weighbridge',
  name: 'Pemeriksaan Jembatan Timbang',
  short_name: 'Jembatan Timbang',
  description: 'Pemeriksaan jembatan timbang, load cell, modul SSC, dan control room.',
  icon: 'scale',
  period: 'week',
  subject_label: 'Unit',
  fix_hours: 72,
  photo_required: true,
  filler_label: 'Electrician',
  verifier_label: 'Sub Section Head',
  doc_no: 'DOK IV-ALL-173-3.7.1',
  sort_order: 6,
  // setiap isian dikabarkan ke grup WhatsApp (bawaan semua form yang tidak per shift / harian, lihat forms/bootstrap.js)
  header_fields: [{ key: 'no_catatan', label: 'No. catatan', type: 'text' }],
  sections: [
    {
      title: 'Jembatan & area',
      items: [
        ck('1', 'Struktur plat jembatan', baikBuruk),
        ck('2', 'Kondisi penerangan area timbangan', baikBuruk),
        ck('3', 'Lampu indikasi traffic light', baikBuruk),
      ],
    },
    ...Array.from({ length: WEIGHBRIDGE_LOAD_CELLS }, (_, i) => ({
      title: loadCellTitle(i + 1),
      items: LOAD_CELL_ITEMS,
    })),
    {
      title: 'Control room timbangan',
      items: [
        ck('1', 'Kondisi APAR (control room timbangan)', baikBuruk),
        ck('2', 'Display Fairbank (mesin timbang)', baikBuruk),
        ck('3', 'Zeroing position', baikBuruk),
        ck('4', 'Pembacaan nilai timbang', baikBuruk),
        ck('5', 'Kebersihan control room timbangan', baikBuruk),
      ],
    },
    {
      title: 'Lainnya',
      note: 'Untuk deviasi yang itemnya tidak ada di atas. Pilih Ada, lalu tulis deviasinya di catatan dan lampirkan foto.',
      items: [1, 2, 3].map((n) => ck(String(n), `Deviasi lain ${n}`, { severity: 'fix', good: 'Tidak ada', bad: 'Ada', required: n === 1 })),
    },
  ],
  subjects: [{ site: 'SRN', name: 'Jembatan Timbang', detail: 'Suaran', sections: [] }],
};

/* ---------- daftar trafo semua site (dokumen "Jalur Distribusi Power all site PT. BC") ---------- */
/*
 * Nama mengikuti equipment terdekat: trafo di sisi beban = nama bebannya (mis. Trafo CR01);
 * di sisi sumber = asal dayanya (PLTU / PLTS / PLN), "Incoming" bila menurunkan tegangan sumber ke bus 380 V
 * power house, "Outgoing" bila menaikkan tegangan bus 380 V ke jaringan 20 kV / 6,6 kV.
 * Beban yang disuplai langsung dari bus 380 V (tanpa trafo) tidak dicantumkan.
 */
const tr = (site, name, ratio, kva, about) => ({ site, name, detail: `${ratio} kV · ${kva} kVA · ${about}`, sections: [] });
export const TRAFO_JALUR_2026_12 = [
  // Lati
  tr('LMO', 'Trafo Incoming PLTU', '20/0,38', 3000, 'Sumber: PLTU Lati (3x7 MW) ke bus 380 V PH Lati'),
  tr('LMO', 'Trafo Outgoing 20 kV', '0,38/20', 3000, 'Bus 380 V PH Lati ke Cubicle SM6 jaringan 20 kV'),
  tr('LMO', 'Trafo BLC01', '20/0,38', 1000, 'Beban: CV05 200 kW, CV29 200 kW, VF01 45 kW'),
  tr('LMO', 'Trafo BLC02', '20/0,38', 1000, 'Beban: CV36 315 kW, CV35 90 kW, CV34 132 kW'),
  tr('LMO', 'Trafo CV28', '20/0,38', 400, 'Beban: CV28 132 kW'),
  tr('LMO', 'Trafo WS', '20/0,38', 400, 'Beban: Office FPM, Office Logistic, WS FPM'),
  tr('LMO', 'Trafo MTL', '20/0,38', 400, 'Beban: WMP Gab., B. Plant, Filling Fuel'),
  tr('LMO', 'Trafo SCI', '20/0,38', 60, 'Beban: Office SCI, Office Shipping'),
  tr('LMO', 'Trafo CR01', '20/0,38', 1000, 'Beban: CF01, PC, SC, CV56, CV57, CV02'),
  tr('LMO', 'Trafo CR07', '20/0,38', 1000, 'Beban: CF07, PC, SC, CV26, CV27'),
  tr('LMO', 'Trafo CR09', '20/0,38', 1000, 'Beban: CF07, PC, SC, CV37, CV52'),
  tr('LMO', 'Trafo Enviro', '20/0,38', 50, 'Beban: Office Enviro'),
  tr('LMO', 'Trafo Handak', '20/0,38', 50, 'Beban: Handak, Nursery'),
  // Binungan KM01
  tr('BMO', 'Trafo Incoming PLTU', '20/0,38', 3000, 'Sumber: PLTU Lati (3x7 MW) ke bus 380 V PH Binungan'),
  tr('BMO', 'Trafo Outgoing 20 kV', '0,38/20', 3000, 'Bus 380 V PH Binungan ke Cubicle SM6 jaringan 20 kV'),
  tr('BMO', 'Trafo Office BMO', '20/0,38', 250, 'Beban: Office BMO, H_MTL (di diagram tertulis 0,380/20 kV)'),
  tr('BMO', 'Trafo WB02', '20/0,38', 250, 'Beban: WB02, Handak (di diagram tertulis 0,380/20 kV)'),
  tr('BMO', 'Trafo WS MTL', '20/0,38', 250, 'Beban: WS MTL (di diagram tertulis 0,380/20 kV)'),
  tr('BMO', 'Trafo CPP', '20/0,38', 160, 'Beban: CPP, WB01, MTL_H (di diagram tertulis 0,380/20 kV)'),
  tr('BMO', 'Trafo CR12', '20/0,38', 1600, 'Beban: CF12, FB02, CV53, SC12, CV54'),
  tr('BMO', 'Trafo TL03', '20/0,38', 630, 'Beban: RF02, CV51'),
  tr('BMO', 'Trafo TL04', '20/0,38', 630, 'Beban: CV55'),
  tr('BMO', 'Trafo CR11', '20/0,38', 1000, 'Beban: CR11 (CF11, FB01, CV40, SC11, CV41) dan CR13 (CF13, PC13, CV62)'),
  tr('BMO', 'Trafo CS', '20/0,38', 1600, 'Beban: CS 2x400 kW'),
  // Suaran
  tr('SRN', 'Trafo Incoming PLTU', '20/0,38', 4000, 'Sumber: PLTU Lati (3x7 MW) ke bus 380 V PH Suaran'),
  tr('SRN', 'Trafo Incoming PLTS Suaran', '20/0,38', 1000, 'Sumber: PLTS Suaran 720 kWp ke bus 380 V PH Suaran'),
  tr('SRN', 'Trafo Outgoing 6,6 kV 2500 kVA', '0,38/6,6', 2500, 'Bus 380 V PH Suaran ke jaringan 6,6 kV: RIM MTL, Hydrant, IL01, Ex. IL02'),
  tr('SRN', 'Trafo Outgoing 6,6 kV 2000 kVA', '0,38/6,6', 2000, 'Bus 380 V PH Suaran ke jaringan 6,6 kV: IL03, OL02'),
  tr('SRN', 'Trafo RIM MTL', '6,6/0,38', 200, 'Beban: RIM MTL'),
  tr('SRN', 'Trafo Hydrant', '6,6/0,38', 160, 'Beban: Hydrant, Main Tank 74'),
  tr('SRN', 'Trafo IL01', '6,6/0,38', 1000, 'Beban: CV11, CV12, CV13, CV14, CV15, CV19, Office CPP'),
  tr('SRN', 'Trafo Ex. IL02', '6,6/0,38', 1000, 'Beban: Ex. IL02'),
  tr('SRN', 'Trafo IL03', '6,6/0,38', 1000, 'Beban: CV46, CV47, CV48'),
  tr('SRN', 'Trafo OL02', '6,6/0,38', 1000, 'Beban: CV49, CV50'),
  // Sambarata
  tr('SMO', 'Trafo Incoming PLN', '20/0,38', 1250, 'Sumber: PLN langganan I3/1,1 MVA ke bus 380 V PH Sambarata'),
  tr('SMO', 'Trafo Outgoing 20 kV CR10', '0,38/20', 1000, 'Bus 380 V PH Sambarata ke jaringan 20 kV menuju CR10'),
  tr('SMO', 'Trafo CR10', '20/0,38', 1000, 'Beban: CF10, PC10, CV38, RS10, SC10, CV39'),
  // Gurimbang
  tr('GMO', 'Trafo Incoming PLN 1', '20/0,38', 2000, 'Sumber: PLN langganan I3/2,2 MVA ke bus 380 V (Utility, CR14, BLC)'),
  tr('GMO', 'Trafo Incoming PLN 2', '20/0,38', 2000, 'Sumber: PLN langganan I3/2,2 MVA ke bus 380 V (OLC, CR02)'),
  tr('GMO', 'Trafo Outgoing 20 kV BLC', '0,38/20', 630, 'Bus 380 V ke SKTM 20 kV menuju BLC'),
  tr('GMO', 'Trafo BLC', '20/0,38', 630, 'Beban: CV66, CV67, CV68'),
  tr('GMO', 'Trafo Outgoing 20 kV CR02', '0,38/20', 630, 'Bus 380 V ke SKTM 20 kV menuju CR02'),
  tr('GMO', 'Trafo CR02', '20/0,38', 630, 'Beban: CF02, PC02, CV08, SC02, CV09'),
];

/* nilai ukur yang hanya dicatat (tanpa batas) */
const note = { severity: 'note', needs_photo: false };

/* ---------- Pemeriksaan transformator (bulanan, dengan butir tahunan) ---------- */
const goodBad = { severity: 'fix', good: 'Good', bad: 'Bad' };
const cuaca = { key: 'cuaca', label: 'Kondisi cuaca', type: 'select', options: ['Cerah', 'Berawan', 'Hujan'] };
const RSTPE = [
  { key: 'r', label: 'R - PE' },
  { key: 's', label: 'S - PE' },
  { key: 't', label: 'T - PE' },
];
const yearly = { required: false, needs_photo: false };
const TRAFO = {
  code: 'trafo',
  name: 'Pemeriksaan Trafo',
  short_name: 'Trafo',
  description: 'Pemeriksaan tegangan, load, oil, bushing, dan kebersihan trafo, termasuk megger dan grounding tahunan.',
  icon: 'transformer',
  period: 'month',
  subject_label: 'Trafo',
  fix_hours: 72,
  photo_required: true,
  filler_label: 'Electrician',
  verifier_label: 'Supervisor Electric',
  sort_order: 7,
  header_fields: [cuaca],
  sections: [
    {
      title: 'Pengukuran',
      note: 'Berdasarkan metering yang terpasang, atau alat ukur bila memungkinkan. Kosongkan bila tidak ada (NA).',
      items: [
        ms('1', 'Tegangan primer', 'V', note),
        ms('2', 'Tegangan sekunder', 'V', note),
        ms('3', 'Load', 'kW', note),
        ms('4', 'Oil temperature', '°C', { ...note, required: false }),
        ms('5', 'Oil pressure', 'psi', { ...note, required: false }),
        ms('6', 'Oil level', '%', { ...note, required: false }),
      ],
    },
    {
      title: 'Tangki',
      items: [ck('1', 'Korosi (corrosion)', goodBad), ck('2', 'Kebocoran (leakage)', goodBad), ck('3', 'Drain valve', { ...goodBad, required: false })],
    },
    { title: 'Sirip pendingin', items: [ck('1', 'Kebocoran (leakage)', goodBad)] },
    {
      title: 'Bushing',
      items: [ck('1', 'Korosi (corrosion)', goodBad), ck('2', 'Kebocoran (leakage)', goodBad), ck('3', 'Kebersihan (cleanliness)', goodBad)],
    },
    {
      title: 'Kondisi lain',
      items: [ck('1', 'Suara (tidak ada suara abnormal)', goodBad), ck('2', 'Bau (tidak ada bau abnormal)', goodBad), ck('3', 'Kebersihan dari tanaman liar', goodBad)],
    },
    {
      title: 'Tahunan · pengukuran',
      note: 'Diisi saat pemeriksaan tahunan; pada pemeriksaan bulanan boleh dilewati.',
      items: [
        { label: '1', text: 'Megger primer', kind: 'measure', unit: 'MOhm', fields: RSTPE, severity: 'note', ...yearly },
        { label: '2', text: 'Megger sekunder', kind: 'measure', unit: 'MOhm', fields: RSTPE, severity: 'note', ...yearly },
        ms('3', 'Resistance grounding', 'Ohm', { max_value: 5, severity: 'fix', ...yearly }),
      ],
    },
    {
      title: 'Tahunan · bushing & peralatan',
      note: 'Diisi saat pemeriksaan tahunan; pada pemeriksaan bulanan boleh dilewati.',
      items: [
        ck('1', 'Cleaning bushing', { severity: 'fix', good: 'Selesai', bad: 'Belum', ...yearly }),
        ck('2', 'Re-torque bushing', { severity: 'fix', good: 'Selesai', bad: 'Belum', ...yearly }),
        ck('3', 'Leakage check', { ...goodBad, ...yearly }),
        ck('4', 'Temperature gauge', { ...goodBad, ...yearly }),
        ck('5', 'Pressure gauge', { ...goodBad, ...yearly }),
        ck('6', 'Level meter', { ...goodBad, ...yearly }),
      ],
    },
  ],
  subjects: [
    // KM-28 & KM-30 (daftar awal) diganti daftar trafo dari dokumen jalur distribusi power (sql/022)
    ...TRAFO_JALUR_2026_12,
  ],
};
/* ---------- Checklist pemeriksaan oil trap (Power House) ---------- */
const yn = { severity: 'fix', good: 'Y', bad: 'N' };
const OIL_TRAP = {
  code: 'oil_trap',
  name: 'Pemeriksaan Oil Trap',
  short_name: 'Oil Trap',
  description: 'Pemeriksaan bak dan saluran oil trap.',
  icon: 'drop',
  period: 'week',
  subject_label: 'Lokasi',
  fix_hours: 72,
  photo_required: true,
  filler_label: 'Pemeriksa',
  verifier_label: 'Penanggung Jawab Area',
  doc_no: 'DOKIV-ALL-28-3.7.5',
  sort_order: 11,
  sections: [
    {
      title: 'Pemeriksaan bak oil trap',
      note: 'Bila ada yang "N": tulis tindakan, dan isi rencana tanggal perbaikan / pembersihan.',
      items: [
        ck('1', 'Tidak tercampur air hujan', yn),
        ck('2', 'Kondisi bangunan baik / tidak bocor', yn),
        ck('3', 'Bersih dari lumpur / sampah', yn),
        ck('4', 'Bersih dari minyak', yn),
      ],
    },
    {
      title: 'Pemeriksaan saluran oil trap',
      items: [ck('1', 'Tidak tercampur air hujan', yn), ck('2', 'Kondisi saluran baik / tidak bocor', yn), ck('3', 'Bersih dari lumpur / sampah', yn)],
    },
  ],
  subjects: [{ site: 'SRN', name: 'Power House', detail: 'Oil trap power house', sections: [] }],
};

/* ---------- Panel Binungan (daftar dari user, 6 Desember 2026) ---------- */
/** MCC Binungan memakai form panel room; butir 6, 7, 12 di kertas (metering, lampu indikasi, kabel grounding) jadi bagian khusus. */
export const PANEL_BMO = [
  ['MCC01', 'CR-03 & CR-04'],
  ['MCC02', 'TL-01 & TL-02'],
  ['MCC03', 'TL-03'],
  ['MCC04', 'CR-11'],
  ['MCC05', 'TL-04'],
  ['MCC06', 'CR-12'],
  ['MCC07', 'Panel Sinkron'],
  ['MCC08', 'Cubicle'],
].map(([name, detail]) => ({
  site: 'BMO',
  name,
  detail,
  sections: [
    {
      title: 'Metering, indikasi & grounding',
      items: [ck('10', 'Metering / display', baikBuruk), ck('11', 'Lampu indikasi', baikBuruk), ck('12', 'Kondisi kabel grounding', baikBuruk)],
    },
  ],
}));
/** Panel pompa Binungan memakai form box local control (LCS), 2 panel per pompa. */
export const LCS_BMO = ['TL-04', 'WMP', 'KM3'].flatMap((p) => [1, 2].map((n) => ({ site: 'BMO', name: `Pompa ${p} Panel ${n}`, sections: [] })));

/* ---------- Pemeriksaan panel room / MCC (tiap 2 minggu) ---------- */
const PANEL = {
  code: 'panel',
  name: 'Pemeriksaan Panel Room / MCC',
  short_name: 'Panel / MCC',
  description: 'Pemeriksaan pendingin, kebersihan, APAR, wiring diagram, koneksi, dan kabel panel room / MCC.',
  icon: 'panel',
  period: 'biweek',
  subject_label: 'Panel',
  fix_hours: 72,
  photo_required: true,
  filler_label: 'Electrician',
  verifier_label: 'Supervisor Electric',
  doc_no: 'DOK IV-ALL-173-3.7.1',
  sort_order: 8,
  header_fields: [{ key: 'no_catatan', label: 'No. catatan', type: 'text' }],
  sections: [
    {
      title: 'Panel room',
      note: 'Butir 1 s/d 3 untuk panel di dalam ruangan; lewati bila panel di luar ruangan.',
      items: [
        ck('1', 'Kondisi alat pendingin / AC (panel room)', { ...baikBuruk, required: false }),
        ck('2', 'Kebersihan ruangan panel', { ...baikBuruk, required: false }),
        ck('3', 'Kondisi APAR (panel room)', { ...baikBuruk, required: false }),
        ck('4', 'Wiring diagram panel', baikBuruk),
      ],
    },
    {
      title: 'Kondisi fisik panel',
      items: [
        ck('5a', 'Kabel gland masih lengkap', baikBuruk),
        ck('5b', 'Tidak ada lubang yang tidak terpakai', baikBuruk),
        ck('5c', 'Kondisi panel tidak berkarat', baikBuruk),
        ck('5d', 'Kondisi panel tidak hancur', baikBuruk),
      ],
    },
    {
      title: 'Bagian dalam panel',
      items: [
        ck('6', 'Kebersihan di dalam panel', baikBuruk),
        ck('7', 'Kekencangan koneksi', baikBuruk),
        ck('8', 'Kerapian kabel (teridentifikasi)', baikBuruk),
        ck('9', 'Kondisi isolasi kabel', baikBuruk),
      ],
    },
  ],
  subjects: [
    ...['MCC 1', 'MCC 2', 'MCC 4', 'MCC 5'].map((name) => ({ site: 'SRN', name, detail: 'Suaran', sections: [] })),
    ...['CV-14', 'CV-15'].map((cv) => ({
      site: 'SRN',
      name: `Panel Metal Catcher ${cv}`,
      detail: 'Suaran',
      sections: [{ title: 'Metering & indikasi', items: [ck('10', 'Metering / display', baikBuruk), ck('11', 'Lampu indikasi', baikBuruk)] }],
    })),
    ...PANEL_BMO,
  ],
};

/* ---------- Pemeriksaan box local control (LCS) panel pompa (tiap 2 minggu) ---------- */
const LCS = {
  code: 'lcs',
  name: 'Pemeriksaan Box Local Control (LCS)',
  short_name: 'Box Local Control (LCS)',
  description: 'Pemeriksaan selector switch, lampu indikasi, koneksi, dan kabel box local control panel pompa.',
  icon: 'panel',
  period: 'biweek',
  subject_label: 'Panel',
  fix_hours: 72,
  photo_required: true,
  filler_label: 'Electrician',
  verifier_label: 'Supervisor Electric',
  doc_no: null, // nomor form di kertas masih kosong
  sort_order: 9,
  header_fields: [{ key: 'no_catatan', label: 'No. catatan', type: 'text' }],
  sections: [
    {
      title: 'Kondisi fisik panel',
      items: [
        ck('1', 'Kondisi fisik panel secara umum', baikBuruk),
        ck('2', 'Kabel gland masih lengkap', baikBuruk),
        ck('3', 'Tidak ada lubang yang tidak terpakai', baikBuruk),
        ck('4', 'Kondisi panel tidak berkarat', baikBuruk),
        ck('5', 'Kondisi panel tidak hancur', baikBuruk),
      ],
    },
    { title: 'Kontrol & indikasi', items: [ck('6', 'Selector switch', baikBuruk), ck('7', 'Lampu indikasi', baikBuruk)] },
    {
      title: 'Bagian dalam panel',
      items: [ck('8', 'Kebersihan di dalam panel', baikBuruk), ck('9', 'Kekencangan koneksi', baikBuruk), ck('10', 'Kerapian kabel (teridentifikasi)', baikBuruk)],
    },
  ],
  subjects: LCS_BMO,
};

/* ---------- Pemeriksaan motor listrik: koneksi terminal (tiap kuartal) ---------- */
const brk = { severity: 'fix', good: 'Baik', bad: 'Rusak / kurang' };
const opt = { required: false, needs_photo: false };
const MOTOR_TERMINAL = {
  code: 'motor_terminal',
  name: 'Pengujian Megger dan Pemeriksaan Terminal Motor',
  short_name: 'Megger Test',
  description: 'Pengujian insulation resistance (megger), winding resistance, dan no load test motor, termasuk pemeriksaan terminal dan fisik.',
  icon: 'motor',
  period: 'quarter',
  subject_label: 'Motor',
  fix_hours: 168,
  photo_required: true,
  filler_label: 'Electrician',
  verifier_label: 'Supervisor Electric',
  sort_order: 3,
  header_fields: [
    { key: 'inv_no', label: 'Inv. no.', type: 'text' },
    { key: 'merk', label: 'Merk', type: 'text' },
    { key: 'type', label: 'Type', type: 'text' },
    { key: 'voltage', label: 'Voltage', type: 'text' },
    { key: 'rpm', label: 'rpm', type: 'text' },
    { key: 'test_volt', label: 'Volt uji isolasi', type: 'select', options: ['250 V', '500 V', '1000 V'] },
  ],
  sections: [
    {
      title: 'Insulation resistance test',
      note: 'Standar minimal 1 MOhm. Antar fasa diukur hanya bila koneksi star / delta dilepas.',
      items: [
        ['1', 'Insulation resistance fasa ke ground', ['U - G', 'V - G', 'W - G'], true],
        // koneksi star / delta terpasang: antar fasa terbaca mendekati 0, jadi tidak diwajibkan
        ['2', 'Insulation resistance antar fasa', ['U - V', 'U - W', 'V - W'], false],
      ].map(([label, text, pairs, required]) => ({
        ...opt,
        label,
        text,
        kind: 'measure',
        unit: 'MOhm',
        fields: pairs.map((l) => ({ key: l.replace(/ - /, '').toLowerCase(), label: l })),
        min_value: 1,
        severity: 'fix',
        required,
      })),
    },
    {
      title: 'Koneksi terminal',
      note: 'Periksa kotak terminal, plat isolator, kekencangan baut & mur terminal, dan jumper.',
      items: [
        ck('1', 'Terminal box (kotak terminal)', brk),
        ck('2', 'Terminal plate (plat isolator)', brk),
        ck('3', 'Terminal bolts & nuts (kekencangan)', brk),
        ck('4', 'Jumper delta / star (D / Y)', brk),
      ],
    },
    {
      title: 'Pemeriksaan fisik',
      items: [
        ck('5', 'Fin (sirip-sirip)', brk),
        ck('6', 'Fan guard (tutup kipas)', brk),
        ck('7', 'Outer shaft (poros luar)', brk),
        ck('8', 'Painting (kondisi cat)', brk),
        ck('9', 'Nipple grease', brk),
        ck('10', 'Fan', brk),
        ck('11', 'Drive end bearing', brk),
        ck('12', 'Non drive end bearing', brk),
      ],
    },
    {
      title: 'Winding resistance test',
      note: 'Diisi bila diuji. Ketiga hasil harus sama (equal).',
      items: [
        {
          label: '1',
          text: 'Winding resistance',
          kind: 'measure',
          unit: 'Ohm',
          fields: [
            { key: 'u', label: 'U1 - U2' },
            { key: 'v', label: 'V1 - V2' },
            { key: 'w', label: 'W1 - W2' },
          ],
          severity: 'note',
          ...opt,
        },
      ],
    },
    {
      title: 'No load test',
      note: 'Diisi bila diuji.',
      items: [
        { label: '1', text: 'Tegangan', kind: 'measure', unit: 'V', fields: [{ key: 'r', label: 'R' }, { key: 's', label: 'S' }, { key: 't', label: 'T' }], severity: 'note', ...opt },
        { label: '2', text: 'Arus', kind: 'measure', unit: 'A', fields: [{ key: 'r', label: 'R' }, { key: 's', label: 'S' }, { key: 't', label: 'T' }], severity: 'note', ...opt },
        ms('3', 'Frekuensi', 'Hz', { severity: 'note', ...opt }),
      ],
    },
  ],
  // motor utama dari form pengukuran arus (motor sampler bisa ditambah di Kelola)
  subjects: [
    ['Inloading 1', [['CV-11', 45], ['CV-12', 132], ['CV-13', 200], ['Tripercar CV-13', 5.5]]],
    ['Inloading 3', [['CV-46', 55], ['CV-47', 132], ['CV-48', 200], ['Tripercar CV-48', 5.5]]],
    ['Outloading', [['CV-10 Motor 1', 200], ['CV-10 Motor 2', 200], ['CV-14', 132], ['CV-15', 132], ['CV-18 Motor 1', 400], ['CV-18 Motor 2', 400], ['CV-19', 45], ['CV-49', 315], ['CV-50', 315]]],
    ['Pompa', [['Pompa KM-23 Motor 1', 37], ['Pompa KM-23 Motor 2', 37], ['Pompa KM-30', 11]]],
  ]
    .flatMap(([area, list]) => list.map(([name, kw]) => ({ site: 'SRN', name, detail: `${area} · ${kw} kW`, sections: [] })))
    // Lati, Binungan, Sambarata, Gurimbang
    .concat(MOTOR_TERMINAL_2026_12),
};

export const FORM_SEED = [TOOLS_MONTHLY, AMPERE, SAFETY, METAL, GROUNDING, WEIGHBRIDGE, TRAFO, OIL_TRAP, PANEL, LCS, MOTOR_TERMINAL];
