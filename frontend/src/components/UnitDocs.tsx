import { Icon } from './Icon';
import { docStatus, mediumDate } from '../lib/format';
import type { Unit } from '../lib/types';

/** Hanya tautan http / https yang dibuka (data lama atau salah ketik tidak menjadi tautan berbahaya). */
const safe = (u?: string | null) => (u && /^https?:\/\//i.test(u.trim()) ? u.trim() : null);

/**
 * Surat genset (SKO / SLO) berupa PDF di Google Drive: tombol yang membuka PDF di tab baru, ditambah status masa berlakunya
 * (masih berlaku / perlu pembaruan 3 bulan terakhir / expired) dari tanggal "berlaku sampai" di data unit.
 * Status SKO hanya tampil bila tautan PDF SKO-nya ada (tanggalnya dibaca dari surat itu); tanggal SKO lama dari impor
 * PMMR tanpa surat tidak dipakai karena bisa keliru.
 * Tidak tampil bila genset itu belum punya tautan sama sekali (kecuali `showEmpty`).
 */
export function UnitDocs({ unit, showEmpty = false }: { unit: Pick<Unit, 'sko_url' | 'slo_url' | 'sko_expiry' | 'slo_expiry'>; showEmpty?: boolean }) {
  const docs = [
    { key: 'sko', label: 'SKO', url: safe(unit.sko_url), expiry: unit.sko_url ? unit.sko_expiry : null },
    { key: 'slo', label: 'SLO', url: safe(unit.slo_url), expiry: unit.slo_expiry },
  ].map((d) => ({ ...d, status: docStatus(d.expiry) }));
  const any = docs.some((d) => d.url || d.status);
  if (!any && !showEmpty) return null;
  return (
    <div className="udocs" aria-label="Surat genset">
      <span className="udocs__label">
        <Icon name="file" size={16} /> Surat genset
      </span>
      {docs.map((d) => (
        <span key={d.key} className="udocs__doc">
          {d.url ? (
            <a className="btn btn--sm btn--ghost" href={d.url} target="_blank" rel="noopener noreferrer" title={`Buka PDF ${d.label} di tab baru`}>
              {d.label} <Icon name="external" size={14} />
            </a>
          ) : (
            <span className="udocs__none small muted">{d.label} belum ada</span>
          )}
          {d.status && d.expiry && (
            <span className={`chip chip--${d.status.kind === 'ok' ? 'ok' : d.status.kind === 'renew' ? 'warn' : 'stop'}`} title={`${d.label} berlaku sampai ${mediumDate(d.expiry)}`}>
              {d.label} {d.status.label}:{' '}
              {d.status.kind === 'expired'
                ? `sejak ${mediumDate(d.expiry)}`
                : d.status.kind === 'renew'
                  ? `habis ${mediumDate(d.expiry)} (sisa ${d.status.daysLeft} hari)`
                  : `s.d. ${mediumDate(d.expiry)}`}
            </span>
          )}
        </span>
      ))}
    </div>
  );
}
