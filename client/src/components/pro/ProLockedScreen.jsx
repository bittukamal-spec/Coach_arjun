import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Lock, Sparkles } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { translations } from '../../i18n/translations';
import Teer from '../visuals/Teer';
import { isPlayApp } from '../../utils/storeApp';

// Full-screen "this is part of Arjun Pro" (founder, Dec 2026): shown instead
// of a locked page during the free trial. One sun Go Pro button + Back.
export default function ProLockedScreen({ title, line, backTo = -1 }) {
  const navigate = useNavigate();
  const { language } = useAuth();
  const t = (translations[language] || translations.en).pro || translations.en.pro;
  return (
    <div className="min-h-screen bg-dark-900" data-testid="pro-locked-screen">
      <div className="mx-auto max-w-lg px-4 pt-[calc(1rem+env(safe-area-inset-top))]">
        <button type="button" onClick={() => navigate(backTo)} aria-label="Back" className="flex h-11 w-11 items-center justify-center rounded-2xl bg-dark-400 text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500">
          <ArrowLeft size={18} />
        </button>
      </div>
      <main className="mx-auto flex max-w-lg flex-col items-center px-6 pb-16 pt-6 text-center">
        <Teer pose="point" height={150} />
        <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-inkblock px-3 py-1 text-[12px] font-extrabold text-white"><Lock size={12} aria-hidden="true" />{t.badge}</span>
        <h1 className="mt-3 text-[26px] font-extrabold leading-tight text-ink">{title || t.lockedTitle}</h1>
        {line && <p className="mt-2 text-[15px] leading-relaxed text-slt">{line}</p>}
        {!isPlayApp() && <button type="button" onClick={() => navigate('/pricing')} className="mt-6 flex min-h-[56px] w-full items-center justify-center gap-2 rounded-[18px] bg-sun text-[16px] font-extrabold text-inkblock focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2" data-testid="pro-locked-go">
          <Sparkles size={18} aria-hidden="true" />{t.goPro}
        </button>}
      </main>
    </div>
  );
}
