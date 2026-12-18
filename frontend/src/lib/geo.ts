// Lokasi HP saat P2H / form diisi (koordinat laporan hazard BEATS). Tidak wajib: isian tetap bisa dikirim tanpa lokasi.
import { useEffect, useState } from 'react';

export interface GeoFix {
  lat: number;
  lng: number;
  accuracy: number | null;
  at: string;
}

export type GeoState =
  | { kind: 'off' }
  | { kind: 'waiting' }
  | { kind: 'ok'; fix: GeoFix }
  | { kind: 'denied' }
  | { kind: 'insecure' }
  | { kind: 'unsupported' }
  | { kind: 'error'; message: string };

/**
 * Pantau lokasi HP selama form terbuka dan simpan posisi terakhir yang paling akurat.
 * Browser hanya memberi lokasi di halaman HTTPS (atau localhost).
 */
export function useGeolocation(enabled: boolean): GeoState {
  const [state, setState] = useState<GeoState>({ kind: enabled ? 'waiting' : 'off' });
  useEffect(() => {
    if (!enabled) {
      setState({ kind: 'off' });
      return;
    }
    if (typeof window !== 'undefined' && !window.isSecureContext) {
      setState({ kind: 'insecure' });
      return;
    }
    if (!('geolocation' in navigator)) {
      setState({ kind: 'unsupported' });
      return;
    }
    setState({ kind: 'waiting' });
    let best: GeoFix | null = null;
    const id = navigator.geolocation.watchPosition(
      (p) => {
        const fix: GeoFix = {
          lat: p.coords.latitude,
          lng: p.coords.longitude,
          accuracy: Number.isFinite(p.coords.accuracy) ? Math.round(p.coords.accuracy * 10) / 10 : null,
          at: new Date(p.timestamp || Date.now()).toISOString(),
        };
        // pakai yang lebih akurat; posisi baru yang hampir sama akuratnya tetap dipakai supaya tidak basi
        if (!best || fix.accuracy == null || best.accuracy == null || fix.accuracy <= best.accuracy * 1.5) {
          best = fix;
          setState({ kind: 'ok', fix });
        }
      },
      (err) => {
        if (best) return; // sudah punya posisi: abaikan gangguan sesaat
        if (err.code === err.PERMISSION_DENIED) setState({ kind: 'denied' });
        else setState({ kind: 'error', message: err.code === err.TIMEOUT ? 'GPS belum menemukan posisi.' : 'Lokasi tidak tersedia.' });
      },
      { enableHighAccuracy: true, maximumAge: 60_000, timeout: 30_000 },
    );
    return () => navigator.geolocation.clearWatch(id);
  }, [enabled]);
  return state;
}

/** Keterangan singkat untuk ditampilkan di form. */
export function geoLabel(s: GeoState): { tone: 'ok' | 'muted' | 'warn'; text: string } {
  switch (s.kind) {
    case 'ok':
      return { tone: 'ok', text: `Lokasi HP tercatat${s.fix.accuracy != null ? ` (±${Math.round(s.fix.accuracy)} m)` : ''}.` };
    case 'waiting':
      return { tone: 'muted', text: 'Mencari lokasi HP…' };
    case 'denied':
      return { tone: 'warn', text: 'Izin lokasi ditolak. Isian tetap bisa dikirim, tapi laporan hazard ke BEATS memakai koordinat cadangan site.' };
    case 'insecure':
      return { tone: 'warn', text: 'Lokasi HP hanya bisa dibaca bila aplikasi dibuka lewat HTTPS. Isian tetap bisa dikirim; laporan hazard memakai koordinat cadangan site.' };
    case 'unsupported':
      return { tone: 'warn', text: 'HP / browser ini tidak memberi lokasi. Isian tetap bisa dikirim; laporan hazard memakai koordinat cadangan site.' };
    case 'error':
      return { tone: 'muted', text: `${s.message} Isian tetap bisa dikirim.` };
    default:
      return { tone: 'muted', text: '' };
  }
}
