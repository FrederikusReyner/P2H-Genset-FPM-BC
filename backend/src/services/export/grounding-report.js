/*
 * Laporan internal pengukuran grounding / penyalur petir: satu isian (satu site, satu semester) jadi laporan
 * siap cetak untuk evidence audit. Susunannya mengikuti laporan riksa uji Disnaker, versi internal:
 * data umum, alat ukur, data teknis, hasil pemeriksaan, kesimpulan, pengesahan, lampiran foto.
 * Tampilan sengaja polos hitam-putih, tanpa header / footer. Data yang belum diisi dicetak "-".
 */
import {
  AlignmentType, BorderStyle, Document, HeadingLevel, ImageRun, Packer, PageBreak, Paragraph, ShadingType, Table, TableCell,
  TableLayoutType, TableRow, TextRun, VerticalAlign, WidthType,
} from 'docx';
import PDFDocument from 'pdfkit';
import { query } from '../../db.js';
import { FIX_LABEL, plain } from '../../text.js';
import { longDate, shortDate, stampWITA } from '../../time.js';
import { asset, fitSize, fmtNum, imageSize, pngBuffer } from './common.js';

const TITLE = ['LAPORAN HASIL PEMERIKSAAN DAN PENGUKURAN', 'GROUNDING DAN INSTALASI PENYALUR PETIR', 'PT BERAU COAL'];
const dash = (v) => (v === null || v === undefined || String(v).trim() === '' ? '-' : String(v));
const flat = (s) => String(s ?? '').replace(/\s*[\r\n]+\s*/g, ' ').trim();
const key = (s) => plain(s).trim().toLowerCase();
const day = (d) => String(d).slice(0, 10);
const dateOr = (d) => (/^\d{4}-\d{2}-\d{2}/.test(String(d ?? '')) ? longDate(day(d)) : '-');
const valueOf = (a) => Object.values(a?.values ?? {}).find((v) => typeof v === 'number') ?? null;

/** Semua isi laporan, sudah berupa teks siap cetak (dipakai PDF dan Word). */
export async function groundingReportData(id) {
  const r = (
    await query(
      `SELECT r.*, s.code AS site_code, t.filler_label, t.verifier_label
         FROM form_records r JOIN sites s ON s.id = r.site_id JOIN form_types t ON t.id = r.form_type_id WHERE r.id = $1`,
      [id],
    )
  ).rows[0];
  if (!r) return null;
  const answersOf = async (rid) =>
    (
      await query(
        `SELECT a.*, i.attrs FROM form_answers a LEFT JOIN form_items i ON i.id = a.item_id
          WHERE a.record_id = $1 ORDER BY a.section_order, a.item_order, a.id`,
        [rid],
      )
    ).rows;
  const ans = await answersOf(id);
  const photos = (await query('SELECT answer_id, data FROM form_photos WHERE record_id = $1 ORDER BY id', [id])).rows;
  const prev = (
    await query('SELECT id, record_date FROM form_records WHERE subject_id = $1 AND record_date < $2 ORDER BY record_date DESC, id DESC LIMIT 1', [r.subject_id, r.record_date])
  ).rows[0];
  const prevAns = prev ? (await answersOf(prev.id)).filter((a) => a.kind === 'measure') : [];

  const measures = ans.filter((a) => a.kind === 'measure');
  const checks = ans.filter((a) => a.kind === 'check');
  const points = measures.map((a, i) => {
    const old = prevAns.find((p) => p.item_id != null && p.item_id === a.item_id) ?? prevAns.find((p) => key(p.item_text) === key(a.item_text));
    const visual = checks.find((c) => key(c.item_text) === key(a.item_text));
    const v = valueOf(a);
    const tech = a.attrs?.tech ?? {};
    return {
      no: String(i + 1),
      name: plain(a.item_text),
      value: v == null ? '-' : fmtNum(v),
      prev: old ? dash(fmtNum(valueOf(old))) : '-',
      max: a.max_value == null ? '-' : fmtNum(a.max_value),
      visual: visual?.condition ? (visual.condition === 'good' ? visual.good_label : visual.bad_label) : '-',
      status: v == null ? 'Tidak diukur' : a.condition === 'bad' ? 'Tidak memenuhi' : 'Memenuhi',
      measured: v != null,
      tech: [tech.jenis, tech.air_terminal, tech.down_conductor, tech.elektroda, tech.proteksi].map(dash),
    };
  });

  const h = r.header ?? {};
  const d = day(r.record_date);
  const half = Number(d.slice(5, 7)) <= 6 ? 1 : 2;

  const done = points.filter((p) => p.measured);
  const fail = done.filter((p) => p.status !== 'Memenuhi');
  const seen = points.filter((p) => p.visual !== '-').length;
  const badVisual = checks.filter((c) => c.condition === 'bad');
  const limits = [...new Set(done.map((p) => p.max))];
  const limitText = limits.length === 1 && limits[0] !== '-' ? `maksimum ${limits[0]} Ohm` : 'yang ditentukan';
  const conclusion = [
    `Dari ${points.length} titik, ${done.length} titik sudah diukur. ${done.length - fail.length} titik memenuhi batas tahanan pentanahan ${limitText}` +
      (fail.length ? ` dan ${fail.length} titik tidak memenuhi, yaitu ${fail.map((p) => `${p.name} (${p.value} Ohm)`).join(', ')}.` : '.'),
  ];
  if (seen) {
    conclusion.push(
      badVisual.length
        ? `Pemeriksaan visual menemukan kerusakan pada ${badVisual.length} dari ${seen} titik: ${badVisual.map((c) => plain(c.item_text)).join(', ')}.`
        : `Pemeriksaan visual pada ${seen} titik tidak menemukan kerusakan.`,
    );
  }

  return {
    id: r.id,
    number: dash(h.no_catatan || `GND/${r.site_code}/${d.slice(0, 4)}-S${half}/${r.id}`),
    filename: `Laporan Grounding ${r.site_name} ${d}`,
    info: [
      ['Tanggal pengukuran', longDate(d)],
      ['Periode', `Semester ${half === 1 ? 'I' : 'II'} ${d.slice(0, 4)}`],
      ['Tanggal pemeriksaan sebelumnya', prev ? longDate(day(prev.record_date)) : '-'],
    ],
    general: [
      ['Perusahaan', 'PT Berau Coal'],
      ['Departemen', 'Fixed Plant Maintenance (FPM), Electric'],
      ['Site', r.site_name],
      ['Lokasi', [r.subject_name, r.subject_detail].filter(Boolean).join(' - ')],
      ['Pelaksana', r.filler_name],
      [r.verifier_label, dash(r.sup_name)],
    ],
    tool: [
      ['Earth tester (merk / tipe)', dash(h.alat)],
      ['Nomor seri', dash(h.alat_sn)],
      ['Tanggal kalibrasi', dateOr(h.kalibrasi_tgl)],
      ['Kalibrasi berlaku sampai', dateOr(h.kalibrasi_exp)],
      ['Metode ukur', dash(h.metode)],
      ['Cuaca', dash(h.cuaca)],
      ['Kondisi tanah', dash(h.tanah)],
    ],
    points,
    findings: ans
      .filter((a) => a.is_finding)
      .map((a, i) => [
        String(i + 1),
        plain(a.item_text),
        [a.kind === 'measure' ? `Tahanan ${fmtNum(valueOf(a))} Ohm, batas ${fmtNum(a.max_value)} Ohm` : `Visual: ${a.bad_label}`, flat(a.note)].filter(Boolean).join('. '),
        FIX_LABEL[a.fix_status] ?? '-',
        a.fix_status === 'closed'
          ? [a.fix_note, [a.fix_by_name, a.fix_at ? stampWITA(a.fix_at) : ''].filter(Boolean).join(', ')].filter(Boolean).join('. ')
          : [a.fix_note, a.fix_plan_date ? `Rencana selesai ${shortDate(day(a.fix_plan_date))}` : ''].filter(Boolean).join('. ') || '-',
      ]),
    conclusion,
    notes: [r.notes, r.sup_note].filter(Boolean).map(flat),
    signs: [
      { role: `Pelaksana (${r.filler_label})`, name: r.filler_name, nrp: r.filler_nrp, at: stampWITA(r.filled_at || r.submitted_at), png: pngBuffer(r.signature_png) },
      { role: r.verifier_label, name: r.sup_name, nrp: r.sup_nrp, at: r.sup_signed_at ? stampWITA(r.sup_signed_at) : '', png: pngBuffer(r.sup_signature_png) },
    ],
    // hanya JPEG / PNG yang ukurannya terbaca, supaya satu foto rusak tidak menggagalkan laporan
    photos: photos
      .map((p) => {
        const a = ans.find((x) => x.id === p.answer_id);
        if (!a || !imageSize(p.data)) return null;
        const v = valueOf(a);
        return { data: p.data, caption: `${plain(a.item_text)}: ${a.kind === 'measure' ? `${fmtNum(v)} Ohm` : 'pemeriksaan visual'}` };
      })
      .filter(Boolean),
  };
}

const HEAD_RESULT = ['No', 'Titik ukur', 'Sebelumnya (Ohm)', 'Hasil (Ohm)', 'Batas maks (Ohm)', 'Visual', 'Keterangan'];
const HEAD_TECH = ['No', 'Titik ukur', 'Jenis / sistem', 'Air terminal', 'Down conductor', 'Elektroda bumi', 'Area perlindungan'];
const HEAD_FIND = ['No', 'Titik ukur', 'Temuan', 'Status', 'Tindak lanjut'];
const resultRows = (d) => d.points.map((p) => [p.no, p.name, p.prev, p.value, p.max, p.visual, p.status]);
const techRows = (d) => d.points.map((p) => [p.no, p.name, ...p.tech]);

/* ------------------------------ PDF ------------------------------ */

const F = 'Times-Roman';
const FB = 'Times-Bold';
const PW = 595.28;
const BOTTOM = 841.89 - 50;
const M = 50;
const CW = PW - M * 2;

export async function buildGroundingPdf(id) {
  const d = await groundingReportData(id);
  if (!d) return null;
  const doc = new PDFDocument({ size: 'A4', margin: 0, info: { Title: d.filename, Author: 'Electric FPM' } });
  const chunks = [];
  doc.on('data', (c) => chunks.push(c));
  const finished = new Promise((resolve, reject) => {
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
  });
  let y = M;
  const need = (h) => {
    if (y + h <= BOTTOM) return false;
    doc.addPage();
    y = M;
    return true;
  };
  const height = (s, w, size, font = F) => doc.font(font).fontSize(size).heightOfString(String(s), { width: w });
  const text = (s, x, w, { size = 11, font = F, align = 'left', at = y } = {}) => doc.font(font).fontSize(size).fillColor('#000').text(String(s), x, at, { width: w, align });
  const heading = (s, keep = 60) => {
    need(keep);
    y += 10;
    text(s, M, CW, { font: FB, size: 11.5 });
    y += 19;
  };
  const pairs = (rows) => {
    for (const [k, v] of rows) {
      const h = Math.max(height(k, 180, 11), height(v, CW - 200, 11)) + 3;
      need(h);
      text(k, M, 180);
      text(':', M + 186, 8);
      text(v, M + 198, CW - 198);
      y += h;
    }
  };
  const para = (s) => {
    const h = height(s, CW, 11) + 5;
    need(h);
    text(s, M, CW, { align: 'justify' });
    y += h;
  };
  const table = (widths, head, rows, center = []) => {
    const draw = (cells, bold) => {
      const font = bold ? FB : F;
      const h = Math.max(...cells.map((c, i) => height(c, widths[i] - 8, 9.5, font))) + 7;
      if (need(h) && !bold) draw(head, true);
      let x = M;
      cells.forEach((c, i) => {
        if (bold) doc.rect(x, y, widths[i], h).fill('#EDEDED');
        doc.lineWidth(0.6).rect(x, y, widths[i], h).stroke('#000');
        text(c, x + 4, widths[i] - 8, { size: 9.5, font, align: bold || center.includes(i) ? 'center' : 'left', at: y + 4 });
        x += widths[i];
      });
      y += h;
    };
    draw(head, true);
    for (const r of rows) draw(r, false);
    y += 6;
  };

  const logo = asset('berau-logo.png');
  if (logo) {
    const s = fitSize(logo, 64, 50);
    doc.image(logo, M, y, s);
  }
  for (const s of TITLE) {
    text(s, M + 70, CW - 140, { font: FB, size: 13, align: 'center' });
    y += 17;
  }
  y += 6;
  doc.lineWidth(1.2).moveTo(M, y).lineTo(PW - M, y).stroke('#000');
  y += 12;
  pairs([['Nomor', d.number], ...d.info]);
  heading('I. DATA UMUM');
  pairs(d.general);
  heading('II. ALAT UKUR');
  pairs(d.tool);
  heading('III. DATA TEKNIS INSTALASI', 90);
  table([26, 111, 72, 72, 70, 66, 78.28], HEAD_TECH, techRows(d), [0]);
  heading('IV. HASIL PEMERIKSAAN DAN PENGUKURAN', 90);
  table([26, 153, 66, 54, 56, 52, 88.28], HEAD_RESULT, resultRows(d), [0, 2, 3, 4, 5, 6]);
  heading('V. TEMUAN DAN TINDAK LANJUT', 60);
  if (d.findings.length) table([26, 110, 155, 74, 130.28], HEAD_FIND, d.findings, [0]);
  else para('Tidak ada temuan.');
  // kesimpulan dan tanda tangan dijaga satu halaman
  const signH = 150;
  heading('VI. KESIMPULAN', 40 + d.conclusion.reduce((n, s) => n + height(s, CW, 11) + 5, 0) + (d.notes.length ? 0 : signH));
  d.conclusion.forEach(para);
  if (d.notes.length) {
    heading('VII. CATATAN DAN REKOMENDASI');
    d.notes.forEach(para);
  }

  need(signH);
  y += 18;
  const sw = CW / 2;
  d.signs.forEach((s, i) => {
    const x = M + sw * i;
    text(s.role, x, sw, { align: 'center' });
    if (s.png) {
      const k = fitSize(s.png, 130, 56);
      doc.image(s.png, x + (sw - k.width) / 2, y + 20, k);
    }
    text(s.name || '(                                        )', x, sw, { font: FB, align: 'center', at: y + 82 });
    if (s.nrp) text(`No SID ${s.nrp}`, x, sw, { size: 10, align: 'center', at: y + 97 });
    if (s.at) text(s.at, x, sw, { size: 10, align: 'center', at: y + 110 });
  });

  if (d.photos.length) {
    doc.addPage();
    y = M;
    text('LAMPIRAN. FOTO PEMERIKSAAN DAN PENGUKURAN', M, CW, { font: FB, size: 11.5 });
    y += 24;
    const bw = (CW - 12) / 2;
    const bh = 198;
    for (let i = 0; i < d.photos.length; i += 2) {
      need(bh + 28);
      d.photos.slice(i, i + 2).forEach((p, j) => {
        const x = M + j * (bw + 12);
        doc.lineWidth(0.6).rect(x, y, bw, bh + 28).stroke('#000');
        doc.moveTo(x, y + bh).lineTo(x + bw, y + bh).stroke('#000');
        const k = fitSize(p.data, bw - 8, bh - 8);
        try {
          doc.image(p.data, x + (bw - k.width) / 2, y + (bh - k.height) / 2, k);
        } catch {
          text('Foto tidak bisa dimuat', x, bw, { align: 'center', at: y + bh / 2 });
        }
        text(p.caption, x + 4, bw - 8, { size: 9.5, align: 'center', at: y + bh + 5 });
      });
      y += bh + 37;
    }
  }
  doc.end();
  return { buffer: await finished, filename: `${d.filename}.pdf` };
}

/* ------------------------------ Word ------------------------------ */

const DW = 9638; // A4, margin 2 cm
const line = { style: BorderStyle.SINGLE, size: 4, color: '000000' };
const none = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
const ALL = { top: line, bottom: line, left: line, right: line };
const NONE = { top: none, bottom: none, left: none, right: none };
const run = (s, o = {}) => new TextRun({ text: String(s ?? ''), font: 'Times New Roman', size: 22, color: '000000', ...o });
const wp = (s, { align, after = 60, keepNext, ...o } = {}) => new Paragraph({ alignment: align, keepNext, spacing: { after }, children: [run(s, o)] });
const wcell = (kids, width, { borders = ALL, fill, align, size = 19, bold, v = VerticalAlign.CENTER } = {}) =>
  new TableCell({
    width: { size: width, type: WidthType.DXA },
    borders,
    verticalAlign: v,
    shading: fill ? { type: ShadingType.CLEAR, color: 'auto', fill } : undefined,
    margins: { top: 40, bottom: 40, left: 80, right: 80 },
    children: Array.isArray(kids) ? kids : [wp(kids, { align, after: 0, size, bold })],
  });
const wtable = (widths, rows) => new Table({ width: { size: DW, type: WidthType.DXA }, columnWidths: widths, layout: TableLayoutType.FIXED, rows });
const wgrid = (widths, head, rows, center = []) =>
  wtable(widths, [
    new TableRow({ tableHeader: true, cantSplit: true, children: head.map((c, i) => wcell(c, widths[i], { fill: 'EDEDED', bold: true, align: AlignmentType.CENTER })) }),
    ...rows.map((r) => new TableRow({ cantSplit: true, children: r.map((c, i) => wcell(c, widths[i], { align: center.includes(i) ? AlignmentType.CENTER : undefined })) })),
  ]);
const wpairs = (rows) => {
  const w = [3500, 250, DW - 3750];
  return wtable(w, rows.map(([k, v]) => new TableRow({ children: [k, ':', v].map((c, i) => wcell(c, w[i], { borders: NONE, size: 22, v: VerticalAlign.TOP })) })));
};
const wh = (s) => new Paragraph({ heading: HeadingLevel.HEADING_1, keepNext: true, spacing: { before: 240, after: 100 }, children: [run(s, { bold: true, size: 23 })] });
const wimg = (buf, w, h) => {
  const k = fitSize(buf, w, h);
  return new ImageRun({ type: buf[0] === 0x89 ? 'png' : 'jpg', data: buf, transformation: k });
};
const wpic = (buf, w, h) => new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 0 }, children: [wimg(buf, w, h)] });

export async function buildGroundingDocx(id) {
  const d = await groundingReportData(id);
  if (!d) return null;
  const C = AlignmentType.CENTER;
  const logo = asset('berau-logo.png');
  const tw = [1400, DW - 2800, 1400];
  const half = DW / 2;
  const kids = [
    wtable(tw, [
      new TableRow({
        children: [
          wcell(logo ? [new Paragraph({ children: [wimg(logo, 80, 62)] })] : '', tw[0], { borders: NONE }),
          wcell(TITLE.map((s) => wp(s, { align: C, after: 0, bold: true, size: 24 })), tw[1], { borders: NONE }),
          wcell('', tw[2], { borders: NONE }),
        ],
      }),
    ]),
    new Paragraph({ spacing: { after: 120 }, border: { bottom: { style: BorderStyle.SINGLE, size: 10, color: '000000', space: 2 } }, children: [] }),
    wpairs([['Nomor', d.number], ...d.info]),
    wh('I. DATA UMUM'),
    wpairs(d.general),
    wh('II. ALAT UKUR'),
    wpairs(d.tool),
    wh('III. DATA TEKNIS INSTALASI'),
    wgrid([500, 2138, 1400, 1400, 1400, 1300, 1500], HEAD_TECH, techRows(d), [0]),
    wh('IV. HASIL PEMERIKSAAN DAN PENGUKURAN'),
    wgrid([500, 2938, 1300, 1050, 1100, 1000, 1750], HEAD_RESULT, resultRows(d), [0, 2, 3, 4, 5, 6]),
    wh('V. TEMUAN DAN TINDAK LANJUT'),
    d.findings.length ? wgrid([500, 2138, 3000, 1500, 2500], HEAD_FIND, d.findings, [0]) : wp('Tidak ada temuan.'),
    wh('VI. KESIMPULAN'),
    ...d.conclusion.map((s) => wp(s, { align: AlignmentType.JUSTIFIED, keepNext: true })),
    ...(d.notes.length ? [wh('VII. CATATAN DAN REKOMENDASI'), ...d.notes.map((s) => wp(s, { align: AlignmentType.JUSTIFIED, keepNext: true }))] : []),
    wp('', { after: 200, keepNext: true }),
    wtable([half, half], [
      new TableRow({
        cantSplit: true,
        children: d.signs.map((s) =>
          wcell(
            [
              wp(s.role, { align: C, after: 80 }),
              s.png ? wpic(s.png, 170, 72) : wp('', { after: 830 }),
              wp(s.name || '(                                        )', { align: C, after: 0, bold: true }),
              ...(s.nrp ? [wp(`No SID ${s.nrp}`, { align: C, after: 0, size: 20 })] : []),
              ...(s.at ? [wp(s.at, { align: C, after: 0, size: 20 })] : []),
            ],
            half,
            { borders: NONE, v: VerticalAlign.TOP },
          ),
        ),
      }),
    ]),
  ];
  if (d.photos.length) {
    kids.push(new Paragraph({ children: [new PageBreak()] }), wh('LAMPIRAN. FOTO PEMERIKSAAN DAN PENGUKURAN'));
    const rows = [];
    for (let i = 0; i < d.photos.length; i += 2) {
      const pair = d.photos.slice(i, i + 2);
      rows.push(
        new TableRow({
          cantSplit: true,
          children: [0, 1].map((j) =>
            pair[j] ? wcell([wpic(pair[j].data, 300, 250), wp(pair[j].caption, { align: C, after: 0, size: 19 })], half) : wcell('', half),
          ),
        }),
      );
    }
    kids.push(wtable([half, half], rows));
  }
  const doc = new Document({
    creator: 'Electric FPM',
    title: d.filename,
    sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } } }, children: kids }],
  });
  return { buffer: await Packer.toBuffer(doc), filename: `${d.filename}.docx` };
}

/** Form yang punya format laporan per isian. */
export const FORM_REPORT = { grounding: { pdf: buildGroundingPdf, docx: buildGroundingDocx } };
