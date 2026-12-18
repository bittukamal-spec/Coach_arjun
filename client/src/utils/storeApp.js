import { translations } from '../i18n/translations.js';

// Play Store app (founder, Dec 2026): the Android app on Google Play is this
// same website inside a Trusted Web Activity. Payments stay on the website
// ("like Netflix"), so inside the Play app nothing may sell or point to a
// way to pay: no prices, no Go Pro buttons, no plans pages.
//
// How we know: the Play app opens `/?src=play` (its start URL), or Android
// says it came from our app package. We remember it in sessionStorage —
// per app session, so the athlete's normal Chrome tabs are never affected.
export const PLAY_APP_PACKAGE = 'in.coacharjun.app';
const KEY = 'arjun_play_app';

export function detectPlayApp(search = window.location.search, referrer = document.referrer) {
  try {
    const fromParam = new URLSearchParams(search).get('src') === 'play';
    const fromApp = typeof referrer === 'string' && referrer.startsWith(`android-app://${PLAY_APP_PACKAGE}`);
    if (fromParam || fromApp) sessionStorage.setItem(KEY, '1');
  } catch { /* storage blocked: treat as the website */ }
}

export function isPlayApp() {
  try { return sessionStorage.getItem(KEY) === '1'; } catch { return false; }
}

// The `pro` strings, with the Play-app wording (no "Go Pro to…") swapped in.
export function proStrings(language) {
  const pro = (translations[language] || translations.en).pro || translations.en.pro;
  return isPlayApp() ? { ...pro, ...translations.en.pro.playApp } : pro;
}
