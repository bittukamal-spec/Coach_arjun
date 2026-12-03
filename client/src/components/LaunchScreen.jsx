import Teer from './visuals/Teer';

// The screen shown while the app opens (auth check in App.jsx). Same look as
// the plain-HTML splash in index.html, which shows before any JavaScript has
// loaded, so the hand-over is seamless: Teer waving on a soft glow, name, one
// line, three dots. Always dark (founder, Dec 2026), whatever the theme, so
// it flows straight on from Android's dark start-up screen.
export const LAUNCH_BG = '#0D1026';
export const LAUNCH_GLOW =
  'radial-gradient(120% 60% at 50% 0%, rgba(255,186,140,0.18) 0%, rgba(255,186,140,0) 60%), ' +
  'radial-gradient(90% 55% at 50% 100%, rgba(27,77,255,0.2) 0%, rgba(27,77,255,0) 70%)';

export default function LaunchScreen({ tagline, loadingLabel }) {
  return (
    <div className="min-h-screen flex flex-col items-center" style={{ backgroundColor: LAUNCH_BG, backgroundImage: LAUNCH_GLOW }}>
      <div className="flex-1 flex flex-col items-center justify-center gap-4 px-6 text-center">
        <div className="relative flex h-[200px] w-[200px] items-end justify-center">
          <span aria-hidden="true" className="absolute top-3 h-[180px] w-[180px] rounded-full bg-white/10" />
          <Teer pose="wave" height={190} motion="float" eager className="relative" />
        </div>
        <p className="mt-2 text-[30px] font-extrabold leading-none tracking-[-0.02em] text-[#9DB4FF]">Arjun</p>
        <p className="text-[15px] font-semibold text-[#B3BAD6]">{tagline}</p>
      </div>
      <div
        role="status"
        aria-label={loadingLabel}
        className="flex gap-2 pb-[calc(6rem+env(safe-area-inset-bottom))]"
      >
        {[0, 150, 300].map(delay => (
          <span
            key={delay}
            aria-hidden="true"
            className="w-[9px] h-[9px] rounded-full bg-[#9DB4FF] animate-launch-dot"
            style={{ animationDelay: `${delay}ms` }}
          />
        ))}
      </div>
    </div>
  );
}
