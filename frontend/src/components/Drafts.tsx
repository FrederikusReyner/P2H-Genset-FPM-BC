import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { removeDraft, useDraftList, type DraftInfo } from '../lib/draft';
import { ago, dateTime } from '../lib/format';
import { Icon } from './Icon';
import { Confirm } from './ui';

/** Pilihan saat objek yang dibuka punya draft. Bagian form di bawahnya disembunyikan (CSS) sampai dipilih. */
export function DraftAsk({ draft, onResume, onDiscard }: { draft: DraftInfo & { saved_at: number }; onResume: () => void; onDiscard: () => void }) {
  return (
    <section className="fcard draftask" role="alert">
      <h2 className="h2">Ada isian yang belum selesai</h2>
      <p>
        <b className="mono">{draft.title}</b> · {draft.when}
        <br />
        {draft.done}/{draft.total} butir sudah diisi, tersimpan {ago(new Date(draft.saved_at))}.
      </p>
      <div className="row">
        <button type="button" className="btn btn--primary" onClick={onResume}>
          <Icon name="pencil" size={18} /> Lanjutkan
        </button>
        <button type="button" className="btn btn--ghost" onClick={onDiscard}>
          Hapus dan mulai baru
        </button>
      </div>
    </section>
  );
}

/** Keterangan kecil di atas form: kapan draft terakhir tersimpan. */
export function DraftStatus({ savedAt, failed }: { savedAt: number | null; failed: boolean }) {
  if (failed)
    return (
      <div className="banner banner--warn" role="status">
        <Icon name="alert" size={18} />
        <div className="grow">Draft tidak bisa disimpan di HP ini. Selesaikan dan kirim sebelum menutup halaman.</div>
      </div>
    );
  if (!savedAt) return null;
  return (
    <p className="small muted" role="status">
      Draft tersimpan di HP ini · {dateTime(new Date(savedAt))}
    </p>
  );
}

/** Daftar isian yang belum selesai di HP ini. */
export function DraftList({ prefix = '' }: { prefix?: string }) {
  const { user } = useAuth();
  const items = useDraftList(user?.id, prefix);
  const [del, setDel] = useState<string | null>(null);
  if (!items.length || !user) return null;
  return (
    <section className="card fcard drafts">
      <h2 className="h2">Belum selesai diisi</h2>
      <ul className="drafts__list">
        {items.map((d) => (
          <li key={d.key} className="drafts__row">
            <div className="grow">
              <b>{d.title}</b>
              <div className="small muted">
                {d.form} · {d.when} · {d.done}/{d.total} butir · tersimpan {ago(new Date(d.saved_at))}
              </div>
            </div>
            <Link to={d.path} className="btn btn--sm btn--primary">
              Lanjutkan
            </Link>
            <button type="button" className="iconbtn" aria-label={`Hapus draft ${d.title}`} onClick={() => setDel(d.key)}>
              <Icon name="trash" size={16} />
            </button>
          </li>
        ))}
      </ul>
      <Confirm
        open={!!del}
        danger
        title="Hapus draft ini?"
        confirmLabel="Hapus"
        onClose={() => setDel(null)}
        onConfirm={() => {
          if (del) void removeDraft(user.id, del);
          setDel(null);
        }}
        body="Isian dan foto yang belum dikirim akan hilang dari HP ini."
      />
    </section>
  );
}
