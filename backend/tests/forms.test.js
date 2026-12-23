// Uji form digital serbaguna (contoh form per shift, tools, arus motor, safety device, metal catcher, grounding, jembatan timbang, trafo, oil trap, panel, box local control, terminal motor) lewat API sungguhan.
// Database PostgreSQL dinyalakan sementara (embedded-postgres) lalu dihapus. Jalankan:  npm run test:forms
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const PORT = 5400 + Math.floor(Math.random() * 90);
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'p2h-forms-'));
process.env.DATABASE_URL = `postgres://postgres:postgres@localhost:${PORT}/p2h`;
process.env.JWT_SECRET ||= 'x'.repeat(40);
process.env.APP_URL = 'https://p2h.example.test';

const PHOTO = `data:image/jpeg;base64,${fs.readFileSync(path.join(here, 'fixtures', 'foto-a.jpg')).toString('base64')}`;
const SIG = fs.readFileSync(path.join(here, 'fixtures', 'signature-mekanik.txt'), 'utf8').trim();

describe('Form digital serbaguna', () => {
  let pg;
  let db;
  let server;
  let base;
  const tok = {};
  const site = {};
  let today;

  async function api(method, url, { as = 'admin', body } = {}) {
    // butir ukur di luar batas = temuan yang wajib foto: tes lama yang mengirim angka saja diberi satu foto
    // (foto pada butir yang dalam batas diabaikan server). Butir cek tidak disentuh, supaya tes "tanpa foto ditolak" tetap berlaku.
    if (body && Array.isArray(body.answers)) {
      body = { ...body, answers: body.answers.map((a) => (a.values && a.photos === undefined && a.keep_photo_ids === undefined ? { ...a, photos: [PHOTO] } : a)) };
    }
    const res = await fetch(base + url, {
      method,
      headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), Authorization: `Bearer ${tok[as]}` },
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    return { status: res.status, json: text ? JSON.parse(text) : null };
  }

  before(async () => {
    const EmbeddedPostgres = (await import('embedded-postgres')).default;
    pg = new EmbeddedPostgres({ databaseDir: dataDir, user: 'postgres', password: 'postgres', port: PORT, persistent: false, initdbFlags: ['--encoding=UTF8', '--locale=C'], onLog: () => {}, onError: () => {} });
    await pg.initialise();
    await pg.start();
    await pg.createDatabase('p2h');
    db = await import('../src/db.js');
    await (await import('../src/bootstrap.js')).bootstrap(() => {});
    // contoh form per shift (isi P2H LV lama) untuk menguji form per shift & rekap WhatsApp per shift
    const { SHIFT_FORM } = await import('./fixtures/shift-form.js');
    await (await import('../src/forms/bootstrap.js')).seedForms(() => {}, [SHIFT_FORM]);
    const { signToken } = await import('../src/middleware/auth.js');
    const { state } = await import('../src/state.js');
    const { createApp } = await import('../src/app.js');
    const { wita } = await import('../src/time.js');
    today = wita().date;
    for (const s of (await db.query('SELECT id, code FROM sites')).rows) site[s.code] = s.id;
    const mk = async (nrp, role, siteId) => {
      const u = (await db.query(`INSERT INTO users (nrp, name, password_hash, role, site_id) VALUES ($1,$2,'x',$3,$4) RETURNING id, token_version`, [nrp, `Uji ${nrp}`, role, siteId])).rows[0];
      tok[nrp] = signToken(u);
    };
    await mk('admin', 'admin', null);
    await mk('tek', 'teknisi', site.SRN);
    await mk('tek2', 'teknisi', site.BMO);
    await mk('sup', 'pengawas', site.SRN);
    state.ready = true;
    server = createApp().listen(0);
    base = `http://127.0.0.1:${server.address().port}`;
  });

  after(async () => {
    server?.close();
    await db?.pool.end().catch(() => {});
    await pg?.stop().catch(() => {});
    fs.rmSync(dataDir, { recursive: true, force: true });
  });

  /** jawaban: semua butir "baik"/terisi, kecuali yang diubah lewat fn */
  function fill(sections, fn = () => null) {
    const answers = [];
    for (const s of sections) {
      for (const it of s.items) {
        const o = fn(it);
        if (o === 'skip') continue;
        if (o) answers.push({ item_id: it.id, ...o });
        else if (it.kind === 'check') answers.push({ item_id: it.id, condition: 'good' });
        else if (it.kind === 'measure') answers.push({ item_id: it.id, values: Object.fromEntries(it.fields.map((f) => [f.key, it.min_value != null ? it.min_value + 1 : 1])) });
        else answers.push({ item_id: it.id, value: it.input_type === 'date' ? '2027-06-30' : 'ok' });
      }
    }
    return answers;
  }

  test('layar pilih form: 11 jenis form dari form kertas (+ contoh form per shift untuk uji), periode sesuai jadwal', async () => {
    const r = await api('GET', '/api/forms');
    assert.equal(r.status, 200);
    assert.deepEqual(r.json.items.map((t) => t.code), [
      'p2h_lv', 'ampere', 'grounding', 'motor_terminal', 'safety_device', 'metal_catcher', 'weighbridge', 'trafo', 'panel', 'lcs', 'tools_monthly', 'oil_trap',
    ]);
    const period = Object.fromEntries(r.json.items.map((t) => [t.code, t.period]));
    assert.deepEqual(
      { ...period },
      {
        p2h_lv: 'shift', tools_monthly: 'quarter', ampere: 'month', safety_device: 'week', metal_catcher: 'week', grounding: 'half',
        weighbridge: 'week', trafo: 'month', oil_trap: 'week', panel: 'biweek', lcs: 'biweek', motor_terminal: 'quarter',
      },
    );
    const by = Object.fromEntries(r.json.items.map((t) => [t.code, t]));
    assert.equal(by.tools_monthly.subjects, 1);
    assert.equal(by.safety_device.subjects, 12); // 5 area Suaran + 4 area Gurimbang + 3 area Sambarata
    assert.equal(by.safety_device.period_label, 'Minggu ini');
    // teknisi site lain tidak melihat objek Suaran
    const r2 = await api('GET', '/api/forms', { as: 'tek2' });
    assert.equal(r2.json.items.find((t) => t.code === 'safety_device').subjects, 0);
  });

  test('isi awal sesuai form kertas: safety device per area, 72 + 43 tools, 40 motor, P2H LV', async () => {
    const sd = await api('GET', '/api/forms/safety_device', { as: 'tek' });
    assert.equal(sd.json.type.subject_label, 'Area');
    const names = sd.json.subjects.map((s) => s.name);
    assert.deepEqual(names, ['Inloading 1', 'Outloading 1', 'Inloading 3', 'BLC', 'Outloading 3']);
    const counts = Object.fromEntries(sd.json.subjects.map((s) => [s.name, s.own_items]));
    assert.equal(counts['Inloading 1'], 11 + 13 + 21);
    assert.equal(counts.BLC, 28 + 27);
    // tiap conveyor satu bagian, butir lama per conveyor tetap
    const secs = async (id, as = 'tek') => (await api('GET', `/api/forms/safety_device/checklist?subject_id=${id}`, { as })).json.sections;
    const blc = await secs(sd.json.subjects.find((s) => s.name === 'BLC').id);
    assert.deepEqual(blc.map((x) => [x.title, x.items.length]), [['CV-18', 28], ['CV-10', 27]]);
    const in3 = await secs(sd.json.subjects.find((s) => s.name === 'Inloading 3').id);
    assert.deepEqual(in3.map((x) => x.title), ['CV-46', 'CV-47', 'CV-48']);
    assert.deepEqual((await secs(sd.json.subjects.find((s) => s.name === 'Outloading 3').id)).map((x) => x.title), ['CV-49', 'CV-50']);
    // Gurimbang dari form ELSMART: bagian per peralatan, DI PLC / tipe sensor sebagai spesifikasi, Baik / Rusak
    const gmoSd = (await api('GET', '/api/forms/safety_device')).json.subjects.filter((s) => s.site_id === site.GMO);
    assert.deepEqual(gmoSd.map((s) => [s.name, s.own_items]), [['BLC', 4], ['Crusher 14', 13], ['Crusher 02', 39], ['OLC', 58]]);
    const olc = await secs(gmoSd.find((s) => s.name === 'OLC').id, 'admin');
    assert.deepEqual(olc.map((x) => [x.title, x.items.length]), [['Loading Conveyor', 13], ['Overland Conveyor', 15], ['Transfer Conveyor 2', 14], ['Reclaim Conveyor', 16]]);
    const ws = olc[3].items.at(-1);
    assert.deepEqual([ws.text, ws.spec, ws.good_label, ws.bad_label], ['Limit Switch Counter Weight', 'DI 03 / CH9', 'Baik', 'Rusak']);
    // server lama (objek per conveyor): sql/026 menonaktifkan conveyor yang punya isian, menghapus yang belum, lalu area ditambahkan sekali
    {
      const fsx = await import('node:fs');
      const { addSubjectsOnce } = await import('../src/forms/bootstrap.js');
      const { SAFETY_AREAS_2026_12 } = await import('../src/forms/seed.js');
      const typeId = (await db.query(`SELECT id FROM form_types WHERE code = 'safety_device'`)).rows[0].id;
      await db.query(`UPDATE form_types SET subject_label = 'Conveyor' WHERE id = $1`, [typeId]);
      await db.query('DELETE FROM form_subjects WHERE form_type_id = $1', [typeId]);
      const mk = async (name, siteId = site.SRN) => (await db.query(`INSERT INTO form_subjects (form_type_id, site_id, name, detail) VALUES ($1,$2,$3,'Inloading') RETURNING id`, [typeId, siteId, name])).rows[0].id;
      const cv11 = await mk('CV-11');
      const cv12 = await mk('CV-12');
      const other = await mk('CV-11', site.BMO); // site lain tidak tersentuh
      await db.query(
        `INSERT INTO form_records (form_type_id, subject_id, site_id, record_date, user_id, filler_name, subject_name, site_name, result)
         VALUES ($1,$2,$3,$4,(SELECT id FROM users LIMIT 1),'Uji','CV-11','Suaran','ok')`,
        [typeId, cv11, site.SRN, today],
      );
      await db.query(fsx.readFileSync(new URL('../sql/026_safety_device_per_area.sql', import.meta.url), 'utf8'));
      const left = (await db.query('SELECT id, is_active FROM form_subjects WHERE id = ANY($1::int[]) ORDER BY id', [[cv11, cv12, other]])).rows;
      assert.deepEqual(left, [{ id: cv11, is_active: false }, { id: other, is_active: true }], 'CV-11 punya isian: nonaktif; CV-12 dihapus');
      assert.equal(await addSubjectsOnce('_uji_sd_area', 'safety_device', SAFETY_AREAS_2026_12, () => {}), 9);
      assert.equal(await addSubjectsOnce('_uji_sd_area', 'safety_device', SAFETY_AREAS_2026_12, () => {}), 0);
      const after = (await api('GET', '/api/forms/safety_device', { as: 'tek' })).json;
      assert.equal(after.type.subject_label, 'Area');
      assert.deepEqual(after.subjects.map((x) => x.name), ['Inloading 1', 'Outloading 1', 'Inloading 3', 'BLC', 'Outloading 3']);
      await db.query('DELETE FROM form_records WHERE subject_id = $1', [cv11]);
      await db.query('DELETE FROM form_subjects WHERE id = ANY($1::int[])', [[cv11, other]]);
      const { SAFETY_SMO_2026_12 } = await import('../src/forms/sambarata.js');
      assert.equal(await addSubjectsOnce('_uji_sd_smo', 'safety_device', SAFETY_SMO_2026_12, () => {}), 3);
    }
    // metal catcher / detector Suaran (form kertas 18 Des 2026): 5 unit, 4 metal tester OK / NO, type test & sensitivitas
    {
      const mc = (await api('GET', '/api/forms/metal_catcher', { as: 'tek' })).json;
      assert.equal(mc.type.name, 'Pengujian Metal Catcher / Metal Detector');
      assert.deepEqual(mc.subjects.map((x) => [x.name, x.detail]), [
        ['CV-12', 'Metal detector · sensitivitas 1,1'], ['CV-14', 'Metal catcher'], ['CV-15', 'Metal catcher'], ['CV-47', 'Metal catcher'], ['CV-49', 'Metal catcher'],
      ]);
      assert.deepEqual(mc.type.header_fields.map((x) => x.key), ['type_test', 'sensitivitas', 'operator_cpp']);
      const mcl = async () => (await api('GET', `/api/forms/metal_catcher/checklist?subject_id=${mc.subjects[0].id}`, { as: 'tek' })).json.sections;
      const want = ['Besi Plate 3 x 100 x 100 mm', 'Besi Plate 3 x 100 x 200 mm', 'Besi Siku 5 x 80 mm', 'Besi Siku 3 x 200 mm'];
      let ms = await mcl();
      assert.deepEqual(ms.map((x) => x.title), ['Metal tester']);
      assert.deepEqual(ms[0].items.map((i) => [i.text, i.good_label, i.bad_label]), want.map((t) => [t, 'OK', 'NO']));
      // server lama (butir plat 30x30 dst., tanpa unit): sql/027 mengganti butir (yang lama dinonaktifkan), boleh dijalankan ulang
      const tid = (await db.query(`SELECT id FROM form_types WHERE code = 'metal_catcher'`)).rows[0].id;
      await db.query(`UPDATE form_types SET name = 'Pengujian Metal Catcher', header_fields = '[{"key":"merk_type","label":"Merk / type","type":"text"}]' WHERE id = $1`, [tid]);
      await db.query(`UPDATE form_sections SET title = 'Metal yang dites' WHERE id = $1`, [ms[0].id]);
      await db.query('DELETE FROM form_items WHERE section_id = $1', [ms[0].id]);
      await db.query(`INSERT INTO form_items (form_type_id, section_id, sort_order, label, text, kind, good_label, bad_label) VALUES ($1,$2,1,'1','Plate 3 mm x 30 mm x 30 mm','check','Ketarik','Tidak')`, [tid, ms[0].id]);
      const sql027 = (await import('node:fs')).readFileSync(new URL('../sql/027_metal_catcher_suaran.sql', import.meta.url), 'utf8');
      await db.query(sql027);
      await db.query(sql027);
      ms = await mcl();
      assert.deepEqual(ms[0].items.map((i) => [i.text, i.good_label, i.needs_photo]), want.map((t) => [t, 'OK', true]), 'butir lama tidak tampil, butir baru sekali saja');
      assert.equal((await db.query(`SELECT count(*)::int AS n FROM form_items WHERE section_id = $1 AND NOT is_active`, [ms[0].id])).rows[0].n, 1);
      const mt = (await api('GET', '/api/forms/metal_catcher')).json.type;
      assert.deepEqual([mt.name, mt.header_fields.map((x) => x.key)], ['Pengujian Metal Catcher / Metal Detector', ['type_test', 'sensitivitas', 'operator_cpp']]);
    }
    const tools = await api('GET', '/api/forms/tools_monthly', { as: 'tek' });
    // 75 baris di kertas = 72 alat + 3 judul kelompok (Screwdriver, Reversible gear spanner, Double open ended spanner),
    // ditambah 43 alat dari form inspeksi 1 Des 2026 yang belum ada di daftar awal
    assert.equal(tools.json.subjects[0].own_items, 72 + 43);
    const amp = await api('GET', '/api/forms/ampere', { as: 'tek' });
    assert.equal(amp.json.subjects[0].own_items, 40); // termasuk Motor 1 / Motor 2 CV-10, CV-18, KM-23
    const lv = await api('GET', '/api/forms/p2h_lv/checklist');
    assert.equal(lv.json.sections.length, 3);
    assert.equal(lv.json.sections.flatMap((s) => s.items).length, 8 + 22 + 10);
  });

  test('form tambahan: grounding, jembatan timbang, trafo (bulanan + butir tahunan)', async () => {
    const own = async (code) => (await api('GET', `/api/forms/${code}`)).json;
    const g = await own('grounding');
    assert.equal(g.subjects[0].name, 'Suaran - BMO 1');
    assert.equal(g.subjects[0].own_items, 21 * 2); // 21 titik ukur + 21 pemeriksaan visual
    // 14 load cell Suaran, tiap load cell: 3 butir load cell + 4 butir modul SSC
    assert.equal((await own('weighbridge')).shared_items, 3 + 14 * 7 + 5 + 3); // + 3 deviasi lain
    const tw = await own('trafo');
    // 43 trafo dari dokumen jalur distribusi power semua site (KM-28 & KM-30 lama sudah dihapus)
    assert.equal(tw.subjects.length, 43);
    const perSite = {};
    for (const s of tw.subjects) perSite[s.site_id] = (perSite[s.site_id] ?? 0) + 1;
    assert.deepEqual(
      { LMO: perSite[site.LMO], BMO: perSite[site.BMO], SRN: perSite[site.SRN], SMO: perSite[site.SMO], GMO: perSite[site.GMO] },
      { LMO: 13, BMO: 11, SRN: 10, SMO: 3, GMO: 6 },
    );
    const names = tw.subjects.filter((s) => s.site_id === site.SRN).map((s) => s.name);
    assert.ok(!names.includes('KM-28') && !names.includes('KM-30'), 'KM-28 / KM-30 dihapus');
    for (const n of ['Trafo Incoming PLTU', 'Trafo Incoming PLTS Suaran', 'Trafo IL01', 'Trafo OL02']) assert.ok(names.includes(n), n);
    // trafo dari PLTU di Lati, Binungan, Suaran: tanpa kata "Lati" di nama (asal daya tetap di keterangan)
    const pltu = tw.subjects.filter((s) => s.name === 'Trafo Incoming PLTU');
    assert.deepEqual(pltu.map((s) => s.site_id).sort(), [site.LMO, site.BMO, site.SRN].sort());
    assert.ok(pltu.every((s) => s.detail.includes('PLTU Lati')));
    assert.ok(!tw.subjects.some((s) => s.name === 'Trafo Incoming PLTU Lati'));
    // server yang sudah menyimpan nama lama: sql/023 mengganti namanya
    await db.query(`UPDATE form_subjects SET name = 'Trafo Incoming PLTU Lati' WHERE id = $1`, [pltu[0].id]);
    await db.query((await import('node:fs')).readFileSync(new URL('../sql/023_trafo_incoming_pltu.sql', import.meta.url), 'utf8'));
    assert.equal((await db.query('SELECT name FROM form_subjects WHERE id = $1', [pltu[0].id])).rows[0].name, 'Trafo Incoming PLTU');
    const cr01 = tw.subjects.find((s) => s.name === 'Trafo CR01');
    assert.equal(cr01.site_id, site.LMO);
    assert.equal(cr01.detail, '20/0,38 kV · 1000 kVA · Beban: CF01, PC, SC, CV56, CV57, CV02');
    // server lama (form trafo sudah dimuat): trafo baru ditambahkan sekali, tidak dobel bila dijalankan lagi
    const { addSubjectsOnce } = await import('../src/forms/bootstrap.js');
    const { TRAFO_JALUR_2026_12 } = await import('../src/forms/seed.js');
    const typeId = (await db.query(`SELECT id FROM form_types WHERE code = 'trafo'`)).rows[0].id;
    await db.query(`DELETE FROM form_subjects WHERE form_type_id = $1 AND name LIKE 'Trafo %'`, [typeId]);
    assert.equal(await addSubjectsOnce('_uji_trafo', 'trafo', TRAFO_JALUR_2026_12, () => {}), 43);
    await db.query(`DELETE FROM settings WHERE key = '_uji_trafo'`);
    assert.equal(await addSubjectsOnce('_uji_trafo', 'trafo', TRAFO_JALUR_2026_12, () => {}), 0);
    assert.equal((await own('trafo')).subjects.length, 43);
    // server lama yang masih punya KM-28 (sudah pernah diisi) dan KM-30 (belum): sql/022 menonaktifkan KM-28, menghapus KM-30
    const mk = async (name) => (await db.query(`INSERT INTO form_subjects (form_type_id, site_id, name, detail) VALUES ($1,$2,$3,'Transformator') RETURNING id`, [typeId, site.SRN, name])).rows[0].id;
    const km28 = await mk('KM-28');
    const km30 = await mk('KM-30');
    await db.query(
      `INSERT INTO form_records (form_type_id, subject_id, site_id, record_date, user_id, filler_name, subject_name, site_name, result)
       VALUES ($1,$2,$3,$4,(SELECT id FROM users LIMIT 1),'Uji','KM-28','Suaran','ok')`,
      [typeId, km28, site.SRN, today],
    );
    const fs2 = await import('node:fs');
    await db.query(fs2.readFileSync(new URL('../sql/022_hapus_trafo_km28_km30.sql', import.meta.url), 'utf8'));
    const left = (await db.query('SELECT id, is_active FROM form_subjects WHERE id = ANY($1::int[])', [[km28, km30]])).rows;
    assert.deepEqual(left, [{ id: km28, is_active: false }], 'KM-28 punya isian: dinonaktifkan; KM-30 dihapus');
    assert.ok(!(await own('trafo')).subjects.some((s) => s.name === 'KM-28' && s.is_active), 'KM-28 tidak bisa diisi lagi');
    await db.query('DELETE FROM form_records WHERE subject_id = $1', [km28]);
    await db.query('DELETE FROM form_subjects WHERE id = $1', [km28]);
    assert.equal(tw.shared_items, 6 + 3 + 1 + 3 + 3 + 3 + 6);
    // tahanan grounding di atas 5 Ohm jadi temuan
    const cl = (await api('GET', `/api/forms/grounding/checklist?subject_id=${g.subjects[0].id}`, { as: 'tek' })).json.sections;
    const r = await api('POST', '/api/forms/grounding/records', {
      as: 'tek',
      body: { subject_id: g.subjects[0].id, record_date: today, signature_png: SIG, answers: fill(cl, (it) => (it.kind !== 'measure' ? null : it.text === 'CV-12' ? { values: { v: 7.2 } } : { values: { v: 1.4 } })) },
    });
    assert.equal(r.status, 201, JSON.stringify(r.json));
    assert.equal(r.json.n_fix, 1);
  });

  test('Sambarata dari form kertas: safety device, metal catcher (tester sendiri), arus motor + VSD, grounding, server lama lewat sql/029', async () => {
    const smo = async (code) => (await api('GET', `/api/forms/${code}`)).json.subjects.filter((x) => x.site_id === site.SMO);
    const cl = async (code, id) => (await api('GET', `/api/forms/${code}/checklist?subject_id=${id}`)).json.sections;
    const shape = (secs) => secs.map((x) => [x.title, x.items.length]);

    // safety device: jumlah butir per bagian sama dengan kertas
    const sd = await smo('safety_device');
    assert.deepEqual(sd.map((x) => x.name), ['CR-08', 'CR-10', 'BLC']);
    const cr08 = await cl('safety_device', sd[0].id);
    assert.deepEqual(shape(cr08), [['CF-08', 5], ['PC-08', 3], ['RS-08', 1], ['SC-08', 3], ['CV-30', 16], ['Tripper', 3]]);
    assert.deepEqual([cr08[0].items[0].text, cr08[0].items[0].spec, cr08[0].items[0].good_label, cr08[0].items[0].bad_label], ['Emergency Pull Cord', 'E.01 · I/O I 2.7', 'Fungsi', 'Rusak']);
    const cr10 = await cl('safety_device', sd[1].id);
    assert.deepEqual(shape(cr10), [['General', 1], ['CF-10', 5], ['PC-10', 4], ['CV-38', 11], ['RS-10', 3], ['SC-10', 4], ['CV-39', 15], ['Tripper', 4], ['Metal Catcher', 2]]);
    assert.deepEqual(cr10[7].items.map((i) => i.spec), ['I/O 17.5', 'I/O 17.4', 'I/O 19.3', 'I/O 19.4']);
    assert.equal(cr10[8].items[0].spec, null);
    const blc = await cl('safety_device', sd[2].id);
    assert.deepEqual(shape(blc), [['CV-33', 28], ['CV-31', 7], ['CV-32', 7], ['Mech Sampler', 3], ['Hydraulic Chute', 2]]);
    assert.deepEqual(blc[2].items.map((i) => i.spec), ['E.01 · I/O 12.3', 'S.01 · I/O 12.5', 'S.02 · I/O 12.5', 'P.01 · I/O 12.3', 'P.02 · I/O 12.3', 'R.01 · I/O 12.4', 'B.01 · I/O 12.6']);

    // metal: hanya tester Sambarata, daftar umum (Suaran) tidak ikut tampil; salinan objek juga begitu
    const mt = await smo('metal_catcher');
    assert.deepEqual(mt.map((x) => x.name), ['CV-33 Metal Detector', 'CV-33 Metal Catcher', 'CV-38 Metal Catcher']);
    const want = ['Besi Plate 3 x 50 x 50 mm', 'Besi Plate 3 x 50 x 100 mm', 'Besi Plate 3 x 100 x 100 mm', 'Besi Siku 50 x 50 x 200 mm'];
    const mcl = await cl('metal_catcher', mt[0].id);
    assert.deepEqual(mcl.flatMap((x) => x.items.map((i) => i.text)), want);
    const cp = await api('POST', '/api/forms/metal_catcher/subjects', { body: { site_id: site.SMO, name: 'Uji salin', copy_from: mt[0].id } });
    assert.deepEqual((await cl('metal_catcher', cp.json.id)).flatMap((x) => x.items.map((i) => i.text)), want);
    await db.query('DELETE FROM form_subjects WHERE id = $1', [cp.json.id]);
    const mrec = await api('POST', '/api/forms/metal_catcher/records', { body: { subject_id: mt[0].id, record_date: today, header: { sensitivitas: 'Coarse 2 / Fine 800' }, signature_png: SIG, answers: fill(mcl) } });
    assert.equal(mrec.status, 201, JSON.stringify(mrec.json));
    await db.query('DELETE FROM form_records WHERE id = $1', [mrec.json.id]);

    // arus motor: arus maks dari kertas, frekuensi VSD hanya dicatat
    const am = await smo('ampere');
    assert.deepEqual(am.map((x) => x.name), ['BLC', 'CR-08', 'CR-10']);
    assert.deepEqual(shape(await cl('ampere', am[1].id)), [['Crusher CR-08', 8], ['Mech Sampler CR-08', 6], ['Display VSD', 2]]);
    assert.deepEqual(shape(await cl('ampere', am[2].id)), [['Crusher CR-10', 8], ['Mech Sampler CR-10', 6], ['Metal Catcher CV-38', 3], ['Display VSD', 1]]);
    // kW sesuai konfirmasi site; server yang sudah memuat angka lama dibetulkan sql/030
    const cf = async () => (await cl('ampere', am[1].id))[0].items[0];
    const cf10 = async () => (await smo('motor_terminal')).find((x) => x.name === 'CF-10');
    const cfOk = async () => {
      const i = await cf();
      assert.deepEqual([i.text, i.spec, i.max_value], ['CF-08 Chain Feeder', '75 kW · arus maks 105 A', 105]);
      assert.equal((await cf10()).detail, 'CR10 · 90 kW');
    };
    await cfOk();
    await db.query(`UPDATE form_items SET spec = '55 kW · arus maks 105 A' WHERE id = $1`, [(await cf()).id]);
    await db.query(`UPDATE form_subjects SET detail = 'CR10 · 75 kW' WHERE id = $1`, [(await cf10()).id]);
    await db.query(fs.readFileSync(new URL('../sql/030_kw_motor_sambarata.sql', import.meta.url), 'utf8'));
    await cfOk();
    const c10 = (await cl('ampere', am[2].id))[0].items;
    assert.deepEqual(c10.filter((i) => /^(CF|RS)-10/.test(i.text)).map((i) => [i.text, i.spec]), [['CF-10 Chain Feeder', '90 kW · arus maks 172 A'], ['RS-10 Roller Screen', '15 kW · arus maks 29 A']]);
    const ab = await cl('ampere', am[0].id);
    assert.deepEqual(shape(ab), [['BLC', 3], ['Mech Sampler BLC', 6], ['Metal Catcher', 3], ['Display VSD', 2]]);
    assert.deepEqual([ab[0].items[0].text, ab[0].items[0].spec, ab[0].items[0].max_value], ['CV-33', '132 kW · arus maks 240 A', 240]);
    const load = (v) => ({ m_r: v, m_s: v, m_t: v });
    const arec = await api('POST', '/api/forms/ampere/records', {
      body: { subject_id: am[0].id, record_date: today, signature_png: SIG, answers: [{ item_id: ab[0].items[0].id, values: load(195) }, { item_id: ab[0].items[1].id, values: load(50) }, { item_id: ab[3].items[0].id, values: { vsd_a: 180, vsd_hz: 53 } }] },
    });
    assert.equal(arec.status, 201, JSON.stringify(arec.json));
    assert.equal(arec.json.n_fix, 1, 'hanya CV-31 50 A > 43 A');
    await db.query('DELETE FROM form_records WHERE id = $1', [arec.json.id]);

    // grounding: 11 titik + data teknis untuk laporan
    const gr = await smo('grounding');
    assert.deepEqual(gr.map((x) => x.name), ['Sambarata']);
    const gcl = await cl('grounding', gr[0].id);
    assert.deepEqual(shape(gcl), [['Titik grounding', 11], ['Pemeriksaan visual', 11]]);
    assert.deepEqual(gcl[0].items[1].attrs, { tech: { jenis: 'Electrostatic', air_terminal: 'TSTLP SMT-ESE60', proteksi: 'Radius 110 m' } });
    assert.equal(gcl[0].items[1].max_value, 5);

    // server lama: objek arus motor "Sambarata" dinonaktifkan bila ada isian, dihapus bila belum; objek baru ditambah sekali
    const { addSubjectsOnce } = await import('../src/forms/bootstrap.js');
    const S = await import('../src/forms/sambarata.js');
    const tid = (await db.query(`SELECT id FROM form_types WHERE code = 'ampere'`)).rows[0].id;
    const sql = fs.readFileSync(new URL('../sql/029_form_sambarata.sql', import.meta.url), 'utf8');
    const old = (await db.query(`INSERT INTO form_subjects (form_type_id, site_id, name) VALUES ($1,$2,'Sambarata') RETURNING id`, [tid, site.SMO])).rows[0].id;
    const recs = `INSERT INTO form_records (form_type_id, subject_id, site_id, record_date, user_id, filler_name, subject_name, site_name, result) VALUES ($1,$2,$3,$4,(SELECT id FROM users LIMIT 1),'Uji','Sambarata','Sambarata','ok')`;
    await db.query(recs, [tid, old, site.SMO, today]);
    await db.query(sql);
    assert.equal((await db.query('SELECT is_active FROM form_subjects WHERE id = $1', [old])).rows[0].is_active, false);
    await db.query('DELETE FROM form_records WHERE subject_id = $1', [old]);
    await db.query(sql);
    assert.equal((await db.query('SELECT 1 FROM form_subjects WHERE id = $1', [old])).rowCount, 0);
    assert.equal(await addSubjectsOnce('_uji_smo', 'ampere', S.AMPERE_SMO_2026_12, () => {}), 0);
  });

  test('penulisan form seragam: tanpa periode di judul / deskripsi, server lama lewat sql/031', async () => {
    const types = async () => (await db.query('SELECT code, name, description, verifier_label FROM form_types ORDER BY code')).rows.filter((t) => t.code !== 'p2h_lv');
    const items = async () => (await db.query(`SELECT i.id, i.text, i.fields, x.title FROM form_items i JOIN form_sections x ON x.id = i.section_id JOIN form_types t ON t.id = i.form_type_id WHERE t.code IN ('ampere', 'motor_terminal') ORDER BY i.id`)).rows;
    const sql = fs.readFileSync(new URL('../sql/031_penulisan_form.sql', import.meta.url), 'utf8');
    await db.query(sql); // tes lain menjalankan ulang sql/027 yang menulis deskripsi lama
    const T = await types();
    const I = await items();
    assert.equal(T.length, 11);
    for (const t of T) {
      assert.match(t.name, /^(Pemeriksaan|Pengukuran|Pengujian) /, t.code);
      assert.match(t.description, /^(Pemeriksaan|Pengukuran|Pengujian) .+\.$/, t.code);
      assert.doesNotMatch(`${t.name} ${t.description}`, /harian|mingguan|bulanan|kuartal|semester|2 minggu/i, t.code);
    }
    // kembalikan ke penulisan lama; judul yang sudah diubah admin tidak ditimpa
    await db.query(`UPDATE form_types SET description = 'lama' WHERE code <> 'p2h_lv'`);
    await db.query(`UPDATE form_types SET name = 'Inspeksi Tools & Equipment' WHERE code = 'tools_monthly'`);
    await db.query(`UPDATE form_types SET name = 'Judul admin' WHERE code = 'oil_trap'`);
    await db.query(`UPDATE form_types SET verifier_label = 'Spv Electric' WHERE code = 'trafo'`);
    await db.query(`UPDATE form_items SET fields = replace(replace(fields::text, '"No Load ', '"Kosongan '), '"Load ', '"Muatan ')::jsonb WHERE fields::text LIKE '%"k_r"%'`);
    await db.query(`UPDATE form_sections SET title = 'Uji tahanan isolasi' WHERE title = 'Insulation resistance test'`);
    await db.query(`UPDATE form_items SET text = 'Tahanan isolasi' WHERE text = 'Insulation resistance'`);
    await db.query(sql);
    await db.query(sql);
    assert.equal((await db.query(`SELECT name FROM form_types WHERE code = 'oil_trap'`)).rows[0].name, 'Judul admin');
    await db.query(`UPDATE form_types SET name = 'Pemeriksaan Oil Trap' WHERE code = 'oil_trap'`);
    assert.deepEqual(await types(), T);
    assert.deepEqual(await items(), I);
  });

  test('Megger Test, urutan form, dan deviasi lain di jembatan timbang; server lama lewat sql/032', async () => {
    const sql = fs.readFileSync(new URL('../sql/032_megger_test_urutan_lainnya.sql', import.meta.url), 'utf8');
    const snap = async () => ({
      types: (await db.query(`SELECT code, short_name, name, sort_order FROM form_types WHERE code <> 'p2h_lv' ORDER BY sort_order`)).rows,
      lain: (await db.query(`SELECT x.title, x.note, x.sort_order AS so, i.label, i.text, i.good_label, i.bad_label, i.required, i.needs_photo, i.severity, i.sort_order FROM form_items i JOIN form_sections x ON x.id = i.section_id JOIN form_types t ON t.id = x.form_type_id WHERE t.code = 'weighbridge' AND x.title = 'Lainnya' ORDER BY i.sort_order`)).rows,
    });
    const now = await snap();
    assert.deepEqual(now.types.map((t) => t.short_name), ['Arus Motor', 'Grounding', 'Megger Test', 'Safety Device', 'Metal Catcher', 'Jembatan Timbang', 'Trafo', 'Panel / MCC', 'Box Local Control (LCS)', 'Tools & Equipment', 'Oil Trap']);
    assert.deepEqual(now.lain.map((i) => [i.text, i.good_label, i.bad_label, i.required]), [['Deviasi lain 1', 'Tidak ada', 'Ada', true], ['Deviasi lain 2', 'Tidak ada', 'Ada', false], ['Deviasi lain 3', 'Tidak ada', 'Ada', false]]);

    // server lama: nama & urutan lama, belum ada bagian Lainnya. Aman dijalankan dua kali
    await db.query(`DELETE FROM form_sections WHERE title = 'Lainnya' AND form_type_id = (SELECT id FROM form_types WHERE code = 'weighbridge')`);
    await db.query(`UPDATE form_types SET short_name = 'Terminal Motor', name = 'Pemeriksaan Terminal Motor' WHERE code = 'motor_terminal'`);
    await db.query(`UPDATE form_types SET sort_order = 50 WHERE code <> 'p2h_lv'`);
    await db.query(sql);
    await db.query(sql);
    assert.deepEqual(await snap(), now);

    // deviasi lain: wajib catatan & foto, lalu jadi temuan
    const wb = (await api('POST', '/api/forms/weighbridge/subjects', { body: { site_id: site.SRN, name: 'JT Uji Deviasi' } })).json.id;
    const cl = (await api('GET', `/api/forms/weighbridge/checklist?subject_id=${wb}`)).json.sections;
    const send = (extra) => api('POST', '/api/forms/weighbridge/records', { as: 'tek', body: { subject_id: wb, record_date: today, signature_png: SIG, answers: fill(cl, (it) => (it.text === 'Deviasi lain 1' ? { condition: 'bad', ...extra } : it.text.startsWith('Deviasi lain') ? 'skip' : null)) } });
    assert.equal((await send({ photos: [PHOTO] })).status, 422, 'tanpa catatan ditolak');
    assert.equal((await send({ note: 'Pagar timbangan penyok' })).status, 422, 'tanpa foto ditolak');
    const ok = await send({ note: 'Pagar timbangan penyok', photos: [PHOTO] });
    assert.equal(ok.status, 201, JSON.stringify(ok.json));
    assert.equal(ok.json.n_fix, 1);
    await db.query('DELETE FROM form_records WHERE id = $1', [ok.json.id]);
    await db.query('DELETE FROM form_subjects WHERE id = $1', [wb]);
  });

  test('Megger Test: fasa ke ground wajib & paling atas, antar fasa boleh dilewati; server lama lewat sql/033', async () => {
    const mt = (await api('GET', '/api/forms/motor_terminal')).json.subjects[0].id;
    const get = async () => (await api('GET', `/api/forms/motor_terminal/checklist?subject_id=${mt}`)).json.sections;
    const shape = (secs) => secs.map((x) => [x.title, x.note, x.items.map((i) => [i.label, i.text, i.fields.map((f) => f.key).join(), i.unit, i.min_value, i.required, i.needs_photo, i.severity])]);
    const cl = await get();
    assert.deepEqual(cl[0].items.map((i) => [i.text, i.fields.map((f) => f.label), i.required]), [
      ['Insulation resistance fasa ke ground', ['U - G', 'V - G', 'W - G'], true],
      ['Insulation resistance antar fasa', ['U - V', 'U - W', 'V - W'], false],
    ]);
    const send = (skipMegger) => api('POST', '/api/forms/motor_terminal/records', { body: { subject_id: mt, record_date: today, signature_png: SIG, answers: fill(cl, (it) => (it.required && !(skipMegger && it.kind === 'measure') ? null : 'skip')) } });
    assert.equal((await send(true)).status, 422, 'tanpa hasil megger ditolak');
    const ok = await send(false);
    assert.equal(ok.status, 201, JSON.stringify(ok.json));
    assert.equal(ok.json.n_fix, 0);
    await db.query('DELETE FROM form_records WHERE id = $1', [ok.json.id]);
    // server lama: satu item 6 hasil, boleh dilewati, di urutan ketiga
    await db.query(`DELETE FROM form_items WHERE text = 'Insulation resistance antar fasa'`);
    await db.query(`UPDATE form_items SET text = 'Insulation resistance', required = false, fields = '[{"key":"uv","label":"U - V"},{"key":"uw","label":"U - W"},{"key":"vw","label":"V - W"},{"key":"ug","label":"U - G"},{"key":"vg","label":"V - G"},{"key":"wg","label":"W - G"}]' WHERE id = $1`, [cl[0].items[0].id]);
    await db.query(`UPDATE form_sections SET note = 'lama', sort_order = 90 WHERE id = $1`, [cl[0].id]);
    const sql = fs.readFileSync(new URL('../sql/033_megger_wajib.sql', import.meta.url), 'utf8');
    await db.query(sql);
    await db.query(sql);
    assert.deepEqual(shape(await get()), shape(cl));
  });

  test('laporan grounding: foto wajib tiap hasil ukur, PDF & Word siap cetak, nilai sebelumnya, server lama lewat sql/028', async () => {
    const JSZip = (await import('jszip')).default;
    const g = (await api('GET', '/api/forms/grounding')).json;
    const sid = g.subjects[0].id;
    assert.equal(g.type.measure_photo, true);
    assert.ok(g.type.header_fields.some((f) => f.key === 'kalibrasi_exp' && f.prefill));
    await db.query('DELETE FROM form_records WHERE subject_id = $1', [sid]);
    const cl = (await api('GET', `/api/forms/grounding/checklist?subject_id=${sid}`)).json.sections;
    assert.deepEqual(cl.map((s) => [s.title, s.items.length]), [['Titik grounding', 21], ['Pemeriksaan visual', 21]]);
    // data teknis titik diisi admin; ubah lain tanpa tech tidak menghapusnya
    const it = cl[0].items[0];
    const put = { section_id: it.section_id, label: it.label, text: it.text, spec: it.spec, kind: 'measure', severity: 'fix', unit: 'Ohm', max_value: 5, needs_photo: true };
    const tech = { jenis: 'Konvensional', air_terminal: 'Batang tembaga', down_conductor: 'BCC 70 mm2', elektroda: 'Rod tembaga' };
    assert.equal((await api('PUT', `/api/forms/grounding/items/${it.id}`, { body: { ...put, tech } })).status, 200);
    assert.equal((await api('PUT', `/api/forms/grounding/items/${it.id}`, { body: put })).status, 200);
    assert.deepEqual((await db.query('SELECT attrs FROM form_items WHERE id = $1', [it.id])).rows[0].attrs, { tech });

    const answers = (v) => fill(cl, (x) => (x.kind === 'measure' ? { values: { v: x.text === 'CV-12' ? v : 1.4 } } : x.text === 'CV-13' ? { condition: 'bad', note: 'Klem\nlepas', photos: [PHOTO] } : null));
    const old = await api('POST', '/api/forms/grounding/records', { body: { subject_id: sid, record_date: '2026-01-10', signature_png: SIG, answers: answers(3.21) } });
    assert.equal(old.status, 201, JSON.stringify(old.json));
    // hasil dalam batas tanpa foto ditolak
    const noPhoto = answers(1.5).map((a, i) => (i === 0 ? { ...a, photos: [] } : a));
    const rej = await api('POST', '/api/forms/grounding/records', { as: 'tek', body: { subject_id: sid, record_date: today, signature_png: SIG, answers: noPhoto } });
    assert.equal(rej.status, 422);
    assert.equal(rej.json.error.code, 'photo_required');
    const header = { alat: 'Kyoritsu 4105A', alat_sn: 'W123', kalibrasi_tgl: '2020-01-05', kalibrasi_exp: '2021-01-05', metode: '3 titik' };
    const rec = await api('POST', '/api/forms/grounding/records', { as: 'tek', body: { subject_id: sid, record_date: today, header, signature_png: SIG, answers: answers(7.2) } });
    assert.equal(rec.status, 201, JSON.stringify(rec.json));
    assert.equal(rec.json.n_fix, 2);
    // foto hasil ukur yang dalam batas ikut tersimpan
    const det = (await api('GET', `/api/forms/grounding/records/${rec.json.id}`)).json;
    assert.ok(det.sections[0].items.every((a) => a.photos.length === 1));

    const get = async (format, as = 'tek') => {
      const t = await api('POST', `/api/forms/grounding/records/${rec.json.id}/report`, { as, body: { format } });
      if (t.status !== 200) return t;
      const f = await fetch(base + t.json.path);
      return { status: f.status, type: f.headers.get('content-type'), buf: Buffer.from(await f.arrayBuffer()) };
    };
    const pdf = await get('pdf');
    assert.equal(pdf.status, 200);
    assert.equal(pdf.buf.subarray(0, 5).toString(), '%PDF-');
    const word = await get('docx');
    const xml = await (await JSZip.loadAsync(word.buf)).file('word/document.xml').async('string');
    const txt = xml.replace(/<[^>]+>/g, '|').replace(/\|+/g, '|');
    for (const s of ['I. DATA UMUM', 'II. ALAT UKUR', 'III. DATA TEKNIS INSTALASI', 'IV. HASIL PEMERIKSAAN', 'VI. KESIMPULAN', 'Kyoritsu 4105A', 'BCC 70 mm2', '10 Januari 2026', '3,21', 'Tidak memenuhi', '5 Januari 2021', 'Visual: Rusak. Klem lepas'])
      assert.ok(txt.includes(s), s);
    assert.ok(txt.includes('Dari 21 titik, 21 titik sudah diukur. 20 titik memenuhi batas tahanan pentanahan maksimum 5 Ohm dan 1 titik tidak memenuhi, yaitu CV-12 (7,2 Ohm).'));
    assert.ok(txt.includes('kerusakan pada 1 dari 21 titik: CV-13.'));
    fs.writeFileSync(path.join(here, 'out', 'contoh-laporan-grounding.pdf'), pdf.buf);
    fs.writeFileSync(path.join(here, 'out', 'contoh-laporan-grounding.docx'), word.buf);
    // site lain dan form tanpa format laporan ditolak
    assert.equal((await get('pdf', 'tek2')).status, 404);
    assert.equal((await api('POST', `/api/forms/panel/records/${rec.json.id}/report`, { body: { format: 'pdf' } })).status, 404);

    // server lama: tanpa bagian visual & kepala lama. sql/028 melengkapinya dan aman dijalankan dua kali
    const vis = cl[1].id;
    await db.query('DELETE FROM form_items WHERE section_id = $1', [vis]);
    await db.query('DELETE FROM form_sections WHERE id = $1', [vis]);
    await db.query(`UPDATE form_types SET measure_photo = false, header_fields = '[]' WHERE code = 'grounding'`);
    const sql = fs.readFileSync(new URL('../sql/028_laporan_grounding.sql', import.meta.url), 'utf8');
    await db.query(sql);
    await db.query(sql);
    const after = (await api('GET', `/api/forms/grounding/checklist?subject_id=${sid}`)).json.sections;
    assert.deepEqual(after.map((s) => [s.title, s.note, s.items.map((i) => [i.label, i.text, i.kind, i.good_label, i.bad_label])]), cl.map((s) => [s.title, s.note, s.items.map((i) => [i.label, i.text, i.kind, i.good_label, i.bad_label])]));
    assert.deepEqual((await api('GET', '/api/forms/grounding')).json.type.header_fields, g.type.header_fields);
    await db.query('DELETE FROM form_records WHERE id = $1', [old.json.id]);
  });

  test('form baru: oil trap power house, panel / MCC (tiap 2 minggu), koneksi terminal motor (kuartal)', async () => {
    const ot = (await api('GET', '/api/forms/oil_trap')).json;
    assert.deepEqual(ot.subjects.map((x) => x.name), ['Power House']);
    assert.equal(ot.type.doc_no, 'DOKIV-ALL-28-3.7.5');
    const otCl = (await api('GET', `/api/forms/oil_trap/checklist?subject_id=${ot.subjects[0].id}`)).json.sections;
    assert.deepEqual(otCl.map((x) => x.items.length), [4, 3]);
    assert.equal(otCl[0].items[0].good_label, 'Y');

    const pn = (await api('GET', '/api/forms/panel')).json;
    const srnPanels = pn.subjects.filter((x) => x.site_id === site.SRN);
    assert.deepEqual(srnPanels.map((x) => x.name), ['MCC 1', 'MCC 2', 'MCC 4', 'MCC 5', 'Panel Metal Catcher CV-14', 'Panel Metal Catcher CV-15']);
    assert.equal(pn.period.label, '2 minggu ini');
    const { periodRange } = await import('../src/time.js');
    assert.equal(pn.period.from, periodRange('biweek', today).from);
    assert.deepEqual(periodRange('biweek', '2026-11-21'), { from: '2026-11-16', to: '2026-11-29' });
    assert.deepEqual(periodRange('biweek', '2026-11-30'), { from: '2026-11-30', to: '2026-12-13' });
    const mcc = (await api('GET', `/api/forms/panel/checklist?subject_id=${srnPanels[0].id}`)).json.sections;
    const mc = (await api('GET', `/api/forms/panel/checklist?subject_id=${srnPanels[4].id}`)).json.sections;
    assert.equal(mcc.flatMap((x) => x.items).length, 12);
    assert.equal(mc.flatMap((x) => x.items).length, 14, 'panel metal catcher: + metering & lampu indikasi');
    assert.equal(mcc[0].items[0].required, false, 'butir 1-3 hanya untuk panel dalam ruangan');
    // isi panel: kepatuhan dihitung per 2 minggu
    const ok = await api('POST', '/api/forms/panel/records', {
      as: 'tek',
      body: { subject_id: srnPanels[0].id, record_date: today, signature_png: SIG, answers: fill(mcc, (it) => (it.required ? null : 'skip')) },
    });
    assert.equal(ok.status, 201, JSON.stringify(ok.json));
    const st = (await api('GET', '/api/forms/panel/stats')).json;
    assert.equal(st.compliance.kind, 'biweek');
    const last = st.compliance.items[st.compliance.items.length - 1];
    assert.equal(last.start, periodRange('biweek', today).from);
    assert.equal(last.done, 1);
    assert.equal(last.expected, 14, '6 panel Suaran + 8 MCC Binungan');

    const mt = (await api('GET', '/api/forms/motor_terminal')).json;
    const mtSrn = mt.subjects.find((x) => x.site_id === site.SRN);
    // 20 motor Suaran (form kertas) + 105 motor Lati, Binungan, Sambarata, Gurimbang (dokumen jalur distribusi power)
    assert.equal(mt.subjects.length, 20 + 105);
    assert.ok(mt.subjects.some((x) => x.name === 'CV-12' && x.detail === 'Inloading 1 · 132 kW'));
    const mtPer = {};
    for (const x of mt.subjects) mtPer[x.site_id] = (mtPer[x.site_id] ?? 0) + 1;
    assert.deepEqual(
      { SRN: mtPer[site.SRN], LMO: mtPer[site.LMO], BMO: mtPer[site.BMO], SMO: mtPer[site.SMO], GMO: mtPer[site.GMO] },
      { SRN: 20, LMO: 29, BMO: 37, SMO: 18, GMO: 21 },
    );
    assert.ok(mt.subjects.some((x) => x.name === 'PC-03 Motor 2' && x.site_id === site.BMO && x.detail === 'CR03 · 30 kW'));
    assert.ok(mt.subjects.some((x) => x.name === 'CV-53' && x.detail === 'CR12'), 'kW tidak tertulis di dokumen: tanpa kW');
    // arus motor: satu objek per site, bagian = beban / panel, arus maks belum diisi (dokumen hanya mencantumkan kW)
    const ampAll = (await api('GET', '/api/forms/ampere')).json.subjects;
    assert.deepEqual(ampAll.map((x) => x.name).sort(), ['BLC', 'Binungan', 'CR-08', 'CR-10', 'Gurimbang', 'Lati', 'Suaran']);
    const lati = ampAll.find((x) => x.name === 'Lati');
    assert.equal(lati.own_items, 29);
    const latiCl = (await api('GET', `/api/forms/ampere/checklist?subject_id=${lati.id}`)).json.sections;
    assert.deepEqual(latiCl.map((x) => x.title), ['BLC01', 'BLC02', 'CV28', 'CR01', 'CR07', 'CR09']);
    const cv05 = latiCl[0].items[0];
    assert.equal(cv05.text, 'CV-05');
    assert.equal(cv05.spec, '200 kW');
    assert.equal(cv05.max_value, null);
    assert.deepEqual(cv05.fields.map((f) => f.key), ['k_r', 'k_s', 'k_t', 'm_r', 'm_s', 'm_t']);
    // server lama: motor baru ditambahkan sekali, tidak dobel bila dijalankan lagi
    const { addSubjectsOnce: addOnce } = await import('../src/forms/bootstrap.js');
    const seedM = await import('../src/forms/seed.js');
    assert.equal(await addOnce('_uji_motor_terminal', 'motor_terminal', seedM.MOTOR_TERMINAL_2026_12, () => {}), 0);
    assert.equal(await addOnce('_uji_ampere', 'ampere', seedM.AMPERE_SITES_2026_12, () => {}), 0);
    const mtCl = (await api('GET', `/api/forms/motor_terminal/checklist?subject_id=${mtSrn.id}`)).json.sections;
    assert.deepEqual(mtCl.map((x) => x.title), ['Insulation resistance test', 'Koneksi terminal', 'Pemeriksaan fisik', 'Winding resistance test', 'No load test']);
    // tahanan isolasi di bawah 1 MOhm jadi temuan; uji lain boleh dilewati
    const r = await api('POST', '/api/forms/motor_terminal/records', {
      as: 'tek',
      body: {
        subject_id: mtSrn.id,
        record_date: today,
        signature_png: SIG,
        answers: fill(mtCl, (it) => (it.text === 'Insulation resistance fasa ke ground' ? { values: { ug: 0.4, vg: 30, wg: 30 } } : it.required ? null : 'skip')),
      },
    });
    assert.equal(r.status, 201, JSON.stringify(r.json));
    assert.equal(r.json.n_fix, 1);
  });

  let lvSubject;
  let lvRecord;
  test('admin menambah unit LV; teknisi mengisi P2H LV dengan temuan STOP', async () => {
    const add = await api('POST', '/api/forms/p2h_lv/subjects', { body: { site_id: site.SRN, name: 'LV-012', detail: 'Toyota Hilux' } });
    assert.equal(add.status, 201);
    lvSubject = add.json.id;
    const dup = await api('POST', '/api/forms/p2h_lv/subjects', { body: { site_id: site.SRN, name: 'lv-012' } });
    assert.equal(dup.status, 409);

    const cl = (await api('GET', `/api/forms/p2h_lv/checklist?subject_id=${lvSubject}`, { as: 'tek' })).json.sections;
    const rem = cl[1].items.find((i) => i.text.startsWith('Semua rem'));
    const palu = cl[2].items.find((i) => i.text.startsWith('Palu'));
    const base_ = { subject_id: lvSubject, record_date: today, shift: 1, header: { job_site: 'BMO 1', hm_awal: '1200,5' }, signature_png: SIG };

    // butir wajib terlewat
    const inc = await api('POST', '/api/forms/p2h_lv/records', { as: 'tek', body: { ...base_, answers: fill(cl, (it) => (it.id === rem.id ? 'skip' : null)) } });
    assert.equal(inc.status, 422);
    assert.match(inc.json.error.message, /1 butir wajib/);
    // rusak tanpa foto ditolak
    const nophoto = await api('POST', '/api/forms/p2h_lv/records', {
      as: 'tek',
      body: { ...base_, answers: fill(cl, (it) => (it.id === rem.id ? { condition: 'bad', note: 'rem blong' } : it.id === palu.id ? 'skip' : null)) },
    });
    assert.equal(nophoto.status, 422);
    assert.equal(nophoto.json.error.code, 'photo_required');
    // lengkap: palu (khusus bus) boleh dilewati
    const ok = await api('POST', '/api/forms/p2h_lv/records', {
      as: 'tek',
      body: { ...base_, answers: fill(cl, (it) => (it.id === rem.id ? { condition: 'bad', note: 'rem blong', photos: [PHOTO] } : it.id === palu.id ? 'skip' : null)) },
    });
    assert.equal(ok.status, 201, JSON.stringify(ok.json));
    assert.equal(ok.json.result, 'stop');
    assert.equal(ok.json.n_stop, 1);
    lvRecord = ok.json.id;
    // satu unit satu shift
    const again = await api('POST', '/api/forms/p2h_lv/records', { as: 'tek', body: { ...base_, answers: fill(cl, (it) => (it.id === palu.id ? 'skip' : null)) } });
    assert.equal(again.status, 409);
    assert.equal(again.json.error.details.existing_id, lvRecord);
  });

  test('detail: kepala form, foto, hak akses per site; pemberitahuan membawa alamat halaman', async () => {
    const d = await api('GET', `/api/forms/p2h_lv/records/${lvRecord}`, { as: 'tek' });
    assert.equal(d.status, 200);
    assert.equal(d.json.record.header.hm_awal, 1200.5);
    const bad = d.json.sections.flatMap((s) => s.items).find((i) => i.condition === 'bad');
    assert.equal(bad.is_finding, true);
    assert.equal(bad.photos.length, 1);
    assert.equal(d.json.permissions.can_edit, true);
    const photo = await fetch(`${base}/api/forms/photos/${bad.photos[0]}`, { headers: { Authorization: `Bearer ${tok.tek}` } });
    assert.equal(photo.status, 200);
    assert.equal(photo.headers.get('content-type'), 'image/jpeg');
    assert.equal((await api('GET', `/api/forms/p2h_lv/records/${lvRecord}`, { as: 'tek2' })).status, 404);
    // pemberitahuan ditulis di latar sesudah isian tersimpan: tunggu sebentar
    let n;
    for (let i = 0; i < 40 && !n; i += 1) {
      n = (await db.query(`SELECT kind, path FROM notifications WHERE path LIKE '/f/p2h_lv/%' ORDER BY id DESC LIMIT 1`)).rows[0];
      if (!n) await new Promise((r) => setTimeout(r, 100));
    }
    assert.deepEqual(n, { kind: 'form_stop', path: `/f/p2h_lv/r/${lvRecord}` });
  });

  test('pengawas memverifikasi; sesudahnya teknisi tidak bisa mengubah', async () => {
    const v = await api('POST', `/api/forms/p2h_lv/records/${lvRecord}/verify`, { as: 'sup', body: { signature_png: SIG, note: 'Unit STOP, rem diganti dulu' } });
    assert.equal(v.status, 200);
    const d = await api('GET', `/api/forms/p2h_lv/records/${lvRecord}`, { as: 'tek' });
    assert.equal(d.json.record.sup_note, 'Unit STOP, rem diganti dulu');
    assert.equal(d.json.permissions.can_edit, false);
    const cl = (await api('GET', `/api/forms/p2h_lv/checklist?subject_id=${lvSubject}`, { as: 'tek' })).json.sections;
    const put = await api('PUT', `/api/forms/p2h_lv/records/${lvRecord}`, { as: 'tek', body: { answers: fill(cl), signature_png: SIG } });
    assert.equal(put.status, 403);
  });

  test('temuan: dipantau, rencana penyelesaian, ditutup dengan catatan', async () => {
    const open = await api('GET', '/api/forms/p2h_lv/findings', { as: 'sup' });
    assert.equal(open.json.items.length, 1);
    const f = open.json.items[0];
    assert.equal(f.severity, 'stop');
    // admin bisa menyaring per site; teknisi / pengawas selalu terkunci ke site-nya
    assert.equal((await api('GET', `/api/forms/p2h_lv/findings?site_id=${site.SRN}`)).json.items.length, 1);
    assert.equal((await api('GET', `/api/forms/p2h_lv/findings?site_id=${site.BMO}`)).json.items.length, 0);
    assert.equal((await api('GET', `/api/forms/p2h_lv/findings?site_id=${site.BMO}`, { as: 'sup' })).json.items.length, 1);
    const plan = await api('PATCH', `/api/forms/p2h_lv/findings/${f.id}`, { as: 'tek', body: { status: 'in_progress', plan_date: today } });
    assert.equal(plan.status, 200);
    const noNote = await api('PATCH', `/api/forms/p2h_lv/findings/${f.id}`, { as: 'tek', body: { status: 'closed' } });
    assert.equal(noNote.status, 422);
    const close = await api('PATCH', `/api/forms/p2h_lv/findings/${f.id}`, { as: 'tek', body: { status: 'closed', note: 'kampas rem diganti' } });
    assert.equal(close.status, 200);
    assert.equal((await api('GET', '/api/forms/p2h_lv/findings', { as: 'sup' })).json.items.length, 0);
    const closed = (await api('GET', '/api/forms/p2h_lv/findings?status=closed', { as: 'sup' })).json.items;
    assert.equal(closed[0].fix_note, 'kampas rem diganti');
    assert.equal(closed[0].fix_plan_date, today);
    const subj = (await api('GET', '/api/forms/p2h_lv', { as: 'tek' })).json.subjects.find((s) => s.id === lvSubject);
    assert.equal(subj.open_stop, 0);
    assert.equal(subj.done_now, true);
  });

  test('grup WhatsApp: temuan & perbaikan (bawaan); verifikasi & rekap per shift hanya bila dinyalakan', async () => {
    const fn = await import('../src/services/form-notify.js');
    const sent = [];
    fn.__setDepsForTest({ ready: () => true, send: async (t) => void sent.push(t) });
    // bawaan: hanya temuan dan perbaikannya (grup tidak terlalu ramai)
    for (const code of ['p2h_lv', 'safety_device', 'panel']) {
      const t = (await api('GET', `/api/forms/${code}`)).json.type;
      assert.equal(t.wa_findings, true, code);
      assert.equal(t.wa_verify, false, code);
    }
    // saklar verifikasi tetap bisa dinyalakan per form di Kelola
    await api('PUT', '/api/forms/p2h_lv', { body: { wa_verify: true } });
    await api('PUT', '/api/forms/safety_device', { body: { wa_verify: true } });
    const lv = (await api('GET', '/api/forms/p2h_lv')).json.type;
    const sd = (await api('GET', '/api/forms/safety_device')).json.type;
    assert.equal(lv.wa_verify, true);

    // pesan temuan: STOP dan perbaiki dalam satu pesan
    const msg = fn.buildFindingMessage(lv, { id: 9, record_date: today, shift: 1, site_name: 'Suaran', subject_name: 'LV-012', filler_name: 'Budi' }, [
      { item_text: 'Semua rem / brake', kind: 'check', severity: 'stop', bad_label: 'Rusak', note: 'rem blong' },
      { item_text: 'Wiper & air wiper', kind: 'check', severity: 'fix', bad_label: 'Rusak', note: null },
    ]);
    assert.match(msg, /^🛑 \*STOP · P2H LV · LV-012\*/);
    assert.match(msg, /\*Temuan STOP \(1\):\*\n1\. Semua rem \/ brake \(Rusak\)\n {3}Catatan: rem blong/);
    assert.match(msg, /\*Perlu diperbaiki dalam 24 jam \(1\):\*\n1\. Wiper & air wiper \(Rusak\)/);
    assert.match(fn.buildFindingMessage(sd, { id: 1, record_date: today, shift: 0, site_name: 'Suaran', subject_name: 'CV-11', filler_name: 'Budi' }, [{ item_text: 'Rotation Detector', kind: 'check', severity: 'fix', bad_label: 'Tidak' }]), /^⚠️ \*Ada temuan · Safety Device · CV-11\*/);
    assert.match(fn.buildFixedMessage(sd, { subject_name: 'CV-11', site_name: 'Suaran', item_text: 'Rotation Detector', severity: 'fix', fix_note: 'diganti', by_name: 'Andi' }), /^✅ \*Temuan selesai · CV-11\*\n\nSafety Device · Suaran/);

    // P2H LV (per shift): satu rekap per site per shift, tidak dobel
    assert.equal((await fn.notifyVerified(lv, lvRecord)).ok, true);
    assert.equal(sent.length, 1);
    assert.match(sent[0], /^📋 \*Rekap P2H LV Suaran · Shift I\*/);
    assert.match(sent[0], /✅ 1 dari 1 unit LV diperiksa dan diverifikasi/);
    assert.match(sent[0], /🛑 LV-012 · STOP \(1\)/);
    assert.match(sent[0], /Rekomendasi:\*\nLV-012: Unit STOP, rem diganti dulu/);
    assert.deepEqual(await fn.notifyVerified(lv, lvRecord), { ok: false, skipped: 'sudah dikirim' });
    assert.equal(sent.length, 1);

    // grup WhatsApp per form: tanpa pilihan = grup utama; dengan pilihan = grup itu (nama dari WhatsApp)
    const routes = await import('../src/routes/forms.js');
    routes.__setWaGroupsForTest(async () => [{ id: '120363000000000111@g.us', name: 'Grup Safety Device', size: 5 }]);
    const jids = [];
    fn.__setDepsForTest({ ready: () => true, send: async (t, jid) => void (sent.push(t), jids.push(jid ?? null)) });
    assert.equal((await api('PUT', '/api/forms/safety_device/wa-group', { body: { id: '120363000000000999@g.us' } })).status, 422);
    assert.equal((await api('PUT', '/api/forms/safety_device/wa-group', { as: 'tek', body: { id: null } })).status, 403);
    const pickG = await api('PUT', '/api/forms/safety_device/wa-group', { body: { id: '120363000000000111@g.us' } });
    assert.equal(pickG.status, 200, JSON.stringify(pickG.json));
    assert.equal(pickG.json.type.wa_group_name, 'Grup Safety Device');
    const sdT = (await api('GET', '/api/forms/safety_device')).json.type;
    fn.notifyFixed(sdT, { subject_name: 'CV-11', site_name: 'Suaran', item_text: 'Pull cord', severity: 'fix', fix_note: 'ok', by_name: 'Andi' });
    fn.notifyFixed(lv, { subject_name: 'LV-012', site_name: 'Suaran', item_text: 'Wiper', severity: 'fix', fix_note: 'ok', by_name: 'Andi' });
    await new Promise((res) => setTimeout(res, 20));
    assert.deepEqual(jids.slice(-2), ['120363000000000111@g.us', null]);
    sent.splice(1);
    await api('PUT', '/api/forms/safety_device/wa-group', { body: { id: null } });
    assert.equal((await api('GET', '/api/forms/safety_device')).json.type.wa_group_id, null);
    routes.__setWaGroupsForTest(null);

    // form lain: satu pesan per isian yang diverifikasi
    const add = await api('POST', '/api/forms/safety_device/subjects', { body: { site_id: site.SRN, name: 'CV-77', copy_from: (await api('GET', '/api/forms/safety_device')).json.subjects[0].id } });
    const cl = (await api('GET', `/api/forms/safety_device/checklist?subject_id=${add.json.id}`, { as: 'tek' })).json.sections;
    const rec = await api('POST', '/api/forms/safety_device/records', { as: 'tek', body: { subject_id: add.json.id, record_date: today, signature_png: SIG, answers: fill(cl) } });
    await api('POST', `/api/forms/safety_device/records/${rec.json.id}/verify`, { as: 'sup', body: { signature_png: SIG, note: 'OK' } });
    await new Promise((r) => setTimeout(r, 300));
    const v = sent.find((t) => t.includes('Safety Device terverifikasi · CV-77'));
    assert.ok(v, sent.join('\n---\n'));
    assert.match(v, /Hasil: Semua baik\nDiperiksa oleh: Uji tek\nDiverifikasi oleh: Uji sup\nCatatan \/ rekomendasi: OK/);

    // saklar mati: tidak ada pesan verifikasi
    await api('PUT', '/api/forms/safety_device', { body: { wa_verify: false } });
    const sd2 = (await api('GET', '/api/forms/safety_device')).json.type;
    assert.deepEqual(await fn.notifyVerified(sd2, rec.json.id), { ok: false, skipped: true });
    await api('PUT', '/api/forms/p2h_lv', { body: { wa_verify: false } });
  });

  test('grup WhatsApp tiap isian (jembatan timbang): yang semua baik ikut dikirim, bisa dimatikan di Kelola; form lain tetap hanya temuan', async () => {
    const fn = await import('../src/services/form-notify.js');
    const sent = [];
    fn.__setDepsForTest({ ready: () => true, send: async (t) => void sent.push(t) });
    const wb = (await api('GET', '/api/forms/weighbridge')).json.type;
    assert.equal(wb.wa_all, true, 'jembatan timbang: setiap isian dikabarkan');
    // bawaan: nyala untuk semua form yang tidak per shift / harian; form per shift (contoh P2H LV) hanya temuan
    for (const t of (await api('GET', '/api/forms')).json.items) {
      const ty = (await api('GET', `/api/forms/${t.code}`)).json.type;
      assert.equal(ty.wa_all, !['shift', 'day'].includes(ty.period), `${t.code} (${ty.period})`);
    }
    assert.equal((await api('GET', '/api/forms/p2h_lv')).json.type.wa_all, false);

    const newSubject = async (name) => (await api('POST', '/api/forms/weighbridge/subjects', { body: { site_id: site.SRN, name } })).json.id;
    const submit = async (sid, fn2) => {
      const cl = (await api('GET', `/api/forms/weighbridge/checklist?subject_id=${sid}`, { as: 'tek' })).json.sections;
      const r = await api('POST', '/api/forms/weighbridge/records', { as: 'tek', body: { subject_id: sid, record_date: today, signature_png: SIG, answers: fill(cl, fn2) } });
      assert.equal(r.status, 201, JSON.stringify(r.json));
      await new Promise((res) => setTimeout(res, 100));
      return r.json.id;
    };

    // semua baik: tetap dikirim
    const okId = await submit(await newSubject('JT Uji Baik'));
    assert.equal(sent.length, 1);
    assert.equal(sent[0], fn.buildOkMessage(wb, { id: okId, record_date: today, shift: 0, site_name: 'Suaran', subject_name: 'JT Uji Baik', filler_name: 'Uji tek' }));
    assert.match(sent[0], /^✅ \*Jembatan Timbang · JT Uji Baik: semua baik\*\n\nSite: Suaran\nTanggal: .+\nDiperiksa oleh: Uji tek\n\nRincian: https:\/\/p2h\.example\.test\/f\/weighbridge\/r\/\d+$/);
    assert.ok(!/Shift/.test(sent[0]), 'form mingguan tanpa shift');

    // ada temuan: satu pesan temuan seperti biasa (tidak ditambah pesan "semua baik")
    let firstSsc = true;
    await submit(await newSubject('JT Uji Temuan'), (it) => {
      if (firstSsc && it.text.startsWith('Modul SSC: lampu')) {
        firstSsc = false;
        return { condition: 'bad', note: 'lampu power mati', photos: [PHOTO] };
      }
      return null;
    });
    assert.equal(sent.length, 2);
    assert.match(sent[1], /^⚠️ \*Ada temuan · Jembatan Timbang · JT Uji Temuan\*/);
    assert.match(sent[1], /\*Perlu diperbaiki dalam 72 jam \(1\):\*\n1\. Modul SSC: lampu indikator \/ status menyala normal \(Buruk\)\n {3}Catatan: lampu power mati/);

    // dimatikan admin di Kelola: isian yang semua baik tidak dikirim lagi, temuan tetap
    assert.equal((await api('PUT', '/api/forms/weighbridge', { as: 'tek', body: { wa_all: false } })).status, 403);
    assert.equal((await api('PUT', '/api/forms/weighbridge', { body: { wa_all: false } })).json.type.wa_all, false);
    await submit(await newSubject('JT Uji Mati'));
    assert.equal(sent.length, 2, 'tidak ada pesan semua baik');
    await api('PUT', '/api/forms/weighbridge', { body: { wa_all: true } });

    // form mingguan lain (safety device) juga mengabarkan isian yang semua baik secara bawaan
    const sd = (await api('GET', '/api/forms/safety_device')).json;
    const sdCl = (await api('GET', `/api/forms/safety_device/checklist?subject_id=${sd.subjects[1].id}`, { as: 'tek' })).json.sections;
    const sdRec = await api('POST', '/api/forms/safety_device/records', { as: 'tek', body: { subject_id: sd.subjects[1].id, record_date: today, signature_png: SIG, answers: fill(sdCl) } });
    assert.ok([200, 201].includes(sdRec.status), JSON.stringify(sdRec.json));
    await new Promise((res) => setTimeout(res, 100));
    assert.equal(sent.length, 3);
    assert.match(sent[2], new RegExp(`^✅ \\*Safety Device · ${sd.subjects[1].name}: semua baik\\*`));
    fn.__setDepsForTest({});
  });

  test('arus motor: angka di atas arus maks jadi temuan, motor yang mati boleh kosong', async () => {
    const subj = (await api('GET', '/api/forms/ampere', { as: 'tek' })).json.subjects[0];
    const cl = (await api('GET', `/api/forms/ampere/checklist?subject_id=${subj.id}`, { as: 'tek' })).json.sections;
    const cv11 = cl[0].items.find((i) => i.text === 'CV-11');
    assert.equal(cv11.max_value, 81);
    const r = await api('POST', '/api/forms/ampere/records', {
      as: 'tek',
      body: {
        subject_id: subj.id,
        record_date: today,
        signature_png: SIG,
        answers: [
          { item_id: cv11.id, values: { k_r: 20, k_s: 21, k_t: 20, m_r: 95.5, m_s: '70,2', m_t: 71 } },
          { item_id: cl[0].items[1].id, values: { k_r: 50 } },
        ],
      },
    });
    assert.equal(r.status, 201, JSON.stringify(r.json));
    assert.equal(r.json.result, 'finding');
    assert.equal(r.json.n_fix, 1);
    const bad = await api('POST', '/api/forms/ampere/records', {
      as: 'tek',
      body: { subject_id: subj.id, record_date: today, signature_png: SIG, answers: [{ item_id: cv11.id, values: { k_r: 'abc' } }] },
    });
    assert.equal(bad.status, 422);
  });

  test('trafo: butir mingguan wajib, butir tahunan boleh dilewati, pilihan cuaca, grounding tahunan di atas batas', async () => {
    const ov = (await api('GET', '/api/forms/trafo', { as: 'tek' })).json;
    const subj = ov.subjects.find((s) => s.name === 'Trafo IL01');
    assert.ok(subj, JSON.stringify(ov).slice(0, 600));
    const cl = (await api('GET', `/api/forms/trafo/checklist?subject_id=${subj.id}`, { as: 'tek' })).json.sections;
    assert.equal(cl.length, 7);
    const yearly = cl.filter((s) => s.title.startsWith('Tahunan')).flatMap((s) => s.items);
    assert.ok(yearly.length === 9 && yearly.every((i) => !i.required));
    const body = (answers, header = { cuaca: 'Cerah' }) => ({ subject_id: subj.id, record_date: today, signature_png: SIG, header, answers });
    const weeklyOnly = (it) => (yearly.some((y) => y.id === it.id) ? 'skip' : null);
    const missing = await api('POST', '/api/forms/trafo/records', { as: 'tek', body: body(fill(cl, (it) => (it.text === 'Tegangan primer' ? { values: {} } : weeklyOnly(it)))) });
    assert.equal(missing.status, 422);
    const badWeather = await api('POST', '/api/forms/trafo/records', { as: 'tek', body: body(fill(cl, weeklyOnly), { cuaca: 'Badai' }) });
    assert.equal(badWeather.status, 422);
    const ok = await api('POST', '/api/forms/trafo/records', { as: 'tek', body: body(fill(cl, weeklyOnly)) });
    assert.equal(ok.status, 201, JSON.stringify(ok.json));
    assert.equal(ok.json.result, 'ok');
    const trafo2 = (await api('GET', '/api/forms/trafo', { as: 'tek' })).json.subjects.find((s) => s.name === 'Trafo OL02');
    const year = await api('POST', '/api/forms/trafo/records', {
      as: 'tek',
      body: { ...body(fill(cl, (it) => (it.text === 'Resistance grounding' ? { values: { v: 7 } } : null)), { cuaca: 'Hujan' }), subject_id: trafo2.id },
    });
    assert.equal(year.status, 201, JSON.stringify(year.json));
    assert.equal(year.json.n_fix, 1);
    assert.equal((await api('GET', `/api/forms/trafo/checklist?subject_id=${trafo2.id}`, { as: 'tek' })).json.last_header.cuaca, 'Hujan');
  });

  test('hak akses form per akun: hanya form yang diizinkan, P2H Genset ikut dijaga', async () => {
    const me = (await db.query(`SELECT id, name, role, site_id FROM users WHERE nrp = 'tek'`)).rows[0];
    const put = (form_access) => api('PUT', `/api/users/${me.id}`, { body: { name: me.name, role: me.role, site_id: me.site_id, is_active: true, form_access } });
    assert.equal((await put(['p2h_lv', 'tidak_ada'])).status, 422);
    const set = await put(['p2h_lv']);
    assert.equal(set.status, 200, JSON.stringify(set.json));
    assert.deepEqual(set.json.item.form_access, ['p2h_lv']);
    assert.deepEqual((await api('GET', '/api/forms', { as: 'tek' })).json.items.map((t) => t.code), ['p2h_lv']);
    assert.equal((await api('GET', '/api/forms/safety_device', { as: 'tek' })).status, 403);
    assert.equal((await api('GET', '/api/forms/safety_device/records', { as: 'tek' })).status, 403);
    assert.equal((await api('GET', '/api/forms/p2h_lv', { as: 'tek' })).status, 200);
    assert.equal((await api('GET', '/api/dashboard', { as: 'tek' })).status, 403);
    assert.equal((await api('GET', '/api/p2h', { as: 'tek' })).status, 403);
    assert.deepEqual((await api('GET', '/api/auth/me', { as: 'tek' })).json.user.form_access, ['p2h_lv']);
    // P2H Genset diizinkan lagi; null = semua form
    await put(['p2h_lv', 'p2h_genset']);
    assert.equal((await api('GET', '/api/dashboard', { as: 'tek' })).status, 200);
    await put(null);
    assert.equal((await api('GET', '/api/forms', { as: 'tek' })).json.items.length, 12);
    assert.equal((await api('GET', '/api/auth/me', { as: 'tek' })).json.user.form_access, null);
  });
  test('kelola: tambah bagian & butir, ubah urutan, nonaktifkan; objek baru menyalin daftar dari conveyor lain', async () => {
    const sec = await api('POST', '/api/forms/metal_catcher/sections', { body: { title: 'Tambahan', note: null } });
    assert.equal(sec.status, 201);
    const it1 = await api('POST', '/api/forms/metal_catcher/items', {
      body: { section_id: sec.json.id, text: 'Plate 3 mm x 100 mm x 100 mm', kind: 'check', severity: 'fix', good_label: 'Ketarik', bad_label: 'Tidak', needs_photo: false },
    });
    const it2 = await api('POST', '/api/forms/metal_catcher/items', {
      body: { section_id: sec.json.id, text: 'Suhu magnet', kind: 'measure', severity: 'fix', unit: 'C', max_value: 80, fields: [{ key: 'v', label: 'Hasil' }] },
    });
    assert.equal(it2.status, 201);
    const tooSimple = await api('POST', '/api/forms/metal_catcher/items', { as: 'tek', body: { section_id: sec.json.id, text: 'x', kind: 'check', severity: 'fix' } });
    assert.equal(tooSimple.status, 403);
    let cl = (await api('GET', '/api/forms/metal_catcher/checklist')).json.sections;
    assert.deepEqual(cl[1].items.map((i) => i.id), [it1.json.id, it2.json.id]);
    const moved = await api('PUT', `/api/forms/metal_catcher/items/${it2.json.id}`, {
      body: { section_id: sec.json.id, text: 'Suhu magnet', kind: 'measure', severity: 'fix', unit: 'C', max_value: 80, move: 'up' },
    });
    assert.equal(moved.status, 200);
    cl = (await api('GET', '/api/forms/metal_catcher/checklist')).json.sections;
    assert.deepEqual(cl[1].items.map((i) => i.id), [it2.json.id, it1.json.id]);
    await api('PUT', `/api/forms/metal_catcher/items/${it1.json.id}`, {
      body: { section_id: sec.json.id, text: 'Plate 3 mm x 100 mm x 100 mm', kind: 'check', severity: 'fix', is_active: false },
    });
    cl = (await api('GET', '/api/forms/metal_catcher/checklist')).json.sections;
    assert.equal(cl[1].items.length, 1);
    const all = (await api('GET', '/api/forms/metal_catcher/checklist?all=1')).json.sections;
    assert.equal(all[1].items.length, 2);
    assert.equal((await api('DELETE', `/api/forms/metal_catcher/sections/${sec.json.id}`)).status, 409);

    const cv11 = (await api('GET', '/api/forms/safety_device')).json.subjects.find((s) => s.name === 'Inloading 1');
    const copy = await api('POST', '/api/forms/safety_device/subjects', { body: { site_id: site.SRN, name: 'CV-99', detail: 'Uji', copy_from: cv11.id } });
    assert.equal(copy.status, 201);
    const cv99 = (await api('GET', '/api/forms/safety_device')).json.subjects.find((s) => s.name === 'CV-99');
    assert.equal(cv99.own_items, 11 + 13 + 21);
    const typ = await api('PUT', '/api/forms/safety_device', { body: { fix_hours: 48, period: 'week' } });
    assert.equal(typ.json.type.fix_hours, 48);
  });

  test('tools: alat dari form inspeksi 1 Des 2026, data alat, tambah alat & tempel dari Excel (admin saja)', async () => {
    const ov = (await api('GET', '/api/forms/tools_monthly')).json;
    assert.equal(ov.type.item_layout, 'tools');
    const esua = ov.subjects[0];
    const cl = async () => (await api('GET', `/api/forms/tools_monthly/checklist?subject_id=${esua.id}&all=1`)).json.sections;
    let secs = await cl();
    // bagian baru "Kunci pas / ring" tepat sesudah "Double open ended spanner"
    assert.deepEqual(secs.map((s) => s.title), ['Peralatan', 'Screwdriver', 'Reversible gear spanner', 'Double open ended spanner', 'Kunci pas / ring', 'APD & perlengkapan lain']);
    const items = secs.flatMap((s) => s.items);
    const kunci = secs[4].items;
    assert.equal(kunci.length, 25);
    assert.deepEqual([kunci[0].text, kunci[24].text], ['Kunci Pas/Ring 6', 'Kunci Pas/Ring 32']);
    // nomor 1..115 tanpa kembar
    assert.deepEqual(items.map((i) => Number(i.label)).sort((a, b) => a - b), Array.from({ length: 115 }, (_, i) => i + 1));
    const thermal = items.find((i) => i.text === 'Thermal Camera');
    assert.equal(thermal.spec, 'TKTI 21 · SKF · 1 Set · Milik P&C');
    assert.deepEqual(thermal.attrs, { model: 'TKTI 21', brand: 'SKF', qty: 1, qty_unit: 'Set', note: 'Milik P&C' });
    assert.equal(thermal.good_label, 'Ya');
    assert.equal(thermal.needs_photo, true, 'temuan wajib foto (laporan hazard BEATS)');
    // alat lama tetap, tidak dobel (Current Clamp 337 sudah ada sejak awal)
    assert.equal(items.filter((i) => i.text === 'Current Clamp').length, 1);
    assert.equal(items.find((i) => i.text === 'Current Clamp').spec, '337 · FLUKE · 1 Unit');

    // dijalankan lagi (mis. server restart / bendera terhapus): tidak menambah apa-apa
    await db.query(`DELETE FROM settings WHERE key = '_upgrade_tools_pdf_2026_11'`);
    await (await import('../src/forms/tools.js')).addToolsFromPdf(() => {});
    assert.equal((await cl()).flatMap((s) => s.items).length, 115);

    // tambah satu alat: keterangan disusun dari data alat
    const one = await api('POST', '/api/forms/tools_monthly/items', {
      body: { section_id: secs[0].id, label: '116', text: 'Tang Ampere Uji', kind: 'check', severity: 'fix', good_label: 'Ya', bad_label: 'Tidak', needs_photo: false,
        attrs: { model: 'X-1', brand: 'UJI', qty: 2, qty_unit: 'Pcs', note: null } },
    });
    assert.equal(one.status, 201);
    secs = await cl();
    let it = secs[0].items.find((i) => i.id === one.json.id);
    assert.equal(it.spec, 'X-1 · UJI · 2 Pcs');
    // geser urutan / nonaktifkan tanpa mengirim attrs: data alat tetap
    const body = { section_id: it.section_id, label: it.label, text: it.text, spec: it.spec, kind: 'check', severity: 'fix', good_label: 'Ya', bad_label: 'Tidak', needs_photo: false };
    assert.equal((await api('PUT', `/api/forms/tools_monthly/items/${it.id}`, { body: { ...body, move: 'up' } })).status, 200);
    it = (await cl())[0].items.find((i) => i.id === one.json.id);
    assert.deepEqual(it.attrs, { model: 'X-1', brand: 'UJI', qty: 2, qty_unit: 'Pcs', note: null });
    assert.equal(it.spec, 'X-1 · UJI · 2 Pcs');
    // ubah data alat: keterangan ikut berubah
    await api('PUT', `/api/forms/tools_monthly/items/${it.id}`, { body: { ...body, attrs: { model: null, brand: 'UJI', qty: 1, qty_unit: 'Set' } } });
    it = (await cl())[0].items.find((i) => i.id === one.json.id);
    assert.equal(it.spec, 'UJI · 1 Set');

    // tempel dari Excel ke bagian baru; nomor melanjutkan, pilihan mengikuti alat lain (Ya / Tidak, tanpa foto wajib)
    const paste = { section_title: 'Alat uji tambahan', subject_id: esua.id, items: [
      { text: 'Digital Clamp Meter', attrs: { model: '376 FC', brand: 'FLUKE', qty: 1, qty_unit: 'Unit' } },
      { text: 'Kabel Roll 50 m', attrs: { brand: null, qty: 2, qty_unit: 'Roll', note: 'Gudang B' } },
    ] };
    assert.equal((await api('POST', '/api/forms/tools_monthly/items/bulk', { as: 'tek', body: paste })).status, 403);
    assert.equal((await api('POST', '/api/forms/tools_monthly/items/bulk', { body: { ...paste, items: [] } })).status, 422);
    const bulk = await api('POST', '/api/forms/tools_monthly/items/bulk', { body: paste });
    assert.equal(bulk.status, 201);
    assert.equal(bulk.json.ids.length, 2);
    secs = await cl();
    const added = secs.find((s) => s.title === 'Alat uji tambahan');
    assert.equal(added.subject_id, esua.id);
    assert.deepEqual(added.items.map((i) => [i.label, i.text, i.spec, i.good_label, i.bad_label, i.needs_photo]), [
      ['117', 'Digital Clamp Meter', '376 FC · FLUKE · 1 Unit', 'Ya', 'Tidak', true],
      ['118', 'Kabel Roll 50 m', '2 Roll · Gudang B', 'Ya', 'Tidak', true],
    ]);
    // tempel lagi ke bagian yang sama (lewat section_id)
    const again = await api('POST', '/api/forms/tools_monthly/items/bulk', { body: { section_id: added.id, items: [{ text: 'Senter Kepala', attrs: { qty: 1, qty_unit: 'Pcs' } }] } });
    assert.equal(again.status, 201);
    assert.equal((await cl()).find((s) => s.id === added.id).items.at(-1).label, '119');
    // lokasi baru menyalin daftar alat ESUA lengkap dengan data alatnya
    const copy = await api('POST', '/api/forms/tools_monthly/subjects', { body: { site_id: site.BMO, name: 'Gudang Tools Binungan', copy_from: esua.id } });
    assert.equal(copy.status, 201);
    const bmo = (await api('GET', `/api/forms/tools_monthly/checklist?subject_id=${copy.json.id}&all=1`)).json.sections.flatMap((s) => s.items);
    assert.equal(bmo.length, 119);
    assert.deepEqual(bmo.find((i) => i.text === 'Thermal Camera').attrs, thermal.attrs);
    // bersihkan supaya uji lain tetap melihat satu lokasi tools
    await db.query('DELETE FROM form_subjects WHERE id = $1', [copy.json.id]);
  });

  test('rekap / dashboard: tren, kepatuhan, temuan terbanyak, per objek, per site', async () => {
    const r = await api('GET', '/api/forms/p2h_lv/stats');
    assert.equal(r.status, 200, JSON.stringify(r.json));
    const s = r.json;
    assert.equal(s.range.bucket, 'day');
    assert.equal(s.trend.length, 30);
    const last = s.trend[s.trend.length - 1];
    assert.equal(last.start, today);
    assert.equal(last.stop, 1);
    assert.equal(s.summary.records, 1);
    assert.equal(s.summary.with_stop, 1);
    assert.equal(s.summary.verified, 1);
    assert.equal(s.summary.closed, 1);
    assert.equal(s.compliance.per, 'shift');
    assert.equal(s.compliance.items[s.compliance.items.length - 1].done, 1);
    assert.equal(s.top_items[0].item_text, 'Semua rem / brake');
    assert.equal(s.top_items[0].has_stop, true);
    assert.equal(s.subjects[0].name, 'LV-012');
    assert.equal(s.sites.length, 5);
    // 12 bulan -> per bulan; teknisi terkunci ke site-nya (tanpa daftar per site)
    const y = await api('GET', `/api/forms/safety_device/stats?from=${today.slice(0, 4) - 1}${today.slice(4)}`, { as: 'tek' });
    assert.equal(y.json.range.bucket, 'month');
    assert.equal(y.json.compliance.kind, 'week');
    assert.equal(y.json.sites.length, 0);
    // form "sesuai kebutuhan" tidak punya grafik kepatuhan
    await api('PUT', '/api/forms/oil_trap', { body: { period: 'none' } });
    assert.equal((await api('GET', '/api/forms/oil_trap/stats')).json.compliance, null);
    await api('PUT', '/api/forms/oil_trap', { body: { period: 'week' } });
    // arus motor & trafo bulanan, grounding per semester (semester berjalan dihitung utuh sejak awal semester)
    assert.equal((await api('GET', '/api/forms/ampere/stats')).json.compliance.kind, 'month');
    assert.equal((await api('GET', '/api/forms/trafo')).json.type.period, 'month');
    const gq = (await api('GET', '/api/forms/grounding/stats')).json.compliance;
    assert.equal(gq.kind, 'half');
    const { periodRange } = await import('../src/time.js');
    assert.equal(gq.items[gq.items.length - 1].start, periodRange('half', today).from);
    assert.deepEqual(periodRange('quarter', '2026-11-16'), { from: '2026-10-01', to: '2026-12-31' });
    assert.deepEqual(periodRange('half', '2026-05-02'), { from: '2026-01-01', to: '2026-06-30' });
    assert.equal((await api('GET', '/api/forms/grounding')).json.period.label, 'Semester ini');
  });

  test('kirim ulang dari antrean tanpa sinyal: uuid yang sama tidak tercatat dua kali', async () => {
    const ov = (await api('GET', '/api/forms/weighbridge', { as: 'tek' })).json;
    const sid = ov.subjects[0].id;
    const cl = (await api('GET', `/api/forms/weighbridge/checklist?subject_id=${sid}`, { as: 'tek' })).json.sections;
    const body = { client_uuid: '3f0e7a52-9c1d-4b6e-8f2a-5d7c9e1b0a44', subject_id: sid, record_date: today, signature_png: SIG, answers: fill(cl) };
    const a = await api('POST', '/api/forms/weighbridge/records', { as: 'tek', body });
    assert.equal(a.status, 201, JSON.stringify(a.json));
    // HP mengirim lagi (jawaban pertama sempat masuk tapi sinyal putus sebelum balasan diterima)
    const b = await api('POST', '/api/forms/weighbridge/records', { as: 'tek', body });
    assert.ok([200, 201].includes(b.status), JSON.stringify(b.json));
    assert.equal(b.json.id, a.json.id);
    const n = (await db.query('SELECT count(*)::int AS n FROM form_records WHERE client_uuid = $1', [body.client_uuid])).rows[0].n;
    assert.equal(n, 1);
  });

  test('unduh rekap form: Excel / PDF / Word, hak akses dicek lagi saat diunduh', async () => {
    const get = async (path) => {
      const res = await fetch(base + path);
      return { status: res.status, type: res.headers.get('content-type'), disp: res.headers.get('content-disposition'), buf: Buffer.from(await res.arrayBuffer()) };
    };
    const ExcelJS = (await import('exceljs')).default;
    for (const format of ['xlsx', 'pdf', 'docx']) {
      const t = await api('POST', '/api/forms/p2h_lv/export', { body: { format, from: (await import('../src/time.js')).addDays(today, -29), to: today } });
      assert.equal(t.status, 200, JSON.stringify(t.json));
      const f = await get(t.json.path);
      assert.equal(f.status, 200, f.buf.toString().slice(0, 200));
      assert.match(f.disp, new RegExp(`Rekap_.*\\.${format}`));
      assert.ok(f.buf.length > 1500);
      if (format === 'pdf') assert.equal(f.buf.subarray(0, 4).toString(), '%PDF');
      if (format === 'xlsx') {
        const wb = new ExcelJS.Workbook();
        await wb.xlsx.load(f.buf);
        assert.deepEqual(wb.worksheets.map((w) => w.name), ['Ringkasan', 'Isian', 'Temuan']);
        const isian = wb.getWorksheet('Isian');
        assert.equal(isian.getCell(5, 4).value, 'LV-012');
        const temuan = wb.getWorksheet('Temuan');
        const texts = [];
        temuan.eachRow((row) => texts.push(row.values.join('|')));
        assert.ok(texts.some((x) => x.includes('Semua rem / brake') && x.includes('STOP')), texts.join(' / '));
      }
    }
    // form tanpa isian tetap bisa diunduh (tabel kosong)
    const e = await api('POST', '/api/forms/oil_trap/export', { body: { format: 'pdf' } });
    assert.equal((await get(e.json.path)).status, 200);
    assert.equal((await api('POST', '/api/forms/p2h_lv/export', { body: { format: 'csv' } })).status, 422);
    // tiket dibuat, lalu akses dicabut sebelum diunduh -> ditolak
    const me = (await db.query(`SELECT id, name, role, site_id FROM users WHERE nrp = 'tek'`)).rows[0];
    const t2 = await api('POST', '/api/forms/p2h_lv/export', { as: 'tek', body: { format: 'xlsx' } });
    assert.equal(t2.status, 200);
    await db.query(`UPDATE users SET form_access = '{safety_device}' WHERE id = $1`, [me.id]);
    assert.equal((await get(t2.json.path)).status, 403);
    assert.equal((await api('POST', '/api/forms/p2h_lv/export', { as: 'tek', body: { format: 'xlsx' } })).status, 403);
    await db.query('UPDATE users SET form_access = NULL WHERE id = $1', [me.id]);
  });

  test('panel Binungan: 8 MCC pakai form panel room (+ metering, lampu indikasi, kabel grounding), 6 panel pompa pakai form box local control', async () => {
    const MCC = ['MCC01 (CR-03 & CR-04)', 'MCC02 (TL-01 & TL-02)', 'MCC03 (TL-03)', 'MCC04 (CR-11)', 'MCC05 (TL-04)', 'MCC06 (CR-12)', 'MCC07 (Panel Sinkron)', 'MCC08 (Cubicle)'];
    const bmoPanels = async () => (await api('GET', '/api/forms/panel')).json.subjects.filter((x) => x.site_id === site.BMO);
    let bmo = await bmoPanels();
    assert.deepEqual(bmo.map((x) => `${x.name} (${x.detail})`), MCC);
    const cl = (await api('GET', `/api/forms/panel/checklist?subject_id=${bmo[0].id}`)).json.sections;
    assert.equal(cl.flatMap((x) => x.items).length, 15, '12 butir bersama + 3 butir khusus');
    assert.deepEqual(cl.at(-1).items.map((i) => `${i.label} ${i.text}`), ['10 Metering / display', '11 Lampu indikasi', '12 Kondisi kabel grounding']);
    // teknisi Binungan hanya melihat MCC Binungan, teknisi Suaran tidak melihatnya
    assert.deepEqual((await api('GET', '/api/forms/panel', { as: 'tek2' })).json.subjects.map((x) => x.name), MCC.map((m) => m.split(' ')[0]));
    assert.ok((await api('GET', '/api/forms/panel', { as: 'tek' })).json.subjects.every((x) => x.site_id === site.SRN));

    // form box local control (LCS): 10 butir sesuai kertas, tiap 2 minggu, khusus panel pompa Binungan
    const lcs = (await api('GET', '/api/forms/lcs')).json;
    assert.equal(lcs.type.name, 'Pemeriksaan Box Local Control (LCS)');
    assert.equal(lcs.period.label, '2 minggu ini');
    assert.deepEqual(lcs.subjects.map((x) => x.name), [
      'Pompa TL-04 Panel 1', 'Pompa TL-04 Panel 2', 'Pompa WMP Panel 1', 'Pompa WMP Panel 2', 'Pompa KM3 Panel 1', 'Pompa KM3 Panel 2',
    ]);
    assert.ok(lcs.subjects.every((x) => x.site_id === site.BMO));
    assert.equal((await api('GET', '/api/forms/lcs', { as: 'tek' })).json.subjects.length, 0);
    const lcl = (await api('GET', `/api/forms/lcs/checklist?subject_id=${lcs.subjects[0].id}`)).json.sections;
    assert.deepEqual(lcl.map((x) => x.title), ['Kondisi fisik panel', 'Kontrol & indikasi', 'Bagian dalam panel']);
    const li = lcl.flatMap((x) => x.items);
    assert.deepEqual(li.map((i) => i.label), ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10']);
    assert.deepEqual(lcl[1].items.map((i) => i.text), ['Selector switch', 'Lampu indikasi']);
    assert.ok(li.every((i) => i.required && i.good_label === 'Baik' && i.bad_label === 'Buruk'));
    // daftar pilih form: LCS tepat di bawah Panel / MCC
    const codes = (await api('GET', '/api/forms')).json.items.map((t) => t.code);
    assert.equal(codes.indexOf('lcs'), codes.indexOf('panel') + 1);
    // teknisi Binungan mengisi; Buruk tanpa foto ditolak, dengan foto jadi temuan
    const sel = lcl[1].items[0];
    const body = (o) => ({ subject_id: lcs.subjects[0].id, record_date: today, signature_png: SIG, answers: fill(lcl, (it) => (it.id === sel.id ? o : null)) });
    assert.equal((await api('POST', '/api/forms/lcs/records', { as: 'tek', body: body(null) })).status, 403, 'teknisi Suaran tidak bisa mengisi panel Binungan');
    const nophoto = await api('POST', '/api/forms/lcs/records', { as: 'tek2', body: body({ condition: 'bad', note: 'selector macet' }) });
    assert.equal(nophoto.status, 422);
    const rec = await api('POST', '/api/forms/lcs/records', { as: 'tek2', body: body({ condition: 'bad', note: 'selector macet', photos: [PHOTO] }) });
    assert.equal(rec.status, 201, JSON.stringify(rec.json));
    assert.equal(rec.json.n_fix, 1);
    const st = (await api('GET', '/api/forms/lcs/stats')).json;
    assert.equal(st.compliance.kind, 'biweek');
    assert.equal(st.compliance.items.at(-1).done, 1);
    assert.equal(st.compliance.items.at(-1).expected, 6);

    // database lama (form panel sudah dimuat tanpa MCC Binungan): MCC ditambahkan sekali saja saat server menyala
    const { addSubjectsOnce } = await import('../src/forms/bootstrap.js');
    const { PANEL_BMO } = await import('../src/forms/seed.js');
    const keep = bmo[0];
    await db.query('DELETE FROM form_subjects WHERE id = ANY($1)', [bmo.slice(1).map((x) => x.id)]);
    await db.query(`DELETE FROM settings WHERE key = '_upgrade_panel_bmo_2026_12'`);
    assert.equal(await addSubjectsOnce('_upgrade_panel_bmo_2026_12', 'panel', PANEL_BMO, () => {}), 7, 'MCC01 sudah ada, dilewati');
    bmo = await bmoPanels();
    assert.deepEqual(bmo.map((x) => `${x.name} (${x.detail})`), MCC);
    assert.equal(bmo[0].id, keep.id);
    const cl8 = (await api('GET', `/api/forms/panel/checklist?subject_id=${bmo[7].id}`)).json.sections;
    assert.equal(cl8.flatMap((x) => x.items).length, 15);
    assert.ok(cl8.flatMap((x) => x.items).every((i) => i.needs_photo), 'foto wajib untuk Buruk, sama seperti panel lain');
    // server restart: bendera sudah ada, tidak menambah apa-apa
    assert.equal(await addSubjectsOnce('_upgrade_panel_bmo_2026_12', 'panel', PANEL_BMO, () => {}), 0);
    await db.query(`DELETE FROM settings WHERE key = '_upgrade_panel_bmo_2026_12'`);
    assert.equal(await addSubjectsOnce('_upgrade_panel_bmo_2026_12', 'panel', PANEL_BMO, () => {}), 0, 'bendera terhapus pun tidak dobel');
    assert.equal((await bmoPanels()).length, 8);
  });

  test('jembatan timbang: 14 load cell + modul SSC, urutan bagian benar, server lama (7 load cell) ikut diperbarui sekali tanpa mengubah isian lama', async () => {
    const sid = (await api('GET', '/api/forms/weighbridge', { as: 'tek' })).json.subjects[0].id;
    const cl = (await api('GET', `/api/forms/weighbridge/checklist?subject_id=${sid}`, { as: 'tek' })).json.sections;
    assert.equal(cl.length, 1 + 14 + 1 + 1);
    assert.equal(cl[0].title, 'Jembatan & area');
    assert.deepEqual(cl.slice(1, 15).map((s) => s.title), Array.from({ length: 14 }, (_, i) => `Load cell ${i + 1} & modul SSC`));
    assert.equal(cl.at(-2).title, 'Control room timbangan');
    assert.equal(cl.at(-1).title, 'Lainnya');
    assert.deepEqual(cl[14].items.map((i) => i.label), ['a', 'b', 'c', 'd', 'e', 'f', 'g']);
    assert.ok(cl[14].items.slice(3).every((i) => i.text.startsWith('Modul SSC:') && i.good_label === 'Baik' && i.bad_label === 'Buruk'));

    // database baru: pembaruan tidak mengubah apa-apa
    const { upgradeWeighbridgeLoadCells } = await import('../src/forms/weighbridge.js');
    assert.equal(await upgradeWeighbridgeLoadCells(() => {}), null, 'sudah ditandai saat server hidup');

    // tiru server lama: form jembatan timbang versi 7 load cell (judul lama, 3 butir), lengkap dengan satu isian
    const { seedForms } = await import('../src/forms/bootstrap.js');
    const bb = { severity: 'fix', good: 'Baik', bad: 'Buruk' };
    const ck = (label, text) => ({ label, text, kind: 'check', ...bb });
    const OLD = {
      code: 'wb_lama', name: 'Jembatan Timbang (lama)', short_name: 'JT lama', period: 'week', photo_required: true, sort_order: 99,
      sections: [
        { title: 'Jembatan & area', items: [ck('1', 'Struktur plat jembatan')] },
        ...Array.from({ length: 7 }, (_, i) => ({
          title: `Kondisi fisik load cell ${i + 1}`,
          items: [ck('a', 'Posisi load cell'), ck('b', 'Kebersihan load cell'), ck('c', 'Kondisi kabel load cell')],
        })),
        { title: 'Control room timbangan', items: [ck('1', 'Kondisi APAR (control room timbangan)')] },
      ],
      subjects: [{ site: 'SRN', name: 'Jembatan Timbang lama', sections: [] }],
    };
    await seedForms(() => {}, [OLD]);
    const typeId = (await db.query(`SELECT id FROM form_types WHERE code = 'wb_lama'`)).rows[0].id;
    // admin pernah menonaktifkan satu butir: tetap nonaktif, tidak ditambah ulang
    await db.query(
      `UPDATE form_items SET is_active = false WHERE id = (SELECT i.id FROM form_items i JOIN form_sections s ON s.id = i.section_id
        WHERE s.form_type_id = $1 AND s.title = 'Kondisi fisik load cell 2' AND i.label = 'b')`,
      [typeId],
    );
    const oldIds = (await db.query('SELECT id FROM form_items WHERE form_type_id = $1 ORDER BY id', [typeId])).rows.map((r) => r.id);
    const lsid = (await db.query('SELECT id FROM form_subjects WHERE form_type_id = $1', [typeId])).rows[0].id;
    const before = (await api('GET', `/api/forms/wb_lama/checklist?subject_id=${lsid}`, { as: 'tek' })).json.sections;
    const rec = await api('POST', '/api/forms/wb_lama/records', { as: 'tek', body: { subject_id: lsid, record_date: today, signature_png: SIG, answers: fill(before) } });
    assert.equal(rec.status, 201, JSON.stringify(rec.json));

    const flag = '_uji_wb_lama';
    const r = await upgradeWeighbridgeLoadCells(() => {}, { code: 'wb_lama', flag });
    assert.deepEqual(r, { renamed: 7, sectionsAdded: 7, itemsAdded: 7 * 4 + 7 * 7 });
    const after = (await api('GET', `/api/forms/wb_lama/checklist?subject_id=${lsid}`, { as: 'tek' })).json.sections;
    assert.deepEqual(after.map((s) => s.title), [
      'Jembatan & area', ...Array.from({ length: 14 }, (_, i) => `Load cell ${i + 1} & modul SSC`), 'Control room timbangan',
    ]);
    assert.deepEqual(after[1].items.map((i) => i.label), ['a', 'b', 'c', 'd', 'e', 'f', 'g']);
    assert.deepEqual(after[2].items.map((i) => i.label), ['a', 'c', 'd', 'e', 'f', 'g'], 'butir yang dinonaktifkan admin tetap nonaktif');
    assert.deepEqual(after[14].items.map((i) => i.label), ['a', 'b', 'c', 'd', 'e', 'f', 'g']);
    const stillThere = (await db.query('SELECT count(*)::int AS n FROM form_items WHERE id = ANY($1::int[])', [oldIds])).rows[0].n;
    assert.equal(stillThere, oldIds.length, 'butir lama tidak dihapus');
    // isian lama tetap memakai judul & teks saat diisi
    const oldTitles = (await db.query('SELECT DISTINCT section_title FROM form_answers WHERE record_id = $1', [rec.json.id])).rows.map((x) => x.section_title);
    assert.ok(oldTitles.includes('Kondisi fisik load cell 7') && !oldTitles.some((x) => x.includes('SSC')));

    // dijalankan lagi (flag dihapus): tidak ada yang dobel
    await db.query('DELETE FROM settings WHERE key = $1', [flag]);
    assert.deepEqual(await upgradeWeighbridgeLoadCells(() => {}, { code: 'wb_lama', flag }), { renamed: 0, sectionsAdded: 0, itemsAdded: 0 });
    await db.query('DELETE FROM form_records WHERE form_type_id = $1', [typeId]);
    await db.query('DELETE FROM form_types WHERE id = $1', [typeId]);
  });

  test('P2H Genset tetap utuh: tabel lama tidak tersentuh', async () => {
    const n = (await db.query('SELECT count(*)::int AS n FROM checklist_items')).rows[0].n;
    assert.equal(n, 30);
  });
});
