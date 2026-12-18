import { useEffect, useState } from 'react';
import { isPlayApp } from '../utils/storeApp';

// Opening the installed app (home-screen icon) shows the Teer launch screen
// for a moment (founder, Nov 2026: "no loading thing" when opening the app).
// Signed-in athletes have a cached user, so auth never "loads" and the launch
// screen would flash for 0 ms. Once per app open (sessionStorage), only in the
// installed app — the website in a browser opens straight away.
export const LAUNCH_HOLD_MS = 1200;
const SEEN_KEY = 'arjun_launch_seen';

export function isInstalledApp() {
  try {
    return isPlayApp() || window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;
  } catch {
    return false;
  }
}

export function useLaunchHold(ms = LAUNCH_HOLD_MS) {
  const [holding, setHolding] = useState(() => {
    try {
      return isInstalledApp() && !sessionStorage.getItem(SEEN_KEY);
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!holding) return undefined;
    try { sessionStorage.setItem(SEEN_KEY, '1'); } catch { /* private mode: hold once anyway */ }
    const id = setTimeout(() => setHolding(false), ms);
    return () => clearTimeout(id);
  }, [holding, ms]);

  return holding;
}
