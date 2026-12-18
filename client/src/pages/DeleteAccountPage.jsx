import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { apiFetch } from '../api';
import { useAuth } from '../contexts/AuthContext';
import { translations } from '../i18n/translations';
import { HelpPageShell, HELP_INPUT, HELP_LABEL, HELP_MAIN_BTN, HELP_LINK, HELP_ERROR } from '../components/site/HelpPageShell';

// Delete your account without the app (founder, Dec 2026 — Google Play needs
// a public web page for this). Without a link: how to do it in the app, plus
// "email me a link". With ?token=… from that email: are you sure? → deleted.
// Server: /api/account-deletion (request · check · confirm).
const post = (path, body) => apiFetch(path, {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
});

export default function DeleteAccountPage() {
  const navigate = useNavigate();
  const { language, user, logout } = useAuth();
  const t = translations[language]?.deleteAccount || translations.en.deleteAccount;
  const [params, setParams] = useSearchParams();
  const token = params.get('token');
  const [view, setView] = useState(token ? 'checking' : 'start'); // start · sent · checking · confirm · invalid · done
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) return undefined;
    let alive = true;
    post('/api/account-deletion/check', { token })
      .then(r => (r.ok ? r.json() : { valid: false }))
      .then(d => { if (alive) setView(d.valid ? 'confirm' : 'invalid'); })
      .catch(() => { if (alive) setView('invalid'); });
    return () => { alive = false; };
  }, [token]);

  async function requestLink(e) {
    e.preventDefault();
    setError(''); setBusy(true);
    try {
      const res = await post('/api/account-deletion/request', { email: email.trim() });
      if (!res.ok) { setError(t.generic); return; }
      setView('sent');
    } catch { setError(t.generic); } finally { setBusy(false); }
  }

  async function confirmDelete() {
    setError(''); setBusy(true);
    try {
      const res = await post('/api/account-deletion/confirm', { token });
      if (res.status === 404) { setView('invalid'); return; }
      if (!res.ok) { setError(t.generic); return; }
      if (user) { try { await logout?.(); } catch { /* already gone */ } }
      setView('done');
    } catch { setError(t.generic); } finally { setBusy(false); }
  }

  function startOver() {
    setParams({}, { replace: true });
    setError('');
    setView('start');
  }

  if (view === 'checking') {
    return <HelpPageShell backTo={null}><p className="mt-16 text-center text-[15px] text-slt" role="status">{t.checking}</p></HelpPageShell>;
  }

  if (view === 'sent' || view === 'done') {
    const done = view === 'done';
    return (
      <HelpPageShell tone="mint" backTo={null}>
        <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center" role="status" data-testid={`delete-${view}`}>
          <h1 className="text-[24px] font-extrabold leading-tight tracking-[-0.02em]">{done ? t.doneTitle : t.sentTitle}</h1>
          <p className="text-[15px] leading-relaxed text-[#1C3B33]">{done ? t.doneLine : t.sentBody(email.trim())}</p>
        </div>
        <button type="button" onClick={() => navigate('/')} className={HELP_MAIN_BTN}>{t.home}</button>
      </HelpPageShell>
    );
  }

  if (view === 'confirm' || view === 'invalid') {
    const confirm = view === 'confirm';
    return (
      <HelpPageShell backTo={null}>
        <div className="mt-10 flex flex-col items-center gap-2.5 text-center" data-testid={`delete-${view}`}>
          <span className="flex h-16 w-16 items-center justify-center rounded-[20px] bg-coral text-inkblock" aria-hidden="true">
            <Trash2 size={30} strokeWidth={2} />
          </span>
          <h1 className="mt-1 text-[24px] font-extrabold leading-tight tracking-[-0.02em]">{confirm ? t.confirmTitle : t.invalidTitle}</h1>
          <p className="text-[15px] leading-relaxed text-slt">{confirm ? t.confirmLine : t.invalidLine}</p>
        </div>
        {error && <p className={`mt-5 ${HELP_ERROR}`} role="alert">{error}</p>}
        {confirm ? (
          <>
            <button type="button" onClick={confirmDelete} disabled={busy} className="mt-8 flex min-h-[52px] w-full items-center justify-center rounded-2xl bg-inkblock text-[15px] font-bold text-white disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2" data-testid="delete-confirm-btn">
              {busy ? t.deleting : t.confirmBtn}
            </button>
            <button type="button" onClick={() => navigate('/')} className={HELP_LINK}>{t.keep}</button>
          </>
        ) : (
          <button type="button" onClick={startOver} className={`mt-8 ${HELP_MAIN_BTN}`}>{t.newLink}</button>
        )}
      </HelpPageShell>
    );
  }

  return (
    <HelpPageShell backTo="/" backLabel={t.back}>
      <div className="mt-5 flex flex-col items-center gap-2.5 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-[20px] bg-coral text-inkblock" aria-hidden="true">
          <Trash2 size={30} strokeWidth={2} />
        </span>
        <h1 className="mt-1 text-[24px] font-extrabold leading-tight tracking-[-0.02em]">{t.title}</h1>
        <p className="text-[15px] leading-relaxed text-slt">{t.sub}</p>
      </div>

      <section className="mt-7 rounded-[18px] bg-dark-400 p-4" data-testid="delete-in-app">
        <h2 className="text-[16px] font-extrabold">{t.inAppTitle}</h2>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-[15px] leading-relaxed text-slt">
          {t.inAppSteps.map(s => <li key={s}>{s}</li>)}
        </ol>
      </section>

      <section className="mt-4 rounded-[18px] bg-dark-400 p-4">
        <h2 className="text-[16px] font-extrabold">{t.noAppTitle}</h2>
        <p className="mt-1 text-[15px] leading-relaxed text-slt">{t.noAppLine}</p>
        <form onSubmit={requestLink} className="mt-4 space-y-3">
          <div>
            <label htmlFor="delete-email" className={HELP_LABEL}>{t.emailLabel}</label>
            <input id="delete-email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder={t.emailPlaceholder} required autoComplete="email" className={`${HELP_INPUT} bg-dark-900`} />
          </div>
          {error && <p className={HELP_ERROR} role="alert">{error}</p>}
          <button type="submit" disabled={busy} className={HELP_MAIN_BTN} data-testid="delete-send">{busy ? t.sending : t.send}</button>
        </form>
      </section>

      <section className="mt-4 px-1">
        <h2 className="text-[16px] font-extrabold">{t.whatTitle}</h2>
        <p className="mt-1 text-[14px] leading-relaxed text-slt">{t.whatLine}</p>
      </section>
    </HelpPageShell>
  );
}
