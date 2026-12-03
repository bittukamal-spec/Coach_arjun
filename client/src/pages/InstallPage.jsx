import { useNavigate } from 'react-router-dom';
import { ArjunLogo } from '../components/ArjunLogo';
import InstallSheet from '../components/site/InstallSheet';
import useInstallPrompt from '../hooks/useInstallPrompt';
import { translations } from '../i18n/translations';

// coacharjun.in/install (founder, Dec 2026): a short link for Instagram bio,
// WhatsApp and Reels captions. It opens straight to "Get the Arjun app" with
// the Download button or the steps for the visitor's phone.
export default function InstallPage() {
  const navigate = useNavigate();
  const [installPrompt, clearInstallPrompt] = useInstallPrompt();
  const base = translations.en.site.install;
  const leave = () => navigate('/', { replace: true });
  return (
    <div className="min-h-screen bg-dark-900 text-ink" data-testid="install-page">
      <div className="flex justify-center pt-10"><ArjunLogo size={56} /></div>
      <InstallSheet
        t={{ ...base, ...base.page }}
        installPrompt={installPrompt}
        onInstalled={clearInstallPrompt}
        onContinue={leave}
        onClose={leave}
      />
    </div>
  );
}
