import { isActiveToolRoute } from '../constants/activeTools';

// Chat-card config for each [APP:...] tag Arjun's system prompt is allowed
// to emit. Every entry's route must be a real, currently-working tool —
// never a hub page standing in for "something focus-related" (that's how
// the old 'games' → 'Focus Training' → /train card ended up feeling like
// a dead click: it didn't open any specific tool). If a tool is retired,
// delete its entry here; ACTIVE_TOOL_CONFIG below then filters any stale
// tag out automatically instead of rendering a broken card.
const RAW_APP_TOOL_CONFIG = {
  'visualization': {
    label: 'Visualization',
    sub: '4 min mental rep',
    why: 'Mentally rehearse the moment before it happens.',
    cta: 'Rehearse it',
    icon: 'Eye',
    iconColor: '#6366F1',
    bgColor: '#EEF2FF',
    route: '/visualization',
  },
  'body-reset': {
    label: 'Pressure Reset',
    sub: 'Steady your body before the next action.',
    why: 'Helps when pressure makes your body rush.',
    cta: 'Start reset',
    icon: 'RotateCcw',
    iconColor: '#2E7D6B',
    bgColor: '#F0FAF7',
    route: '/body-reset',
  },
  // The tag key stays 'after-the-match' — it is part of the prompt's tag
  // registry and historical replies still contain it — but after the PR 2
  // cutover it opens the Mind Journal reflection and reads as one, not as a
  // separate "After the match" product.
  'after-the-match': {
    label: 'Mind Journal',
    sub: 'Reflect on what happened',
    why: 'Writing it down turns a session into something you can use.',
    cta: 'Start reflection',
    icon: 'NotebookPen',
    iconColor: '#7C3AED',
    bgColor: '#F5F3FF',
    route: '/mind-journal/new',
  },
  'self-talk': {
    label: 'Self-Talk Cards',
    sub: 'Turn pressure thoughts into one cue you can use in training or match.',
    why: 'Your own words beat borrowed motivation.',
    cta: 'Build Card',
    icon: 'MessageSquare',
    iconColor: '#1B4DFF',
    bgColor: '#EBF3FC',
    route: '/self-talk',
  },
  'focus-lock': {
    label: 'Focus Lock',
    sub: '60-second focus rep.',
    why: 'Practice using your focus words under distraction.',
    cta: 'Train focus words',
    icon: 'Target',
    iconColor: '#1B4DFF',
    bgColor: '#EBF3FC',
    route: '/games/focus-lock',
  },
  'reset-rally': {
    label: 'Reset Rally',
    sub: '60-second rep',
    why: 'Practice the next-action reset after a mistake.',
    cta: 'Practice reset',
    icon: 'RefreshCw',
    iconColor: '#1B4DFF',
    bgColor: '#EBF3FC',
    route: '/games/reset-rally',
  },
  'focus-deck': {
    label: 'Saved Focus Words',
    sub: 'Your saved focus words',
    why: 'Review the focus words and phrases you already built.',
    cta: 'View cards',
    icon: 'Layers',
    iconColor: '#1B4DFF',
    bgColor: '#EBF3FC',
    route: '/focus-deck',
  },
  'train': {
    label: 'Tools',
    sub: 'Your mental training toolkit',
    why: 'Find the right tool for what you need right now.',
    cta: 'Open Tools',
    icon: 'Dumbbell',
    iconColor: '#1B4DFF',
    bgColor: '#EBF3FC',
    route: '/tools',
  },
  'skill-focus-self-talk': {
    label: 'Focus / Focus Words',
    sub: 'Learn how to bring your mind back to one focus word.',
    why: 'A short path to build and practice your own focus words.',
    cta: 'Start now',
    icon: 'GraduationCap',
    iconColor: '#1B4DFF',
    bgColor: '#EBF3FC',
    route: '/skills/focus-self-talk',
  },
  // Only Arjun's welcome message uses this one (founder, Dec 2026): a new
  // athlete who skipped the Mind Challenge gets a card to take it.
  'mind-challenge': {
    label: 'Mind Challenge',
    sub: 'Find your strongest mental skill',
    why: 'Shows Arjun what to work on first.',
    cta: 'Take the challenge',
    icon: 'Trophy',
    iconColor: '#1B4DFF',
    bgColor: '#EBF3FC',
    route: '/mind-challenge',
  },
  'skill-pressure-reset': {
    label: 'Pressure Reset',
    sub: 'Learn how to steady your body under pressure.',
    why: 'A short path to learn and try your own pressure reset.',
    cta: 'Learn reset',
    icon: 'GraduationCap',
    iconColor: '#2E7D6B',
    bgColor: '#F0FAF7',
    route: '/skills/pressure-reset',
  },
};

// Guardrail: drop any entry whose route isn't in the active-tool registry,
// so a future stale/mistyped route can never render a clickable card —
// it just won't be recognised as a valid tool id.
export const APP_TOOL_CONFIG = Object.fromEntries(
  Object.entries(RAW_APP_TOOL_CONFIG).filter(([id, config]) => {
    if (!isActiveToolRoute(config.route)) {
      console.warn(`[parseArjunMessage] Dropping tool "${id}" — route "${config.route}" is not in ACTIVE_TOOL_ROUTES`);
      return false;
    }
    return true;
  })
);

export function parseArjunMessage(text) {
  const tools = [];
  const cleanText = text
    .replace(/\[APP:([a-z-]+)\]/g, (_, id) => {
      if (tools.length < 2) tools.push(id);
      return '';
    })
    .trimEnd();
  return { cleanText, tools };
}
