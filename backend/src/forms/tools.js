import { query, tx } from '../db.js';

/*
 * Butir alat (form Inspeksi Tools & Equipment).
 * Data alat disimpan di form_items.attrs = {model, brand, qty, qty_unit, note};
 * kolom spec disusun dari data itu supaya tampilan, arsip isian, dan unduhan tetap sama seperti sebelumnya.
 */

const clean = (v) => (v == null ? '' : String(v).trim());

/** "model · merek · jumlah satuan · keterangan" (bagian kosong dilewati). */
export function toolSpec(a) {
  if (!a) return null;
  const qty = a.qty != null && a.qty !== '' ? `${String(a.qty).replace('.', ',')} ${clean(a.qty_unit)}`.trim() : clean(a.qty_unit);
  const s = [clean(a.model), clean(a.brand), qty, clean(a.note)].filter(Boolean).join(' · ');
  return s ? s.slice(0, 200) : null;
}

/** Rapikan data alat dari kiriman: teks kosong jadi null, jumlah angka. */
export function cleanAttrs(a) {
  if (!a) return null;
  const out = {
    model: clean(a.model) || null,
    brand: clean(a.brand) || null,
    qty: a.qty != null && a.qty !== '' && Number.isFinite(Number(a.qty)) ? Number(a.qty) : null,
    qty_unit: clean(a.qty_unit) || null,
    note: clean(a.note) || null,
  };
  return Object.values(out).some((v) => v != null) ? out : null;
}

/* ---------- tambahan alat dari form kertas "Inspeksi Peralatan" ESUA, 1 Desember 2026 (inspeksi November 2026) ---------- */

const T = (text, model, brand, qty, qty_unit, note = null) => ({ text, attrs: cleanAttrs({ model, brand, qty, qty_unit, note }) });

/**
 * Alat yang ada di form kertas tetapi belum ada di daftar awal (72 alat). Alat yang sudah ada dibiarkan.
 * Nomor kertas ditulis di komentar. Urutan = urutan di kertas.
 */
const SPANNER_TITLE = 'Kunci pas / ring';
export const TOOLS_PDF_2026_11 = [
  { section: 'Peralatan', items: [
    T('High Voltage Insulation Tester', 'KEW 3127', 'KYORITSU', 1, 'Unit'), // 3
    T('Multi Tester', '1587', 'FLUKE', 1, 'Set'), // 5
    T('Combination Plier', null, 'TEKIRO', 1, 'Pcs'), // 6
    T('Cutting Plier (Tang Potong)', null, null, 1, 'Pcs'), // 8
  ] },
  { section: 'Screwdriver', items: [
    T('Screwdriver Cross (+) PH 2', '900-PH 2', 'ELORA', 1, 'Pcs'), // 11
    T('Screwdriver Cross (+) PH 1', '910-PH 1', 'ELORA', 1, 'Pcs'), // 12
    T('Screwdriver Flat (-) 1,2 x 8,0', '900-1.2 x 8.0', 'ELORA', 1, 'Pcs'), // 13
    T('Screwdriver Flat (-) 1,0 x 5,5', '900-1.0 x 5.5', 'ELORA', 1, 'Pcs'), // 14
    T('Screwdriver Flat (-) 0,6 x 3,5', '900-0.6 x 3.5', 'ELORA', 1, 'Pcs'), // 15
    T('Screwdriver Flat (-) 0,4 x 2,5', '900-0.4 x 2.5', 'ELORA', 1, 'Pcs'), // 16
  ] },
  // 17-41
  { section: SPANNER_TITLE, after: 'Double open ended spanner', items: [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 30, 32]
    .map((n) => T(`Kunci Pas/Ring ${n}`, null, 'ELORA', 1, 'Pcs')) },
  { section: 'Peralatan', items: [
    T('Water Pump Plier (Adjustable)', '250 mm - 10"', 'ELORA', 1, 'Pcs'), // 44
  ] },
  { section: 'APD & perlengkapan lain', items: [
    T('Radio HT', 'TC-580', 'HYT', 2, 'Set', 'MTL-HT2228'), // 73
    T('Box LOTO', null, null, 1, 'Pcs'), // 75
  ] },
  { section: 'Peralatan', items: [
    T('Wrench Set Socket', 'Set SKT 3/8 DR 20', 'PROTO', 2, 'Set'), // 78
    T('Wrench (Pembuka Filter)', null, 'CAT', 1, 'Pcs'), // 79
    T('Hole Saw Set (Mata Bor Plong)', '13 mm (2 pcs), 16, 19, 29, 35, 45, 48 mm', 'TCT', 1, 'Set'), // 80
    T('Thermal Camera', 'TKTI 21', 'SKF', 1, 'Set', 'Milik P&C'), // 81
    T('Kunci Filter', null, 'TENKA', 1, 'Pcs'), // 82
  ] },
];

const FLAG = '_upgrade_tools_pdf_2026_11';
const key = (text, spec) => `${clean(text).toLowerCase()}|${clean(spec).toLowerCase()}`;

/**
 * Tambahkan alat dari form kertas ke objek "Electric Suaran (ESUA)" sekali saja (ditandai di settings).
 * Alat yang sudah ada (nama + keterangan sama) dilewati, butir lama dan isian lama tidak diubah.
 * Nomor butir melanjutkan nomor terakhir (73, 74, ...).
 */
export async function addToolsFromPdf(log = console.log, groups = TOOLS_PDF_2026_11) {
  if ((await query('SELECT 1 FROM settings WHERE key = $1', [FLAG])).rowCount) return;
  const added = await tx(async (c) => {
    const setFlag = () => c.query(`INSERT INTO settings (key, value) VALUES ($1, 'true'::jsonb) ON CONFLICT (key) DO NOTHING`, [FLAG]);
    const t = (await c.query(`SELECT id FROM form_types WHERE code = 'tools_monthly'`)).rows[0];
    const subj = t
      ? (
          await c.query(
            `SELECT s.id FROM form_subjects s JOIN sites x ON x.id = s.site_id
              WHERE s.form_type_id = $1 AND x.code = 'SRN' AND lower(s.name) LIKE 'electric suaran%' ORDER BY s.id LIMIT 1`,
            [t.id],
          )
        ).rows[0]
      : null;
    if (!subj) {
      await setFlag();
      return -1;
    }
    const secs = (await c.query('SELECT id, title, sort_order FROM form_sections WHERE subject_id = $1 ORDER BY sort_order, id', [subj.id])).rows;
    const items = (
      await c.query('SELECT i.text, i.spec, i.label FROM form_items i JOIN form_sections s ON s.id = i.section_id WHERE s.subject_id = $1', [subj.id])
    ).rows;
    const have = new Set(items.map((i) => key(i.text, i.spec)));
    let no = Math.max(0, ...items.map((i) => (/^\d+$/.test(clean(i.label)) ? Number(i.label) : 0)));
    const bySecTitle = (title) => secs.find((s) => s.title.trim().toLowerCase() === title.toLowerCase());

    async function sectionId(title, after) {
      const found = bySecTitle(title);
      if (found) return found.id;
      const anchor = after ? bySecTitle(after) : null;
      let order;
      if (anchor) {
        await c.query('UPDATE form_sections SET sort_order = sort_order + 1 WHERE subject_id = $1 AND sort_order > $2', [subj.id, anchor.sort_order]);
        for (const s of secs) if (s.sort_order > anchor.sort_order) s.sort_order += 1;
        order = anchor.sort_order + 1;
      } else order = Math.max(0, ...secs.map((s) => s.sort_order)) + 1;
      const { rows } = await c.query('INSERT INTO form_sections (form_type_id, subject_id, title, sort_order) VALUES ($1,$2,$3,$4) RETURNING id', [
        t.id, subj.id, title, order,
      ]);
      secs.push({ id: rows[0].id, title, sort_order: order });
      return rows[0].id;
    }

    let n = 0;
    for (const g of groups) {
      const todo = g.items.filter((it) => !have.has(key(it.text, toolSpec(it.attrs))));
      if (!todo.length) continue;
      const sid = await sectionId(g.section, g.after);
      for (const it of todo) {
        no += 1;
        const spec = toolSpec(it.attrs);
        await c.query(
          `INSERT INTO form_items (form_type_id, section_id, sort_order, label, text, spec, attrs, kind, severity, good_label, bad_label, needs_photo)
           VALUES ($1,$2,(SELECT COALESCE(max(sort_order),0) + 1 FROM form_items WHERE section_id = $2),$3,$4,$5,$6::jsonb,'check','fix','Ya','Tidak',false)`,
          [t.id, sid, String(no), it.text, spec, JSON.stringify(it.attrs)],
        );
        have.add(key(it.text, spec));
        n += 1;
      }
    }
    await setFlag();
    return n;
  });
  if (added >= 0) log(`[seed] tools ESUA: ${added} alat dari form inspeksi 1 Des 2026 ditambahkan`);
}
