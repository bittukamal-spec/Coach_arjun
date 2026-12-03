import { useEffect } from 'react';
import { X } from 'lucide-react';
import Teer from '../visuals/Teer';
import ApplyForm from './ApplyForm';

// "Join the free pilot" pop-up (founder, Dec 2026): every main button on the
// website opens it while Arjun is invite-only.
export default function ApplySheet({ t, installT, onClose, onSignIn }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-inkblock/50 sm:items-center" onClick={onClose} data-testid="apply-sheet">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="apply-title"
        className="relative max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-[28px] bg-dark-400 px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-5 text-center text-ink shadow-card sm:rounded-[28px]"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" onClick={onClose} aria-label={t.close} className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full bg-dark-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500">
          <X size={20} aria-hidden="true" />
        </button>
        <div className="flex justify-center"><Teer pose="wave" height={90} /></div>
        <h2 id="apply-title" className="mt-1 text-[24px] font-extrabold leading-tight tracking-[-0.02em]">{t.title}</h2>
        <p className="mt-1.5 text-[15px] leading-snug text-slt">{t.text}</p>
        <ul className="mt-3 flex flex-wrap justify-center gap-1.5">
          {t.points.map((p) => (
            <li key={p} className="rounded-full bg-dark-900 px-3 py-1 text-[12.5px] font-bold">{p}</li>
          ))}
        </ul>
        <div className="mt-4">
          <ApplyForm t={t} installT={installT} onDone={onClose} />
        </div>
        {onSignIn && (
          <button type="button" onClick={onSignIn} className="mt-3 min-h-[44px] w-full rounded-xl text-[14px] font-semibold text-brand-500 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500">
            {t.signIn}
          </button>
        )}
      </div>
    </div>
  );
}
