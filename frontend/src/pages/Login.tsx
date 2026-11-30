import { useState, type FormEvent } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { BrandLockup, Field, MtlMark } from '../components/ui';
import { ApiError } from '../lib/api';
import { useAuth } from '../lib/auth';

export default function LoginPage() {
  const { user, login, loading } = useAuth();
  const loc = useLocation();
  const [nrp, setNrp] = useState('');
  const [pw, setPw] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  if (!loading && user) {
    const from = (loc.state as { from?: string } | null)?.from;
    return <Navigate to={from && from !== '/login' ? from : '/'} replace />;
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setErr(null);
    try {
      await login(nrp.trim(), pw);
    } catch (e2) {
      setErr(e2 instanceof ApiError ? e2.message : 'Tidak bisa masuk. Coba lagi.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login">
      <aside className="login__art" aria-hidden="false">
        <svg className="login__art-bg" viewBox="0 0 600 820" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
          <defs>
            <radialGradient id="loginGlow" cx="30%" cy="22%" r="60%">
              <stop offset="0%" stopColor="#6fcb45" stopOpacity=".34" />
              <stop offset="55%" stopColor="#4fb127" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="loginGlow2" cx="92%" cy="96%" r="55%">
              <stop offset="0%" stopColor="#2e7d17" stopOpacity=".40" />
              <stop offset="60%" stopColor="#2e7d17" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="loginSweep" x1="0" y1="1" x2="1" y2="0">
              <stop offset="0%" stopColor="#2e7d17" />
              <stop offset="55%" stopColor="#4fb127" />
              <stop offset="100%" stopColor="#9be86f" />
            </linearGradient>
            <pattern id="loginDots" width="30" height="30" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1.3" fill="#f0f2e8" opacity=".055" />
            </pattern>
            <filter id="loginBlur" x="-60%" y="-60%" width="220%" height="220%">
              <feGaussianBlur stdDeviation="7" />
            </filter>
          </defs>
          <rect width="600" height="820" fill="url(#loginGlow2)" />
          <rect width="600" height="820" fill="url(#loginDots)" />
          <rect width="600" height="820" fill="url(#loginGlow)" />
          {/* motif radar — pusat di sudut kanan-bawah */}
          <g fill="none" transform="translate(600 820)">
            <circle r="470" stroke="#f0f2e8" strokeWidth="1" opacity=".07" />
            <circle r="352" stroke="#4fb127" strokeWidth="1.5" opacity=".18" strokeDasharray="2 14" />
            <circle r="250" stroke="#4fb127" strokeWidth="1.5" opacity=".32" />
            {/* cincin aksen bergradien + ujung bercahaya */}
            <path d="M-158 0A158 158 0 0 1 -111.7 -111.7" stroke="url(#loginSweep)" strokeWidth="7" strokeLinecap="round" opacity=".35" filter="url(#loginBlur)" />
            <path d="M-158 0A158 158 0 0 1 -111.7 -111.7" stroke="url(#loginSweep)" strokeWidth="6.5" strokeLinecap="round" />
            <circle cx="-111.7" cy="-111.7" r="9" fill="#9be86f" filter="url(#loginBlur)" opacity=".9" />
            <circle cx="-111.7" cy="-111.7" r="4.5" fill="#eaffe0" />
          </g>
          <g fill="#6fcb45">
            <circle cx="600" cy="628" r="4.5" />
            <circle cx="420" cy="820" r="4.5" />
            <circle cx="372" cy="560" r="3" opacity=".6" />
          </g>
        </svg>
        <div className="login__brand">
          <BrandLockup reversed height={38} />
          <span className="login__x" aria-hidden="true" />
          <MtlMark height={34} />
        </div>
        <div className="login__title">
          <div className="login__status">
            <span className="login__dot" aria-hidden="true" />
            Pemeriksaan harian · 5 site aktif
          </div>
          <h1>
            P2H
            <br />
            <span className="login__title-accent">FIXED PLANT</span>
          </h1>
          <p>Isi P2H dari HP, pantau semua unit fixed plant di Binungan, Suaran, Gurimbang, Lati, dan Sambarata dalam satu layar.</p>
        </div>
        <div className="login__sign">Sistem pelaporan harian · Berau Coal × MTL</div>
      </aside>

      <main className="login__panel">
        <form className="login__form" onSubmit={submit} noValidate>
          <div className="eyebrow">Masuk</div>
          <h2 className="login__h">Selamat datang</h2>
          <p className="muted">Pakai No SID dan password dari admin.</p>

          {err && (
            <div className="banner banner--stop" role="alert">
              <Icon name="alert" size={18} />
              <div className="grow">{err}</div>
            </div>
          )}

          <Field label="No SID" htmlFor="nrp">
            <input
              id="nrp"
              className="input"
              name="username"
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              value={nrp}
              onChange={(e) => setNrp(e.target.value)}
              required
              autoFocus
            />
          </Field>
          <Field label="Password" htmlFor="pw">
            <div className="input-wrap">
              <input
                id="pw"
                className="input"
                name="password"
                type={show ? 'text' : 'password'}
                autoComplete="current-password"
                value={pw}
                onChange={(e) => setPw(e.target.value)}
                required
              />
              <button type="button" className="input-wrap__btn" onClick={() => setShow((v) => !v)} aria-label={show ? 'Sembunyikan password' : 'Tampilkan password'}>
                <Icon name={show ? 'eyeOff' : 'eye'} size={20} />
              </button>
            </div>
          </Field>

          <button type="submit" className="btn btn--primary btn--lg btn--block" disabled={busy || !nrp.trim() || !pw}>
            {busy ? 'Memeriksa…' : 'Masuk'}
          </button>
          <p className="small muted login__help">Lupa password atau belum punya akun? Hubungi admin P2H di site Anda.</p>
        </form>
        <footer className="login__foot tiny muted">PT Berau Coal · Mutiara Tanjung Lestari</footer>
      </main>
    </div>
  );
}
