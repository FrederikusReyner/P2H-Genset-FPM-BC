// Uji kiriman temuan ke BEATS sebagai laporan Hazard (P2H Genset kode A / AA dan semua form digital), lewat API sungguhan.
// Database PostgreSQL dinyalakan sementara (embedded-postgres); BEATS diganti tiruan yang mencatat kiriman.
// Jalankan:  npm run test:beats
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const PORT = 5400 + Math.floor(Math.random() * 90);
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'p2h-beats-'));
process.env.DATABASE_URL = `postgres://postgres:postgres@localhost:${PORT}/p2h`;
process.env.JWT_SECRET ||= 'x'.repeat(40);
process.env.APP_URL = 'https://p2h.example.test';
process.env.BEATS_API_KEY = 'kunci-uji';

const PHOTO_RAW = fs.readFileSync(path.join(here, 'fixtures', 'foto-a.jpg'));
const PHOTO = `data:image/jpeg;base64,${PHOTO_RAW.toString('base64')}`;
const SIG_TEK = fs.readFileSync(path.join(here, 'fixtures', 'signature-mekanik.txt'), 'utf8').trim();
const SIG_SUP = fs.readFileSync(path.join(here, 'fixtures', 'signature-pengawas.txt'), 'utf8').trim();
const BEATS_URL = 'https://beats-uji.example.test/api/hazard';

describe('Kiriman temuan P2H ke BEATS (Hazard)', () => {
  let pg;
  let db;
  let beats;
  let server;
  let base;
  const tok = {};
  const uid = {};
  let meta;
  let units;
  let today;
  // BEATS tiruan: jawaban bisa diatur per tes, semua kiriman dicatat
  const sent = [];
  let reply = () => ({ status: 200, body: { statusCode: 2001001, message: 'Success', data: { id: 777001 } } });

  async function api(method, url, { as = 'admin', body } = {}) {
    const res = await fetch(base + url, {
      method,
      headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), Authorization: `Bearer ${tok[as]}` },
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    return { status: res.status, json: text ? JSON.parse(text) : null };
  }

  /** P2H dengan satu temuan AA (butir 1) dan satu temuan A (butir AA/A pertama yang cocok), lalu diverifikasi. */
  function answers() {
    const items = meta.checklist.flatMap((s) => s.items);
    const aa = items.find((i) => i.danger_code === 'AA');
    const a = items.find((i) => i.danger_code === 'A');
    const out = items.map((i) => ({ item_id: i.id, condition: 'baik' }));
    for (const o of out) {
      if (o.item_id === aa.id) Object.assign(o, { condition: 'rusak', note: 'Kabel terminal terbakar', photos: [PHOTO] });
      if (o.item_id === a.id) Object.assign(o, { condition: 'perbaiki', note: 'Baut kendor', photos: [PHOTO] });
    }
    return { out, aa, a };
  }

  async function submitP2H(unit, shiftDate, extra = {}) {
    const { out } = answers();
    const r = await api('POST', '/api/p2h', {
      as: 'tek',
      body: { unit_id: unit.id, shift_date: shiftDate, shift: 1, answers: out, signature_png: SIG_TEK, ...extra },
    });
    assert.equal(r.status, 201, JSON.stringify(r.json));
    return r.json.id;
  }

  const verify = (id) => api('POST', `/api/p2h/${id}/verify`, { as: 'sup', body: { signature_png: SIG_SUP } });
  const reports = async (formId) =>
    (await db.query('SELECT r.*, a.danger_code FROM beats_hazard_reports r JOIN p2h_answers a ON a.id = r.answer_id WHERE r.form_id = $1 ORDER BY a.danger_code DESC', [formId])).rows;

  async function waitFor(fn, ms = 4000) {
    const end = Date.now() + ms;
    for (;;) {
      const v = await fn();
      if (v || Date.now() > end) return v;
      await new Promise((r) => setTimeout(r, 50));
    }
  }

  let cfg;
  async function setConfig(patch) {
    cfg = { ...cfg, ...patch };
    const r = await api('PUT', '/api/admin/beats', { body: cfg });
    assert.equal(r.status, 200, JSON.stringify(r.json));
  }

  before(async () => {
    const EmbeddedPostgres = (await import('embedded-postgres')).default;
    pg = new EmbeddedPostgres({ databaseDir: dataDir, user: 'postgres', password: 'postgres', port: PORT, persistent: false, initdbFlags: ['--encoding=UTF8', '--locale=C'], onLog: () => {}, onError: () => {} });
    await pg.initialise();
    await pg.start();
    await pg.createDatabase('p2h');
    db = await import('../src/db.js');
    await (await import('../src/bootstrap.js')).bootstrap(() => {});
    beats = await import('../src/services/beats.js');
    beats.__setSenderForTest(async (url, init) => {
      sent.push({ url, headers: init.headers, body: JSON.parse(init.body) });
      const r = await reply();
      if (r.throw) throw new Error(r.throw);
      return new Response(JSON.stringify(r.body ?? {}), { status: r.status });
    });
    const { signToken } = await import('../src/middleware/auth.js');
    const { state } = await import('../src/state.js');
    const { createApp } = await import('../src/app.js');
    const { wita } = await import('../src/time.js');
    today = wita().date;
    const srn = (await db.query(`SELECT id FROM sites WHERE code = 'SRN'`)).rows[0].id;
    const mk = async (nrp, role, siteId, beatsIds = [null, null]) => {
      const u = (
        await db.query(
          `INSERT INTO users (nrp, name, password_hash, role, site_id, beats_employee_id, beats_company_id)
           VALUES ($1,$2,'x',$3,$4,$5,$6) RETURNING id, token_version`,
          [nrp, `Uji ${nrp}`, role, siteId, ...beatsIds],
        )
      ).rows[0];
      tok[nrp] = signToken(u);
      uid[nrp] = u.id;
    };
    await mk('admin', 'admin', null);
    await mk('tek', 'teknisi', srn, [80268, 5194]); // teknisi Suaran sudah punya ID BEATS
    await mk('sup', 'pengawas', srn); // pengawas belum: pakai ID cadangan
    units = (await db.query(`SELECT id, code FROM units WHERE site_id = $1 AND pmmr_group = 'produksi' ORDER BY code LIMIT 4`, [srn])).rows;
    await db.query(`UPDATE units SET status = 'running' WHERE id = ANY($1::int[])`, [units.map((u) => u.id)]);
    state.ready = true;
    server = createApp().listen(0);
    base = `http://127.0.0.1:${server.address().port}`;
    meta = (await api('GET', '/api/meta', { as: 'tek' })).json;
  });

  after(async () => {
    beats?.__setSenderForTest(null);
    server?.close();
    await db?.pool.end().catch(() => {});
    await pg?.stop().catch(() => {});
    fs.rmSync(dataDir, { recursive: true, force: true });
  });

  test('pengaturan bawaan: kiriman mati, ID dari BEATS (contoh Suaran), hanya admin', async () => {
    assert.equal((await api('GET', '/api/admin/beats', { as: 'sup' })).status, 403);
    const r = await api('GET', '/api/admin/beats');
    assert.equal(r.status, 200);
    cfg = r.json.config;
    assert.equal(cfg.enabled, false);
    assert.equal(r.json.active, false);
    assert.equal(r.json.api_key_set, true);
    assert.equal(cfg.tools_observation, 24685, 'Pengawasan Langsung');
    assert.equal(cfg.obyek, 1014, 'Bahaya Eletrikal');
    assert.equal(cfg.obyek_detil_default, 10141097, 'Pengamanan peralatan listrik');
    assert.equal(cfg.quick_action_aa, 2, 'STOP pekerjaan sampai temuan diperbaiki');
    assert.equal(cfg.sites.SRN.pja, 2053);
    assert.equal(cfg.sites.SRN.pja_child, 2131);
    assert.deepEqual(Object.keys(cfg.sites).sort(), ['BMO', 'GMO', 'LMO', 'SMO', 'SRN']);
    assert.equal(r.json.dummy.quick_action_a, cfg.quick_action_a, 'quick action A masih dummy');
  });

  test('lokasi HP tersimpan saat P2H dikirim; koordinat ngawur ditolak', async () => {
    const { out } = answers();
    const bad = await api('POST', '/api/p2h', {
      as: 'tek',
      body: { unit_id: units[3].id, shift_date: today, shift: 1, answers: out, signature_png: SIG_TEK, gps: { lat: 120, lng: 117 } },
    });
    assert.equal(bad.status, 422);
    const id = await submitP2H(units[0], today, { gps: { lat: 2.0449746930513752, lng: 117.69748203456403, accuracy: 12.5, at: new Date().toISOString() } });
    const f = (await db.query('SELECT gps_lat, gps_lng, gps_accuracy, gps_at FROM p2h_forms WHERE id = $1', [id])).rows[0];
    assert.equal(Number(f.gps_lat), 2.0449747);
    assert.equal(Number(f.gps_lng), 117.697482);
    assert.equal(Number(f.gps_accuracy), 12.5);
    assert.ok(f.gps_at);
    ctxForm.first = id;
  });

  const ctxForm = {};

  test('kiriman mati: verifikasi tetap jalan, temuan ditandai "skipped", tidak ada yang dikirim', async () => {
    const v = await verify(ctxForm.first);
    assert.equal(v.status, 200, JSON.stringify(v.json));
    assert.deepEqual(v.json.beats, { queued: 2, status: 'skipped' });
    const rows = await reports(ctxForm.first);
    assert.deepEqual(rows.map((x) => [x.danger_code, x.status]), [['AA', 'skipped'], ['A', 'skipped']]);
    assert.equal(sent.length, 0);
    // kirim manual saat masih mati: ditolak dengan pesan jelas
    const s = await api('POST', `/api/admin/beats/reports/${rows[0].id}/send`);
    assert.equal(s.json.status, 'disabled');
  });

  test('menyalakan kiriman: alamat API wajib, harus http(s)', async () => {
    let r = await api('PUT', '/api/admin/beats', { body: { ...cfg, enabled: true, url: '' } });
    assert.equal(r.status, 400);
    r = await api('PUT', '/api/admin/beats', { body: { ...cfg, enabled: true, url: 'ftp://x' } });
    assert.equal(r.status, 422);
    await setConfig({ enabled: true, url: BEATS_URL });
    assert.equal((await api('GET', '/api/admin/beats')).json.active, true);
  });

  test('isi kiriman sesuai format BeHazard (AA = STOP, foto base64, pelapor = pengawas, PIC = teknisi, koordinat HP)', async () => {
    const rows = await reports(ctxForm.first);
    const prev = await api('GET', `/api/admin/beats/reports/${rows[0].id}/preview`);
    assert.equal(prev.status, 200);
    assert.match(prev.json.payload.ffr[0].image, /^<base64 JPEG, \d+ KB>$/, 'pratinjau tidak memuat isi foto');
    assert.deepEqual(prev.json.missing, []);

    const s = await api('POST', `/api/admin/beats/reports/${rows[0].id}/send`);
    assert.equal(s.json.status, 'sent', JSON.stringify(s.json));
    assert.equal(sent.length, 1);
    const { url, headers, body: p } = sent[0];
    assert.equal(url, BEATS_URL);
    assert.equal(headers['X-API-KEY'], 'kunci-uji');
    assert.equal(headers['Content-Type'], 'application/json');
    const { aa } = answers();
    assert.equal(p.idToolsObservation, 24685);
    assert.equal(p.idObyek, 1014);
    assert.equal(p.idObyekDetil, beats.autoSub(aa.text) ?? 10141097, "sub ketidaksesuaian otomatis dari teks butir, atau bawaan");
    assert.equal(p.idQuickAction, 2, 'temuan AA = STOP pekerjaan sampai temuan diperbaiki');
    assert.equal(p.idPja, 2053);
    assert.equal(p.idPjaChild, 2131);
    assert.equal(p.idPic, 80268, 'PIC = teknisi yang mengisi P2H');
    assert.equal(p.idPerusahaan, 5194, 'perusahaan PIC');
    assert.equal(p.idPelapor, cfg.fallback_pelapor_id, 'pengawas tanpa ID BEATS: pakai cadangan');
    assert.equal(p.locationLatitude, 2.0449747);
    assert.equal(p.locationLongitude, 117.697482);
    assert.equal(p.ketLokasi, `Ruang genset ${units[0].code}`);
    assert.equal(p.ffr.length, 1);
    assert.equal(p.ffr[0].image, PHOTO_RAW.toString('base64'), 'foto base64 tanpa awalan data:');
    assert.match(p.deskripsi, new RegExp(units[0].code));
    assert.match(p.deskripsi, /^Temuan P2H kode AA \(unit STOP, jangan dijalankan sebelum diperbaiki\) pada genset /);
    assert.ok(p.deskripsi.includes(aa.text), 'butir temuan disebut');
    assert.match(p.deskripsi, /Kabel terminal terbakar/);
    assert.match(p.deskripsi, /, diverifikasi Uji sup pukul \d{2}:\d{2} WITA\. /);
    assert.match(p.deskripsi, /https:\/\/p2h\.example\.test\/p2h\/\d+/);
    // satu baris: tanpa baris baru, bagian dipisah " | "
    assert.ok(!/[\r\n]/.test(p.deskripsi), p.deskripsi);
    assert.match(p.deskripsi, /: .+ \(bagian .+\) dalam kondisi rusak\. Catatan teknisi: Kabel terminal terbakar\. Diperiksa Uji tek pada Shift I, .+, diverifikasi .+\. Detail dan foto: https?:\/\/\S+\/p2h\/\d+ \(laporan otomatis P2H Fixed Plant\)\.$/);

    const row = (await reports(ctxForm.first))[0];
    assert.equal(row.status, 'sent');
    assert.equal(row.hazard_ref, '777001', 'nomor laporan dari balasan BEATS');
    // sudah terkirim: tidak bisa dikirim dua kali
    assert.equal((await api('POST', `/api/admin/beats/reports/${rows[0].id}/send`)).json.status, 'unchanged');
    assert.equal(sent.length, 1);

    // butir A: quick action untuk A; sub ketidaksesuaian bisa diatur per butir
    const { a } = answers();
    await setConfig({ item_obyek_detil: { [a.id]: 10141095 } });
    await api('POST', `/api/admin/beats/reports/${rows[1].id}/send`);
    assert.equal(sent[1].body.idQuickAction, cfg.quick_action_a);
    assert.equal(sent[1].body.idObyekDetil, 10141095);
  });

  test('kiriman nyala: P2H yang diverifikasi langsung terkirim, waktunya = waktu verifikasi', async () => {
    const before = sent.length;
    const id = await submitP2H(units[1], today);
    const v = await verify(id);
    assert.deepEqual(v.json.beats, { queued: 2, status: 'pending' });
    const done = await waitFor(async () => (await reports(id)).every((x) => x.status === 'sent'));
    assert.ok(done, 'kedua temuan terkirim otomatis');
    assert.equal(sent.length, before + 2);
    // tanpa lokasi HP dan tanpa koordinat site: kosong
    assert.equal(sent.at(-1).body.locationLatitude, null);
    // verifikasi tidak dibuat ulang untuk P2H yang sudah dicatat
    assert.equal((await db.query('SELECT count(*)::int AS n FROM beats_hazard_reports WHERE form_id = $1', [id])).rows[0].n, 2);
  });

  test('gagal kirim: server BEATS error / tidak terjangkau dicoba ulang nanti, ditolak (4xx) perlu dicek admin', async () => {
    const id = await submitP2H(units[2], today);
    reply = () => ({ status: 503, body: { message: 'sibuk' } });
    await verify(id);
    let rows = await waitFor(async () => {
      const r = await reports(id);
      return r.every((x) => x.attempts === 1) && r;
    });
    assert.ok(rows, 'sudah dicoba sekali');
    for (const x of rows) {
      assert.equal(x.status, 'pending');
      assert.match(x.last_error, /HTTP 503/);
      assert.ok(new Date(x.next_try_at) > new Date(), 'dicoba ulang nanti');
    }

    reply = () => ({ throw: 'getaddrinfo ENOTFOUND' });
    let r = await api('POST', `/api/admin/beats/reports/${rows[0].id}/send`);
    assert.equal(r.json.status, 'pending');
    assert.match(r.json.error, /tidak bisa dihubungi/);

    reply = () => ({ status: 400, body: { message: 'idLokasi tidak valid' } });
    r = await api('POST', `/api/admin/beats/reports/${rows[0].id}/send`);
    assert.equal(r.json.status, 'failed');
    const failed = (await reports(id))[0];
    assert.match(failed.response, /idLokasi tidak valid/, 'balasan BEATS disimpan untuk dicek admin');

    const list = await api('GET', '/api/admin/beats/reports?status=failed');
    assert.ok(list.json.items.some((x) => x.id === failed.id && x.subject === units[2].code && x.source === 'P2H Genset' && x.path.startsWith('/p2h/')));
    assert.ok(list.json.counts.failed >= 1);
    reply = () => ({ status: 201, body: { id: 'HZ-1' } });
    r = await api('POST', `/api/admin/beats/reports/${failed.id}/send`);
    assert.equal(r.json.status, 'sent', 'admin bisa mengirim ulang setelah diperbaiki');
  });

  test('pengaturan belum lengkap atau P2H tidak lagi terverifikasi: tidak dikirim, alasannya jelas', async () => {
    const id = await submitP2H(units[3], today);
    await setConfig({ enabled: false });
    await verify(id);
    const rows = await reports(id);
    await setConfig({ enabled: true, sites: { ...cfg.sites, SRN: { ...cfg.sites.SRN, pja: null } } });
    const before = sent.length;
    let r = await api('POST', `/api/admin/beats/reports/${rows[0].id}/send`);
    assert.equal(r.json.status, 'failed');
    assert.match(r.json.error, /belum lengkap: idPja/);

    await setConfig({ sites: { ...cfg.sites, SRN: { ...cfg.sites.SRN, pja: 2053 } } });
    assert.equal((await api('DELETE', `/api/p2h/${id}/verify`)).status, 200);
    r = await api('POST', `/api/admin/beats/reports/${rows[0].id}/send`);
    assert.equal(r.json.status, 'failed');
    assert.match(r.json.error, /terverifikasi/);
    assert.equal(sent.length, before, 'tidak ada yang terkirim');
  });

  /* ---------- form digital ---------- */

  /** Butir yang bisa jadi temuan: cek STOP / perbaiki, atau ukur yang punya batas. */
  const findingItem = (sections) => {
    const items = sections.flatMap((s) => s.items);
    return (
      items.find((i) => i.kind === 'check' && i.severity === 'stop') ||
      items.find((i) => i.kind === 'check' && i.severity === 'fix') ||
      items.find((i) => i.kind === 'measure' && i.severity !== 'note' && (i.max_value != null || i.min_value != null)) ||
      null
    );
  };
  /** Jawaban lengkap: semua baik / dalam batas, kecuali satu butir temuan (dengan catatan, dan foto bila withPhoto). */
  const formAnswers = (sections, bad, withPhoto = true) =>
    sections.flatMap((s) => s.items).map((it) => {
      const extra = withPhoto ? { photos: [PHOTO] } : {};
      if (it.id === bad.id) {
        if (it.kind === 'check') return { item_id: it.id, condition: 'bad', note: 'Temuan uji BEATS', ...extra };
        const v = bad.max_value != null ? Number(bad.max_value) + 10 : Number(bad.min_value) - 1;
        return { item_id: it.id, values: Object.fromEntries(it.fields.map((f) => [f.key, v])), note: 'Temuan uji BEATS', ...extra };
      }
      if (it.kind === 'check') return { item_id: it.id, condition: 'good' };
      if (it.kind === 'measure') {
        const v = it.min_value != null ? Number(it.min_value) + 1 : it.max_value != null ? Number(it.max_value) / 2 : 1;
        return { item_id: it.id, values: Object.fromEntries(it.fields.map((f) => [f.key, v])), ...extra };
      }
      return { item_id: it.id, value: it.input_type === 'date' ? '2027-06-30' : it.input_type === 'number' ? '5' : 'ok' };
    });
  const formReports = async (recordId) =>
    (await db.query('SELECT * FROM beats_hazard_reports WHERE form_record_id = $1 ORDER BY id', [recordId])).rows;

  test('semua form digital: temuan terkirim ke BEATS sesudah diverifikasi, format BeHazard sama dengan P2H Genset', async () => {
    await setConfig({ enabled: true, url: BEATS_URL });
    reply = () => ({ status: 200, body: { statusCode: 2001001, data: { id: 880000 + sent.length } } });
    const codes = {};
    for (const s of (await db.query('SELECT id, code FROM sites')).rows) codes[s.id] = s.code;
    const types = (await api('GET', '/api/forms')).json.items;
    assert.ok(types.length >= 11, `form digital: ${types.map((t) => t.code).join(', ')}`);
    const seen = { stop: 0, fix: 0 };
    const tested = [];
    for (const t of types) {
      let ov = (await api('GET', `/api/forms/${t.code}`)).json;
      if (!ov.subjects.length) {
        // form tanpa objek bawaan (mis. metal catcher): admin menambah objek dulu di Kelola
        const srnId = (await db.query(`SELECT id FROM sites WHERE code = 'SRN'`)).rows[0].id;
        const add = await api('POST', `/api/forms/${t.code}/subjects`, { body: { site_id: srnId, name: `Uji ${t.short_name}` } });
        assert.equal(add.status, 201, `${t.code}: ${JSON.stringify(add.json)}`);
        ov = (await api('GET', `/api/forms/${t.code}`)).json;
      }
      // objek pertama yang punya butir yang bisa jadi temuan
      let subj = null;
      let cl = null;
      let bad = null;
      for (const s of ov.subjects) {
        cl = (await api('GET', `/api/forms/${t.code}/checklist?subject_id=${s.id}`)).json.sections;
        bad = findingItem(cl);
        if (bad) {
          subj = s;
          break;
        }
      }
      assert.ok(subj, `${t.code}: ada objek dengan butir yang bisa jadi temuan`);
      const rec = await api('POST', `/api/forms/${t.code}/records`, {
        body: { subject_id: subj.id, record_date: today, signature_png: SIG_TEK, answers: formAnswers(cl, bad) },
      });
      assert.equal(rec.status, 201, `${t.code}: ${JSON.stringify(rec.json)}`);
      const before = sent.length;
      const v = await api('POST', `/api/forms/${t.code}/records/${rec.json.id}/verify`, { body: { signature_png: SIG_SUP } });
      assert.equal(v.status, 200, `${t.code}: ${JSON.stringify(v.json)}`);
      assert.deepEqual(v.json.beats, { queued: 1, status: 'pending' }, t.code);
      const done = await waitFor(async () => (await formReports(rec.json.id)).every((x) => x.status === 'sent'));
      assert.ok(done, `${t.code}: ${JSON.stringify(await formReports(rec.json.id))}`);
      assert.equal(sent.length, before + 1, `${t.code}: satu butir temuan = satu laporan`);

      const p = sent.at(-1).body;
      const sc = codes[subj.site_id];
      seen[bad.severity] += 1;
      assert.equal(p.idQuickAction, bad.severity === 'stop' ? 2 : cfg.quick_action_a, `${t.code}: quick action`);
      assert.equal(p.idToolsObservation, 24685);
      assert.equal(p.idObyek, 1014);
      assert.equal(p.idObyekDetil, (t.code === 'tools_monthly' ? null : beats.autoSub(bad.text)) ?? cfg.obyek_detil_default, `${t.code}: sub ketidaksesuaian`);
      assert.equal(p.idPja, cfg.sites[sc].pja, `${t.code}: PJA site ${sc}`);
      assert.equal(p.idPjaChild, cfg.sites[sc].pja_child);
      assert.equal(p.idLokasi, cfg.sites[sc].lokasi);
      assert.equal(p.ketLokasi, `${t.short_name} ${subj.name}`.slice(0, 200));
      assert.equal(p.idPic, cfg.fallback_pic_id, 'admin pengisi tanpa ID BEATS: cadangan');
      assert.equal(p.ffr.length, 1);
      assert.equal(p.ffr[0].image, PHOTO_RAW.toString('base64'));
      for (const k of ['idPerusahaan', 'idPelapor', 'idSumberdata', 'idStatus']) assert.notEqual(p[k], null, `${t.code}: ${k}`);
      assert.ok(p.deskripsi.includes(subj.name), `${t.code}: objek disebut`);
      assert.ok(p.deskripsi.includes(bad.text), `${t.code}: butir disebut`);
      assert.ok(p.deskripsi.includes(`/f/${t.code}/r/${rec.json.id} `), `${t.code}: tautan isian`);
      assert.match(p.deskripsi, bad.severity === 'stop' ? /Temuan STOP/ : /Temuan perlu diperbaiki/);
      if (bad.kind === 'measure') assert.match(p.deskripsi, /\) terukur .+, di luar batas (min|maks) /, `${t.code}: hasil ukur`);
      else assert.match(p.deskripsi, new RegExp(`dinilai "${bad.bad_label}"\\. Catatan teknisi: Temuan uji BEATS\\.`));
      assert.ok(!/[\r\n]/.test(p.deskripsi), `${t.code}: deskripsi satu baris: ${p.deskripsi}`);
      assert.match(p.deskripsi, new RegExp(`^Temuan (perlu diperbaiki|STOP .+) pada ${t.short_name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} .+: .+ \\(bagian .+\\) .+\\. Diperiksa .+ pada .+, diverifikasi .+ pukul .+ WITA\\. Detail dan foto: \\S+/f/${t.code}/r/${rec.json.id} \\(laporan otomatis P2H Fixed Plant\\)\\.$`), t.code);
      tested.push(`${t.code}:${bad.kind}/${bad.severity}`);
    }
    assert.equal(tested.length, types.length, `semua form teruji: ${tested.join(', ')}`);
    assert.ok(seen.fix > 0);

    // butir bertingkat STOP (bisa diatur admin di Kelola): quick action STOP, judul "Temuan STOP"
    const sdOv = (await api('GET', '/api/forms/safety_device')).json;
    const srnId = (await db.query(`SELECT id FROM sites WHERE code = 'SRN'`)).rows[0].id;
    const add = await api('POST', '/api/forms/safety_device/subjects', { body: { site_id: srnId, name: 'Uji STOP', copy_from: sdOv.subjects[0].id } });
    assert.equal(add.status, 201, JSON.stringify(add.json));
    const stopCl = (await api('GET', `/api/forms/safety_device/checklist?subject_id=${add.json.id}`)).json.sections;
    const stopItem = stopCl.flatMap((s) => s.items).find((i) => i.kind === 'check');
    await db.query(`UPDATE form_items SET severity = 'stop' WHERE id = $1`, [stopItem.id]);
    const stopRec = await api('POST', '/api/forms/safety_device/records', {
      body: { subject_id: add.json.id, record_date: today, signature_png: SIG_TEK, answers: formAnswers(stopCl, { ...stopItem, severity: 'stop' }) },
    });
    assert.equal(stopRec.status, 201, JSON.stringify(stopRec.json));
    await api('POST', `/api/forms/safety_device/records/${stopRec.json.id}/verify`, { body: { signature_png: SIG_SUP } });
    assert.ok(await waitFor(async () => (await formReports(stopRec.json.id)).every((x) => x.status === 'sent')));
    const sp = sent.at(-1).body;
    assert.equal(sp.idQuickAction, 2, 'STOP = STOP pekerjaan sampai temuan diperbaiki');
    assert.match(sp.deskripsi, /^Temuan STOP \(jangan dioperasikan sebelum diperbaiki\) pada Safety Device Uji STOP/);
    assert.ok(sp.deskripsi.includes('Uji STOP'));

    const list = (await api('GET', '/api/admin/beats/reports')).json.items;
    const sd = list.find((x) => x.source === 'Safety Device');
    assert.ok(sd && sd.path.startsWith('/f/safety_device/r/') && ['STOP', 'Perbaiki'].includes(sd.level), JSON.stringify(sd));
  });

  test('form digital: temuan wajib foto (juga ukur di luar batas), lokasi HP jadi koordinat, isian belum diverifikasi tidak dicatat', async () => {
    // semua form (termasuk arus motor, tools, metal catcher) wajib foto untuk butir temuan, karena BeHazard wajib foto
    for (const t of (await api('GET', '/api/forms')).json.items) {
      const ty = (await api('GET', `/api/forms/${t.code}`)).json.type;
      assert.equal(ty.photo_required, true, `${t.code}: foto wajib`);
    }
    const ov = (await api('GET', '/api/forms/ampere')).json;
    let subj = null;
    let cl = null;
    let bad = null;
    for (const s of ov.subjects) {
      cl = (await api('GET', `/api/forms/ampere/checklist?subject_id=${s.id}`)).json.sections;
      bad = findingItem(cl);
      if (bad) {
        subj = s;
        break;
      }
    }
    assert.equal(bad.kind, 'measure');
    const { addDays } = await import('../src/time.js');
    const body = (answers, extra = {}) => ({ subject_id: subj.id, record_date: addDays(today, -1), signature_png: SIG_TEK, answers, ...extra });
    // arus di luar batas tanpa foto: ditolak saat dikirim
    const noPhoto = await api('POST', '/api/forms/ampere/records', { body: body(formAnswers(cl, bad, false)) });
    assert.equal(noPhoto.status, 422, JSON.stringify(noPhoto.json));
    assert.equal(noPhoto.json.error.code, 'photo_required');
    assert.match(noPhoto.json.error.message, /di luar batas: foto wajib dilampirkan/);

    // dengan foto + lokasi HP
    const gps = { lat: -1.9876543, lng: 117.1234567, accuracy: 8, at: new Date().toISOString() };
    const rec = await api('POST', '/api/forms/ampere/records', { body: body(formAnswers(cl, bad), { gps }) });
    assert.equal(rec.status, 201, JSON.stringify(rec.json));
    const saved = (await db.query('SELECT gps_lat, gps_lng, gps_accuracy FROM form_records WHERE id = $1', [rec.json.id])).rows[0];
    assert.deepEqual([Number(saved.gps_lat), Number(saved.gps_lng), Number(saved.gps_accuracy)], [-1.9876543, 117.1234567, 8]);
    assert.equal((await formReports(rec.json.id)).length, 0, 'belum diverifikasi: belum dicatat');
    const bad2 = await api('POST', '/api/forms/ampere/records', { body: { ...body(formAnswers(cl, bad)), record_date: addDays(today, -2), gps: { lat: 120, lng: 1 } } });
    assert.equal(bad2.status, 422, 'koordinat ngawur ditolak');

    await api('POST', `/api/forms/ampere/records/${rec.json.id}/verify`, { body: { signature_png: SIG_SUP } });
    assert.ok(await waitFor(async () => (await formReports(rec.json.id)).every((x) => x.status === 'sent')));
    const p = sent.at(-1).body;
    assert.equal(p.locationLatitude, -1.9876543, 'koordinat dari lokasi HP');
    assert.equal(p.locationLongitude, 117.1234567);
    assert.match(p.deskripsi, /^Temuan perlu diperbaiki pada Arus Motor /);
  });

  test('sub ketidaksesuaian otomatis dari teks butir; pilihan admin per butir tetap didahulukan; alat tools selalu bawaan', () => {
    const { autoSub } = beats;
    assert.equal(autoSub('Kondisi kabel load cell'), 10141095, 'kabel tidak layak');
    assert.equal(autoSub('Periksa semua sambungan kabel dan kondisinya'), 10141095);
    assert.equal(autoSub('Tahanan isolasi'), 30031137, 'potensi arus pendek');
    assert.equal(autoSub('Megger primer'), 30031137);
    assert.equal(autoSub('Periksa Sekring & pemutus arus/Circuit breaker'), 10141096, 'instalasi listrik tidak layak');
    assert.equal(autoSub('Terminal bolts & nuts (kekencangan)'), 10141096);
    assert.equal(autoSub('Resistance grounding'), 10141096);
    assert.equal(autoSub('Kondisi APAR (panel room)'), null, 'APAR bukan instalasi: bawaan');
    assert.equal(autoSub('Kebersihan di dalam panel'), null);
    assert.equal(autoSub('Periksa level oli, tambah bila kurang'), null, 'bukan kelistrikan: bawaan');
    const f = { site_code: 'SRN', ket_lokasi: () => 'x', description: 'x', item_text: 'Kondisi kabel load cell', item_key: 'f1', severe: false };
    const c = { ...cfg, item_obyek_detil: {} };
    assert.equal(beats.buildHazardPayload({ f, photos: [], cfg: c }).payload.idObyekDetil, 10141095);
    assert.equal(beats.buildHazardPayload({ f, photos: [], cfg: { ...c, item_obyek_detil: { f1: 30031137 } } }).payload.idObyekDetil, 30031137, 'admin didahulukan');
    assert.equal(beats.buildHazardPayload({ f: { ...f, auto_sub: false }, photos: [], cfg: c }).payload.idObyekDetil, c.obyek_detil_default, 'tools: bawaan');
  });

  test('ID BEATS pengguna: disimpan admin, tidak terhapus bila form lama tidak mengirimnya', async () => {
    const base = { name: 'Uji sup', role: 'pengawas', site_id: (await db.query(`SELECT id FROM sites WHERE code='SRN'`)).rows[0].id, is_active: true };
    let r = await api('PUT', `/api/users/${uid.sup}`, { body: { ...base, beats_employee_id: 69999, beats_company_id: 5194 } });
    assert.equal(r.status, 200, JSON.stringify(r.json));
    assert.equal(Number(r.json.item.beats_employee_id), 69999);
    r = await api('PUT', `/api/users/${uid.sup}`, { body: base });
    assert.equal(Number(r.json.item.beats_employee_id), 69999);
    r = await api('PUT', `/api/users/${uid.sup}`, { body: { ...base, beats_employee_id: null } });
    assert.equal(r.json.item.beats_employee_id, null);
    assert.equal((await api('PUT', `/api/users/${uid.sup}`, { body: { ...base, beats_employee_id: -1 } })).status, 422);
  });
});
