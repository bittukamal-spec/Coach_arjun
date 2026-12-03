import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { apiFetch } from '../../api';
import { checkApplication } from '../../utils/pilotInvite';
import InstallSheet from './InstallSheet';
import useInstallPrompt from '../../hooks/useInstallPrompt';
import { isInstalledApp } from '../../hooks/useLaunchHold';

// The short free-pilot application (founder, Dec 2026): name, email, age,
// sport. Used in the website pop-up (ApplySheet) and on the sign-up page.
const INPUT =
  'w-full min-h-[52px] rounded-2xl bg-dark-900 px-4 text-[15px] text-ink placeholder:text-slt focus:outline-none focus:ring-2 focus:ring-brand-500';
const LABEL = 'mb-1.5 block text-left text-[12.5px] font-bold text-slt';

export default function ApplyForm({ t, installT, onDone, inputClass = INPUT, autoFocus = false }) {
  const [installPrompt, clearInstallPrompt] = useInstallPrompt();
  const [showInstall, setShowInstall] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', age: '', sport: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const tooYoung = form.age !== '' && Number(form.age) > 0 && Number(form.age) < 13;

  async function submit(e) {
    e.preventDefault();
    setError('');
    const problem = checkApplication(form);
    if (problem === 'young') { setError(t.ageTooYoung); return; }
    if (problem) { setError(t.error); return; }
    setBusy(true);
    try {
      const res = await apiFetch('/api/pilot/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, age: Number(form.age) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setError(data.error || t.error); return; }
      setDone(true);
    } catch {
      setError(t.error);
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="text-center" data-testid="apply-done" role="status">
        <CheckCircle2 size={44} className="mx-auto text-brand-500" aria-hidden="true" />
        <h3 className="mt-2 text-[22px] font-extrabold tracking-[-0.02em]">{t.doneTitle}</h3>
        <p className="mt-1.5 text-[15px] leading-snug text-slt">{t.doneText}</p>
        {/* Get the app ready while they wait for the invite (founder, Dec 2026). */}
        {installT && !isInstalledApp() && (
          <button type="button" onClick={() => setShowInstall(true)} className="mt-5 flex min-h-[56px] w-full items-center justify-center rounded-[18px] bg-sun text-[16px] font-extrabold text-inkblock focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2" data-testid="apply-install">
            {installT.afterApply.button}
          </button>
        )}
        {showInstall && (
          <InstallSheet
            t={{ ...installT, ...installT.afterApply }}
            installPrompt={installPrompt}
            onInstalled={clearInstallPrompt}
            onContinue={() => setShowInstall(false)}
            onClose={() => setShowInstall(false)}
          />
        )}
        {onDone && (
          <button type="button" onClick={onDone} className="mt-3 flex min-h-[56px] w-full items-center justify-center rounded-[18px] bg-brand-500 text-[16px] font-extrabold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2">
            {t.doneClose}
          </button>
        )}
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-3.5" data-testid="apply-form" noValidate>
      <div>
        <label htmlFor="apply-name" className={LABEL}>{t.nameLabel}</label>
        <input id="apply-name" type="text" value={form.name} onChange={set('name')} placeholder={t.namePlaceholder} autoComplete="name" maxLength={60} required autoFocus={autoFocus} className={inputClass} />
      </div>
      <div>
        <label htmlFor="apply-email" className={LABEL}>{t.emailLabel}</label>
        <input id="apply-email" type="email" value={form.email} onChange={set('email')} placeholder={t.emailPlaceholder} autoComplete="email" maxLength={120} required className={inputClass} />
        <p className="mt-1 text-left text-[12.5px] text-slt">{t.emailHint}</p>
      </div>
      <div className="grid grid-cols-[96px_1fr] gap-3">
        <div>
          <label htmlFor="apply-age" className={LABEL}>{t.ageLabel}</label>
          <input id="apply-age" type="number" inputMode="numeric" min={13} max={60} value={form.age} onChange={set('age')} placeholder={t.agePlaceholder} required className={inputClass} />
        </div>
        <div>
          <label htmlFor="apply-sport" className={LABEL}>{t.sportLabel}</label>
          <input id="apply-sport" type="text" list="apply-sports" value={form.sport} onChange={set('sport')} placeholder={t.sportPlaceholder} maxLength={40} required className={inputClass} />
          <datalist id="apply-sports">{t.sports.map((s) => <option key={s} value={s} />)}</datalist>
        </div>
      </div>
      {tooYoung && <p className="text-left text-[12.5px] font-semibold text-[#B4443C]">{t.ageTooYoung}</p>}
      {error && !tooYoung && (
        <p className="rounded-xl border border-[#F3C7C3] bg-[#FDF3F2] px-3 py-2.5 text-left text-[13px] font-semibold text-[#B4443C]" role="alert">{error}</p>
      )}
      <button type="submit" disabled={busy || tooYoung} className="flex min-h-[56px] w-full items-center justify-center rounded-[18px] bg-sun text-[16px] font-extrabold text-inkblock transition-transform active:scale-[0.98] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2" data-testid="apply-submit">
        {busy ? t.sending : t.submit}
      </button>
    </form>
  );
}
