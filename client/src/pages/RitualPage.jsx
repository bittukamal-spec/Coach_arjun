import useScrollTopOnChange from '../hooks/useScrollTopOnChange';
import MascotArt from '../components/visuals/MascotArt';
import ExampleCard from '../components/practice/ExampleCard';
import { useState, useEffect, useCallback, useRef, useId } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronRight, Plus, Lightbulb, MessageCircle, Flag, Repeat, Zap, Compass, ArrowRight, Sparkles,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { translations } from '../i18n/translations';
import { apiFetch } from '../api';
import { Button, Card, PageHeader, SectionLabel } from '../components/ui';
import { SafetyGuidanceCard } from './mindJournal/shared';
import TonePage from '../components/ui/TonePage';
import RoutineRun from '../components/ritual/RoutineRun';
import { practiceHome } from '../utils/practiceReturn';
import { toolExamples, sportBlock } from '../i18n/sportExamples';
import { GoProTag } from '../components/pro/GoProTag';

// ─── Ritual rebuild (PR 3) — the athlete's saved routines. /ritual now reads
// and writes /api/routines (up to 5 routines) instead of the legacy single
// ritual on /api/ritual/me. Screens: list → detail → builder, all on this
// one route, like the page it replaces.
//
// Routines are used on the field, not on the phone. The detail screen shows
// the steps, when to use them, and a hand-off to Arjun — plus "Practise this
// routine", a one-step-per-screen rehearsal (components/ritual/RoutineRun)
// that saves and tracks nothing.
//
// The legacy single ritual is imported once, automatically, the first time
// this page sees one (POST /api/routines/import-legacy is repeat-safe). From
// then on the server keeps the legacy fields as a mirror of that routine, so
// Coach and any cached old client keep seeing it.
//
// Saves can be safety-flagged: the server then answers 200 with
// { safetyFlag: 'needs_support', guidance } and writes nothing. The page
// shows the standard guidance card and keeps the athlete's text in place.
// "Suggest steps for me" (PR 4/5) asks POST /api/routines/suggest: the
// deterministic PR 2 rules decide the shape, and Arjun words the steps from
// the athlete's own context when allowed (rules wording otherwise). One
// optional question (what the routine should help with); the athlete's own
// typed steps stay first and verbatim. The athlete edits from there.
//
// The builder is deliberately plain (MVP spec §4.7: no complex routine
// builder): a name, when it's for, and up to 5 one-line steps. Steps typed
// here are saved as kind "custom" with no cue; a step that already has a
// kind or cue (imported, or from a later suggestion) keeps them on save. ───

const CATEGORIES = ['session_preparation', 'repeated_moment', 'pressure_moment', 'own_situation'];
const MAX_STEPS = 5;
const DEFAULT_LIMIT = 5;
// Limits mirror server/src/services/routines/validateRoutine.js.
const NAME_MAX = 60;
const INSTRUCTION_MAX = 120;
// Purposes the suggestion rules understand (suggestionRules.PURPOSE_KEYS),
// plus "not sure", which gets the conservative fallback.
const PURPOSES = ['settle', 'reset', 'focus', 'confidence', 'activate', 'prepare', 'not_sure'];

// One import attempt per browser session: a legacy ritual the safety screen
// flags stays un-imported, and retrying on every visit would re-record the
// same safety event each time.
const IMPORT_TRIED_KEY = 'arjun_ritual_import_tried';

function importAlreadyTried() {
  try { return sessionStorage.getItem(IMPORT_TRIED_KEY) === '1'; } catch { return false; }
}
function markImportTried() {
  try { sessionStorage.setItem(IMPORT_TRIED_KEY, '1'); } catch { /* best effort */ }
}

const inputClass =
  'w-full bg-dark-400 border border-dark-600 text-ink rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent placeholder-slt';

let localKeySeq = 0;
const nextLocalKey = () => `local-${++localKeySeq}`;

// Builder rows carry the saved step plus the wording it was loaded with, so
// an edited suggested/existing step can be re-marked as the athlete's own.
// kind and cue are not editable here; they pass through unchanged.
function toEditableStep(step) {
  return {
    key: step.id || nextLocalKey(),
    id: step.id || null,
    kind: step.kind || 'custom',
    instruction: step.instruction || '',
    cue: step.cue || null,
    origin: step.origin || 'custom',
    loadedInstruction: step.instruction || '',
  };
}

function blankStep() {
  return toEditableStep({ kind: 'custom', instruction: '', cue: null, origin: 'custom' });
}

function toRequestStep(s) {
  const instruction = s.instruction.trim();
  // Untouched steps keep their origin (existing / suggested); edited ones
  // become the athlete's own.
  const origin = instruction === s.loadedInstruction.trim() ? s.origin : 'custom';
  return {
    ...(s.id ? { id: s.id } : {}),
    kind: s.kind,
    instruction,
    cue: s.cue,
    origin,
  };
}

function routineTitle(routine, t) {
  return routine?.name || t.untitled;
}

// ── Builder (create + edit) ───────────────────────────────────────────────────

function Builder({ initial, onSubmit, onSuggest, onCancel, t }) {
  const { user } = useAuth();
  const sportPlaceholder = sportBlock(user?.sport).routine.title;
  const [name, setName] = useState(initial?.name || '');
  const [category, setCategory] = useState(initial?.category || null);
  const [steps, setSteps] = useState(() => (
    initial?.steps?.length ? initial.steps.map(toEditableStep) : [blankStep()]
  ));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  // Set when the server's safety screen flagged the save. Nothing was
  // saved; the athlete sees the standard guidance instead of a generic error.
  const [safety, setSafety] = useState(null);
  // Suggestion state: the purpose question is open, a request is in flight,
  // and the template of the last applied suggestion (saved with the routine).
  const [askPurpose, setAskPurpose] = useState(false);
  const [suggesting, setSuggesting] = useState(false);
  const [suggestNote, setSuggestNote] = useState(false);
  const [template, setTemplate] = useState(null);
  const ids = useId();

  function startSuggest() {
    setError('');
    if (!category) { setError(t.errCategoryFirst); return; }
    // "My own situation" has no known timing, so the rules ignore purpose
    // there — asking would be a question with no effect.
    if (category === 'own_situation') applySuggestion(null);
    else setAskPurpose(true);
  }

  async function applySuggestion(purposeKey) {
    if (suggesting) return;
    setSuggesting(true);
    setError('');
    // The athlete's own steps (typed, or kept from an earlier save) go in as
    // habits and come back first, verbatim. Earlier untouched suggestions
    // are replaced rather than kept as habits.
    const own = steps.filter(s => s.instruction.trim() && !(s.origin === 'suggested' && s.instruction === s.loadedInstruction));
    try {
      const suggestion = await onSuggest({
        // The name ("After each bad delivery") tells Arjun the moment.
        name: name.trim() || undefined,
        category,
        purposeKey: purposeKey || undefined,
        existingHabits: own.map(s => s.instruction.trim()).slice(0, MAX_STEPS),
      });
      setSteps(suggestion.steps.map((step, i) => (
        step.origin === 'existing' && own[i] ? own[i] : toEditableStep(step)
      )));
      setTemplate({ templateKey: suggestion.templateKey, templateVersion: suggestion.templateVersion });
      setAskPurpose(false);
      setSuggestNote(suggestion.matchType === 'personalized' ? 'ai' : 'rules');
    } catch (err) {
      // An older backend without /suggest: the page hides the button
      // (onSuggest becomes null), so there is nothing to apologise for.
      if (err?.code === 'unavailable') setAskPurpose(false);
      else setError(t.errSuggest);
    } finally {
      setSuggesting(false);
    }
  }

  function addStep() {
    if (steps.length >= MAX_STEPS) return;
    setSteps(prev => [...prev, blankStep()]);
  }

  function removeStep(key) {
    setSteps(prev => prev.filter(s => s.key !== key));
  }

  function updateStep(key, instruction) {
    setSteps(prev => prev.map(s => (s.key === key ? { ...s, instruction } : s)));
  }

  async function handleSave() {
    if (saving) return;
    if (!name.trim()) { setError(t.errNameRequired); return; }
    if (!category) { setError(t.errCategoryRequired); return; }
    const filled = steps.filter(s => s.instruction.trim());
    if (filled.length === 0) { setError(t.errAddStep); return; }
    setSaving(true);
    setError('');
    setSafety(null);
    try {
      const outcome = await onSubmit({ name: name.trim(), category, steps: filled.map(toRequestStep), ...(template || {}) });
      if (outcome.safety) setSafety({ guidance: outcome.safety.guidance || null });
      else if (outcome.error) setError(outcome.error);
    } catch {
      setError(t.errSave);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="animate-fade-in">
      {safety && <SafetyGuidanceCard guidance={safety.guidance} onDismiss={() => setSafety(null)} />}

      <div className="mb-6">
        <label htmlFor={`${ids}-name`} className="block text-sm font-semibold text-ink mb-2">{t.nameLabel}</label>
        <input
          id={`${ids}-name`}
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder={sportPlaceholder ? `e.g. ${sportPlaceholder}` : t.namePlaceholder}
          maxLength={NAME_MAX}
          className={inputClass}
        />
      </div>

      <fieldset className="mb-6">
        <legend className="block text-sm font-semibold text-ink mb-2">{t.categoryLabel}</legend>
        <div className="flex flex-col gap-2" role="radiogroup">
          {CATEGORIES.map(c => {
            const selected = category === c;
            return (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setCategory(c)}
                className={`text-left rounded-2xl border px-4 py-3 min-h-[48px] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
                  selected ? 'bg-brand-500 border-transparent text-white' : 'bg-dark-400 border-transparent text-ink'
                }`}
              >
                <span className="block text-sm font-bold">{t.categories[c]}</span>
                <span className={`block text-caption mt-0.5 ${selected ? 'text-white/85' : 'text-slt'}`}>{t.categoryHints[c]}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="mb-4">
        <div className="flex items-center justify-between mb-3">
          <p className="text-body font-semibold text-ink">{t.steps}</p>
          <p className="text-xs text-slt">{t.maxSteps}</p>
        </div>

        {!onSuggest ? null : askPurpose ? (
          <div className="rounded-2xl border border-brand-500/40 bg-brand-500/10 p-4 mb-3">
            <p id={`${ids}-purpose`} className="text-sm font-semibold text-ink mb-3">{t.suggestQuestion}</p>
            <div className="flex flex-wrap gap-2" role="group" aria-labelledby={`${ids}-purpose`}>
              {PURPOSES.map(p => (
                <button
                  key={p}
                  type="button"
                  disabled={suggesting}
                  onClick={() => applySuggestion(p === 'not_sure' ? null : p)}
                  className="min-h-[40px] px-3.5 rounded-full border border-dark-500 bg-dark-800 text-sm font-medium text-ink hover:border-brand-500 disabled:opacity-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                >
                  {t.purposes[p]}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setAskPurpose(false)}
              className="mt-3 text-caption text-slt hover:text-ink py-1"
            >
              {t.cancel}
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={startSuggest}
            disabled={suggesting}
            className="w-full mb-3 min-h-[48px] flex items-center justify-center gap-2 rounded-2xl border border-brand-500/50 bg-brand-500/10 text-brand-500 text-sm font-semibold hover:bg-brand-500/20 disabled:opacity-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
          >
            <Sparkles size={16} aria-hidden="true" />
            {suggesting ? t.suggesting : t.suggestBtn}
          </button>
        )}

        {suggestNote && (
          <p role="status" className="text-caption text-slt mb-3">
            {suggestNote === 'ai' ? t.suggestedNoteAi : t.suggestedNote}
          </p>
        )}

        <ol className="flex flex-col gap-3">
          {steps.map((step, i) => (
            <li key={step.key} className="bg-dark-400 rounded-3xl p-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-caption font-semibold text-slt uppercase tracking-wide">{t.stepN(i + 1)}</span>
                {steps.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeStep(step.key)}
                    className="text-caption text-red-400 hover:text-red-300 transition-colors py-1 px-1"
                  >
                    {t.removeStep}
                  </button>
                )}
              </div>

              <input
                aria-label={`${t.stepN(i + 1)}: ${t.stepTextLabel}`}
                value={step.instruction}
                onChange={e => updateStep(step.key, e.target.value)}
                placeholder={t.stepExamples[i] || t.stepExamples[t.stepExamples.length - 1]}
                maxLength={INSTRUCTION_MAX}
                className="w-full bg-dark-800 border border-dark-600 text-ink rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent placeholder-slt"
              />
            </li>
          ))}
        </ol>

        {steps.length < MAX_STEPS && (
          <button
            type="button"
            onClick={addStep}
            className="mt-3 w-full py-3 border-2 border-dashed border-dark-500 text-slt hover:text-ink hover:border-dark-400 rounded-2xl text-sm font-medium transition-all"
          >
            {t.addStep}
          </button>
        )}
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-400 bg-red-950/20 border border-red-900/20 rounded-xl px-4 py-2 mb-4">
          {error}
        </p>
      )}

      <div className="flex flex-col gap-3">
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="w-full min-h-[56px] rounded-[18px] bg-sun text-inkblock text-base font-extrabold active:scale-[0.98] transition-transform disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
        >
          {saving ? t.savingBtn : t.save}
        </button>
        <button type="button" onClick={onCancel} className="btn-secondary justify-center">
          {t.cancel}
        </button>
      </div>
    </div>
  );
}

// ── Presentation ──────────────────────────────────────────────────────────────

// Category identity (Playbook redesign): one icon + one flat block colour per
// category. Block colours are identical in light and dark and always carry
// dark ink. Colour is decoration only — the label always says it.
const CATEGORY_STYLE = {
  session_preparation: { Icon: Flag,    block: 'bg-sky' },
  repeated_moment:     { Icon: Repeat,  block: 'bg-mint' },
  pressure_moment:     { Icon: Zap,     block: 'bg-coral' },
  own_situation:       { Icon: Compass, block: 'bg-sun' },
};

function categoryStyle(category) {
  return CATEGORY_STYLE[category] || CATEGORY_STYLE.own_situation;
}

function CategoryTile({ category, onPage = false }) {
  const { Icon, block } = categoryStyle(category);
  return (
    <div className={`w-11 h-11 rounded-2xl ${onPage ? 'bg-dark-400 text-ink' : `${block} text-inkblock`} flex items-center justify-center shrink-0`} aria-hidden="true">
      <Icon size={20} />
    </div>
  );
}

// The athlete's routine as a draft Coach message. It only pre-fills the
// Coach input (the existing prefillMsg hand-off); nothing is sent until the
// athlete sends it, and it then goes through the normal chat safety path.
function arjunDraft(routine, t) {
  const steps = routine.steps.map((s, i) => `${i + 1}. ${s.instruction}`).join('\n');
  const category = t.categories[routine.category] || t.categories.own_situation;
  return t.arjunPrefill(routineTitle(routine, t), category, steps);
}

// The list's opening (founder layout, Nov 2026): straight on the sky page —
// no box — centred: the Ritual drawing, what routines are for, and how many
// are used.
function RoutinesHero({ count, limit, t }) {
  return (
    <section className="text-center mb-8">
      <MascotArt pose="point" />
      <h2 className="mt-4 text-[26px] font-extrabold leading-tight text-ink">{t.heroTitle}</h2>
      <p className="mt-2 text-[15px] leading-relaxed text-slt">{t.subtitle}</p>
      <span className="mt-4 inline-flex items-center rounded-full bg-inkblock px-3.5 py-1.5 text-xs font-bold text-white">
        {t.savedCount(count, limit)}
      </span>
    </section>
  );
}

function RoutineCard({ routine, t, onOpen }) {
  const preview = routine.steps.map(s => s.instruction);
  return (
    <button
      type="button"
      onClick={onOpen}
      className="w-full text-left p-4 flex items-start gap-3 rounded-3xl bg-dark-400 active:scale-[0.99] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
    >
      <CategoryTile category={routine.category} />
      <div className="min-w-0 flex-1">
        <p className="text-body font-bold text-ink truncate">{routineTitle(routine, t)}</p>
        <p className="text-caption font-semibold text-slt mt-0.5">
          {t.categories[routine.category] || t.categories.own_situation}
        </p>
        <p className="text-caption text-slt mt-2 flex items-center flex-wrap gap-x-1.5 gap-y-0.5">
          {preview.map((step, i) => (
            <span key={i} className="inline-flex items-center gap-1.5 min-w-0">
              {i > 0 && <ArrowRight size={11} className="text-slt shrink-0" aria-hidden="true" />}
              <span className="truncate max-w-[9rem]">{step}</span>
            </span>
          ))}
        </p>
      </div>
      <ChevronRight size={18} className="text-slt shrink-0 mt-1" aria-hidden="true" />
    </button>
  );
}

// Steps as numbered rows; each row is a card so its category-coloured number
// never sits directly on a page of the same colour.
function StepTimeline({ steps, block }) {
  return (
    <ol className="mb-6 flex flex-col gap-2.5">
      {steps.map((step, i) => (
        <li key={step.id || i} className="flex items-start gap-3 bg-dark-400 rounded-2xl px-3 py-3">
          <span
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 text-sm font-extrabold text-inkblock ${block}`}
            aria-hidden="true"
          >
            {i + 1}
          </span>
          <div className="min-w-0 flex-1 pt-1.5">
            <p className="text-body font-semibold text-ink leading-snug">{step.instruction}</p>
            {step.cue && <p className="text-caption text-slt mt-0.5">“{step.cue}”</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}

function UseTips({ routine, t }) {
  return (
    <div className="text-center">
      <section className="mb-8">
        <Lightbulb size={22} className="text-ink mx-auto mb-2" aria-hidden="true" />
        <h2 className="text-[16px] font-extrabold text-ink mb-1.5">{t.tipTitle}</h2>
        <p className="text-[14.5px] text-slt leading-relaxed">
          {t.useWhen[routine.category] || t.useWhen.own_situation} {t.practiseTip}
        </p>
      </section>

      <section className="mb-8">
        <MessageCircle size={22} className="text-ink mx-auto mb-2" aria-hidden="true" />
        <h2 className="text-[16px] font-extrabold text-ink mb-1.5">{t.arjunTitle}</h2>
        <p className="text-[14.5px] text-slt leading-relaxed mb-4">{t.arjunBody}</p>
        <Link
          to="/coaching"
          // routineId links the Coach conversation to this routine, so
          // Arjun can offer an improved version with a Save card.
          state={{ prefillMsg: arjunDraft(routine, t), routineId: routine.id }}
          className="inline-flex items-center justify-center min-h-[48px] px-5 rounded-[18px] bg-sun text-inkblock text-sm font-extrabold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
        >
          {t.askArjun}
        </Link>
      </section>
    </div>
  );
}

// ── Delete confirmation ───────────────────────────────────────────────────────

function DeleteConfirm({ t, deleting, error, onCancel, onConfirm }) {
  const cancelRef = useRef(null);
  const ids = useId();

  useEffect(() => {
    cancelRef.current?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape' && !deleting) onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [deleting, onCancel]);

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm px-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-0">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${ids}-title`}
        aria-describedby={`${ids}-body`}
        className="bg-dark-800 border border-dark-500 rounded-2xl p-6 w-full max-w-md animate-slide-up text-left"
      >
        <h2 id={`${ids}-title`} className="font-bold text-ink mb-2 text-body">{t.deleteTitle}</h2>
        <p id={`${ids}-body`} className="text-slt text-sm mb-6 leading-relaxed">{t.deleteBody}</p>
        {error && <p role="alert" className="text-sm text-red-400 mb-4">{error}</p>}
        <div className="flex gap-3">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            disabled={deleting}
            className="flex-1 btn-secondary min-h-[48px]"
          >
            {t.cancel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={deleting}
            className="flex-1 inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 bg-red-600 text-white font-semibold rounded-xl hover:bg-red-700 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
          >
            {deleting ? t.deleting : t.deleteConfirm}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

function RitualPage() {
  const { token, language, user } = useAuth();
  const t = translations[language].ritual;
  const proT = (translations[language] || translations.en).pro || translations.en.pro;

  // view.name: loading | error | list | detail | build
  // view.id:   the routine shown (detail) or edited (build; null = new)
  const [view, setView] = useState({ name: 'loading', id: null });
  useScrollTopOnChange(`${view.name}:${view.id}`);
  const [routines, setRoutines] = useState([]);
  const [limit, setLimit] = useState(DEFAULT_LIMIT);
  // Free trial (founder, Dec 2026): 2 routines, with a Go Pro line at the limit.
  const [trialQuota, setTrialQuota] = useState(false);
  // Guidance from a flagged legacy import, shown above the list.
  const [importSafety, setImportSafety] = useState(null);
  const [savedMsg, setSavedMsg] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const savedTimer = useRef(null);
  // Whether the backend serves /api/routines/suggest: null = not checked
  // yet. The frontend can deploy ahead of the backend (e.g. during a hosting
  // outage), so the builder only shows "Suggest" once a probe confirms it.
  const [suggestAvailable, setSuggestAvailable] = useState(null);

  const authHeaders = useCallback(
    (json = false) => ({
      Authorization: `Bearer ${token}`,
      ...(json ? { 'Content-Type': 'application/json' } : {}),
    }),
    [token]
  );

  const fetchList = useCallback(async () => {
    const res = await apiFetch('/api/routines', { headers: authHeaders() });
    if (!res.ok) throw new Error('load_failed');
    return res.json();
  }, [authHeaders]);

  const load = useCallback(async () => {
    setView({ name: 'loading', id: null });
    try {
      let data = await fetchList();
      if (data?.legacy?.status === 'available' && !importAlreadyTried()) {
        markImportTried();
        try {
          const res = await apiFetch('/api/routines/import-legacy', { method: 'POST', headers: authHeaders(true) });
          const result = await res.json().catch(() => null);
          if (result?.safetyFlag === 'needs_support') setImportSafety({ guidance: result.guidance || null });
          else if (result?.status === 'imported') data = await fetchList();
        } catch { /* the list still loads; import is retried next session */ }
      }
      setRoutines(Array.isArray(data?.routines) ? data.routines : []);
      setLimit(Number.isInteger(data?.limit) ? data.limit : DEFAULT_LIMIT);
      setTrialQuota(!!data?.trial);
      setView({ name: 'list', id: null });
    } catch {
      setView({ name: 'error', id: null });
    }
  }, [fetchList, authHeaders]);

  useEffect(() => { load(); }, [load]);

  // One probe per page visit, when the builder first opens. An empty body is
  // rejected by a current backend (400 invalid_category) and is a 404 on one
  // that predates /suggest. Nothing is computed or saved either way.
  useEffect(() => {
    if (view.name !== 'build' || suggestAvailable !== null) return undefined;
    let cancelled = false;
    apiFetch('/api/routines/suggest', { method: 'POST', headers: authHeaders(true), body: '{}' })
      .then(res => { if (!cancelled) setSuggestAvailable(res.status !== 404); })
      .catch(() => { if (!cancelled) setSuggestAvailable(false); });
    return () => { cancelled = true; };
  }, [view.name, suggestAvailable, authHeaders]);
  useEffect(() => () => clearTimeout(savedTimer.current), []);

  const current = view.id ? routines.find(r => r.id === view.id) || null : null;
  const atLimit = routines.length >= limit;

  function showSaved() {
    setSavedMsg(true);
    clearTimeout(savedTimer.current);
    savedTimer.current = setTimeout(() => setSavedMsg(false), 3000);
  }

  // Resolves to { safety } or { error } for the builder to show, or {} after
  // a real save (when the page has already moved to the saved routine).
  async function submitRoutine(body) {
    const editing = view.id;
    const res = await apiFetch(editing ? `/api/routines/${editing}` : '/api/routines', {
      method: editing ? 'PATCH' : 'POST',
      headers: authHeaders(true),
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => null);
    // A flagged save is a 200 with no routine — check before res.ok.
    if (data?.safetyFlag === 'needs_support') return { safety: { guidance: data.guidance || null } };
    if (!res.ok || !data?.routine) {
      if (data?.code === 'TRIAL_LIMIT') return { error: proT.routinesFull(limit) };
      return { error: data?.error === 'routine_limit_reached' ? t.limitReached(limit) : t.errSave };
    }
    const saved = data.routine;
    setRoutines(prev => (editing ? prev.map(r => (r.id === saved.id ? saved : r)) : [...prev, saved]));
    setView({ name: 'detail', id: saved.id });
    showSaved();
    return {};
  }

  // Rule-based starting steps (no AI, nothing saved). Throws on failure;
  // a 404 means the backend predates /suggest, so the button is hidden.
  async function suggestSteps(body) {
    const res = await apiFetch('/api/routines/suggest', {
      method: 'POST',
      headers: authHeaders(true),
      body: JSON.stringify({ ...body, language }),
    });
    if (res.status === 404) {
      setSuggestAvailable(false);
      throw Object.assign(new Error('suggest_unavailable'), { code: 'unavailable' });
    }
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.suggestion) throw new Error('suggest_failed');
    return data.suggestion;
  }

  async function handleDelete() {
    if (deleting || !current) return;
    setDeleting(true);
    setDeleteError('');
    try {
      const res = await apiFetch(`/api/routines/${current.id}`, { method: 'DELETE', headers: authHeaders() });
      // Already gone (404) is the outcome the athlete asked for.
      if (!res.ok && res.status !== 404) throw new Error('delete_failed');
      setRoutines(prev => prev.filter(r => r.id !== current.id));
      setConfirmDelete(false);
      setView({ name: 'list', id: null });
    } catch {
      setDeleteError(t.errDelete);
    } finally {
      setDeleting(false);
    }
  }

  const goList = () => setView({ name: 'list', id: null });
  const cancelDelete = useCallback(() => { setConfirmDelete(false); setDeleteError(''); }, []);

  // ── Loading ──────────────────────────────────────────────────────────────

  if (view.name === 'loading') {
    return (
      <TonePage tone="sky" className="pb-[calc(7.5rem+env(safe-area-inset-bottom))]">
        <PageHeader barClass="bg-tonepage-sky" backTo={practiceHome()} title={t.title} />
        <div className="flex items-center justify-center py-24">
          <div className="w-8 h-8 border-4 border-brand-600 border-t-transparent rounded-full animate-spin" />
        </div>
      </TonePage>
    );
  }

  // ── Load error ───────────────────────────────────────────────────────────

  if (view.name === 'error') {
    return (
      <TonePage tone="sky" className="pb-[calc(7.5rem+env(safe-area-inset-bottom))]">
        <PageHeader barClass="bg-tonepage-sky" backTo={practiceHome()} title={t.title} />
        <main className="max-w-lg mx-auto px-page py-8">
          <Card className="p-5">
            <p className="text-body text-slt mb-4">{t.errLoad}</p>
            <Button type="button" onClick={load}>{t.retry}</Button>
          </Card>
        </main>
      </TonePage>
    );
  }

  // ── Builder ──────────────────────────────────────────────────────────────

  if (view.name === 'build') {
    const editing = view.id ? current : null;
    const back = editing ? () => setView({ name: 'detail', id: editing.id }) : goList;
    return (
      <TonePage tone="sky" className="pb-[calc(7.5rem+env(safe-area-inset-bottom))]">
        <PageHeader barClass="bg-tonepage-sky" onBack={back} title={editing ? t.editTitle : t.newTitle} />
        <main className="max-w-lg mx-auto px-page py-6">
          <Builder
            key={view.id || 'new'}
            initial={editing}
            onSubmit={submitRoutine}
            onSuggest={suggestAvailable ? suggestSteps : null}
            onCancel={back}
            t={t}
          />
        </main>
      </TonePage>
    );
  }

  // ── Rehearsal walkthrough ────────────────────────────────────────────────

  if (view.name === 'run' && current) {
    return (
      <RoutineRun
        key={current.id}
        routine={current}
        title={routineTitle(current, t)}
        block={categoryStyle(current.category).block}
        t={t}
        onExit={() => setView({ name: 'detail', id: current.id })}
      />
    );
  }

  // ── Detail ───────────────────────────────────────────────────────────────

  if (view.name === 'detail' && current) {
    const { block } = categoryStyle(current.category);
    return (
      <TonePage tone="sky" className="pb-[calc(7.5rem+env(safe-area-inset-bottom))]">
        <PageHeader barClass="bg-tonepage-sky" onBack={goList} title={routineTitle(current, t)} />
        <main className="max-w-lg mx-auto px-page py-6 animate-fade-in">
          {savedMsg && (
            <p role="status" className="mb-4 text-center text-win-400 text-sm font-semibold animate-fade-in">
              {t.saved}
            </p>
          )}

          <div className="flex flex-col items-center text-center gap-2 mb-6">
            <CategoryTile category={current.category} onPage />
            <div>
              <p className="text-body font-bold text-ink">
                {t.categories[current.category] || t.categories.own_situation}
              </p>
              <p className="text-caption text-slt">{t.stepsCount(current.steps.length)}</p>
            </div>
          </div>

          <SectionLabel>{t.steps}</SectionLabel>
          <StepTimeline steps={current.steps} block={block} />

          {current.steps.length > 0 && (
            <button
              type="button"
              onClick={() => setView({ name: 'run', id: current.id })}
              className="w-full mb-6 min-h-[56px] rounded-[18px] bg-sun text-inkblock text-base font-extrabold active:scale-[0.98] transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
            >
              {t.runStart}
            </button>
          )}

          <UseTips routine={current} t={t} />

          <div className="flex flex-col gap-3">
            <Button type="button" variant="outline" onClick={() => setView({ name: 'build', id: current.id })} className="w-full">
              {t.edit}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => { setDeleteError(''); setConfirmDelete(true); }}
              className="w-full text-red-400 hover:text-red-300"
            >
              {t.delete}
            </Button>
          </div>
        </main>

        {confirmDelete && (
          <DeleteConfirm
            t={t}
            deleting={deleting}
            error={deleteError}
            onCancel={cancelDelete}
            onConfirm={handleDelete}
          />
        )}
      </TonePage>
    );
  }

  // ── List (also the fallback when a detail routine is gone) ───────────────

  return (
    <TonePage tone="sky" className="pb-[calc(7.5rem+env(safe-area-inset-bottom))]">
      <PageHeader barClass="bg-tonepage-sky" backTo={practiceHome()} title={t.title} />
      <main className="max-w-lg mx-auto px-page py-6 animate-fade-in">
        {importSafety && (
          <SafetyGuidanceCard guidance={importSafety.guidance} onDismiss={() => setImportSafety(null)} />
        )}

        <RoutinesHero count={routines.length} limit={limit} t={t} />

        {routines.length === 0 ? (
          <>
          <div className="rounded-3xl bg-dark-400 p-5 mb-6 text-center">
            <h2 className="text-heading font-bold text-ink mb-1">{t.emptyTitle}</h2>
            <p className="text-body text-slt">{t.emptySub}</p>
          </div>
          <ExampleCard example={toolExamples(user?.sport).routine} className="mb-6" />
          </>
        ) : (
          <>
            <SectionLabel>{t.listLabel}</SectionLabel>
            <ul className="flex flex-col gap-3 mb-6">
              {routines.map(r => (
                <li key={r.id}>
                  <RoutineCard routine={r} t={t} onOpen={() => setView({ name: 'detail', id: r.id })} />
                </li>
              ))}
            </ul>
          </>
        )}

        {atLimit && trialQuota ? (
          <div className="flex items-center gap-3 rounded-[20px] bg-dark-400 p-4" data-testid="routines-trial-full">
            <p className="flex-1 text-[14px] leading-snug text-ink">{proT.routinesFull(limit)}</p>
            <GoProTag />
          </div>
        ) : atLimit ? (
          <p className="text-caption text-slt text-center">{t.limitReached(limit)}</p>
        ) : (
          <button
            type="button"
            onClick={() => setView({ name: 'build', id: null })}
            className="w-full min-h-[64px] flex items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-ink/30 text-ink font-bold hover:bg-dark-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
          >
            <Plus size={18} aria-hidden="true" />
            {t.newRoutine}
          </button>
        )}
      </main>
    </TonePage>
  );
}

export default RitualPage;
