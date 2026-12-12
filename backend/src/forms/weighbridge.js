import { query, tx } from '../db.js';
import { LOAD_CELL_ITEMS, WEIGHBRIDGE_LOAD_CELLS, loadCellTitle } from './seed.js';

/*
 * Jembatan timbang Suaran: dari 7 menjadi 14 load cell, dan tiap load cell ditambah pengecekan modul SSC-nya.
 * Untuk database yang form jembatan timbangnya sudah dimuat sebelumnya (isi awal form hanya dimuat sekali).
 * Dijalankan sekali saja (ditandai di tabel settings).
 *  - Bagian "Kondisi fisik load cell N" yang sudah ada diganti judulnya menjadi "Load cell N & modul SSC" dan
 *    ditambah butir modul SSC yang belum ada. Butir lama (dan yang dinonaktifkan admin) tidak diubah.
 *  - Load cell yang belum ada (8-14) ditambahkan sesudah load cell terakhir, sebelum bagian berikutnya (Control room).
 *  - Isian lama tidak berubah: teks butir dan judul bagian sudah tersalin di setiap isian.
 */

const LC_RE = /^(?:kondisi fisik load cell|load cell)\s+(\d+)\b/i;
const norm = (s) => String(s ?? '').trim().toLowerCase();

export async function upgradeWeighbridgeLoadCells(log = console.log, { code = 'weighbridge', flag = '_upgrade_weighbridge_14lc_ssc_2026_12' } = {}) {
  if ((await query('SELECT 1 FROM settings WHERE key = $1', [flag])).rowCount) return null;
  const out = await tx(async (c) => {
    const setFlag = () => c.query(`INSERT INTO settings (key, value) VALUES ($1, 'true'::jsonb) ON CONFLICT (key) DO NOTHING`, [flag]);
    const t = (await c.query('SELECT id, photo_required FROM form_types WHERE code = $1', [code])).rows[0];
    if (!t) {
      await setFlag();
      return null;
    }
    // bagian umum (berlaku untuk semua objek jembatan timbang)
    const secs = (await c.query('SELECT id, title, sort_order FROM form_sections WHERE form_type_id = $1 AND subject_id IS NULL ORDER BY sort_order, id', [t.id])).rows;
    const cells = new Map();
    for (const s of secs) {
      const m = LC_RE.exec(s.title.trim());
      if (m && !cells.has(Number(m[1]))) cells.set(Number(m[1]), s);
    }

    async function addItems(sectionId, items) {
      const ex = (await c.query('SELECT text, label, sort_order FROM form_items WHERE section_id = $1', [sectionId])).rows;
      const have = new Set(ex.map((i) => norm(i.text)));
      let order = Math.max(0, ...ex.map((i) => i.sort_order));
      let n = 0;
      for (const it of items) {
        if (have.has(norm(it.text))) continue;
        order += 1;
        await c.query(
          `INSERT INTO form_items (form_type_id, section_id, sort_order, label, text, kind, severity, good_label, bad_label, needs_photo)
           VALUES ($1,$2,$3,$4,$5,'check',$6,$7,$8,$9)`,
          [t.id, sectionId, order, it.label, it.text, it.severity ?? 'fix', it.good ?? 'Baik', it.bad ?? 'Rusak', it.needs_photo ?? t.photo_required],
        );
        n += 1;
      }
      return n;
    }

    let renamed = 0;
    let itemsAdded = 0;
    let sectionsAdded = 0;
    // load cell yang sudah ada: judul baru + butir modul SSC
    for (const [n, s] of cells) {
      const title = loadCellTitle(n);
      if (s.title !== title) {
        await c.query('UPDATE form_sections SET title = $2 WHERE id = $1', [s.id, title]);
        renamed += 1;
      }
      itemsAdded += await addItems(s.id, LOAD_CELL_ITEMS);
    }

    // load cell yang belum ada: disisipkan sesudah load cell terakhir (atau sebelum "Control room" bila belum ada load cell sama sekali)
    const missing = Array.from({ length: WEIGHBRIDGE_LOAD_CELLS }, (_, i) => i + 1).filter((n) => !cells.has(n));
    if (missing.length) {
      const last = [...cells.values()].sort((a, b) => a.sort_order - b.sort_order).at(-1);
      const control = secs.find((s) => /control room/i.test(s.title));
      const after = last ? last.sort_order : control ? control.sort_order - 1 : Math.max(0, ...secs.map((s) => s.sort_order));
      await c.query('UPDATE form_sections SET sort_order = sort_order + $3 WHERE form_type_id = $1 AND subject_id IS NULL AND sort_order > $2', [
        t.id, after, missing.length,
      ]);
      let order = after;
      for (const n of missing) {
        order += 1;
        const { rows } = await c.query('INSERT INTO form_sections (form_type_id, subject_id, title, sort_order) VALUES ($1, NULL, $2, $3) RETURNING id', [
          t.id, loadCellTitle(n), order,
        ]);
        itemsAdded += await addItems(rows[0].id, LOAD_CELL_ITEMS);
        sectionsAdded += 1;
      }
    }
    await setFlag();
    return { renamed, sectionsAdded, itemsAdded };
  });
  if (out && (out.sectionsAdded || out.itemsAdded || out.renamed)) {
    log(`[seed] jembatan timbang: ${out.sectionsAdded} load cell baru, ${out.itemsAdded} butir (termasuk modul SSC) ditambahkan`);
  }
  return out;
}
