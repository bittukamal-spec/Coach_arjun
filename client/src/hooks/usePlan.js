import { useEffect, useState } from 'react';
import { apiFetch } from '../api';
import { useAuth } from '../contexts/AuthContext';
import { planFromUsage } from '../utils/trialLock';

export { planFromUsage };

// Which plan the athlete is on (founder, Dec 2026): 'pro' (paid or a founder
// pilot grant), 'trial' (14 free days, limited) or 'ended'. Drives the Go Pro
// tags and the 🔒 locks. Read from GET /api/chat/usage (the server decides);
// cached for a minute so every screen doesn't refetch. While it loads, plan is
// null and nothing shows a lock or a Go Pro tag (no flash for Pro athletes).
let cache = null; // { at, value }
const TTL_MS = 60 * 1000;


export function clearPlanCache() { cache = null; }

export default function usePlan() {
  const { token } = useAuth();
  const [plan, setPlan] = useState(() => (cache && Date.now() - cache.at < TTL_MS ? cache.value : null));

  useEffect(() => {
    if (!token) return undefined;
    if (cache && Date.now() - cache.at < TTL_MS) { setPlan(cache.value); return undefined; }
    let alive = true;
    apiFetch('/api/chat/usage', { headers: { Authorization: `Bearer ${token}` } })
      .then(r => (r.ok ? r.json() : null))
      .then(u => {
        const value = planFromUsage(u);
        if (value) cache = { at: Date.now(), value };
        if (alive) setPlan(value);
      })
      .catch(() => {});
    return () => { alive = false; };
  }, [token]);

  return { plan, isPro: plan === 'pro', locked: plan === 'trial' || plan === 'ended' };
}
