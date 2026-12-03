// Chrome's "install this app" prompt (Android, desktop Chrome/Edge) fires once,
// early. Catch it here, as soon as the app loads, so any screen can offer the
// one-tap "Download the app" button later (founder, Dec 2026: website, after
// applying, after sign-up, /install).
let saved = null;
const listeners = new Set();

function emit() { listeners.forEach(fn => fn(saved)); }

export function startInstallPromptCapture(win = typeof window !== 'undefined' ? window : null) {
  if (!win || win.__arjunInstallCapture) return;
  win.__arjunInstallCapture = true;
  win.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); saved = e; emit(); });
  win.addEventListener('appinstalled', () => { saved = null; emit(); });
}

export function getInstallPrompt() { return saved; }

export function clearInstallPrompt() { saved = null; emit(); }

export function onInstallPromptChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

// Shown once after a new account is made (step 2).
export const INSTALL_AFTER_SIGNUP_KEY = 'arjun_install_after_signup';
