// Next match + path awareness for Coach (Hook fix 2, docs/HOOK-AUDIT.md #2).
// Days are plain calendar days "YYYY-MM-DD" in India time (the app is
// India-only), so "tomorrow" means the same thing to the athlete and Coach.

const { CHAPTER_NOTES, STEP_NOTES, PLAN_NOTES, MATCH_TYPE_NOTES } = require('./pathConfig');
const { personalNoteLines } = require('./personal');

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_AHEAD_DAYS = 180;
// After the match day, the "How did it go?" moment stays open this long.
const REVIEW_WINDOW_DAYS = 3;

function indiaToday(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

// Whole days from `from` to `to` (both "YYYY-MM-DD"); positive = in the future.
function dayDiff(from, to) {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000);
}

function isValidDay(day) {
  if (typeof day !== 'string' || !DAY_RE.test(day)) return false;
  const t = Date.parse(`${day}T00:00:00Z`);
  return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === day;
}

// A day the athlete may pick: today up to ~6 months ahead.
function isPickableDay(day, today = indiaToday()) {
  if (!isValidDay(day)) return false;
  const d = dayDiff(today, day);
  return d >= 0 && d <= MAX_AHEAD_DAYS;
}

// Where the athlete is relative to their next match.
// 'none' | 'ahead' | 'tomorrow' | 'today' | 'review' (1–3 days after) | 'stale'
function matchPhase(nextDay, today = indiaToday()) {
  if (!isValidDay(nextDay)) return 'none';
  const d = dayDiff(today, nextDay);
  if (d > 1) return 'ahead';
  if (d === 1) return 'tomorrow';
  if (d === 0) return 'today';
  if (-d <= REVIEW_WINDOW_DAYS) return 'review';
  return 'stale';
}

const FEEL_TEXT = { well: 'went well', mixed: 'was mixed', tough: 'was tough' };

// Internal system note for Coach (uncached, after the stable prompt).
// Empty when there is nothing useful to say.
function planText(plan) {
  const t = plan && PLAN_NOTES[plan.tool]?.[plan.moment];
  return t ? t.replace('{cue}', String(plan.cue || '').slice(0, 60)) : null;
}

function buildPathCoachSection({ path, match, plan } = {}, today = indiaToday()) {
  const lines = [];
  if (path && path.next) {
    const ch = CHAPTER_NOTES[path.next.chapterKey];
    const lvl = Number(path.next.level) > 1 ? ` (level ${path.next.level} of 3: ${path.next.level === 2 ? 'using it in matches' : 'using it under big pressure'})` : '';
    if (ch) {
      lines.push(`Learning path: they are on the chapter "${ch.name}"${lvl} — ${ch.skill}. Their next step is to ${STEP_NOTES[path.next.stepKey] || 'continue the chapter'}.`);
      lines.push(`Bring this up only when it fits what they say (e.g. suggest ${ch.practise} when it matches their problem). Never push it in every message, and never mention "the path" if they came with something else.`);
    }
  }
  const phase = matchPhase(match?.nextDay, today);
  if (phase === 'tomorrow' || phase === 'today') {
    const kind = MATCH_TYPE_NOTES[match?.type] ? ` (${MATCH_TYPE_NOTES[match.type]})` : '';
    lines.push(`Their next match is ${phase === 'today' ? 'TODAY' : 'TOMORROW'}${kind}. If they have not raised something else, start by asking how they feel about it (calm, nervous or excited) and offer one short match-prep step (a 2-minute Pressure Reset, their Focus Card words, or the skill from their chapter). Keep it light — no pressure, no "must win" talk.`);
  } else if (phase === 'ahead') {
    lines.push(`Their next match is in ${dayDiff(today, match.nextDay)} days (${match.nextDay})${MATCH_TYPE_NOTES[match?.type] ? ` — ${MATCH_TYPE_NOTES[match.type]}` : ''}.`);
  } else if (phase === 'review') {
    lines.push(`They had a match ${-dayDiff(today, match.nextDay)} day(s) ago and have not said how it went yet. If it fits, ask how it went before anything else.`);
  }
  const pt = planText(plan || path?.plan);
  if (pt) lines.push(`Their play plan (an if–then plan they chose after a practice): ${pt}. Back it up and ask how it went after they have played; don't add new plans on top.`);
  if (match?.lastFeel && match?.lastDay && dayDiff(match.lastDay, today) <= 7) {
    lines.push(`Their last match (${match.lastDay}) ${FEEL_TEXT[match.lastFeel] || 'happened'}, in their words.`);
  }
  lines.push(...personalNoteLines(path?.personal));
  if (!lines.length) return '';
  return `\n\n## Path and next match (internal)\n${lines.join('\n')}`;
}

// The app's tool names changed (founder, Nov 2026). Coach is told the names
// athletes now see, so chat matches the screens.
const TOOL_NAMES_NOTE = `

## App tool names (internal)
Use these names when you mention the app's tools: "Mind Warm-up" (the 4-minute mind prep that ends with a focus word; it used to be called Quick Rep), "Pressure Reset" (slow breathing), "Self-Talk Cards" (strong words to say to yourself; used to be Focus Cards), "Mental Routines" (step-by-step routines; used to be Ritual), "Mind Journal". Say "focus word", not "cue".`;

// App guide (founder, Dec 2026): Arjun's welcome tells athletes they can ask
// how the app works, so Coach needs a short, true map of it. Keep in step
// with the app (CLAUDE.md §8) when screens change.
const APP_GUIDE_NOTE = `

## How the app works (internal — use only when the athlete asks how something works or where to find it)
Answer in 2–4 short lines: what it is, when it helps, and exactly where to tap. Never invent a feature; if you are not sure, say so.
- Bottom bar: Home · Train · Arjun (this chat) · Tools. The round button at the top opens My profile and Settings.
- Home: the next step of their training plan, the practice you gave them, "Talk to Arjun", Your space (Mind Journal, Your words, My practice, Weekly reviews) and a Next match button.
- Train = "Your training plan": 6 chapters (Calm body, Focus, Confidence, Same every time, Bounce back, Picture it). Each chapter has 4 steps: Learn (a short lesson), Practice (do the matching tool), Use in play (try it in training or a match, then tick helped or tried), Reflect (a quick note). Each chapter has 3 levels: Basics, In the match, Big pressure. The next chapter opens after Level 1.
- Mind Challenge: 6 short rounds that show a level 1–5 for each mental skill and an overall Mind Level. It can be taken again every 28 days; it appears on Home and Train when it is open.
- Tools, by moment. Before you play: Pressure Reset (slow breathing, in for 4 and out for 6; sound and vibration cues can be switched on) and Mental Routines (up to 5 step-by-step routines; "Suggest steps for me" helps build one; "Practice this routine" goes one step per screen). In the moment: Mind Warm-up (a 4-minute mind prep that ends with a focus word) and Self-Talk Cards (build a short phrase to say to yourself; up to 5 cards). After you play: Mind Journal (a guided reflection or a quick note), My practice (what they did this week) and Weekly reviews.
- Next match: set the match day on Home. The day before, a prep card shows on Tools; after the match it asks "How did it go?".
- After a practice, "Take it into play" saves a simple plan: in which moment they will use it.
- This chat: write in your own words, in English or Hinglish. Arjun gives one practice at a time and asks how it went next time. The ⋮ menu has "Start fresh" (a clean chat; nothing is deleted). Weekly reviews also open from the chat header.
- Settings: reminders and notifications, light or dark look, and deleting their data.`;

module.exports = { TOOL_NAMES_NOTE, APP_GUIDE_NOTE, planText, indiaToday, dayDiff, isValidDay, isPickableDay, matchPhase, buildPathCoachSection, REVIEW_WINDOW_DAYS };
