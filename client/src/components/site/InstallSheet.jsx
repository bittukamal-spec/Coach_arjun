import { useEffect, useRef, useState } from 'react';
import { X, Share, PlusSquare, MoreVertical, Download, Smartphone } from 'lucide-react';
import Teer from '../visuals/Teer';
import { detectInstallPlatform } from '../../utils/installPlatform';

// "Download the app" pop-up (founder, Dec 2026): every Start free button on
// the website opens this instead of going straight to sign-up. Arjun is a web
// app, so "download" = add it to the home screen:
// - Android Chrome/Edge (install prompt available): one button.
// - iPhone/iPad: Share → Add to Home Screen steps.
// - Other Android browsers: menu → Install app steps.
// - Computers: open coacharjun.in on your phone.
// "Continue in the browser" always goes to sign-up, so nobody gets stuck.

export default function InstallSheet({ t, installPrompt, onInstalled, onContinue, onClose }) {
  const [platform] = useState(() => detectInstallPlatform());
  const [done, setDone] = useState(false);
  const firstRef = useRef(null);

  useEffect(() => {
    firstRef.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    const onInstalledEvt = () => setDone(true);
    document.addEventListener('keydown', onKey);
    window.addEventListener('appinstalled', onInstalledEvt);
    return () => { document.removeEventListener('keydown', onKey); window.removeEventListener('appinstalled', onInstalledEvt); };
  }, [onClose]);

  async function install() {
    if (!installPrompt) return;
    installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice?.outcome === 'accepted') { setDone(true); onInstalled?.(); }
  }

  const steps = platform === 'ios'
    ? [{ Icon: Share, text: t.iosStep1 }, { Icon: PlusSquare, text: t.iosStep2 }, { Icon: Smartphone, text: t.openStep }]
    : platform === 'android'
      ? [{ Icon: MoreVertical, text: t.androidStep1 }, { Icon: Download, text: t.androidStep2 }, { Icon: Smartphone, text: t.openStep }]
      : null;

  const btn = 'flex min-h-[56px] w-full items-center justify-center gap-2 rounded-[18px] text-[16px] font-extrabold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2';

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-inkblock/50 sm:items-center" onClick={onClose} data-testid="install-sheet">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="install-title"
        className="relative w-full max-w-md rounded-t-[28px] bg-dark-400 px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-5 text-center text-ink shadow-card sm:rounded-[28px]"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" onClick={onClose} aria-label={t.close} className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full bg-dark-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500">
          <X size={20} aria-hidden="true" />
        </button>
        <div className="flex justify-center"><Teer pose={done ? 'cheer' : 'wave'} height={110} /></div>
        <h2 id="install-title" className="mt-2 text-[24px] font-extrabold leading-tight tracking-[-0.02em]">{done ? t.doneTitle : t.title}</h2>
        <p className="mt-1.5 text-[15px] leading-snug text-slt">{done ? t.doneText : (platform === 'desktop' ? t.desktopText : t.text)}</p>

        {!done && installPrompt && (
          <button ref={firstRef} type="button" onClick={install} className={`mt-5 bg-sun text-inkblock ${btn}`} data-testid="install-button">
            <Download size={18} strokeWidth={2.6} aria-hidden="true" />
            {t.installButton}
          </button>
        )}

        {!done && !installPrompt && steps && (
          <ol className="mt-5 space-y-2 text-left" data-testid="install-steps">
            {steps.map(({ Icon, text }, i) => (
              <li key={i} className="flex items-center gap-3 rounded-2xl bg-dark-900 px-4 py-3 text-[15px]">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-500 text-[14px] font-bold text-white" aria-hidden="true">{i + 1}</span>
                <Icon size={20} className="shrink-0 text-brand-500" aria-hidden="true" />
                <span>{text}</span>
              </li>
            ))}
          </ol>
        )}

        {!done && !installPrompt && platform === 'android' && <p className="mt-3 text-[13px] text-slt">{t.androidInApp}</p>}

        <button
          ref={!done && installPrompt ? undefined : firstRef}
          type="button"
          onClick={onContinue}
          className={`mt-4 min-h-[48px] text-[15px] font-semibold underline underline-offset-4 ${done ? `bg-brand-500 text-white no-underline ${btn}` : 'w-full rounded-xl'}`}
          data-testid="install-continue"
        >
          {done ? t.doneContinue : t.continueBrowser}
        </button>
      </div>
    </div>
  );
}
