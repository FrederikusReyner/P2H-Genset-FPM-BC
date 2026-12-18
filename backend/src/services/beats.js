/*
 * Kirim temuan ke BEATS sebagai laporan Hazard (BeHazard): P2H Genset (kode A / AA) dan
 * form digital (butir STOP / perlu diperbaiki).
 *
 * Alurnya:
 *  1. Pengawas memverifikasi isian. Saat itu setiap butir temuan dicatat di tabel beats_hazard_reports
 *     (satu butir = satu laporan hazard). Waktu laporan di BEATS = waktu verifikasi, karena langsung dikirim.
 *  2. Laporan dikirim di latar; yang gagal karena jaringan / server BEATS dicoba ulang dengan jeda makin panjang.
 *  3. Admin bisa melihat status, pratinjau isi kiriman, dan mengirim ulang di Kelola > Pengaturan.
 *
 * Kiriman ke BEATS mati secara bawaan. Selama mati (atau alamat API belum diisi), temuan yang diverifikasi
 * ditandai "skipped" supaya tidak menumpuk lalu terkirim sekaligus begitu kiriman dinyalakan.
 *
 * Bentuk payload mengikuti contoh BeHazard (Mapping Atribut BeGIS x BeHazard). Beberapa ID masih contoh (dummy)
 * sampai dikonfirmasi tim HSE / IT; semuanya bisa diganti admin tanpa mengubah kode.
 */
import { config } from '../config.js';
import { query } from '../db.js';
import { longDate, wita } from '../time.js';
import { getSettings, saveSettings } from './settings.js';

/** Nilai contoh yang belum dikonfirmasi tim HSE / IT (diambil dari contoh payload BeHazard). Ditandai di layar Admin. */
export const BEATS_DUMMY = {
  quick_action_a: 1,
  sumber_data: 100,
  status: 1000,
  fallback_company_id: 5384,
  fallback_pic_id: 69313,
  fallback_pelapor_id: 69303,
  lokasi: 1141471377,
  pja: 1353,
  pja_child: 1368,
};

const site = (lokasi, pja, pjaChild, ket = 'Ruang genset') => ({ lokasi, pja, pja_child: pjaChild, ket_lokasi: ket, lat: null, lng: null });

/**
 * Pengaturan bawaan. ID yang sudah pasti diambil dari aplikasi BEATS (Form Hazard, contoh Suaran):
 *  - Tools Pengamatan "Pengawasan Langsung" = 24685
 *  - Ketidaksesuaian "Bahaya Eletrikal" = 1014; Sub "Pengamanan peralatan listrik" = 10141097
 *  - Quick Action AA "STOP pekerjaan sampai temuan diperbaiki" = 2 (m_quick_action)
 *  - Suaran: Area PJA BC "PJA CPP KM 28 - KM 30 BC BMO 1" = 2053, Area PJA Mitra Kerja "PJA CPP KM 28 MTL" = 2131
 */
export const BEATS_DEFAULTS = {
  enabled: false,
  url: '',
  api_key_header: 'X-API-KEY',
  tools_observation: 24685,
  obyek: 1014,
  obyek_detil_default: 10141097,
  item_obyek_detil: {},
  quick_action_aa: 2,
  quick_action_a: BEATS_DUMMY.quick_action_a,
  sumber_data: BEATS_DUMMY.sumber_data,
  status: BEATS_DUMMY.status,
  fallback_company_id: BEATS_DUMMY.fallback_company_id,
  fallback_pic_id: BEATS_DUMMY.fallback_pic_id,
  fallback_pelapor_id: BEATS_DUMMY.fallback_pelapor_id,
  sites: {
    SRN: site(BEATS_DUMMY.lokasi, 2053, 2131),
    BMO: site(BEATS_DUMMY.lokasi, BEATS_DUMMY.pja, BEATS_DUMMY.pja_child),
    GMO: site(BEATS_DUMMY.lokasi, BEATS_DUMMY.pja, BEATS_DUMMY.pja_child),
    LMO: site(BEATS_DUMMY.lokasi, BEATS_DUMMY.pja, BEATS_DUMMY.pja_child),
    SMO: site(BEATS_DUMMY.lokasi, BEATS_DUMMY.pja, BEATS_DUMMY.pja_child),
  },
};

/** Pilihan Sub Ketidaksesuaian untuk "Bahaya Eletrikal" (dari BEATS). */
export const BEATS_SUB_OPTIONS = [
  { id: 10141097, name: 'Pengamanan peralatan listrik' },
  { id: 10141096, name: 'Instalasi listrik tidak layak' },
  { id: 10141095, name: 'Kabel tidak layak' },
  { id: 30031137, name: 'Potensi arus pendek' },
];

/**
 * Sub ketidaksesuaian otomatis dari teks butir (dipakai bila admin tidak memilih khusus untuk butir itu).
 * Urutan penting: kata kabel didahulukan, lalu tanda arus pendek, lalu bagian instalasi; selain itu bawaan
 * (Pengamanan peralatan listrik).
 */
const SUB_RULES = [
  { id: 10141095, re: /kabel|cable|wiring|jumper/ },
  { id: 30031137, re: /isolasi|insulation|megger|arus pendek|hubung singkat|korslet|percik|spark|gosong|hangus|terbakar|panas berlebih|overheat/ },
  {
    id: 10141096,
    re: /instalasi|panel|mcc|breaker|mccb|mcb|kontaktor|contactor|terminal|busbar|grounding|ground|earth|penangkal|petir|bushing|lampu|penerangan|stop ?kontak|socket|saklar|relay|fuse|sekring|isolator|kubikel|cubicle/,
  },
];
// kebersihan, APAR, pendingin ruangan: bukan soal instalasi listrik -> bawaan
const SUB_NEUTRAL = /kebersihan|bersih|apar|pendingin|\bac\b/;
export function autoSub(text) {
  const t = String(text ?? '').toLowerCase();
  if (SUB_NEUTRAL.test(t)) return null;
  return SUB_RULES.find((r) => r.re.test(t))?.id ?? null;
}

const MAX_ATTEMPTS = 8;
const TIMEOUT_MS = 30_000;

/** Kunci API BEATS disimpan di environment server (BEATS_API_KEY), tidak di database atau kode. */
export const beatsApiKey = () => (process.env.BEATS_API_KEY || '').trim();

/** Pengaturan BEATS lengkap (nilai tersimpan digabung dengan bawaan, termasuk per site). */
export async function getBeatsConfig(force = false) {
  const saved = (await getSettings(force)).beats || {};
  const sites = { ...BEATS_DEFAULTS.sites };
  for (const [code, v] of Object.entries(saved.sites || {})) sites[code] = { ...(sites[code] || site(null, null, null)), ...v };
  return { ...BEATS_DEFAULTS, ...saved, item_obyek_detil: { ...(saved.item_obyek_detil || {}) }, sites };
}

export async function saveBeatsConfig(cfg) {
  await saveSettings({ beats: cfg });
}

/** Siap kirim? Harus dinyalakan admin dan alamat API sudah diisi. */
export const beatsActive = (cfg) => !!(cfg.enabled && /^https?:\/\//i.test(cfg.url || ''));

const num = (v) => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));

/*
 * Deskripsi hazard: kalimat biasa dalam SATU baris (tanpa baris baru), urutannya
 *   apa & di mana -> butir dan hasilnya -> catatan teknisi -> siapa & kapan -> tautan detail.
 * Contoh:
 *   Temuan perlu diperbaiki pada Safety Device CV-11 (Inloading), Suaran: Kondisi Junction Box Safety Device
 *   (bagian Safety device) dinilai Tidak. Catatan teknisi: Rusak. Diperiksa Andi pada 18 Desember 2026, diverifikasi
 *   Budi pukul 13:57 WITA. Detail dan foto: https://.../f/safety_device/r/1 (laporan otomatis P2H Fixed Plant).
 */

/** Teks bebas dari pengguna jadi satu baris; akhiran titik dirapikan supaya tidak dobel. */
const clean = (s) => String(s ?? '').replace(/\s*[\r\n]+\s*/g, ' ').replace(/\s+/g, ' ').trim();
const sentence = (s) => {
  const t = clean(s).replace(/[.\s]+$/, '');
  return t ? `${t}.` : '';
};
const oneLine = (parts) => parts.map(sentence).filter(Boolean).join(' ').slice(0, 2000);

/** "Diperiksa Andi pada Shift II, 18 Desember 2026, diverifikasi Budi pukul 13:57 WITA" */
function whoWhen(filler, date, shift, supName, supAt) {
  const day = `${shift ? `Shift ${shift === 1 ? 'I' : 'II'}, ` : ''}${longDate(String(date).slice(0, 10))}`;
  const ver = supName && supAt ? `, diverifikasi ${clean(supName)} pukul ${wita(new Date(supAt)).time} WITA` : '';
  return `Diperiksa ${clean(filler)} pada ${day}${ver}`;
}
const detailLink = (url) => `Detail dan foto: ${url} (laporan otomatis P2H Fixed Plant)`;
const noteText = (note) => (clean(note) ? `Catatan teknisi: ${clean(note)}` : '');

/** Teks "Deskripsi Temuan" P2H Genset. */
export function buildDescription({ form, answer }) {
  const model = [form.unit_brand, form.unit_model].filter(Boolean).join(' ');
  const level = answer.danger_code === 'AA' ? 'kode AA (unit STOP, jangan dijalankan sebelum diperbaiki)' : 'kode A (perlu diperbaiki)';
  const cond = answer.condition === 'rusak' ? 'rusak' : 'perlu diperbaiki';
  return oneLine([
    `Temuan P2H ${level} pada genset ${form.unit_code}${model ? ` (${model})` : ''}, ${form.site_name}: ${clean(answer.item_text)} (bagian ${clean(answer.section_title)}) dalam kondisi ${cond}`,
    noteText(answer.note),
    whoWhen(form.inspector_name, form.shift_date, form.shift, form.sup_name, form.sup_signed_at),
    detailLink(`${config.appUrl}/p2h/${form.id}`),
  ]);
}

const fmtNum = (v) => String(v).replace('.', ',');
/** Hasil ukur butir form digital, mis. "terukur Kosongan R 200 A, di luar batas maks 81 A". */
function measureText(a) {
  const vals = a.values && typeof a.values === 'object' ? a.values : {};
  const labels = Object.fromEntries((a.fields || []).map((f) => [f.key, f.label]));
  const u = a.unit ? ` ${a.unit}` : '';
  const parts = Object.entries(vals)
    .filter(([, v]) => v !== null && v !== '' && v !== undefined)
    .map(([k, v]) => `${labels[k] && labels[k] !== 'Hasil' ? `${labels[k]} ` : ''}${fmtNum(v)}${u}`);
  const lim = [a.min_value != null ? `min ${fmtNum(a.min_value)}${u}` : null, a.max_value != null ? `maks ${fmtNum(a.max_value)}${u}` : null]
    .filter(Boolean)
    .join(' / ');
  return `terukur ${parts.join(', ') || '-'}, di luar batas${lim ? ` ${lim}` : ''}`;
}

/** Teks "Deskripsi Temuan" form digital. */
export function buildFormDescription({ rec, answer }) {
  const level = answer.severity === 'stop' ? 'STOP (jangan dioperasikan sebelum diperbaiki)' : 'perlu diperbaiki';
  // keterangan objek dalam kurung, kecuali nama objek sudah berkurung (mis. "Electric Suaran (ESUA)")
  const subject = `${rec.subject_name}${rec.subject_detail && !String(rec.subject_name).includes('(') ? ` (${clean(rec.subject_detail)})` : ''}`;
  // objek yang namanya sama dengan site (mis. arus motor "Suaran"): site tidak ditulis dua kali
  const where = clean(rec.subject_name).toLowerCase() === clean(rec.site_name).toLowerCase() ? subject : `${subject}, ${rec.site_name}`;
  // spesifikasi butir ukur (mis. "45 kW · arus maks 81 A") sudah tercermin di batasnya, jadi hanya untuk butir cek (mis. data alat)
  const spec = answer.kind !== 'measure' && answer.item_spec ? ` [${clean(answer.item_spec)}]` : '';
  const item = `${clean(answer.item_text)}${spec} (bagian ${clean(answer.section_title)})`;
  const result = answer.kind === 'measure' ? measureText(answer) : `dinilai "${answer.bad_label || 'tidak baik'}"`;
  return oneLine([
    `Temuan ${level} pada ${rec.type_short || rec.type_name} ${where}: ${item} ${result}`,
    noteText(answer.note),
    whoWhen(rec.filler_name, rec.record_date, rec.shift, rec.sup_name, rec.sup_signed_at),
    detailLink(`${config.appUrl}/f/${rec.type_code}/r/${rec.id}`),
  ]);
}

/**
 * Susun payload BeHazard untuk satu butir temuan. Tidak menyentuh database (mudah diuji).
 * f = temuan yang sudah dirapikan, sama untuk P2H Genset dan form digital:
 *   { severe, site_code, lat, lng, ket_lokasi, description, item_key, item_text }
 *   severe = AA (P2H) / STOP (form digital); item_key = kunci pemetaan sub ketidaksesuaian per butir.
 * Mengembalikan juga daftar isian wajib yang masih kosong; payload dengan isian kosong tidak dikirim.
 */
export function buildHazardPayload({ f, photos, pic, pelapor, cfg }) {
  const s = cfg.sites?.[f.site_code] || {};
  const payload = {
    idPerusahaan: num(pic?.beats_company_id) ?? num(cfg.fallback_company_id),
    ffr: photos.map((p) => ({ image: Buffer.from(p.data).toString('base64'), deskripsi: f.item_text.slice(0, 200) })),
    deskripsi: f.description,
    idObyek: num(cfg.obyek),
    // pilihan admin per butir, lalu otomatis dari teks butir, lalu bawaan
    idObyekDetil: num(cfg.item_obyek_detil?.[f.item_key]) ?? (f.auto_sub === false ? null : autoSub(f.item_text)) ?? num(cfg.obyek_detil_default),
    idPja: num(s.pja),
    idPjaChild: num(s.pja_child),
    idQuickAction: num(f.severe ? cfg.quick_action_aa : cfg.quick_action_a),
    idLokasi: num(s.lokasi),
    ketLokasi: f.ket_lokasi(s).slice(0, 200),
    idPic: num(pic?.beats_employee_id) ?? num(cfg.fallback_pic_id),
    idPelapor: num(pelapor?.beats_employee_id) ?? num(cfg.fallback_pelapor_id),
    locationLatitude: num(f.lat) ?? num(s.lat),
    locationLongitude: num(f.lng) ?? num(s.lng),
    idToolsObservation: num(cfg.tools_observation),
    idSumberdata: num(cfg.sumber_data),
    idStatus: num(cfg.status),
  };
  const required = ['idPerusahaan', 'idObyek', 'idObyekDetil', 'idPja', 'idPjaChild', 'idQuickAction', 'idLokasi', 'idPic', 'idPelapor', 'idToolsObservation'];
  const missing = required.filter((k) => payload[k] == null);
  if (!payload.ffr.length) missing.push('ffr (foto temuan)');
  return { payload, missing };
}

async function usersById(ids) {
  const rows = (await query('SELECT id, beats_employee_id, beats_company_id FROM users WHERE id = ANY($1::int[])', [ids.filter(Boolean)])).rows;
  return new Map(rows.map((u) => [u.id, u]));
}

/** Butir P2H Genset. */
async function loadP2hHazard(r, cfg) {
  const row = (
    await query(
      `SELECT f.*, a.item_id, a.section_title, a.item_no, a.item_text, a.danger_code, a.condition, a.note, s.code AS site_code
         FROM p2h_answers a JOIN p2h_forms f ON f.id = a.form_id JOIN sites s ON s.id = f.site_id
        WHERE a.id = $1`,
      [r.answer_id],
    )
  ).rows[0];
  if (!row) return null;
  const users = await usersById([row.user_id, row.sup_user_id]);
  const photos = (await query('SELECT data FROM p2h_photos WHERE answer_id = $1 ORDER BY id', [r.answer_id])).rows;
  const answer = {
    item_id: row.item_id, section_title: row.section_title, item_no: row.item_no, item_text: row.item_text,
    danger_code: row.danger_code, condition: row.condition, note: row.note,
  };
  const f = {
    severe: row.danger_code === 'AA',
    site_code: row.site_code,
    lat: row.gps_lat,
    lng: row.gps_lng,
    ket_lokasi: (s) => `${s.ket_lokasi || 'Ruang genset'} ${row.unit_code}`.trim(),
    description: buildDescription({ form: row, answer }),
    item_key: row.item_id != null ? String(row.item_id) : null,
    item_text: row.item_text,
  };
  return { verified: !!row.sup_signed_at, ...buildHazardPayload({ f, photos, pic: users.get(row.user_id), pelapor: users.get(row.sup_user_id), cfg }) };
}

/** Butir form digital (safety device, trafo, panel, arus motor, ...). */
async function loadFormHazard(r, cfg) {
  const rec = (
    await query(
      `SELECT fr.*, ft.code AS type_code, ft.name AS type_name, ft.short_name AS type_short, ft.item_layout, s.code AS site_code
         FROM form_records fr JOIN form_types ft ON ft.id = fr.form_type_id JOIN sites s ON s.id = fr.site_id
        WHERE fr.id = $1`,
      [r.form_record_id],
    )
  ).rows[0];
  const answer = (
    await query(
      `SELECT a.*, i.fields FROM form_answers a LEFT JOIN form_items i ON i.id = a.item_id WHERE a.id = $1`,
      [r.form_answer_id],
    )
  ).rows[0];
  if (!rec || !answer) return null;
  const users = await usersById([rec.user_id, rec.sup_user_id]);
  const photos = (await query('SELECT data FROM form_photos WHERE answer_id = $1 ORDER BY id', [r.form_answer_id])).rows;
  const f = {
    severe: answer.severity === 'stop',
    site_code: rec.site_code,
    lat: rec.gps_lat,
    lng: rec.gps_lng,
    ket_lokasi: () => `${rec.type_short} ${rec.subject_name}`,
    description: buildFormDescription({ rec, answer }),
    // butir form digital diberi awalan supaya tidak bentrok dengan nomor butir P2H Genset
    item_key: answer.item_id != null ? `f${answer.item_id}` : null,
    item_text: answer.item_text,
    // butir form tools = alat kerja (mis. "Insulation Tester"): selalu bawaan, bukan ditebak dari nama alat
    auto_sub: rec.item_layout !== 'tools',
  };
  return { verified: !!rec.sup_signed_at, ...buildHazardPayload({ f, photos, pic: users.get(rec.user_id), pelapor: users.get(rec.sup_user_id), cfg }) };
}

/** Ambil semua data untuk satu baris laporan, lalu susun payload-nya. */
export async function loadHazard(reportId, cfg) {
  const r = (await query('SELECT * FROM beats_hazard_reports WHERE id = $1', [reportId])).rows[0];
  if (!r) return null;
  const h = r.answer_id ? await loadP2hHazard(r, cfg) : await loadFormHazard(r, cfg);
  if (!h) return null;
  return { row: { report_id: r.id, report_status: r.status, report_attempts: r.attempts }, ...h };
}

/** Kiriman dimulai di latar bila ada laporan baru yang menunggu. */
function kick(rowCount, status) {
  if (rowCount && status === 'pending') void processDueHazards().catch((e) => console.error('[beats] gagal:', e.message));
  return { queued: rowCount, status };
}

/**
 * Catat semua butir temuan P2H yang baru diverifikasi. Dipanggil sesudah transaksi verifikasi selesai.
 * Bila kiriman ke BEATS sedang mati, ditandai "skipped".
 */
export async function queueHazardsForForm(formId) {
  const status = beatsActive(await getBeatsConfig()) ? 'pending' : 'skipped';
  const { rowCount } = await query(
    `INSERT INTO beats_hazard_reports (answer_id, form_id, status)
     SELECT a.id, a.form_id, $2 FROM p2h_answers a WHERE a.form_id = $1 AND a.condition <> 'baik'
     ON CONFLICT (answer_id) DO NOTHING`,
    [formId, status],
  );
  return kick(rowCount, status);
}

/** Sama, untuk isian form digital yang baru diverifikasi: setiap butir temuan (STOP / perlu diperbaiki). */
export async function queueHazardsForRecord(recordId) {
  const status = beatsActive(await getBeatsConfig()) ? 'pending' : 'skipped';
  const { rowCount } = await query(
    `INSERT INTO beats_hazard_reports (form_answer_id, form_record_id, status)
     SELECT a.id, a.record_id, $2 FROM form_answers a WHERE a.record_id = $1 AND a.is_finding
     ON CONFLICT (form_answer_id) DO NOTHING`,
    [recordId, status],
  );
  return kick(rowCount, status);
}

let sender = globalThis.fetch;
/** Untuk tes: ganti cara mengirim. */
export function __setSenderForTest(fn) {
  sender = fn || globalThis.fetch;
}

/** Kirim satu payload ke BEATS. */
async function post(cfg, payload) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const headers = { 'Content-Type': 'application/json', Accept: 'application/json' };
    const key = beatsApiKey();
    if (key) headers[cfg.api_key_header || 'X-API-KEY'] = key;
    const res = await sender(cfg.url, { method: 'POST', headers, body: JSON.stringify(payload), signal: ctrl.signal });
    const text = await res.text().catch(() => '');
    return { ok: res.ok, status: res.status, text };
  } finally {
    clearTimeout(t);
  }
}

/** Cari nomor laporan di balasan BEATS (bentuk balasannya belum diketahui pasti). */
function refFrom(text) {
  try {
    const j = JSON.parse(text);
    const v = j?.data?.id ?? j?.id ?? j?.data?.idHazard ?? j?.idHazard ?? j?.data?.task ?? null;
    return v == null ? null : String(v);
  } catch {
    return null;
  }
}

const backoffMs = (attempts) => Math.min(6 * 3600_000, 60_000 * 2 ** Math.max(0, attempts - 1));

/** Kirim satu baris laporan sekarang. Mengembalikan status akhirnya. */
export async function sendHazard(reportId, cfg) {
  const h = await loadHazard(reportId, cfg);
  if (!h) return { status: 'missing' };
  const attempt = (h.row.report_attempts ?? 0) + 1;
  const fail = async (status, error, response = null, retry = false) => {
    await query(
      `UPDATE beats_hazard_reports
          SET status = $2, attempts = $6, last_error = $3, response = $4,
              next_try_at = now() + ($5 || ' milliseconds')::interval, updated_at = now()
        WHERE id = $1`,
      [reportId, status, error.slice(0, 500), response?.slice(0, 1000) ?? null, String(retry ? backoffMs(attempt) : 0), attempt],
    );
    return { status, error };
  };
  if (!h.verified) return fail('failed', 'Isian belum / tidak lagi terverifikasi pengawas.');
  if (h.missing.length) return fail('failed', `Pengaturan BEATS belum lengkap: ${h.missing.join(', ')}.`);
  let r;
  try {
    r = await post(cfg, h.payload);
  } catch (e) {
    const msg = e.name === 'AbortError' ? 'BEATS tidak menjawab (lewat 30 detik).' : `BEATS tidak bisa dihubungi: ${e.message}`;
    return fail(attempt >= MAX_ATTEMPTS ? 'failed' : 'pending', msg, null, true);
  }
  if (r.ok) {
    await query(
      `UPDATE beats_hazard_reports SET status = 'sent', attempts = $4, last_error = NULL, hazard_ref = $2, response = $3,
              sent_at = now(), updated_at = now() WHERE id = $1`,
      [reportId, refFrom(r.text), r.text.slice(0, 1000), attempt],
    );
    return { status: 'sent' };
  }
  // 4xx (kecuali 408 / 429) = ditolak BEATS: dikirim ulang apa adanya tetap akan ditolak, jadi admin perlu mengecek
  const retry = r.status >= 500 || r.status === 408 || r.status === 429;
  const status = retry && attempt < MAX_ATTEMPTS ? 'pending' : 'failed';
  return fail(status, `BEATS menjawab HTTP ${r.status}.`, r.text, retry);
}

let running = false;
/** Kirim laporan yang sudah waktunya. Satu per satu supaya BEATS tidak dibanjiri. */
export async function processDueHazards(limit = 20) {
  if (running) return { sent: 0 };
  running = true;
  let sent = 0;
  try {
    const cfg = await getBeatsConfig(true);
    if (!beatsActive(cfg)) return { sent: 0 };
    const due = (
      await query(`SELECT id FROM beats_hazard_reports WHERE status = 'pending' AND next_try_at <= now() ORDER BY id LIMIT $1`, [limit])
    ).rows;
    for (const d of due) {
      const r = await sendHazard(d.id, cfg);
      if (r.status === 'sent') sent += 1;
    }
    return { sent };
  } finally {
    running = false;
  }
}

/** Admin: kirim (ulang) satu laporan sekarang, termasuk yang "skipped" / "failed". */
export async function resendHazard(reportId) {
  const cfg = await getBeatsConfig(true);
  if (!beatsActive(cfg)) return { status: 'disabled', error: 'Kiriman ke BEATS masih mati atau alamat API belum diisi.' };
  const u = await query(`UPDATE beats_hazard_reports SET status = 'pending', next_try_at = now(), updated_at = now() WHERE id = $1 AND status <> 'sent' RETURNING id`, [reportId]);
  if (!u.rowCount) return { status: 'unchanged', error: 'Laporan sudah terkirim atau tidak ditemukan.' };
  return sendHazard(reportId, cfg);
}

let timer = null;
export function startBeatsSender(everyMs = 5 * 60_000) {
  stopBeatsSender();
  timer = setInterval(() => void processDueHazards().catch((e) => console.error('[beats] gagal:', e.message)), everyMs);
  timer.unref?.();
}
export function stopBeatsSender() {
  if (timer) clearInterval(timer);
  timer = null;
}
