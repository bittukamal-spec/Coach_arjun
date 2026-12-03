import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Check, X, Copy } from 'lucide-react';
import { founderFetch } from '../api';

// Invite-only free pilot (founder, Dec 2026): who applied (name, email, age,
// sport). "Accept" emails an invite link; "Not now" declines quietly (no
// email). Joined = they used the invite and got 60 days of pilot access.
const FILTERS = [
  { id: 'pending',  label: 'New' },
  { id: 'accepted', label: 'Invited' },
  { id: 'joined',   label: 'Joined' },
  { id: 'declined', label: 'Not now' },
];

// Same link the invite email carries (server: inviteUrlFor).
const SITE = import.meta.env.VITE_ARJUN_SITE_URL || 'https://coacharjun.in';
function inviteLinkFor(token) {
  return `${SITE.replace(/\/$/, '')}/auth?tab=signup&invite=${token}`;
}

function when(iso) {
  return iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '';
}

export default function ApplicationsSection() {
  const [filter, setFilter] = useState('pending');
  const [apps, setApps] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const r = await founderFetch(`/api/founder/pilot-applications?status=${filter}`);
      if (!r.ok) throw new Error();
      setApps((await r.json()).applications || []);
    } catch {
      setError('Could not load applications.');
    }
  }, [filter]);

  useEffect(() => { setApps(null); load(); }, [load]);

  async function decide(app, action) {
    setBusyId(app.id);
    setNote('');
    setError('');
    try {
      const r = await founderFetch(`/api/founder/pilot-applications/${app.id}/${action}`, { method: 'POST' });
      if (!r.ok) throw new Error();
      const data = await r.json();
      if (action === 'accept') {
        setNote(data.emailSent
          ? `Invite emailed to ${app.email}.`
          : `Accepted, but the email didn't send${data.emailError ? ` (reason: ${data.emailError})` : ''}. Copy the link and send it yourself on WhatsApp or email: ${data.inviteUrl}`);
      }
      await load();
    } catch {
      setError('Could not save. Try again.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="bg-[#1E293B] rounded-xl p-4 space-y-3" data-testid="pilot-applications">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-[#F1F5F9]">Pilot applications</h2>
        <button onClick={load} aria-label="Refresh applications" className="p-2 text-[#94A3B8] active:text-[#F1F5F9]">
          <RefreshCw size={16} />
        </button>
      </div>

      <div className="flex gap-1.5 overflow-x-auto">
        {FILTERS.map(f => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className="px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap"
            style={{ background: filter === f.id ? '#1B4DFF' : '#0F172A', color: filter === f.id ? '#fff' : '#94A3B8' }}
          >
            {f.label}
          </button>
        ))}
      </div>

      {note && (
        <div className="flex items-start gap-2 rounded-lg bg-[#0F172A] p-3 text-xs text-[#86EFAC] break-all">
          <span className="flex-1">{note}</span>
          {note.includes('http') && (
            <button onClick={() => navigator.clipboard?.writeText(note.slice(note.indexOf('http')))} aria-label="Copy link" className="text-[#94A3B8]"><Copy size={14} /></button>
          )}
        </div>
      )}
      {error && <p className="text-xs text-red-300">{error}</p>}

      {apps === null && !error && <p className="text-xs text-[#64748B]">Loading…</p>}
      {apps && apps.length === 0 && <p className="text-xs text-[#64748B]">Nobody here yet.</p>}

      <ul className="space-y-2">
        {(apps || []).map(app => (
          <li key={app.id} className="rounded-lg bg-[#0F172A] px-3 py-2.5">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-sm font-semibold text-[#F1F5F9] truncate">{app.name}</p>
              <span className="text-[11px] text-[#64748B] shrink-0">{when(app.createdAt)}</span>
            </div>
            <p className="text-xs text-[#94A3B8] truncate">{app.age} · {app.sport} · {app.email}</p>
            {app.status === 'pending' && (
              <div className="mt-2 flex gap-2">
                <button
                  onClick={() => decide(app, 'accept')}
                  disabled={busyId === app.id}
                  className="flex-1 flex items-center justify-center gap-1 rounded-lg bg-[#1B4DFF] py-2 text-xs font-bold text-white disabled:opacity-50"
                >
                  <Check size={14} /> Accept & invite
                </button>
                <button
                  onClick={() => decide(app, 'decline')}
                  disabled={busyId === app.id}
                  className="flex-1 flex items-center justify-center gap-1 rounded-lg bg-[#334155] py-2 text-xs font-bold text-[#F1F5F9] disabled:opacity-50"
                >
                  <X size={14} /> Not now
                </button>
              </div>
            )}
            {app.status === 'accepted' && app.inviteToken && (
              <button
                onClick={() => { navigator.clipboard?.writeText(inviteLinkFor(app.inviteToken)); setNote(`Invite link copied for ${app.email}. Paste it in WhatsApp or email.`); }}
                className="mt-2 w-full flex items-center justify-center gap-1 rounded-lg bg-[#1B4DFF] py-2 text-xs font-bold text-white"
              >
                <Copy size={14} /> Copy invite link
              </button>
            )}
            {app.status === 'accepted' && (
              <button
                onClick={() => decide(app, 'accept')}
                disabled={busyId === app.id}
                className="mt-2 w-full rounded-lg bg-[#334155] py-2 text-xs font-bold text-[#F1F5F9] disabled:opacity-50"
              >
                Send the invite again
              </button>
            )}
            {app.status === 'declined' && (
              <button
                onClick={() => decide(app, 'accept')}
                disabled={busyId === app.id}
                className="mt-2 w-full rounded-lg bg-[#334155] py-2 text-xs font-bold text-[#F1F5F9] disabled:opacity-50"
              >
                Accept after all
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
