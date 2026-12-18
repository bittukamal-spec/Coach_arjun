import { useNavigate } from 'react-router-dom';
import { Sparkles, Lock } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { translations } from '../../i18n/translations';
import { isPlayApp } from '../../utils/storeApp';

// Small sun "Go Pro" pill (founder, Dec 2026). Opens the Go Pro page.
export function GoProTag({ className = '' }) {
  const navigate = useNavigate();
  const { language } = useAuth();
  const t = (translations[language] || translations.en).pro || translations.en.pro;
  if (isPlayApp()) return null; // no buy buttons in the Play Store app
  return (
    <button
      type="button"
      onClick={() => navigate('/pricing')}
      className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-sun px-3.5 text-[13px] font-extrabold text-inkblock focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${className}`}
      data-testid="go-pro-tag"
    >
      <Sparkles size={15} strokeWidth={2.5} aria-hidden="true" />
      {t.goPro}
    </button>
  );
}

// Tiny "🔒 Pro" badge for locked items (they stay visible).
export function ProLockBadge({ className = '', onDark = false }) {
  const { language } = useAuth();
  const t = (translations[language] || translations.en).pro || translations.en.pro;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-extrabold ${onDark ? 'bg-sun text-inkblock' : 'bg-inkblock text-white'} ${className}`} data-testid="pro-lock">
      <Lock size={11} strokeWidth={2.8} aria-hidden="true" />
      {t.badge}
    </span>
  );
}
