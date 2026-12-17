import { useEffect, useState } from 'react';
import Teer from '../visuals/Teer';

// Empty Coach chat (founder, Nov 2026): instead of a bare "What's on your
// mind?", show what athletes can talk about — one example at a time that
// changes every few seconds, plus three to tap. Tapping puts the words in
// the message box (the athlete can edit before sending).
// Founder test, Dec 2026: the tap buttons changed too fast to read, so only
// the "Try:" line rotates (slowly); the three buttons stay put.
export const EXAMPLE_ROTATE_MS = 6000;
export default function ChatEmptyPrompts({ t, examples: given, onPick }) {
  const examples = given?.length ? given : (t.emptyExamples || []);
  const [i, setI] = useState(0);
  useEffect(() => {
    if (examples.length < 5) return undefined;
    let still = false;
    try { still = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { /* old browser */ }
    if (still) return undefined;
    const id = setInterval(() => setI(n => (n + 1) % examples.length), EXAMPLE_ROTATE_MS);
    return () => clearInterval(id);
  }, [examples.length]);
  if (!examples.length) return <p className="text-sm text-muted text-center">{t.emptyPrompt}</p>;
  // The three buttons are fixed; the "Try:" line skips them so it never
  // repeats a button.
  const fixed = [1, 2, 3].map(k => k % examples.length);
  const three = [...new Set(fixed)].map(k => examples[k]);
  const others = examples.filter((_, k) => !fixed.includes(k));
  const tryLine = others.length ? others[i % others.length] : examples[0];
  return (
    <div className="flex w-full max-w-sm flex-col items-center text-center" data-testid="chat-empty">
      <Teer pose="think" height={110} />
      <p className="mt-3 text-[18px] font-extrabold text-ink">{t.emptyTitle2}</p>
      <p className="mt-1 text-[14px] text-slt">{t.emptyLine2}</p>
      <p className="mt-4 min-h-[44px] text-[15px] font-semibold text-ink" aria-live="polite" data-testid="chat-example">
        {t.tryLabel} “{tryLine}”
      </p>
      <div className="mt-3 flex w-full flex-col gap-2">
        {three.map(ex => (
          <button key={ex} type="button" onClick={() => onPick(ex)}
            className="min-h-[48px] rounded-[16px] bg-dark-400 px-4 text-left text-[14px] font-semibold text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500">
            {ex}
          </button>
        ))}
      </div>
      {t.entryDisclosure && (
        <p className="mt-5 text-[12px] leading-relaxed text-slt" data-testid="chat-disclosure">{t.entryDisclosure}</p>
      )}
    </div>
  );
}
