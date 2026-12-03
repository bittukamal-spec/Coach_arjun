import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import InstallSheet from './InstallSheet';
import useInstallPrompt from '../../hooks/useInstallPrompt';
import { isInstalledApp } from '../../hooks/useLaunchHold';
import { INSTALL_AFTER_SIGNUP_KEY } from '../../utils/installPrompt';
import { WEBSITE_PATHS } from '../WebsiteLightTheme';
import { translations } from '../../i18n/translations';

// Right after a new account is made (founder, Dec 2026): "Add Arjun to your
// home screen" once, with the Download button or the steps for their phone.
// Not shown inside the installed app; "Not now" closes it for good.
export default function InstallAfterSignup({ user }) {
  const { pathname } = useLocation();
  const [installPrompt, clearInstallPrompt] = useInstallPrompt();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!user || WEBSITE_PATHS.includes(pathname)) return;
    let flagged = false;
    try { flagged = localStorage.getItem(INSTALL_AFTER_SIGNUP_KEY) === '1'; } catch { /* storage blocked */ }
    if (!flagged) return;
    try { localStorage.removeItem(INSTALL_AFTER_SIGNUP_KEY); } catch { /* storage blocked */ }
    if (!isInstalledApp()) setOpen(true);
  }, [user, pathname]);

  if (!open) return null;
  const base = translations.en.site.install;
  return (
    <InstallSheet
      t={{ ...base, ...base.afterSignup }}
      installPrompt={installPrompt}
      onInstalled={clearInstallPrompt}
      onContinue={() => setOpen(false)}
      onClose={() => setOpen(false)}
    />
  );
}
