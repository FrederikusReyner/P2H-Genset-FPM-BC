// Draft isian yang belum selesai, disimpan otomatis di HP (IndexedDB) selama form diisi.
// Form baru tetap mulai kosong (revisi 20 Okt 2026): draft tidak pernah mengisi form sendiri,
// teknisi memilih "Lanjutkan" atau "Mulai baru". Draft terpisah per akun dan per objek / unit.
import { createStore, del, entries, get, set } from 'idb-keyval';
import { useCallback, useEffect, useRef, useState } from 'react';

// foto dipisah dari isian: isian ditulis tiap ada ketikan, foto hanya bila fotonya berubah
const store = createStore('p2h-draft', 'isian');
const photoStore = createStore('p2h-draft-foto', 'foto');
const MAX_AGE_MS = 31 * 86400_000; // sama dengan batas tanggal mundur form
const SAVE_DELAY_MS = 600;

export type DraftPhotos = Record<number, string[]>;
export interface DraftInfo {
  /** nama objek / unit, mis. "Suaran - BMO 1" */
  title: string;
  /** nama form, mis. "Grounding" */
  form: string;
  /** halaman untuk melanjutkan */
  path: string;
  /** tanggal pemeriksaan (dan shift) yang sedang diisi */
  when: string;
  done: number;
  total: number;
}
export interface Draft<T> extends DraftInfo {
  data: T;
  saved_at: number;
}
/** isi yang akan disimpan; null = belum ada yang layak disimpan */
export type DraftValue<T> = DraftInfo & { data: T; photos: DraftPhotos };

const keyOf = (uid: number, key: string) => `${uid}|${key}`;

type Listener = () => void;
const listeners = new Set<Listener>();
const changed = () => listeners.forEach((l) => l());

// semua tulis / hapus antre berurutan, supaya simpan yang terlambat tidak menghidupkan lagi draft yang sudah dihapus
let chain: Promise<unknown> = Promise.resolve();
const queue = <R,>(fn: () => Promise<R>): Promise<R> => {
  const p = chain.then(fn, fn);
  chain = p.catch(() => undefined);
  return p;
};

export const removeDraft = (uid: number, key: string) =>
  queue(async () => {
    await del(keyOf(uid, key), store);
    await del(keyOf(uid, key), photoStore);
  })
    .catch(() => undefined)
    .then(changed);

async function loadDraft<T>(uid: number, key: string): Promise<{ draft: Draft<T>; photos: DraftPhotos } | null> {
  try {
    const draft = await get<Draft<T>>(keyOf(uid, key), store);
    if (!draft) return null;
    if (Date.now() - draft.saved_at > MAX_AGE_MS) {
      await removeDraft(uid, key);
      return null;
    }
    return { draft, photos: (await get<DraftPhotos>(keyOf(uid, key), photoStore)) ?? {} };
  } catch {
    return null; // penyimpanan diblokir
  }
}

/** Draft milik akun ini, terbaru dulu. prefix: mis. "form:grounding:" atau "p2h:" ('' = semua). */
export function useDraftList(uid: number | undefined, prefix: string) {
  const [items, setItems] = useState<(Draft<unknown> & { key: string })[]>([]);
  useEffect(() => {
    if (uid == null) return undefined;
    let alive = true;
    const load = () =>
      entries<string, Draft<unknown>>(store)
        .then((all) => {
          const mine = all.filter(([k, d]) => k.startsWith(keyOf(uid, prefix)) && Date.now() - d.saved_at <= MAX_AGE_MS);
          if (alive) setItems(mine.map(([k, d]) => ({ ...d, key: k.slice(`${uid}|`.length) })).sort((a, b) => b.saved_at - a.saved_at));
        })
        .catch(() => undefined);
    void load();
    listeners.add(load);
    return () => {
      alive = false;
      listeners.delete(load);
    };
  }, [uid, prefix]);
  return items;
}

/**
 * Simpan otomatis + tawaran melanjutkan untuk satu form.
 * key null = belum memilih objek (atau sedang mengubah isian lama): tidak ada draft.
 * autoResume: dibuka dari tombol "Lanjutkan", jadi tidak ditanya lagi.
 */
export function useDraft<T>(uid: number | undefined, key: string | null, value: DraftValue<T> | null, apply: (data: T, photos: DraftPhotos) => void, autoResume = false) {
  const [readyKey, setReadyKey] = useState<string | null>(null);
  const [found, setFound] = useState<{ key: string; draft: Draft<T>; photos: DraftPhotos } | null>(null);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const applyRef = useRef(apply);
  applyRef.current = apply;
  const auto = useRef(autoResume);

  const pending = useRef<{ key: string; value: DraftValue<T> } | null>(null);
  const lastPhotos = useRef<{ key: string; photos: DraftPhotos } | null>(null);
  const closed = useRef(false); // sudah terkirim / dibuang: jangan simpan lagi

  const take = useCallback((f: { key: string; draft: Draft<T>; photos: DraftPhotos }) => {
    applyRef.current(f.draft.data, f.photos);
    setFound(null);
    setSavedAt(f.draft.saved_at);
    setReadyKey(f.key);
  }, []);

  const flush = useCallback(() => {
    const p = pending.current;
    pending.current = null;
    if (!p || uid == null || closed.current) return;
    const { photos, ...rest } = p.value;
    const id = keyOf(uid, p.key);
    const old = lastPhotos.current?.key === p.key ? lastPhotos.current.photos : null;
    const same = !!old && Object.keys(old).length === Object.keys(photos).length && Object.entries(photos).every(([k, v]) => old[Number(k)] === v);
    const now = Date.now();
    void queue(async () => {
      if (!same) await set(id, photos, photoStore);
      await set(id, { ...rest, saved_at: now }, store);
    }).then(
      () => {
        lastPhotos.current = { key: p.key, photos };
        setFailed(false);
        setSavedAt(now);
        changed();
      },
      () => setFailed(true),
    );
  }, [uid]);

  useEffect(() => {
    setFound(null);
    setSavedAt(null);
    if (!key || uid == null) return undefined;
    let alive = true;
    closed.current = false;
    void loadDraft<T>(uid, key).then((r) => {
      if (!alive) return;
      if (!r) setReadyKey(key);
      else if (auto.current) take({ key, ...r });
      else setFound({ key, ...r });
      auto.current = false;
    });
    return () => {
      alive = false;
      flush(); // ganti objek: ketikan terakhir objek sebelumnya ikut tersimpan
      setReadyKey(null); // objek berikutnya (atau yang sama dipilih lagi) menunggu draftnya diperiksa dulu
    };
  }, [uid, key, take, flush]);

  // simpan sebentar setelah berhenti mengetik
  useEffect(() => {
    if (!key || readyKey !== key || !value || closed.current) return undefined;
    pending.current = { key, value };
    const t = window.setTimeout(flush, SAVE_DELAY_MS);
    return () => window.clearTimeout(t);
  }, [key, readyKey, value, flush]);

  // layar mati, pindah aplikasi, membuka kamera, atau pindah menu: simpan saat itu juga
  useEffect(() => {
    const onHide = () => document.visibilityState === 'hidden' && flush();
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', flush);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', flush);
      flush();
    };
  }, [flush]);

  /** Hapus draft (terkirim, atau isiannya dibawa ke objek lain). */
  const clear = useCallback(() => {
    closed.current = true;
    pending.current = null;
    lastPhotos.current = null;
    setSavedAt(null);
    if (uid != null && key) void removeDraft(uid, key);
  }, [uid, key]);

  return {
    /** draft yang menunggu pilihan Lanjutkan / Mulai baru */
    found: found && found.key === key ? found.draft : null,
    resume: () => found && take(found),
    discard: () => {
      if (!found || uid == null) return;
      void removeDraft(uid, found.key);
      setFound(null);
      setReadyKey(found.key);
    },
    clear,
    savedAt,
    failed,
  };
}
