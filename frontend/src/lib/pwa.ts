// Pendaftaran service worker + pembaruan aplikasi otomatis.
// Versi baru diunduh di latar, lalu halaman dimuat ulang sendiri begitu aman: tidak ada form yang sedang diisi,
// jendela yang terbuka, atau kolom yang sedang diketik. Selama belum aman, banner "Muat ulang" tetap tampil.
import { registerSW } from 'virtual:pwa-register';

let needRefresh = false;
let offlineReady = false;
const listeners = new Set<() => void>();
let update: ((reload?: boolean) => Promise<void>) | null = null;
/** tab lain sudah mengaktifkan versi baru: tab ini tinggal dimuat ulang */
let activated = false;
let applying = false;

export const swState = () => ({ needRefresh, offlineReady });
export const onSwChange = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};
const emit = () => listeners.forEach((l) => l());

const UPDATED_KEY = 'p2h.updatedAt';
const RETRY_MS = 60_000; // jarak minimal antar muat ulang otomatis, supaya tidak pernah berputar terus
const session = {
  get: () => {
    try {
      return Number(sessionStorage.getItem(UPDATED_KEY)) || 0;
    } catch {
      return 0;
    }
  },
  set: () => {
    try {
      sessionStorage.setItem(UPDATED_KEY, String(Date.now()));
    } catch {
      /* penyimpanan diblokir */
    }
  },
};
/** Halaman ini baru saja dimuat ulang karena ada versi baru? */
export const justUpdated = () => Date.now() - session.get() < 15_000;

/** Halaman berisi isian yang belum tersimpan di server. */
const EDIT_PATH = /\/(baru|ubah|kelola)\/?$|^\/(admin|bulanan|akun)(\/|$)/;

/** Memuat ulang sekarang bisa menghilangkan pekerjaan orang? */
function isBusy(): boolean {
  if (EDIT_PATH.test(location.pathname)) return true;
  if (document.querySelector('[role="dialog"]')) return true;
  if (location.pathname === '/login' && [...document.querySelectorAll('input')].some((i) => i.value)) return true;
  const el = document.activeElement;
  return el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement;
}

function tryApply() {
  if (!needRefresh || applying || isBusy() || Date.now() - session.get() < RETRY_MS) return;
  applySwUpdate();
}

export function initPwa() {
  if (!('serviceWorker' in navigator)) return;
  update = registerSW({
    immediate: true,
    onNeedRefresh() {
      needRefresh = true;
      emit();
      tryApply();
    },
    onOfflineReady() {
      offlineReady = true;
      emit();
    },
    // versi baru sudah aktif. Bila yang mengaktifkan tab lain dan di sini ada isian, tunggu sampai selesai
    onNeedReload() {
      activated = true;
      if (applying) reload();
      else tryApply();
    },
    onRegisteredSW(_url, reg) {
      if (!reg) return;
      let last = Date.now();
      const check = () => {
        if (Date.now() - last < 60_000 || !navigator.onLine) return;
        last = Date.now();
        void reg.update().catch(() => undefined);
      };
      // cek versi baru tiap 10 menit, dan setiap aplikasi dibuka lagi dari latar
      window.setInterval(check, 10 * 60_000);
      document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && check());
    },
  });
  // menunggu saat yang aman (mis. keluar dari form); layar mati / pindah aplikasi juga saat yang baik
  window.setInterval(tryApply, 3000);
  document.addEventListener('visibilitychange', tryApply);
}

function reload() {
  session.set();
  window.location.reload();
}

export function applySwUpdate() {
  if (activated) {
    reload();
    return;
  }
  applying = true;
  void update?.(true);
  // service worker tidak merespons: boleh dicoba lagi nanti
  window.setTimeout(() => {
    applying = false;
  }, 10_000);
}
