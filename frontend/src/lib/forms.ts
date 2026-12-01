// Form digital serbaguna (tools, arus motor, safety device, metal catcher, panel, ...)
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { IconName } from '../components/Icon';
import { api, qs } from './api';
import { loadSnapshot } from './cache';
import { withSnapshot } from './hooks';
import type { FormFinding, FormItem, FormOverview, FormRecordListItem, FormResult, FormSection, FormSeverity, FormStats, FormTypeSummary, ToolAttrs } from './types';

export const FORM_PHOTO_BASE = '/api/forms/photos';

/** Kode P2H Genset di daftar hak akses form. */
export const GENSET_CODE = 'p2h_genset';
/** Boleh membuka form ini? Admin selalu boleh; form_access kosong = semua form. */
export const canUseForm = (u: { role: string; form_access?: string[] | null } | null | undefined, code: string) =>
  !!u && (u.role === 'admin' || !u.form_access || u.form_access.includes(code));
export const formPath = (code: string, rest = '') => `/f/${code}${rest}`;

const ICONS = new Set<IconName>(['truck', 'wrench', 'bolt', 'shield', 'magnet', 'gauge', 'generator', 'list', 'flag', 'table', 'ground', 'scale', 'transformer']);
export const formIcon = (name: string): IconName => (ICONS.has(name as IconName) ? (name as IconName) : 'list');

export const RESULT_TEXT: Record<FormResult, string> = { ok: 'Semua baik', finding: 'Ada temuan', stop: 'STOP' };
export const RESULT_TONE: Record<FormResult, 'ok' | 'warn' | 'stop'> = { ok: 'ok', finding: 'warn', stop: 'stop' };
export const SEVERITY_TEXT: Record<FormSeverity, string> = { stop: 'STOP', fix: 'Perbaiki', note: 'Catat' };
export const PERIOD_TEXT: Record<string, string> = { shift: 'Tiap shift', day: 'Harian', week: 'Mingguan', biweek: 'Tiap 2 minggu', month: 'Bulanan', quarter: 'Per kuartal (3 bulan)', half: 'Per semester (6 bulan)', none: 'Sesuai kebutuhan' };

export function useFormTypes() {
  return useQuery({
    queryKey: ['forms'],
    queryFn: () => withSnapshot('forms', () => api.get<{ items: FormTypeSummary[] }>('/api/forms')),
    staleTime: 20_000,
    initialData: () => loadSnapshot<{ items: FormTypeSummary[] }>('forms')?.data,
    initialDataUpdatedAt: () => loadSnapshot<unknown>('forms')?.at,
    refetchInterval: () => (document.visibilityState === 'visible' ? 60_000 : false),
  });
}

export function useFormOverview(code: string, all = false) {
  return useQuery({
    queryKey: ['form', code, all],
    // salinan terakhir disimpan di HP supaya form tetap bisa dibuka & diisi saat tanpa sinyal
    queryFn: () => (all ? api.get<FormOverview>(`/api/forms/${code}?all=1`) : withSnapshot(`form.${code}`, () => api.get<FormOverview>(`/api/forms/${code}`))),
    staleTime: 15_000,
    initialData: () => (all ? undefined : loadSnapshot<FormOverview>(`form.${code}`)?.data),
    initialDataUpdatedAt: () => (all ? undefined : loadSnapshot<unknown>(`form.${code}`)?.at),
  });
}

type Checklist = { sections: FormSection[]; last_header: Record<string, string | number> | null };

export function useFormChecklist(code: string, subjectId: number | null, all = false, enabled = true) {
  return useQuery({
    queryKey: ['form-checklist', code, subjectId, all],
    queryFn: () => {
      const get = () => api.get<Checklist>(`/api/forms/${code}/checklist${qs({ subject_id: subjectId, all: all ? 1 : undefined })}`);
      return all ? get() : withSnapshot(`form-cl.${code}.${subjectId ?? 0}`, get);
    },
    initialData: () => (all ? undefined : loadSnapshot<Checklist>(`form-cl.${code}.${subjectId ?? 0}`)?.data),
    initialDataUpdatedAt: () => (all ? undefined : loadSnapshot<unknown>(`form-cl.${code}.${subjectId ?? 0}`)?.at),
    enabled,
    staleTime: 30_000,
  });
}

export interface FormHistoryFilter {
  site_id?: number | null;
  subject_id?: number | null;
  from?: string;
  to?: string;
  result?: string;
  unverified?: boolean;
  mine?: boolean;
  q?: string;
  limit?: number;
  offset?: number;
}

export function useFormRecords(code: string, f: FormHistoryFilter) {
  return useQuery({
    queryKey: ['form-records', code, f],
    queryFn: () =>
      api.get<{ items: FormRecordListItem[]; total: number; limit: number; offset: number }>(
        `/api/forms/${code}/records${qs({ ...f, unverified: f.unverified ? 1 : undefined, mine: f.mine ? 1 : undefined })}`,
      ),
    placeholderData: keepPreviousData,
  });
}

export function useFormFindings(code: string, status: 'open' | 'closed', siteId?: number | null) {
  return useQuery({
    queryKey: ['form-findings', code, status, siteId ?? null],
    queryFn: () => api.get<{ items: FormFinding[] }>(`/api/forms/${code}/findings${qs({ status, site_id: siteId })}`),
    placeholderData: keepPreviousData,
    refetchInterval: () => (document.visibilityState === 'visible' ? 60_000 : false),
  });
}

/** "Unit LV" -> "unit LV" (singkatan tetap kapital) */
export const lowerFirst = (s: string | null | undefined) => (s ? s.charAt(0).toLowerCase() + s.slice(1) : '');

/** Angka ukur ditampilkan rapi: 12.5 -> "12,5" */
export function fmtNum(v: number | string | null | undefined): string {
  if (v === null || v === undefined || v === '') return '—';
  const n = typeof v === 'number' ? v : Number(v);
  if (!Number.isFinite(n)) return String(v);
  return n.toLocaleString('id-ID', { maximumFractionDigits: 3 });
}

/** "maks 81 A", "min 1 MOhm", "0,44 – 2 Ohm" */
export function limitText(min: number | null, max: number | null, unit: string | null): string {
  const u = unit ? ` ${unit}` : '';
  if (min != null && max != null) return `${fmtNum(min)} – ${fmtNum(max)}${u}`;
  if (max != null) return `maks ${fmtNum(max)}${u}`;
  if (min != null) return `min ${fmtNum(min)}${u}`;
  return '';
}

export function useFormStats(code: string, from: string, to: string, siteId: number | null) {
  return useQuery({
    queryKey: ['form-stats', code, from, to, siteId],
    queryFn: () => api.get<FormStats>(`/api/forms/${code}/stats${qs({ from, to, site_id: siteId })}`),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}

/* ---------- butir alat (form tools & equipment) ---------- */

export const TOOL_UNITS = ['Unit', 'Pcs', 'Set', 'Psg', 'Roll', 'Meter'];

/** "model · merek · jumlah satuan · keterangan" (sama dengan susunan di server) */
export function toolSpec(a: ToolAttrs | null): string {
  if (!a) return '';
  const qty = a.qty != null ? `${String(a.qty).replace('.', ',')} ${a.qty_unit ?? ''}`.trim() : (a.qty_unit ?? '');
  return [a.model, a.brand, qty, a.note].map((x) => (x ?? '').trim()).filter(Boolean).join(' · ');
}

const QTY_RE = /^(\d+(?:[.,]\d+)?)\s*(.*)$/;

/**
 * Data alat sebuah butir. Butir lama (sebelum ada data alat) dibaca dari keterangannya:
 * "model · merek · 1 Unit" atau "merek · 1 Pcs" (susunan daftar awal).
 */
export function toolAttrs(it: Pick<FormItem, 'spec' | 'attrs'>): ToolAttrs {
  if (it.attrs) return it.attrs;
  const out: ToolAttrs = { model: null, brand: null, qty: null, qty_unit: null, note: null };
  const parts = (it.spec ?? '').split(' · ').map((x) => x.trim()).filter(Boolean);
  const qi = parts.findIndex((p) => QTY_RE.test(p) && p.length <= 14 && /^\d+(?:[.,]\d+)?\s+[A-Za-z]+$/.test(p));
  if (qi >= 0) {
    const m = QTY_RE.exec(parts[qi])!;
    out.qty = Number(m[1].replace(',', '.'));
    out.qty_unit = m[2] || null;
    const before = parts.slice(0, qi);
    const after = parts.slice(qi + 1);
    if (before.length === 1) out.brand = before[0];
    else if (before.length > 1) {
      out.brand = before[before.length - 1];
      out.model = before.slice(0, -1).join(' · ');
    }
    if (after.length) out.note = after.join(' · ');
  } else if (parts.length) {
    out.model = parts.join(' · ');
  }
  return out;
}

/** Nomor berikutnya: nomor angka terbesar di bagian-bagian ini + 1. */
export function nextItemNo(sections: FormSection[]): string {
  let n = 0;
  for (const s of sections) for (const it of s.items) if (/^\d+$/.test((it.label ?? '').trim())) n = Math.max(n, Number(it.label));
  return String(n + 1);
}

/**
 * Baca daftar alat yang ditempel dari Excel / Word: satu baris satu alat,
 * kolom dipisah tab (salin dari Excel), titik koma, atau garis tegak:
 *   Nama peralatan | Model / Type / P/N | Merek | Jumlah | Satuan | Keterangan
 * Kolom No. di depan (angka saja) dan baris judul dilewati.
 */
export function parseToolPaste(text: string): { rows: { text: string; attrs: ToolAttrs }[]; skipped: string[] } {
  const rows: { text: string; attrs: ToolAttrs }[] = [];
  const skipped: string[] = [];
  for (const raw of text.split(/\r?\n/)) {
    if (!raw.trim()) continue;
    const sep = raw.includes('\t') ? '\t' : raw.includes(';') ? ';' : raw.includes('|') ? '|' : null;
    let cols = (sep ? raw.split(sep) : [raw]).map((c) => c.trim());
    if (cols.length > 1 && /^\d+[.)]?$/.test(cols[0])) cols = cols.slice(1);
    const [name = '', model = '', brand = '', qty = '', unit = '', note = ''] = cols;
    if (/^(no\.?|nama( peralatan| alat)?)$/i.test(name)) continue; // baris judul
    if (name.length < 2) {
      skipped.push(raw.trim());
      continue;
    }
    const q = qty.replace(',', '.').trim();
    const qn = q && Number.isFinite(Number(q)) ? Number(q) : null;
    rows.push({
      text: name.slice(0, 300),
      attrs: {
        model: model || null,
        brand: brand || null,
        qty: qn,
        qty_unit: unit || (qn == null && q ? q : null),
        note: note || null,
      },
    });
  }
  return { rows, skipped };
}
