import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Icon } from './Icon';
import { DangerCode, Empty, ErrorBox, Field, SectionTitle, Segmented, Sheet, Spinner } from './ui';
import { ApiError, api } from '../lib/api';
import { dateTime, shortDate } from '../lib/format';
import { useMeta } from '../lib/hooks';
import { useToast } from '../lib/toast';
import type { BeatsConfig, BeatsInfo, BeatsReport, BeatsReportStatus, BeatsSite, ChecklistSection } from '../lib/types';

const STATUS: Record<BeatsReportStatus, { label: string; tone: string }> = {
  sent: { label: 'Terkirim', tone: 'ok' },
  pending: { label: 'Menunggu', tone: 'info' },
  failed: { label: 'Gagal', tone: 'stop' },
  skipped: { label: 'Tidak dikirim', tone: 'idle' },
};

type NumKey =
  | 'tools_observation' | 'obyek' | 'obyek_detil_default' | 'quick_action_aa' | 'quick_action_a' | 'sumber_data' | 'status'
  | 'fallback_company_id' | 'fallback_pic_id' | 'fallback_pelapor_id';

const GENERAL: { key: NumKey; label: string; hint: string }[] = [
  { key: 'tools_observation', label: 'Tools Pengamatan', hint: 'Pengawasan Langsung = 24685' },
  { key: 'obyek', label: 'Ketidaksesuaian', hint: 'Bahaya Eletrikal = 1014' },
  { key: 'quick_action_aa', label: 'Quick Action temuan AA', hint: 'STOP pekerjaan sampai temuan diperbaiki = 2' },
  { key: 'quick_action_a', label: 'Quick Action temuan A', hint: 'Pekerjaan dilanjutkan setelah perbaikan langsung' },
  { key: 'sumber_data', label: 'idSumberdata', hint: 'Tanyakan ke tim HSE' },
  { key: 'status', label: 'idStatus', hint: 'Tanyakan ke tim HSE' },
  { key: 'fallback_company_id', label: 'ID perusahaan cadangan', hint: 'Dipakai bila teknisi belum punya ID perusahaan BEATS' },
  { key: 'fallback_pic_id', label: 'ID PIC cadangan', hint: 'Dipakai bila teknisi belum punya ID karyawan BEATS' },
  { key: 'fallback_pelapor_id', label: 'ID pelapor cadangan', hint: 'Dipakai bila pengawas belum punya ID karyawan BEATS' },
];

const SITE_FIELDS: { key: keyof BeatsSite; label: string; dummy?: string; kind: 'id' | 'text' | 'coord' }[] = [
  { key: 'lokasi', label: 'ID Detail Lokasi', dummy: 'lokasi', kind: 'id' },
  { key: 'pja', label: 'ID Area PJA BC', dummy: 'pja', kind: 'id' },
  { key: 'pja_child', label: 'ID Area PJA Mitra Kerja', dummy: 'pja_child', kind: 'id' },
  { key: 'ket_lokasi', label: 'Keterangan lokasi', kind: 'text' },
  { key: 'lat', label: 'Latitude cadangan', kind: 'coord' },
  { key: 'lng', label: 'Longitude cadangan', kind: 'coord' },
];

const toNum = (s: string): number | null => {
  const t = s.trim().replace(',', '.');
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : NaN;
};

function DummyTag({ on }: { on: boolean }) {
  return on ? (
    <span className="chip chip--warn beats__dummy" title="Nilai contoh dari dokumen BeHazard, belum dikonfirmasi tim HSE / IT">
      dummy
    </span>
  ) : null;
}

/** Kartu pengaturan dan status kiriman temuan P2H ke BEATS (Hazard). */
export function BeatsCard() {
  const qc = useQueryClient();
  const toast = useToast();
  const meta = useMeta();
  const info = useQuery({ queryKey: ['admin-beats'], queryFn: () => api.get<BeatsInfo>('/api/admin/beats') });
  const checklist = useQuery({ queryKey: ['admin-checklist'], queryFn: () => api.get<{ sections: ChecklistSection[] }>('/api/admin/checklist') });
  const [filter, setFilter] = useState<'all' | BeatsReportStatus>('all');
  const reports = useQuery({
    queryKey: ['admin-beats-reports', filter],
    queryFn: () => api.get<{ items: BeatsReport[] }>(`/api/admin/beats/reports${filter === 'all' ? '' : `?status=${filter}`}`),
  });
  // isian diketik sebagai teks supaya angka panjang & koordinat bisa diketik leluasa
  const [draft, setDraft] = useState<Record<string, string> | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ id: number; data: { payload: unknown; missing: string[]; verified: boolean } | null } | null>(null);
  const [sending, setSending] = useState<number | null>(null);

  const cfg = info.data?.config;
  const dummy = info.data?.dummy ?? {};
  const sites = meta.data?.sites ?? [];
  const items = (checklist.data?.sections ?? []).flatMap((s) => s.items.filter((i) => i.is_active).map((i) => ({ ...i, section: s.title })));

  const initial = (c: BeatsConfig): Record<string, string> => {
    const d: Record<string, string> = { enabled: c.enabled ? '1' : '', url: c.url, api_key_header: c.api_key_header };
    for (const g of GENERAL) d[g.key] = c[g.key] == null ? '' : String(c[g.key]);
    d.obyek_detil_default = c.obyek_detil_default == null ? '' : String(c.obyek_detil_default);
    for (const s of sites) for (const f of SITE_FIELDS) d[`site.${s.code}.${f.key}`] = c.sites[s.code]?.[f.key] == null ? '' : String(c.sites[s.code][f.key]);
    for (const it of items) d[`item.${it.id}`] = c.item_obyek_detil[String(it.id)] ? String(c.item_obyek_detil[String(it.id)]) : '';
    return d;
  };
  const cur = draft ?? (cfg && meta.data && checklist.data ? initial(cfg) : null);
  const set = (k: string, v: string) => setDraft({ ...(cur as Record<string, string>), [k]: v });

  const save = async () => {
    if (!cur || !cfg) return;
    setErr(null);
    const bad: string[] = [];
    const id = (k: string, label: string) => {
      const n = toNum(cur[k] ?? '');
      if (n !== null && (Number.isNaN(n) || !Number.isInteger(n) || n <= 0)) bad.push(label);
      return n === null || Number.isNaN(n) ? null : n;
    };
    const body: BeatsConfig = {
      enabled: !!cur.enabled,
      url: cur.url.trim(),
      api_key_header: cur.api_key_header.trim() || 'X-API-KEY',
      tools_observation: id('tools_observation', 'Tools Pengamatan'),
      obyek: id('obyek', 'Ketidaksesuaian'),
      obyek_detil_default: id('obyek_detil_default', 'Sub ketidaksesuaian bawaan'),
      quick_action_aa: id('quick_action_aa', 'Quick Action AA'),
      quick_action_a: id('quick_action_a', 'Quick Action A'),
      sumber_data: id('sumber_data', 'idSumberdata'),
      status: id('status', 'idStatus'),
      fallback_company_id: id('fallback_company_id', 'ID perusahaan cadangan'),
      fallback_pic_id: id('fallback_pic_id', 'ID PIC cadangan'),
      fallback_pelapor_id: id('fallback_pelapor_id', 'ID pelapor cadangan'),
      item_obyek_detil: {},
      sites: {},
    };
    for (const it of items) {
      const v = cur[`item.${it.id}`];
      if (v) body.item_obyek_detil[String(it.id)] = Number(v);
    }
    for (const s of sites) {
      const coord = (k: string, min: number, max: number, label: string) => {
        const n = toNum(cur[k] ?? '');
        if (n !== null && (Number.isNaN(n) || n < min || n > max)) bad.push(`${label} ${s.name}`);
        return n === null || Number.isNaN(n) ? null : n;
      };
      const p = `site.${s.code}`;
      body.sites[s.code] = {
        lokasi: id(`${p}.lokasi`, `ID Detail Lokasi ${s.name}`),
        pja: id(`${p}.pja`, `ID Area PJA BC ${s.name}`),
        pja_child: id(`${p}.pja_child`, `ID Area PJA Mitra Kerja ${s.name}`),
        ket_lokasi: (cur[`${p}.ket_lokasi`] ?? '').trim(),
        lat: coord(`${p}.lat`, -90, 90, 'Latitude'),
        lng: coord(`${p}.lng`, -180, 180, 'Longitude'),
      };
    }
    if (bad.length) {
      setErr(`Periksa isian ini (harus angka): ${bad.join(', ')}.`);
      return;
    }
    if (body.enabled && !body.url) {
      setErr('Isi alamat API BEATS dulu sebelum menyalakan kiriman.');
      return;
    }
    setBusy(true);
    try {
      await api.put('/api/admin/beats', body);
      await qc.invalidateQueries({ queryKey: ['admin-beats'] });
      setDraft(null);
      toast.push({ title: 'Pengaturan BEATS disimpan', tone: 'ok' });
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Gagal menyimpan.');
    } finally {
      setBusy(false);
    }
  };

  const openPreview = async (id: number) => {
    setPreview({ id, data: null });
    try {
      setPreview({ id, data: await api.get(`/api/admin/beats/reports/${id}/preview`) });
    } catch (e) {
      setPreview(null);
      toast.push({ title: 'Pratinjau gagal', body: e instanceof ApiError ? e.message : undefined, tone: 'danger' });
    }
  };

  const send = async (id: number) => {
    setSending(id);
    try {
      const r = await api.post<{ status: string; error?: string }>(`/api/admin/beats/reports/${id}/send`);
      if (r.status === 'sent') toast.push({ title: 'Terkirim ke BEATS', tone: 'ok' });
      else toast.push({ title: 'Belum terkirim', body: r.error, tone: r.status === 'pending' ? 'warn' : 'danger', ms: 9000 });
      await Promise.all([qc.invalidateQueries({ queryKey: ['admin-beats-reports'] }), qc.invalidateQueries({ queryKey: ['admin-beats'] })]);
    } catch (e) {
      toast.push({ title: 'Gagal mengirim', body: e instanceof ApiError ? e.message : undefined, tone: 'danger' });
    } finally {
      setSending(null);
    }
  };

  const counts = info.data?.counts ?? {};
  const isDummy = (k: string, v: string | undefined) => k in dummy && v !== undefined && v !== '' && Number(v) === dummy[k];

  return (
    <section className="card">
      <SectionTitle
        hint="Temuan P2H Genset (A / AA) dan form digital (STOP / perbaiki) dikirim sebagai laporan Hazard sesudah diverifikasi pengawas"
        right={
          info.data && (
            <span className={`chip chip--${info.data.active ? 'ok' : 'idle'}`}>{info.data.active ? 'Kiriman nyala' : 'Kiriman mati'}</span>
          )
        }
      >
        Kiriman ke BEATS (Hazard)
      </SectionTitle>
      {(info.isLoading || meta.isLoading || checklist.isLoading) && <Spinner />}
      {info.error && <ErrorBox error={info.error} onRetry={() => void info.refetch()} />}

      {cur && info.data && (
        <div className="stack">
          <div className="banner banner--info">
            <Icon name="info" size={18} />
            <div className="grow small">
              Satu butir temuan = satu laporan hazard, dari P2H Genset maupun form digital. Pelapor = pengawas yang memverifikasi, PIC = teknisi yang
              mengisi, waktu laporan = saat diverifikasi. BeHazard mewajibkan foto: temuan tanpa foto tidak dikirim. Nilai bertanda <b>dummy</b> masih
              contoh dari dokumen BeHazard: ganti setelah dikonfirmasi tim HSE / IT, dan jangan nyalakan kiriman ke BEATS produksi sebelum semuanya benar.
            </div>
          </div>

          <label className="check">
            <input type="checkbox" checked={!!cur.enabled} onChange={(e) => set('enabled', e.target.checked ? '1' : '')} />
            <span>Kirim temuan ke BEATS (selama mati, temuan yang diverifikasi ditandai "Tidak dikirim")</span>
          </label>
          <div className="grid2">
            <Field label="Alamat API kirim hazard" htmlFor="bt-url" hint="Dari tim HSE / IT, mis. alamat staging dulu untuk uji coba." className="field--wide">
              <input id="bt-url" className="input mono" value={cur.url} onChange={(e) => set('url', e.target.value)} placeholder="https://…" inputMode="url" />
            </Field>
            <Field
              label="Nama header kunci API"
              htmlFor="bt-hdr"
              hint={info.data.api_key_set ? 'Kunci API terpasang di server (BEATS_API_KEY).' : 'Kunci API belum dipasang: IT mengisi BEATS_API_KEY di server.'}
            >
              <input id="bt-hdr" className="input mono" value={cur.api_key_header} onChange={(e) => set('api_key_header', e.target.value)} />
            </Field>
          </div>

          <h3 className="beats__h">ID umum</h3>
          <div className="grid2">
            {GENERAL.map((g) => (
              <Field key={g.key} label={<>{g.label} <DummyTag on={isDummy(g.key, cur[g.key])} /></>} htmlFor={`bt-${g.key}`} hint={g.hint}>
                <input id={`bt-${g.key}`} className="input mono" inputMode="numeric" value={cur[g.key]} onChange={(e) => set(g.key, e.target.value)} />
              </Field>
            ))}
            <Field label="Sub ketidaksesuaian bawaan" htmlFor="bt-sub" hint="Dipakai bila teks butir tidak cocok dengan aturan otomatis (kabel → Kabel tidak layak; isolasi / megger / terbakar → Potensi arus pendek; panel, terminal, grounding, lampu, breaker → Instalasi listrik tidak layak) dan tidak diatur khusus">
              <select id="bt-sub" className="input" value={cur.obyek_detil_default} onChange={(e) => set('obyek_detil_default', e.target.value)}>
                {!info.data.sub_options.some((o) => String(o.id) === cur.obyek_detil_default) && cur.obyek_detil_default && (
                  <option value={cur.obyek_detil_default}>{cur.obyek_detil_default}</option>
                )}
                {info.data.sub_options.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name} ({o.id})
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <h3 className="beats__h">Per site</h3>
          <p className="small muted">
            ID dari aplikasi BEATS (Form Hazard). Contoh Suaran: Lokasi Power House BC, Detail Lokasi Power House MTL CPP Suaran, Area PJA BC 2053, Area
            PJA Mitra Kerja 2131. Koordinat cadangan dipakai bila HP tidak memberi lokasi.
          </p>
          <div className="tableview__scroll">
            <table className="table table--tight beats__sites">
              <thead>
                <tr>
                  <th>Site</th>
                  {SITE_FIELDS.map((f) => (
                    <th key={f.key}>{f.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sites.map((s) => (
                  <tr key={s.code}>
                    <td className="nowrap">
                      <b>{s.name}</b>
                      <div className="small muted">{s.job_site ?? s.code}</div>
                    </td>
                    {SITE_FIELDS.map((f) => {
                      const k = `site.${s.code}.${f.key}`;
                      return (
                        <td key={f.key}>
                          <input
                            aria-label={`${f.label} ${s.name}`}
                            className={`input ${f.kind === 'text' ? '' : 'mono'}`}
                            inputMode={f.kind === 'text' ? 'text' : 'decimal'}
                            value={cur[k] ?? ''}
                            onChange={(e) => set(k, e.target.value)}
                          />
                          {f.dummy && <DummyTag on={isDummy(f.dummy, cur[k])} />}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <details className="beats__items">
            <summary>Sub ketidaksesuaian per butir cek P2H Genset (otomatis dari teks butir; {items.filter((i) => cur[`item.${i.id}`]).length} diatur khusus)</summary>
            <div className="tableview__scroll">
              <table className="table table--tight">
                <tbody>
                  {items.map((it) => (
                    <tr key={it.id}>
                      <td className="small muted nowrap">{it.section}</td>
                      <td>
                        <DangerCode code={it.danger_code} /> {it.text}
                      </td>
                      <td>
                        <select aria-label={`Sub ketidaksesuaian ${it.text}`} className="input" value={cur[`item.${it.id}`] ?? ''} onChange={(e) => set(`item.${it.id}`, e.target.value)}>
                          <option value="">Otomatis (dari teks butir)</option>
                          {info.data!.sub_options.map((o) => (
                            <option key={o.id} value={o.id}>
                              {o.name}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>

          {err && (
            <div className="banner banner--stop" role="alert">
              <Icon name="alert" size={18} />
              <div className="grow">{err}</div>
            </div>
          )}
          <div className="row">
            <button type="button" className="btn btn--primary" onClick={() => void save()} disabled={busy || !draft}>
              {busy ? 'Menyimpan…' : 'Simpan pengaturan BEATS'}
            </button>
            {draft && (
              <button type="button" className="btn btn--ghost" onClick={() => setDraft(null)}>
                Batalkan perubahan
              </button>
            )}
          </div>

          <h3 className="beats__h">Status kiriman</h3>
          <Segmented
            label="Saring status kiriman"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: 'Semua' },
              ...(['failed', 'pending', 'sent', 'skipped'] as BeatsReportStatus[]).map((s) => ({ value: s, label: `${STATUS[s].label} (${counts[s] ?? 0})` })),
            ]}
          />
          {reports.isLoading && <Spinner />}
          {reports.data && reports.data.items.length === 0 && (
            <Empty title="Belum ada temuan yang dicatat" hint="Temuan dicatat saat P2H Genset (kode A / AA) atau isian form digital yang punya temuan diverifikasi pengawas." />
          )}
          {reports.data && reports.data.items.length > 0 && (
            <ul className="beats__list">
              {reports.data.items.map((r) => (
                <li key={r.id} className="beats__row">
                  <div className="grow">
                    <div>
                      {r.level === 'A' || r.level === 'AA' ? (
                        <DangerCode code={r.level} />
                      ) : (
                        <span className={`chip chip--${r.severe ? 'stop' : 'warn'}`}>{r.level}</span>
                      )}{' '}
                      <span className="small muted">{r.source} ·</span>{' '}
                      <Link to={r.path} className="mono link">
                        <b>{r.subject}</b>
                      </Link>{' '}
                      · {r.site_name} ·{' '}
                      <span className="muted small">
                        {shortDate(r.record_date)}
                        {r.shift ? ` Shift ${r.shift === 1 ? 'I' : 'II'}` : ''}
                      </span>
                    </div>
                    <div className="small">
                      {r.section_title}: {r.item_no ? `${r.item_no}. ` : ''}
                      {r.item_text}
                    </div>
                    <div className="small muted">
                      {r.status === 'sent' && r.sent_at ? `Terkirim ${dateTime(r.sent_at)}${r.hazard_ref ? ` · No. BEATS ${r.hazard_ref}` : ''}` : null}
                      {r.status === 'pending' && r.attempts > 0 ? `Dicoba ulang ${dateTime(r.next_try_at)} · ` : null}
                      {r.last_error && r.status !== 'sent' ? r.last_error : null}
                    </div>
                  </div>
                  <span className={`chip chip--${STATUS[r.status].tone}`}>{STATUS[r.status].label}</span>
                  <div className="row beats__acts">
                    <button type="button" className="btn btn--sm btn--ghost" onClick={() => void openPreview(r.id)}>
                      <Icon name="eye" size={14} /> Isi kiriman
                    </button>
                    {r.status !== 'sent' && (
                      <button type="button" className="btn btn--sm btn--ghost" onClick={() => void send(r.id)} disabled={sending === r.id || !info.data!.active}>
                        <Icon name="send" size={14} /> {sending === r.id ? 'Mengirim…' : 'Kirim sekarang'}
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <Sheet open={!!preview} onClose={() => setPreview(null)} title="Isi kiriman ke BEATS" wide>
        {!preview?.data && <Spinner />}
        {preview?.data && (
          <div className="stack">
            {preview.data.missing.length > 0 && (
              <div className="banner banner--stop">
                <Icon name="alert" size={18} />
                <div className="grow">Belum lengkap: {preview.data.missing.join(', ')}. Laporan ini tidak akan dikirim sebelum dilengkapi.</div>
              </div>
            )}
            {!preview.data.verified && (
              <div className="banner banner--warn">
                <Icon name="alert" size={18} />
                <div className="grow">P2H ini tidak lagi terverifikasi pengawas, jadi tidak dikirim.</div>
              </div>
            )}
            <pre className="beats__json">{JSON.stringify(preview.data.payload, null, 2)}</pre>
          </div>
        )}
      </Sheet>
    </section>
  );
}
